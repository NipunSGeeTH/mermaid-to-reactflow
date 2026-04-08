import { Handle, Position, type NodeProps } from 'reactflow'
import { getDiagramTheme } from './diagramTheme'

type SequenceParticipantNodeData = {
  label: string
  diagramType: 'sequenceDiagram'
  participantIndex: number
  participantCount: number
  centerX: number
  diagramHeight: number
  activations: Array<{
    top: number
    height: number
    depth: number
    openLabel: string
    closeLabel?: string
  }>
}

function hexToRgb(hex: string) {
  const normalized = hex.replace('#', '')
  const value = normalized.length === 3 ? normalized.split('').map((part) => part + part).join('') : normalized
  const numeric = Number.parseInt(value, 16)

  return {
    r: (numeric >> 16) & 255,
    g: (numeric >> 8) & 255,
    b: numeric & 255,
  }
}

function rgbToHex(red: number, green: number, blue: number) {
  return `#${[red, green, blue]
    .map((channel) => Math.max(0, Math.min(255, Math.round(channel))).toString(16).padStart(2, '0'))
    .join('')}`
}

function mixHexColors(base: string, target: string, amount: number) {
  const left = hexToRgb(base)
  const right = hexToRgb(target)

  return rgbToHex(
    left.r + (right.r - left.r) * amount,
    left.g + (right.g - left.g) * amount,
    left.b + (right.b - left.b) * amount,
  )
}

export function SequenceParticipantNode({ data }: NodeProps<SequenceParticipantNodeData>) {
  const theme = getDiagramTheme(data.diagramType)

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        position: 'relative',
        background: 'transparent',
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          position: 'absolute',
          left: '50%',
          top: 0,
          transform: 'translateX(-50%)',
          width: 180,
          borderRadius: 18,
          border: `2px solid ${theme.border}`,
          background: `linear-gradient(180deg, ${theme.surface}, #ffffff)`,
          boxShadow: `0 12px 24px ${theme.shadow}`,
          overflow: 'hidden',
          pointerEvents: 'auto',
        }}
      >
        <div
          style={{
            padding: '0.7rem 0.85rem',
            background: theme.accentSoft,
            color: theme.border,
            fontSize: '0.75rem',
            fontWeight: 800,
            letterSpacing: '0.05em',
            textTransform: 'uppercase',
            textAlign: 'center',
          }}
        >
          Participant {data.participantIndex + 1}
        </div>
        <div
          style={{
            padding: '0.85rem 0.9rem',
            color: '#0f172a',
            fontWeight: 800,
            textAlign: 'center',
          }}
        >
          {data.label}
        </div>
      </div>
      {data.activations.map((activation, index) => (
        <div
          key={`${index}-${activation.top}-${activation.height}`}
          style={{
            position: 'absolute',
            left: `calc(50% + ${activation.depth * 12 - 10}px)`,
            top: activation.top,
            width: 20,
            height: activation.height,
            borderRadius: 999,
            background: `linear-gradient(180deg, ${mixHexColors(theme.accentSoft, theme.accent, Math.min(0.2 + activation.depth * 0.12, 0.76))}, ${mixHexColors(theme.surface, theme.border, Math.min(0.22 + activation.depth * 0.08, 0.64))})`,
            border: `1px solid ${mixHexColors(theme.border, theme.accent, Math.min(0.18 + activation.depth * 0.1, 0.72))}`,
            boxShadow: `0 8px 16px ${theme.shadow}`,
            opacity: 0.92,
            transform: 'translateX(-50%)',
            overflow: 'hidden',
          }}
        >
          {activation.height >= 44 ? (
            <>
              <div
                style={{
                  position: 'absolute',
                  top: 4,
                  left: 2,
                  right: 2,
                  padding: '0.15rem 0.24rem',
                  borderRadius: 999,
                  background: 'rgba(255, 255, 255, 0.8)',
                  color: theme.border,
                  fontSize: '0.58rem',
                  fontWeight: 900,
                  textAlign: 'center',
                  letterSpacing: '0.03em',
                  textTransform: 'uppercase',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {activation.openLabel}
              </div>
              <div
                style={{
                  position: 'absolute',
                  left: 2,
                  right: 2,
                  bottom: 4,
                  padding: '0.15rem 0.24rem',
                  borderRadius: 999,
                  background: 'rgba(255, 255, 255, 0.68)',
                  color: theme.border,
                  fontSize: '0.58rem',
                  fontWeight: 800,
                  textAlign: 'center',
                  letterSpacing: '0.02em',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {activation.closeLabel || 'return'}
              </div>
            </>
          ) : (
            <div
              style={{
                position: 'absolute',
                inset: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '0.15rem',
                color: '#ffffff',
                fontSize: '0.56rem',
                fontWeight: 900,
                textAlign: 'center',
                textShadow: '0 1px 2px rgba(0, 0, 0, 0.28)',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {activation.openLabel}
              {activation.closeLabel ? ` · ${activation.closeLabel}` : ''}
            </div>
          )}
        </div>
      ))}
      <div
        style={{
          position: 'absolute',
          left: '50%',
          top: 84,
          bottom: 0,
          width: 0,
          borderLeft: `2px dashed ${theme.edge}`,
          transform: 'translateX(-1px)',
          opacity: 0.68,
        }}
      />
      <Handle type="target" position={Position.Top} style={{ opacity: 0 }} />
      <Handle type="source" position={Position.Bottom} style={{ opacity: 0 }} />
    </div>
  )
}
