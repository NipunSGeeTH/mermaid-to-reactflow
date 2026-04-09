import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { buildReactFlowState } from '../src/diagram/layout'
import { parseGanttDiagram } from '../src/diagram/processors/ganttProcessor'

function fixture(name: string) {
  return readFileSync(join(process.cwd(), 'tests', 'fixtures', name), 'utf8')
}

describe('gantt layout', () => {
  it('creates grouped section lanes in source order', () => {
    const parsed = parseGanttDiagram(fixture('gantt-basic.mmd'))
    expect(parsed.ok).toBe(true)
    if (!parsed.ok) {
      return
    }

    const layout = buildReactFlowState(parsed.data, 'gantt')
    const sectionNodes = layout.nodes.filter((node) => node.id.startsWith('section-'))

    expect(sectionNodes).toHaveLength(3)

    const orderedByY = [...sectionNodes].sort((left, right) => left.position.y - right.position.y)
    expect((orderedByY[0].data as { label?: string }).label).toBe('Development')
    expect((orderedByY[1].data as { label?: string }).label).toBe('Testing')
    expect((orderedByY[2].data as { label?: string }).label).toBe('Release')
  })

  it('keeps dependency edges directed from prerequisite to dependent task', () => {
    const parsed = parseGanttDiagram(fixture('gantt-basic.mmd'))
    expect(parsed.ok).toBe(true)
    if (!parsed.ok) {
      return
    }

    const layout = buildReactFlowState(parsed.data, 'gantt')
    const edgeSummaries = layout.edges.map((edge) => `${edge.source}->${edge.target}`)

    expect(edgeSummaries).toContain('task-a1->task-a2')
    expect(edgeSummaries).toContain('task-a2->task-a4')
    expect(edgeSummaries).toContain('task-a4->task-a5')
  })

  it('parents gantt tasks to their section lane so moving the section moves its tasks', () => {
    const parsed = parseGanttDiagram(fixture('gantt-basic.mmd'))
    expect(parsed.ok).toBe(true)
    if (!parsed.ok) {
      return
    }

    const layout = buildReactFlowState(parsed.data, 'gantt')
    const sectionNode = layout.nodes.find((node) => node.id === 'section-0')
    const taskNode = layout.nodes.find((node) => node.id === 'task-a1')

    expect(sectionNode?.draggable).toBe(true)
    expect(taskNode?.parentNode).toBe('section-0')
    expect(taskNode?.extent).toBe('parent')
  })
})
