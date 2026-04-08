import type { ParseResult, ParsedNode } from '../types'

function normalizeStateName(value: string) {
  return value.trim().replace(/[^A-Za-z0-9_:-]/g, '_')
}

function scopedStateId(raw: string, scopeStack: string[]) {
  const trimmed = raw.trim()
  if (trimmed === '[*]') {
    return scopeStack.length > 0
      ? `start_end__${scopeStack.join('__')}`
      : 'start_end__root'
  }

  const normalized = normalizeStateName(trimmed)
  if (!normalized) {
    return ''
  }

  return scopeStack.length > 0 ? `${scopeStack.join('__')}__${normalized}` : normalized
}

function addNode(map: Map<string, ParsedNode>, id: string, label?: string, parentId?: string) {
  if (!id) {
    return
  }

  const existing = map.get(id)
  map.set(id, {
    id,
    label: label || existing?.label || id,
    shape: id === 'start_end' ? 'circle' : 'round',
    role: 'state',
    parentId: parentId || existing?.parentId,
  })
}

function addGroupNode(map: Map<string, ParsedNode>, id: string, label: string, parentId?: string) {
  if (!id) {
    return
  }

  const existing = map.get(id)
  map.set(id, {
    id,
    label: label || existing?.label || id,
    shape: 'round',
    role: 'stateGroup',
    parentId: parentId || existing?.parentId,
  })
}

export function parseStateDiagram(text: string): ParseResult {
  const lines = text.replace(/\r/g, '').split('\n')
  const nodes = new Map<string, ParsedNode>()
  const edges: { id: string; source: string; target: string; style: 'solid' | 'dotted' | 'thick'; label?: string }[] = []
  const warnings: string[] = []
  const scopeStack: string[] = []

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index].trim()

    if (!line || line.startsWith('%%')) {
      continue
    }

    if (/^stateDiagram(-v2)?\b/i.test(line) || line === '{') {
      continue
    }

    if (line === '}') {
      if (scopeStack.length === 0) {
        warnings.push(`Skipped unmatched closing brace at line ${index + 1}`)
      } else {
        scopeStack.pop()
      }
      continue
    }

    const blockOpen = line.match(/^state\s+([^\s{]+)(?:\s+as\s+(.+?))?\s*\{$/i)
    if (blockOpen) {
      const label = blockOpen[2]?.trim() || blockOpen[1]
      const stateId = scopedStateId(blockOpen[1], scopeStack)
      const parentId = scopeStack.length > 0 ? scopeStack[scopeStack.length - 1] : undefined
      addGroupNode(nodes, stateId, label, parentId)
      scopeStack.push(stateId)
      continue
    }

    if (/^state\s+/i.test(line) && !line.includes('-->')) {
      const blockMatch = line.match(/^state\s+([^\s{]+)(?:\s+as\s+(.+))?/i)
      if (blockMatch) {
        const id = scopedStateId(blockMatch[1], scopeStack)
        const label = blockMatch[2]?.trim() || blockMatch[1]
        addNode(nodes, id, label, scopeStack.length > 0 ? scopeStack[scopeStack.length - 1] : undefined)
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

    const source = scopedStateId((left || '').trim(), scopeStack)
    const target = scopedStateId(targetRaw, scopeStack)

    if (!source || !target) {
      warnings.push(`Skipped malformed transition at line ${index + 1}: ${line}`)
      continue
    }

    const parentId = scopeStack.length > 0 ? scopeStack[scopeStack.length - 1] : undefined
    addNode(nodes, source, source.startsWith('start_end__') ? '[*]' : undefined, parentId)
    addNode(nodes, target, target.startsWith('start_end__') ? '[*]' : undefined, parentId)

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
