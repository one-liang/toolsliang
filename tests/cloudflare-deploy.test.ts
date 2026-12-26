import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { deployEnvironments, productionOrigin, resolveDeployTarget } from '@/features/deploy/environment'
import { getWithdrawnToolRedirects } from '@/features/tools/catalog'
import { findDeployProblems } from '../scripts/check-deploy-build.mjs'
import { inlineScriptHashes, renderHeaders, renderRedirects } from '../scripts/cloudflare-assets'

const staging = { environment: 'staging', siteOrigin: 'https://toolsliang-staging.example.workers.dev' } as const
const production = { environment: 'production', siteOrigin: productionOrigin } as const
const hash = (body: string) => `'sha256-${createHash('sha256').update(body).digest('base64')}'`

describe('部署目標', () => {
  it('沒有指定環境時是正式站', () => {
    expect(resolveDeployTarget(undefined, undefined)).toEqual(production)
    expect(resolveDeployTarget('', '')).toEqual(production)
  })

  it('非正式環境必須有自己的網址，不能借用正式網域', () => {
    expect(resolveDeployTarget('staging', staging.siteOrigin)).toEqual(staging)
    expect(() => resolveDeployTarget('staging', undefined)).toThrow('NUXT_SITE_ORIGIN')
    expect(() => resolveDeployTarget('staging', productionOrigin)).toThrow('不能使用')
  })

  it('正式站不能以其他網址建置，環境名稱與網址格式錯誤也會中止', () => {
    expect(() => resolveDeployTarget('production', staging.siteOrigin)).toThrow('不能使用')
    expect(() => resolveDeployTarget('prod', undefined)).toThrow('未知的部署環境')
    expect(() => resolveDeployTarget('staging', `${staging.siteOrigin}/`)).toThrow('結尾斜線')
  })
})

describe('回應標頭', () => {
  it('只為瀏覽器會執行的行內腳本計算雜湊', () => {
    const html = '<script>theme()</script><script type="importmap">{"imports":{}}</script>'
      + '<script type="application/ld+json">{"@type":"WebSite"}</script>'
      + '<script type="application/json" data-src="/x/_payload.json">[]</script>'
      + '<script type="module" src="/_nuxt/a.js"></script>'

    expect(inlineScriptHashes(html)).toEqual([hash('theme()'), hash('{"imports":{}}')])
  })

  it('腳本政策不放行任意行內腳本或 eval，也不允許第三方來源', () => {
    const headers = renderHeaders(production, [hash('b'), hash('a'), hash('a')])
    const policy = /content-security-policy: (.*)/.exec(headers)![1]!
    const scripts = policy.split('; ').find(directive => directive.startsWith('script-src'))!

    expect(scripts).toBe(`script-src 'self' 'wasm-unsafe-eval' ${[hash('a'), hash('b')].sort().join(' ')}`)
    expect(policy).not.toContain('http')
    expect(policy).not.toContain('*')
  })

  it('只有非正式環境帶 noindex', () => {
    expect(renderHeaders(production, [])).not.toContain('x-robots-tag')
    for (const environment of deployEnvironments.filter(name => name !== 'production')) {
      expect(renderHeaders({ ...staging, environment }, [])).toContain('  x-robots-tag: noindex, nofollow\n')
    }
  })

  it('保留框架自己的快取規則，超過 Cloudflare 單行上限時中止建置', () => {
    expect(renderHeaders(production, [], '/_nuxt/*\n  cache-control: immutable')).toContain('\n/_nuxt/*\n  cache-control: immutable\n')
    expect(() => renderHeaders(production, Array.from({ length: 40 }, (_, index) => hash(String(index))))).toThrow('2000')
  })
})

it('轉址清單涵蓋首頁與每個下架工具的兩種寫法', () => {
  const lines = renderRedirects(getWithdrawnToolRedirects()).trim().split('\n')

  expect(lines[0]).toBe('/ /zh-tw/ 302')
  expect(lines).toHaveLength(1 + getWithdrawnToolRedirects().length * 2)
  for (const { from, to } of getWithdrawnToolRedirects()) {
    expect(lines).toContain(`${from} ${to} 301`)
    expect(lines).toContain(`${from.slice(0, -1)} ${to} 301`)
  }
})

describe('部署前檢查', () => {
  const build = (target: typeof staging | typeof production) => ({
    record: { ...target, commit: 'abc' },
    headers: renderHeaders(target, []),
    sitemap: `<url><loc>${target.siteOrigin}/zh-tw/</loc></url>`,
  })

  it('目標、commit 與內容一致時放行', () => {
    expect(findDeployProblems({ environment: 'staging', commit: 'abc', ...build(staging) })).toEqual([])
    expect(findDeployProblems({ environment: 'production', commit: 'abc', ...build(production) })).toEqual([])
  })

  it('把測試站的建置送往正式站，或送出別的 commit，都會被擋下', () => {
    expect(findDeployProblems({ environment: 'production', commit: 'abc', ...build(staging) })).toEqual([
      '建置目標是 staging，不是 production',
      '正式站的標頭含有 noindex',
    ])
    expect(findDeployProblems({ environment: 'staging', commit: 'def', ...build(staging) })).toEqual(['建置的 commit 是 abc，不是 def'])
  })
})

it('每個部署環境在 wrangler 設定裡都有獨立的 Worker，只有正式站綁網域', () => {
  const text = readFileSync(resolve(process.cwd(), 'wrangler.jsonc'), 'utf8')
  const config = JSON.parse(text.replace(/^\s*\/\/.*$/gm, '')) as {
    main?: string
    env: Record<string, { name: string, workers_dev: boolean, routes?: Array<{ pattern: string }> }>
  }

  expect(config.main).toBeUndefined()
  expect(Object.keys(config.env).sort()).toEqual([...deployEnvironments].sort())
  expect(new Set(Object.values(config.env).map(({ name }) => name)).size).toBe(deployEnvironments.length)
  for (const [environment, { workers_dev: workersDev, routes }] of Object.entries(config.env)) {
    expect(workersDev, environment).toBe(environment !== 'production')
    expect(routes?.map(route => `https://${route.pattern}`), environment).toEqual(environment === 'production' ? [productionOrigin] : undefined)
  }
})
