import { type NodeProps } from 'reactflow'

type FlowGroupNodeData = {
  label: string
  diagramType: 'flowchart'
  childCount?: number
  subgraphDirection?: string
  collapsed?: boolean
  onToggle?: () => void
}

export function FlowGroupNode({ data }: NodeProps<FlowGroupNodeData>) {
  const collapsed = Boolean(data.collapsed)
  const childCount = Number(data.childCount || 0)
  const direction = String(data.subgraphDirection || 'TB')

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        borderRadius: 18,
        border: '1px solid #47556966',
        background: collapsed
          ? 'linear-gradient(180deg, #e2e8f0, rgba(255,255,255,0.7))'
          : 'linear-gradient(180deg, #dbeafe, rgba(255,255,255,0.9))',
        boxShadow: collapsed
          ? 'inset 0 1px 0 #ffffff, inset 0 0 0 1px #64748b26'
          : 'inset 0 1px 0 #ffffff, inset 0 0 0 1px #2563eb26, 0 10px 18px -16px #1e40af',
        pointerEvents: 'auto',
        position: 'relative',
        opacity: collapsed ? 0.82 : 1,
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
        <span style={{ opacity: 0.8 }}>{direction}</span>
        <span style={{ opacity: 0.7 }}>{childCount}</span>
      </div>

      <button
        type="button"
        onClick={() => data.onToggle?.()}
        style={{
          position: 'absolute',
          top: 8,
          right: 10,
          borderRadius: 999,
          border: '1px solid #1e40af',
          background: '#ffffff',
          color: '#1e3a8a',
          fontSize: '0.68rem',
          fontWeight: 800,
          letterSpacing: '0.02em',
          padding: '0.28rem 0.56rem',
          cursor: 'pointer',
        }}
      >
        {collapsed ? 'Expand group' : 'Collapse group'}
      </button>
    </div>
  )
}
