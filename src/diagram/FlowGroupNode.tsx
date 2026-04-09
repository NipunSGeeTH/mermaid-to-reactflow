import { type NodeProps } from 'reactflow'

type FlowGroupNodeData = {
  label: string
  diagramType: 'flowchart'
}

export function FlowGroupNode({ data }: NodeProps<FlowGroupNodeData>) {
  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        borderRadius: 18,
        border: '1px solid #47556966',
        background: 'linear-gradient(180deg, #dbeafe, rgba(255,255,255,0.9))',
        boxShadow: 'inset 0 1px 0 #ffffff, inset 0 0 0 1px #2563eb26, 0 10px 18px -16px #1e40af',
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
          border: '1px solid #1e40af',
          background: '#ffffff',
          color: '#1e3a8a',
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
