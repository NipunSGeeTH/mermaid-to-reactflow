import { Handle, Position, type NodeProps } from 'reactflow'
import { useState } from 'react'
import { getDiagramTheme } from './diagramTheme'

type GanttNodeData = {
  label: string
  diagramType: 'gantt'
  taskId?: string
  critical?: boolean
  active?: boolean
  done?: boolean
  milestone?: boolean
  duration?: number
  durationUnit?: string
  startDate?: string
}

export function GanttNode({ data, id }: NodeProps<GanttNodeData>) {
  const [isHovered, setIsHovered] = useState(false)
  const theme = getDiagramTheme(data.diagramType, id)
  const isCritical = data.critical || false
  const isActive = data.active || false
  const isDone = data.done || false
  const isMilestone = data.milestone || false

  // Parse label to extract task name and date
  const [taskName, ...dateParts] = data.label.split('\n')
  const dateInfo = dateParts.join('\n')

  const bgColor = isDone ? '#86efac' : isActive ? '#fbbf24' : isCritical ? '#ef4444' : theme.surface
  const borderColor = isActive ? '#d97706' : isCritical ? '#dc2626' : theme.border
  const hoverBgColor = isDone ? '#bbf7d0' : isActive ? '#fcd34d' : isCritical ? '#f87171' : theme.accentSoft

  return (
    <div
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: isMilestone ? 999 : 8,
        border: `2px solid ${borderColor}`,
        background: `linear-gradient(180deg, ${isHovered ? hoverBgColor : bgColor}, #ffffff)`,
        boxShadow: isHovered
          ? `0 0 0 3px ${bgColor}40, 0 12px 24px ${theme.shadow}`
          : `0 12px 24px ${theme.shadow}`,
        color: '#0f172a',
        padding: '0.5rem 0.8rem',
        textAlign: 'center',
        cursor: 'pointer',
        transition: 'all 0.2s ease-in-out',
        transform: isHovered ? 'translateY(-2px)' : 'translateY(0)',
      }}
    >
      <Handle type="target" position={Position.Top} style={{ background: borderColor }} />

      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '0.25rem',
          width: '100%',
        }}
      >
        <span
          style={{
            fontWeight: 700,
            fontSize: '0.9rem',
            wordBreak: 'break-word',
          }}
        >
          {taskName}
        </span>

        {dateInfo && (
          <span
            style={{
              fontSize: '0.75rem',
              color: '#64748b',
              fontFamily: 'monospace',
              wordBreak: 'break-word',
            }}
          >
            {dateInfo}
          </span>
        )}

        {isCritical && (
          <span
            style={{
              fontSize: '0.65rem',
              color: '#dc2626',
              fontWeight: 600,
              textTransform: 'uppercase',
            }}
          >
            Critical
          </span>
        )}

        {isActive && (
          <span
            style={{
              fontSize: '0.65rem',
              color: '#d97706',
              fontWeight: 600,
              textTransform: 'uppercase',
            }}
          >
            Active
          </span>
        )}

        {isDone && (
          <span
            style={{
              fontSize: '0.65rem',
              color: '#166534',
              fontWeight: 700,
              textTransform: 'uppercase',
            }}
          >
            Done
          </span>
        )}

        {isMilestone && (
          <span
            style={{
              fontSize: '0.65rem',
              color: '#7c3aed',
              fontWeight: 700,
              textTransform: 'uppercase',
            }}
          >
            Milestone
          </span>
        )}
      </div>

      <Handle type="source" position={Position.Bottom} style={{ background: borderColor }} />
    </div>
  )
}
