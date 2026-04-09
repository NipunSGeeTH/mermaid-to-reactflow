import type { ParsedFlowchart, ParsedNode } from './types'
import type { DiagramType } from './detectDiagramType'
import { parseCommonDirectives } from './directives'

function makeNode(id: string, label: string): ParsedNode {
  return { id, label, shape: 'rect' }
}

export function parseGenericMermaid(text: string, diagramType: DiagramType): ParsedFlowchart {
  const lines = text
    .replace(/\r/g, '')
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !line.startsWith('%%'))

  const body = lines.slice(1)
  const meaningfulBody = body.filter((line) => !line.startsWith('---'))

  const nodes: ParsedNode[] = []
  const edges: ParsedFlowchart['edges'] = []
  const directives = parseCommonDirectives(text)

  nodes.push(
    makeNode(
      'root',
      `Detected ${diagramType}. This diagram type is loaded through generic React Flow mapping.`,
    ),
  )
  nodes[0].meta = {
    directiveClassDefCount: directives.classDefs.length,
    directiveClassCount: directives.classAssignments.length,
    directiveStyleCount: directives.styles.length,
    directiveLinkStyleCount: directives.linkStyles.length,
    directiveClickCount: directives.clicks.length,
    directiveInitBlockCount: directives.initBlocks.length,
  }

  if (meaningfulBody.length === 0) {
    nodes.push(makeNode('empty', 'No additional statements found.'))
    edges.push({ id: 'edge-root-empty', source: 'root', target: 'empty', style: 'dotted' })
  } else {
    meaningfulBody.forEach((statement, index) => {
      const nodeId = `line-${index + 1}`
      const preview = statement.length > 96 ? `${statement.slice(0, 93)}...` : statement
      nodes.push(makeNode(nodeId, preview))
      edges.push({
        id: `edge-${index + 1}`,
        source: index === 0 ? 'root' : `line-${index}`,
        target: nodeId,
        style: 'solid',
      })
    })
  }

  return {
    direction: 'TB',
    nodes,
    edges,
    warnings: [
      `Diagram type ${diagramType} is currently rendered using generic mapping.`,
      'Flowchart syntax has full structural conversion; other Mermaid types are in incremental support mode.',
      `Directives extracted: classDef=${directives.classDefs.length}, class=${directives.classAssignments.length}, style=${directives.styles.length}, linkStyle=${directives.linkStyles.length}, click=${directives.clicks.length}`,
      ...directives.warnings,
    ],
  }
}
