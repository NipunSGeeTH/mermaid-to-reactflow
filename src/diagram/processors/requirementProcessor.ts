import { parseCommonDirectives } from '../directives'
import type { ParseResult, ParsedEdge, ParsedNode } from '../types'

function createNode(id: string, label: string, extra?: Partial<ParsedNode>): ParsedNode {
  return {
    id,
    label,
    shape: 'rect',
    role: 'entity',
    ...extra,
  }
}

function parseKeyValueBlock(raw: string): Record<string, string> {
  const values: Record<string, string> = {}
  const pattern = /(id|text|risk|verifymethod)\s*:\s*([^:]+?)(?=\s+(?:id|text|risk|verifymethod)\s*:|$)/gi
  let match: RegExpExecArray | null

  while ((match = pattern.exec(raw)) !== null) {
    values[match[1].toLowerCase()] = match[2].trim()
  }

  return values
}

export function parseRequirementDiagram(text: string): ParseResult {
  const lines = text.replace(/\r/g, '').split('\n')
  const nodes = new Map<string, ParsedNode>()
  const edges: ParsedEdge[] = []
  const warnings: string[] = []
  const directives = parseCommonDirectives(text)

  nodes.set('root', createNode('root', 'Requirement diagram', { role: 'stateGroup' }))

  let currentRequirementId: string | null = null
  let currentRequirementBody = ''
  let seenRequirement = false

  const finalizeRequirement = () => {
    if (!currentRequirementId) {
      return
    }

    const parsed = parseKeyValueBlock(currentRequirementBody)
    const requirementLabel = parsed.text || parsed.id || currentRequirementId
    nodes.set(currentRequirementId, createNode(currentRequirementId, requirementLabel, {
      meta: {
        requirementId: parsed.id,
        requirementRisk: parsed.risk,
        requirementVerifyMethod: parsed.verifymethod,
      },
    }))
    edges.push({
      id: `edge-root-${currentRequirementId}`,
      source: 'root',
      target: currentRequirementId,
      style: 'dotted',
      meta: {
        relation: 'contains',
      },
    })

    currentRequirementId = null
    currentRequirementBody = ''
  }

  for (let index = 0; index < lines.length; index += 1) {
    const rawLine = lines[index]
    const line = rawLine.trim()

    if (!line || line.startsWith('%%')) {
      continue
    }

    if (/^requirementdiagram$/i.test(line)) {
      continue
    }

    if (currentRequirementId) {
      currentRequirementBody += ` ${line}`
      if (line.includes('}')) {
        currentRequirementBody = currentRequirementBody.replace(/}\s*$/, '')
        finalizeRequirement()
      }
      continue
    }

    const inlineRequirement = line.match(/^requirement\s+([A-Za-z0-9_-]+)\s*\{(.+)\}$/i)
    if (inlineRequirement) {
      currentRequirementId = inlineRequirement[1]
      currentRequirementBody = inlineRequirement[2].trim()
      finalizeRequirement()
      seenRequirement = true
      continue
    }

    const openRequirement = line.match(/^requirement\s+([A-Za-z0-9_-]+)\s*\{\s*$/i)
    if (openRequirement) {
      currentRequirementId = openRequirement[1]
      currentRequirementBody = ''
      seenRequirement = true
      continue
    }

    const relationMatch = line.match(/^([A-Za-z0-9_-]+)\s*-\s*([A-Za-z0-9_ -]+?)\s*->\s*([A-Za-z0-9_-]+)$/i)
    if (relationMatch) {
      const sourceId = relationMatch[1]
      const relationLabel = relationMatch[2].trim()
      const targetId = relationMatch[3]

      if (!nodes.has(sourceId) || !nodes.has(targetId)) {
        warnings.push(`Skipped requirement relation with unknown node: ${sourceId} -> ${targetId}`)
        continue
      }

      edges.push({
        id: `edge-${sourceId}-${targetId}-${edges.length + 1}`,
        source: sourceId,
        target: targetId,
        style: 'solid',
        label: relationLabel,
      })
      continue
    }

    warnings.push(`Skipped unsupported requirement statement at line ${index + 1}: ${line}`)
  }

  if (currentRequirementId) {
    warnings.push(`Unclosed requirement block for ${currentRequirementId}`)
  }

  if (directives.clicks.length > 0 || directives.classDefs.length > 0 || directives.classAssignments.length > 0 || directives.styles.length > 0 || directives.linkStyles.length > 0 || directives.initBlocks.length > 0) {
    warnings.push(
      `Directives extracted: classDef=${directives.classDefs.length}, class=${directives.classAssignments.length}, style=${directives.styles.length}, linkStyle=${directives.linkStyles.length}, click=${directives.clicks.length}`,
    )
  }

  for (const click of directives.clicks) {
    const node = nodes.get(click.nodeId)
    if (!node) {
      warnings.push(`Skipped click action for unknown requirement: ${click.nodeId}`)
      continue
    }

    nodes.set(click.nodeId, {
      ...node,
      meta: {
        ...(node.meta || {}),
        clickAction: click.action,
      },
    })
  }

  if (!seenRequirement && edges.length === 0) {
    warnings.push('No requirement statements were parsed.')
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
