export type ParsedDirectives = {
  classDefs: Array<{ name: string; raw: string }>
  classAssignments: Array<{ nodes: string[]; className: string }>
  styles: Array<{ target: string; raw: string }>
  linkStyles: Array<{ selector: string; raw: string }>
  clicks: Array<{ nodeId: string; action: string }>
  subgraphDirections: Array<{ groupId: string; direction: string }>
  initBlocks: string[]
  warnings: string[]
}

export function parseCommonDirectives(text: string): ParsedDirectives {
  const result: ParsedDirectives = {
    classDefs: [],
    classAssignments: [],
    styles: [],
    linkStyles: [],
    clicks: [],
    subgraphDirections: [],
    initBlocks: [],
    warnings: [],
  }

  const lines = text.replace(/\r/g, '').split('\n')
  let currentSubgraph = ''

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index].trim()
    if (!line || line.startsWith('%%')) {
      continue
    }

    if (line.startsWith('%%{') || line.startsWith('---')) {
      result.initBlocks.push(line)
      continue
    }

    const subgraphMatch = line.match(/^subgraph\s+([A-Za-z0-9_:-]+)/i)
    if (subgraphMatch) {
      currentSubgraph = subgraphMatch[1]
      continue
    }

    if (/^end$/i.test(line)) {
      currentSubgraph = ''
      continue
    }

    const directionMatch = line.match(/^direction\s+(TB|LR|RL|BT)$/i)
    if (directionMatch && currentSubgraph) {
      result.subgraphDirections.push({ groupId: currentSubgraph, direction: directionMatch[1].toUpperCase() })
      continue
    }

    const classDefMatch = line.match(/^classDef\s+([A-Za-z0-9_-]+)\s+(.+)$/i)
    if (classDefMatch) {
      result.classDefs.push({ name: classDefMatch[1], raw: classDefMatch[2] })
      continue
    }

    const classAssignMatch = line.match(/^class\s+(.+)\s+([A-Za-z0-9_-]+)$/i)
    if (classAssignMatch) {
      const nodes = classAssignMatch[1].split(',').map((part) => part.trim()).filter(Boolean)
      result.classAssignments.push({ nodes, className: classAssignMatch[2] })
      continue
    }

    const styleMatch = line.match(/^style\s+([A-Za-z0-9_:-]+)\s+(.+)$/i)
    if (styleMatch) {
      result.styles.push({ target: styleMatch[1], raw: styleMatch[2] })
      continue
    }

    const linkStyleMatch = line.match(/^linkStyle\s+([^\s]+)\s+(.+)$/i)
    if (linkStyleMatch) {
      result.linkStyles.push({ selector: linkStyleMatch[1], raw: linkStyleMatch[2] })
      continue
    }

    const clickMatch = line.match(/^click\s+([A-Za-z0-9_:-]+)\s+(.+)$/i)
    if (clickMatch) {
      result.clicks.push({ nodeId: clickMatch[1], action: clickMatch[2] })
      continue
    }
  }

  return result
}
