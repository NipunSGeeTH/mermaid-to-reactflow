import { parseCommonDirectives } from '../directives'
import type { ParseResult, ParsedEdge, ParsedNode } from '../types'

function createNode(id: string, label: string, shape: ParsedNode['shape'] = 'rect'): ParsedNode {
  return { id, label, shape, role: 'generic' }
}

function extractValues(raw: string): number[] {
  return raw
    .split(',')
    .map((value) => Number(value.trim()))
    .filter((value) => Number.isFinite(value))
}

function normalizeAxisId(label: string, index: number): string {
  const sanitized = label.trim().replace(/[^A-Za-z0-9_-]+/g, '_')
  return sanitized || `axis-${index + 1}`
}

export function parseXyChartDiagram(text: string): ParseResult {
  const lines = text.replace(/\r/g, '').split('\n')
  const nodes = new Map<string, ParsedNode>()
  const edges: ParsedEdge[] = []
  const warnings: string[] = []
  const directives = parseCommonDirectives(text)

  let title = 'xychart'
  let xAxisLabels: string[] = []
  let yAxisLabel = ''
  let yAxisRange = ''
  const seriesDefinitions: Array<{ kind: 'line' | 'bar'; values: number[] }> = []

  nodes.set('root', createNode('root', title, 'round'))

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index].trim()

    if (!line || line.startsWith('%%')) {
      continue
    }

    if (/^xychart(-beta)?$/i.test(line)) {
      continue
    }

    const titleMatch = line.match(/^title\s+"([^"]+)"$/i)
    if (titleMatch) {
      title = titleMatch[1]
      nodes.set('root', createNode('root', title, 'round'))
      continue
    }

    const xAxisMatch = line.match(/^x-axis\s+\[(.+)\]$/i)
    if (xAxisMatch) {
      xAxisLabels = xAxisMatch[1].split(',').map((part) => part.trim()).filter(Boolean)
      continue
    }

    const yAxisMatch = line.match(/^y-axis\s+"([^"]+)"\s+(.+)$/i)
    if (yAxisMatch) {
      yAxisLabel = yAxisMatch[1]
      yAxisRange = yAxisMatch[2].trim()
      continue
    }

    const seriesMatch = line.match(/^(line|bar)\s+\[(.+)\]$/i)
    if (seriesMatch) {
      seriesDefinitions.push({
        kind: seriesMatch[1].toLowerCase() as 'line' | 'bar',
        values: extractValues(seriesMatch[2]),
      })
      continue
    }

    warnings.push(`Skipped unsupported xychart statement at line ${index + 1}: ${line}`)
  }

  const axisNodeIds: string[] = []
  xAxisLabels.forEach((label, index) => {
    const axisId = normalizeAxisId(label, index)
    axisNodeIds.push(axisId)
    nodes.set(axisId, createNode(axisId, label, 'rect'))
    edges.push({
      id: `edge-root-${axisId}`,
      source: 'root',
      target: axisId,
      style: 'dotted',
      meta: {
        axisLabel: 'x-axis',
      },
    })
  })

  seriesDefinitions.forEach((series, seriesIndex) => {
    const seriesId = `${series.kind}-${seriesIndex + 1}`
    nodes.set(seriesId, createNode(seriesId, series.kind === 'line' ? `Line series ${seriesIndex + 1}` : `Bar series ${seriesIndex + 1}`, series.kind === 'line' ? 'round' : 'rect'))
    edges.push({
      id: `edge-root-${seriesId}`,
      source: 'root',
      target: seriesId,
      style: 'solid',
      meta: {
        seriesKind: series.kind,
      },
    })

    series.values.forEach((value, pointIndex) => {
      const axisId = axisNodeIds[pointIndex] || `axis-${pointIndex + 1}`
      if (!nodes.has(axisId)) {
        const fallbackLabel = xAxisLabels[pointIndex] || `Point ${pointIndex + 1}`
        nodes.set(axisId, createNode(axisId, fallbackLabel, 'rect'))
      }

      edges.push({
        id: `edge-${seriesId}-${axisId}`,
        source: seriesId,
        target: axisId,
        style: 'solid',
        meta: {
          seriesKind: series.kind,
          value,
          pointIndex,
        },
      })
    })
  })

  if (directives.clicks.length > 0 || directives.classDefs.length > 0 || directives.classAssignments.length > 0 || directives.styles.length > 0 || directives.linkStyles.length > 0 || directives.initBlocks.length > 0) {
    warnings.push(
      `Directives extracted: classDef=${directives.classDefs.length}, class=${directives.classAssignments.length}, style=${directives.styles.length}, linkStyle=${directives.linkStyles.length}, click=${directives.clicks.length}`,
    )
  }

  for (const click of directives.clicks) {
    const node = nodes.get(click.nodeId)
    if (!node) {
      warnings.push(`Skipped click action for unknown xychart item: ${click.nodeId}`)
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

  if (!titleMatchExists(lines) && seriesDefinitions.length === 0) {
    warnings.push('No xychart series statements were parsed.')
  }

  return {
    ok: true,
    data: {
      direction: 'TB',
      nodes: Array.from(nodes.values()),
      edges,
      warnings: [
        ...warnings,
        yAxisLabel ? `y-axis parsed: ${yAxisLabel} ${yAxisRange}` : 'y-axis parsed: none',
      ],
    },
  }
}

function titleMatchExists(lines: string[]): boolean {
  return lines.some((line) => /^title\s+"[^"]+"$/i.test(line.trim()))
}
