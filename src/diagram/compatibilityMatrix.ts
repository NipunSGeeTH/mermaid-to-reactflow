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
  { diagramType: 'mindmap', parser: 'generic', status: 'partial', priority: 'P1', notes: 'Generic mapping; radial layout planned.' },
  { diagramType: 'quadrantChart', parser: 'generic', status: 'partial', priority: 'P1', notes: 'Generic mapping with axis metadata.' },
  { diagramType: 'requirementDiagram', parser: 'generic', status: 'partial', priority: 'P1', notes: 'Generic mapping and relation extraction.' },
  { diagramType: 'c4', parser: 'generic', status: 'partial', priority: 'P1', notes: 'Generic mapping with C4 token awareness.' },
  { diagramType: 'sankey', parser: 'generic', status: 'partial', priority: 'P1', notes: 'Generic mapping; weighted flow layout planned.' },
  { diagramType: 'xychart', parser: 'generic', status: 'partial', priority: 'P1', notes: 'Generic mapping with axis hints.' },
  { diagramType: 'block', parser: 'generic', status: 'not supported', priority: 'P2', notes: 'Detected and routed to generic fallback only.' },
  { diagramType: 'packet', parser: 'generic', status: 'not supported', priority: 'P2', notes: 'Detected and routed to generic fallback only.' },
  { diagramType: 'kanban', parser: 'generic', status: 'partial', priority: 'P1', notes: 'Generic mapping with lane awareness planned.' },
  { diagramType: 'architecture', parser: 'generic', status: 'partial', priority: 'P1', notes: 'Generic mapping and actor token hints.' },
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
