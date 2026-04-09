import { type NodeProps } from 'reactflow'
import { getDiagramTheme } from './diagramTheme'

type SequenceGroupNodeData = {
  label: string
  diagramType: 'sequenceDiagram'
  participantCount: number
}

export function SequenceGroupNode({ data, id }: NodeProps<SequenceGroupNodeData>) {
  const theme = getDiagramTheme(data.diagramType, id)

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        borderRadius: 18,
        border: `1px solid ${theme.border}66`,
        background: `linear-gradient(180deg, ${theme.accentSoft}, rgba(255, 255, 255, 0.68))`,
        boxShadow: `inset 0 1px 0 ${theme.surface}, inset 0 0 0 1px ${theme.border}26, 0 10px 18px -16px ${theme.border}`,
        pointerEvents: 'none',
        position: 'relative',
        opacity: 1,
      }}
    >
      <div
        style={{
          position: 'absolute',
          top: 8,
          left: 10,
          display: 'inline-flex',
          alignItems: 'center',
          gap: '0.4rem',
          padding: '0.28rem 0.58rem',
          borderRadius: 999,
          border: `1px solid ${theme.border}`,
          background: '#ffffff',
          color: theme.border,
          fontSize: '0.7rem',
          fontWeight: 900,
          letterSpacing: '0.05em',
          textTransform: 'uppercase',
          boxShadow: '0 2px 8px rgba(15, 23, 42, 0.08)',
        }}
      >
        {data.label}
        <span style={{ opacity: 0.7 }}>{data.participantCount}</span>
      </div>
    </div>
  )
}
