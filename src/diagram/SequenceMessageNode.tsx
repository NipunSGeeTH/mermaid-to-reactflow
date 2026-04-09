import { type NodeProps } from 'reactflow'
import { getDiagramTheme } from './diagramTheme'

type SequenceMessageNodeData = {
  label: string
  diagramType: 'sequenceDiagram'
  kind?: 'message' | 'block' | 'branch' | 'activationControl' | 'participantLifecycle'
  direction?: string
  autoIndex?: number
  blockType?: 'alt' | 'opt' | 'loop' | 'par' | 'rect' | 'break' | 'critical'
  branchType?: 'else' | 'and' | 'option' | ''
  rowIndex: number
  sourceIndex: number
  targetIndex: number
  sourceCenter: number
  targetCenter: number
  participantCenters: number[]
  participantCount: number
  diagramWidth: number
  blockPalette?: {
    accent: string
    accentSoft: string
    border: string
    surface: string
    edge: string
  }
  blockTitle?: string
}

export function SequenceMessageNode({ data, id }: NodeProps<SequenceMessageNodeData>) {
  const theme = getDiagramTheme(data.diagramType, id)
  const direction = String(data.direction || '')
  const messageLabel = data.kind === 'message' ? data.label.trim() : data.label
  const left = Math.min(data.sourceCenter, data.targetCenter)
  const right = Math.max(data.sourceCenter, data.targetCenter)
  const centerY = 31
  const arrowRight = data.targetCenter >= data.sourceCenter
  const palette = data.blockPalette || {
    accent: theme.accent,
    accentSoft: theme.accentSoft,
    border: theme.border,
    surface: theme.surface,
    edge: theme.edge,
  }
  const isBlock = data.kind === 'block' || data.kind === 'branch'
  const isActivationControl = data.kind === 'activationControl'
  const isParticipantLifecycle = data.kind === 'participantLifecycle'
  const renderInternalConnector = data.kind !== 'message'
  const isSelfMessage = data.kind === 'message' && Math.abs(data.sourceCenter - data.targetCenter) < 1
  const isReturn = direction.includes('--')
  const isTerminatingMessage = data.kind === 'message' && direction.includes('x')

  const terminateMark = (x: number, y: number) => (
    <g>
      <line x1={x - 4} y1={y - 4} x2={x + 4} y2={y + 4} stroke={theme.edge} strokeWidth="2" />
      <line x1={x - 4} y1={y + 4} x2={x + 4} y2={y - 4} stroke={theme.edge} strokeWidth="2" />
    </g>
  )

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        position: 'relative',
        pointerEvents: 'none',
      }}
    >
      {isBlock ? (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: data.kind === 'branch' ? 14 : 18,
            background:
                  data.blockType === 'rect'
                ? `linear-gradient(180deg, ${palette.surface}, #ffffff)`
                    : data.blockType === 'par'
                  ? `linear-gradient(90deg, ${palette.surface} 0%, #ffffff 50%, ${palette.surface} 100%)`
                  : data.blockType === 'break'
                    ? `linear-gradient(180deg, ${palette.surface}, #fff7f7)`
                    : data.blockType === 'critical'
                      ? `linear-gradient(180deg, ${palette.surface}, #ffffff)`
                  : `linear-gradient(180deg, ${palette.surface}, #ffffff)`,
            border: `1.5px solid ${palette.border}`,
            boxShadow: `0 10px 22px ${theme.shadow}`,
            opacity: data.blockType === 'critical' ? 0.9 : 0.78,
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              bottom: 0,
              width: data.blockType === 'rect' ? 8 : 12,
              background:
                data.blockType === 'loop'
                  ? `repeating-linear-gradient(180deg, ${palette.border}, ${palette.border} 6px, ${palette.accentSoft} 6px, ${palette.accentSoft} 12px)`
                  : data.blockType === 'par'
                    ? `linear-gradient(180deg, ${palette.border}, ${palette.accent})`
                    : data.blockType === 'break'
                      ? `repeating-linear-gradient(180deg, ${palette.border}, ${palette.border} 8px, ${palette.accentSoft} 8px, ${palette.accentSoft} 16px)`
                      : data.blockType === 'critical'
                        ? `linear-gradient(180deg, ${palette.border}, #111827)`
                    : `linear-gradient(180deg, ${palette.border}, ${palette.accentSoft})`,
            }}
          />
          {data.kind === 'branch' && data.branchType === 'option' ? (
            <div
              style={{
                position: 'absolute',
                left: 14,
                right: 8,
                top: 10,
                bottom: 10,
                borderRadius: 10,
                border: `1px dashed ${palette.border}`,
                background: `linear-gradient(180deg, ${palette.accentSoft}, rgba(255, 255, 255, 0.85))`,
                boxShadow: `inset 0 0 0 1px ${palette.surface}`,
              }}
            />
          ) : null}
        </div>
      ) : null}
      {renderInternalConnector ? (
        <svg
          viewBox={`0 0 ${Math.max(data.diagramWidth, right + 80)} 62`}
          preserveAspectRatio="none"
          style={{ width: '100%', height: '100%', overflow: 'visible', position: 'relative', zIndex: 1 }}
        >
        <defs>
          <marker id={`seq-arrow-end-${data.rowIndex}`} markerWidth="8" markerHeight="8" refX="6.5" refY="3.5" orient="auto">
            <path d="M0,0 L7,3.5 L0,7 Z" fill={isBlock ? palette.edge : theme.edge} />
          </marker>
          <marker id={`seq-arrow-start-${data.rowIndex}`} markerWidth="8" markerHeight="8" refX="0.5" refY="3.5" orient="auto-start-reverse">
            <path d="M0,0 L7,3.5 L0,7 Z" fill={isBlock ? palette.edge : theme.edge} />
          </marker>
        </defs>
        {isActivationControl || isParticipantLifecycle ? (
          <line x1={data.sourceCenter} y1={16} x2={data.sourceCenter} y2={46} stroke={theme.edge} strokeDasharray={String(data.direction || '') === 'deactivate' ? '4 4' : undefined} strokeWidth="2.2" />
        ) : isSelfMessage ? (
          <path
            d={`M ${data.sourceCenter} ${centerY} C ${data.sourceCenter + 52} ${centerY}, ${data.sourceCenter + 52} ${centerY + 24}, ${data.sourceCenter} ${centerY + 24}`}
            fill="none"
            stroke={theme.edge}
            strokeWidth="2.4"
            strokeDasharray={isReturn ? '6 4' : undefined}
            markerEnd={!isTerminatingMessage ? `url(#seq-arrow-end-${data.rowIndex})` : undefined}
          />
        ) : (
          <line
            x1={left}
            y1={centerY}
            x2={right}
            y2={centerY}
            stroke={isBlock ? palette.edge : theme.edge}
            strokeWidth={isBlock ? '3' : '2.4'}
            strokeDasharray={isReturn ? '6 4' : undefined}
            markerStart={!arrowRight && !isTerminatingMessage ? `url(#seq-arrow-start-${data.rowIndex})` : undefined}
            markerEnd={arrowRight && !isTerminatingMessage ? `url(#seq-arrow-end-${data.rowIndex})` : undefined}
          />
        )}
        {isTerminatingMessage && !isSelfMessage
          ? terminateMark(arrowRight ? right : left, centerY)
          : null}
        {isTerminatingMessage && isSelfMessage
          ? terminateMark(data.sourceCenter, centerY + 24)
          : null}
        {data.kind === 'branch' ? (
          <line x1={left} y1={centerY - 10} x2={right} y2={centerY - 10} stroke={palette.border} strokeDasharray="6 5" strokeWidth="1.2" opacity="0.65" />
        ) : null}
        {data.kind === 'block' ? (
          <line x1={left} y1={centerY + 11} x2={right} y2={centerY + 11} stroke={palette.border} strokeDasharray={data.blockType === 'loop' ? '2 3' : data.blockType === 'critical' ? '8 4' : data.blockType === 'break' ? '4 6' : '3 4'} strokeWidth={data.blockType === 'critical' ? '1.5' : '1.1'} opacity="0.65" />
        ) : null}
        </svg>
      ) : null}
      {data.kind !== 'message' || messageLabel ? (
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: '50%',
            transform: 'translateX(-50%)',
            maxWidth: 280,
            padding: data.kind === 'message' ? '0.2rem 0.55rem' : '0.45rem 0.7rem',
            borderRadius: data.kind === 'message' ? 999 : data.kind === 'branch' ? 999 : 16,
            background:
              isActivationControl
                ? String(data.direction || '') === 'deactivate'
                  ? '#fee2e2'
                  : '#dcfce7'
                : isParticipantLifecycle
                  ? String(data.direction || '') === 'destroy'
                    ? '#fee2e2'
                    : '#dcfce7'
                : data.kind === 'message'
                  ? 'rgba(255, 255, 255, 0.96)'
                  : `linear-gradient(180deg, ${palette.accentSoft}, #ffffff)`,
            border: `1px solid ${isActivationControl ? (String(data.direction || '') === 'deactivate' ? '#b91c1c' : '#166534') : isParticipantLifecycle ? (String(data.direction || '') === 'destroy' ? '#b91c1c' : '#166534') : data.kind === 'message' ? `${theme.border}88` : palette.border}`,
            color: isActivationControl ? (String(data.direction || '') === 'deactivate' ? '#991b1b' : '#166534') : isParticipantLifecycle ? (String(data.direction || '') === 'destroy' ? '#991b1b' : '#166534') : data.kind === 'message' ? theme.border : palette.border,
            fontSize: data.kind === 'message' ? '0.78rem' : '0.74rem',
            fontWeight: 800,
            textAlign: 'center',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            boxShadow: data.kind === 'message' ? `0 4px 10px ${theme.shadow}` : `0 8px 18px ${theme.shadow}`,
            zIndex: 2,
          }}
        >
          {messageLabel}
        </div>
      ) : null}
      {data.kind === 'message' && typeof data.autoIndex === 'number' ? (
        <div
          style={{
            position: 'absolute',
            left: 8,
            top: 8,
            minWidth: 22,
            padding: '0.1rem 0.32rem',
            borderRadius: 999,
            background: theme.accentSoft,
            border: `1px solid ${theme.border}`,
            color: theme.border,
            fontSize: '0.62rem',
            fontWeight: 900,
            letterSpacing: '0.03em',
            textAlign: 'center',
            zIndex: 2,
          }}
        >
          {data.autoIndex}
        </div>
      ) : null}
      {isBlock ? (
        <div
          style={{
            position: 'absolute',
            left: 10,
            bottom: 6,
            padding: '0.18rem 0.5rem',
            borderRadius: 999,
            background: '#ffffff',
            border: `1px solid ${palette.border}`,
            color: palette.border,
            fontSize: '0.66rem',
            fontWeight: 900,
            letterSpacing: '0.04em',
            textTransform: 'uppercase',
            whiteSpace: 'nowrap',
            zIndex: 2,
          }}
        >
          {data.kind === 'branch' ? data.branchType || 'branch' : data.blockType}
        </div>
      ) : null}
      {data.kind === 'branch' ? (
        <div
          style={{
            position: 'absolute',
            right: 10,
            bottom: 6,
            padding: '0.18rem 0.5rem',
            borderRadius: 999,
            background: '#ffffff',
            border: `1px solid ${palette.border}`,
            color: palette.border,
            fontSize: '0.66rem',
            fontWeight: 900,
            letterSpacing: '0.04em',
            textTransform: 'uppercase',
            whiteSpace: 'nowrap',
            zIndex: 2,
          }}
        >
          {data.branchType === 'else' ? 'else branch' : data.branchType === 'option' ? 'option branch' : 'and branch'}
        </div>
      ) : null}
    </div>
  )
}
