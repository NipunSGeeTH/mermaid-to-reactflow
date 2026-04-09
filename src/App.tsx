import { useEffect, useMemo, useRef, useState } from 'react'
import ReactFlow, { Background, type ReactFlowInstance } from 'reactflow'
import { useEdgesState, useNodesState } from 'reactflow'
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
import { FlowchartShapeEdge } from './diagram/FlowchartShapeEdge'
import { SequenceEdge } from './diagram/SequenceEdge'
import { buildDiagramFromMermaid } from './diagram/pipeline'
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

const edgeTypes = {
  flowchartShapeEdge: FlowchartShapeEdge,
  sequenceEdge: SequenceEdge,
}

const SAMPLE_SOURCE = `flowchart LR
  A[Mermaid text] --> B{Parser}
  B --> C[React Flow preview]
  B -.-> D[Error handling]`

function App() {
  const [source, setSource] = useState(SAMPLE_SOURCE)
  const [viewerMode, setViewerMode] = useState<'preview' | 'presentation'>('preview')
  const fallbackResult = useMemo(() => buildDiagramFromMermaid(SAMPLE_SOURCE), [])
  const reactFlowRef = useRef<ReactFlowInstance | null>(null)

  const result = useMemo(() => buildDiagramFromMermaid(source), [source])

  const activeResult = result.error ? fallbackResult : result
  const [nodes, setNodes, onNodesChange] = useNodesState(activeResult.nodes)
  const [edges, setEdges, onEdgesChange] = useEdgesState(activeResult.edges)

  useEffect(() => {
    setNodes(activeResult.nodes)
    setEdges(activeResult.edges)
  }, [activeResult, setEdges, setNodes])

  useEffect(() => {
    if (!reactFlowRef.current) {
      return
    }

    reactFlowRef.current.fitView({ padding: 0.2, duration: 200 })
  }, [activeResult])

  useEffect(() => {
    if (viewerMode !== 'presentation') {
      return
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setViewerMode('preview')
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [viewerMode])

  return (
    <main className={`app-shell ${viewerMode === 'presentation' ? 'app-shell--presentation' : ''}`}>
      <section className={`workspace ${viewerMode === 'presentation' ? 'workspace--presentation' : ''}`}>
        <div className="editor-pane">
          <div className="panel-header panel-header--stacked">
            <div>
              <h1>Mermaid Source</h1>
              <p>Paste Mermaid syntax here. The preview updates automatically.</p>
            </div>
          </div>
          <textarea
            value={source}
            onChange={(event) => setSource(event.target.value)}
            spellCheck={false}
            aria-label="Mermaid source"
          />
          {result.error ? <p className="error-text">{result.error}</p> : null}
        </div>

        <div className="canvas-pane">
          <div className="panel-header panel-header--stacked">
            <div>
              <h2>Preview</h2>
              <p>{result.diagramType}</p>
            </div>
            <button
              type="button"
              className="mode-toggle"
              onClick={() =>
                setViewerMode((current) => (current === 'preview' ? 'presentation' : 'preview'))
              }
            >
              {viewerMode === 'presentation' ? 'Exit presentation' : 'Presentation mode'}
            </button>
          </div>
          <div className="canvas">
            <ReactFlow
              className="flow-view"
              nodeTypes={nodeTypes}
              edgeTypes={edgeTypes}
              nodes={nodes}
              edges={edges}
              onInit={(instance) => {
                reactFlowRef.current = instance
              }}
              nodesDraggable
              nodesConnectable
              elementsSelectable
              onNodesChange={onNodesChange}
              onEdgesChange={onEdgesChange}
              panOnDrag
              zoomOnScroll
              zoomOnPinch
              zoomOnDoubleClick
              snapToGrid
              snapGrid={[20, 20]}
              defaultEdgeOptions={{
                animated: result.diagramType === 'sequenceDiagram' || result.diagramType === 'gantt',
              }}
              fitView
            >
              <Background gap={18} size={1.2} color="#94a3b8" />
            </ReactFlow>
          </div>
        </div>
      </section>
      {viewerMode === 'presentation' ? (
        <div className="presentation-exit-zone" aria-hidden="true">
          <button
            type="button"
            className="presentation-close-btn"
            onClick={() => setViewerMode('preview')}
          >
            Close
          </button>
        </div>
      ) : null}
    </main>
  )
}

export default App
