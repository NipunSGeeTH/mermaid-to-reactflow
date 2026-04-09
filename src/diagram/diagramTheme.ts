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

export type ThemePreset = 'classic' | 'ocean' | 'sunset' | 'forest' | 'mono'
export type ThemeColorMode = 'unified' | 'perObject'

type ThemePalette = {
  label: string
  accent: string
  accentSoft: string
  border: string
  surface: string
  edge: string
  shadow: string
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

const PRESET_PALETTES: Record<ThemePreset, ThemePalette> = {
  classic: {
    label: 'Classic',
    accent: '#2563eb',
    accentSoft: '#dbeafe',
    border: '#1e3a8a',
    surface: '#eff6ff',
    edge: '#1e293b',
    shadow: 'rgba(37, 99, 235, 0.16)',
  },
  ocean: {
    label: 'Ocean',
    accent: '#0f766e',
    accentSoft: '#ccfbf1',
    border: '#115e59',
    surface: '#f0fdfa',
    edge: '#134e4a',
    shadow: 'rgba(15, 118, 110, 0.16)',
  },
  sunset: {
    label: 'Sunset',
    accent: '#ea580c',
    accentSoft: '#ffedd5',
    border: '#9a3412',
    surface: '#fff7ed',
    edge: '#7c2d12',
    shadow: 'rgba(234, 88, 12, 0.18)',
  },
  forest: {
    label: 'Forest',
    accent: '#16a34a',
    accentSoft: '#dcfce7',
    border: '#166534',
    surface: '#f0fdf4',
    edge: '#14532d',
    shadow: 'rgba(22, 163, 74, 0.16)',
  },
  mono: {
    label: 'Monochrome',
    accent: '#334155',
    accentSoft: '#e2e8f0',
    border: '#1f2937',
    surface: '#f8fafc',
    edge: '#111827',
    shadow: 'rgba(51, 65, 85, 0.16)',
  },
}

let activeThemePreset: ThemePreset = 'classic'
let activeThemeColorMode: ThemeColorMode = 'unified'

const OBJECT_ACCENTS = [
  '#2563eb',
  '#0f766e',
  '#ea580c',
  '#16a34a',
  '#9333ea',
  '#dc2626',
  '#0891b2',
  '#ca8a04',
]

function hexToRgb(hex: string) {
  const normalized = hex.replace('#', '')
  const value = normalized.length === 3 ? normalized.split('').map((part) => part + part).join('') : normalized
  const numeric = Number.parseInt(value, 16)

  return {
    r: (numeric >> 16) & 255,
    g: (numeric >> 8) & 255,
    b: numeric & 255,
  }
}

function rgbToHex(red: number, green: number, blue: number) {
  return `#${[red, green, blue]
    .map((channel) => Math.max(0, Math.min(255, Math.round(channel))).toString(16).padStart(2, '0'))
    .join('')}`
}

function mixHexColors(base: string, target: string, amount: number) {
  const left = hexToRgb(base)
  const right = hexToRgb(target)

  return rgbToHex(
    left.r + (right.r - left.r) * amount,
    left.g + (right.g - left.g) * amount,
    left.b + (right.b - left.b) * amount,
  )
}

function hashString(value: string) {
  let hash = 5381
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash * 33) ^ value.charCodeAt(index)
  }
  return hash >>> 0
}

export function getThemePresetOptions() {
  return (Object.keys(PRESET_PALETTES) as ThemePreset[]).map((key) => ({
    value: key,
    label: PRESET_PALETTES[key].label,
  }))
}

export function setThemePreset(preset: ThemePreset) {
  activeThemePreset = preset
}

export function getThemeColorModeOptions() {
  return [
    { value: 'unified' as const, label: 'Unified colors' },
    { value: 'perObject' as const, label: 'Different object colors' },
  ]
}

export function setThemeColorMode(mode: ThemeColorMode) {
  activeThemeColorMode = mode
}

function applyPreset(theme: DiagramTheme): DiagramTheme {
  const palette = PRESET_PALETTES[activeThemePreset]

  return {
    ...theme,
    name: `${theme.name} - ${palette.label}`,
    accent: palette.accent,
    accentSoft: palette.accentSoft,
    border: palette.border,
    surface: palette.surface,
    edge: palette.edge,
    shadow: palette.shadow,
  }
}

function applyObjectColor(baseTheme: DiagramTheme, objectKey?: string): DiagramTheme {
  if (activeThemeColorMode !== 'perObject' || !objectKey) {
    return baseTheme
  }

  const accent = OBJECT_ACCENTS[hashString(objectKey) % OBJECT_ACCENTS.length]
  const accentSoft = mixHexColors(accent, '#ffffff', 0.82)
  const border = mixHexColors(accent, '#111827', 0.42)
  const surface = mixHexColors(accent, '#ffffff', 0.92)
  const edge = mixHexColors(accent, '#0f172a', 0.54)
  const { r, g, b } = hexToRgb(accent)

  return {
    ...baseTheme,
    accent,
    accentSoft,
    border,
    surface,
    edge,
    shadow: `rgba(${r}, ${g}, ${b}, 0.18)`,
  }
}

export function getDiagramTheme(diagramType: DiagramType, objectKey?: string): DiagramTheme {
  let baseTheme: DiagramTheme

  if (diagramType === 'flowchart') {
    baseTheme = applyPreset(THEMES.flowchart)
  } else if (diagramType === 'sequenceDiagram') {
    baseTheme = applyPreset(THEMES.sequenceDiagram)
  } else if (diagramType === 'stateDiagram') {
    baseTheme = applyPreset(THEMES.stateDiagram)
  } else if (diagramType === 'classDiagram') {
    baseTheme = applyPreset(THEMES.classDiagram)
  } else if (diagramType === 'erDiagram') {
    baseTheme = applyPreset(THEMES.erDiagram)
  } else if (diagramType === 'gantt') {
    baseTheme = applyPreset(THEMES.gantt)
  } else {
    baseTheme = applyPreset(THEMES.generic)
  }

  return applyObjectColor(baseTheme, objectKey)
}
