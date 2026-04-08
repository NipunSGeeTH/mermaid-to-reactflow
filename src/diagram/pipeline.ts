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

export type PipelineOptions = {
  strict?: boolean
}

const PIPELINE_CACHE_LIMIT = 40
const PIPELINE_CACHE = new Map<string, PipelineResult>()

function cloneResult(result: PipelineResult): PipelineResult {
  return {
    ...result,
    nodes: [...result.nodes],
    edges: [...result.edges],
    warnings: [...result.warnings],
  }
}

function setPipelineCache(key: string, result: PipelineResult) {
  if (PIPELINE_CACHE.has(key)) {
    PIPELINE_CACHE.delete(key)
  }

  PIPELINE_CACHE.set(key, cloneResult(result))
  if (PIPELINE_CACHE.size > PIPELINE_CACHE_LIMIT) {
    const oldestKey = PIPELINE_CACHE.keys().next().value
    if (oldestKey) {
      PIPELINE_CACHE.delete(oldestKey)
    }
  }
}

export function buildDiagramFromMermaid(text: string, options: PipelineOptions = {}): PipelineResult {
  const strictMode = Boolean(options.strict)
  const cacheKey = `${strictMode ? 'strict' : 'permissive'}::${text}`
  const cached = PIPELINE_CACHE.get(cacheKey)
  if (cached) {
    return cloneResult(cached)
  }

  const diagramType = detectDiagramType(text)
  const parsed = parseByDiagramType(text, diagramType)

  if (!parsed.ok) {
    const result = {
      diagramType,
      nodes: [],
      edges: [],
      warnings: [],
      error: `Line ${parsed.error.line}, column ${parsed.error.column}: ${parsed.error.message}`,
    }
    setPipelineCache(cacheKey, result)
    return cloneResult(result)
  }

  if (strictMode && parsed.data.warnings.length > 0) {
    const result = {
      diagramType,
      nodes: [],
      edges: [],
      warnings: parsed.data.warnings,
      error: `Strict mode: ${parsed.data.warnings[0]}`,
    }
    setPipelineCache(cacheKey, result)
    return cloneResult(result)
  }

  try {
    const state = buildReactFlowState(parsed.data, diagramType)
    const result = {
      diagramType,
      ...state,
      warnings: parsed.data.warnings,
      error: null,
    }
    setPipelineCache(cacheKey, result)
    return cloneResult(result)
  } catch (error) {
    const result = {
      diagramType,
      nodes: [],
      edges: [],
      warnings: parsed.data.warnings,
      error: `Layout error: ${error instanceof Error ? error.message : 'unknown error'}`,
    }
    setPipelineCache(cacheKey, result)
    return cloneResult(result)
  }
}
