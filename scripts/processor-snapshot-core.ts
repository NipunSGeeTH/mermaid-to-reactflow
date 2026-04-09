import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { parseClassDiagram } from '../src/diagram/processors/classProcessor'
import { parseErDiagram } from '../src/diagram/processors/erProcessor'
import { parseFlowchartDiagram } from '../src/diagram/processors/flowchartProcessor'
import { parseGanttDiagram } from '../src/diagram/processors/ganttProcessor'
import { parseSequenceDiagram } from '../src/diagram/processors/sequenceProcessor'
import { parseStateDiagram } from '../src/diagram/processors/stateProcessor'

export type ParserName = 'flowchart' | 'sequence' | 'state' | 'class' | 'er' | 'gantt'

export type SnapshotEntry = {
  fixture: string
  parser: ParserName
  direction: 'TB' | 'LR' | 'RL' | 'BT'
  nodeCount: number
  edgeCount: number
  warningCount: number
  nodeIds: string[]
  edgeLabels: string[]
  edgeSummaries: string[]
  warnings: string[]
}

const TARGETS: Array<{ fixture: string; parser: ParserName }> = [
  { fixture: 'flowchart-subgraph.mmd', parser: 'flowchart' },
  { fixture: 'sequence.mmd', parser: 'sequence' },
  { fixture: 'sequence-advanced.mmd', parser: 'sequence' },
  { fixture: 'sequence-kitchen-sink.mmd', parser: 'sequence' },
  { fixture: 'sequence-malformed.mmd', parser: 'sequence' },
  { fixture: 'state.mmd', parser: 'state' },
  { fixture: 'state-nested.mmd', parser: 'state' },
  { fixture: 'state-malformed.mmd', parser: 'state' },
  { fixture: 'class.mmd', parser: 'class' },
  { fixture: 'class-multiline.mmd', parser: 'class' },
  { fixture: 'class-malformed.mmd', parser: 'class' },
  { fixture: 'er.mmd', parser: 'er' },
  { fixture: 'er-advanced.mmd', parser: 'er' },
  { fixture: 'er-malformed.mmd', parser: 'er' },
  { fixture: 'gantt-basic.mmd', parser: 'gantt' },
]

const SNAPSHOT_FILE = join(process.cwd(), 'tests', 'fixtures', 'processor-snapshots.json')

function fixture(name: string) {
  return readFileSync(join(process.cwd(), 'tests', 'fixtures', name), 'utf8')
}

function parseByName(parser: ParserName, text: string) {
  if (parser === 'flowchart') {
    return parseFlowchartDiagram(text)
  }

  if (parser === 'sequence') {
    return parseSequenceDiagram(text)
  }

  if (parser === 'state') {
    return parseStateDiagram(text)
  }

  if (parser === 'class') {
    return parseClassDiagram(text)
  }

  if (parser === 'gantt') {
    return parseGanttDiagram(text)
  }

  return parseErDiagram(text)
}

function uniqueSorted(values: Array<string | undefined>) {
  return Array.from(new Set(values.filter((value): value is string => Boolean(value)))).sort()
}

export function buildSnapshotEntries(): SnapshotEntry[] {
  return TARGETS.map((target) => {
    const parsed = parseByName(target.parser, fixture(target.fixture))
    if (!parsed.ok) {
      throw new Error(`Failed to parse fixture ${target.fixture}: ${parsed.error.message}`)
    }

    const nodeIds = parsed.data.nodes.map((node) => node.id).sort()
    const edgeLabels = uniqueSorted(parsed.data.edges.map((edge) => edge.label))
    const edgeSummaries = parsed.data.edges
      .map((edge) => `${edge.source}->${edge.target}${edge.label ? `:${edge.label}` : ''}`)
      .sort()

    return {
      fixture: target.fixture,
      parser: target.parser,
      direction: parsed.data.direction,
      nodeCount: parsed.data.nodes.length,
      edgeCount: parsed.data.edges.length,
      warningCount: parsed.data.warnings.length,
      nodeIds,
      edgeLabels,
      edgeSummaries,
      warnings: [...parsed.data.warnings].sort(),
    }
  })
}

export function loadSnapshotEntries(): SnapshotEntry[] {
  return JSON.parse(readFileSync(SNAPSHOT_FILE, 'utf8')) as SnapshotEntry[]
}

export function snapshotFilePath() {
  return SNAPSHOT_FILE
}

export function printDiff(previous: SnapshotEntry[], next: SnapshotEntry[]) {
  const prevMap = new Map(previous.map((entry) => [`${entry.parser}:${entry.fixture}`, entry]))
  const nextMap = new Map(next.map((entry) => [`${entry.parser}:${entry.fixture}`, entry]))
  let changed = false

  const diffList = (label: string, before: string[], after: string[]) => {
    const beforeSet = new Set(before)
    const afterSet = new Set(after)
    const added = after.filter((entry) => !beforeSet.has(entry))
    const removed = before.filter((entry) => !afterSet.has(entry))

    if (added.length === 0 && removed.length === 0) {
      return
    }

    console.log(`  ${label}:`)
    for (const value of added) {
      console.log(`    + ${value}`)
    }
    for (const value of removed) {
      console.log(`    - ${value}`)
    }
  }

  for (const [key, nextEntry] of nextMap) {
    const prevEntry = prevMap.get(key)
    if (!prevEntry) {
      changed = true
      console.log(`Added snapshot ${key}`)
      continue
    }

    const hasCountChange =
      prevEntry.nodeCount !== nextEntry.nodeCount ||
      prevEntry.edgeCount !== nextEntry.edgeCount ||
      prevEntry.warningCount !== nextEntry.warningCount

    const listChanged =
      JSON.stringify(prevEntry.nodeIds) !== JSON.stringify(nextEntry.nodeIds) ||
      JSON.stringify(prevEntry.edgeSummaries) !== JSON.stringify(nextEntry.edgeSummaries) ||
      JSON.stringify(prevEntry.warnings) !== JSON.stringify(nextEntry.warnings) ||
      JSON.stringify(prevEntry.edgeLabels) !== JSON.stringify(nextEntry.edgeLabels)

    if (!hasCountChange && !listChanged) {
      continue
    }

    changed = true
    console.log(`Changed ${key}`)
    if (hasCountChange) {
      console.log(
        `  counts: nodes ${prevEntry.nodeCount} -> ${nextEntry.nodeCount}, edges ${prevEntry.edgeCount} -> ${nextEntry.edgeCount}, warnings ${prevEntry.warningCount} -> ${nextEntry.warningCount}`,
      )
    }

    diffList('nodeIds', prevEntry.nodeIds, nextEntry.nodeIds)
    diffList('edgeLabels', prevEntry.edgeLabels, nextEntry.edgeLabels)
    diffList('edgeSummaries', prevEntry.edgeSummaries, nextEntry.edgeSummaries)
    diffList('warnings', prevEntry.warnings, nextEntry.warnings)
  }

  for (const key of prevMap.keys()) {
    if (!nextMap.has(key)) {
      changed = true
      console.log(`Removed snapshot ${key}`)
    }
  }

  if (!changed) {
    console.log('No snapshot changes detected.')
  }

  return changed
}
