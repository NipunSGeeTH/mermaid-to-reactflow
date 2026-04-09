import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react'
import ReactFlow, {
  Background,
  Controls,
  MiniMap,
  type ReactFlowInstance,
  type Node,
  reconnectEdge,
  useEdgesState,
  useNodesState,
  type Connection,
  type Edge,
} from 'reactflow'
import 'reactflow/dist/style.css'
import { ClassNode } from './diagram/ClassNode'
import { EntityNode } from './diagram/EntityNode'
import { DiagramNode } from './diagram/DiagramNode'
import { FlowGroupNode } from './diagram/FlowGroupNode'
import { GanttNode } from './diagram/GanttNode'
import { SequenceMessageNode } from './diagram/SequenceMessageNode'
import { SequenceNoteNode } from './diagram/SequenceNoteNode'
import { SequenceParticipantNode } from './diagram/SequenceParticipantNode'
import { SequenceGroupNode } from './diagram/SequenceGroupNode'
import { StateGroupNode } from './diagram/StateGroupNode'
import { StateNode } from './diagram/StateNode'
import { compatibilityCoverageSummary } from './diagram/compatibilityMatrix'
import { buildDiagramFromMermaid, type PipelineResult } from './diagram/pipeline'
import { getDiagramTheme } from './diagram/diagramTheme'
import './App.css'

const nodeTypes = {
  diagramNode: DiagramNode,
  flowGroupNode: FlowGroupNode,
  ganttNode: GanttNode,
  sequenceParticipantNode: SequenceParticipantNode,
  sequenceGroupNode: SequenceGroupNode,
  sequenceMessageNode: SequenceMessageNode,
  sequenceNoteNode: SequenceNoteNode,
  stateNode: StateNode,
  stateGroupNode: StateGroupNode,
  classNode: ClassNode,
  entityNode: EntityNode,
}

type WarningGroup = {
  key: string
  title: string
  warnings: string[]
}

function getLegendItems(diagramType: string) {
  if (diagramType === 'flowchart') {
    return ['Node cards', 'Directed edges', 'Subgraph badges', 'Collapse groups']
  }

  if (diagramType === 'sequenceDiagram') {
    return ['Participants', 'Timeline events', 'Message flow', 'Notes']
  }

  if (diagramType === 'stateDiagram') {
    return ['Nested groups', 'State cards', 'Start/end markers']
  }

  if (diagramType === 'classDiagram') {
    return ['Compartments', 'Attributes', 'Methods']
  }

  if (diagramType === 'erDiagram') {
    return ['Entity tables', 'Fields', 'Relationships']
  }

  if (diagramType === 'gantt') {
    return ['Sections (groups)', 'Tasks with dates', 'Critical path', 'Dependencies']
  }

  return ['Generic mapping']
}

const SAMPLE = `flowchart LR
  A[User writes Mermaid] --> B{Parser}
  B -->|valid| C[Transform graph]
  B -.->|invalid| D[Show error]
  C ==> E((React Flow))`

const SAMPLE_FLOW_ADVANCED = `flowchart TB
  subgraph UI[Frontend UI]
    direction LR
    A[Dashboard] --> B & C
    B[Reports]
    C[Alerts]
  end

  B,C --> D[API]
  classDef highlighted fill:#fef3c7,stroke:#d97706,stroke-width:3px,color:#92400e,icon:star,shape:round
  class A highlighted
  click A call openDashboard("A") "Open callback"
  linkStyle 0,1 stroke:#dc2626,stroke-width:2px,color:#b91c1c
  linkStyle default stroke:#0f172a,color:#0f172a`

const SAMPLE_SEQUENCE = `sequenceDiagram
  participant U as User
  participant API as Backend API
  U->>API: Request chart
  API->>API: Validate cache
  API-->>U: Response with nodes`

const SAMPLE_SEQUENCE_NOTES = `sequenceDiagram
  participant U as User
  participant API as Backend API
  U->>API: Request chart
  Note over U,API
    Rendered as a shared note
    across multiple lines
  end note
  API-->>U: Response with nodes
  Note right of API: Returned payload keeps the view in sync`

const SAMPLE_STATE = `stateDiagram-v2
  [*] --> Idle
  Idle --> Processing: start
  Processing --> Done: complete
  Done --> [*]`

const SAMPLE_CLASS = `classDiagram
  class Animal
  class Dog
  Animal <|-- Dog
  Dog : +bark()`

const SAMPLE_ER = `erDiagram
  CUSTOMER ||--o{ ORDER : places
  ORDER ||--|{ ORDER_ITEM : contains
  PRODUCT ||--o{ ORDER_ITEM : appears_in`

const SAMPLE_GANTT = `gantt
  title Project Roadmap
  dateFormat YYYY-MM-DD
  section Development
  Phase 1 Planning    :p1, 2024-01-01, 14d
  Phase 1 Development :p1dev, after p1, 28d
  Phase 2 Planning    :crit, p2, after p1dev, 14d
  section Testing
  QA Phase 1          :qa1, after p1dev, 21d
  QA Phase 2          :active, qa2, after p2, 21d
  section Release
  UAT & Launch        :uatlaunch, after qa2, 10d`

function setHeaderDirection(source: string, direction: 'TB' | 'LR' | 'RL' | 'BT') {
  const lines = source.split('\n')
  const firstContentLineIndex = lines.findIndex((line) => line.trim().length > 0)

  if (firstContentLineIndex === -1) {
    return `flowchart ${direction}`
  }

  const firstLine = lines[firstContentLineIndex].trim()
  if (/^(graph|flowchart)\b/i.test(firstLine)) {
    lines[firstContentLineIndex] = `flowchart ${direction}`
    return lines.join('\n')
  }

  return [`flowchart ${direction}`, source].join('\n')
}

function warningGroupForText(warning: string): { key: string; title: string } {
  const normalized = warning.toLowerCase()

  if (normalized.includes('unsupported')) {
    return { key: 'unsupported', title: 'Unsupported Syntax' }
  }

  if (normalized.includes('malformed')) {
    return { key: 'malformed', title: 'Malformed Statements' }
  }

  if (normalized.includes('unexpected')) {
    return { key: 'misplaced', title: 'Misplaced Controls' }
  }

  if (normalized.includes('unclosed') || normalized.includes('unmatched')) {
    return { key: 'balance', title: 'Block Balance' }
  }

  return { key: 'other', title: 'Other Warnings' }
}

function groupWarnings(warnings: string[]): WarningGroup[] {
  const grouped = new Map<string, WarningGroup>()

  for (const warning of warnings) {
    const group = warningGroupForText(warning)
    const existing = grouped.get(group.key)
    if (existing) {
      existing.warnings.push(warning)
      continue
    }

    grouped.set(group.key, {
      key: group.key,
      title: group.title,
      warnings: [warning],
    })
  }

  return Array.from(grouped.values())
}

function applySequenceGroupVisibility(
  nodes: Node[],
  edges: Edge[],
  collapsedGroups: Set<string>,
  onToggleGroup: (label: string) => void,
): { nodes: Node[]; edges: Edge[] } {
  if (collapsedGroups.size === 0) {
    return {
      nodes: nodes.map((node) => {
        if (node.type !== 'sequenceGroupNode') {
          return node
        }

        const data = (node.data || {}) as { label?: string }
        const label = String(data.label || '')
        return {
          ...node,
          data: {
            ...data,
            collapsed: false,
            onToggle: () => onToggleGroup(label),
          },
        }
      }),
      edges,
    }
  }

  const hiddenParticipantIds = new Set<string>()
  const hiddenNodeIds = new Set<string>()

  nodes.forEach((node) => {
    if (node.type !== 'sequenceParticipantNode') {
      return
    }

    const data = (node.data || {}) as { groupLabel?: string }
    const groupLabel = String(data.groupLabel || '')
    if (!groupLabel || !collapsedGroups.has(groupLabel)) {
      return
    }

    hiddenParticipantIds.add(node.id)
    hiddenNodeIds.add(node.id)
  })

  const collapsedNodes = nodes.map((node) => {
    if (node.type === 'sequenceGroupNode') {
      const data = (node.data || {}) as { label?: string }
      const label = String(data.label || '')
      return {
        ...node,
        data: {
          ...data,
          collapsed: collapsedGroups.has(label),
          onToggle: () => onToggleGroup(label),
        },
      }
    }

    if (node.type === 'sequenceMessageNode' || node.type === 'sequenceNoteNode') {
      const data = (node.data || {}) as { sourceId?: string; targetId?: string; anchorIds?: string[] }
      const sourceId = String(data.sourceId || '')
      const targetId = String(data.targetId || '')
      const anchorIds = Array.isArray(data.anchorIds) ? data.anchorIds : []
      const isHidden =
        (sourceId && hiddenParticipantIds.has(sourceId)) ||
        (targetId && hiddenParticipantIds.has(targetId)) ||
        anchorIds.some((anchorId) => hiddenParticipantIds.has(anchorId))

      if (isHidden) {
        hiddenNodeIds.add(node.id)
      }

      return {
        ...node,
        hidden: isHidden,
      }
    }

    if (node.type === 'sequenceParticipantNode') {
      return {
        ...node,
        hidden: hiddenParticipantIds.has(node.id),
      }
    }

    return node
  })

  const collapsedEdges = edges.map((edge) => ({
    ...edge,
    hidden: hiddenNodeIds.has(edge.source) || hiddenNodeIds.has(edge.target),
  }))

  return {
    nodes: collapsedNodes,
    edges: collapsedEdges,
  }
}

function applyFlowchartGroupVisibility(
  nodes: Node[],
  edges: Edge[],
  collapsedGroups: Set<string>,
  onToggleGroup: (groupId: string) => void,
): { nodes: Node[]; edges: Edge[] } {
  const groupNodes = nodes.filter((node) => node.type === 'flowGroupNode')
  if (groupNodes.length === 0) {
    return { nodes, edges }
  }

  const hiddenNodeIds = new Set<string>()
  const groupIds = new Set(groupNodes.map((group) => group.id))

  for (const node of nodes) {
    const parentId = String((node.data as { parentId?: string } | undefined)?.parentId || '')
    if (parentId && collapsedGroups.has(parentId)) {
      hiddenNodeIds.add(node.id)
    }
  }

  const nextNodes = nodes.map((node) => {
    if (node.type === 'flowGroupNode') {
      const childCount = nodes.filter(
        (candidate) => String((candidate.data as { parentId?: string } | undefined)?.parentId || '') === node.id,
      ).length
      const subgraphDirection = String(
        ((node.data as { meta?: { subgraphDirection?: string } } | undefined)?.meta?.subgraphDirection || 'TB'),
      )

      return {
        ...node,
        data: {
          ...(node.data || {}),
          diagramType: 'flowchart',
          collapsed: collapsedGroups.has(node.id),
          childCount,
          subgraphDirection,
          onToggle: () => onToggleGroup(node.id),
        },
      }
    }

    const parentId = String((node.data as { parentId?: string } | undefined)?.parentId || '')
    if (!parentId || !groupIds.has(parentId)) {
      return node
    }

    return {
      ...node,
      hidden: hiddenNodeIds.has(node.id),
    }
  })

  const nextEdges = edges.map((edge) => {
    const hidden = hiddenNodeIds.has(edge.source) || hiddenNodeIds.has(edge.target)
    return {
      ...edge,
      hidden,
    }
  })

  return {
    nodes: nextNodes,
    edges: nextEdges,
  }
}

function App() {
  const [source, setSource] = useState(SAMPLE)
  const [collapsedGroups, setCollapsedGroups] = useState<Set<string>>(() => new Set())
  const [collapsedFlowGroups, setCollapsedFlowGroups] = useState<Set<string>>(() => new Set())
  const [showWarnings, setShowWarnings] = useState(true)
  const [autoFitOnParse, setAutoFitOnParse] = useState(true)
  const [lockNodes, setLockNodes] = useState(false)
  const [actionFeedback, setActionFeedback] = useState<string | null>(null)
  const [commandNodeId, setCommandNodeId] = useState('')
  const [searchTerm, setSearchTerm] = useState('')
  const [viewerMode, setViewerMode] = useState<'default' | 'presentation' | 'reviewer'>('default')
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const reactFlowRef = useRef<ReactFlowInstance | null>(null)
  const [lastGoodResult, setLastGoodResult] = useState<PipelineResult>(() =>
    buildDiagramFromMermaid(SAMPLE),
  )

  const result = useMemo(() => buildDiagramFromMermaid(source), [source])

  useEffect(() => {
    if (!result.error) {
      setLastGoodResult(result)
    }
  }, [result])

  const activeResult = result.error ? lastGoodResult : result
  const toggleGroup = useCallback((label: string) => {
    if (!label) {
      return
    }

    setCollapsedGroups((current) => {
      const next = new Set(current)
      if (next.has(label)) {
        next.delete(label)
      } else {
        next.add(label)
      }
      return next
    })
  }, [])

  const toggleFlowGroup = useCallback((groupId: string) => {
    if (!groupId) {
      return
    }

    setCollapsedFlowGroups((current) => {
      const next = new Set(current)
      if (next.has(groupId)) {
        next.delete(groupId)
      } else {
        next.add(groupId)
      }
      return next
    })
  }, [])

  useEffect(() => {
    if (activeResult.diagramType !== 'sequenceDiagram') {
      setCollapsedGroups((current) => (current.size === 0 ? current : new Set()))
      return
    }

    const availableLabels = new Set(
      activeResult.nodes
        .filter((node) => node.type === 'sequenceGroupNode')
        .map((node) => String((node.data as { label?: string } | undefined)?.label || ''))
        .filter(Boolean),
    )

    setCollapsedGroups((current) => {
      const filtered = new Set(Array.from(current).filter((label) => availableLabels.has(label)))
      if (filtered.size === current.size) {
        let unchanged = true
        for (const label of filtered) {
          if (!current.has(label)) {
            unchanged = false
            break
          }
        }
        if (unchanged) {
          return current
        }
      }
      return filtered
    })
  }, [activeResult])

  useEffect(() => {
    if (activeResult.diagramType !== 'flowchart') {
      setCollapsedFlowGroups((current) => (current.size === 0 ? current : new Set()))
      return
    }

    const availableGroupIds = new Set(
      activeResult.nodes.filter((node) => node.type === 'flowGroupNode').map((node) => node.id),
    )

    setCollapsedFlowGroups((current) => {
      const filtered = new Set(Array.from(current).filter((groupId) => availableGroupIds.has(groupId)))
      if (filtered.size === current.size) {
        let unchanged = true
        for (const groupId of filtered) {
          if (!current.has(groupId)) {
            unchanged = false
            break
          }
        }
        if (unchanged) {
          return current
        }
      }

      return filtered
    })
  }, [activeResult])

  const displayResult = useMemo(() => {
    if (activeResult.diagramType === 'sequenceDiagram') {
      const projected = applySequenceGroupVisibility(
        activeResult.nodes,
        activeResult.edges,
        collapsedGroups,
        toggleGroup,
      )

      return {
        ...activeResult,
        ...projected,
      }
    }

    if (activeResult.diagramType === 'flowchart') {
      const projected = applyFlowchartGroupVisibility(
        activeResult.nodes,
        activeResult.edges,
        collapsedFlowGroups,
        toggleFlowGroup,
      )

      return {
        ...activeResult,
        ...projected,
      }
    }

    return activeResult
  }, [activeResult, collapsedFlowGroups, collapsedGroups, toggleFlowGroup, toggleGroup])

  const theme = getDiagramTheme(activeResult.diagramType)
  const coverage = compatibilityCoverageSummary()
  const groupedWarnings = useMemo(() => groupWarnings(result.warnings), [result.warnings])
  const [nodes, setNodes, onNodesChange] = useNodesState(displayResult.nodes)
  const [edges, setEdges, onEdgesChange] = useEdgesState(displayResult.edges)

  useEffect(() => {
    setNodes(displayResult.nodes)
    setEdges(displayResult.edges)
  }, [displayResult, setEdges, setNodes])

  useEffect(() => {
    if (!autoFitOnParse || !reactFlowRef.current) {
      return
    }

    reactFlowRef.current.fitView({ padding: 0.2, duration: 200 })
  }, [displayResult, autoFitOnParse])

  useEffect(() => {
    const listener = (event: Event) => {
      const custom = event as CustomEvent<{ action?: string; args?: string; label?: string }>
      const action = String(custom.detail?.action || '')
      const args = String(custom.detail?.args || '')
      const label = String(custom.detail?.label || '')
      if (!action) {
        return
      }

      const globalHandler = (window as unknown as { mermaidNodeActionHandler?: (payload: { action: string; args?: string; label?: string }) => void }).mermaidNodeActionHandler
      if (typeof globalHandler === 'function') {
        globalHandler({ action, args, label })
      }

      setActionFeedback(`Action ${action}${args ? `(${args})` : ''} from ${label || 'node'}`)
    }

    window.addEventListener('mermaid-node-action', listener)
    return () => {
      window.removeEventListener('mermaid-node-action', listener)
    }
  }, [])

  const onReconnect = useCallback(
    (oldEdge: Edge, newConnection: Connection) => {
      setEdges((currentEdges) => reconnectEdge(oldEdge, newConnection, currentEdges))
    },
    [setEdges],
  )

  const downloadTextFile = useCallback((filename: string, content: string, mimeType: string) => {
    const blob = new Blob([content], { type: mimeType })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = filename
    document.body.appendChild(anchor)
    anchor.click()
    document.body.removeChild(anchor)
    URL.revokeObjectURL(url)
  }, [])

  const exportGraphJson = useCallback(() => {
    const flowState = reactFlowRef.current?.toObject()
    const payload = {
      diagramType: result.diagramType,
      source,
      flowState,
      warnings: result.warnings,
    }
    downloadTextFile('graph-export.json', `${JSON.stringify(payload, null, 2)}\n`, 'application/json')
    setActionFeedback('Exported graph JSON.')
  }, [downloadTextFile, result.diagramType, result.warnings, source])

  const exportMermaidText = useCallback(() => {
    downloadTextFile('diagram.mmd', `${source}\n`, 'text/plain')
    setActionFeedback('Exported Mermaid source.')
  }, [downloadTextFile, source])

  const triggerImport = useCallback(() => {
    fileInputRef.current?.click()
  }, [])

  const onImportFile = useCallback((event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) {
      return
    }

    const reader = new FileReader()
    reader.onload = () => {
      const text = String(reader.result || '')
      setSource(text)
      setActionFeedback(`Imported ${file.name}.`)
    }
    reader.readAsText(file)
  }, [])

  const toggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {
        setActionFeedback('Fullscreen request was blocked by browser.')
      })
      return
    }

    document.exitFullscreen().catch(() => {
      setActionFeedback('Unable to exit fullscreen mode.')
    })
  }, [])

  const runCommandAction = useCallback(
    (action: 'focus' | 'trace' | 'highlight') => {
      const targetId = commandNodeId.trim()
      if (!targetId) {
        setActionFeedback('Enter a node id for command actions.')
        return
      }

      const targetNode = nodes.find((node) => node.id === targetId)
      if (!targetNode) {
        setActionFeedback(`Node ${targetId} not found.`)
        return
      }

      if (action === 'focus' && reactFlowRef.current) {
        reactFlowRef.current.fitView({
          duration: 220,
          padding: 0.28,
          nodes: [{ id: targetId }],
        })
      }

      if (action === 'trace' || action === 'highlight') {
        const connectedIds = new Set<string>([targetId])
        for (const edge of edges) {
          if (edge.source === targetId || edge.target === targetId) {
            connectedIds.add(edge.source)
            connectedIds.add(edge.target)
          }
        }

        setNodes((currentNodes) =>
          currentNodes.map((node) => ({
            ...node,
            style: {
              ...(node.style || {}),
              opacity: connectedIds.has(node.id) ? 1 : 0.35,
              boxShadow: connectedIds.has(node.id)
                ? '0 0 0 3px rgba(59, 130, 246, 0.25)'
                : (node.style as { boxShadow?: string } | undefined)?.boxShadow,
            },
          })),
        )

        setEdges((currentEdges) =>
          currentEdges.map((edge) => {
            const active = edge.source === targetId || edge.target === targetId
            return {
              ...edge,
              style: {
                ...(edge.style || {}),
                opacity: active ? 1 : 0.3,
                strokeWidth: active ? 3 : Number((edge.style as { strokeWidth?: number } | undefined)?.strokeWidth || 1.6),
              },
            }
          }),
        )
      }

      setActionFeedback(`Executed ${action} on node ${targetId}.`)
    },
    [commandNodeId, edges, nodes, setEdges, setNodes],
  )

  useEffect(() => {
    const normalizedSearch = searchTerm.trim().toLowerCase()
    if (!normalizedSearch) {
      setNodes(displayResult.nodes)
      setEdges(displayResult.edges)
      return
    }

    const matchingIds = new Set(
      displayResult.nodes
        .filter((node) => {
          const label = String((node.data as { label?: string } | undefined)?.label || '')
          return node.id.toLowerCase().includes(normalizedSearch) || label.toLowerCase().includes(normalizedSearch)
        })
        .map((node) => node.id),
    )

    setNodes(
      displayResult.nodes.map((node) => ({
        ...node,
        style: {
          ...(node.style || {}),
          opacity: matchingIds.has(node.id) ? 1 : 0.28,
          boxShadow: matchingIds.has(node.id)
            ? '0 0 0 3px rgba(249, 115, 22, 0.3)'
            : (node.style as { boxShadow?: string } | undefined)?.boxShadow,
        },
      })),
    )

    setEdges(
      displayResult.edges.map((edge) => {
        const active = matchingIds.has(edge.source) || matchingIds.has(edge.target)
        return {
          ...edge,
          style: {
            ...(edge.style || {}),
            opacity: active ? 1 : 0.24,
          },
        }
      }),
    )
  }, [displayResult.edges, displayResult.nodes, searchTerm, setEdges, setNodes])

  return (
    <main className="app-shell">
      <header className="topbar">
        <div>
          <p className="eyebrow">MVP</p>
          <h1>Mermaid to React Flow</h1>
          <p className="subtitle">Paste Mermaid text and preview it as an interactive React Flow chart.</p>
          <p className="diagram-chip" style={{ background: theme.accentSoft, color: theme.border }}>
            {theme.name} mode
          </p>
          <p className="coverage-chip">
            Coverage {coverage.overallPercent}% ({coverage.diagramSupported}/{coverage.diagramTotal} diagrams, {coverage.directiveSupported}/{coverage.directiveTotal} directives)
          </p>
        </div>
        <div className="topbar-tools">
          <div className="inline-buttons">
            <button type="button" onClick={() => setViewerMode('default')}>Default</button>
            <button type="button" onClick={() => setViewerMode('presentation')}>Presentation</button>
            <button type="button" onClick={() => setViewerMode('reviewer')}>Reviewer</button>
            <button type="button" onClick={toggleFullscreen}>Fullscreen</button>
          </div>
          <div className="inline-buttons">
            <button type="button" onClick={exportGraphJson}>Export JSON</button>
            <button type="button" onClick={exportMermaidText}>Export Mermaid</button>
            <button type="button" onClick={triggerImport}>Import Mermaid</button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".mmd,.txt,.mermaid"
              onChange={onImportFile}
              style={{ display: 'none' }}
            />
          </div>
        </div>

        {result.diagramType === 'flowchart' ? (
          <div className="controls">
            <span>Direction</span>
            {(['TB', 'LR', 'RL', 'BT'] as const).map((direction) => (
              <button
                key={direction}
                type="button"
                onClick={() => setSource((current) => setHeaderDirection(current, direction))}
              >
                {direction}
              </button>
            ))}
          </div>
        ) : null}
      </header>

      <section className="workspace">
        <div className="editor-pane">
          <div className="panel-header">
            <h2>Mermaid Input</h2>
            <div className="inline-buttons">
              <button type="button" onClick={() => setSource(SAMPLE)}>
                Flowchart sample
              </button>
              <button type="button" onClick={() => setSource(SAMPLE_FLOW_ADVANCED)}>
                Flowchart advanced
              </button>
              <button type="button" onClick={() => setSource(SAMPLE_SEQUENCE)}>
                Sequence sample
              </button>
              <button type="button" onClick={() => setSource(SAMPLE_SEQUENCE_NOTES)}>
                Sequence notes
              </button>
              <button type="button" onClick={() => setSource(SAMPLE_STATE)}>
                State sample
              </button>
              <button type="button" onClick={() => setSource(SAMPLE_CLASS)}>
                Class sample
              </button>
              <button type="button" onClick={() => setSource(SAMPLE_ER)}>
                ER sample
              </button>
              <button type="button" onClick={() => setSource(SAMPLE_GANTT)}>
                Gantt sample
              </button>
            </div>
          </div>
          <div className="inline-buttons pane-controls">
            <button type="button" onClick={() => setShowWarnings((current) => !current)}>
              {showWarnings ? 'Hide warnings' : 'Show warnings'}
            </button>
            <button type="button" onClick={() => setAutoFitOnParse((current) => !current)}>
              {autoFitOnParse ? 'Auto-fit: on' : 'Auto-fit: off'}
            </button>
            <button type="button" onClick={() => setLockNodes((current) => !current)}>
              {lockNodes ? 'Unlock drag' : 'Lock drag'}
            </button>
          </div>
          <textarea
            value={source}
            onChange={(event) => setSource(event.target.value)}
            spellCheck={false}
          />

          {result.error ? <p className="error-text">{result.error}</p> : null}
          {actionFeedback ? <p className="action-text">{actionFeedback}</p> : null}

          {showWarnings && groupedWarnings.length > 0 ? (
            <div className="warning-panel">
              {groupedWarnings.map((group) => (
                <section key={group.key} className="warning-group">
                  <h3>
                    {group.title} <span>{group.warnings.length}</span>
                  </h3>
                  <ul className="warning-list">
                    {group.warnings.map((warning) => (
                      <li key={`${group.key}-${warning}`}>{warning}</li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          ) : null}
        </div>

        <div className="canvas-pane">
          <div className="panel-header">
            <div>
              <h2>React Flow Preview</h2>
              <p>
                Type: {result.diagramType} | Nodes: {nodes.length} | Edges: {edges.length}
              </p>
            </div>
            <div className="command-panel">
              <input
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="search id/label"
              />
              <input
                value={commandNodeId}
                onChange={(event) => setCommandNodeId(event.target.value)}
                placeholder="node id"
              />
              <button type="button" onClick={() => runCommandAction('focus')}>Focus node</button>
              <button type="button" onClick={() => runCommandAction('trace')}>Trace path</button>
              <button type="button" onClick={() => runCommandAction('highlight')}>Highlight dependencies</button>
            </div>
            <div className="canvas-legend">
              <span className="canvas-legend-badge" style={{ background: theme.accentSoft, color: theme.border }}>
                {theme.name}
              </span>
              {getLegendItems(result.diagramType).map((item) => (
                <span key={item} className="canvas-legend-chip">
                  {item}
                </span>
              ))}
            </div>
          </div>
          <div className="canvas">
            <ReactFlow
              className="flow-view"
              nodeTypes={nodeTypes}
              nodes={nodes}
              edges={edges}
              onInit={(instance) => {
                reactFlowRef.current = instance
              }}
              onNodesChange={onNodesChange}
              onEdgesChange={onEdgesChange}
              onReconnect={onReconnect}
              nodesDraggable={!lockNodes}
              nodesConnectable={!lockNodes}
              snapToGrid
              snapGrid={[20, 20]}
              defaultEdgeOptions={{
                animated: result.diagramType === 'sequenceDiagram' || result.diagramType === 'gantt',
              }}
              style={{
                width: '100%',
                height: '100%',
                filter: viewerMode === 'reviewer' ? 'contrast(1.08) saturate(0.95)' : undefined,
              }}
              fitView
            >
              <Background gap={18} size={1.2} color="#94a3b8" />
              <MiniMap zoomable pannable />
              <Controls />
            </ReactFlow>
          </div>
        </div>
      </section>
    </main>
  )
}

export default App
