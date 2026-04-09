import type {
  FlowDirection,
  NodeShape,
  ParseResult,
  ParsedEdge,
  ParsedFlowchart,
  ParsedNode,
} from './types'

const DIRECTION_SET = new Set<FlowDirection>(['TB', 'LR', 'RL', 'BT'])
const EDGE_OPERATORS = ['-.->', '-->', '==>', '---'] as const

type NodeRef = {
  id: string
  label?: string
  shape?: NodeShape
}

function parseNodeRef(rawValue: string): NodeRef | null {
  const raw = rawValue.trim()

  const circle = raw.match(/^([A-Za-z0-9_:-]+)\(\((.+)\)\)$/)
  if (circle) {
    return { id: circle[1], label: circle[2].trim(), shape: 'circle' }
  }

  const diamond = raw.match(/^([A-Za-z0-9_:-]+)\{(.+)\}$/)
  if (diamond) {
    return { id: diamond[1], label: diamond[2].trim(), shape: 'diamond' }
  }

  const stadium = raw.match(/^([A-Za-z0-9_:-]+)\(\[(.+)\]\)$/)
  if (stadium) {
    return { id: stadium[1], label: stadium[2].trim(), shape: 'stadium' }
  }

  const round = raw.match(/^([A-Za-z0-9_:-]+)\((.+)\)$/)
  if (round) {
    return { id: round[1], label: round[2].trim(), shape: 'round' }
  }

  const rect = raw.match(/^([A-Za-z0-9_:-]+)\[(.+)\]$/)
  if (rect) {
    return { id: rect[1], label: rect[2].trim(), shape: 'rect' }
  }

  const plain = raw.match(/^([A-Za-z0-9_:-]+)$/)
  if (plain) {
    return { id: plain[1] }
  }

  return null
}

function findEdgeOperator(statement: string): { operator: string; index: number } | null {
  let best: { operator: string; index: number } | null = null

  for (const operator of EDGE_OPERATORS) {
    const index = statement.indexOf(operator)
    if (index === -1) {
      continue
    }

    if (!best || index < best.index) {
      best = { operator, index }
    }
  }

  return best
}

function edgeStyleFromOperator(operator: string): ParsedEdge['style'] {
  if (operator === '-.->') {
    return 'dotted'
  }

  if (operator === '==>') {
    return 'thick'
  }

  return 'solid'
}

export function parseFlowchart(text: string): ParseResult {
  const lines = text.replace(/\r/g, '').split('\n')
  const nodes = new Map<string, ParsedNode>()
  const edges: ParsedEdge[] = []
  const warnings: string[] = []
  let direction: FlowDirection = 'TB'
  let currentSubgraph: string | null = null
  const subgraphs = new Map<string, string>() // id -> title

  for (let lineIndex = 0; lineIndex < lines.length; lineIndex += 1) {
    const fullLine = lines[lineIndex]

    if (!fullLine.trim() || fullLine.trimStart().startsWith('%%')) {
      continue
    }

    // Handle subgraph start
    const subgraphMatch = fullLine.match(/^\s*subgraph\s+([A-Za-z0-9_-]+)\s*\[\s*"?([^"]*)?"?\s*\]/)
    if (subgraphMatch) {
      const subgraphId = subgraphMatch[1]
      const subgraphTitle = subgraphMatch[2] || subgraphId
      currentSubgraph = subgraphId
      subgraphs.set(subgraphId, subgraphTitle)

      // Add subgraph as a group node
      nodes.set(subgraphId, {
        id: subgraphId,
        label: subgraphTitle,
        shape: 'rect',
        role: 'stateGroup',
      })
      continue
    }

    // Handle subgraph end
    if (fullLine.trim() === 'end') {
      currentSubgraph = null
      continue
    }

    const statements = fullLine.split(';')
    let searchStart = 0

    for (const part of statements) {
      const statement = part.trim()
      if (!statement) {
        searchStart += part.length + 1
        continue
      }

      const rawColumn = fullLine.indexOf(statement, searchStart)
      const column = rawColumn === -1 ? 1 : rawColumn + 1
      searchStart = rawColumn === -1 ? searchStart : rawColumn + statement.length

      if (/^(graph|flowchart)\b/.test(statement)) {
        const chunks = statement.split(/\s+/)
        const requestedDirection = (chunks[1] || '').toUpperCase() as FlowDirection
        if (DIRECTION_SET.has(requestedDirection)) {
          direction = requestedDirection
        }
        continue
      }

      const op = findEdgeOperator(statement)
      if (op) {
        const sourceRaw = statement.slice(0, op.index).trim()
        const targetWithLabel = statement.slice(op.index + op.operator.length).trim()

        const source = parseNodeRef(sourceRaw)
        if (!source) {
          return {
            ok: false,
            error: {
              message: `Could not parse source node in statement: "${statement}"`,
              line: lineIndex + 1,
              column,
            },
          }
        }

        let label: string | undefined
        let targetRaw = targetWithLabel
        if (targetWithLabel.startsWith('|')) {
          const endLabel = targetWithLabel.indexOf('|', 1)
          if (endLabel > 1) {
            label = targetWithLabel.slice(1, endLabel).trim()
            targetRaw = targetWithLabel.slice(endLabel + 1).trim()
          }
        }

        const target = parseNodeRef(targetRaw)
        if (!target) {
          return {
            ok: false,
            error: {
              message: `Could not parse target node in statement: "${statement}"`,
              line: lineIndex + 1,
              column,
            },
          }
        }

        for (const ref of [source, target]) {
          if (!nodes.has(ref.id)) {
            nodes.set(ref.id, {
              id: ref.id,
              label: ref.label || ref.id,
              shape: ref.shape || 'rect',
              role: 'generic',
              parentId: currentSubgraph || undefined,
            })
          } else {
            const existing = nodes.get(ref.id)!
            nodes.set(ref.id, {
              ...existing,
              label: ref.label || existing.label,
              shape: ref.shape || existing.shape,
              role: existing.role || 'generic',
              parentId: currentSubgraph || existing.parentId,
            })
          }
        }

        edges.push({
          id: `e-${source.id}-${target.id}-${edges.length + 1}`,
          source: source.id,
          target: target.id,
          style: edgeStyleFromOperator(op.operator),
          label,
        })

        continue
      }

      const standalone = parseNodeRef(statement)
      if (standalone) {
        const existing = nodes.get(standalone.id)
        nodes.set(standalone.id, {
          id: standalone.id,
          label: standalone.label || existing?.label || standalone.id,
          shape: standalone.shape || existing?.shape || 'rect',
          role: existing?.role || 'generic',
          parentId: currentSubgraph || existing?.parentId,
        })
        continue
      }

      warnings.push(`Skipped unsupported statement at line ${lineIndex + 1}: ${statement}`)
    }
  }

  const data: ParsedFlowchart = {
    direction,
    nodes: Array.from(nodes.values()),
    edges,
    warnings,
  }

  return { ok: true, data }
}
