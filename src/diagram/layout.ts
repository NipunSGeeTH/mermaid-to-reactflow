import * as dagre from 'dagre'
import { MarkerType, type Edge, type Node } from 'reactflow'
import type { DiagramType } from './detectDiagramType'
import { getDiagramTheme } from './diagramTheme'
import type { ParsedFlowchart, ParsedNode } from './types'

type NodeSize = { width: number; height: number }
type LayoutResult = {
  nodes: Node[]
  edges: Edge[]
}

const STATE_CHILD_GAP = 16
const STATE_PADDING = 20
const STATE_HEADER_HEIGHT = 42

function getChildren(nodes: ParsedNode[], parentId?: string) {
  return nodes.filter((node) => (node.parentId || undefined) === (parentId || undefined))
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
      const children = getChildren(nodes, node.id)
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
      size = { width: 60, height: 60 }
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

    const children = getChildren(parsed.nodes, parentId)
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

  if (diagramType === 'sequenceDiagram') {
    if (node.role === 'participant') {
      return { width: 180, height: 320 }
    }

    return { width: 210, height: 54 }
  }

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

  return { width: 180, height: 56 }
}

function getNodeType(node: ParsedNode, diagramType: DiagramType): string {
  if (diagramType === 'sequenceDiagram') {
    return node.role === 'event' ? 'sequenceEventNode' : 'sequenceLaneNode'
  }

  if (diagramType === 'stateDiagram') {
    return 'stateNode'
  }

  if (diagramType === 'classDiagram') {
    return 'classNode'
  }

  if (diagramType === 'erDiagram') {
    return 'entityNode'
  }

  return 'diagramNode'
}

export function buildReactFlowState(
  parsed: ParsedFlowchart,
  diagramType: DiagramType,
): {
  nodes: Node[]
  edges: Edge[]
} {
  if (diagramType === 'stateDiagram') {
    return layoutStateNodes(parsed, diagramType)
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
      type: getNodeType(node, diagramType),
      data: {
        label: node.label,
        shape: node.shape,
        diagramType,
        role: node.role,
        sections: node.sections || [],
      },
      position: {
        x: position.x - size.width / 2,
        y: position.y - size.height / 2,
      },
      style: {
        width: size.width,
        height: size.height,
        borderRadius:
          diagramType === 'sequenceDiagram'
            ? 18
            : node.shape === 'circle'
              ? 999
              : node.shape === 'round'
                ? 16
                : theme.nodeRadius,
        borderColor: theme.border,
        background: diagramType === 'flowchart' ? theme.surface : 'transparent',
        borderWidth: diagramType === 'flowchart' ? 2 : 0,
        padding: 0,
        boxSizing: 'border-box',
      },
    }
  })

  const edges: Edge[] = parsed.edges.map((edge) => {
    const style: Edge['style'] = {
      stroke: theme.edge,
      strokeWidth: diagramType === 'sequenceDiagram' ? 2.4 : edge.style === 'thick' ? 2.8 : 1.8,
      strokeDasharray: edge.style === 'dotted' ? '5 4' : undefined,
    }

    const edgeType =
      diagramType === 'sequenceDiagram'
        ? 'step'
        : diagramType === 'classDiagram'
          ? 'bezier'
          : diagramType === 'erDiagram'
            ? 'straight'
            : 'smoothstep'

    return {
      id: edge.id,
      source: edge.source,
      target: edge.target,
      type: edgeType as Edge['type'],
      label: edge.label,
      markerEnd: {
        type: MarkerType.ArrowClosed,
        color: theme.edge,
      },
      style,
    }
  })

  return { nodes, edges }
}
