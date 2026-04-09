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
