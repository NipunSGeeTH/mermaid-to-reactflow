import { parseCommonDirectives } from '../directives'
import type { ParseResult, ParsedEdge, ParsedNode } from '../types'

function createNode(id: string, label: string, extra?: Partial<ParsedNode>): ParsedNode {
  return {
    id,
    label,
    shape: 'rect',
    role: 'stateGroup',
    ...extra,
  }
}

export function parseKanbanDiagram(text: string): ParseResult {
  const lines = text.replace(/\r/g, '').split('\n')
  const nodes = new Map<string, ParsedNode>()
  const edges: ParsedEdge[] = []
  const warnings: string[] = []
  const directives = parseCommonDirectives(text)

  nodes.set('root', createNode('root', 'Kanban board'))

  let seenBoard = false

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index].trim()

    if (!line || line.startsWith('%%')) {
      continue
    }

    if (/^kanban$/i.test(line)) {
      seenBoard = true
      continue
    }

    const columnMatch = line.match(/^([A-Za-z0-9_-]+)\[(.+)\]$/)
    if (columnMatch) {
      const columnId = columnMatch[1]
      const columnLabel = columnMatch[2].trim()
      nodes.set(columnId, createNode(columnId, columnLabel, { parentId: 'root' }))
      edges.push({
        id: `edge-root-${columnId}`,
        source: 'root',
        target: columnId,
        style: 'solid',
        meta: {
          column: columnLabel,
        },
      })
      continue
    }

    warnings.push(`Skipped unsupported kanban statement at line ${index + 1}: ${line}`)
  }

  if (directives.clicks.length > 0 || directives.classDefs.length > 0 || directives.classAssignments.length > 0 || directives.styles.length > 0 || directives.linkStyles.length > 0 || directives.initBlocks.length > 0) {
    warnings.push(
      `Directives extracted: classDef=${directives.classDefs.length}, class=${directives.classAssignments.length}, style=${directives.styles.length}, linkStyle=${directives.linkStyles.length}, click=${directives.clicks.length}`,
    )
  }

  if (!seenBoard) {
    warnings.push('Kanban header not found.')
  }

  return {
    ok: true,
    data: {
      direction: 'TB',
      nodes: Array.from(nodes.values()),
      edges,
      warnings,
    },
  }
}
