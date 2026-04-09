import { Handle, Position, type NodeProps } from 'reactflow'
import { getDiagramTheme } from './diagramTheme'

type ClassNodeData = {
  label: string
  diagramType: 'classDiagram'
  sections?: Array<{ title: string; items: string[] }>
}

export function ClassNode({ data, id }: NodeProps<ClassNodeData>) {
  const theme = getDiagramTheme(data.diagramType, id)
  const attributes = data.sections?.find((section) => section.title === 'Attributes')?.items || []
  const methods = data.sections?.find((section) => section.title === 'Methods')?.items || []

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        borderRadius: 14,
        border: `2px solid ${theme.border}`,
        background: `linear-gradient(180deg, ${theme.surface}, #ffffff)`,
        boxShadow: `0 12px 24px ${theme.shadow}`, 
        overflow: 'hidden',
        color: '#0f172a',
      }}
    >
      <Handle type="target" position={Position.Top} style={{ background: theme.accent }} />
      <div
        style={{
          padding: '0.75rem 0.85rem',
          background: theme.accentSoft,
          color: theme.border,
          fontSize: '0.78rem',
          fontWeight: 800,
          letterSpacing: '0.05em',
          textTransform: 'uppercase',
          borderBottom: `1px solid ${theme.border}`,
        }}
      >
        Class
      </div>
      <div
        style={{
          padding: '0.8rem 0.9rem',
          fontWeight: 800,
          borderBottom: `1px solid ${theme.border}`,
        }}
      >
        {data.label}
      </div>
      <div style={{ borderBottom: `1px solid ${theme.border}` }}>
        <div style={{ padding: '0.55rem 0.9rem', fontSize: '0.72rem', fontWeight: 800, color: theme.border }}>
          Attributes
        </div>
        {attributes.length > 0 ? (
          attributes.map((attribute) => (
            <div key={attribute} style={{ padding: '0.45rem 0.9rem', fontFamily: 'IBM Plex Mono, monospace', fontSize: '0.8rem' }}>
              {attribute}
            </div>
          ))
        ) : (
          <div style={{ padding: '0.45rem 0.9rem', fontSize: '0.82rem', color: '#64748b' }}>No attributes</div>
        )}
      </div>
      <div>
        <div style={{ padding: '0.55rem 0.9rem', fontSize: '0.72rem', fontWeight: 800, color: theme.border }}>
          Methods
        </div>
        {methods.length > 0 ? (
          methods.map((method) => (
            <div key={method} style={{ padding: '0.45rem 0.9rem', fontFamily: 'IBM Plex Mono, monospace', fontSize: '0.8rem' }}>
              {method}
            </div>
          ))
        ) : (
          <div style={{ padding: '0.45rem 0.9rem', fontSize: '0.82rem', color: '#64748b' }}>No methods</div>
        )}
      </div>
      <Handle type="source" position={Position.Bottom} style={{ background: theme.accent }} />
    </div>
  )
}
