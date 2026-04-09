import type { DiagramType } from './detectDiagramType'

export type DiagramTheme = {
  name: string
  accent: string
  accentSoft: string
  border: string
  surface: string
  edge: string
  shadow: string
  nodeRadius: number
}

const THEMES: Record<string, DiagramTheme> = {
  flowchart: {
    name: 'Flowchart',
    accent: '#1d4ed8',
    accentSoft: '#dbeafe',
    border: '#1e3a8a',
    surface: '#eff6ff',
    edge: '#1e293b',
    shadow: 'rgba(29, 78, 216, 0.14)',
    nodeRadius: 14,
  },
  sequenceDiagram: {
    name: 'Sequence',
    accent: '#7c3aed',
    accentSoft: '#ede9fe',
    border: '#5b21b6',
    surface: '#faf5ff',
    edge: '#6d28d9',
    shadow: 'rgba(124, 58, 237, 0.16)',
    nodeRadius: 12,
  },
  stateDiagram: {
    name: 'State',
    accent: '#059669',
    accentSoft: '#d1fae5',
    border: '#047857',
    surface: '#ecfdf5',
    edge: '#065f46',
    shadow: 'rgba(5, 150, 105, 0.15)',
    nodeRadius: 999,
  },
  classDiagram: {
    name: 'Class',
    accent: '#d97706',
    accentSoft: '#ffedd5',
    border: '#b45309',
    surface: '#fff7ed',
    edge: '#92400e',
    shadow: 'rgba(217, 119, 6, 0.15)',
    nodeRadius: 10,
  },
  erDiagram: {
    name: 'ER',
    accent: '#db2777',
    accentSoft: '#fce7f3',
    border: '#be185d',
    surface: '#fff1f2',
    edge: '#9d174d',
    shadow: 'rgba(219, 39, 119, 0.15)',
    nodeRadius: 12,
  },
  gantt: {
    name: 'Gantt',
    accent: '#f59e0b',
    accentSoft: '#fef3c7',
    border: '#d97706',
    surface: '#fffbeb',
    edge: '#b45309',
    shadow: 'rgba(245, 158, 11, 0.15)',
    nodeRadius: 8,
  },
  generic: {
    name: 'Generic',
    accent: '#475569',
    accentSoft: '#e2e8f0',
    border: '#334155',
    surface: '#f8fafc',
    edge: '#334155',
    shadow: 'rgba(71, 85, 105, 0.14)',
    nodeRadius: 12,
  },
}

export function getDiagramTheme(diagramType: DiagramType): DiagramTheme {
  if (diagramType === 'flowchart') {
    return THEMES.flowchart
  }

  if (diagramType === 'sequenceDiagram') {
    return THEMES.sequenceDiagram
  }

  if (diagramType === 'stateDiagram') {
    return THEMES.stateDiagram
  }

  if (diagramType === 'classDiagram') {
    return THEMES.classDiagram
  }

  if (diagramType === 'erDiagram') {
    return THEMES.erDiagram
  }

  if (diagramType === 'gantt') {
    return THEMES.gantt
  }

  return THEMES.generic
}
