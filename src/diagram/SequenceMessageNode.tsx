import { type NodeProps } from 'reactflow'
import { getDiagramTheme } from './diagramTheme'

type SequenceMessageNodeData = {
  label: string
  diagramType: 'sequenceDiagram'
  kind?: 'message' | 'block' | 'branch'
  blockType?: 'alt' | 'opt' | 'loop' | 'par' | 'rect'
  branchType?: 'else' | 'and' | ''
  rowIndex: number
  sourceIndex: number
  targetIndex: number
  sourceCenter: number
  targetCenter: number
  participantCenters: number[]
  participantCount: number
  diagramWidth: number
  blockPalette?: {
    accent: string
    accentSoft: string
    border: string
    surface: string
    edge: string
  }
  blockTitle?: string
}

export function SequenceMessageNode({ data }: NodeProps<SequenceMessageNodeData>) {
  const theme = getDiagramTheme(data.diagramType)
  const left = Math.min(data.sourceCenter, data.targetCenter)
  const right = Math.max(data.sourceCenter, data.targetCenter)
  const centerY = 31
  const arrowRight = data.targetCenter >= data.sourceCenter
  const palette = data.blockPalette || {
    accent: theme.accent,
    accentSoft: theme.accentSoft,
    border: theme.border,
    surface: theme.surface,
    edge: theme.edge,
  }
  const isBlock = data.kind === 'block' || data.kind === 'branch'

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
            <path d="M0,0 L7,3.5 L0,7 Z" fill={isBlock ? palette.edge : theme.edge} />
          </marker>
        </defs>
        <line x1={left} y1={centerY} x2={right} y2={centerY} stroke={isBlock ? palette.edge : theme.edge} strokeWidth={isBlock ? '3' : '2.4'} markerEnd={arrowRight ? `url(#seq-arrow-${data.rowIndex})` : undefined} />
        {data.kind === 'branch' ? (
          <line x1={left} y1={centerY - 10} x2={right} y2={centerY - 10} stroke={palette.border} strokeDasharray="6 5" strokeWidth="1.2" opacity="0.65" />
        ) : null}
        {data.kind === 'block' ? (
          <line x1={left} y1={centerY + 11} x2={right} y2={centerY + 11} stroke={palette.border} strokeDasharray={data.blockType === 'loop' ? '2 3' : '3 4'} strokeWidth="1.1" opacity="0.65" />
        ) : null}
      </svg>
      <div
        style={{
          position: 'absolute',
          left: '50%',
          top: 2,
          transform: 'translateX(-50%)',
          maxWidth: 280,
          padding: data.kind === 'message' ? '0.35rem 0.6rem' : '0.45rem 0.7rem',
          borderRadius: data.kind === 'message' ? 999 : 16,
          background: data.kind === 'message' ? '#ffffff' : palette.accentSoft,
          border: `1px solid ${data.kind === 'message' ? theme.border : palette.border}`,
          color: data.kind === 'message' ? theme.border : palette.border,
          fontSize: data.kind === 'message' ? '0.78rem' : '0.74rem',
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
      {isBlock ? (
        <div
          style={{
            position: 'absolute',
            left: '50%',
            bottom: 4,
            transform: 'translateX(-50%)',
            padding: '0.2rem 0.55rem',
            borderRadius: 999,
            background: palette.surface,
            border: `1px solid ${palette.border}`,
            color: palette.border,
            fontSize: '0.66rem',
            fontWeight: 900,
            letterSpacing: '0.04em',
            textTransform: 'uppercase',
            whiteSpace: 'nowrap',
          }}
        >
          {data.kind === 'branch' ? data.branchType || 'branch' : data.blockType}
        </div>
      ) : null}
      {data.kind === 'branch' ? (
        <div
          style={{
            position: 'absolute',
            left: '50%',
            bottom: 4,
            transform: 'translateX(-50%)',
            padding: '0.2rem 0.55rem',
            borderRadius: 999,
            background: palette.surface,
            border: `1px solid ${palette.border}`,
            color: palette.border,
            fontSize: '0.66rem',
            fontWeight: 900,
            letterSpacing: '0.04em',
            textTransform: 'uppercase',
            whiteSpace: 'nowrap',
          }}
        >
          {data.branchType === 'else' ? 'else branch' : 'and branch'}
        </div>
      ) : null}
    </div>
  )
}
