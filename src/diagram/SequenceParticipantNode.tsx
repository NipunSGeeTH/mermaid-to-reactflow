import { Handle, Position, type NodeProps } from 'reactflow'
import { getDiagramTheme } from './diagramTheme'

type SequenceParticipantNodeData = {
  label: string
  diagramType: 'sequenceDiagram'
  participantIndex: number
  participantCount: number
  centerX: number
  diagramHeight: number
}

export function SequenceParticipantNode({ data }: NodeProps<SequenceParticipantNodeData>) {
  const theme = getDiagramTheme(data.diagramType)

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        position: 'relative',
        background: 'transparent',
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          position: 'absolute',
          left: '50%',
          top: 0,
          transform: 'translateX(-50%)',
          width: 180,
          borderRadius: 18,
          border: `2px solid ${theme.border}`,
          background: `linear-gradient(180deg, ${theme.surface}, #ffffff)`,
          boxShadow: `0 12px 24px ${theme.shadow}`,
          overflow: 'hidden',
          pointerEvents: 'auto',
        }}
      >
        <div
          style={{
            padding: '0.7rem 0.85rem',
            background: theme.accentSoft,
            color: theme.border,
            fontSize: '0.75rem',
            fontWeight: 800,
            letterSpacing: '0.05em',
            textTransform: 'uppercase',
            textAlign: 'center',
          }}
        >
          Participant {data.participantIndex + 1}
        </div>
        <div
          style={{
            padding: '0.85rem 0.9rem',
            color: '#0f172a',
            fontWeight: 800,
            textAlign: 'center',
          }}
        >
          {data.label}
        </div>
      </div>
      <div
        style={{
          position: 'absolute',
          left: '50%',
          top: 84,
          bottom: 0,
          width: 0,
          borderLeft: `2px dashed ${theme.edge}`,
          transform: 'translateX(-1px)',
          opacity: 0.72,
        }}
      />
      <Handle type="target" position={Position.Top} style={{ opacity: 0 }} />
      <Handle type="source" position={Position.Bottom} style={{ opacity: 0 }} />
    </div>
  )
}
