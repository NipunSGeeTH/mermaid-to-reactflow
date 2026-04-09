import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { buildReactFlowState } from '../src/diagram/layout'
import { parseFlowchartDiagram } from '../src/diagram/processors/flowchartProcessor'

function fixture(name: string) {
  return readFileSync(join(process.cwd(), 'tests', 'fixtures', name), 'utf8')
}

describe('flowchart subgraph layout', () => {
  it('uses subgraph direction metadata to arrange child nodes', () => {
    const source = `flowchart TB
      subgraph ClusterA
        direction LR
        A --> B --> C
      end`

    const parsed = parseFlowchartDiagram(source)
    expect(parsed.ok).toBe(true)
    if (!parsed.ok) {
      return
    }

    const layout = buildReactFlowState(parsed.data, 'flowchart')
    const nodeA = layout.nodes.find((node) => node.id === 'A')
    const nodeB = layout.nodes.find((node) => node.id === 'B')
    const nodeC = layout.nodes.find((node) => node.id === 'C')

    expect(nodeA).toBeDefined()
    expect(nodeB).toBeDefined()
    expect(nodeC).toBeDefined()

    expect((nodeA?.position.x || 0) < (nodeB?.position.x || 0)).toBe(true)
    expect((nodeB?.position.x || 0) < (nodeC?.position.x || 0)).toBe(true)
  })

  it('assigns side handles for flowchart edges based on relative node positions', () => {
    const source = `flowchart LR
      A@{ shape: hexagon } --> B@{ shape: cylinder }
      B --> C@{ shape: parallelogram }`

    const parsed = parseFlowchartDiagram(source)
    expect(parsed.ok).toBe(true)
    if (!parsed.ok) {
      return
    }

    const layout = buildReactFlowState(parsed.data, 'flowchart')
    const edgeAB = layout.edges.find((edge) => edge.source === 'A' && edge.target === 'B')
    const edgeBC = layout.edges.find((edge) => edge.source === 'B' && edge.target === 'C')

    expect(edgeAB?.type).toBe('flowchartShapeEdge')
    expect((edgeAB?.data as { sourceShape?: string } | undefined)?.sourceShape).toBe('hexagon')
    expect((edgeAB?.data as { targetShape?: string } | undefined)?.targetShape).toBe('cylinder')
    expect(edgeAB?.sourceHandle).toBe('s-right')
    expect(edgeAB?.targetHandle).toBe('t-left')
    expect(edgeBC?.type).toBe('flowchartShapeEdge')
    expect(edgeBC?.sourceHandle).toBe('s-right')
    expect(edgeBC?.targetHandle).toBe('t-left')
  })

  it('uses top/bottom handles for vertical flow connections', () => {
    const source = `flowchart TB
      A@{ shape: cylinder } --> B@{ shape: hexagon }
      B --> C@{ shape: diamond }`

    const parsed = parseFlowchartDiagram(source)
    expect(parsed.ok).toBe(true)
    if (!parsed.ok) {
      return
    }

    const layout = buildReactFlowState(parsed.data, 'flowchart')
    const edgeAB = layout.edges.find((edge) => edge.source === 'A' && edge.target === 'B')
    const edgeBC = layout.edges.find((edge) => edge.source === 'B' && edge.target === 'C')

    expect(edgeAB?.sourceHandle).toBe('s-bottom')
    expect(edgeAB?.targetHandle).toBe('t-top')
    expect(edgeBC?.sourceHandle).toBe('s-bottom')
    expect(edgeBC?.targetHandle).toBe('t-top')
  })

  it('keeps enterprise flowchart spread out with grouped bounds', () => {
    const parsed = parseFlowchartDiagram(fixture('flowchart-enterprise.mmd'))
    expect(parsed.ok).toBe(true)
    if (!parsed.ok) {
      return
    }

    const layout = buildReactFlowState(parsed.data, 'flowchart')
    const xs = layout.nodes.map((node) => node.position.x)
    const ys = layout.nodes.map((node) => node.position.y)

    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(1200)
    expect(Math.max(...ys) - Math.min(...ys)).toBeGreaterThan(700)

    const groupNodes = layout.nodes.filter((node) => node.type === 'flowGroupNode')
    expect(groupNodes.length).toBeGreaterThanOrEqual(8)

    const serviceNode = layout.nodes.find((node) => node.id === 'S4')
    expect(serviceNode?.parentNode).toBe('CORE')
  })
})
