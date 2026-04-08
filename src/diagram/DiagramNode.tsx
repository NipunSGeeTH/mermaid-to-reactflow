import { Handle, Position, type NodeProps } from 'reactflow'
import type { DiagramType } from './detectDiagramType'
import { getDiagramTheme } from './diagramTheme'

type DiagramNodeData = {
  label: string
  shape?: string
  diagramType: DiagramType
}

const SHAPE_RADIUS: Record<string, number> = {
  rect: 10,
  round: 16,
  circle: 999,
  diamond: 16,
  stadium: 999,
}

export function DiagramNode({ data }: NodeProps<DiagramNodeData>) {
  const theme = getDiagramTheme(data.diagramType)
  const shapeRadius = SHAPE_RADIUS[data.shape || 'rect'] ?? theme.nodeRadius

  return (
    <div
      style={{
        minWidth: 170,
        maxWidth: 240,
        padding: '0.75rem 0.9rem',
        borderRadius: shapeRadius,
        border: `2px solid ${theme.border}`,
        background: `linear-gradient(180deg, ${theme.surface}, #ffffff)`,
        boxShadow: `0 12px 24px ${theme.shadow}`,
        color: '#0f172a',
      }}
    >
      <Handle type="target" position={Position.Top} style={{ background: theme.accent }} />
      <div
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '0.4rem',
          marginBottom: '0.45rem',
          padding: '0.2rem 0.5rem',
          borderRadius: 999,
          background: theme.accentSoft,
          color: theme.border,
          fontSize: '0.72rem',
          fontWeight: 700,
          letterSpacing: '0.04em',
          textTransform: 'uppercase',
        }}
      >
        {theme.name}
        {data.shape ? <span style={{ opacity: 0.75 }}>• {data.shape}</span> : null}
      </div>
      <div
        style={{
          fontSize: '0.95rem',
          fontWeight: 700,
          lineHeight: 1.35,
          whiteSpace: 'pre-wrap',
          wordBreak: 'break-word',
        }}
      >
        {data.label}
      </div>
      <Handle type="source" position={Position.Bottom} style={{ background: theme.accent }} />
    </div>
  )
}
