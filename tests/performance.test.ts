import { describe, expect, it } from 'vitest'
import { buildDiagramFromMermaid } from '../src/diagram/pipeline'

function largeFlowchart(nodeCount: number) {
  const lines: string[] = ['flowchart LR']
  for (let i = 1; i <= nodeCount; i += 1) {
    lines.push(`N${i}[Node ${i}]`)
    if (i > 1) {
      lines.push(`N${i - 1} --> N${i}`)
    }
  }
  return lines.join('\n')
}

describe('pipeline performance', () => {
  it('parses and lays out a 240-node flowchart within a reasonable time budget', () => {
    const source = largeFlowchart(240)
    const start = Date.now()
    const result = buildDiagramFromMermaid(source)
    const elapsedMs = Date.now() - start

    expect(result.error).toBeNull()
    expect(result.nodes).toHaveLength(240)
    expect(result.edges).toHaveLength(239)
    expect(elapsedMs).toBeLessThan(4000)
  })
})
