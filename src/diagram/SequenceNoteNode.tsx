import { type NodeProps } from 'reactflow'
import { getDiagramTheme } from './diagramTheme'

type SequenceNoteNodeData = {
  label: string
  diagramType: 'sequenceDiagram'
  placement: 'over' | 'left of' | 'right of'
  anchors: string[]
  anchorCenters: number[]
  diagramWidth: number
}

export function SequenceNoteNode({ data }: NodeProps<SequenceNoteNodeData>) {
  const theme = getDiagramTheme(data.diagramType)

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
          }}
        >
          {data.label}
        </div>
      </div>
    </div>
  )
}