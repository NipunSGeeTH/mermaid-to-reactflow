import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { buildDiagramFromMermaid } from '../src/diagram/pipeline'
import { inspectUnsupportedSyntax } from '../src/diagram/unsupportedInspector'
import { validateAndSanitizeMermaid } from '../src/diagram/validation'

function fixture(name: string) {
  return readFileSync(join(process.cwd(), 'tests', 'fixtures', name), 'utf8')
}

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

  it('does not flag common flowchart node/edge syntax as unsupported', () => {
    const text = `flowchart TD
U1[User] --> CDN[CDN]
APIGW[API Gateway] --> S2[Order Service]
D1[(User DB)] --> APIGW
AN4[Dashboard UI]
B@{ shape: hexagon } --> C@{ shape: cylinder }
subgraph Services
  direction LR
  S3[Inventory] --> S4[Payment]
end`

    const issues = inspectUnsupportedSyntax(text, 'flowchart')
    expect(issues).toHaveLength(0)
  })

  it('does not emit unsupported syntax warnings for enterprise architecture flowchart', () => {
    const source = fixture('flowchart-enterprise.mmd')
    const result = buildDiagramFromMermaid(source)

    expect(result.error).toBeNull()
    expect(result.diagramType).toBe('flowchart')
    expect(
      result.warnings.some((warning) => warning.includes('Potential unsupported syntax for flowchart')),
    ).toBe(false)
  })

  it('does not flag valid sequence diagram syntax as unsupported', () => {
    const text = `sequenceDiagram
  participant U as User
  participant API as Backend API
  U->>API: Request chart
  API->>API: Validate cache
  API-->>U: Response with nodes`

    const issues = inspectUnsupportedSyntax(text, 'sequenceDiagram')

    expect(issues).toHaveLength(0)
  })
})
