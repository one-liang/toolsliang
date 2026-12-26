import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

/**
 * What the host adds around the prerendered files: headers, redirects and the
 * 404 page. The preview serves them with the same rules Cloudflare applies
 * (ADR-0028), so a mistake here shows before a deploy.
 */
test('頁面、程式與離線資產都帶安全標頭，正式建置不帶 noindex', async ({ request }) => {
  for (const path of ['/zh-tw/', '/en/tools/bmi-calculator/', '/sw.js', '/zh-tw/nope/']) {
    const headers = (await request.get(path)).headers()
    expect(headers['content-security-policy'], path).toContain('default-src \'self\'')
    expect(headers['content-security-policy'], path).toContain('frame-ancestors \'none\'')
    expect(headers['strict-transport-security'], path).toBe('max-age=31536000')
    expect(headers['x-content-type-options'], path).toBe('nosniff')
    expect(headers['referrer-policy'], path).toBe('strict-origin-when-cross-origin')
    expect(headers['x-robots-tag'], path).toBeUndefined()
  }
})

test('版本化的大型資產長期快取，頁面與 Service Worker 每次都重新確認', async ({ request }) => {
  const engine = await request.head('/assets/offline/onnxruntime-web/1.29.0/ort-wasm-simd-threaded.wasm')
  expect(engine.status()).toBe(200)
  expect(engine.headers()['cache-control']).toBe('public, max-age=31536000, immutable')

  for (const path of ['/zh-tw/', '/sw.js']) {
    expect((await request.get(path)).headers()['cache-control'], path).toContain('must-revalidate')
  }
})

test('根網址轉到繁體中文首頁', async ({ request }) => {
  const response = await request.get('/', { maxRedirects: 0 })
  expect(response.status()).toBe(302)
  expect(response.headers().location).toBe('/zh-tw/')
})

test('不存在的網址以同一種語言回答 404，並保留訪客輸入的網址', async ({ page }) => {
  for (const [path, heading, directory] of [
    ['/zh-tw/tools/nope/', '找不到這個頁面', '/zh-tw/tools/'],
    ['/en/tools/nope/', 'Page not found', '/en/tools/'],
    ['/nope', '找不到這個頁面', '/zh-tw/tools/'],
  ] as const) {
    const response = await page.goto(path)
    expect(response?.status(), path).toBe(404)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(heading)
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, follow')
    expect(new URL(page.url()).pathname).toBe(path)

    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze()
    expect(results.violations.map(violation => violation.id), path).toEqual([])

    // Waits for the load to finish, so the next address does not interrupt it.
    await page.locator('.site-message__actions a').first().click()
    await page.waitForURL(url => url.pathname === directory)
  }
})

test('404 頁沿用訪客選的深色主題', async ({ page }) => {
  await page.addInitScript(() => window.localStorage.setItem('toolsliang-theme', 'dark'))
  await page.goto('/zh-tw/nope/')
  await expect(page.locator('html')).toHaveClass(/dark/)
})
