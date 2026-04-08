import type { ParseResult, ParsedEdge, ParsedNode } from '../types'

const MESSAGE_OPERATORS = ['-->>', '->>', '-->', '->', '-x', '--x'] as const

function getId(raw: string) {
  return raw.trim().split(/\s+/)[0]
}

function addNode(map: Map<string, ParsedNode>, id: string, label?: string) {
  if (!id) {
    return
  }

  const existing = map.get(id)
  map.set(id, {
    id,
    label: label || existing?.label || id,
    shape: 'rect',
  })
}

function findMessageOperator(line: string) {
  let best: { op: string; index: number } | null = null
  for (const op of MESSAGE_OPERATORS) {
    const index = line.indexOf(op)
    if (index === -1) {
      continue
    }

    if (!best || index < best.index) {
      best = { op, index }
    }
  }

  return best
}

export function parseSequenceDiagram(text: string): ParseResult {
  const lines = text.replace(/\r/g, '').split('\n')
  const nodes = new Map<string, ParsedNode>()
  const edges: ParsedEdge[] = []
  const warnings: string[] = []

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index].trim()
    if (!line || line.startsWith('%%')) {
      continue
    }

    if (/^sequenceDiagram\b/i.test(line) || /^autonumber\b/i.test(line)) {
      continue
    }

    if (/^(participant|actor)\b/i.test(line)) {
      const match = line.match(/^(participant|actor)\s+([^\s]+)(?:\s+as\s+(.+))?$/i)
      if (!match) {
        warnings.push(`Skipped malformed participant declaration at line ${index + 1}`)
        continue
      }

      const id = match[2]
      const label = match[3]?.trim() || id
      addNode(nodes, id, label)
      continue
    }

    const op = findMessageOperator(line)
    if (!op) {
      warnings.push(`Skipped unsupported sequence statement at line ${index + 1}: ${line}`)
      continue
    }

    const sourceRaw = line.slice(0, op.index).trim()
    const right = line.slice(op.index + op.op.length).trim()
    const colon = right.indexOf(':')
    const targetRaw = colon === -1 ? right : right.slice(0, colon).trim()
    const label = colon === -1 ? undefined : right.slice(colon + 1).trim()

    const source = getId(sourceRaw)
    const target = getId(targetRaw)

    if (!source || !target) {
      warnings.push(`Skipped malformed message at line ${index + 1}: ${line}`)
      continue
    }

    addNode(nodes, source)
    addNode(nodes, target)
    edges.push({
      id: `seq-${source}-${target}-${edges.length + 1}`,
      source,
      target,
      style: op.op.includes('--') ? 'dotted' : 'solid',
      label,
    })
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
