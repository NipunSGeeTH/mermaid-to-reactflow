import { Handle, Position, type NodeProps } from 'reactflow'
import { useState } from 'react'
import type { DiagramType } from './detectDiagramType'
import { getDiagramTheme } from './diagramTheme'

type DiagramNodeData = {
  label: string
  shape?: string
  diagramType: DiagramType
  meta?: {
    className?: string
    fill?: string
    stroke?: string
    strokeWidth?: string
    color?: string
    clickHref?: string
    clickTarget?: string
    clickTooltip?: string
  }
}

const SHAPE_RADIUS: Record<string, number> = {
  rect: 10,
  round: 16,
  circle: 999,
  diamond: 16,
  stadium: 999,
}

export function DiagramNode({ data }: NodeProps<DiagramNodeData>) {
  const [isHovered, setIsHovered] = useState(false)
  const theme = getDiagramTheme(data.diagramType)
  const shapeRadius = SHAPE_RADIUS[data.shape || 'rect'] ?? theme.nodeRadius
  const customBorder = data.meta?.stroke || theme.border
  const customBackground = data.meta?.fill || theme.surface
  const customTextColor = data.meta?.color || '#0f172a'

  const onNodeClick = () => {
    if (!data.meta?.clickHref) {
      return
    }

    window.open(data.meta.clickHref, data.meta.clickTarget || '_blank', 'noopener,noreferrer')
  }

  return (
    <div
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onDoubleClick={onNodeClick}
      title={data.meta?.clickTooltip || data.meta?.clickHref || undefined}
      style={{
        minWidth: 170,
        maxWidth: 240,
        padding: '0.75rem 0.9rem',
        borderRadius: shapeRadius,
        border: `2px solid ${isHovered ? theme.accent : customBorder}`,
        background: isHovered
          ? `linear-gradient(180deg, ${theme.accentSoft}, #ffffff)`
          : `linear-gradient(180deg, ${customBackground}, #ffffff)`,
        boxShadow: isHovered
          ? `0 0 0 3px ${theme.accentSoft}, 0 12px 24px ${theme.shadow}`
          : `0 12px 24px ${theme.shadow}`,
        color: customTextColor,
        cursor: data.meta?.clickHref ? 'pointer' : 'default',
        transition: 'all 0.2s ease-in-out',
        transform: isHovered ? 'translateY(-2px)' : 'translateY(0)',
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
        {data.meta?.className ? <span style={{ opacity: 0.75 }}>| {data.meta.className}</span> : null}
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
