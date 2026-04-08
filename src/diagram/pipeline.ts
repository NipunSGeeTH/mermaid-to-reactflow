import type { Edge, Node } from 'reactflow'
import { buildReactFlowState } from './layout'
import { parseFlowchart } from './parseFlowchart'

export type PipelineResult = {
  nodes: Node[]
  edges: Edge[]
  warnings: string[]
  error: string | null
}

export function buildDiagramFromMermaid(text: string): PipelineResult {
  const parsed = parseFlowchart(text)

  if (!parsed.ok) {
    return {
      nodes: [],
      edges: [],
      warnings: [],
      error: `Line ${parsed.error.line}, column ${parsed.error.column}: ${parsed.error.message}`,
    }
  }

  try {
    const state = buildReactFlowState(parsed.data)
    return {
      ...state,
      warnings: parsed.data.warnings,
      error: null,
    }
  } catch (error) {
    return {
      nodes: [],
      edges: [],
      warnings: parsed.data.warnings,
      error: `Layout error: ${error instanceof Error ? error.message : 'unknown error'}`,
    }
  }
}
