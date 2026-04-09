import type { ParseResult, ParsedFlowchart, ParsedNode, ParsedEdge, FlowDirection } from '../types'

export function parseTimelineDiagram(text: string): ParseResult {
  const lines = text.replace(/\r/g, '').split('\n')
  const nodes: ParsedNode[] = []
  const edges: ParsedEdge[] = []
  const warnings: string[] = []
  let currentSection = ''
  let sectionIndex = 0

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i].trim()

    if (!line || line.startsWith('%%')) {
      continue
    }

    if (/^timeline$/i.test(line)) {
      continue
    }

    // Parse section headers
    const sectionMatch = line.match(/^\s*section\s+(.+)$/i)
    if (sectionMatch) {
      currentSection = sectionMatch[1].trim()
      sectionIndex += 1

      // Add section as a group node
      nodes.push({
        id: `section-${sectionIndex}`,
        label: currentSection,
        shape: 'rect',
        role: 'stateGroup',
      })
      continue
    }

    // Parse events: "event_name : date_or_milestone"
    const eventMatch = line.match(/^([^:]+)\s*:\s*(.+)$/)
    if (eventMatch && currentSection) {
      const eventName = eventMatch[1].trim()
      const eventDate = eventMatch[2].trim()
      const eventId = `event-${sectionIndex}-${nodes.length}`

      nodes.push({
        id: eventId,
        label: `${eventName}\n${eventDate}`,
        shape: 'rect',
        role: 'generic',
        parentId: `section-${sectionIndex}`,
        meta: {
          eventDate,
        },
      })

      // Connect to previous event in section
      const prevEvents = nodes.filter((n) => n.parentId === `section-${sectionIndex}` && n.role === 'generic')
      if (prevEvents.length > 1) {
        edges.push({
          id: `e-${prevEvents[prevEvents.length - 2]!.id}-${eventId}`,
          source: prevEvents[prevEvents.length - 2]!.id,
          target: eventId,
          style: 'solid',
        })
      }
      continue
    }

    if (line && !line.startsWith('timeline') && currentSection === '') {
      warnings.push(`Skipped line outside section: ${line}`)
    }
  }

  const data: ParsedFlowchart = {
    direction: 'LR' as FlowDirection,
    nodes,
    edges,
    warnings,
  }

  return { ok: true, data }
}
