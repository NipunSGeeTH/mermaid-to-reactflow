import {
  BaseEdge,
  getSmoothStepPath,
  Position,
  type EdgeProps,
} from 'reactflow'
import type { NodeShape } from './types'

type EdgeData = {
  sourceShape?: NodeShape
  targetShape?: NodeShape
  sourceSide?: 'top' | 'right' | 'bottom' | 'left'
  targetSide?: 'top' | 'right' | 'bottom' | 'left'
}

type Side = 'top' | 'right' | 'bottom' | 'left'

type Point = { x: number; y: number }

function sideFromHandle(handleId: string | null | undefined, fallback: Position): Side {
  const value = String(handleId || '').toLowerCase()
  if (value.endsWith('top')) return 'top'
  if (value.endsWith('right')) return 'right'
  if (value.endsWith('bottom')) return 'bottom'
  if (value.endsWith('left')) return 'left'

  if (fallback === Position.Top) return 'top'
  if (fallback === Position.Right) return 'right'
  if (fallback === Position.Bottom) return 'bottom'
  return 'left'
}

function nudgePoint(point: Point, side: Side, distance: number): Point {
  if (side === 'top') {
    return { x: point.x, y: point.y - distance }
  }

  if (side === 'right') {
    return { x: point.x + distance, y: point.y }
  }

  if (side === 'bottom') {
    return { x: point.x, y: point.y + distance }
  }

  return { x: point.x - distance, y: point.y }
}

function shapeNudge(shape: NodeShape | undefined, side: Side): number {
  if (!shape) {
    return 0
  }

  if (shape === 'cylinder') {
    return side === 'top' || side === 'bottom' ? 10 : 4
  }

  if (shape === 'diamond' || shape === 'hexagon') {
    return 6
  }

  if (
    shape === 'parallelogram' ||
    shape === 'parallelogramAlt' ||
    shape === 'trapezoid' ||
    shape === 'trapezoidAlt'
  ) {
    return 7
  }

  if (shape === 'subroutine') {
    return side === 'left' || side === 'right' ? 5 : 2
  }

  return 2
}

function shapeCurvature(shape: NodeShape | undefined): number {
  if (!shape) {
    return 18
  }

  if (shape === 'cylinder') {
    return 26
  }

  if (shape === 'diamond' || shape === 'hexagon') {
    return 24
  }

  if (
    shape === 'parallelogram' ||
    shape === 'parallelogramAlt' ||
    shape === 'trapezoid' ||
    shape === 'trapezoidAlt'
  ) {
    return 28
  }

  return 18
}

export function FlowchartShapeEdge(props: EdgeProps<EdgeData>) {
  const {
    id,
    sourceX,
    sourceY,
    targetX,
    targetY,
    sourcePosition,
    targetPosition,
    sourceHandleId,
    targetHandleId,
    style,
    markerEnd,
    label,
    labelStyle,
    data,
  } = props

  const sourceSide = data?.sourceSide || sideFromHandle(sourceHandleId, sourcePosition)
  const targetSide = data?.targetSide || sideFromHandle(targetHandleId, targetPosition)

  const sourcePoint = nudgePoint(
    { x: sourceX, y: sourceY },
    sourceSide,
    shapeNudge(data?.sourceShape, sourceSide),
  )
  const targetPoint = nudgePoint(
    { x: targetX, y: targetY },
    targetSide,
    shapeNudge(data?.targetShape, targetSide),
  )

  const borderRadius = Math.max(
    shapeCurvature(data?.sourceShape),
    shapeCurvature(data?.targetShape),
  )

  const [edgePath, labelX, labelY] = getSmoothStepPath({
    sourceX: sourcePoint.x,
    sourceY: sourcePoint.y,
    sourcePosition,
    targetX: targetPoint.x,
    targetY: targetPoint.y,
    targetPosition,
    borderRadius,
    offset: 16,
  })

  return (
    <BaseEdge
      id={id}
      path={edgePath}
      markerEnd={markerEnd}
      style={style}
      label={label}
      labelX={labelX}
      labelY={labelY}
      labelStyle={labelStyle}
    />
  )
}
