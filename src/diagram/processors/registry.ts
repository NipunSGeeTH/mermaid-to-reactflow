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
}

export function parseByDiagramType(text: string, diagramType: DiagramType): ParseResult {
  const processor = PROCESSORS[diagramType]
  if (processor) {
    return processor(text)
  }

  return parseGenericDiagram(text, diagramType)
}
