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
    role: 'class',
    sections: existing?.sections,
  })
}

function ensureClassNode(
  map: Map<string, ParsedNode>,
  className: string,
): ParsedNode {
  const id = className.trim().replace(/[^A-Za-z0-9_:-]/g, '_')
  const existing = map.get(id)
  const node: ParsedNode = {
    id,
    label: existing?.label || className.trim(),
    shape: 'rect',
    role: 'class',
    sections: existing?.sections || [
      { title: 'Attributes', items: [] },
      { title: 'Methods', items: [] },
    ],
  }
  map.set(id, node)
  return node
}

function pushClassMember(node: ParsedNode, member: string) {
  const normalized = member.trim()
  if (!normalized) {
    return
  }

  const sections = node.sections || [
    { title: 'Attributes', items: [] },
    { title: 'Methods', items: [] },
  ]
  const methodSection = sections.find((section) => section.title === 'Methods')
  const attributeSection = sections.find((section) => section.title === 'Attributes')
  const targetSection = normalized.includes('(') ? methodSection : attributeSection

  if (targetSection && !targetSection.items.includes(normalized)) {
    targetSection.items.push(normalized)
  }

  node.sections = sections
  node.role = 'class'
}

function splitClassSignature(line: string) {
  const signature = line.split(':')[0].replace(/^class\s+/i, '').trim()
  const match = signature.match(/^([A-Za-z0-9_:-]+)(?:\s*\{(.+)\})?$/)
  if (!match) {
    return { name: '', inlineMembers: [] as string[] }
  }

  const inlineMembers = match[2]
    ? match[2]
        .split(';')
        .map((entry) => entry.trim())
        .filter(Boolean)
    : []

  return {
    name: match[1],
    inlineMembers,
  }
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
  let activeClassId: string | null = null

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index].trim()
    if (!line || line.startsWith('%%')) {
      continue
    }

    if (/^classDiagram\b/i.test(line) || line === '{' || line === '}') {
      if (line === '}' ) {
        activeClassId = null
      }
      continue
    }

    const blockOpen = line.match(/^class\s+([A-Za-z0-9_:-]+)\s*\{$/i)
    if (blockOpen) {
      const classNode = ensureClassNode(nodes, blockOpen[1])
      activeClassId = classNode.id
      continue
    }

    if (activeClassId && !findRelation(line) && !/^class\s+/i.test(line)) {
      const memberNode = nodes.get(activeClassId)
      if (memberNode) {
        pushClassMember(memberNode, line)
      }
      continue
    }

    if (/^class\s+/i.test(line) && !line.includes(':')) {
      const parsedClass = splitClassSignature(line)
      if (parsedClass.name) {
        const classNode = ensureClassNode(nodes, parsedClass.name)
        for (const member of parsedClass.inlineMembers) {
          pushClassMember(classNode, member)
        }
      }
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
      const right = extractEntityName(rightChunk, 'last')

      if (!left || !right) {
        warnings.push(`Skipped malformed class relation at line ${index + 1}: ${line}`)
        continue
      }

      addNode(nodes, left)
      addNode(nodes, right)
      if (nodes.get(left)) {
        nodes.get(left)!.role = 'class'
      }
      if (nodes.get(right)) {
        nodes.get(right)!.role = 'class'
      }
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
      const ref = splitClassSignature(line).name || line.replace(/^class\s+/i, '').split(':')[0].trim().split(/\s+/)[0]
      if (ref) {
        ensureClassNode(nodes, ref)
        const memberPart = line.split(':').slice(1).join(':').trim()
        if (memberPart) {
          pushClassMember(nodes.get(ref)!, memberPart)
        }
      }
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
