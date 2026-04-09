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
    icon?: string
    clickHref?: string
    clickAction?: string
    clickArgs?: string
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
  const customStrokeWidth = Number(String(data.meta?.strokeWidth || '').replace('px', ''))
  const interactive = Boolean(data.meta?.clickHref || data.meta?.clickAction)

  const onNodeClick = () => {
    if (data.meta?.clickHref) {
      window.open(data.meta.clickHref, data.meta.clickTarget || '_blank', 'noopener,noreferrer')
      return
    }

    if (data.meta?.clickAction) {
      const detail = {
        action: data.meta.clickAction,
        args: data.meta.clickArgs,
        label: data.label,
      }

      window.dispatchEvent(new CustomEvent('mermaid-node-action', { detail }))
    }
  }

  return (
    <div
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onDoubleClick={onNodeClick}
      title={data.meta?.clickTooltip || data.meta?.clickHref || data.meta?.clickAction || undefined}
      style={{
        minWidth: 170,
        maxWidth: 240,
        padding: '0.75rem 0.9rem',
        borderRadius: shapeRadius,
        border: `${Number.isFinite(customStrokeWidth) && customStrokeWidth > 0 ? customStrokeWidth : 2}px solid ${isHovered ? theme.accent : customBorder}`,
        background: isHovered
          ? `linear-gradient(180deg, ${theme.accentSoft}, #ffffff)`
          : `linear-gradient(180deg, ${customBackground}, #ffffff)`,
        boxShadow: isHovered
          ? `0 0 0 3px ${theme.accentSoft}, 0 12px 24px ${theme.shadow}`
          : `0 12px 24px ${theme.shadow}`,
        color: customTextColor,
        cursor: interactive ? 'pointer' : 'default',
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
        {data.meta?.icon ? <span style={{ opacity: 0.75 }}>| {data.meta.icon}</span> : null}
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
