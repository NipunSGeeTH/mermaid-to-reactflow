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
  shape?: NodeShape
  icon?: string
  strokeDasharray?: string
}

type ClickAction =
  | { mode: 'href'; href: string; tooltip?: string; target?: string }
  | { mode: 'action'; action: string; args?: string; tooltip?: string }

type LinkStyleDirective = {
  indexes: number[] | null
  style?: ClassStyle
  className?: string
}

function normalizeShapeName(rawShape: string): NodeShape | null {
  const normalized = rawShape.trim().toLowerCase()
  const aliases: Record<string, NodeShape> = {
    rect: 'rect',
    rectangle: 'rect',
    rounded: 'round',
    round: 'round',
    circle: 'circle',
    diamond: 'diamond',
    rhombus: 'diamond',
    stadium: 'stadium',
    pill: 'stadium',
    hexagon: 'hexagon',
    para: 'parallelogram',
    parallelogram: 'parallelogram',
    parallelogramalt: 'parallelogramAlt',
    cylinder: 'cylinder',
    cyl: 'cylinder',
    database: 'cylinder',
    trapezoid: 'trapezoid',
    trapezoidalt: 'trapezoidAlt',
    subroutine: 'subroutine',
  }

  return aliases[normalized] || null
}

function parseNodeConfig(raw: string): { shape?: NodeShape; label?: string } {
  const shapeMatch = raw.match(/\bshape\s*:\s*([A-Za-z0-9_-]+)/i)
  const labelMatch = raw.match(/\blabel\s*:\s*"([^"]+)"/i)

  return {
    shape: shapeMatch ? normalizeShapeName(shapeMatch[1]) || undefined : undefined,
    label: labelMatch ? labelMatch[1].trim() : undefined,
  }
}

function extractAnnotatedNode(rawValue: string): { base: string; config: { shape?: NodeShape; label?: string } } {
  const match = rawValue.trim().match(/^(.*?)\s*@\{\s*(.+)\s*\}\s*$/)
  if (!match) {
    return { base: rawValue.trim(), config: {} }
  }

  return {
    base: match[1].trim(),
    config: parseNodeConfig(match[2]),
  }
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
  const { base, config } = extractAnnotatedNode(rawValue)
  const raw = base

  const circle = raw.match(/^([A-Za-z0-9_:-]+)\(\((.+)\)\)$/)
  if (circle) {
    return { id: circle[1], label: config.label || circle[2].trim(), shape: config.shape || 'circle' }
  }

  const hexagon = raw.match(/^([A-Za-z0-9_:-]+)\{\{(.+)\}\}$/)
  if (hexagon) {
    return { id: hexagon[1], label: config.label || hexagon[2].trim(), shape: config.shape || 'hexagon' }
  }

  const diamond = raw.match(/^([A-Za-z0-9_:-]+)\{(.+)\}$/)
  if (diamond) {
    return { id: diamond[1], label: config.label || diamond[2].trim(), shape: config.shape || 'diamond' }
  }

  const subroutine = raw.match(/^([A-Za-z0-9_:-]+)\[\[(.+)\]\]$/)
  if (subroutine) {
    return { id: subroutine[1], label: config.label || subroutine[2].trim(), shape: config.shape || 'subroutine' }
  }

  const cylinder = raw.match(/^([A-Za-z0-9_:-]+)\[\((.+)\)\]$/)
  if (cylinder) {
    return { id: cylinder[1], label: config.label || cylinder[2].trim(), shape: config.shape || 'cylinder' }
  }

  const parallelogram = raw.match(/^([A-Za-z0-9_:-]+)\[\/(.+)\/\]$/)
  if (parallelogram) {
    return { id: parallelogram[1], label: config.label || parallelogram[2].trim(), shape: config.shape || 'parallelogram' }
  }

  const parallelogramAlt = raw.match(/^([A-Za-z0-9_:-]+)\[\\(.+)\\\]$/)
  if (parallelogramAlt) {
    return { id: parallelogramAlt[1], label: config.label || parallelogramAlt[2].trim(), shape: config.shape || 'parallelogramAlt' }
  }

  const trapezoid = raw.match(/^([A-Za-z0-9_:-]+)\[\\(.+)\/\]$/)
  if (trapezoid) {
    return { id: trapezoid[1], label: config.label || trapezoid[2].trim(), shape: config.shape || 'trapezoid' }
  }

  const trapezoidAlt = raw.match(/^([A-Za-z0-9_:-]+)\[\/(.+)\\\]$/)
  if (trapezoidAlt) {
    return { id: trapezoidAlt[1], label: config.label || trapezoidAlt[2].trim(), shape: config.shape || 'trapezoidAlt' }
  }

  const stadium = raw.match(/^([A-Za-z0-9_:-]+)\(\[(.+)\]\)$/)
  if (stadium) {
    return { id: stadium[1], label: config.label || stadium[2].trim(), shape: config.shape || 'stadium' }
  }

  const round = raw.match(/^([A-Za-z0-9_:-]+)\((.+)\)$/)
  if (round) {
    return { id: round[1], label: config.label || round[2].trim(), shape: config.shape || 'round' }
  }

  const rect = raw.match(/^([A-Za-z0-9_:-]+)\[(.+)\]$/)
  if (rect) {
    return { id: rect[1], label: config.label || rect[2].trim(), shape: config.shape || 'rect' }
  }

  const plain = raw.match(/^([A-Za-z0-9_:-]+)$/)
  if (plain) {
    return {
      id: plain[1],
      label: config.label,
      shape: config.shape,
    }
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
  const parts: string[] = []
  let current = ''
  let parenDepth = 0
  let bracketDepth = 0
  let braceDepth = 0
  let inQuote = false

  for (let index = 0; index < raw.length; index += 1) {
    const ch = raw[index]

    if (ch === '"') {
      inQuote = !inQuote
      current += ch
      continue
    }

    if (!inQuote) {
      if (ch === '(') parenDepth += 1
      if (ch === ')') parenDepth = Math.max(parenDepth - 1, 0)
      if (ch === '[') bracketDepth += 1
      if (ch === ']') bracketDepth = Math.max(bracketDepth - 1, 0)
      if (ch === '{') braceDepth += 1
      if (ch === '}') braceDepth = Math.max(braceDepth - 1, 0)

      const isTopLevel = parenDepth === 0 && bracketDepth === 0 && braceDepth === 0
      if (isTopLevel && (ch === '&' || ch === ',')) {
        if (current.trim()) {
          parts.push(current.trim())
        }
        current = ''
        continue
      }
    }

    current += ch
  }

  if (current.trim()) {
    parts.push(current.trim())
  }

  return parts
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
    } else if (key === 'shape') {
      const normalizedShape = normalizeShapeName(rawValue)
      if (normalizedShape) {
        style.shape = normalizedShape
      }
    } else if (key === 'icon') {
      style.icon = rawValue
    } else if (key === 'stroke-dasharray') {
      style.strokeDasharray = rawValue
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
  | { nodeId: string; action: ClickAction }
  | null {
  const hrefMatch = statement.match(/^click\s+([A-Za-z0-9_:-]+)\s+(?:href\s+)?"([^"]+)"(?:\s+"([^"]+)")?(?:\s+(_blank|_self|_parent|_top))?$/i)
  if (hrefMatch) {
    return {
      nodeId: hrefMatch[1],
      action: {
        mode: 'href',
        href: hrefMatch[2],
        tooltip: hrefMatch[3],
        target: hrefMatch[4],
      },
    }
  }

  const callMatch = statement.match(/^click\s+([A-Za-z0-9_:-]+)\s+call\s+([A-Za-z0-9_$.]+(?:\([^)]*\))?)(?:\s+"([^"]+)")?$/i)
  if (callMatch) {
    const actionRaw = callMatch[2]
    const actionName = actionRaw.includes('(') ? actionRaw.slice(0, actionRaw.indexOf('(')) : actionRaw
    const actionArgs = actionRaw.includes('(') ? actionRaw.slice(actionRaw.indexOf('(') + 1, actionRaw.lastIndexOf(')')) : ''
    return {
      nodeId: callMatch[1],
      action: {
        mode: 'action',
        action: actionName,
        args: actionArgs || undefined,
        tooltip: callMatch[3],
      },
    }
  }

  const callbackMatch = statement.match(/^click\s+([A-Za-z0-9_:-]+)\s+([A-Za-z0-9_$.]+)(?:\s+"([^"]+)")?$/i)
  if (callbackMatch) {
    return {
      nodeId: callbackMatch[1],
      action: {
        mode: 'action',
        action: callbackMatch[2],
        tooltip: callbackMatch[3],
      },
    }
  }

  return null
}

function parseStyleChunks(raw: string): ClassStyle {
  const style: ClassStyle = {}
  for (const chunk of raw.split(',')) {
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
    } else if (key === 'stroke-dasharray') {
      style.strokeDasharray = rawValue
    }
  }
  return style
}

function parseLinkStyleStatement(statement: string): LinkStyleDirective | null {
  const matched = statement.match(/^linkStyle\s+(.+)$/i)
  if (!matched) {
    return null
  }

  const remainder = matched[1].trim()
  const firstSpace = remainder.indexOf(' ')
  if (firstSpace === -1) {
    return null
  }

  const selectorRaw = remainder.slice(0, firstSpace).trim()
  const styleRaw = remainder.slice(firstSpace + 1).trim()
  if (!styleRaw) {
    return null
  }

  const indexes = selectorRaw.toLowerCase() === 'default'
    ? null
    : selectorRaw
        .split(',')
        .map((part) => Number(part.trim()))
        .filter((value) => Number.isInteger(value) && value >= 0)

  if (styleRaw.includes(':')) {
    return {
      indexes,
      style: parseStyleChunks(styleRaw),
    }
  }

  return {
    indexes,
    className: styleRaw,
  }
}

function parseStyleDirectiveStatement(statement: string): { nodeId: string; style: ClassStyle } | null {
  const matched = statement.match(/^style\s+([A-Za-z0-9_:-]+)\s+(.+)$/i)
  if (!matched) {
    return null
  }

  const nodeId = matched[1]
  const styleRaw = matched[2].trim()
  if (!styleRaw) {
    return null
  }

  return {
    nodeId,
    style: parseStyleChunks(styleRaw),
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
  const clickActions = new Map<string, ClickAction>()
  const linkStyleDirectives: LinkStyleDirective[] = []
  const styleDirectives = new Map<string, ClassStyle>()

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
        clickActions.set(clickStatement.nodeId, clickStatement.action)
        continue
      }

      const linkStyle = parseLinkStyleStatement(statement)
      if (linkStyle) {
        linkStyleDirectives.push(linkStyle)
        continue
      }

      const styleDirective = parseStyleDirectiveStatement(statement)
      if (styleDirective) {
        styleDirectives.set(styleDirective.nodeId, styleDirective.style)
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
        icon: classStyle?.icon,
      },
      shape: classStyle?.shape || node.shape,
    })
  }

  for (const [nodeId, clickAction] of clickActions.entries()) {
    const node = nodes.get(nodeId)
    if (!node) {
      warnings.push(`Skipped click action for unknown node: ${nodeId}`)
      continue
    }

    const clickMeta = clickAction.mode === 'href'
      ? {
          clickHref: clickAction.href,
          clickTooltip: clickAction.tooltip,
          clickTarget: clickAction.target,
        }
      : {
          clickAction: clickAction.action,
          clickArgs: clickAction.args,
          clickTooltip: clickAction.tooltip,
        }

    nodes.set(nodeId, {
      ...node,
      meta: {
        ...(node.meta || {}),
        ...clickMeta,
      },
    })
  }

  for (const [nodeId, style] of styleDirectives.entries()) {
    const node = nodes.get(nodeId)
    if (!node) {
      warnings.push(`Skipped style directive for unknown node: ${nodeId}`)
      continue
    }

    nodes.set(nodeId, {
      ...node,
      meta: {
        ...(node.meta || {}),
        fill: style.fill,
        stroke: style.stroke,
        strokeWidth: style.strokeWidth,
        color: style.color,
        strokeDasharray: style.strokeDasharray,
      },
    })
  }

  for (const directive of linkStyleDirectives) {
    const classStyle = directive.className ? classDefs.get(directive.className) : undefined
    const mergedStyle = {
      ...(classStyle || {}),
      ...(directive.style || {}),
    }

    const targets = directive.indexes === null
      ? edges.map((_, index) => index)
      : directive.indexes

    for (const edgeIndex of targets) {
      const edge = edges[edgeIndex]
      if (!edge) {
        warnings.push(`Skipped linkStyle for unknown edge index: ${edgeIndex}`)
        continue
      }

      edges[edgeIndex] = {
        ...edge,
        meta: {
          ...(edge.meta || {}),
          edgeStroke: mergedStyle.stroke,
          edgeStrokeWidth: mergedStyle.strokeWidth,
          edgeLabelColor: mergedStyle.color,
          edgeStrokeDasharray: mergedStyle.strokeDasharray,
          edgeClassName: directive.className,
        },
      }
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
