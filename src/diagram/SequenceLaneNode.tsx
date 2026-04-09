import { Handle, Position, type NodeProps } from 'reactflow'
import { getDiagramTheme } from './diagramTheme'

type SequenceNodeData = {
  label: string
  diagramType: 'sequenceDiagram'
  role?: 'participant' | 'event'
}

export function SequenceLaneNode({ data, id }: NodeProps<SequenceNodeData>) {
  const theme = getDiagramTheme(data.diagramType, id)
  const isEvent = data.role === 'event'

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        position: 'relative',
        borderRadius: isEvent ? 20 : 18,
        border: `2px solid ${theme.border}`,
        background: isEvent ? '#ffffff' : `linear-gradient(180deg, ${theme.surface}, #ffffff)`,
        boxShadow: `0 12px 24px ${theme.shadow}`,
        overflow: 'hidden',
      }}
    >
      <Handle type="target" position={Position.Top} style={{ background: theme.accent }} />
      <div
        style={{
          padding: '0.65rem 0.75rem',
          background: theme.accentSoft,
          color: theme.border,
          fontSize: '0.74rem',
          fontWeight: 800,
          letterSpacing: '0.05em',
          textTransform: 'uppercase',
        }}
      >
        {isEvent ? 'Message' : 'Participant'}
      </div>
      <div
        style={{
          padding: '0.7rem 0.85rem',
          fontSize: isEvent ? '0.88rem' : '0.96rem',
          fontWeight: isEvent ? 700 : 800,
          color: '#0f172a',
          lineHeight: 1.35,
          minHeight: isEvent ? 40 : 52,
        }}
      >
        {data.label}
      </div>
      {!isEvent ? (
        <div
          style={{
            position: 'absolute',
            insetInline: '50%',
            top: 62,
            bottom: 10,
            width: 0,
            borderLeft: `2px dashed ${theme.edge}`,
            transform: 'translateX(-1px)',
            opacity: 0.7,
          }}
        />
      ) : null}
      <Handle type="source" position={Position.Bottom} style={{ background: theme.accent }} />
    </div>
  )
}
