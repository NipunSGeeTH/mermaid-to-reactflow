import { parseCommonDirectives } from '../directives'
import type { ParseResult, ParsedEdge, ParsedNode } from '../types'

function createNode(id: string, label: string, extra?: Partial<ParsedNode>): ParsedNode {
  return {
    id,
    label,
    shape: 'rect',
    role: 'stateGroup',
    ...extra,
  }
}

export function parseArchitectureDiagram(text: string): ParseResult {
  const lines = text.replace(/\r/g, '').split('\n')
  const nodes = new Map<string, ParsedNode>()
  const edges: ParsedEdge[] = []
  const warnings: string[] = []
  const directives = parseCommonDirectives(text)

  nodes.set('root', createNode('root', 'Architecture diagram'))

  let seenArchitecture = false

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index].trim()

    if (!line || line.startsWith('%%')) {
      continue
    }

    if (/^architecture-beta$/i.test(line)) {
      seenArchitecture = true
      continue
    }

    const groupMatch = line.match(/^group\s+([A-Za-z0-9_-]+)\(([^)]+)\)\[(.+)\]$/i)
    if (groupMatch) {
      const groupId = groupMatch[1]
      const groupKind = groupMatch[2]
      const groupLabel = groupMatch[3].trim()
      nodes.set(
        groupId,
        createNode(groupId, groupLabel, {
          meta: {
            architectureType: 'group',
            architectureKind: groupKind,
          },
        }),
      )
      edges.push({
        id: `edge-root-${groupId}`,
        source: 'root',
        target: groupId,
        style: 'solid',
        meta: {
          architectureType: 'group',
        },
      })
      continue
    }

    const serviceMatch = line.match(/^service\s+([A-Za-z0-9_-]+)\(([^)]+)\)\[(.+)\](?:\s+in\s+([A-Za-z0-9_-]+))?$/i)
    if (serviceMatch) {
      const serviceId = serviceMatch[1]
      const serviceKind = serviceMatch[2]
      const serviceLabel = serviceMatch[3].trim()
      const parentId = serviceMatch[4]

      nodes.set(
        serviceId,
        createNode(serviceId, serviceLabel, {
          parentId: parentId || undefined,
          meta: {
            architectureType: 'service',
            architectureKind: serviceKind,
            architectureGroup: parentId,
          },
        }),
      )
      edges.push({
        id: `edge-${parentId || 'root'}-${serviceId}`,
        source: parentId || 'root',
        target: serviceId,
        style: 'solid',
        meta: {
          architectureType: 'service',
          architectureKind: serviceKind,
        },
      })
      continue
    }

    const clickMatch = line.match(/^click\s+([A-Za-z0-9_-]+)\s+"([^"]+)"(?:\s+"([^"]+)")?/i)
    if (clickMatch) {
      const nodeId = clickMatch[1]
      const node = nodes.get(nodeId)
      if (!node) {
        warnings.push(`Skipped click action for unknown architecture node: ${nodeId}`)
        continue
      }

      nodes.set(nodeId, {
        ...node,
        meta: {
          ...(node.meta || {}),
          clickHref: clickMatch[2],
          clickTooltip: clickMatch[3],
        },
      })
      continue
    }

    warnings.push(`Skipped unsupported architecture statement at line ${index + 1}: ${line}`)
  }

  if (
    directives.clicks.length > 0 ||
    directives.classDefs.length > 0 ||
    directives.classAssignments.length > 0 ||
    directives.styles.length > 0 ||
    directives.linkStyles.length > 0 ||
    directives.initBlocks.length > 0
  ) {
    warnings.push(
      `Directives extracted: classDef=${directives.classDefs.length}, class=${directives.classAssignments.length}, style=${directives.styles.length}, linkStyle=${directives.linkStyles.length}, click=${directives.clicks.length}`,
    )
  }

  if (!seenArchitecture) {
    warnings.push('Architecture header not found.')
  }

  return {
    ok: true,
    data: {
      direction: 'TB',
      nodes: Array.from(nodes.values()),
      edges,
      warnings,
    },
  }
}
