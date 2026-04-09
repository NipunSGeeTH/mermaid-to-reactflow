import { Handle, Position, type NodeProps } from 'reactflow'
import { getDiagramTheme } from './diagramTheme'

type StateGroupNodeData = {
  label: string
  diagramType: 'stateDiagram'
  role?: 'stateGroup'
  childCount?: number
}

export function StateGroupNode({ data, id }: NodeProps<StateGroupNodeData>) {
  const theme = getDiagramTheme(data.diagramType, id)
  const laneCount = Math.max(data.childCount || 0, 2)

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
          padding: '0.9rem 1rem 1rem',
        }}
      >
        <div
          style={{
            position: 'absolute',
            inset: '0.75rem',
            border: `1px dashed ${theme.border}`,
            borderRadius: 14,
            opacity: 0.28,
            pointerEvents: 'none',
          }}
        />
        <div
          style={{
            position: 'absolute',
            inset: '0.75rem',
            borderRadius: 14,
            background: `linear-gradient(180deg, rgba(255,255,255,0.12), transparent)`,
            pointerEvents: 'none',
          }}
        />
        <div
          style={{
            position: 'absolute',
            inset: '3.2rem 1.1rem 1rem',
            display: 'grid',
            gridTemplateRows: `repeat(${laneCount}, minmax(0, 1fr))`,
            gap: '0.65rem',
            pointerEvents: 'none',
          }}
        >
          {Array.from({ length: laneCount }).map((_, index) => (
            <div
              key={index}
              style={{
                borderTop: index === 0 ? `1px solid ${theme.border}` : `1px dashed ${theme.border}`,
                opacity: 0.16,
              }}
            />
          ))}
        </div>
        <div
          style={{
            position: 'absolute',
            top: '1rem',
            right: '1rem',
            padding: '0.2rem 0.45rem',
            borderRadius: 999,
            background: theme.accentSoft,
            color: theme.border,
            fontSize: '0.68rem',
            fontWeight: 800,
            letterSpacing: '0.04em',
            textTransform: 'uppercase',
          }}
        >
          Nested lanes
        </div>
      </div>
      <Handle type="target" position={Position.Top} style={{ background: theme.accent }} />
      <Handle type="source" position={Position.Bottom} style={{ background: theme.accent }} />
    </div>
  )
}
