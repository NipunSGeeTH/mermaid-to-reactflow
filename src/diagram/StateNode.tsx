import { Handle, Position, type NodeProps } from 'reactflow'
import { getDiagramTheme } from './diagramTheme'

type StateNodeData = {
  label: string
  diagramType: 'stateDiagram'
  role?: 'state'
}

export function StateNode({ data, id }: NodeProps<StateNodeData>) {
  const theme = getDiagramTheme(data.diagramType, id)
  const isStartEnd = data.label === '[*]'
  const startEndLabel = 'Start / End'

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: isStartEnd ? 999 : 20,
        border: isStartEnd ? `2px solid ${theme.border}` : `2px solid ${theme.border}`,
        background: isStartEnd ? `linear-gradient(180deg, ${theme.surface}, #ffffff)` : `linear-gradient(180deg, ${theme.surface}, #ffffff)`,
        boxShadow: isStartEnd ? `0 0 0 3px ${theme.accentSoft}, 0 12px 24px ${theme.shadow}` : `0 12px 24px ${theme.shadow}`,
        color: '#0f172a',
        fontWeight: 800,
        padding: isStartEnd ? '0.32rem 0.7rem' : '0.4rem 0.6rem',
        textAlign: 'center',
        position: 'relative',
        gap: isStartEnd ? '0.55rem' : 0,
      }}
    >
      <Handle type="target" position={Position.Top} style={{ background: theme.accent }} />
      {isStartEnd ? (
        <>
          <span
            aria-hidden="true"
            style={{
              width: 14,
              height: 14,
              borderRadius: 999,
              background: '#111827',
              boxShadow: `0 0 0 3px ${theme.accentSoft}`,
              display: 'block',
              flex: '0 0 auto',
            }}
          />
          <span style={{ whiteSpace: 'nowrap', fontSize: '0.85rem' }}>{startEndLabel}</span>
        </>
      ) : (
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '0.25rem',
          }}
        >
          <span
            style={{
              width: 12,
              height: 12,
              borderRadius: 999,
              background: theme.accent,
              boxShadow: `0 0 0 4px ${theme.accentSoft}`,
            }}
          />
          <span>{data.label}</span>
        </div>
      )}
      <Handle type="source" position={Position.Bottom} style={{ background: theme.accent }} />
    </div>
  )
}
