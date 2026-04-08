import type { ParseResult, ParsedNode } from '../types'

function normalizeStateName(value: string) {
  return value.trim().replace(/^\[\*\]$/, 'start_end').replace(/[^A-Za-z0-9_:-]/g, '_')
}

function addNode(map: Map<string, ParsedNode>, id: string, label?: string) {
  if (!id) {
    return
  }

  const existing = map.get(id)
  map.set(id, {
    id,
    label: label || existing?.label || id,
    shape: id === 'start_end' ? 'circle' : 'round',
  })
}

export function parseStateDiagram(text: string): ParseResult {
  const lines = text.replace(/\r/g, '').split('\n')
  const nodes = new Map<string, ParsedNode>()
  const edges: { id: string; source: string; target: string; style: 'solid' | 'dotted' | 'thick'; label?: string }[] = []
  const warnings: string[] = []

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index].trim()

    if (!line || line.startsWith('%%')) {
      continue
    }

    if (/^stateDiagram(-v2)?\b/i.test(line) || line === '{' || line === '}') {
      continue
    }

    if (/^state\s+/i.test(line) && !line.includes('-->')) {
      const blockMatch = line.match(/^state\s+([^\s{]+)(?:\s+as\s+(.+))?/i)
      if (blockMatch) {
        const id = normalizeStateName(blockMatch[1])
        const label = blockMatch[2]?.trim() || blockMatch[1]
        addNode(nodes, id, label)
      }
      continue
    }

    if (!line.includes('-->')) {
      warnings.push(`Skipped unsupported state statement at line ${index + 1}: ${line}`)
      continue
    }

    const [left, rightRaw] = line.split('-->')
    const right = (rightRaw || '').trim()
    const colon = right.indexOf(':')
    const targetRaw = colon === -1 ? right : right.slice(0, colon).trim()
    const label = colon === -1 ? undefined : right.slice(colon + 1).trim()

    const source = normalizeStateName((left || '').trim())
    const target = normalizeStateName(targetRaw)

    if (!source || !target) {
      warnings.push(`Skipped malformed transition at line ${index + 1}: ${line}`)
      continue
    }

    addNode(nodes, source, source === 'start_end' ? '[*]' : undefined)
    addNode(nodes, target, target === 'start_end' ? '[*]' : undefined)

    edges.push({
      id: `state-${source}-${target}-${edges.length + 1}`,
      source,
      target,
      style: 'solid',
      label,
    })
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
