import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { buildReactFlowState } from '../src/diagram/layout'
import { getParticipantLifelineBounds } from '../src/diagram/sequenceParticipantLifeline'
import { parseSequenceDiagram } from '../src/diagram/processors/sequenceProcessor'

function fixture(name: string) {
  return readFileSync(join(process.cwd(), 'tests', 'fixtures', name), 'utf8')
}

describe('sequence layout lifecycle inference', () => {
  it('infers destroy lifecycle markers from terminating messages', () => {
    const parsed = parseSequenceDiagram(fixture('sequence-terminate.mmd'))
    expect(parsed.ok).toBe(true)
    if (!parsed.ok) {
      return
    }

    const layout = buildReactFlowState(parsed.data, 'sequenceDiagram')
    const participantNodes = layout.nodes.filter((node) => node.type === 'sequenceParticipantNode')

    const apiNode = participantNodes.find((node) => node.id === 'API')
    const userNode = participantNodes.find((node) => node.id === 'U')

    const apiMarkers = (apiNode?.data as { lifecycleMarkers?: Array<{ action: string }> } | undefined)?.lifecycleMarkers || []
    const userMarkers = (userNode?.data as { lifecycleMarkers?: Array<{ action: string }> } | undefined)?.lifecycleMarkers || []

    expect(apiMarkers.some((marker) => marker.action === 'destroy')).toBe(true)
    expect(userMarkers.some((marker) => marker.action === 'destroy')).toBe(true)
  })

  it('does not duplicate explicit and inferred destroy markers on same row', () => {
    const parsed = parseSequenceDiagram(fixture('sequence-lifecycle.mmd'))
    expect(parsed.ok).toBe(true)
    if (!parsed.ok) {
      return
    }

    const layout = buildReactFlowState(parsed.data, 'sequenceDiagram')
    const workerNode = layout.nodes.find((node) => node.id === 'W' && node.type === 'sequenceParticipantNode')
    const markers = (workerNode?.data as { lifecycleMarkers?: Array<{ action: string }> } | undefined)?.lifecycleMarkers || []

    expect(markers.filter((marker) => marker.action === 'destroy').length).toBe(1)
  })
})

describe('participant lifeline bounds', () => {
  it('clips lifeline to create and destroy markers', () => {
    const bounds = getParticipantLifelineBounds(
      500,
      [
        { top: 120, action: 'create' },
        { top: 360, action: 'destroy' },
      ],
      84,
    )

    expect(bounds.top).toBe(120)
    expect(bounds.bottom).toBe(360)
    expect(bounds.visible).toBe(true)
  })
})

describe('sequence box groups', () => {
  it('creates spanning group region nodes for participant boxes', () => {
    const parsed = parseSequenceDiagram(fixture('sequence-box.mmd'))
    expect(parsed.ok).toBe(true)
    if (!parsed.ok) {
      return
    }

    const { nodes } = buildReactFlowState(parsed.data, 'sequenceDiagram')
    const groupNodes = nodes.filter((node) => node.type === 'sequenceGroupNode')

    expect(groupNodes).toHaveLength(2)

    const checkoutGroup = groupNodes.find(
      (node) => (node.data as { label?: string }).label === 'Client Side',
    )
    const downstreamGroup = groupNodes.find(
      (node) => (node.data as { label?: string }).label === 'Server Side',
    )

    expect(checkoutGroup).toBeDefined()
    expect(downstreamGroup).toBeDefined()
    expect((checkoutGroup?.data as { participantCount?: number }).participantCount).toBe(2)
    expect((downstreamGroup?.data as { participantCount?: number }).participantCount).toBe(1)
    expect((checkoutGroup?.style as { width?: number }).width).toBeGreaterThan(
      (downstreamGroup?.style as { width?: number }).width ?? 0,
    )
  })

  it('matches group lane geometry for complex multi-box fixtures', () => {
    const parsed = parseSequenceDiagram(fixture('sequence-box-complex.mmd'))
    expect(parsed.ok).toBe(true)
    if (!parsed.ok) {
      return
    }

    const { nodes } = buildReactFlowState(parsed.data, 'sequenceDiagram')
    const geometry = nodes
      .filter((node) => node.type === 'sequenceGroupNode')
      .map((node) => ({
        id: node.id,
        label: (node.data as { label?: string }).label,
        participantCount: (node.data as { participantCount?: number }).participantCount,
        startIndex: (node.data as { startIndex?: number }).startIndex,
        endIndex: (node.data as { endIndex?: number }).endIndex,
        x: Math.round((node.position?.x || 0) * 100) / 100,
        y: Math.round((node.position?.y || 0) * 100) / 100,
        width: Math.round(Number((node.style as { width?: number }).width || 0) * 100) / 100,
        height: Math.round(Number((node.style as { height?: number }).height || 0) * 100) / 100,
      }))
      .sort((left, right) => String(left.label).localeCompare(String(right.label)))

    expect(geometry).toMatchSnapshot()
  })
})
