import type { DiagramType } from './detectDiagramType'

export type UnsupportedIssue = {
  line: number
  token: string
  message: string
  fallback: string
}

const TOKENS_BY_DIAGRAM: Record<string, string[]> = {
  flowchart: ['classDef', 'class', 'linkStyle', 'click', 'subgraph', 'direction'],
  sequenceDiagram: ['participant', 'note', 'alt', 'opt', 'loop', 'activate', 'deactivate'],
  stateDiagram: ['state', '-->', '{', '}', '[*]'],
  classDiagram: ['class', '<|--', '*--', 'o--'],
  erDiagram: ['||--', '}o--', '::', '{'],
}

const SEQUENCE_MESSAGE_OPERATORS = ['-->>', '->>', '-->', '->', '-x', '--x'] as const

function isLikelySequenceStatement(line: string) {
  const trimmed = line.trim()
  if (!trimmed) {
    return true
  }

  if (/^sequenceDiagram\b/i.test(trimmed)) {
    return true
  }

  if (/^(participant|actor|note|alt|opt|loop|par|rect|break|critical|activate|deactivate|autonumber|box|end)\b/i.test(trimmed)) {
    return true
  }

  if (SEQUENCE_MESSAGE_OPERATORS.some((operator) => trimmed.includes(operator))) {
    return true
  }

  return false
}

function isLikelyFlowchartStatement(line: string) {
  const trimmed = line.trim()
  if (!trimmed) {
    return true
  }

  if (/^(graph|flowchart)\b/i.test(trimmed)) {
    return true
  }

  if (/^(subgraph|direction|end|classDef|class|linkStyle|click|style)\b/i.test(trimmed)) {
    return true
  }

  // Primary flowchart edge operators.
  if (/(-->|-\.->|==>|---)/.test(trimmed)) {
    return true
  }

  // Mermaid v10+ node config syntax.
  if (/@\{\s*shape\s*:/i.test(trimmed)) {
    return true
  }

  // Common node declaration forms, including quoted labels with spaces.
  if (/^[A-Za-z0-9_:-]+(?:\[\[.*\]\]|\[\(.*\)\]|\[.*\]|\{\{.*\}\}|\{.*\}|\(\(.*\)\)|\(\[.*\]\)|\(.*\))$/.test(trimmed)) {
    return true
  }

  // Be tolerant of bracket-wrapped references used in large hand-authored diagrams.
  if (/^\[[A-Za-z0-9_:-]+\]$/.test(trimmed)) {
    return true
  }

  return false
}

export function inspectUnsupportedSyntax(text: string, diagramType: DiagramType): UnsupportedIssue[] {
  const knownTokens = TOKENS_BY_DIAGRAM[diagramType] || []
  const lines = text.replace(/\r/g, '').split('\n')
  const issues: UnsupportedIssue[] = []

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index].trim()
    if (!line || line.startsWith('%%')) {
      continue
    }

    if (knownTokens.length === 0) {
      if (/\b(click|classDef|linkStyle|style)\b/i.test(line)) {
        issues.push({
          line: index + 1,
          token: line.split(/\s+/)[0],
          message: `Directive likely not fully supported for ${diagramType}.`,
          fallback: 'Generic mapping will keep textual representation.',
        })
      }
      continue
    }

    if (diagramType === 'sequenceDiagram' && isLikelySequenceStatement(line)) {
      continue
    }

    if (diagramType === 'flowchart' && isLikelyFlowchartStatement(line)) {
      continue
    }

    if (!knownTokens.some((token) => line.includes(token))) {
      if (/[A-Za-z]/.test(line) && line.length > 12) {
        issues.push({
          line: index + 1,
          token: line.split(/\s+/)[0],
          message: `Potential unsupported syntax for ${diagramType}.`,
          fallback: 'Line is preserved in generic mapping output.',
        })
      }
    }
  }

  return issues
}
