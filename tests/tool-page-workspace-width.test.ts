import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import ToolCapabilityGate from '@/components/ToolCapabilityGate.vue'
import ToolPage from '@/pages/[locale]/tools/[slug].vue'
import { savedToolsGlobals, setTestRoute } from './support/nuxt-stubs'

// The layout is the page's, not the tool's: any workspace stands in for the real one.
vi.mock('@/features/tools/workspace-resolver', async () => {
  const { defineComponent, h } = await import('vue')
  const StandInWorkspace = defineComponent({ render: () => h('section', { 'data-stand-in-workspace': '' }) })
  return { resolveToolWorkspace: () => StandInWorkspace, getToolWorkspaceAssets: () => [] }
})

let page: VueWrapper

afterEach(() => {
  page?.unmount()
})

async function openTool(slug: string) {
  setTestRoute({ path: `/zh-tw/tools/${slug}/`, params: { locale: 'zh-tw', slug } })
  const globals = savedToolsGlobals()
  page = mount(ToolPage, {
    global: {
      ...globals,
      components: { ...globals.components, ToolCapabilityGate },
      stubs: { ...globals.stubs, ToolCapabilityGate: false },
    },
  })
  await flushPromises()
  return page.get('main')
}

describe('工具頁工作區寬度', () => {
  it.each(['ntd-uppercase', 'pdf-signature'])('%s 使用同一種頁寬，不因工具而異', async (slug) => {
    const main = await openTool(slug)

    expect(main.classes()).toEqual(['workspace-page', 'tool-page'])
  })

  it('標題、工作區與說明都是頁面的直接子元素（#124）', async () => {
    const main = await openTool('ntd-uppercase')
    const workspace = main.get('.tool-page__workspace')

    expect(workspace.element.parentElement, '工作區是頁面的直接子元素，左右緣才會和標題對齊').toBe(main.element)
    expect(workspace.attributes('data-capability-gate')).toBeDefined()
    expect(workspace.find('[data-stand-in-workspace]').exists(), '工具畫在工作區裡').toBe(true)
    for (const reading of ['.breadcrumbs', '.tool-heading', '.tool-contract']) {
      expect(main.get(reading).element.parentElement, `${reading} 是頁面的直接子元素`).toBe(main.element)
      expect(workspace.find(reading).exists(), `${reading} 不在工作區內`).toBe(false)
    }
  })
})
