import * as dagre from 'dagre'
import { MarkerType, type Edge, type Node } from 'reactflow'
import type { DiagramType } from './detectDiagramType'
import { getDiagramTheme } from './diagramTheme'
import type { ParsedFlowchart, ParsedNode } from './types'

type NodeSize = { width: number; height: number }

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
        : diagramType === 'stateDiagram'
          ? 'smoothstep'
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
