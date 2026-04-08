import { type NodeProps } from 'reactflow'
import { getDiagramTheme } from './diagramTheme'

type SequenceMessageNodeData = {
  label: string
  diagramType: 'sequenceDiagram'
  kind?: 'message' | 'block' | 'branch'
  rowIndex: number
  sourceIndex: number
  targetIndex: number
  sourceCenter: number
  targetCenter: number
  participantCenters: number[]
  participantCount: number
  diagramWidth: number
}

export function SequenceMessageNode({ data }: NodeProps<SequenceMessageNodeData>) {
  const theme = getDiagramTheme(data.diagramType)
  const left = Math.min(data.sourceCenter, data.targetCenter)
  const right = Math.max(data.sourceCenter, data.targetCenter)
  const centerY = 31
  const arrowRight = data.targetCenter >= data.sourceCenter

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        position: 'relative',
        pointerEvents: 'none',
      }}
    >
      <svg
        viewBox={`0 0 ${Math.max(data.diagramWidth, right + 80)} 62`}
        preserveAspectRatio="none"
        style={{ width: '100%', height: '100%', overflow: 'visible' }}
      >
        <defs>
          <marker id={`seq-arrow-${data.rowIndex}`} markerWidth="8" markerHeight="8" refX="6.5" refY="3.5" orient="auto">
            <path d="M0,0 L7,3.5 L0,7 Z" fill={theme.edge} />
          </marker>
        </defs>
        <line x1={left} y1={centerY} x2={right} y2={centerY} stroke={theme.edge} strokeWidth="2.4" markerEnd={arrowRight ? `url(#seq-arrow-${data.rowIndex})` : undefined} />
        {data.kind === 'branch' ? (
          <line x1={left} y1={centerY - 10} x2={right} y2={centerY - 10} stroke={theme.edge} strokeDasharray="6 5" strokeWidth="1.2" opacity="0.55" />
        ) : null}
        {data.kind === 'block' ? (
          <line x1={left} y1={centerY + 11} x2={right} y2={centerY + 11} stroke={theme.edge} strokeDasharray="3 4" strokeWidth="1" opacity="0.55" />
        ) : null}
      </svg>
      <div
        style={{
          position: 'absolute',
          left: '50%',
          top: 2,
          transform: 'translateX(-50%)',
          maxWidth: 280,
          padding: '0.35rem 0.6rem',
          borderRadius: 999,
          background: data.kind === 'message' ? '#ffffff' : theme.accentSoft,
          border: `1px solid ${theme.border}`,
          color: theme.border,
          fontSize: '0.78rem',
          fontWeight: 800,
          textAlign: 'center',
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          boxShadow: `0 8px 18px ${theme.shadow}`,
        }}
      >
        {data.label}
      </div>
    </div>
  )
}
