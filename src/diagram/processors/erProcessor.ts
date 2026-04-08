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
    role: 'entity',
    sections: existing?.sections,
  })
}

function ensureEntityNode(map: Map<string, ParsedNode>, raw: string) {
  const id = raw.trim().replace(/[^A-Za-z0-9_:-]/g, '_')
  const existing = map.get(id)
  const node: ParsedNode = {
    id,
    label: existing?.label || raw.trim(),
    shape: 'rect',
    role: 'entity',
    sections: existing?.sections || [{ title: 'Fields', items: [] }],
  }
  map.set(id, node)
  return node
}

function pushEntityField(node: ParsedNode, field: string) {
  const normalized = field.trim()
  if (!normalized) {
    return
  }

  const sections = node.sections || [{ title: 'Fields', items: [] }]
  if (!sections[0].items.includes(normalized)) {
    sections[0].items.push(normalized)
  }
  node.sections = sections
  node.role = 'entity'
}

function parseFieldLine(line: string) {
  const cleaned = line.replace(/\s+/g, ' ').trim()
  const fieldMatch = cleaned.match(/^([A-Za-z0-9_:-]+)\s+([A-Za-z0-9_:-]+)(?:\s+(PK|FK|UK))?$/i)
  if (fieldMatch) {
    const [, type, name, key] = fieldMatch
    return `${name}: ${type}${key ? ` ${key.toUpperCase()}` : ''}`
  }

  return cleaned
}

export function parseErDiagram(text: string): ParseResult {
  const lines = text.replace(/\r/g, '').split('\n')
  const nodes = new Map<string, ParsedNode>()
  const edges: { id: string; source: string; target: string; style: 'solid' | 'dotted' | 'thick'; label?: string }[] = []
  const warnings: string[] = []
  let activeEntityId: string | null = null

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index].trim()
    if (!line || line.startsWith('%%')) {
      continue
    }

    if (/^erDiagram\b/i.test(line) || line === '{' || line === '}') {
      if (line === '}') {
        activeEntityId = null
      }
      continue
    }

    const blockOpen = line.match(/^([A-Za-z0-9_-]+)\s*\{$/)
    if (blockOpen) {
      const node = ensureEntityNode(nodes, blockOpen[1])
      activeEntityId = node.id
      continue
    }

    if (activeEntityId && !line.includes('|') && !line.includes('--') && !line.includes('..')) {
      const node = nodes.get(activeEntityId)
      if (node) {
        pushEntityField(node, parseFieldLine(line))
      }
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
      if (nodes.get(left)) {
        nodes.get(left)!.role = 'entity'
      }
      if (nodes.get(right)) {
        nodes.get(right)!.role = 'entity'
      }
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
      ensureEntityNode(nodes, entityOpen[1])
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
