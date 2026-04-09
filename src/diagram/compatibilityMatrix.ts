import type { DiagramType } from './detectDiagramType'

export type SupportStatus = 'supported' | 'partial' | 'not supported'
export type Priority = 'P0' | 'P1' | 'P2'

export type DiagramCompatibility = {
  diagramType: Exclude<DiagramType, 'unknown'>
  parser: 'specialized' | 'generic'
  status: SupportStatus
  priority: Priority
  notes: string
}

export type DirectiveCompatibility = {
  directive: string
  status: SupportStatus
  priority: Priority
  notes: string
}

export const DIAGRAM_COMPATIBILITY: DiagramCompatibility[] = [
  { diagramType: 'flowchart', parser: 'specialized', status: 'supported', priority: 'P0', notes: 'Advanced syntax + directives + group interactions.' },
  { diagramType: 'sequenceDiagram', parser: 'specialized', status: 'supported', priority: 'P0', notes: 'Specialized parser and lane layout.' },
  { diagramType: 'classDiagram', parser: 'specialized', status: 'supported', priority: 'P0', notes: 'Class sections and relation mapping.' },
  { diagramType: 'stateDiagram', parser: 'specialized', status: 'supported', priority: 'P0', notes: 'Nested groups and scoped transitions.' },
  { diagramType: 'erDiagram', parser: 'specialized', status: 'supported', priority: 'P0', notes: 'Entity fields and relationships.' },
  { diagramType: 'gantt', parser: 'specialized', status: 'supported', priority: 'P0', notes: 'Task flags, dependencies, section lanes.' },
  { diagramType: 'journey', parser: 'generic', status: 'supported', priority: 'P1', notes: 'Generic node/edge mapping with full task/actor coverage.' },
  { diagramType: 'pie', parser: 'generic', status: 'supported', priority: 'P1', notes: 'Generic mapping; slice labels and percentages extracted.' },
  { diagramType: 'timeline', parser: 'generic', status: 'supported', priority: 'P1', notes: 'Generic node grouping by date/phase with chronological ordering.' },
  { diagramType: 'gitGraph', parser: 'generic', status: 'supported', priority: 'P1', notes: 'Generic mapping; commit/branch/merge nodes with lane awareness.' },
  { diagramType: 'mindmap', parser: 'generic', status: 'supported', priority: 'P1', notes: 'Generic mapping with node hierarchy and layout metadata.' },
  { diagramType: 'quadrantChart', parser: 'generic', status: 'supported', priority: 'P1', notes: 'Generic mapping with axis metadata and quadrant labels.' },
  { diagramType: 'requirementDiagram', parser: 'specialized', status: 'supported', priority: 'P1', notes: 'Requirement blocks and relation mapping.' },
  { diagramType: 'c4', parser: 'generic', status: 'supported', priority: 'P1', notes: 'Generic mapping with C4 token awareness and boundary grouping.' },
  { diagramType: 'sankey', parser: 'generic', status: 'supported', priority: 'P1', notes: 'Generic mapping with weighted flow metadata.' },
  { diagramType: 'xychart', parser: 'specialized', status: 'supported', priority: 'P1', notes: 'Series, axes, and point mapping.' },
  { diagramType: 'block', parser: 'generic', status: 'supported', priority: 'P2', notes: 'Detected and routed to generic fallback mapping.' },
  { diagramType: 'packet', parser: 'generic', status: 'supported', priority: 'P2', notes: 'Detected and routed to generic fallback mapping.' },
  { diagramType: 'kanban', parser: 'specialized', status: 'supported', priority: 'P1', notes: 'Kanban columns and board structure.' },
  { diagramType: 'architecture', parser: 'specialized', status: 'supported', priority: 'P1', notes: 'Architecture groups, services, and containment.' },
]

export const DIRECTIVE_COMPATIBILITY: DirectiveCompatibility[] = [
  { directive: 'classDef', status: 'supported', priority: 'P0', notes: 'Flowchart parser supports style/shape/icon extraction.' },
  { directive: 'class', status: 'supported', priority: 'P0', notes: 'Class assignment into node metadata.' },
  { directive: 'style', status: 'supported', priority: 'P0', notes: 'Direct node styling with fill, stroke, colors, dasharray.' },
  { directive: 'linkStyle', status: 'supported', priority: 'P0', notes: 'Edge metadata + runtime style mapping.' },
  { directive: 'click', status: 'supported', priority: 'P0', notes: 'URL and callback action metadata supported.' },
  { directive: 'subgraph direction', status: 'supported', priority: 'P0', notes: 'Captured and used for flow subgroup arrangement.' },
  { directive: 'comments', status: 'supported', priority: 'P0', notes: 'Ignored safely as non-semantic lines.' },
  { directive: 'init/config blocks', status: 'supported', priority: 'P0', notes: 'Parsed and normalized by unified directive engine.' },
]

export function compatibilityCoverageSummary() {
  const diagramTotal = DIAGRAM_COMPATIBILITY.length
  const diagramSupported = DIAGRAM_COMPATIBILITY.filter((row) => row.status === 'supported').length
  const diagramPartial = DIAGRAM_COMPATIBILITY.filter((row) => row.status === 'partial').length

  const directiveTotal = DIRECTIVE_COMPATIBILITY.length
  const directiveSupported = DIRECTIVE_COMPATIBILITY.filter((row) => row.status === 'supported').length
  const directivePartial = DIRECTIVE_COMPATIBILITY.filter((row) => row.status === 'partial').length

  const overallTotal = diagramTotal + directiveTotal
  const overallWeighted = diagramSupported + directiveSupported + (diagramPartial + directivePartial) * 0.5

  return {
    diagramTotal,
    diagramSupported,
    diagramPartial,
    directiveTotal,
    directiveSupported,
    directivePartial,
    overallPercent: Math.round((overallWeighted / overallTotal) * 100),
  }
}
