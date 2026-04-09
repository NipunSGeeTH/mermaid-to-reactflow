import type { ParseResult, ParsedEdge, ParsedNode } from '../types'

const MESSAGE_OPERATORS = ['-->>', '->>', '-->', '->', '-x', '--x'] as const

type BlockType = 'alt' | 'opt' | 'loop' | 'par' | 'rect' | 'break' | 'critical'

type BlockStackEntry = {
  id: string
  type: BlockType
}

type NotePlacement = 'over' | 'right of' | 'left of'

type ActiveNote = {
  id: string
  placement: NotePlacement
  anchors: string[]
  lines: string[]
}

function getId(raw: string) {
  return raw.trim().split(/\s+/)[0]
}

function addNode(
  map: Map<string, ParsedNode>,
  id: string,
  label?: string,
  meta?: ParsedNode['meta'],
) {
  if (!id) {
    return
  }

  const existing = map.get(id)
  const mergedMeta = {
    ...(existing?.meta || {}),
    ...(meta || {}),
  }
  map.set(id, {
    id,
    label: label || existing?.label || id,
    shape: 'rect',
    role: existing?.role || 'participant',
    meta: Object.keys(mergedMeta).length > 0 ? mergedMeta : undefined,
  })
}

function findMessageOperator(line: string) {
  let best: { op: string; index: number } | null = null
  for (const op of MESSAGE_OPERATORS) {
    const index = line.indexOf(op)
    if (index === -1) {
      continue
    }

    if (!best || index < best.index) {
      best = { op, index }
    }
  }

  return best
}

function createEventNode(
  nodes: Map<string, ParsedNode>,
  label: string,
  index: number,
  meta?: ParsedNode['meta'],
) {
  const id = `event_${index}`
  nodes.set(id, {
    id,
    label,
    shape: 'stadium',
    role: 'event',
    meta,
  })
  return id
}

function parseBlockStart(line: string) {
  const match = line.match(/^(alt|opt|loop|par|rect|break|critical)\b\s*(.*)$/i)
  if (!match) {
    return null
  }

  return {
    type: match[1].toLowerCase() as BlockType,
    title: match[2]?.trim() || '',
  }
}

function parseNoteStatement(line: string) {
  const match = line.match(/^note\s+(over|right of|left of)\s+(.+?)(?:\s*:\s*(.+))?$/i)
  if (!match) {
    return null
  }

  return {
    placement: match[1].toLowerCase() as NotePlacement,
    anchors: match[2]
      .split(',')
      .map((part) => getId(part))
      .filter(Boolean),
    text: match[3]?.trim() || '',
  }
}

function parseActivationControl(line: string) {
  const match = line.match(/^(activate|deactivate)\s+([^\s]+)(?:\s+.*)?$/i)
  if (!match) {
    return null
  }

  return {
    action: match[1].toLowerCase() as 'activate' | 'deactivate',
    participant: getId(match[2]),
  }
}

function parseParticipantLifecycle(line: string) {
  const createMatch = line.match(/^(create)\s+(participant|actor)\s+([^\s]+)(?:\s+as\s+(.+))?$/i)
  if (createMatch) {
    return {
      action: 'create' as const,
      participant: getId(createMatch[3]),
      label: createMatch[4]?.trim(),
    }
  }

  const destroyMatch = line.match(/^(destroy)\s+(?:(participant|actor)\s+)?([^\s]+)(?:\s+.*)?$/i)
  if (destroyMatch) {
    return {
      action: 'destroy' as const,
      participant: getId(destroyMatch[3]),
      label: undefined,
    }
  }

  return null
}

export function parseSequenceDiagram(text: string): ParseResult {
  const lines = text.replace(/\r/g, '').split('\n')
  const nodes = new Map<string, ParsedNode>()
  const edges: ParsedEdge[] = []
  const warnings: string[] = []
  const blockStack: BlockStackEntry[] = []
  const boxStack: string[] = []
  let autoNumberEnabled = false
  let autoNumberCounter = 0
  let activeNote: ActiveNote | null = null
  let eventCounter = 0
  let previousEventNodeId: string | null = null

  function linkToTimeline(nodeId: string, style: ParsedEdge['style']) {
    if (!previousEventNodeId) {
      previousEventNodeId = nodeId
      return
    }

    edges.push({
      id: `seq-flow-${previousEventNodeId}-${nodeId}-${edges.length + 1}`,
      source: previousEventNodeId,
      target: nodeId,
      style,
      meta: {
        sequenceKind: 'timeline',
      },
    })
    previousEventNodeId = nodeId
  }

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index].trim()
    if (!line || line.startsWith('%%')) {
      continue
    }

    if (activeNote) {
      if (/^end\s+note\b/i.test(line)) {
        const noteNode = nodes.get(activeNote.id)
        if (noteNode) {
          noteNode.label = activeNote.lines.join('\n').trim() || noteNode.label
        }
        activeNote = null
        continue
      }

      activeNote.lines.push(line)
      continue
    }

    if (/^sequenceDiagram\b/i.test(line)) {
      continue
    }

    const boxStart = line.match(/^box\b\s*(.*)$/i)
    if (boxStart) {
      const boxLabel = boxStart[1]?.trim() || 'Group'
      boxStack.push(boxLabel)
      continue
    }

    if (/^autonumber\b/i.test(line)) {
      autoNumberEnabled = true
      continue
    }

    const note = parseNoteStatement(line)
    if (note) {
      eventCounter += 1
      const noteNodeId = createEventNode(nodes, note.text, eventCounter, {
        kind: 'note',
        placement: note.placement,
        anchors: note.anchors.join(','),
        rowIndex: eventCounter,
      })
      linkToTimeline(noteNodeId, 'dotted')

      if (!note.text) {
        activeNote = {
          id: noteNodeId,
          placement: note.placement,
          anchors: note.anchors,
          lines: [],
        }
      }
      continue
    }

    const activationControl = parseActivationControl(line)
    if (activationControl) {
      addNode(nodes, activationControl.participant)
      eventCounter += 1
      const controlNodeId = createEventNode(
        nodes,
        `${activationControl.action.toUpperCase()}: ${activationControl.participant}`,
        eventCounter,
        {
          kind: 'activationControl',
          activationAction: activationControl.action,
          participant: activationControl.participant,
          rowIndex: eventCounter,
        },
      )
      linkToTimeline(controlNodeId, 'dotted')
      continue
    }

    const participantLifecycle = parseParticipantLifecycle(line)
    if (participantLifecycle) {
      addNode(nodes, participantLifecycle.participant, participantLifecycle.label)
      eventCounter += 1
      const lifecycleNodeId = createEventNode(
        nodes,
        `${participantLifecycle.action.toUpperCase()}: ${participantLifecycle.participant}`,
        eventCounter,
        {
          kind: 'participantLifecycle',
          lifecycleAction: participantLifecycle.action,
          participant: participantLifecycle.participant,
          rowIndex: eventCounter,
        },
      )
      linkToTimeline(lifecycleNodeId, 'dotted')
      continue
    }

    const blockStart = parseBlockStart(line)
    if (blockStart) {
      eventCounter += 1
      const keyword = blockStart.type
      const title = blockStart.title
      const blockNodeId = createEventNode(
        nodes,
        title ? `${keyword.toUpperCase()}: ${title}` : keyword.toUpperCase(),
        eventCounter,
        { kind: 'block', blockType: keyword, rowIndex: eventCounter, title },
      )
      linkToTimeline(blockNodeId, 'thick')
      blockStack.push({ id: blockNodeId, type: keyword })
      continue
    }

    const branchStart = line.match(/^(else|and|option)\b\s*(.*)$/i)
    if (branchStart) {
      const currentBlock = blockStack[blockStack.length - 1]
      const branchKeyword = branchStart[1].toLowerCase()
      const isElseInvalid = branchKeyword === 'else' && currentBlock?.type !== 'alt'
      const isOptionInvalid = branchKeyword === 'option' && currentBlock?.type !== 'critical'
      if (!currentBlock || isElseInvalid || isOptionInvalid) {
        warnings.push(`Skipped unexpected ${branchStart[1]} block marker at line ${index + 1}`)
        continue
      }

      eventCounter += 1
      const title = branchStart[2]?.trim()
      const branchNodeId = createEventNode(
        nodes,
        title ? `${branchStart[1].toUpperCase()}: ${title}` : branchStart[1].toUpperCase(),
        eventCounter,
        { kind: 'branch', branchType: branchKeyword, rowIndex: eventCounter, title },
      )
      edges.push({
        id: `seq-branch-${currentBlock.id}-${branchNodeId}-${edges.length + 1}`,
        source: currentBlock.id,
        target: branchNodeId,
        style: 'dotted',
        label: branchKeyword,
        meta: {
          sequenceKind: 'branch',
          branchType: branchKeyword,
          rowIndex: eventCounter,
        },
      })
      previousEventNodeId = branchNodeId
      continue
    }

    if (/^end\b/i.test(line)) {
      if (blockStack.length > 0) {
        const endedBlock = blockStack.pop()!
        previousEventNodeId = endedBlock.id
        continue
      }

      if (boxStack.length > 0) {
        boxStack.pop()
        continue
      }

      if (blockStack.length === 0) {
        warnings.push(`Skipped unexpected end marker at line ${index + 1}`)
        continue
      }
    }

    if (/^(participant|actor)\b/i.test(line)) {
      const match = line.match(/^(participant|actor)\s+([^\s]+)(?:\s+as\s+(.+))?$/i)
      if (!match) {
        warnings.push(`Skipped malformed participant declaration at line ${index + 1}`)
        continue
      }

      const id = match[2]
      const label = match[3]?.trim() || id
      addNode(nodes, id, label, {
        boxLabel: boxStack[boxStack.length - 1],
      })
      continue
    }

    const op = findMessageOperator(line)
    if (!op) {
      warnings.push(`Skipped unsupported sequence statement at line ${index + 1}: ${line}`)
      continue
    }

    const sourceRaw = line.slice(0, op.index).trim()
    const right = line.slice(op.index + op.op.length).trim()
    const colon = right.indexOf(':')
    const targetRaw = colon === -1 ? right : right.slice(0, colon).trim()
    const label = colon === -1 ? undefined : right.slice(colon + 1).trim()

    const source = getId(sourceRaw)
    const target = getId(targetRaw)

    if (!source || !target) {
      warnings.push(`Skipped malformed message at line ${index + 1}: ${line}`)
      continue
    }

    addNode(nodes, source)
    addNode(nodes, target)

    eventCounter += 1
    if (autoNumberEnabled) {
      autoNumberCounter += 1
    }
    const summary = label ? `${source} ${op.op} ${target}: ${label}` : `${source} ${op.op} ${target}`
    const messageNodeId = createEventNode(nodes, label || '', eventCounter, {
      kind: 'message',
      rowIndex: eventCounter,
      source,
      target,
      direction: op.op,
      label: label || '',
      summary,
      autoIndex: autoNumberEnabled ? autoNumberCounter : undefined,
    })
    linkToTimeline(messageNodeId, 'dotted')

    edges.push({
      id: `seq-${source}-${target}-${edges.length + 1}`,
      source,
      target,
      style: op.op.includes('--') ? 'dotted' : 'solid',
      label,
      meta: {
        sequenceKind: 'message',
        rowIndex: eventCounter,
        sourceParticipant: source,
        targetParticipant: target,
      },
    })
  }

  if (blockStack.length > 0) {
    warnings.push('Unclosed sequence block detected; automatically closed at end of diagram.')
  }

  return {
    ok: true,
    data: {
      direction: 'LR',
      nodes: Array.from(nodes.values()),
      edges,
      warnings,
    },
  }
}
