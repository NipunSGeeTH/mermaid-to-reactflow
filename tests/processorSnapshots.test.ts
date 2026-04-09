import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { parseClassDiagram } from '../src/diagram/processors/classProcessor'
import { parseErDiagram } from '../src/diagram/processors/erProcessor'
import { parseFlowchartDiagram } from '../src/diagram/processors/flowchartProcessor'
import { parseGanttDiagram } from '../src/diagram/processors/ganttProcessor'
import { parseSequenceDiagram } from '../src/diagram/processors/sequenceProcessor'
import { parseStateDiagram } from '../src/diagram/processors/stateProcessor'

type ParserName = 'flowchart' | 'sequence' | 'state' | 'class' | 'er' | 'gantt'

type SnapshotExpectation = {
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

const SNAPSHOTS: SnapshotExpectation[] = JSON.parse(
  readFileSync(join(process.cwd(), 'tests', 'fixtures', 'processor-snapshots.json'), 'utf8'),
) as SnapshotExpectation[]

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

describe('processor snapshots', () => {
  for (const snapshot of SNAPSHOTS) {
    it(`${snapshot.parser} => ${snapshot.fixture}`, () => {
      const parsed = parseByName(snapshot.parser, fixture(snapshot.fixture))

      expect(parsed.ok).toBe(true)
      if (!parsed.ok) {
        return
      }

      expect(parsed.data.direction).toBe(snapshot.direction)
      expect(parsed.data.nodes).toHaveLength(snapshot.nodeCount)
      expect(parsed.data.edges).toHaveLength(snapshot.edgeCount)
      expect(parsed.data.warnings).toHaveLength(snapshot.warningCount)

      const actualNodeIds = parsed.data.nodes.map((node) => node.id).sort()
      const actualEdgeLabels = Array.from(
        new Set(parsed.data.edges.map((edge) => edge.label).filter((value): value is string => Boolean(value))),
      ).sort()
      const actualEdgeSummaries = parsed.data.edges
        .map((edge) => `${edge.source}->${edge.target}${edge.label ? `:${edge.label}` : ''}`)
        .sort()
      const actualWarnings = [...parsed.data.warnings].sort()

      expect(actualNodeIds).toEqual(snapshot.nodeIds)
      expect(actualEdgeLabels).toEqual(snapshot.edgeLabels)
      expect(actualEdgeSummaries).toEqual(snapshot.edgeSummaries)
      expect(actualWarnings).toEqual(snapshot.warnings)
    })
  }
})
