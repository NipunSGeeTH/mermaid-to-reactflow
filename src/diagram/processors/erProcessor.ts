import type { ParseResult, ParsedNode } from '../types'

function addEntity(map: Map<string, ParsedNode>, raw: string) {
  const id = raw.trim().replace(/[^A-Za-z0-9_:-]/g, '_')
  if (!id) {
    return
  }

  const existing = map.get(id)
  map.set(id, {
    id,
    label: existing?.label || raw.trim(),
    shape: 'rect',
  })
}

export function parseErDiagram(text: string): ParseResult {
  const lines = text.replace(/\r/g, '').split('\n')
  const nodes = new Map<string, ParsedNode>()
  const edges: { id: string; source: string; target: string; style: 'solid' | 'dotted' | 'thick'; label?: string }[] = []
  const warnings: string[] = []

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index].trim()
    if (!line || line.startsWith('%%')) {
      continue
    }

    if (/^erDiagram\b/i.test(line) || line === '{' || line === '}') {
      continue
    }

    const relation = line.match(
      /^([A-Za-z0-9_-]+)\s+([|}{o\-.]+)\s+([A-Za-z0-9_-]+)(?:\s*:\s*(.+))?$/,
    )
    if (relation) {
      const left = relation[1]
      const marker = relation[2]
      const right = relation[3]
      const label = relation[4]?.trim()
      addEntity(nodes, left)
      addEntity(nodes, right)
      edges.push({
        id: `er-${left}-${right}-${edges.length + 1}`,
        source: left,
        target: right,
        style: marker.includes('..') ? 'dotted' : 'solid',
        label,
      })
      continue
    }

    const entityOpen = line.match(/^([A-Za-z0-9_-]+)\s*\{$/)
    if (entityOpen) {
      addEntity(nodes, entityOpen[1])
      continue
    }

    if (/^(PK|FK|UK)?\s*[A-Za-z]/.test(line)) {
      continue
    }

    warnings.push(`Skipped unsupported ER statement at line ${index + 1}: ${line}`)
  }

  return {
    ok: true,
    data: {
      direction: 'LR',
      nodes: Array.from(nodes.values()),
      edges,
      warnings,
    },
  }
}
