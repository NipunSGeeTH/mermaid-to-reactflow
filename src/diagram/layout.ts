import * as dagre from 'dagre'
import { MarkerType, type Edge, type Node } from 'reactflow'
import type { ParsedFlowchart } from './types'

const NODE_WIDTH = 180
const NODE_HEIGHT = 56

export function buildReactFlowState(parsed: ParsedFlowchart): {
  nodes: Node[]
  edges: Edge[]
} {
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
      type: 'default',
      data: { label: node.label, shape: node.shape },
      position: {
        x: position.x - NODE_WIDTH / 2,
        y: position.y - NODE_HEIGHT / 2,
      },
      style: {
        width: NODE_WIDTH,
        minHeight: NODE_HEIGHT,
        borderRadius: node.shape === 'round' ? 14 : node.shape === 'circle' ? 28 : 8,
        borderColor: node.shape === 'diamond' ? '#92400e' : '#334155',
        background: node.shape === 'diamond' ? '#fff7ed' : '#f8fafc',
        borderWidth: 2,
      },
    }
  })

  const edges: Edge[] = parsed.edges.map((edge) => {
    const style: Edge['style'] = {
      stroke: '#1e293b',
      strokeWidth: edge.style === 'thick' ? 2.8 : 1.8,
      strokeDasharray: edge.style === 'dotted' ? '5 4' : undefined,
    }

    return {
      id: edge.id,
      source: edge.source,
      target: edge.target,
      type: 'smoothstep',
      label: edge.label,
      markerEnd: {
        type: MarkerType.ArrowClosed,
        color: '#1e293b',
      },
      style,
    }
  })

  return { nodes, edges }
}
