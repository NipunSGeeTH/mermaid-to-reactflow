import type { ParseResult, ParsedNode } from '../types'

const RELATION_OPERATORS = [
  '<|..',
  '..|>',
  '<|--',
  '--|>',
  '*--',
  '--*',
  'o--',
  '--o',
  '*..',
  '..*',
  'o..',
  '..o',
  '..>',
  '<..',
  '-->',
  '<--',
  '--',
  '..',
] as const

function addNode(map: Map<string, ParsedNode>, raw: string) {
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

function extractEntityName(fragment: string, pick: 'first' | 'last') {
  const tokens = Array.from(fragment.matchAll(/[A-Za-z_][A-Za-z0-9_:.-]*/g)).map((m) => m[0])
  if (tokens.length === 0) {
    return ''
  }

  return pick === 'first' ? tokens[0] : tokens[tokens.length - 1]
}

function findRelation(line: string) {
  let best: { operator: string; index: number } | null = null

  for (const operator of RELATION_OPERATORS) {
    const index = line.indexOf(operator)
    if (index === -1) {
      continue
    }

    if (!best || index < best.index) {
      best = { operator, index }
    }
  }

  return best
}

export function parseClassDiagram(text: string): ParseResult {
  const lines = text.replace(/\r/g, '').split('\n')
  const nodes = new Map<string, ParsedNode>()
  const edges: { id: string; source: string; target: string; style: 'solid' | 'dotted' | 'thick'; label?: string }[] = []
  const warnings: string[] = []

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index].trim()
    if (!line || line.startsWith('%%')) {
      continue
    }

    if (/^classDiagram\b/i.test(line) || line === '{' || line === '}') {
      continue
    }

    if (/^class\s+/i.test(line) && !line.includes(':')) {
      const className = line.replace(/^class\s+/i, '').trim().replace(/\s*\{.*$/, '')
      addNode(nodes, className)
      continue
    }

    const relation = findRelation(line)
    if (relation) {
      const leftChunk = line.slice(0, relation.index).trim()
      const rightWithLabel = line.slice(relation.index + relation.operator.length).trim()
      const colon = rightWithLabel.indexOf(':')
      const rightChunk = colon === -1 ? rightWithLabel : rightWithLabel.slice(0, colon).trim()
      const label = colon === -1 ? undefined : rightWithLabel.slice(colon + 1).trim()
      const left = extractEntityName(leftChunk, 'last')
      const right = extractEntityName(rightChunk, 'first')

      if (!left || !right) {
        warnings.push(`Skipped malformed class relation at line ${index + 1}: ${line}`)
        continue
      }

      addNode(nodes, left)
      addNode(nodes, right)
      edges.push({
        id: `class-${left}-${right}-${edges.length + 1}`,
        source: left.replace(/[^A-Za-z0-9_:-]/g, '_'),
        target: right.replace(/[^A-Za-z0-9_:-]/g, '_'),
        style: relation.operator.includes('..') ? 'dotted' : 'solid',
        label,
      })
      continue
    }

    if (/^class\s+/i.test(line) || line.includes(':')) {
      const ref = line.replace(/^class\s+/i, '').split(':')[0].trim().split(/\s+/)[0]
      addNode(nodes, ref)
      continue
    }

    warnings.push(`Skipped unsupported class statement at line ${index + 1}: ${line}`)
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
