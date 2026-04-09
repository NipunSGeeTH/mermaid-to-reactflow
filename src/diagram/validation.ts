export type ValidationIssue = {
  level: 'warning' | 'error'
  line: number
  token: string
  message: string
  suggestion?: string
}

export type ValidationResult = {
  sanitizedText: string
  issues: ValidationIssue[]
}

const UNSAFE_URL_PATTERN = /(javascript:|data:text\/html)/i

export function validateAndSanitizeMermaid(text: string): ValidationResult {
  const lines = text.replace(/\r/g, '').split('\n')
  const issues: ValidationIssue[] = []

  const sanitizedLines = lines.map((line, index) => {
    const trimmed = line.trim()

    if (/^click\b/i.test(trimmed) && UNSAFE_URL_PATTERN.test(trimmed)) {
      issues.push({
        level: 'warning',
        line: index + 1,
        token: 'click',
        message: 'Unsafe URL scheme removed from click directive.',
        suggestion: 'Use https:// URLs for click actions.',
      })
      return line.replace(/javascript:[^\s"]+/gi, 'about:blank').replace(/data:text\/html[^\s"]+/gi, 'about:blank')
    }

    if (trimmed.includes('<script') || trimmed.includes('</script>')) {
      issues.push({
        level: 'warning',
        line: index + 1,
        token: '<script>',
        message: 'Script tags are not supported and were neutralized.',
        suggestion: 'Remove script tags from Mermaid source.',
      })
      return line.replace(/<\/?script/gi, '_script')
    }

    return line
  })

  return {
    sanitizedText: sanitizedLines.join('\n'),
    issues,
  }
}
