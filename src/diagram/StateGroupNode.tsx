import { Handle, Position, type NodeProps } from 'reactflow'
import { getDiagramTheme } from './diagramTheme'

type StateGroupNodeData = {
  label: string
  diagramType: 'stateDiagram'
  role?: 'stateGroup'
}

export function StateGroupNode({ data }: NodeProps<StateGroupNodeData>) {
  const theme = getDiagramTheme(data.diagramType)

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        borderRadius: 18,
        border: `2px solid ${theme.border}`,
        background: `linear-gradient(180deg, rgba(255,255,255,0.92), ${theme.surface})`,
        boxShadow: `0 14px 28px ${theme.shadow}`,
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.5rem',
          padding: '0.72rem 0.85rem',
          background: theme.accentSoft,
          color: theme.border,
          fontSize: '0.76rem',
          fontWeight: 800,
          letterSpacing: '0.05em',
          textTransform: 'uppercase',
          borderBottom: `1px solid ${theme.border}`,
        }}
      >
        <span>State Group</span>
        <span style={{ opacity: 0.75 }}>{data.label}</span>
      </div>
      <div
        style={{
          position: 'relative',
          minHeight: 'calc(100% - 44px)',
          padding: '0.9rem',
        }}
      >
        <div
          style={{
            position: 'absolute',
            inset: '0.75rem',
            border: `1px dashed ${theme.border}`,
            borderRadius: 14,
            opacity: 0.35,
            pointerEvents: 'none',
          }}
        />
      </div>
      <Handle type="target" position={Position.Top} style={{ background: theme.accent }} />
      <Handle type="source" position={Position.Bottom} style={{ background: theme.accent }} />
    </div>
  )
}
