import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { parseClassDiagram } from '../src/diagram/processors/classProcessor'
import { parseErDiagram } from '../src/diagram/processors/erProcessor'
import { parseSequenceDiagram } from '../src/diagram/processors/sequenceProcessor'
import { parseStateDiagram } from '../src/diagram/processors/stateProcessor'

function fixture(name: string) {
  return readFileSync(join(process.cwd(), 'tests', 'fixtures', name), 'utf8')
}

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
