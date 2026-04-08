import type { DiagramType } from '../detectDiagramType'
import { parseGenericMermaid } from '../parseGenericMermaid'

export function parseGenericDiagram(text: string, diagramType: DiagramType) {
  return { ok: true as const, data: parseGenericMermaid(text, diagramType) }
}
