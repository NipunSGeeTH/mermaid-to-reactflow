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
import { buildDiagramFromMermaid, type PipelineResult } from './diagram/pipeline'
import './App.css'

const SAMPLE = `flowchart LR
  A[User writes Mermaid] --> B{Parser}
  B -->|valid| C[Transform graph]
  B -.->|invalid| D[Show error]
  C ==> E((React Flow))`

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
          <p className="subtitle">Paste Mermaid flowchart text and preview an interactive chart.</p>
        </div>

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
      </header>

      <section className="workspace">
        <div className="editor-pane">
          <div className="panel-header">
            <h2>Mermaid Input</h2>
            <button type="button" onClick={() => setSource(SAMPLE)}>
              Load sample
            </button>
          </div>
          <textarea
            value={source}
            onChange={(event) => setSource(event.target.value)}
            spellCheck={false}
          />

          {result.error ? <p className="error-text">{result.error}</p> : null}

          {result.warnings.length > 0 ? (
            <ul className="warning-list">
              {result.warnings.map((warning) => (
                <li key={warning}>{warning}</li>
              ))}
            </ul>
          ) : null}
        </div>

        <div className="canvas-pane">
          <div className="panel-header">
            <h2>React Flow Preview</h2>
            <p>
              Nodes: {nodes.length} | Edges: {edges.length}
            </p>
          </div>
          <div className="canvas">
            <ReactFlow
              nodes={nodes}
              edges={edges}
              onNodesChange={onNodesChange}
              onEdgesChange={onEdgesChange}
              onReconnect={onReconnect}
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
