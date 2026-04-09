import { Handle, Position, type NodeProps } from 'reactflow'
import { getDiagramTheme } from './diagramTheme'

type SequenceNoteNodeData = {
  label: string
  diagramType: 'sequenceDiagram'
  placement: 'over' | 'left of' | 'right of'
  anchors: string[]
  anchorLabels: string[]
}

export function SequenceNoteNode({ data, id }: NodeProps<SequenceNoteNodeData>) {
  const theme = getDiagramTheme(data.diagramType, id)

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        position: 'relative',
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          position: 'absolute',
          inset: 0,
          borderRadius: 14,
          border: `2px dashed ${theme.border}`,
          background: `linear-gradient(180deg, ${theme.surface}, #ffffff)`,
          boxShadow: `0 10px 20px ${theme.shadow}`,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.5rem',
            padding: '0.5rem 0.65rem',
            background: theme.accentSoft,
            color: theme.border,
            fontSize: '0.68rem',
            fontWeight: 900,
            letterSpacing: '0.06em',
            textTransform: 'uppercase',
          }}
        >
          <span>Note</span>
          <span style={{ opacity: 0.78 }}>{data.placement}</span>
        </div>
        <div
          style={{
            padding: '0.8rem 0.85rem',
            color: '#0f172a',
            fontSize: '0.86rem',
            fontWeight: 700,
            lineHeight: 1.45,
            whiteSpace: 'pre-wrap',
            wordBreak: 'break-word',
            position: 'relative',
            zIndex: 1,
          }}
        >
          {data.label}
        </div>
        {data.anchorLabels.length > 0 ? (
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '0.3rem',
              padding: '0 0.85rem 0.8rem',
            }}
          >
            {data.anchorLabels.map((anchorLabel) => (
              <span
                key={anchorLabel}
                style={{
                  padding: '0.18rem 0.45rem',
                  borderRadius: 999,
                  background: theme.accentSoft,
                  color: theme.border,
                  fontSize: '0.62rem',
                  fontWeight: 800,
                  letterSpacing: '0.04em',
                  textTransform: 'uppercase',
                }}
              >
                {anchorLabel}
              </span>
            ))}
          </div>
        ) : null}
      </div>
      <Handle type="source" position={Position.Bottom} style={{ opacity: 0 }} />
      <Handle type="target" position={Position.Top} style={{ opacity: 0 }} />
    </div>
  )
}