import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { parseClassDiagram } from '../src/diagram/processors/classProcessor'
import { parseErDiagram } from '../src/diagram/processors/erProcessor'
import { parseFlowchartDiagram } from '../src/diagram/processors/flowchartProcessor'
import { parseGanttDiagram } from '../src/diagram/processors/ganttProcessor'
import { parseByDiagramType } from '../src/diagram/processors/registry'
import { parseSequenceDiagram } from '../src/diagram/processors/sequenceProcessor'
import { parseStateDiagram } from '../src/diagram/processors/stateProcessor'

function fixture(name: string) {
  return readFileSync(join(process.cwd(), 'tests', 'fixtures', name), 'utf8')
}

describe('flowchart processor', () => {
  it('parses nodes with different shapes', () => {
    const text = `flowchart TB
A["Rectangle"]
B("Round")
C{Diamond}
D((Circle))
E([Stadium])
A --> B
B --> C
C --> D
D --> E`
    const parsed = parseFlowchartDiagram(text)

    expect(parsed.ok).toBe(true)
    if (!parsed.ok) {
      return
    }

    expect(parsed.data.nodes.some((node) => node.shape === 'rect')).toBe(true)
    expect(parsed.data.nodes.some((node) => node.shape === 'round')).toBe(true)
    expect(parsed.data.nodes.some((node) => node.shape === 'diamond')).toBe(true)
    expect(parsed.data.nodes.some((node) => node.shape === 'circle')).toBe(true)
    expect(parsed.data.nodes.some((node) => node.shape === 'stadium')).toBe(true)
    expect(parsed.data.edges.length).toBeGreaterThanOrEqual(4)
  })

  it('parses subgraph declarations and groups nodes', () => {
    const parsed = parseFlowchartDiagram(fixture('flowchart-subgraph.mmd'))

    expect(parsed.ok).toBe(true)
    if (!parsed.ok) {
      return
    }

    const subgraphNodes = parsed.data.nodes.filter((node) => node.role === 'stateGroup')
    expect(subgraphNodes.length).toBeGreaterThanOrEqual(3)
    expect(subgraphNodes.some((node) => node.label === 'Frontend')).toBe(true)
    expect(subgraphNodes.some((node) => node.label === 'Backend')).toBe(true)
    expect(subgraphNodes.some((node) => node.label === 'External Services')).toBe(true)

    const childNodes = parsed.data.nodes.filter((node) => node.parentId)
    expect(childNodes.length).toBeGreaterThanOrEqual(5)
  })

  it('parses edge labels with different operators', () => {
    const text = `flowchart LR
      A["Start"] -->|solid| B["Solid"]
      B -.->|dotted| C["Dotted"]
      C ==>|thick| D["Thick"]`
    const parsed = parseFlowchartDiagram(text)

    expect(parsed.ok).toBe(true)
    if (!parsed.ok) {
      return
    }

    expect(parsed.data.edges.some((edge) => edge.style === 'solid' && edge.label === 'solid')).toBe(true)
    expect(parsed.data.edges.some((edge) => edge.style === 'dotted' && edge.label === 'dotted')).toBe(true)
    expect(parsed.data.edges.some((edge) => edge.style === 'thick' && edge.label === 'thick')).toBe(true)
  })

  it('parses chained edge syntax in a single statement', () => {
    const text = `flowchart LR
      A[Start] --> B{Check} --> C[Done]`
    const parsed = parseFlowchartDiagram(text)

    expect(parsed.ok).toBe(true)
    if (!parsed.ok) {
      return
    }

    expect(parsed.data.edges).toHaveLength(2)
    expect(parsed.data.edges.some((edge) => edge.source === 'A' && edge.target === 'B')).toBe(true)
    expect(parsed.data.edges.some((edge) => edge.source === 'B' && edge.target === 'C')).toBe(true)
  })

  it('parses quoted and plain subgraph declarations', () => {
    const text = `flowchart TB
      subgraph "User Facing"
        A[Web]
      end
      subgraph Services
        B[API]
      end
      A --> B`
    const parsed = parseFlowchartDiagram(text)

    expect(parsed.ok).toBe(true)
    if (!parsed.ok) {
      return
    }

    const subgraphNodes = parsed.data.nodes.filter((node) => node.role === 'stateGroup')
    expect(subgraphNodes.some((node) => node.label === 'User Facing')).toBe(true)
    expect(subgraphNodes.some((node) => node.label === 'Services')).toBe(true)
    expect(parsed.data.nodes.some((node) => node.id === 'A' && node.parentId === 'User_Facing')).toBe(true)
    expect(parsed.data.nodes.some((node) => node.id === 'B' && node.parentId === 'Services')).toBe(true)
  })

  it('parses multi-target links with ampersand and comma separators', () => {
    const text = `flowchart LR
      A --> B & C
      B,C --> D`
    const parsed = parseFlowchartDiagram(text)

    expect(parsed.ok).toBe(true)
    if (!parsed.ok) {
      return
    }

    expect(parsed.data.edges.some((edge) => edge.source === 'A' && edge.target === 'B')).toBe(true)
    expect(parsed.data.edges.some((edge) => edge.source === 'A' && edge.target === 'C')).toBe(true)
    expect(parsed.data.edges.some((edge) => edge.source === 'B' && edge.target === 'D')).toBe(true)
    expect(parsed.data.edges.some((edge) => edge.source === 'C' && edge.target === 'D')).toBe(true)
  })

  it('parses Mermaid v10+ node config syntax with @{ shape: ... }', () => {
    const text = `flowchart TD
      A[Gateway]@{ shape: hexagon } --> B@{ shape: cylinder, label: "Warehouse" }
      B --> C@{ shape: parallelogram }
      C --> D@{ shape: trapezoidAlt }`
    const parsed = parseFlowchartDiagram(text)

    expect(parsed.ok).toBe(true)
    if (!parsed.ok) {
      return
    }

    const a = parsed.data.nodes.find((node) => node.id === 'A')
    const b = parsed.data.nodes.find((node) => node.id === 'B')
    const c = parsed.data.nodes.find((node) => node.id === 'C')
    const d = parsed.data.nodes.find((node) => node.id === 'D')

    expect(a?.shape).toBe('hexagon')
    expect(b?.shape).toBe('cylinder')
    expect(b?.label).toBe('Warehouse')
    expect(c?.shape).toBe('parallelogram')
    expect(d?.shape).toBe('trapezoidAlt')
  })

  it('parses additional legacy flowchart shape syntaxes', () => {
    const text = `flowchart LR
      H{{Hex}}
      P[/Para/]
      PL[\\ParaAlt\\]
      T[\\Trap/]
      TA[/TrapAlt\\]
      DB[(Store)]
      S[[Subroutine]]
      H --> P --> PL --> T --> TA --> DB --> S`
    const parsed = parseFlowchartDiagram(text)

    expect(parsed.ok).toBe(true)
    if (!parsed.ok) {
      return
    }

    expect(parsed.data.nodes.some((node) => node.shape === 'hexagon')).toBe(true)
    expect(parsed.data.nodes.some((node) => node.shape === 'parallelogram')).toBe(true)
    expect(parsed.data.nodes.some((node) => node.shape === 'parallelogramAlt')).toBe(true)
    expect(parsed.data.nodes.some((node) => node.shape === 'trapezoid')).toBe(true)
    expect(parsed.data.nodes.some((node) => node.shape === 'trapezoidAlt')).toBe(true)
    expect(parsed.data.nodes.some((node) => node.shape === 'cylinder')).toBe(true)
    expect(parsed.data.nodes.some((node) => node.shape === 'subroutine')).toBe(true)
  })

  it('parses classDef styles and click metadata for nodes', () => {
    const text = `flowchart LR
      A[Landing]
      classDef highlight fill:#fef3c7,stroke:#d97706,stroke-width:3px,color:#92400e,shape:round,icon:spark
      class A highlight
      click A "https://example.com" "Open details" _blank`
    const parsed = parseFlowchartDiagram(text)

    expect(parsed.ok).toBe(true)
    if (!parsed.ok) {
      return
    }

    const nodeA = parsed.data.nodes.find((node) => node.id === 'A')
    expect(nodeA?.meta?.className).toBe('highlight')
    expect(nodeA?.meta?.fill).toBe('#fef3c7')
    expect(nodeA?.meta?.stroke).toBe('#d97706')
    expect(nodeA?.meta?.strokeWidth).toBe('3px')
    expect(nodeA?.meta?.color).toBe('#92400e')
    expect(nodeA?.shape).toBe('round')
    expect(nodeA?.meta?.icon).toBe('spark')
    expect(nodeA?.meta?.clickHref).toBe('https://example.com')
    expect(nodeA?.meta?.clickTooltip).toBe('Open details')
    expect(nodeA?.meta?.clickTarget).toBe('_blank')
  })

  it('parses click callback actions with call syntax', () => {
    const text = `flowchart LR
      A[Dashboard]
      click A call openDashboard("main") "Open dashboard"`
    const parsed = parseFlowchartDiagram(text)

    expect(parsed.ok).toBe(true)
    if (!parsed.ok) {
      return
    }

    const nodeA = parsed.data.nodes.find((node) => node.id === 'A')
    expect(nodeA?.meta?.clickAction).toBe('openDashboard')
    expect(nodeA?.meta?.clickArgs).toBe('"main"')
    expect(nodeA?.meta?.clickTooltip).toBe('Open dashboard')
  })

  it('parses linkStyle directives with inline and class-based edge styles', () => {
    const text = `flowchart LR
      A --> B
      B --> C
      classDef warm stroke:#f97316,stroke-width:4px,color:#9a3412,stroke-dasharray:7 4
      linkStyle 0 stroke:#2563eb,stroke-width:3px,color:#1e3a8a
      linkStyle 1 warm`
    const parsed = parseFlowchartDiagram(text)

    expect(parsed.ok).toBe(true)
    if (!parsed.ok) {
      return
    }

    expect(parsed.data.edges[0]?.meta?.edgeStroke).toBe('#2563eb')
    expect(parsed.data.edges[0]?.meta?.edgeStrokeWidth).toBe('3px')
    expect(parsed.data.edges[0]?.meta?.edgeLabelColor).toBe('#1e3a8a')
    expect(parsed.data.edges[1]?.meta?.edgeStroke).toBe('#f97316')
    expect(parsed.data.edges[1]?.meta?.edgeStrokeWidth).toBe('4px')
    expect(parsed.data.edges[1]?.meta?.edgeLabelColor).toBe('#9a3412')
    expect(parsed.data.edges[1]?.meta?.edgeStrokeDasharray).toBe('7 4')
  })

  it('parses subgraph direction statements', () => {
    const text = `flowchart TB
      subgraph ClusterA
        direction LR
        A --> B
      end`
    const parsed = parseFlowchartDiagram(text)

    expect(parsed.ok).toBe(true)
    if (!parsed.ok) {
      return
    }

    const cluster = parsed.data.nodes.find((node) => node.id === 'ClusterA')
    expect(cluster?.meta?.subgraphDirection).toBe('LR')
  })

  it('parses style directives with inline node styling', () => {
    const text = `flowchart TB
      A["User"]
      B["Admin"]
      C["Guest"]
      A --> B
      B --> C
      style A fill:#e8f5e9,stroke:#4caf50,stroke-width:2px,color:#1b5e20
      style B fill:#ffebee,stroke:#f44336,stroke-width:3px,color:#b71c1c
      style C fill:#e3f2fd,stroke:#2196f3,stroke-width:1px`
    const parsed = parseFlowchartDiagram(text)

    expect(parsed.ok).toBe(true)
    if (!parsed.ok) {
      return
    }

    const userNode = parsed.data.nodes.find((node) => node.id === 'A')
    const adminNode = parsed.data.nodes.find((node) => node.id === 'B')
    const guestNode = parsed.data.nodes.find((node) => node.id === 'C')

    expect(userNode?.meta?.fill).toBe('#e8f5e9')
    expect(userNode?.meta?.stroke).toBe('#4caf50')
    expect(userNode?.meta?.strokeWidth).toBe('2px')
    expect(userNode?.meta?.color).toBe('#1b5e20')

    expect(adminNode?.meta?.fill).toBe('#ffebee')
    expect(adminNode?.meta?.stroke).toBe('#f44336')
    expect(adminNode?.meta?.strokeWidth).toBe('3px')
    expect(adminNode?.meta?.color).toBe('#b71c1c')

    expect(guestNode?.meta?.fill).toBe('#e3f2fd')
    expect(guestNode?.meta?.stroke).toBe('#2196f3')
    expect(guestNode?.meta?.strokeWidth).toBe('1px')
  })

  it('parses enterprise architecture flowchart syntax without parse warnings', () => {
    const parsed = parseFlowchartDiagram(fixture('flowchart-enterprise.mmd'))

    expect(parsed.ok).toBe(true)
    if (!parsed.ok) {
      return
    }

    expect(parsed.data.nodes.length).toBeGreaterThanOrEqual(35)
    expect(parsed.data.edges.length).toBeGreaterThanOrEqual(50)
    expect(parsed.data.warnings).toHaveLength(0)

    const decision = parsed.data.nodes.find((node) => node.id === 'DEC1')
    const retry = parsed.data.nodes.find((node) => node.id === 'RETRY1')
    const userDb = parsed.data.nodes.find((node) => node.id === 'D1')
    const payment = parsed.data.nodes.find((node) => node.id === 'S4')
    const stripe = parsed.data.nodes.find((node) => node.id === 'X1')

    expect(decision?.shape).toBe('diamond')
    expect(retry?.shape).toBe('diamond')
    expect(userDb?.shape).toBe('cylinder')
    expect(payment?.meta?.className).toBe('critical')
    expect(stripe?.meta?.className).toBe('external')
    expect(stripe?.meta?.fill).toBe('#fff3e6')
  })
})

describe('sequence processor', () => {
  it('parses participants, messages, and control blocks', () => {
    const parsed = parseSequenceDiagram(fixture('sequence.mmd'))

    expect(parsed.ok).toBe(true)
    if (!parsed.ok) {
      return
    }

    expect(parsed.data.direction).toBe('LR')
    expect(parsed.data.nodes.length).toBeGreaterThanOrEqual(8)
    expect(parsed.data.edges.some((edge) => edge.label === 'Request data')).toBe(true)
    expect(parsed.data.warnings.length).toBe(0)
  })

  it('uses only the message body as the visible label', () => {
    const parsed = parseSequenceDiagram(`sequenceDiagram
participant U as User
participant API as Backend API
U->>API: Request chart
API->>API: Validate cache
API-->>U: Response with nodes`)

    expect(parsed.ok).toBe(true)
    if (!parsed.ok) {
      return
    }

    const messageLabels = parsed.data.nodes
      .filter((node) => node.meta?.kind === 'message')
      .map((node) => node.label)

    expect(messageLabels).toContain('Request chart')
    expect(messageLabels).toContain('Validate cache')
    expect(messageLabels).toContain('Response with nodes')
    expect(messageLabels.some((label) => label.includes('U->>API'))).toBe(false)
    expect(messageLabels.some((label) => label.includes('API->>API'))).toBe(false)
  })

  it('parses sequence notes and keeps them in the timeline', () => {
    const parsed = parseSequenceDiagram(fixture('sequence-notes.mmd'))

    expect(parsed.ok).toBe(true)
    if (!parsed.ok) {
      return
    }

    expect(parsed.data.nodes.some((node) => node.meta?.kind === 'note')).toBe(true)
    expect(parsed.data.nodes.some((node) => node.meta?.placement === 'over')).toBe(true)
    expect(parsed.data.nodes.some((node) => node.meta?.placement === 'right of')).toBe(true)
    expect(parsed.data.nodes.some((node) => node.label.includes('across multiple lines'))).toBe(true)
    expect(parsed.data.warnings.length).toBe(0)
  })

  it('parses rect blocks as sequence control regions', () => {
    const parsed = parseSequenceDiagram(fixture('sequence-rect.mmd'))

    expect(parsed.ok).toBe(true)
    if (!parsed.ok) {
      return
    }

    expect(parsed.data.nodes.some((node) => node.meta?.kind === 'block' && node.meta?.blockType === 'rect')).toBe(true)
    expect(parsed.data.warnings.length).toBe(0)
  })

  it('parses self messages for sequence participants', () => {
    const parsed = parseSequenceDiagram(fixture('sequence-self.mmd'))

    expect(parsed.ok).toBe(true)
    if (!parsed.ok) {
      return
    }

    expect(parsed.data.nodes.some((node) => node.meta?.kind === 'message' && node.meta?.source === 'API' && node.meta?.target === 'API')).toBe(true)
    expect(parsed.data.warnings.length).toBe(0)
  })

  it('parses explicit activate/deactivate controls', () => {
    const parsed = parseSequenceDiagram(fixture('sequence-activate.mmd'))

    expect(parsed.ok).toBe(true)
    if (!parsed.ok) {
      return
    }

    expect(parsed.data.nodes.some((node) => node.meta?.kind === 'activationControl' && node.meta?.activationAction === 'activate')).toBe(true)
    expect(parsed.data.nodes.some((node) => node.meta?.kind === 'activationControl' && node.meta?.activationAction === 'deactivate')).toBe(true)
    expect(parsed.data.warnings.length).toBe(0)
  })

  it('parses terminating sequence operators', () => {
    const parsed = parseSequenceDiagram(fixture('sequence-terminate.mmd'))

    expect(parsed.ok).toBe(true)
    if (!parsed.ok) {
      return
    }

    expect(parsed.data.nodes.some((node) => node.meta?.kind === 'message' && node.meta?.direction === '-x')).toBe(true)
    expect(parsed.data.nodes.some((node) => node.meta?.kind === 'message' && node.meta?.direction === '--x')).toBe(true)
    expect(parsed.data.warnings.length).toBe(0)
  })

  it('parses sequence autonumber and assigns message indices', () => {
    const parsed = parseSequenceDiagram(fixture('sequence-autonumber.mmd'))

    expect(parsed.ok).toBe(true)
    if (!parsed.ok) {
      return
    }

    const autoIndices = parsed.data.nodes
      .filter((node) => node.meta?.kind === 'message')
      .map((node) => Number(node.meta?.autoIndex))
      .filter((value) => Number.isFinite(value))

    expect(autoIndices.length).toBeGreaterThanOrEqual(3)
    expect(autoIndices[0]).toBe(1)
    expect(autoIndices[1]).toBe(2)
    expect(autoIndices[2]).toBe(3)
    expect(parsed.data.warnings.length).toBe(0)
  })

  it('parses break and critical sequence blocks', () => {
    const parsed = parseSequenceDiagram(fixture('sequence-critical.mmd'))

    expect(parsed.ok).toBe(true)
    if (!parsed.ok) {
      return
    }

    expect(parsed.data.nodes.some((node) => node.meta?.kind === 'block' && node.meta?.blockType === 'critical')).toBe(true)
    expect(parsed.data.nodes.some((node) => node.meta?.kind === 'block' && node.meta?.blockType === 'break')).toBe(true)
    expect(parsed.data.warnings.length).toBe(0)
  })

  it('parses critical option branches', () => {
    const parsed = parseSequenceDiagram(fixture('sequence-critical-option.mmd'))

    expect(parsed.ok).toBe(true)
    if (!parsed.ok) {
      return
    }

    expect(parsed.data.nodes.some((node) => node.meta?.kind === 'block' && node.meta?.blockType === 'critical')).toBe(true)
    expect(parsed.data.nodes.some((node) => node.meta?.kind === 'branch' && node.meta?.branchType === 'option')).toBe(true)
    expect(parsed.data.warnings.length).toBe(0)
  })

  it('parses participant lifecycle create/destroy controls', () => {
    const parsed = parseSequenceDiagram(fixture('sequence-lifecycle.mmd'))

    expect(parsed.ok).toBe(true)
    if (!parsed.ok) {
      return
    }

    expect(parsed.data.nodes.some((node) => node.meta?.kind === 'participantLifecycle' && node.meta?.lifecycleAction === 'create')).toBe(true)
    expect(parsed.data.nodes.some((node) => node.meta?.kind === 'participantLifecycle' && node.meta?.lifecycleAction === 'destroy')).toBe(true)
    expect(parsed.data.nodes.some((node) => node.id === 'W' && node.label === 'Worker')).toBe(true)
    expect(parsed.data.warnings.length).toBe(0)
  })

  it('parses sequence participant box group labels', () => {
    const parsed = parseSequenceDiagram(fixture('sequence-box.mmd'))

    expect(parsed.ok).toBe(true)
    if (!parsed.ok) {
      return
    }

    expect(parsed.data.nodes.some((node) => node.id === 'U' && node.meta?.boxLabel === 'Client Side')).toBe(true)
    expect(parsed.data.nodes.some((node) => node.id === 'UI' && node.meta?.boxLabel === 'Client Side')).toBe(true)
    expect(parsed.data.nodes.some((node) => node.id === 'API' && node.meta?.boxLabel === 'Server Side')).toBe(true)
    expect(parsed.data.warnings.length).toBe(0)
  })

  it('parses a sequence kitchen sink fixture', () => {
    const parsed = parseSequenceDiagram(fixture('sequence-kitchen-sink.mmd'))

    expect(parsed.ok).toBe(true)
    if (!parsed.ok) {
      return
    }

    expect(parsed.data.nodes.some((node) => node.meta?.autoIndex === 1)).toBe(true)
    expect(parsed.data.nodes.some((node) => node.meta?.kind === 'note')).toBe(true)
    expect(parsed.data.nodes.some((node) => node.meta?.kind === 'block' && node.meta?.blockType === 'critical')).toBe(true)
    expect(parsed.data.nodes.some((node) => node.meta?.kind === 'branch' && node.meta?.branchType === 'option')).toBe(true)
    expect(parsed.data.nodes.some((node) => node.meta?.kind === 'activationControl' && node.meta?.activationAction === 'activate')).toBe(true)
    expect(parsed.data.nodes.some((node) => node.meta?.kind === 'participantLifecycle' && node.meta?.lifecycleAction === 'create')).toBe(true)
    expect(parsed.data.nodes.some((node) => node.meta?.kind === 'participantLifecycle' && node.meta?.lifecycleAction === 'destroy')).toBe(true)
    expect(parsed.data.nodes.some((node) => node.meta?.direction === '-x')).toBe(true)
    expect(parsed.data.warnings.length).toBe(0)
  })

  it('emits warnings for malformed control blocks', () => {
    const parsed = parseSequenceDiagram(fixture('sequence-malformed.mmd'))

    expect(parsed.ok).toBe(true)
    if (!parsed.ok) {
      return
    }

    expect(parsed.data.warnings.some((warning) => warning.includes('unexpected else'))).toBe(true)
    expect(parsed.data.warnings.some((warning) => warning.includes('unexpected and'))).toBe(true)
    expect(parsed.data.warnings.some((warning) => warning.includes('unexpected end'))).toBe(true)
  })
})

describe('state processor', () => {
  it('supports nested state blocks with scoped start/end nodes', () => {
    const parsed = parseStateDiagram(fixture('state.mmd'))

    expect(parsed.ok).toBe(true)
    if (!parsed.ok) {
      return
    }

    expect(parsed.data.nodes.some((node) => node.id.includes('Processing__Queue'))).toBe(true)
    expect(parsed.data.nodes.some((node) => node.id.startsWith('start_end__Processing'))).toBe(true)
    expect(parsed.data.edges.length).toBeGreaterThanOrEqual(5)
  })

  it('emits warnings for malformed nested blocks', () => {
    const parsed = parseStateDiagram(fixture('state-malformed.mmd'))

    expect(parsed.ok).toBe(true)
    if (!parsed.ok) {
      return
    }

    expect(parsed.data.warnings.some((warning) => warning.includes('unmatched closing brace'))).toBe(true)
    expect(parsed.data.warnings.some((warning) => warning.includes('malformed transition'))).toBe(true)
  })
})

describe('class processor', () => {
  it('parses inheritance and multiplicity relations', () => {
    const parsed = parseClassDiagram(fixture('class.mmd'))

    expect(parsed.ok).toBe(true)
    if (!parsed.ok) {
      return
    }

    expect(parsed.data.nodes.some((node) => node.id === 'Animal')).toBe(true)
    expect(parsed.data.nodes.some((node) => node.id === 'Dog')).toBe(true)
    expect(parsed.data.edges.some((edge) => edge.label === 'owns')).toBe(true)
    expect(parsed.data.edges.length).toBeGreaterThanOrEqual(3)
  })

  it('emits warnings for unsupported class statements', () => {
    const parsed = parseClassDiagram(fixture('class-malformed.mmd'))

    expect(parsed.ok).toBe(true)
    if (!parsed.ok) {
      return
    }

    expect(parsed.data.warnings.some((warning) => warning.includes('unsupported class statement'))).toBe(true)
    expect(parsed.data.warnings.some((warning) => warning.includes('malformed class relation'))).toBe(true)
  })
})

describe('ER processor', () => {
  it('parses entity relations and dotted relation style', () => {
    const parsed = parseErDiagram(fixture('er.mmd'))

    expect(parsed.ok).toBe(true)
    if (!parsed.ok) {
      return
    }

    expect(parsed.data.nodes.some((node) => node.id === 'CUSTOMER')).toBe(true)
    expect(parsed.data.edges.some((edge) => edge.style === 'dotted')).toBe(true)
    expect(parsed.data.edges.some((edge) => edge.label === 'contains')).toBe(true)
  })

  it('emits warnings for malformed ER statements', () => {
    const parsed = parseErDiagram(fixture('er-malformed.mmd'))

    expect(parsed.ok).toBe(true)
    if (!parsed.ok) {
      return
    }

    expect(parsed.data.warnings.some((warning) => warning.includes('unsupported ER statement'))).toBe(true)
    expect(parsed.data.edges.some((edge) => edge.label === 'appears_in')).toBe(true)
  })
})

describe('gantt processor', () => {
  it('parses tasks, sections, and dependencies', () => {
    const parsed = parseGanttDiagram(fixture('gantt-basic.mmd'))

    expect(parsed.ok).toBe(true)
    if (!parsed.ok) {
      return
    }

    expect(parsed.data.nodes.length).toBeGreaterThan(0)
    const taskNodes = parsed.data.nodes.filter((node) => node.role === 'event')
    expect(taskNodes.length).toBeGreaterThanOrEqual(6)
    expect(parsed.data.edges.length).toBeGreaterThan(0)
  })

  it('correctly identifies critical, active, done, and milestone tasks', () => {
    const parsed = parseGanttDiagram(fixture('gantt-basic.mmd'))

    expect(parsed.ok).toBe(true)
    if (!parsed.ok) {
      return
    }

    const taskNodes = parsed.data.nodes.filter((node) => node.role === 'event')
    expect(taskNodes.some((node) => node.meta?.critical === true)).toBe(true)
    expect(taskNodes.some((node) => node.meta?.active === true)).toBe(true)
    expect(taskNodes.some((node) => node.meta?.done === true)).toBe(true)
    expect(taskNodes.some((node) => node.meta?.milestone === true)).toBe(true)
  })

  it('parses task dates, durations, and units', () => {
    const parsed = parseGanttDiagram(fixture('gantt-basic.mmd'))

    expect(parsed.ok).toBe(true)
    if (!parsed.ok) {
      return
    }

    const taskNodes = parsed.data.nodes.filter((node) => node.role === 'event')
    expect(taskNodes.some((node) => node.meta?.duration && Number(node.meta.duration) > 0)).toBe(true)
    expect(taskNodes.some((node) => node.meta?.startDate)).toBe(true)
    expect(taskNodes.some((node) => node.meta?.durationUnit === 'w')).toBe(true)
  })

  it('includes section information in parent nodes', () => {
    const parsed = parseGanttDiagram(fixture('gantt-basic.mmd'))

    expect(parsed.ok).toBe(true)
    if (!parsed.ok) {
      return
    }

    const sectionNodes = parsed.data.nodes.filter((node) => node.role === 'stateGroup')
    expect(sectionNodes.length).toBeGreaterThanOrEqual(2)
    expect(sectionNodes.some((node) => node.label === 'Development')).toBe(true)
    expect(sectionNodes.some((node) => node.label === 'Testing')).toBe(true)
  })

  it('emits warnings for malformed gantt tokens and unknown dependencies', () => {
    const parsed = parseGanttDiagram(fixture('gantt-malformed.mmd'))

    expect(parsed.ok).toBe(true)
    if (!parsed.ok) {
      return
    }

    expect(parsed.data.warnings.some((warning) => warning.includes('missing or invalid start date'))).toBe(true)
    expect(parsed.data.warnings.some((warning) => warning.includes('missing duration'))).toBe(true)
    expect(parsed.data.warnings.some((warning) => warning.includes('unknown task'))).toBe(true)
  })
})

describe('block and packet processors', () => {
  it('parses block-beta content through the shared registry', () => {
    const parsed = parseByDiagramType(`block-beta
      A[Start]
      B[Middle]
      C[End]`, 'block')

    expect(parsed.ok).toBe(true)
    if (!parsed.ok) {
      return
    }

    expect(parsed.data.nodes.length).toBeGreaterThan(0)
    expect(parsed.data.edges.length).toBeGreaterThanOrEqual(0)
  })

  it('parses packet-beta content through the shared registry', () => {
    const parsed = parseByDiagramType(`packet-beta
      A[Ingress]
      B[Processing]
      C[Egress]`, 'packet')

    expect(parsed.ok).toBe(true)
    if (!parsed.ok) {
      return
    }

    expect(parsed.data.nodes.length).toBeGreaterThan(0)
    expect(parsed.data.edges.length).toBeGreaterThanOrEqual(0)
  })
})

describe('requirement processor', () => {
  it('parses requirement blocks and relations', () => {
    const parsed = parseByDiagramType(fixture('syntax/requirementdiagram-advanced.mmd'), 'requirementDiagram')

    expect(parsed.ok).toBe(true)
    if (!parsed.ok) {
      return
    }

    const requirementNodes = parsed.data.nodes.filter((node) => node.id !== 'root')
    expect(requirementNodes.length).toBeGreaterThanOrEqual(2)
    expect(requirementNodes.some((node) => node.id === 'r1' && node.label.toLowerCase().includes('alpha'))).toBe(true)
    expect(parsed.data.edges.some((edge) => edge.label?.includes('contains'))).toBe(true)
  })
})

describe('xychart processor', () => {
  it('parses axes and series points', () => {
    const parsed = parseByDiagramType(fixture('syntax/xychart-advanced.mmd'), 'xychart')

    expect(parsed.ok).toBe(true)
    if (!parsed.ok) {
      return
    }

    expect(parsed.data.nodes.some((node) => node.id === 'root' && node.label === 'Traffic')).toBe(true)
    expect(parsed.data.nodes.some((node) => node.label === 'Mon')).toBe(true)
    expect(parsed.data.edges.length).toBeGreaterThan(0)
  })
})

describe('kanban processor', () => {
  it('parses kanban columns into board lanes', () => {
    const parsed = parseByDiagramType(fixture('syntax/kanban-basic.mmd'), 'kanban')

    expect(parsed.ok).toBe(true)
    if (!parsed.ok) {
      return
    }

    expect(parsed.data.nodes.some((node) => node.id === 'backlog' && node.label === 'Backlog')).toBe(true)
    expect(parsed.data.nodes.some((node) => node.id === 'done' && node.label === 'Done')).toBe(true)
  })
})

describe('architecture processor', () => {
  it('parses architecture groups and services', () => {
    const parsed = parseByDiagramType(fixture('syntax/architecture-advanced.mmd'), 'architecture')

    expect(parsed.ok).toBe(true)
    if (!parsed.ok) {
      return
    }

    expect(parsed.data.nodes.some((node) => node.id === 'cloud' && node.role === 'stateGroup')).toBe(true)
    expect(parsed.data.nodes.some((node) => node.id === 'web' && node.parentId === 'cloud')).toBe(true)
    expect(parsed.data.edges.length).toBeGreaterThan(0)
  })
})
