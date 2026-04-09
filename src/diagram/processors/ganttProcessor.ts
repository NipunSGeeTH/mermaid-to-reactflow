import type { ParseResult, ParsedFlowchart, ParsedNode, ParsedEdge } from '../types'

interface GanttTask {
  id: string
  name: string
  section: string
  startDate?: Date
  duration?: number
  durationUnit?: 'h' | 'd' | 'w' | 'm' | 'y'
  dependencies: string[]
  isCritical: boolean
  isActive: boolean
  isDone: boolean
  isMilestone: boolean
}

interface GanttDiagram {
  title: string
  dateFormat: string
  sections: Map<string, GanttTask[]>
  tasks: GanttTask[]
  warnings: string[]
}

const FLAG_SET = new Set(['crit', 'critical', 'active', 'done', 'milestone'])

function normalizeFlag(flag: string) {
  return flag.trim().toLowerCase()
}

function parseDuration(raw: string): { value: number; unit: 'h' | 'd' | 'w' | 'm' | 'y' } | null {
  const matched = raw.trim().toLowerCase().match(/^(\d+)([hdwmy])$/)
  if (!matched) {
    return null
  }

  return {
    value: Number(matched[1]),
    unit: matched[2] as 'h' | 'd' | 'w' | 'm' | 'y',
  }
}

function parseDate(raw: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw.trim())) {
    return null
  }

  const date = new Date(raw)
  if (Number.isNaN(date.getTime())) {
    return null
  }

  return date
}

function taskIdFromTokens(tokens: string[], fallbackId: string) {
  for (const token of tokens) {
    const normalized = normalizeFlag(token)
    if (FLAG_SET.has(normalized)) {
      continue
    }

    if (normalized.startsWith('after ')) {
      continue
    }

    if (parseDate(token)) {
      continue
    }

    if (parseDuration(token)) {
      continue
    }

    return token
  }

  return fallbackId
}

function parseGanttText(text: string): GanttDiagram {
  const lines = text.split('\n').map((line) => line.trim()).filter((line) => line && !line.startsWith('%%'))

  const diagram: GanttDiagram = {
    title: '',
    dateFormat: 'YYYY-MM-DD',
    sections: new Map(),
    tasks: [],
    warnings: [],
  }

  let currentSection = 'Tasks'

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]

    // Skip gantt keyword
    if (line === 'gantt') continue

    // Parse title
    if (line.startsWith('title')) {
      diagram.title = line.replace('title', '').trim()
      continue
    }

    // Parse dateFormat
    if (line.startsWith('dateFormat')) {
      diagram.dateFormat = line.replace('dateFormat', '').trim()
      continue
    }

    // Parse section
    if (line.startsWith('section')) {
      currentSection = line.replace('section', '').trim()
      if (!diagram.sections.has(currentSection)) {
        diagram.sections.set(currentSection, [])
      }
      continue
    }

    // Parse task line: "name :id, startDate, duration" or "name :id, after otherId, duration"
    if (line && !line.startsWith('--')) {
      const parts = line.split(':')
      if (parts.length >= 2) {
        const taskName = parts[0].trim()
        const taskConfig = parts.slice(1).join(':').trim()
        const configParts = taskConfig
          .split(',')
          .map((p) => p.trim())
          .filter(Boolean)

        const taskId = taskIdFromTokens(configParts, `task-${i}`)
        const isCritical = configParts.some((part) => {
          const flag = normalizeFlag(part)
          return flag === 'crit' || flag === 'critical'
        })
        const isActive = configParts.some((part) => normalizeFlag(part) === 'active')
        const isDone = configParts.some((part) => normalizeFlag(part) === 'done')
        const isMilestone = configParts.some((part) => normalizeFlag(part) === 'milestone')

        let startDate: Date | undefined
        let duration: number | undefined
        let durationUnit: GanttTask['durationUnit']
        const dependencies: string[] = []
        let sawRecognizedTimingToken = false

        for (const part of configParts) {
          const normalized = normalizeFlag(part)

          if (FLAG_SET.has(normalized)) {
            sawRecognizedTimingToken = true
            continue
          }

          if (normalized === taskId.toLowerCase()) {
            sawRecognizedTimingToken = true
            continue
          }

          if (normalized.startsWith('after ')) {
            const depId = part.slice(part.toLowerCase().indexOf('after ') + 6).trim()
            dependencies.push(depId)
            sawRecognizedTimingToken = true
            continue
          }

          const parsedDate = parseDate(part)
          if (parsedDate) {
            startDate = parsedDate
            sawRecognizedTimingToken = true
            continue
          }

          const parsedDuration = parseDuration(part)
          if (parsedDuration) {
            duration = parsedDuration.value
            durationUnit = parsedDuration.unit
            sawRecognizedTimingToken = true
            continue
          }

          if (!sawRecognizedTimingToken) {
            diagram.warnings.push(`Gantt line ${i + 1}: ignored token "${part}"`)
          }
        }

        if (!startDate) {
          diagram.warnings.push(`Gantt line ${i + 1}: missing or invalid start date for task "${taskName}"`)
        }

        if (!duration && !isMilestone) {
          diagram.warnings.push(`Gantt line ${i + 1}: missing duration for task "${taskName}"`)
        }

        const task: GanttTask = {
          id: taskId,
          name: taskName,
          section: currentSection,
          startDate,
          duration,
          durationUnit,
          dependencies,
          isCritical,
          isActive,
          isDone,
          isMilestone,
        }

        diagram.tasks.push(task)
        if (!diagram.sections.has(currentSection)) {
          diagram.sections.set(currentSection, [])
        }
        diagram.sections.get(currentSection)!.push(task)
      }
    }
  }

  return diagram
}

function resolveDependencies(tasks: GanttTask[]): Map<string, string[]> {
  const resolved = new Map<string, string[]>()
  const taskIdSet = new Set(tasks.map((task) => task.id))

  for (const task of tasks) {
    const deps: string[] = []

    for (const dep of task.dependencies) {
      if (taskIdSet.has(dep)) {
        deps.push(dep)
      }
    }

    resolved.set(task.id, deps)
  }

  return resolved
}

export function parseGanttDiagram(text: string): ParseResult {
  try {
    const diagram = parseGanttText(text)

    if (diagram.tasks.length === 0) {
      return {
        ok: false,
        error: {
          message: 'No tasks found in Gantt diagram',
          line: 1,
          column: 0,
        },
      }
    }

    const nodes: ParsedNode[] = []
    const edges: ParsedEdge[] = []
    const warnings: string[] = []

    // Create section nodes
    const sectionsArray = Array.from(diagram.sections.keys())
    for (let i = 0; i < sectionsArray.length; i++) {
      nodes.push({
        id: `section-${i}`,
        label: sectionsArray[i],
        shape: 'rect',
        role: 'stateGroup',
        meta: {
          type: 'section',
          index: i,
        },
      })
    }

    // Create task nodes
    const taskNodeMap = new Map<string, string>()
    for (const task of diagram.tasks) {
      const sectionIndex = sectionsArray.indexOf(task.section)
      const dateStr = task.startDate ? task.startDate.toISOString().split('T')[0] : 'TBD'
      const durationStr = task.duration ? `${task.duration}${task.durationUnit || 'd'}` : ''
      const label = `${task.name}\n${dateStr}${durationStr ? ' (' + durationStr + ')' : ''}`

      const nodeId = `task-${task.id}`
      taskNodeMap.set(task.id, nodeId)

      nodes.push({
        id: nodeId,
        label,
        shape: 'rect',
        role: 'event',
        parentId: `section-${sectionIndex}`,
        meta: {
          type: 'task',
          taskId: task.id,
          critical: task.isCritical,
          active: task.isActive,
          done: task.isDone,
          milestone: task.isMilestone,
          duration: task.duration,
          durationUnit: task.durationUnit,
          startDate: task.startDate?.toISOString(),
          sectionIndex,
        },
      })
    }

    // Create dependency edges
    const dependencies = resolveDependencies(diagram.tasks)
    const taskIdSet = new Set(diagram.tasks.map((task) => task.id))
    let edgeId = 0

    for (const task of diagram.tasks) {
      for (const dep of task.dependencies) {
        if (!taskIdSet.has(dep)) {
          warnings.push(`Gantt task "${task.id}" depends on unknown task "${dep}"`)
        }
      }
    }

    for (const [taskId, deps] of dependencies) {
      const sourceNodeId = taskNodeMap.get(taskId)
      if (!sourceNodeId) continue

      for (const depId of deps) {
        const targetNodeId = taskNodeMap.get(depId)
        if (!targetNodeId) continue

        edges.push({
          id: `edge-${edgeId++}`,
          source: targetNodeId,
          target: sourceNodeId,
          style: 'solid',
          label: 'depends on',
          meta: {
            type: 'dependency',
          },
        })
      }
    }

    // Title as metadata
    const result: ParsedFlowchart = {
      direction: 'LR',
      nodes,
      edges,
      warnings: [...warnings, ...diagram.warnings],
    }

    if (diagram.title) {
      result.warnings.push(`Gantt title: ${diagram.title}`)
    }

    return { ok: true, data: result }
  } catch (error) {
    return {
      ok: false,
      error: {
        message: `Failed to parse Gantt diagram: ${error instanceof Error ? error.message : 'unknown error'}`,
        line: 1,
        column: 0,
      },
    }
  }
}
