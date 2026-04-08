import { type NodeProps } from 'reactflow'
import { getDiagramTheme } from './diagramTheme'

type SequenceGroupNodeData = {
  label: string
  diagramType: 'sequenceDiagram'
  participantCount: number
}

export function SequenceGroupNode({ data }: NodeProps<SequenceGroupNodeData>) {
  const theme = getDiagramTheme(data.diagramType)

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        borderRadius: 18,
        border: `1px dashed ${theme.border}`,
        background: `linear-gradient(180deg, ${theme.accentSoft}, rgba(255, 255, 255, 0.58))`,
        boxShadow: `inset 0 0 0 1px ${theme.surface}`,
        pointerEvents: 'none',
        position: 'relative',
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
        }}
      >
        {data.label}
        <span style={{ opacity: 0.7 }}>{data.participantCount}</span>
      </div>
    </div>
  )
}
