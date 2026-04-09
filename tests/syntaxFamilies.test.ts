import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { type DiagramType, detectDiagramType } from '../src/diagram/detectDiagramType'
import { parseByDiagramType } from '../src/diagram/processors/registry'

const SYNTAX_TYPES: Array<{ fixturePrefix: string; diagramType: DiagramType }> = [
  { fixturePrefix: 'journey', diagramType: 'journey' },
  { fixturePrefix: 'gantt', diagramType: 'gantt' },
  { fixturePrefix: 'pie', diagramType: 'pie' },
  { fixturePrefix: 'mindmap', diagramType: 'mindmap' },
  { fixturePrefix: 'timeline', diagramType: 'timeline' },
  { fixturePrefix: 'gitgraph', diagramType: 'gitGraph' },
  { fixturePrefix: 'quadrantchart', diagramType: 'quadrantChart' },
  { fixturePrefix: 'requirementdiagram', diagramType: 'requirementDiagram' },
  { fixturePrefix: 'sankey', diagramType: 'sankey' },
  { fixturePrefix: 'xychart', diagramType: 'xychart' },
  { fixturePrefix: 'kanban', diagramType: 'kanban' },
  { fixturePrefix: 'architecture', diagramType: 'architecture' },
  { fixturePrefix: 'c4', diagramType: 'c4' },
]

function fixture(name: string) {
  return readFileSync(join(process.cwd(), 'tests', 'fixtures', 'syntax', name), 'utf8')
}

describe('syntax family fixtures', () => {
  for (const target of SYNTAX_TYPES) {
    for (const variant of ['basic', 'advanced', 'malformed', 'kitchen-sink'] as const) {
      it(`${target.diagramType} => ${variant}`, () => {
        const text = fixture(`${target.fixturePrefix}-${variant}.mmd`)
        const detected = detectDiagramType(text)
        expect(detected).toBe(target.diagramType)

        const parsed = parseByDiagramType(text, target.diagramType)
        expect(parsed.ok).toBe(true)
        if (!parsed.ok) {
          return
        }

        expect(parsed.data.nodes.length).toBeGreaterThan(0)
        expect(parsed.data.edges.length).toBeGreaterThanOrEqual(0)

        if (variant === 'kitchen-sink' && target.diagramType !== 'gantt') {
          expect(parsed.data.warnings.some((warning) => warning.toLowerCase().includes('directive'))).toBe(true)
        }

        if (variant === 'malformed') {
          expect(parsed.data.warnings.length).toBeGreaterThan(0)
        }
      })
    }
  }
})
