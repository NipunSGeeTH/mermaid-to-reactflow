export type FlowDirection = 'TB' | 'LR' | 'RL' | 'BT'

export type NodeShape =
  | 'rect'
  | 'round'
  | 'circle'
  | 'diamond'
  | 'stadium'
  | 'hexagon'
  | 'parallelogram'
  | 'parallelogramAlt'
  | 'cylinder'
  | 'trapezoid'
  | 'trapezoidAlt'
  | 'subroutine'

export type NodeRole = 'generic' | 'participant' | 'event' | 'state' | 'stateGroup' | 'class' | 'entity'

export type NodeSection = {
  title: string
  items: string[]
}

export type ParsedNode = {
  id: string
  label: string
  shape: NodeShape
  role?: NodeRole
  sections?: NodeSection[]
  parentId?: string
  meta?: Record<string, string | number | boolean | undefined>
}

export type ParsedEdge = {
  id: string
  source: string
  target: string
  style: 'solid' | 'dotted' | 'thick'
  label?: string
  meta?: Record<string, string | number | boolean | undefined>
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
