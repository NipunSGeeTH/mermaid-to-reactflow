import { describe, expect, it } from 'vitest'
import { inspectUnsupportedSyntax } from '../src/diagram/unsupportedInspector'
import { validateAndSanitizeMermaid } from '../src/diagram/validation'

describe('validation and unsupported inspector', () => {
  it('sanitizes unsafe click URL schemes', () => {
    const text = `flowchart LR\nA --> B\nclick A \"javascript:alert(1)\"`
    const validated = validateAndSanitizeMermaid(text)

    expect(validated.issues.length).toBeGreaterThan(0)
    expect(validated.sanitizedText.includes('javascript:')).toBe(false)
  })

  it('returns unsupported syntax issues for generic-only diagrams', () => {
    const text = `journey\n  title Demo\n  click A \"https://example.com\"`
    const issues = inspectUnsupportedSyntax(text, 'journey')
    expect(issues.length).toBeGreaterThan(0)
    expect(issues.some((issue) => issue.token.toLowerCase() === 'click')).toBe(true)
  })
})
