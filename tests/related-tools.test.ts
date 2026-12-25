import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import RelatedTools from '@/components/RelatedTools.vue'
import { publishedTools, supportedLocales } from '@/features/tools/catalog'
import { getRelatedTools, validateRelatedTools } from '@/features/tools/related'
import { savedToolsGlobals } from './support/nuxt-stubs'

describe('related tools', () => {
  it('leads every published tool to other published tools', () => {
    expect(validateRelatedTools()).toEqual([])
    for (const tool of publishedTools) {
      expect(getRelatedTools(tool.slug).length, tool.slug).toBeGreaterThanOrEqual(3)
      expect(getRelatedTools(tool.slug).map(related => related.slug)).not.toContain(tool.slug)
    }
  })

  it('reaches every published tool from at least one other tool page', () => {
    const reached = new Set(publishedTools.flatMap(tool => getRelatedTools(tool.slug).map(related => related.slug)))

    expect(publishedTools.map(tool => tool.slug).filter(slug => !reached.has(slug)), '沒有任何工具頁連到的工具').toEqual([])
  })

  it('reports a tool that leads nowhere, to itself or to an unpublished one', () => {
    const issues = validateRelatedTools({ 'ntd-uppercase': ['ntd-uppercase', 'image-resizer', 'image-resizer'] })

    expect(issues).toContain('[ntd-uppercase] must not relate to itself')
    expect(issues).toContain('[ntd-uppercase] relates to a tool that is not published: image-resizer')
    expect(issues).toContain('[ntd-uppercase] lists a related tool twice')
    expect(issues).toContain('[bmi-calculator] a published tool must lead to at least one other tool')
  })

  it.each(supportedLocales)('links to the %s page of each related tool', (locale) => {
    const section = mount(RelatedTools, { props: { slug: 'ntd-uppercase', locale }, global: savedToolsGlobals() })

    expect(section.get('h2').text()).toBe(locale === 'en' ? 'Related tools' : '相關工具')
    expect(section.findAll('a').map(link => link.attributes('href') ?? link.attributes('to')))
      .toEqual(getRelatedTools('ntd-uppercase').map(tool => `/${locale}/tools/${tool.slug}/`))
  })
})
