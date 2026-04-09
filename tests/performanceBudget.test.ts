import { describe, expect, it } from 'vitest'
import { buildDiagramFromMermaid } from '../src/diagram/pipeline'

function largeFlowchart(nodeCount: number) {
  const lines: string[] = ['flowchart LR']
  for (let index = 1; index <= nodeCount; index += 1) {
    lines.push(`N${index}[Node ${index}]`)
    if (index > 1) {
      lines.push(`N${index - 1} --> N${index}`)
    }
  }
  return lines.join('\n')
}

describe('performance budget', () => {
  it('meets parse/layout budget for 100 nodes', () => {
    const source = largeFlowchart(100)
    const started = Date.now()
    const result = buildDiagramFromMermaid(source)
    const elapsed = Date.now() - started

    expect(result.error).toBeNull()
    expect(result.nodes.length).toBe(100)
    expect(elapsed).toBeLessThan(1500)
  })

  it('meets parse/layout budget for 500 nodes', () => {
    const source = largeFlowchart(500)
    const started = Date.now()
    const result = buildDiagramFromMermaid(source)
    const elapsed = Date.now() - started

    expect(result.error).toBeNull()
    expect(result.nodes.length).toBe(500)
    expect(elapsed).toBeLessThan(6000)
  })

  it('meets parse/layout budget for 1000 nodes', () => {
    const source = largeFlowchart(1000)
    const started = Date.now()
    const result = buildDiagramFromMermaid(source)
    const elapsed = Date.now() - started

    expect(result.error).toBeNull()
    expect(result.nodes.length).toBe(1000)
    expect(elapsed).toBeLessThan(12000)
  })
})
