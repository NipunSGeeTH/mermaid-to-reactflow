import type { ParseResult, ParsedFlowchart, ParsedNode, ParsedEdge, FlowDirection } from '../types'

type C4Element = { id: string; name: string; type: 'system' | 'person' | 'container' | 'component' }

export function parseC4Diagram(text: string): ParseResult {
  const lines = text.replace(/\r/g, '').split('\n')
  const nodes: ParsedNode[] = []
  const edges: ParsedEdge[] = []
  const warnings: string[] = []
  const elements = new Map<string, C4Element>()
  let elementCounter = 0
  let currentContainer = ''

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i].trim()

    if (!line || line.startsWith('%%')) {
      continue
    }

    if (/^c4diagram$/i.test(line)) {
      continue
    }

    // Parse system definition
    const systemMatch = line.match(/^system\s+(\w+)\s+"([^"]+)"/i)
    if (systemMatch) {
      const elemId = systemMatch[1]
      const elemName = systemMatch[2]
      elementCounter += 1

      elements.set(elemId, { id: elemId, name: elemName, type: 'system' })
      nodes.push({
        id: elemId,
        label: elemName,
        shape: 'rect',
        role: 'generic',
        meta: {
          c4Type: 'system',
        },
      })
      continue
    }

    // Parse person/actor definition
    const personMatch = line.match(/^person\s+(\w+)\s+"([^"]+)"/i)
    if (personMatch) {
      const elemId = personMatch[1]
      const elemName = personMatch[2]
      elementCounter += 1

      elements.set(elemId, { id: elemId, name: elemName, type: 'person' })
      nodes.push({
        id: elemId,
        label: elemName,
        shape: 'circle',
        role: 'generic',
        meta: {
          c4Type: 'person',
        },
      })
      continue
    }

    // Parse container definition
    const containerMatch = line.match(/^container\s+(\w+)\s+"([^"]+)"(\s+"([^"]*)")?/i)
    if (containerMatch) {
      const elemId = containerMatch[1]
      const elemName = containerMatch[2]
      const tech = containerMatch[4]
      elementCounter += 1

      elements.set(elemId, { id: elemId, name: elemName, type: 'container' })
      nodes.push({
        id: elemId,
        label: tech ? `${elemName}\n[${tech}]` : elemName,
        shape: 'rect',
        role: 'generic',
        parentId: currentContainer || undefined,
        meta: {
          c4Type: 'container',
          technology: tech,
        },
      })
      continue
    }

    // Parse component definition
    const componentMatch = line.match(/^component\s+(\w+)\s+"([^"]+)"(\s+"([^"]*)")?/i)
    if (componentMatch) {
      const elemId = componentMatch[1]
      const elemName = componentMatch[2]
      const tech = componentMatch[4]
      elementCounter += 1

      elements.set(elemId, { id: elemId, name: elemName, type: 'component' })
      nodes.push({
        id: elemId,
        label: tech ? `${elemName}\n[${tech}]` : elemName,
        shape: 'round',
        role: 'generic',
        parentId: currentContainer || undefined,
        meta: {
          c4Type: 'component',
          technology: tech,
        },
      })
      continue
    }

    // Parse relationship/connection
    const relMatch = line.match(/^rel(?:ationship)?\s+(\w+)\s*-+>?\s*(\w+)\s*"([^"]+)"?/i)
    if (relMatch) {
      const sourceId = relMatch[1]
      const targetId = relMatch[2]
      const description = relMatch[3] || ''

      if (elements.has(sourceId) && elements.has(targetId)) {
        edges.push({
          id: `e-${sourceId}-${targetId}`,
          source: sourceId,
          target: targetId,
          style: 'solid',
          label: description,
          meta: {
            description,
          },
        })
      } else {
        warnings.push(`Skipped relationship: ${sourceId} -> ${targetId} (unknown elements)`)
      }
      continue
    }

    // Parse boundary/group start
    const boundaryMatch = line.match(/^boundary\s+(\w+)\s+"([^"]+)"/i)
    if (boundaryMatch) {
      const boundaryId = boundaryMatch[1]
      const boundaryName = boundaryMatch[2]
      currentContainer = boundaryId

      nodes.push({
        id: boundaryId,
        label: boundaryName,
        shape: 'rect',
        role: 'stateGroup',
        meta: {
          c4Type: 'boundary',
        },
      })
      continue
    }

    // Parse boundary end
    if (/^end\s*(boundary)?$/i.test(line)) {
      currentContainer = ''
      continue
    }
  }

  const data: ParsedFlowchart = {
    direction: 'TB' as FlowDirection,
    nodes,
    edges,
    warnings,
  }

  return { ok: true, data }
}
