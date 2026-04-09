import { describe, expect, it } from 'vitest'
import {
  DIAGRAM_COMPATIBILITY,
  DIRECTIVE_COMPATIBILITY,
  compatibilityCoverageSummary,
} from '../src/diagram/compatibilityMatrix'

describe('compatibility matrix', () => {
  it('contains every declared diagram type row', () => {
    expect(DIAGRAM_COMPATIBILITY.length).toBeGreaterThanOrEqual(20)
    expect(DIAGRAM_COMPATIBILITY.some((entry) => entry.diagramType === 'flowchart')).toBe(true)
    expect(DIAGRAM_COMPATIBILITY.some((entry) => entry.diagramType === 'gantt')).toBe(true)
    expect(DIAGRAM_COMPATIBILITY.some((entry) => entry.diagramType === 'c4')).toBe(true)
  })

  it('includes all required cross-cutting directives', () => {
    const directives = DIRECTIVE_COMPATIBILITY.map((entry) => entry.directive)
    expect(directives).toContain('classDef')
    expect(directives).toContain('class')
    expect(directives).toContain('style')
    expect(directives).toContain('linkStyle')
    expect(directives).toContain('click')
    expect(directives).toContain('subgraph direction')
    expect(directives).toContain('comments')
    expect(directives).toContain('init/config blocks')
  })

  it('computes a valid coverage percent', () => {
    const summary = compatibilityCoverageSummary()
    expect(summary.overallPercent).toBeGreaterThan(0)
    expect(summary.overallPercent).toBeLessThanOrEqual(100)
    expect(summary.diagramTotal).toBeGreaterThan(0)
    expect(summary.directiveTotal).toBeGreaterThan(0)
    expect(summary.overallPercent).toBe(100)
  })
})
