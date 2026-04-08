import * as dagre from 'dagre'
import { MarkerType, type Edge, type Node } from 'reactflow'
import type { DiagramType } from './detectDiagramType'
import { getDiagramTheme } from './diagramTheme'
import type { ParsedFlowchart } from './types'

const NODE_WIDTH = 180
const NODE_HEIGHT = 56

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
    graph.setNode(node.id, { width: NODE_WIDTH, height: NODE_HEIGHT })
  }

  for (const edge of parsed.edges) {
    graph.setEdge(edge.source, edge.target)
  }

  dagre.layout(graph)

  const nodes: Node[] = parsed.nodes.map((node) => {
    const position = graph.node(node.id)
    return {
      id: node.id,
      type: 'diagramNode',
      data: { label: node.label, shape: node.shape, diagramType },
      position: {
        x: position.x - NODE_WIDTH / 2,
        y: position.y - NODE_HEIGHT / 2,
      },
      style: {
        width: NODE_WIDTH,
        minHeight: NODE_HEIGHT,
        borderRadius: node.shape === 'circle' ? 999 : node.shape === 'round' ? 16 : theme.nodeRadius,
        borderColor: theme.border,
        background: theme.surface,
        borderWidth: 2,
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
      type: edgeType,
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
