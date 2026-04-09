import type { ParseResult, ParsedFlowchart, ParsedNode, ParsedEdge } from '../types'

interface GanttTask {
  id: string
  name: string
  section: string
  startDate?: Date
  duration?: number
  dependencies: string[]
  isCritical: boolean
  isActive: boolean
}

interface GanttDiagram {
  title: string
  dateFormat: string
  sections: Map<string, GanttTask[]>
  tasks: GanttTask[]
}

function parseGanttText(text: string): GanttDiagram {
  const lines = text.split('\n').map((line) => line.trim()).filter((line) => line && !line.startsWith('%%'))

  const diagram: GanttDiagram = {
    title: '',
    dateFormat: 'YYYY-MM-DD',
    sections: new Map(),
    tasks: [],
  }

  let currentSection = 'Tasks'
  const dateRegex = /(\d{4}-\d{2}-\d{2})/g
  const durationRegex = /(\d+)([dwmyh])/g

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
        const configParts = taskConfig.split(',').map((p) => p.trim())

        const taskId = configParts[0] || `task-${i}`
        const isCritical = taskConfig.includes('crit')
        const isActive = taskConfig.includes('active')

        let startDate: Date | undefined
        let duration: number | undefined
        const dependencies: string[] = []

        // Parse dates and durations
        for (let j = 1; j < configParts.length; j++) {
          const part = configParts[j]

          if (part.startsWith('after')) {
            const depId = part.replace('after', '').trim()
            dependencies.push(depId)
          } else if (dateRegex.test(part)) {
            startDate = new Date(part)
          } else if (durationRegex.test(part)) {
            const match = part.match(/(\d+)/)
            duration = match ? parseInt(match[1], 10) : undefined
          }
        }

        const task: GanttTask = {
          id: taskId,
          name: taskName,
          section: currentSection,
          startDate,
          duration,
          dependencies,
          isCritical,
          isActive,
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

  for (const task of tasks) {
    const deps: string[] = []

    for (const dep of task.dependencies) {
      const depTask = tasks.find((t) => t.id === dep)
      if (depTask) {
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
      const durationStr = task.duration ? `${task.duration}d` : ''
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
          duration: task.duration,
          startDate: task.startDate?.toISOString(),
        },
      })
    }

    // Create dependency edges
    const dependencies = resolveDependencies(diagram.tasks)
    let edgeId = 0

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
      warnings,
    }

    // Add title warning for display
    if (diagram.title) {
      result.warnings.push(`Title: ${diagram.title}`)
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
