import { Handle, Position, type NodeProps } from 'reactflow'
import { getDiagramTheme } from './diagramTheme'

type StateNodeData = {
  label: string
  diagramType: 'stateDiagram'
  role?: 'state'
}

export function StateNode({ data }: NodeProps<StateNodeData>) {
  const theme = getDiagramTheme(data.diagramType)
  const isStartEnd = data.label === '[*]'

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: isStartEnd ? 999 : 20,
        border: `2px solid ${theme.border}`,
        background: `linear-gradient(180deg, ${theme.surface}, #ffffff)`,
        boxShadow: `0 12px 24px ${theme.shadow}`,
        color: '#0f172a',
        fontWeight: 800,
        padding: '0.4rem 0.6rem',
        textAlign: 'center',
      }}
    >
      <Handle type="target" position={Position.Top} style={{ background: theme.accent }} />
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
            width: isStartEnd ? 18 : 12,
            height: isStartEnd ? 18 : 12,
            borderRadius: 999,
            background: theme.accent,
            boxShadow: `0 0 0 4px ${theme.accentSoft}`,
          }}
        />
        <span>{isStartEnd ? 'Start / End' : data.label}</span>
      </div>
      <Handle type="source" position={Position.Bottom} style={{ background: theme.accent }} />
    </div>
  )
}
