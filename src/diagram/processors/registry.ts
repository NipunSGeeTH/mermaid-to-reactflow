import type { DiagramType } from '../detectDiagramType'
import type { ParseResult } from '../types'
import { parseClassDiagram } from './classProcessor'
import { parseErDiagram } from './erProcessor'
import { parseFlowchartDiagram } from './flowchartProcessor'
import { parseGenericDiagram } from './genericProcessor'
import { parseGanttDiagram } from './ganttProcessor'
import { parseSequenceDiagram } from './sequenceProcessor'
import { parseStateDiagram } from './stateProcessor'

type Parser = (text: string) => ParseResult

const PROCESSORS: Record<string, Parser> = {
  flowchart: parseFlowchartDiagram,
  sequenceDiagram: parseSequenceDiagram,
  stateDiagram: parseStateDiagram,
  classDiagram: parseClassDiagram,
  erDiagram: parseErDiagram,
  gantt: parseGanttDiagram,
  journey: (text: string) => parseGenericDiagram(text, 'journey'),
  pie: (text: string) => parseGenericDiagram(text, 'pie'),
  mindmap: (text: string) => parseGenericDiagram(text, 'mindmap'),
  timeline: (text: string) => parseGenericDiagram(text, 'timeline'),
  quadrantChart: (text: string) => parseGenericDiagram(text, 'quadrantChart'),
  requirementDiagram: (text: string) => parseGenericDiagram(text, 'requirementDiagram'),
  gitGraph: (text: string) => parseGenericDiagram(text, 'gitGraph'),
  c4: (text: string) => parseGenericDiagram(text, 'c4'),
  sankey: (text: string) => parseGenericDiagram(text, 'sankey'),
  xychart: (text: string) => parseGenericDiagram(text, 'xychart'),
  block: (text: string) => parseGenericDiagram(text, 'block'),
  packet: (text: string) => parseGenericDiagram(text, 'packet'),
  kanban: (text: string) => parseGenericDiagram(text, 'kanban'),
  architecture: (text: string) => parseGenericDiagram(text, 'architecture'),
}

export function parseByDiagramType(text: string, diagramType: DiagramType): ParseResult {
  const processor = PROCESSORS[diagramType]
  if (processor) {
    return processor(text)
  }

  return parseGenericDiagram(text, diagramType)
}
