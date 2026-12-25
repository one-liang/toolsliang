import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { calendarPageYears } from '../../app/features/tools/taiwan-calendar/domain/year-pages'
import { waitForHydration } from './support/hydration'

/**
 * A year page answers a search on its own (ADR-0027), so what matters is what
 * the server sends: a reader or a crawler that never runs the page's script
 * must still get the whole year.
 */
const newest = calendarPageYears.at(-1)!

test('沒有執行程式的訪客也讀得到整年的放假日、連假與月曆', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false })
  const page = await context.newPage()
  await page.goto('/zh-tw/tools/taiwan-calendar/2027/')

  await expect(page.getByRole('heading', { level: 1 })).toHaveText('2027 年行事曆（民國 116 年）')
  await expect(page.getByText('共放假 121 天', { exact: false })).toBeVisible()
  await expect(page.locator('[data-long-weekends] tbody tr')).toHaveCount(8)
  await expect(page.locator('[data-holidays]')).toContainText('端午節')
  await expect(page.locator('.calendar-mini')).toHaveCount(12)
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', /\/zh-tw\/tools\/taiwan-calendar\/2027\/$/)
  await expect(page.locator('link[rel="alternate"][hreflang="en"]')).toHaveAttribute('href', /\/en\/tools\/taiwan-calendar\/2027\/$/)
  await context.close()
})

test('還沒公告、超出範圍或不是年份的網址回答找不到，不猜一份行事曆', async ({ request }) => {
  for (const year of [newest + 1, calendarPageYears[0]! - 1, 'abc', '0']) {
    expect((await request.get(`/zh-tw/tools/taiwan-calendar/${year}/`)).status(), String(year)).toBe(404)
  }
})

test('從台灣行事曆走到年度頁、換一年、再回到工具，全程沒有錯誤', async ({ page }) => {
  const pageErrors: string[] = []
  page.on('pageerror', error => pageErrors.push(error.message))

  await page.goto('/en/tools/taiwan-calendar/', { waitUntil: 'domcontentloaded' })
  await waitForHydration(page)
  await page.getByRole('navigation', { name: 'Holidays and long weekends by year' }).getByRole('link', { name: '2026' }).click()
  await expect(page).toHaveURL(/\/en\/tools\/taiwan-calendar\/2026\/$/)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Taiwan Calendar 2026 (ROC 115)')

  await page.getByRole('navigation', { name: 'Holidays and long weekends by year' }).getByRole('link', { name: '2025' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Taiwan Calendar 2025 (ROC 114)')
  await expect(page.getByRole('heading', { name: 'Makeup workdays' })).toBeVisible()

  await page.getByRole('navigation', { name: 'Breadcrumb' }).getByRole('link', { name: 'Taiwan Calendar' }).click()
  await expect(page).toHaveURL(/\/en\/tools\/taiwan-calendar\/$/)
  expect(pageErrors).toEqual([])
})

test('手機寬度不橫向捲動，淺色與深色都通過無障礙檢查', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 })

  for (const mode of ['light', 'dark'] as const) {
    await page.goto('/zh-tw/tools/taiwan-calendar/2025/', { waitUntil: 'domcontentloaded' })
    await waitForHydration(page)
    if (mode === 'dark') await page.getByRole('button', { name: '切換色彩模式' }).click()

    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), mode).toBeLessThanOrEqual(0)
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze()
    expect(results.violations.map(item => `${item.id}: ${item.help}`), mode).toEqual([])
  }
})

test('工具頁在操作區之外連到相關工具，分享圖真的存在，爬蟲找得到網站地圖', async ({ request }) => {
  const html = await (await request.get('/zh-tw/tools/bmi-calculator/')).text()
  expect(html).toContain('相關工具')

  const image = new URL(html.match(/<meta property="og:image" content="([^"]+)"/)![1]!)
  const picture = await request.get(image.pathname)
  expect(picture.status(), image.pathname).toBe(200)
  expect(picture.headers()['content-type']).toContain('image/png')

  const robots = await request.get('/robots.txt')
  expect(robots.status()).toBe(200)
  expect(await robots.text()).toMatch(/^Sitemap: https:\/\/.+\/sitemap\.xml$/m)
  expect(await (await request.get('/zh-tw/design-system/')).text()).toMatch(/<meta name="robots" content="noindex, follow"/)
})
