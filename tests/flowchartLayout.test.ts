import { describe, expect, it } from 'vitest'
import { buildReactFlowState } from '../src/diagram/layout'
import { parseFlowchartDiagram } from '../src/diagram/processors/flowchartProcessor'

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
})
