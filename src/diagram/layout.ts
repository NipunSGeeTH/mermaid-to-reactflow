import * as dagre from 'dagre'
import { MarkerType, type Edge, type Node } from 'reactflow'
import type { DiagramType } from './detectDiagramType'
import { getDiagramTheme } from './diagramTheme'
import type { NodeShape, ParsedFlowchart, ParsedNode } from './types'

type NodeSize = { width: number; height: number }
type AnchorSide = 'top' | 'right' | 'bottom' | 'left'
type Point = { x: number; y: number }
type AnchorGeometry = {
  center: Point
  width: number
  height: number
  shape?: NodeShape
}
type LayoutResult = {
  nodes: Node[]
  edges: Edge[]
}

function shapeAnchorRatio(shape: NodeShape | undefined, side: AnchorSide): Point {
  if (shape === 'parallelogram') {
    if (side === 'top') return { x: 0.62, y: 0 }
    if (side === 'bottom') return { x: 0.38, y: 1 }
  }

  if (shape === 'parallelogramAlt') {
    if (side === 'top') return { x: 0.38, y: 0 }
    if (side === 'bottom') return { x: 0.62, y: 1 }
  }

  if (shape === 'hexagon') {
    if (side === 'left') return { x: 0.08, y: 0.5 }
    if (side === 'right') return { x: 0.92, y: 0.5 }
  }

  if (shape === 'trapezoid' || shape === 'trapezoidAlt') {
    if (side === 'left') return { x: 0.08, y: 0.5 }
    if (side === 'right') return { x: 0.92, y: 0.5 }
  }

  return {
    x: side === 'left' ? 0 : side === 'right' ? 1 : 0.5,
    y: side === 'top' ? 0 : side === 'bottom' ? 1 : 0.5,
  }
}

function sideNormal(side: AnchorSide): Point {
  if (side === 'top') return { x: 0, y: -1 }
  if (side === 'right') return { x: 1, y: 0 }
  if (side === 'bottom') return { x: 0, y: 1 }
  return { x: -1, y: 0 }
}

function dot(a: Point, b: Point) {
  return a.x * b.x + a.y * b.y
}

function normalize(v: Point): Point {
  const mag = Math.hypot(v.x, v.y)
  if (mag === 0) {
    return { x: 0, y: 0 }
  }
  return { x: v.x / mag, y: v.y / mag }
}

function anchorPoint(geometry: AnchorGeometry, side: AnchorSide): Point {
  const ratio = shapeAnchorRatio(geometry.shape, side)
  return {
    x: geometry.center.x - geometry.width / 2 + geometry.width * ratio.x,
    y: geometry.center.y - geometry.height / 2 + geometry.height * ratio.y,
  }
}

function shapeSidePenalty(
  shape: NodeShape | undefined,
  side: AnchorSide,
  axis: 'horizontal' | 'vertical',
) {
  if (!shape) {
    return 0
  }

  // Mermaid-like preference: cylinders look cleaner on vertical anchors in vertical flow and side anchors in horizontal flow.
  if (shape === 'cylinder') {
    if (axis === 'vertical' && (side === 'left' || side === 'right')) {
      return 12
    }
    if (axis === 'horizontal' && (side === 'top' || side === 'bottom')) {
      return 12
    }
  }

  return 0
}

function chooseAnchorsForEdge(sourceGeometry: AnchorGeometry, targetGeometry: AnchorGeometry): { source: AnchorSide; target: AnchorSide } {
  const sides: AnchorSide[] = ['top', 'right', 'bottom', 'left']
  const delta = {
    x: targetGeometry.center.x - sourceGeometry.center.x,
    y: targetGeometry.center.y - sourceGeometry.center.y,
  }
  const axis: 'horizontal' | 'vertical' = Math.abs(delta.x) >= Math.abs(delta.y) ? 'horizontal' : 'vertical'

  let bestPair: { source: AnchorSide; target: AnchorSide } = { source: 'right', target: 'left' }
  let bestScore = Number.POSITIVE_INFINITY

  for (const sourceSide of sides) {
    for (const targetSide of sides) {
      const sourcePoint = anchorPoint(sourceGeometry, sourceSide)
      const targetPoint = anchorPoint(targetGeometry, targetSide)
      const vector = normalize({ x: targetPoint.x - sourcePoint.x, y: targetPoint.y - sourcePoint.y })

      const sourceNormal = sideNormal(sourceSide)
      const targetNormal = sideNormal(targetSide)
      const targetInward = { x: -targetNormal.x, y: -targetNormal.y }

      const distance = Math.hypot(targetPoint.x - sourcePoint.x, targetPoint.y - sourcePoint.y)
      const sourceDirectionPenalty = (1 - Math.max(0, dot(vector, sourceNormal))) * 120
      const targetDirectionPenalty = (1 - Math.max(0, dot(vector, targetInward))) * 120
      const sourceShapePenalty = shapeSidePenalty(sourceGeometry.shape, sourceSide, axis)
      const targetShapePenalty = shapeSidePenalty(targetGeometry.shape, targetSide, axis)

      const score =
        distance +
        sourceDirectionPenalty +
        targetDirectionPenalty +
        sourceShapePenalty +
        targetShapePenalty

      if (score < bestScore) {
        bestScore = score
        bestPair = { source: sourceSide, target: targetSide }
      }
    }
  }

  return bestPair
}

const STATE_CHILD_GAP = 16
const STATE_PADDING = 20
const STATE_HEADER_HEIGHT = 42

const SEQUENCE_LEFT_MARGIN = 90
const SEQUENCE_PARTICIPANT_GAP = 260
const SEQUENCE_HEADER_HEIGHT = 110
const SEQUENCE_MESSAGE_GAP = 92
const SEQUENCE_PARTICIPANT_WIDTH = 180
const SEQUENCE_MESSAGE_HEIGHT = 62
const SEQUENCE_NOTE_HEIGHT = 92
const SEQUENCE_NOTE_MIN_WIDTH = 180
const SEQUENCE_NOTE_MAX_WIDTH = 300

type SequenceActivation = {
  top: number
  height: number
  depth: number
  openLabel: string
  closeLabel?: string
}

type SequenceLifecycleMarker = {
  top: number
  action: 'create' | 'destroy'
}

type SequenceParticipantGroup = {
  label: string
  indexes: number[]
  participantIds: string[]
}

function getSequenceBlockPalette(blockType?: string) {
  if (blockType === 'alt') {
    return { accent: '#dc2626', accentSoft: '#fee2e2', border: '#991b1b', surface: '#fff1f2', edge: '#b91c1c' }
  }

  if (blockType === 'opt') {
    return { accent: '#0891b2', accentSoft: '#cffafe', border: '#0e7490', surface: '#ecfeff', edge: '#155e75' }
  }

  if (blockType === 'loop') {
    return { accent: '#7c3aed', accentSoft: '#ede9fe', border: '#6d28d9', surface: '#f5f3ff', edge: '#5b21b6' }
  }

  if (blockType === 'par') {
    return { accent: '#ea580c', accentSoft: '#ffedd5', border: '#c2410c', surface: '#fff7ed', edge: '#9a3412' }
  }

  if (blockType === 'rect') {
    return { accent: '#0f766e', accentSoft: '#ccfbf1', border: '#115e59', surface: '#f0fdfa', edge: '#134e4a' }
  }

  if (blockType === 'break') {
    return { accent: '#b91c1c', accentSoft: '#fee2e2', border: '#7f1d1d', surface: '#fff1f2', edge: '#991b1b' }
  }

  if (blockType === 'critical') {
    return { accent: '#6d28d9', accentSoft: '#ede9fe', border: '#4c1d95', surface: '#f5f3ff', edge: '#5b21b6' }
  }

  return { accent: '#475569', accentSoft: '#e2e8f0', border: '#334155', surface: '#f8fafc', edge: '#334155' }
}

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max)
}

function getSequenceNoteWidth(label: string) {
  return clamp(label.length * 7 + 72, SEQUENCE_NOTE_MIN_WIDTH, SEQUENCE_NOTE_MAX_WIDTH)
}

function layoutSequenceNodes(parsed: ParsedFlowchart, diagramType: DiagramType): LayoutResult {
  const theme = getDiagramTheme(diagramType)
  const participants = parsed.nodes.filter((node) => node.role === 'participant')
  const messages = parsed.nodes
    .filter((node) => node.role === 'event')
    .sort((left, right) => Number(left.meta?.rowIndex || 0) - Number(right.meta?.rowIndex || 0))
  const participantCenters = participants.map((_, index) => SEQUENCE_LEFT_MARGIN + index * SEQUENCE_PARTICIPANT_GAP)
  const participantGroups: SequenceParticipantGroup[] = Array.from(
    participants.reduce((map, participant, index) => {
      const groupLabel = String(participant.meta?.boxLabel || '')
      if (!groupLabel) {
        return map
      }

      const existing = map.get(groupLabel)
      if (existing) {
        existing.indexes.push(index)
        existing.participantIds.push(participant.id)
      } else {
        map.set(groupLabel, { indexes: [index], participantIds: [participant.id] })
      }

      return map
    }, new Map<string, { indexes: number[]; participantIds: string[] }>()),
  ).map(([label, value]) => ({
    label,
    indexes: value.indexes,
    participantIds: value.participantIds,
  }))
  const diagramWidth = Math.max(
    SEQUENCE_LEFT_MARGIN * 2 + Math.max(participantCenters.at(-1) || 0, 0) + 80,
    420,
  )
  const diagramHeight = SEQUENCE_HEADER_HEIGHT + messages.length * SEQUENCE_MESSAGE_GAP + 120

  const activationStacks = new Map<string, number[]>()
  const activationMap = new Map<string, SequenceActivation[]>()
  const lifecycleMap = new Map<string, SequenceLifecycleMarker[]>()
  const connectorEdges: Edge[] = []
  const messageRowByEventId = new Map<string, number>()
  const hasExplicitActivationControl = messages.some((message) => String(message.meta?.kind || '') === 'activationControl')

  const ensureActivationList = (participantId: string) => {
    const existing = activationMap.get(participantId)
    if (existing) {
      return existing
    }

    const next = [] as SequenceActivation[]
    activationMap.set(participantId, next)
    return next
  }

  const ensureActivationStack = (participantId: string) => {
    const existing = activationStacks.get(participantId)
    if (existing) {
      return existing
    }

    const next: number[] = []
    activationStacks.set(participantId, next)
    return next
  }

  const ensureLifecycleList = (participantId: string) => {
    const existing = lifecycleMap.get(participantId)
    if (existing) {
      return existing
    }

    const next: SequenceLifecycleMarker[] = []
    lifecycleMap.set(participantId, next)
    return next
  }

  const addLifecycleMarker = (
    participantId: string,
    action: 'create' | 'destroy',
    top: number,
  ) => {
    if (!participantId) {
      return
    }

    const lifecycleList = ensureLifecycleList(participantId)
    const exists = lifecycleList.some(
      (marker) => marker.action === action && Math.abs(marker.top - top) < 1,
    )
    if (exists) {
      return
    }

    lifecycleList.push({ top, action })
  }

  messages.forEach((message, index) => {
    const meta = message.meta || {}
    const kind = String(meta.kind || 'message')
    const rowTop = SEQUENCE_HEADER_HEIGHT + index * SEQUENCE_MESSAGE_GAP

    if (kind === 'participantLifecycle') {
      const participantId = String(meta.participant || '')
      const action = String(meta.lifecycleAction || '')
      if (!participantId || (action !== 'create' && action !== 'destroy')) {
        return
      }

      addLifecycleMarker(participantId, action, rowTop + 31)
      return
    }

    if (kind === 'activationControl') {
      const participantId = String(meta.participant || '')
      if (!participantId) {
        return
      }

      const action = String(meta.activationAction || '')
      if (action === 'activate') {
        const stack = ensureActivationStack(participantId)
        const list = ensureActivationList(participantId)
        list.push({
          top: rowTop + 18,
          height: 0,
          depth: stack.length,
          openLabel: 'activate',
        })
        stack.push(list.length - 1)
      } else if (action === 'deactivate') {
        const stack = activationStacks.get(participantId)
        const list = activationMap.get(participantId)
        if (!stack || !list || stack.length === 0) {
          return
        }

        const activationIndex = stack.pop()!
        const activation = list[activationIndex]
        activation.height = Math.max(rowTop + 42 - activation.top, 20)
        activation.closeLabel = 'deactivate'
      }

      return
    }

    if (hasExplicitActivationControl || kind !== 'message') {
      return
    }

    const source = String(meta.source || '')
    const target = String(meta.target || '')
    const isReturn = String(meta.direction || '').includes('--')
    const isTerminating = String(meta.direction || '').includes('x')

    if (!source || !target) {
      return
    }

    if (!isReturn) {
      const stack = ensureActivationStack(target)
      const list = ensureActivationList(target)
      list.push({
        top: rowTop + 18,
        height: 0,
        depth: stack.length,
        openLabel: message.label || `${source} -> ${target}`,
      })
      stack.push(list.length - 1)

      if (isTerminating) {
        addLifecycleMarker(target, 'destroy', rowTop + 31)
      }
      return
    }

    const stack = activationStacks.get(source)
    const list = activationMap.get(source)
    if (!stack || !list || stack.length === 0) {
      return
    }

    const activationIndex = stack.pop()!
    const activation = list[activationIndex]
    activation.height = Math.max(rowTop + 42 - activation.top, 20)
    activation.closeLabel = message.label || 'return'

    if (isTerminating) {
      addLifecycleMarker(target, 'destroy', rowTop + 31)
    }
  })

  for (const activationList of activationMap.values()) {
    for (const activation of activationList) {
      if (activation.height > 0) {
        continue
      }

      activation.height = Math.max(diagramHeight - 18 - activation.top, 20)
    }
  }

  const groupNodes: Node[] = participantGroups
    .map((group) => {
      if (group.indexes.length === 0) {
        return null
      }

      const minIndex = Math.min(...group.indexes)
      const maxIndex = Math.max(...group.indexes)
      const leftCenter = participantCenters[minIndex] ?? SEQUENCE_LEFT_MARGIN
      const rightCenter = participantCenters[maxIndex] ?? leftCenter
      const width = Math.max(
        rightCenter - leftCenter + SEQUENCE_PARTICIPANT_WIDTH + 46,
        SEQUENCE_PARTICIPANT_WIDTH + 46,
      )

      return {
        id: `seq-group-${group.label.replace(/\s+/g, '_').toLowerCase()}`,
        type: 'sequenceGroupNode',
        data: {
          label: group.label,
          diagramType,
          participantCount: group.indexes.length,
          participantIds: group.participantIds,
          startIndex: minIndex,
          endIndex: maxIndex,
        },
        position: {
          x: leftCenter - SEQUENCE_PARTICIPANT_WIDTH / 2 - 23,
          y: 82,
        },
        style: {
          width,
          height: Math.max(diagramHeight - 86, 100),
          background: 'transparent',
          border: 'none',
          padding: 0,
          zIndex: 1,
        },
      } as Node
    })
    .filter((node): node is Node => Boolean(node))

  const participantNodes: Node[] = participants.map((participant, index) => ({
    id: participant.id,
    type: 'sequenceParticipantNode',
    data: {
      label: participant.label,
      diagramType,
      role: participant.role,
      groupLabel: String(participant.meta?.boxLabel || ''),
      participantIndex: index,
      participantCount: participants.length,
      centerX: participantCenters[index],
      diagramWidth,
      diagramHeight,
      activations: activationMap.get(participant.id) || [],
      lifecycleMarkers: lifecycleMap.get(participant.id) || [],
    },
    position: {
      x: participantCenters[index] - SEQUENCE_PARTICIPANT_WIDTH / 2,
      y: 0,
    },
    style: {
      width: SEQUENCE_PARTICIPANT_WIDTH,
      height: diagramHeight,
      background: 'transparent',
      border: 'none',
      padding: 0,
      zIndex: 10,
    },
  }))

  const messageNodes: Node[] = messages.map((message, index) => {
    const meta = message.meta || {}
    const kind = String(meta.kind || 'message')
    const sourceIndex = Math.max(0, participants.findIndex((participant) => participant.id === meta.source))
    const targetIndex = Math.max(0, participants.findIndex((participant) => participant.id === meta.target))
    const sourceCenter = participantCenters[sourceIndex] ?? participantCenters[0] ?? SEQUENCE_LEFT_MARGIN
    const targetCenter = participantCenters[targetIndex] ?? participantCenters.at(-1) ?? SEQUENCE_LEFT_MARGIN

    if (kind === 'note') {
      messageRowByEventId.set(message.id, SEQUENCE_HEADER_HEIGHT + index * SEQUENCE_MESSAGE_GAP)
      const placement = String(meta.placement || 'over') as 'over' | 'left of' | 'right of'
      const anchorIds = String(meta.anchors || '')
        .split(',')
        .map((anchor) => anchor.trim())
        .filter(Boolean)
      const anchorCenters = anchorIds
        .map((anchorId) => {
          const participantIndex = participants.findIndex((participant) => participant.id === anchorId)
          return participantIndex >= 0 ? participantCenters[participantIndex] : null
        })
        .filter((center): center is number => typeof center === 'number')
      const width = getSequenceNoteWidth(message.label)
      const anchorCenter = anchorCenters.length > 0
        ? anchorCenters.reduce((total, center) => total + center, 0) / anchorCenters.length
        : sourceCenter
      const baseX =
        placement === 'left of'
          ? (anchorCenters[0] ?? anchorCenter) - width - 48
          : placement === 'right of'
            ? (anchorCenters[0] ?? anchorCenter) + 48
            : anchorCenter - width / 2

      for (const anchorId of anchorIds) {
        if (!anchorId) {
          continue
        }

        connectorEdges.push({
          id: `seq-note-${message.id}-${anchorId}-${connectorEdges.length + 1}`,
          source: message.id,
          target: anchorId,
          type: 'sequenceEdge',
          style: {
            strokeDasharray: '5 5',
            strokeWidth: 1.6,
            opacity: 0.55,
          },
          label: 'note',
          className: 'sequence-note-edge',
          data: {
            sequenceKind: 'note',
          },
        })
      }

      return {
        id: message.id,
        type: 'sequenceNoteNode',
        data: {
          label: message.label,
          diagramType,
          placement,
          anchors: anchorIds,
          anchorIds,
          anchorLabels: anchorIds.map((anchorId) => {
            const participant = participants.find((candidate) => candidate.id === anchorId)
            return participant?.label || anchorId
          }),
        },
        position: {
          x: clamp(baseX, 0, Math.max(diagramWidth - width, 0)),
          y: SEQUENCE_HEADER_HEIGHT + index * SEQUENCE_MESSAGE_GAP - 2,
        },
        style: {
          width,
          height: SEQUENCE_NOTE_HEIGHT,
          background: 'transparent',
          border: 'none',
          padding: 0,
          zIndex: 20,
        },
      }
    }

    if (kind === 'block' || kind === 'branch') {
      messageRowByEventId.set(message.id, SEQUENCE_HEADER_HEIGHT + index * SEQUENCE_MESSAGE_GAP)
      const blockType = String(meta.blockType || 'block')
      const branchType = String(meta.branchType || '') as 'else' | 'and' | 'option' | ''
      const palette = getSequenceBlockPalette(blockType)
      const blockWidth = Math.max(Math.abs(targetCenter - sourceCenter) + 100, kind === 'branch' ? 180 : 220)

      return {
        id: message.id,
        type: 'sequenceMessageNode',
        data: {
          label: message.label,
          diagramType,
          kind,
          sourceId: String(meta.source || ''),
          targetId: String(meta.target || ''),
          blockType,
          branchType,
          rowIndex: meta.rowIndex || index + 1,
          sourceIndex,
          targetIndex,
          sourceCenter,
          targetCenter,
          participantCenters,
          participantCount: participants.length,
          diagramWidth,
          blockPalette: palette,
          blockTitle: String(meta.title || message.label || '').trim(),
        },
        position: {
          x: Math.max(Math.min(sourceCenter, targetCenter) - blockWidth / 2, 0),
          y: SEQUENCE_HEADER_HEIGHT + index * SEQUENCE_MESSAGE_GAP,
        },
        style: {
          width: blockWidth,
          height: SEQUENCE_MESSAGE_HEIGHT,
          background: 'transparent',
          border: 'none',
          padding: 0,
          zIndex: 20,
        },
      }
    }

    if (kind === 'activationControl') {
      messageRowByEventId.set(message.id, SEQUENCE_HEADER_HEIGHT + index * SEQUENCE_MESSAGE_GAP)
      const participantId = String(meta.participant || '')
      const participantIndex = Math.max(0, participants.findIndex((participant) => participant.id === participantId))
      const center = participantCenters[participantIndex] ?? participantCenters[0] ?? SEQUENCE_LEFT_MARGIN
      const chipWidth = 200

      return {
        id: message.id,
        type: 'sequenceMessageNode',
        data: {
          label: message.label,
          diagramType,
          kind,
          direction: String(meta.activationAction || ''),
          sourceId: participantId,
          targetId: participantId,
          rowIndex: meta.rowIndex || index + 1,
          sourceIndex: participantIndex,
          targetIndex: participantIndex,
          sourceCenter: center,
          targetCenter: center,
          participantCenters,
          participantCount: participants.length,
          diagramWidth,
        },
        position: {
          x: Math.max(center - chipWidth / 2, 0),
          y: SEQUENCE_HEADER_HEIGHT + index * SEQUENCE_MESSAGE_GAP,
        },
        style: {
          width: chipWidth,
          height: SEQUENCE_MESSAGE_HEIGHT,
          background: 'transparent',
          border: 'none',
          padding: 0,
          zIndex: 20,
        },
      }
    }

    if (kind === 'participantLifecycle') {
      messageRowByEventId.set(message.id, SEQUENCE_HEADER_HEIGHT + index * SEQUENCE_MESSAGE_GAP)
      const participantId = String(meta.participant || '')
      const action = String(meta.lifecycleAction || '')
      const participantIndex = Math.max(0, participants.findIndex((participant) => participant.id === participantId))
      const center = participantCenters[participantIndex] ?? participantCenters[0] ?? SEQUENCE_LEFT_MARGIN
      const chipWidth = 220

      return {
        id: message.id,
        type: 'sequenceMessageNode',
        data: {
          label: message.label,
          diagramType,
          kind,
          direction: action,
          sourceId: participantId,
          targetId: participantId,
          rowIndex: meta.rowIndex || index + 1,
          sourceIndex: participantIndex,
          targetIndex: participantIndex,
          sourceCenter: center,
          targetCenter: center,
          participantCenters,
          participantCount: participants.length,
          diagramWidth,
        },
        position: {
          x: Math.max(center - chipWidth / 2, 0),
          y: SEQUENCE_HEADER_HEIGHT + index * SEQUENCE_MESSAGE_GAP,
        },
        style: {
          width: chipWidth,
          height: SEQUENCE_MESSAGE_HEIGHT,
          background: 'transparent',
          border: 'none',
          padding: 0,
          zIndex: 20,
        },
      }
    }

    const left = Math.min(sourceCenter, targetCenter) - 50
    const width = Math.max(Math.abs(targetCenter - sourceCenter) + 100, 180)
    messageRowByEventId.set(message.id, SEQUENCE_HEADER_HEIGHT + index * SEQUENCE_MESSAGE_GAP)

    return {
      id: message.id,
      type: 'sequenceMessageNode',
      data: {
        label: message.label,
        diagramType,
        role: message.role,
        kind: meta.kind || 'message',
        sourceId: String(meta.source || ''),
        targetId: String(meta.target || ''),
        direction: String(meta.direction || ''),
        autoIndex: typeof meta.autoIndex === 'number' ? meta.autoIndex : undefined,
        rowIndex: meta.rowIndex || index + 1,
        sourceIndex: sourceIndex < 0 ? 0 : sourceIndex,
        targetIndex: targetIndex < 0 ? 0 : targetIndex,
        sourceCenter,
        targetCenter,
        participantCenters,
        participantCount: participants.length,
        diagramWidth,
      },
      position: {
        x: Math.max(left, 0),
        y: SEQUENCE_HEADER_HEIGHT + index * SEQUENCE_MESSAGE_GAP - 16,
      },
      style: {
        width: Math.max(width, 180),
        height: 34,
        background: 'transparent',
        border: 'none',
        padding: 0,
        zIndex: 20,
      },
    }
  })

  const messageEdges: Edge[] = parsed.edges
    .filter((edge) => edge.meta?.sequenceKind !== 'timeline')
    .map((edge) => ({
      id: edge.id,
      source: edge.source,
      target: edge.target,
      type: 'sequenceEdge',
      label: edge.meta?.sequenceKind === 'note' || edge.meta?.sequenceKind === 'branch' ? edge.label : undefined,
      data: {
        rowY: edge.meta?.rowIndex ? messageRowByEventId.get(`event_${edge.meta.rowIndex}`) : undefined,
        sequenceKind: edge.meta?.sequenceKind,
      },
      style: {
        stroke: theme.edge,
        strokeWidth: 2,
        strokeDasharray: edge.style === 'dotted' ? '5 4' : undefined,
        opacity: edge.meta?.sequenceKind === 'message' ? 0.92 : 0.4,
      },
    }))

  return { nodes: [...groupNodes, ...participantNodes, ...messageNodes], edges: [...messageEdges, ...connectorEdges] }
}

function getTopLevelChildren(nodes: ParsedNode[], parentId: string) {
  return nodes.filter((node) => node.parentId === parentId)
}

function buildStateNodeSizes(nodes: ParsedNode[]) {
  const sizeMap = new Map<string, NodeSize>()

  const measure = (node: ParsedNode): NodeSize => {
    const cached = sizeMap.get(node.id)
    if (cached) {
      return cached
    }

    let size: NodeSize
    if (node.role === 'stateGroup') {
      const children = getTopLevelChildren(nodes, node.id)
      const childSizes = children.map(measure)
      const width = Math.max(
        220,
        ...childSizes.map((childSize) => childSize.width + STATE_PADDING * 2),
        node.label.length * 9 + STATE_PADDING * 2,
      )
      const stackedHeight = childSizes.reduce((total, childSize) => total + childSize.height, 0)
      const gaps = Math.max(children.length - 1, 0) * STATE_CHILD_GAP
      size = {
        width,
        height: STATE_HEADER_HEIGHT + STATE_PADDING * 2 + stackedHeight + gaps,
      }
    } else if (node.id.startsWith('start_end__')) {
      size = { width: 128, height: 44 }
    } else {
      size = { width: 220, height: 86 }
    }

    sizeMap.set(node.id, size)
    return size
  }

  nodes.forEach(measure)
  return sizeMap
}

function layoutStateNodes(parsed: ParsedFlowchart, diagramType: DiagramType, theme = getDiagramTheme(diagramType)): LayoutResult {
  const sizeMap = buildStateNodeSizes(parsed.nodes)
  const topLevelNodes = parsed.nodes.filter((node) => !node.parentId)
  const graph = new dagre.graphlib.Graph()
  graph.setDefaultEdgeLabel(() => ({}))
  graph.setGraph({
    rankdir: 'TB',
    ranksep: 80,
    nodesep: 50,
    marginx: 24,
    marginy: 24,
  })

  for (const node of topLevelNodes) {
    const size = sizeMap.get(node.id) || { width: 220, height: 86 }
    graph.setNode(node.id, { width: size.width, height: size.height })
  }

  for (const edge of parsed.edges) {
    graph.setEdge(edge.source, edge.target)
  }

  dagre.layout(graph)

  const stateNodes: Node[] = []

  const placeChildren = (parentId: string) => {
    const parent = parsed.nodes.find((node) => node.id === parentId)
    if (!parent) {
      return
    }

    const children = getTopLevelChildren(parsed.nodes, parentId)
    const parentSize = sizeMap.get(parentId) || { width: 220, height: 86 }
    let cursorY = STATE_HEADER_HEIGHT + STATE_PADDING

    for (const child of children) {
      const childSize = sizeMap.get(child.id) || { width: 220, height: 86 }
      const x = Math.max((parentSize.width - childSize.width) / 2, STATE_PADDING)
      const y = cursorY
      const absoluteNode = {
        id: child.id,
        type: child.role === 'stateGroup' ? 'stateGroupNode' : 'stateNode',
        data: {
          label: child.label,
          shape: child.shape,
          diagramType,
          role: child.role,
          childCount: child.role === 'stateGroup' ? getTopLevelChildren(parsed.nodes, child.id).length : undefined,
        },
        position: { x, y },
        parentId: parent.id,
        extent: 'parent' as const,
        style: {
          width: childSize.width,
          height: childSize.height,
          borderRadius: child.role === 'stateGroup' ? 18 : 999,
          borderColor: theme.border,
          background: child.role === 'stateGroup' ? 'rgba(255,255,255,0.85)' : theme.surface,
          borderWidth: 2,
          padding: 0,
          boxSizing: 'border-box' as const,
        },
      }
      stateNodes.push(absoluteNode)

      if (child.role === 'stateGroup') {
        placeChildren(child.id)
      }

      cursorY += childSize.height + STATE_CHILD_GAP
    }
  }

  for (const node of topLevelNodes) {
    const size = sizeMap.get(node.id) || { width: 220, height: 86 }
    const position = graph.node(node.id)
    stateNodes.push({
      id: node.id,
      type: node.role === 'stateGroup' ? 'stateGroupNode' : 'stateNode',
      data: {
        label: node.label,
        shape: node.shape,
        diagramType,
        role: node.role,
        childCount: node.role === 'stateGroup' ? getTopLevelChildren(parsed.nodes, node.id).length : undefined,
      },
      position: {
        x: position.x - size.width / 2,
        y: position.y - size.height / 2,
      },
      style: {
        width: size.width,
        height: size.height,
        borderRadius: node.role === 'stateGroup' ? 18 : 999,
        borderColor: theme.border,
        background: node.role === 'stateGroup' ? 'rgba(255,255,255,0.9)' : theme.surface,
        borderWidth: 2,
        padding: 0,
        boxSizing: 'border-box' as const,
      },
    })

    if (node.role === 'stateGroup') {
      placeChildren(node.id)
    }
  }

  return {
    nodes: stateNodes,
    edges: parsed.edges.map((edge) => ({
      id: edge.id,
      source: edge.source,
      target: edge.target,
      type: 'smoothstep',
      label: edge.label,
      markerEnd: {
        type: MarkerType.ArrowClosed,
        color: theme.edge,
      },
      style: {
        stroke: theme.edge,
        strokeWidth: 2,
      },
    })),
  }
}

function getNodeSize(node: ParsedNode, diagramType: DiagramType): NodeSize {
  const sectionCount = node.sections?.reduce((count, section) => count + section.items.length, 0) || 0

  if (diagramType === 'stateDiagram') {
    if (node.id.startsWith('start_end__')) {
      return { width: 60, height: 60 }
    }

    return { width: 220, height: 86 }
  }

  if (diagramType === 'classDiagram') {
    return {
      width: 240,
      height: 92 + Math.max(sectionCount, 1) * 22,
    }
  }

  if (diagramType === 'erDiagram') {
    return {
      width: 250,
      height: 90 + Math.max(sectionCount, 1) * 24,
    }
  }

  if (diagramType === 'flowchart') {
    if (node.shape === 'diamond') {
      return { width: 180, height: 180 }
    }

    if (node.shape === 'circle') {
      return { width: 132, height: 132 }
    }

    if (node.shape === 'hexagon') {
      return { width: 196, height: 116 }
    }

    if (node.shape === 'parallelogram' || node.shape === 'parallelogramAlt' || node.shape === 'trapezoid' || node.shape === 'trapezoidAlt') {
      return { width: 208, height: 108 }
    }

    if (node.shape === 'cylinder') {
      return { width: 194, height: 104 }
    }

    if (node.shape === 'subroutine') {
      return { width: 204, height: 84 }
    }
  }

  return { width: 180, height: 56 }
}

function getNodeType(diagramType: DiagramType): string {
  if (diagramType === 'stateDiagram') {
    return 'stateNode'
  }

  if (diagramType === 'classDiagram') {
    return 'classNode'
  }

  if (diagramType === 'erDiagram') {
    return 'entityNode'
  }

  if (diagramType === 'gantt') {
    return 'ganttNode'
  }

  return 'diagramNode'
}

function layoutGanttNodes(parsed: ParsedFlowchart, diagramType: DiagramType): LayoutResult {
  const theme = getDiagramTheme(diagramType)
  const sections = parsed.nodes
    .filter((node) => node.role === 'stateGroup')
    .sort((left, right) => Number(left.meta?.index || 0) - Number(right.meta?.index || 0))

  const tasks = parsed.nodes.filter((node) => node.role === 'event')
  const tasksBySection = new Map<string, ParsedNode[]>()
  for (const task of tasks) {
    const sectionId = String(task.parentId || '')
    if (!tasksBySection.has(sectionId)) {
      tasksBySection.set(sectionId, [])
    }
    tasksBySection.get(sectionId)!.push(task)
  }

  for (const sectionTasks of tasksBySection.values()) {
    sectionTasks.sort((left, right) => {
      const leftDate = String(left.meta?.startDate || '')
      const rightDate = String(right.meta?.startDate || '')
      if (leftDate !== rightDate) {
        return leftDate.localeCompare(rightDate)
      }

      const leftTaskId = String(left.meta?.taskId || left.id)
      const rightTaskId = String(right.meta?.taskId || right.id)
      return leftTaskId.localeCompare(rightTaskId)
    })
  }

  const sectionLeft = 36
  const sectionTopStart = 24
  const sectionHeight = 174
  const sectionGap = 30
  const taskGap = 220
  const taskOffsetX = 24
  const taskOffsetY = 70

  const sectionWidths = sections.map((section) => {
    const count = tasksBySection.get(section.id)?.length || 0
    return Math.max(360, count * taskGap + 100)
  })
  const maxSectionWidth = Math.max(420, ...sectionWidths)

  const sectionPositionMap = new Map<string, { x: number; y: number }>()
  sections.forEach((section, index) => {
    sectionPositionMap.set(section.id, {
      x: sectionLeft,
      y: sectionTopStart + index * (sectionHeight + sectionGap),
    })
  })

  const taskPositionMap = new Map<string, { x: number; y: number }>()
  sections.forEach((section) => {
    const sectionPosition = sectionPositionMap.get(section.id)
    const sectionTasks = tasksBySection.get(section.id) || []
    if (!sectionPosition) {
      return
    }

    sectionTasks.forEach((task, index) => {
      taskPositionMap.set(task.id, {
        x: sectionPosition.x + taskOffsetX + index * taskGap,
        y: sectionPosition.y + taskOffsetY,
      })
    })
  })

  const sectionNodes: Node[] = sections.map((section) => {
    const position = sectionPositionMap.get(section.id) || { x: sectionLeft, y: sectionTopStart }
    return {
      id: section.id,
      type: 'default',
      data: {
        label: section.label,
      },
      position,
      draggable: true,
      selectable: true,
      style: {
        width: maxSectionWidth,
        height: sectionHeight,
        borderRadius: 18,
        border: `2px solid ${theme.border}`,
        background: `linear-gradient(180deg, ${theme.accentSoft}, #ffffff)`,
        color: '#1f2937',
        fontWeight: 700,
        fontSize: '0.92rem',
        boxShadow: `0 8px 18px ${theme.shadow}`,
        padding: '10px 14px',
      },
    }
  })

  const taskNodes: Node[] = tasks.map((node) => {
    const size = { width: 190, height: 74 }
    const position = taskPositionMap.get(node.id) || { x: sectionLeft + taskOffsetX, y: sectionTopStart + taskOffsetY }
    const sectionId = String(node.parentId || '')
    const sectionPosition = sectionId ? sectionPositionMap.get(sectionId) : undefined
    const relativePosition = sectionPosition
      ? {
          x: position.x - sectionPosition.x,
          y: position.y - sectionPosition.y,
        }
      : position

    return {
      id: node.id,
      type: getNodeType(diagramType),
      data: {
        label: node.label,
        shape: node.shape,
        diagramType,
        role: node.role,
        taskId: node.meta?.taskId,
        critical: node.meta?.critical,
        active: node.meta?.active,
        done: node.meta?.done,
        milestone: node.meta?.milestone,
        duration: node.meta?.duration,
        durationUnit: node.meta?.durationUnit,
        startDate: node.meta?.startDate,
      },
      position: relativePosition,
      parentNode: sectionId || undefined,
      extent: sectionId ? 'parent' : undefined,
      style: {
        width: size.width,
        height: size.height,
      },
    }
  })

  const edges: Edge[] = parsed.edges.map((edge) => ({
    id: edge.id,
    source: edge.source,
    target: edge.target,
    type: 'smoothstep',
    animated: edge.meta?.type === 'dependency',
    style: {
      stroke: edge.style === 'dotted' ? theme.accent : theme.border,
      strokeDasharray: edge.style === 'dotted' ? '5,5' : undefined,
      strokeWidth: edge.style === 'thick' ? 2.4 : 1.6,
    },
    label: edge.label,
    markerEnd: { type: MarkerType.ArrowClosed, color: theme.border },
  }))

  return { nodes: [...sectionNodes, ...taskNodes], edges }
}

function applyFlowchartSubgraphLayout(nodes: Node[]) {
  const groups = nodes.filter((node) => (node.data as { role?: string } | undefined)?.role === 'stateGroup')

  const childGroups = new Map<string, Node[]>()
  for (const node of nodes) {
    const parentId = String((node.data as { parentId?: string } | undefined)?.parentId || '')
    if (!parentId) {
      continue
    }

    if (!childGroups.has(parentId)) {
      childGroups.set(parentId, [])
    }
    childGroups.get(parentId)!.push(node)
  }

  for (const groupNode of groups) {
    const children = childGroups.get(groupNode.id)
    if (!children || children.length === 0) {
      continue
    }

    const groupData = (groupNode.data || {}) as { meta?: { subgraphDirection?: string } }
    const direction = String(groupData.meta?.subgraphDirection || 'TB').toUpperCase()
    const isHorizontal = direction === 'LR' || direction === 'RL'

    const orderedChildren = [...children].sort((left, right) => {
      if (isHorizontal) {
        return left.position.x - right.position.x
      }
      return left.position.y - right.position.y
    })

    // Keep subgraph direction semantics while avoiding global collapse.
    const packGap = 24
    let cursorX = Math.min(...orderedChildren.map((child) => child.position.x))
    let cursorY = Math.min(...orderedChildren.map((child) => child.position.y))
    const centerX =
      orderedChildren.reduce((sum, child) => sum + child.position.x, 0) /
      Math.max(orderedChildren.length, 1)
    const centerY =
      orderedChildren.reduce((sum, child) => sum + child.position.y, 0) /
      Math.max(orderedChildren.length, 1)

    for (const child of orderedChildren) {
      const childWidth = Number((child.style as { width?: number } | undefined)?.width || 180)
      const childHeight = Number((child.style as { height?: number } | undefined)?.height || 56)

      if (isHorizontal) {
        child.position = {
          x: cursorX,
          y: centerY,
        }
        cursorX += childWidth + packGap
      } else {
        child.position = {
          x: centerX,
          y: cursorY,
        }
        cursorY += childHeight + packGap
      }
    }

    let minX = Number.POSITIVE_INFINITY
    let minY = Number.POSITIVE_INFINITY
    let maxX = Number.NEGATIVE_INFINITY
    let maxY = Number.NEGATIVE_INFINITY

    for (const child of children) {
      const childWidth = Number((child.style as { width?: number } | undefined)?.width || 180)
      const childHeight = Number((child.style as { height?: number } | undefined)?.height || 56)
      minX = Math.min(minX, child.position.x)
      minY = Math.min(minY, child.position.y)
      maxX = Math.max(maxX, child.position.x + childWidth)
      maxY = Math.max(maxY, child.position.y + childHeight)
    }

    const paddingX = 24
    const paddingTop = 44
    const paddingBottom = 22

    const width = Math.max(260, maxX - minX + paddingX * 2)
    const height = Math.max(120, maxY - minY + paddingTop + paddingBottom)

    groupNode.position = {
      x: minX - paddingX,
      y: minY - paddingTop,
    }

    groupNode.type = 'flowGroupNode'
    groupNode.draggable = true
    groupNode.selectable = true
    groupNode.style = {
      ...(groupNode.style || {}),
      width,
      height,
      border: '2px solid #94a3b8',
      borderRadius: 18,
      background: 'linear-gradient(180deg, #f1f5f9, #ffffff)',
      color: '#334155',
      fontWeight: 700,
      padding: '10px 14px',
      boxShadow: '0 8px 18px rgba(51, 65, 85, 0.14)',
    }
  }

  // Convert grouped children to React Flow parented nodes so dragging a group moves all descendants.
  const absolutePositionById = new Map<string, { x: number; y: number }>()
  for (const node of nodes) {
    absolutePositionById.set(node.id, {
      x: node.position.x,
      y: node.position.y,
    })
  }

  const nodeById = new Map(nodes.map((node) => [node.id, node]))
  for (const node of nodes) {
    const parentId = String((node.data as { parentId?: string } | undefined)?.parentId || '')
    if (!parentId) {
      continue
    }

    const parent = nodeById.get(parentId)
    if (!parent) {
      continue
    }

    const childAbsolute = absolutePositionById.get(node.id)
    const parentAbsolute = absolutePositionById.get(parentId)
    if (!childAbsolute || !parentAbsolute) {
      continue
    }

    node.parentNode = parentId
    node.extent = 'parent'
    node.position = {
      x: childAbsolute.x - parentAbsolute.x,
      y: childAbsolute.y - parentAbsolute.y,
    }
  }
}


export function buildReactFlowState(
  parsed: ParsedFlowchart,
  diagramType: DiagramType,
): {
  nodes: Node[]
  edges: Edge[]
} {
  if (diagramType === 'sequenceDiagram') {
    return layoutSequenceNodes(parsed, diagramType)
  }

  if (diagramType === 'stateDiagram') {
    return layoutStateNodes(parsed, diagramType)
  }

  if (diagramType === 'gantt') {
    return layoutGanttNodes(parsed, diagramType)
  }

  const theme = getDiagramTheme(diagramType)
  const graph = new dagre.graphlib.Graph()
  graph.setDefaultEdgeLabel(() => ({}))
  graph.setGraph({
    rankdir: parsed.direction,
    ranksep: 70,
    nodesep: 45,
    marginx: 24,
    marginy: 24,
  })

  for (const node of parsed.nodes) {
    const size = getNodeSize(node, diagramType)
    graph.setNode(node.id, { width: size.width, height: size.height })
  }

  for (const edge of parsed.edges) {
    graph.setEdge(edge.source, edge.target)
  }

  dagre.layout(graph)

  const nodes: Node[] = parsed.nodes.map((node) => {
    const size = getNodeSize(node, diagramType)
    const position = graph.node(node.id)
    return {
      id: node.id,
      type: diagramType === 'flowchart' && node.role === 'stateGroup' ? 'flowGroupNode' : getNodeType(diagramType),
      data: {
        label: node.label,
        shape: node.shape,
        diagramType,
        role: node.role,
        sections: node.sections || [],
        parentId: node.parentId,
        meta: node.meta,
      },
      position: {
        x: position.x - size.width / 2,
        y: position.y - size.height / 2,
      },
      style: {
        width: size.width,
        height: size.height,
        borderRadius: 0,
        borderColor: theme.border,
        background: 'transparent',
        borderWidth: 0,
        padding: 0,
        boxSizing: 'border-box',
      },
    }
  })

  if (diagramType === 'flowchart') {
    applyFlowchartSubgraphLayout(nodes)
  }

  const geometryByNodeId = new Map<string, AnchorGeometry>()

  const nodeById = new Map(nodes.map((node) => [node.id, node]))

  const getAbsolutePosition = (node: Node): { x: number; y: number } => {
    let x = node.position.x
    let y = node.position.y
    let parentId = node.parentNode

    while (parentId) {
      const parent = nodeById.get(parentId)
      if (!parent) {
        break
      }

      x += parent.position.x
      y += parent.position.y
      parentId = parent.parentNode
    }

    return { x, y }
  }

  for (const node of nodes) {
    const width = Number((node.style as { width?: number } | undefined)?.width || 0)
    const height = Number((node.style as { height?: number } | undefined)?.height || 0)
    const absolute = getAbsolutePosition(node)
    geometryByNodeId.set(node.id, {
      center: {
        x: absolute.x + width / 2,
        y: absolute.y + height / 2,
      },
      width,
      height,
      shape: (node.data as { shape?: NodeShape } | undefined)?.shape,
    })
  }

  const edges: Edge[] = parsed.edges.map((edge) => {
    const edgeStroke = String(edge.meta?.edgeStroke || theme.edge)
    const edgeStrokeWidth = Number(String(edge.meta?.edgeStrokeWidth || '').replace('px', ''))
    const parsedDash = String(edge.meta?.edgeStrokeDasharray || '')
    const labelColor = String(edge.meta?.edgeLabelColor || '')

    const style: Edge['style'] = {
      stroke: edgeStroke,
      strokeWidth: Number.isFinite(edgeStrokeWidth) && edgeStrokeWidth > 0
        ? edgeStrokeWidth
        : edge.style === 'thick'
          ? 2.8
          : 1.8,
      strokeDasharray: parsedDash || (edge.style === 'dotted' ? '5 4' : undefined),
    }

    const edgeType =
      diagramType === 'flowchart'
        ? 'flowchartShapeEdge'
        : diagramType === 'classDiagram'
          ? 'bezier'
          : diagramType === 'erDiagram'
            ? 'straight'
            : 'smoothstep'

    const sourceGeometry = geometryByNodeId.get(edge.source)
    const targetGeometry = geometryByNodeId.get(edge.target)
    const anchors =
      diagramType === 'flowchart' && sourceGeometry && targetGeometry
        ? chooseAnchorsForEdge(sourceGeometry, targetGeometry)
        : null

    return {
      id: edge.id,
      source: edge.source,
      target: edge.target,
      sourceHandle: anchors ? `s-${anchors.source}` : undefined,
      targetHandle: anchors ? `t-${anchors.target}` : undefined,
      type: edgeType as Edge['type'],
      label: edge.label,
      labelStyle: labelColor ? { fill: labelColor, color: labelColor, fontWeight: 700 } : undefined,
      data:
        diagramType === 'flowchart'
          ? {
              sourceShape: sourceGeometry?.shape,
              targetShape: targetGeometry?.shape,
              sourceSide: anchors?.source,
              targetSide: anchors?.target,
            }
          : undefined,
      markerEnd: {
        type: MarkerType.ArrowClosed,
        color: edgeStroke,
      },
      style,
    }
  })

  return { nodes, edges }
}
