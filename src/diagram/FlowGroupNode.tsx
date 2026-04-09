import { type NodeProps } from 'reactflow'
import { getDiagramTheme } from './diagramTheme'

type FlowGroupNodeData = {
  label: string
  diagramType: 'flowchart'
}

export function FlowGroupNode({ data, id }: NodeProps<FlowGroupNodeData>) {
  const theme = getDiagramTheme(data.diagramType, id)

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        borderRadius: 18,
        border: `1px solid ${theme.border}66`,
        background: `linear-gradient(180deg, ${theme.accentSoft}, rgba(255,255,255,0.9))`,
        boxShadow: `inset 0 1px 0 #ffffff, inset 0 0 0 1px ${theme.accent}26, 0 10px 18px -16px ${theme.border}`,
        pointerEvents: 'auto',
        cursor: 'grab',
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
          gap: '0.42rem',
          padding: '0.3rem 0.62rem',
          borderRadius: 999,
          border: `1px solid ${theme.border}`,
          background: '#ffffff',
          color: theme.border,
          fontSize: '0.68rem',
          fontWeight: 900,
          letterSpacing: '0.05em',
          textTransform: 'uppercase',
        }}
      >
        <span>{data.label}</span>
      </div>
    </div>
  )
}
