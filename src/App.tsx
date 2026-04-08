import { useCallback, useEffect, useMemo, useState } from 'react'
import ReactFlow, {
  Background,
  Controls,
  MiniMap,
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
import { SequenceMessageNode } from './diagram/SequenceMessageNode'
import { SequenceNoteNode } from './diagram/SequenceNoteNode'
import { SequenceParticipantNode } from './diagram/SequenceParticipantNode'
import { SequenceGroupNode } from './diagram/SequenceGroupNode'
import { StateGroupNode } from './diagram/StateGroupNode'
import { StateNode } from './diagram/StateNode'
import { buildDiagramFromMermaid, type PipelineResult } from './diagram/pipeline'
import { getDiagramTheme } from './diagram/diagramTheme'
import './App.css'

const nodeTypes = {
  diagramNode: DiagramNode,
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
    return ['Node cards', 'Directed edges', 'Direction controls']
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

  return ['Generic mapping']
}

const SAMPLE = `flowchart LR
  A[User writes Mermaid] --> B{Parser}
  B -->|valid| C[Transform graph]
  B -.->|invalid| D[Show error]
  C ==> E((React Flow))`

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

function App() {
  const [source, setSource] = useState(SAMPLE)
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
  const theme = getDiagramTheme(activeResult.diagramType)
  const groupedWarnings = useMemo(() => groupWarnings(result.warnings), [result.warnings])
  const [nodes, setNodes, onNodesChange] = useNodesState(activeResult.nodes)
  const [edges, setEdges, onEdgesChange] = useEdgesState(activeResult.edges)

  useEffect(() => {
    setNodes(activeResult.nodes)
    setEdges(activeResult.edges)
  }, [activeResult, setEdges, setNodes])

  const onReconnect = useCallback(
    (oldEdge: Edge, newConnection: Connection) => {
      setEdges((currentEdges) => reconnectEdge(oldEdge, newConnection, currentEdges))
    },
    [setEdges],
  )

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
            </div>
          </div>
          <textarea
            value={source}
            onChange={(event) => setSource(event.target.value)}
            spellCheck={false}
          />

          {result.error ? <p className="error-text">{result.error}</p> : null}

          {groupedWarnings.length > 0 ? (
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
              onNodesChange={onNodesChange}
              onEdgesChange={onEdgesChange}
              onReconnect={onReconnect}
              style={{ width: '100%', height: '100%' }}
              fitView
            >
              <Background gap={18} size={1.2} color="#94a3b8" />
              <MiniMap />
              <Controls />
            </ReactFlow>
          </div>
        </div>
      </section>
    </main>
  )
}

export default App
