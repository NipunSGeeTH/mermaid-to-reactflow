import type { Edge, Node } from 'reactflow'
import { detectDiagramType, type DiagramType } from './detectDiagramType'
import { buildReactFlowState } from './layout'
import { parseByDiagramType } from './processors/registry'

export type PipelineResult = {
  diagramType: DiagramType
  nodes: Node[]
  edges: Edge[]
  warnings: string[]
  error: string | null
}

export function buildDiagramFromMermaid(text: string): PipelineResult {
  const diagramType = detectDiagramType(text)
  const parsed = parseByDiagramType(text, diagramType)

  if (!parsed.ok) {
    return {
      diagramType,
      nodes: [],
      edges: [],
      warnings: [],
      error: `Line ${parsed.error.line}, column ${parsed.error.column}: ${parsed.error.message}`,
    }
  }

  try {
    const state = buildReactFlowState(parsed.data, diagramType)
    return {
      diagramType,
      ...state,
      warnings: parsed.data.warnings,
      error: null,
    }
  } catch (error) {
    return {
      diagramType,
      nodes: [],
      edges: [],
      warnings: parsed.data.warnings,
      error: `Layout error: ${error instanceof Error ? error.message : 'unknown error'}`,
    }
  }
}
