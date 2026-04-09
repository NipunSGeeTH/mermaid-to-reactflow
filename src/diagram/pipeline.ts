import type { Edge, Node } from 'reactflow'
import { detectDiagramType, type DiagramType } from './detectDiagramType'
import { buildReactFlowState } from './layout'
import { parseByDiagramType } from './processors/registry'
import { inspectUnsupportedSyntax } from './unsupportedInspector'
import { validateAndSanitizeMermaid } from './validation'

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

function hashText(value: string) {
  let hash = 5381
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash * 33) ^ value.charCodeAt(index)
  }
  return (hash >>> 0).toString(16)
}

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
  const sanitized = validateAndSanitizeMermaid(text)
  const cacheKey = `${strictMode ? 'strict' : 'permissive'}::${hashText(sanitized.sanitizedText)}`
  const cached = PIPELINE_CACHE.get(cacheKey)
  if (cached) {
    return cloneResult(cached)
  }

  const diagramType = detectDiagramType(sanitized.sanitizedText)
  const parsed = parseByDiagramType(sanitized.sanitizedText, diagramType)
  const inspectorWarnings = inspectUnsupportedSyntax(sanitized.sanitizedText, diagramType)
    .map((issue) => `Line ${issue.line}: ${issue.message} [${issue.token}] -> ${issue.fallback}`)
  const validationWarnings = sanitized.issues.map((issue) =>
    `Line ${issue.line}: ${issue.message}${issue.suggestion ? ` Suggestion: ${issue.suggestion}` : ''}`,
  )

  if (!parsed.ok) {
    const result = {
      diagramType,
      nodes: [],
      edges: [],
      warnings: [...validationWarnings, ...inspectorWarnings],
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
      warnings: [...validationWarnings, ...parsed.data.warnings, ...inspectorWarnings],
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
      warnings: [...validationWarnings, ...parsed.data.warnings, ...inspectorWarnings],
      error: null,
    }
    setPipelineCache(cacheKey, result)
    return cloneResult(result)
  } catch (error) {
    const result = {
      diagramType,
      nodes: [],
      edges: [],
      warnings: [...validationWarnings, ...parsed.data.warnings, ...inspectorWarnings],
      error: `Layout error: ${error instanceof Error ? error.message : 'unknown error'}`,
    }
    setPipelineCache(cacheKey, result)
    return cloneResult(result)
  }
}
