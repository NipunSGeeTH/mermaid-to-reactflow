export type FlowDirection = 'TB' | 'LR' | 'RL' | 'BT'

export type NodeShape = 'rect' | 'round' | 'circle' | 'diamond' | 'stadium'

export type ParsedNode = {
  id: string
  label: string
  shape: NodeShape
}

export type ParsedEdge = {
  id: string
  source: string
  target: string
  style: 'solid' | 'dotted' | 'thick'
  label?: string
}

export type ParsedFlowchart = {
  direction: FlowDirection
  nodes: ParsedNode[]
  edges: ParsedEdge[]
  warnings: string[]
}

export type DiagramError = {
  message: string
  line: number
  column: number
}

export type ParseResult =
  | { ok: true; data: ParsedFlowchart }
  | { ok: false; error: DiagramError }
