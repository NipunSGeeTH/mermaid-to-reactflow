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

type ClassStyle = {
  fill?: string
  stroke?: string
  strokeWidth?: string
  color?: string
}

function parseSubgraphStart(line: string): { id: string; title: string } | null {
  const raw = line.trim()
  if (!/^subgraph\b/i.test(raw)) {
    return null
  }

  const withBracket = raw.match(/^subgraph\s+([A-Za-z0-9_:-]+)\s*\[\s*"?([^\]]*?)"?\s*\]$/i)
  if (withBracket) {
    const id = withBracket[1]
    const title = withBracket[2].trim() || id
    return { id, title }
  }

  const withQuotedTitle = raw.match(/^subgraph\s+"(.+)"$/i)
  if (withQuotedTitle) {
    const title = withQuotedTitle[1].trim()
    return { id: title.replace(/\s+/g, '_'), title }
  }

  const plain = raw.match(/^subgraph\s+(.+)$/i)
  if (plain) {
    const value = plain[1].trim()
    return { id: value.replace(/\s+/g, '_'), title: value }
  }

  return null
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

function parseFlowDirection(raw: string): FlowDirection | null {
  const value = raw.trim().toUpperCase() as FlowDirection
  return DIRECTION_SET.has(value) ? value : null
}

function splitNodeParts(raw: string) {
  return raw
    .split(/\s*[&,]\s*/)
    .map((part) => part.trim())
    .filter(Boolean)
}

function parseNodeRefList(rawValue: string): NodeRef[] | null {
  const parts = splitNodeParts(rawValue)
  if (parts.length === 0) {
    return null
  }

  const refs: NodeRef[] = []
  for (const part of parts) {
    const ref = parseNodeRef(part)
    if (!ref) {
      return null
    }
    refs.push(ref)
  }

  return refs
}

function parseClassDefStatement(statement: string): { name: string; style: ClassStyle } | null {
  const matched = statement.match(/^classDef\s+([A-Za-z0-9_-]+)\s+(.+)$/i)
  if (!matched) {
    return null
  }

  const style: ClassStyle = {}
  for (const chunk of matched[2].split(',')) {
    const [rawKey, rawValue] = chunk.split(':').map((part) => part.trim())
    if (!rawKey || !rawValue) {
      continue
    }

    const key = rawKey.toLowerCase()
    if (key === 'fill') {
      style.fill = rawValue
    } else if (key === 'stroke') {
      style.stroke = rawValue
    } else if (key === 'stroke-width') {
      style.strokeWidth = rawValue
    } else if (key === 'color') {
      style.color = rawValue
    }
  }

  return { name: matched[1], style }
}

function parseClassAssignStatement(statement: string): { nodeIds: string[]; className: string } | null {
  const matched = statement.match(/^class\s+(.+)\s+([A-Za-z0-9_-]+)$/i)
  if (!matched) {
    return null
  }

  const nodeIds = matched[1]
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean)

  if (nodeIds.length === 0) {
    return null
  }

  return { nodeIds, className: matched[2] }
}

function parseClickStatement(statement: string):
  | { nodeId: string; href: string; tooltip?: string; target?: string }
  | null {
  const matched = statement.match(/^click\s+([A-Za-z0-9_:-]+)\s+(?:href\s+)?"([^"]+)"(?:\s+"([^"]+)")?(?:\s+(_blank|_self|_parent|_top))?$/i)
  if (!matched) {
    return null
  }

  return {
    nodeId: matched[1],
    href: matched[2],
    tooltip: matched[3],
    target: matched[4],
  }
}

function upsertNode(nodes: Map<string, ParsedNode>, ref: NodeRef, parentId?: string) {
  if (!nodes.has(ref.id)) {
    nodes.set(ref.id, {
      id: ref.id,
      label: ref.label || ref.id,
      shape: ref.shape || 'rect',
      role: 'generic',
      parentId,
    })
    return
  }

  const existing = nodes.get(ref.id)!
  nodes.set(ref.id, {
    ...existing,
    label: ref.label || existing.label,
    shape: ref.shape || existing.shape,
    role: existing.role || 'generic',
    parentId: parentId || existing.parentId,
  })
}

export function parseFlowchart(text: string): ParseResult {
  const lines = text.replace(/\r/g, '').split('\n')
  const nodes = new Map<string, ParsedNode>()
  const edges: ParsedEdge[] = []
  const warnings: string[] = []
  let direction: FlowDirection = 'TB'
  let currentSubgraph: string | null = null
  const subgraphDirections = new Map<string, FlowDirection>()
  const classDefs = new Map<string, ClassStyle>()
  const classAssignments = new Map<string, string>()
  const clickLinks = new Map<string, { href: string; tooltip?: string; target?: string }>()

  for (let lineIndex = 0; lineIndex < lines.length; lineIndex += 1) {
    const fullLine = lines[lineIndex]

    if (!fullLine.trim() || fullLine.trimStart().startsWith('%%')) {
      continue
    }

    // Handle subgraph start
    const subgraphMatch = parseSubgraphStart(fullLine)
    if (subgraphMatch) {
      const subgraphId = subgraphMatch.id
      const subgraphTitle = subgraphMatch.title
      currentSubgraph = subgraphId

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
        const requestedDirection = parseFlowDirection(chunks[1] || '')
        if (requestedDirection) {
          direction = requestedDirection
        }
        continue
      }

      if (/^direction\b/i.test(statement) && currentSubgraph) {
        const requestedDirection = parseFlowDirection(statement.replace(/^direction\s+/i, ''))
        if (requestedDirection) {
          subgraphDirections.set(currentSubgraph, requestedDirection)
          const groupNode = nodes.get(currentSubgraph)
          if (groupNode) {
            nodes.set(currentSubgraph, {
              ...groupNode,
              meta: {
                ...(groupNode.meta || {}),
                subgraphDirection: requestedDirection,
              },
            })
          }
        } else {
          warnings.push(`Skipped unsupported subgraph direction at line ${lineIndex + 1}: ${statement}`)
        }
        continue
      }

      const classDef = parseClassDefStatement(statement)
      if (classDef) {
        classDefs.set(classDef.name, classDef.style)
        continue
      }

      const classAssign = parseClassAssignStatement(statement)
      if (classAssign) {
        for (const nodeId of classAssign.nodeIds) {
          classAssignments.set(nodeId, classAssign.className)
        }
        continue
      }

      const clickStatement = parseClickStatement(statement)
      if (clickStatement) {
        clickLinks.set(clickStatement.nodeId, {
          href: clickStatement.href,
          tooltip: clickStatement.tooltip,
          target: clickStatement.target,
        })
        continue
      }

      const op = findEdgeOperator(statement)
      if (op) {
        const sourceRaw = statement.slice(0, op.index).trim()
        let currentSources = parseNodeRefList(sourceRaw)
        if (!currentSources) {
          return {
            ok: false,
            error: {
              message: `Could not parse source node in statement: "${statement}"`,
              line: lineIndex + 1,
              column,
            },
          }
        }

        let remainder = statement.slice(op.index)
        while (true) {
          const segmentOp = findEdgeOperator(remainder)
          if (!segmentOp) {
            break
          }

          let targetWithLabel = remainder.slice(segmentOp.index + segmentOp.operator.length).trim()
          let label: string | undefined

          if (targetWithLabel.startsWith('|')) {
            const endLabel = targetWithLabel.indexOf('|', 1)
            if (endLabel > 1) {
              label = targetWithLabel.slice(1, endLabel).trim()
              targetWithLabel = targetWithLabel.slice(endLabel + 1).trim()
            }
          }

          const nextOp = findEdgeOperator(targetWithLabel)
          const targetRaw = nextOp
            ? targetWithLabel.slice(0, nextOp.index).trim()
            : targetWithLabel.trim()

          const targets = parseNodeRefList(targetRaw)
          if (!targets) {
            return {
              ok: false,
              error: {
                message: `Could not parse target node in statement: "${statement}"`,
                line: lineIndex + 1,
                column,
              },
            }
          }

          for (const sourceRef of currentSources) {
            upsertNode(nodes, sourceRef, currentSubgraph || undefined)
          }

          for (const target of targets) {
            upsertNode(nodes, target, currentSubgraph || undefined)
          }

          for (const sourceRef of currentSources) {
            for (const target of targets) {
              edges.push({
                id: `e-${sourceRef.id}-${target.id}-${edges.length + 1}`,
                source: sourceRef.id,
                target: target.id,
                style: edgeStyleFromOperator(segmentOp.operator),
                label,
              })
            }
          }

          currentSources = targets
          if (!nextOp) {
            break
          }

          remainder = targetWithLabel.slice(nextOp.index)
        }

        continue
      }

      const standalone = parseNodeRef(statement)
      if (standalone) {
        upsertNode(nodes, standalone, currentSubgraph || undefined)
        continue
      }

      warnings.push(`Skipped unsupported statement at line ${lineIndex + 1}: ${statement}`)
    }
  }

  for (const [subgraphId, subgraphDirection] of subgraphDirections.entries()) {
    const groupNode = nodes.get(subgraphId)
    if (!groupNode) {
      continue
    }

    nodes.set(subgraphId, {
      ...groupNode,
      meta: {
        ...(groupNode.meta || {}),
        subgraphDirection,
      },
    })
  }

  for (const [nodeId, className] of classAssignments.entries()) {
    const node = nodes.get(nodeId)
    if (!node) {
      warnings.push(`Skipped class assignment for unknown node: ${nodeId}`)
      continue
    }

    const classStyle = classDefs.get(className)
    nodes.set(nodeId, {
      ...node,
      meta: {
        ...(node.meta || {}),
        className,
        fill: classStyle?.fill,
        stroke: classStyle?.stroke,
        strokeWidth: classStyle?.strokeWidth,
        color: classStyle?.color,
      },
    })
  }

  for (const [nodeId, clickLink] of clickLinks.entries()) {
    const node = nodes.get(nodeId)
    if (!node) {
      warnings.push(`Skipped click action for unknown node: ${nodeId}`)
      continue
    }

    nodes.set(nodeId, {
      ...node,
      meta: {
        ...(node.meta || {}),
        clickHref: clickLink.href,
        clickTooltip: clickLink.tooltip,
        clickTarget: clickLink.target,
      },
    })
  }

  const data: ParsedFlowchart = {
    direction,
    nodes: Array.from(nodes.values()),
    edges,
    warnings,
  }

  return { ok: true, data }
}
