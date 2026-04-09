import { Handle, Position, type NodeProps } from 'reactflow'
import { getDiagramTheme } from './diagramTheme'

type EntityNodeData = {
  label: string
  diagramType: 'erDiagram'
  sections?: Array<{ title: string; items: string[] }>
}

export function EntityNode({ data, id }: NodeProps<EntityNodeData>) {
  const theme = getDiagramTheme(data.diagramType, id)
  const fields = data.sections?.find((section) => section.title === 'Fields')?.items || []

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
        Entity
      </div>
      <div
        style={{
          padding: '0.82rem 0.9rem',
          fontWeight: 800,
          borderBottom: `1px solid ${theme.border}`,
        }}
      >
        {data.label}
      </div>
      <div>
        <div style={{ padding: '0.55rem 0.9rem', fontSize: '0.72rem', fontWeight: 800, color: theme.border }}>
          Fields
        </div>
        {fields.length > 0 ? (
          fields.map((field) => (
            <div key={field} style={{ padding: '0.45rem 0.9rem', fontFamily: 'IBM Plex Mono, monospace', fontSize: '0.8rem' }}>
              {field}
            </div>
          ))
        ) : (
          <div style={{ padding: '0.45rem 0.9rem', fontSize: '0.82rem', color: '#64748b' }}>No fields defined</div>
        )}
      </div>
      <Handle type="source" position={Position.Bottom} style={{ background: theme.accent }} />
    </div>
  )
}
