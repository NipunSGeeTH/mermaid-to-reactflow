export type DiagramType =
  | 'flowchart'
  | 'sequenceDiagram'
  | 'classDiagram'
  | 'stateDiagram'
  | 'erDiagram'
  | 'journey'
  | 'gantt'
  | 'pie'
  | 'mindmap'
  | 'timeline'
  | 'quadrantChart'
  | 'requirementDiagram'
  | 'gitGraph'
  | 'c4'
  | 'sankey'
  | 'xychart'
  | 'block'
  | 'packet'
  | 'kanban'
  | 'architecture'
  | 'unknown'

const KNOWN_TYPES: Array<{ startsWith: string; as: DiagramType }> = [
  { startsWith: 'flowchart', as: 'flowchart' },
  { startsWith: 'graph', as: 'flowchart' },
  { startsWith: 'sequencediagram', as: 'sequenceDiagram' },
  { startsWith: 'classdiagram', as: 'classDiagram' },
  { startsWith: 'statediagram-v2', as: 'stateDiagram' },
  { startsWith: 'statediagram', as: 'stateDiagram' },
  { startsWith: 'erdiagram', as: 'erDiagram' },
  { startsWith: 'journey', as: 'journey' },
  { startsWith: 'gantt', as: 'gantt' },
  { startsWith: 'pie', as: 'pie' },
  { startsWith: 'mindmap', as: 'mindmap' },
  { startsWith: 'timeline', as: 'timeline' },
  { startsWith: 'quadrantchart', as: 'quadrantChart' },
  { startsWith: 'requirementdiagram', as: 'requirementDiagram' },
  { startsWith: 'gitgraph', as: 'gitGraph' },
  { startsWith: 'c4context', as: 'c4' },
  { startsWith: 'c4container', as: 'c4' },
  { startsWith: 'c4component', as: 'c4' },
  { startsWith: 'sankey-beta', as: 'sankey' },
  { startsWith: 'xychart-beta', as: 'xychart' },
  { startsWith: 'block-beta', as: 'block' },
  { startsWith: 'packet-beta', as: 'packet' },
  { startsWith: 'kanban', as: 'kanban' },
  { startsWith: 'architecture-beta', as: 'architecture' },
]

export function detectDiagramType(text: string): DiagramType {
  const lines = text.replace(/\r/g, '').split('\n')

  for (const line of lines) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('%%')) {
      continue
    }

    const head = trimmed.toLowerCase()
    const match = KNOWN_TYPES.find((entry) => head.startsWith(entry.startsWith))
    if (match) {
      return match.as
    }

    break
  }

  return 'unknown'
}
