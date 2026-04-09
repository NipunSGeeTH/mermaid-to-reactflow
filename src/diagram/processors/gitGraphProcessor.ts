import type { ParseResult, ParsedFlowchart, ParsedNode, ParsedEdge, FlowDirection } from '../types'

type GitNode = ParsedNode & { branch?: string; isCommit?: boolean }

export function parseGitGraphDiagram(text: string): ParseResult {
  const lines = text.replace(/\r/g, '').split('\n')
  const nodes: GitNode[] = []
  const edges: ParsedEdge[] = []
  const warnings: string[] = []
  const branches = new Map<string, string[]>() // branch -> commit IDs
  let currentBranch = 'main'
  let commitCounter = 0
  const commitStack: string[] = [] // Track last commit per branch for connections

  branches.set('main', [])

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i].trim()

    if (!line || line.startsWith('%%')) {
      continue
    }

    if (/^gitGraph$/i.test(line)) {
      continue
    }

    // Parse commit
    const commitMatch = line.match(/^commit(\s+id:\s*"([^"]+)")?(\s+tag:\s*"([^"]+)")?/i)
    if (commitMatch) {
      commitCounter += 1
      const commitId = commitMatch[2] || `commit-${commitCounter}`
      const tag = commitMatch[4]

      const commitNode: GitNode = {
        id: commitId,
        label: tag ? `${commitId}\n${tag}` : commitId,
        shape: 'circle',
        role: 'generic',
        isCommit: true,
        branch: currentBranch,
        meta: {
          commitBranch: currentBranch,
          commitTag: tag,
        },
      }
      nodes.push(commitNode)

      // Connect to previous commit on same branch
      const prevCommit = commitStack[commitStack.length - 1]
      if (prevCommit) {
        edges.push({
          id: `e-${prevCommit}-${commitId}`,
          source: prevCommit,
          target: commitId,
          style: 'solid',
        })
      }
      commitStack.push(commitId)

      const branchCommits = branches.get(currentBranch) || []
      branchCommits.push(commitId)
      branches.set(currentBranch, branchCommits)
      continue
    }

    // Parse branch checkout
    const checkoutMatch = line.match(/^checkout\s+(.+)$/i)
    if (checkoutMatch) {
      const branchName = checkoutMatch[1].trim()
      currentBranch = branchName
      if (!branches.has(branchName)) {
        branches.set(branchName, [])
      }
      continue
    }

    // Parse branch creation
    const branchMatch = line.match(/^branch\s+(.+)$/i)
    if (branchMatch) {
      const branchName = branchMatch[1].trim()
      currentBranch = branchName
      if (!branches.has(branchName)) {
        branches.set(branchName, [])

        // Add branch node for visualization
        const branchNode: GitNode = {
          id: `branch-${branchName}`,
          label: branchName,
          shape: 'stadium',
          role: 'generic',
          branch: branchName,
          meta: {
            isBranch: true,
          },
        }
        nodes.push(branchNode)
      }
      continue
    }

    // Parse merge
    const mergeMatch = line.match(/^merge\s+(.+)$/i)
    if (mergeMatch) {
      const sourceBranch = mergeMatch[1].trim()
      const sourceCommits = branches.get(sourceBranch)
      const targetCommits = branches.get(currentBranch)

      if (sourceCommits && sourceCommits.length > 0 && targetCommits && targetCommits.length > 0) {
        const sourceCommitId = sourceCommits[sourceCommits.length - 1]
        const targetCommitId = targetCommits[targetCommits.length - 1]

        edges.push({
          id: `e-merge-${sourceBranch}-${currentBranch}`,
          source: sourceCommitId || sourceBranch,
          target: targetCommitId || currentBranch,
          style: 'dotted',
          meta: {
            isMerge: true,
            mergeSource: sourceBranch,
            mergeTarget: currentBranch,
          },
        })
      }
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
