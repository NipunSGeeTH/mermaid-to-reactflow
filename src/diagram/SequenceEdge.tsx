import { BaseEdge, EdgeLabelRenderer, type EdgeProps } from 'reactflow'

type SequenceEdgeData = {
  rowY?: number
  sequenceKind?: 'message' | 'branch' | 'timeline' | 'note'
}

export function SequenceEdge(props: EdgeProps<SequenceEdgeData>) {
  const {
    id,
    sourceX,
    targetX,
    sourceY,
    targetY,
    markerStart,
    markerEnd,
    label,
    labelStyle,
    style,
    data,
  } = props

  const rowY = typeof data?.rowY === 'number' ? data.rowY : undefined
  const isSelfLoop = Math.abs(sourceX - targetX) < 1

  if (typeof rowY === 'number') {
    const edgePath = isSelfLoop
      ? `M ${sourceX} ${rowY} C ${sourceX + 44} ${rowY}, ${sourceX + 44} ${rowY + 34}, ${sourceX} ${rowY + 34}`
      : `M ${sourceX} ${rowY} L ${targetX} ${rowY}`
    const labelX = isSelfLoop ? sourceX + 30 : (sourceX + targetX) / 2
    const labelY = isSelfLoop ? rowY + 18 : rowY - 10

    return (
      <>
        <BaseEdge id={id} path={edgePath} markerStart={markerStart} markerEnd={markerEnd} style={style} />
        {label ? (
          <EdgeLabelRenderer>
            <div
              style={{
                position: 'absolute',
                transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
                pointerEvents: 'none',
                ...labelStyle,
              }}
            >
              {label}
            </div>
          </EdgeLabelRenderer>
        ) : null}
      </>
    )
  }

  const edgePath = `M ${sourceX} ${sourceY} L ${targetX} ${targetY}`
  const labelX = (sourceX + targetX) / 2
  const labelY = (sourceY + targetY) / 2 - 10

  return (
    <>
      <BaseEdge id={id} path={edgePath} markerStart={markerStart} markerEnd={markerEnd} style={style} />
      {label ? (
        <EdgeLabelRenderer>
          <div
            style={{
              position: 'absolute',
              transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
              pointerEvents: 'none',
              ...labelStyle,
            }}
          >
            {label}
          </div>
        </EdgeLabelRenderer>
      ) : null}
    </>
  )
}