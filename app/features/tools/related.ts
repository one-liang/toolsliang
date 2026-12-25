import { getTool, publishedTools, type PublishedToolDefinition } from './catalog'

/**
 * What a visitor is likely to need next, chosen per tool rather than taken from
 * the category: someone filling in a cheque goes on to sign a PDF, not to the
 * next tool on a list. The links are server-rendered outside the workspace, so
 * a visitor and a search engine can move between tools without the sidebar.
 */
const relatedToolSlugs: Record<string, string[]> = {
  'device-time': ['taiwan-calendar', 'roc-year-converter', 'working-day-calculator'],
  'roc-year-converter': ['taiwan-calendar', 'working-day-calculator', 'ntd-uppercase'],
  'working-day-calculator': ['taiwan-calendar', 'roc-year-converter', 'ntd-uppercase'],
  'taiwan-calendar': ['working-day-calculator', 'roc-year-converter', 'device-time'],
  'image-compressor': ['image-background-remover', 'product-image-workbench', 'brand-promo-image'],
  'image-background-remover': ['product-image-workbench', 'image-compressor', 'brand-promo-image'],
  'brand-promo-image': ['product-image-workbench', 'image-background-remover', 'image-compressor'],
  'product-image-workbench': ['image-background-remover', 'brand-promo-image', 'image-compressor'],
  'qr-code-generator': ['brand-promo-image', 'image-compressor', 'pdf-signature'],
  'bmi-calculator': ['random-picker', 'taiwan-calendar', 'device-time'],
  'ntd-uppercase': ['pdf-signature', 'working-day-calculator', 'roc-year-converter'],
  'random-picker': ['qr-code-generator', 'device-time', 'bmi-calculator'],
  'pdf-signature': ['ntd-uppercase', 'image-compressor', 'qr-code-generator'],
}

const relatedToolIssues = validateRelatedTools()
if (relatedToolIssues.length) {
  throw new Error(`Invalid related tools:\n${relatedToolIssues.join('\n')}`)
}

export function getRelatedTools(slug: string): PublishedToolDefinition[] {
  return (relatedToolSlugs[slug] ?? []).flatMap(related => getTool(related) ?? [])
}

export function validateRelatedTools(related: Record<string, string[]> = relatedToolSlugs) {
  const issues: string[] = []

  for (const tool of publishedTools) {
    if (!related[tool.slug]?.length) issues.push(`[${tool.slug}] a published tool must lead to at least one other tool`)
  }
  for (const [slug, targets] of Object.entries(related)) {
    if (!getTool(slug)) issues.push(`[${slug}] is not a published tool`)
    if (new Set(targets).size !== targets.length) issues.push(`[${slug}] lists a related tool twice`)
    for (const target of targets) {
      if (target === slug) issues.push(`[${slug}] must not relate to itself`)
      if (!getTool(target)) issues.push(`[${slug}] relates to a tool that is not published: ${target}`)
    }
  }

  return issues
}
