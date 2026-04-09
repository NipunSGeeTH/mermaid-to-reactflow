import { Handle, Position, type NodeProps } from 'reactflow'
import { useState } from 'react'
import type { DiagramType } from './detectDiagramType'
import { getDiagramTheme } from './diagramTheme'
import type { NodeShape } from './types'

type DiagramNodeData = {
  label: string
  shape?: NodeShape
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

const SHAPE_RADIUS: Record<NodeShape, number> = {
  rect: 10,
  round: 16,
  circle: 999,
  diamond: 16,
  stadium: 999,
  hexagon: 0,
  parallelogram: 0,
  parallelogramAlt: 0,
  cylinder: 16,
  trapezoid: 0,
  trapezoidAlt: 0,
  subroutine: 10,
}

function getShapeClipPath(shape: NodeShape | undefined) {
  if (shape === 'diamond') {
    return 'polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)'
  }

  if (shape === 'hexagon') {
    return 'polygon(16% 0%, 84% 0%, 100% 50%, 84% 100%, 16% 100%, 0% 50%)'
  }

  if (shape === 'parallelogram') {
    return 'polygon(12% 0%, 100% 0%, 88% 100%, 0% 100%)'
  }

  if (shape === 'parallelogramAlt') {
    return 'polygon(0% 0%, 88% 0%, 100% 100%, 12% 100%)'
  }

  if (shape === 'trapezoid') {
    return 'polygon(12% 0%, 88% 0%, 100% 100%, 0% 100%)'
  }

  if (shape === 'trapezoidAlt') {
    return 'polygon(0% 0%, 100% 0%, 88% 100%, 12% 100%)'
  }

  return undefined
}

function getShapeOutlinePoints(shape: NodeShape | undefined) {
  if (shape === 'diamond') {
    return '50,2 98,50 50,98 2,50'
  }

  if (shape === 'hexagon') {
    return '16,2 84,2 98,50 84,98 16,98 2,50'
  }

  if (shape === 'parallelogram') {
    return '12,2 98,2 88,98 2,98'
  }

  if (shape === 'parallelogramAlt') {
    return '2,2 88,2 98,98 12,98'
  }

  if (shape === 'trapezoid') {
    return '12,2 88,2 98,98 2,98'
  }

  if (shape === 'trapezoidAlt') {
    return '2,2 98,2 88,98 12,98'
  }

  return null
}

function getHandleCoordinates(shape: NodeShape, side: 'top' | 'right' | 'bottom' | 'left') {
  if (shape === 'parallelogram') {
    if (side === 'top') return { x: '62%', y: '0%' }
    if (side === 'bottom') return { x: '38%', y: '100%' }
  }

  if (shape === 'parallelogramAlt') {
    if (side === 'top') return { x: '38%', y: '0%' }
    if (side === 'bottom') return { x: '62%', y: '100%' }
  }

  if (shape === 'trapezoid') {
    if (side === 'left') return { x: '8%', y: '50%' }
    if (side === 'right') return { x: '92%', y: '50%' }
  }

  if (shape === 'trapezoidAlt') {
    if (side === 'left') return { x: '8%', y: '50%' }
    if (side === 'right') return { x: '92%', y: '50%' }
  }

  return {
    x: side === 'left' ? '0%' : side === 'right' ? '100%' : '50%',
    y: side === 'top' ? '0%' : side === 'bottom' ? '100%' : '50%',
  }
}

function getHandleStyle(shape: NodeShape, side: 'top' | 'right' | 'bottom' | 'left') {
  const coordinates = getHandleCoordinates(shape, side)
  return {
    left: coordinates.x,
    top: coordinates.y,
    transform: 'translate(-50%, -50%)',
    width: 8,
    height: 8,
    borderRadius: 999,
    opacity: 0,
    pointerEvents: 'none' as const,
  }
}

export function DiagramNode({ data, id }: NodeProps<DiagramNodeData>) {
  const [isHovered, setIsHovered] = useState(false)
  const theme = getDiagramTheme(data.diagramType, id)
  const shape = data.shape || 'rect'
  const shapeRadius = SHAPE_RADIUS[shape] ?? theme.nodeRadius
  const clipPath = getShapeClipPath(shape)
  const customBorder = data.meta?.stroke || theme.border
  const customBackground = data.meta?.fill || theme.surface
  const customTextColor = data.meta?.color || '#0f172a'
  const customStrokeWidth = Number(String(data.meta?.strokeWidth || '').replace('px', ''))
  const interactive = Boolean(data.meta?.clickHref || data.meta?.clickAction)
  const isDiamond = shape === 'diamond'
  const centerAlignedShape =
    shape === 'diamond' ||
    shape === 'circle' ||
    shape === 'hexagon' ||
    shape === 'parallelogram' ||
    shape === 'parallelogramAlt' ||
    shape === 'trapezoid' ||
    shape === 'trapezoidAlt'
  const outlineColor = isHovered ? theme.accent : customBorder
  const effectiveOutlineWidth = Number.isFinite(customStrokeWidth) && customStrokeWidth > 0 ? customStrokeWidth : 1
  const outlinePoints = getShapeOutlinePoints(shape)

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
        position: 'relative',
        overflow: 'visible',
        width: '100%',
        height: '100%',
        minWidth: 130,
        padding: centerAlignedShape ? '0.55rem 0.65rem' : '0.75rem 0.9rem',
        borderRadius: shape === 'subroutine' ? 10 : shapeRadius,
        clipPath,
        border: `${effectiveOutlineWidth}px solid ${outlineColor}`,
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
        display: 'flex',
        alignItems: centerAlignedShape ? 'center' : 'flex-start',
        justifyContent: centerAlignedShape ? 'center' : 'flex-start',
      }}
    >
      {isDiamond ? (
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            pointerEvents: 'none',
            opacity: 0.65,
          }}
        >
          <polygon
            points="50,2 98,50 50,98 2,50"
            fill="none"
            stroke={outlineColor}
            strokeWidth={1}
            strokeLinejoin="round"
          />
        </svg>
      ) : null}
      {outlinePoints ? (
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            pointerEvents: 'none',
            opacity: 0.8,
          }}
        >
          <polygon
            points={outlinePoints}
            fill="none"
            stroke={outlineColor}
            strokeWidth={1}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        </svg>
      ) : null}
      {shape === 'cylinder' ? (
        <>
          <div
            style={{
              position: 'absolute',
              left: 10,
              right: 10,
              top: -8,
              height: 16,
              border: `2px solid ${isHovered ? theme.accent : customBorder}`,
              borderRadius: '50%',
              background: '#ffffffcc',
              pointerEvents: 'none',
            }}
          />
          <div
            style={{
              position: 'absolute',
              left: 10,
              right: 10,
              bottom: -8,
              height: 16,
              border: `2px solid ${isHovered ? theme.accent : customBorder}`,
              borderRadius: '50%',
              background: '#ffffffb3',
              pointerEvents: 'none',
            }}
          />
        </>
      ) : null}
      {shape === 'subroutine' ? (
        <>
          <div
            style={{
              position: 'absolute',
              left: 8,
              top: 6,
              bottom: 6,
              width: 2,
              background: isHovered ? theme.accent : customBorder,
              opacity: 0.75,
              pointerEvents: 'none',
            }}
          />
          <div
            style={{
              position: 'absolute',
              right: 8,
              top: 6,
              bottom: 6,
              width: 2,
              background: isHovered ? theme.accent : customBorder,
              opacity: 0.75,
              pointerEvents: 'none',
            }}
          />
        </>
      ) : null}
      <Handle id="t-top" type="target" position={Position.Top} style={{ ...getHandleStyle(shape, 'top'), background: theme.accent }} />
      <Handle id="t-right" type="target" position={Position.Right} style={{ ...getHandleStyle(shape, 'right'), background: theme.accent }} />
      <Handle id="t-bottom" type="target" position={Position.Bottom} style={{ ...getHandleStyle(shape, 'bottom'), background: theme.accent }} />
      <Handle id="t-left" type="target" position={Position.Left} style={{ ...getHandleStyle(shape, 'left'), background: theme.accent }} />

      <Handle id="s-top" type="source" position={Position.Top} style={{ ...getHandleStyle(shape, 'top'), background: theme.accent }} />
      <Handle id="s-right" type="source" position={Position.Right} style={{ ...getHandleStyle(shape, 'right'), background: theme.accent }} />
      <Handle id="s-bottom" type="source" position={Position.Bottom} style={{ ...getHandleStyle(shape, 'bottom'), background: theme.accent }} />
      <Handle id="s-left" type="source" position={Position.Left} style={{ ...getHandleStyle(shape, 'left'), background: theme.accent }} />

      <div
        style={{
          fontSize: '0.95rem',
          fontWeight: 700,
          lineHeight: 1.35,
          whiteSpace: 'pre-wrap',
          wordBreak: 'break-word',
          textAlign: centerAlignedShape ? 'center' : 'left',
          maxWidth: centerAlignedShape ? '72%' : '100%',
        }}
      >
        {data.label}
      </div>
    </div>
  )
}
