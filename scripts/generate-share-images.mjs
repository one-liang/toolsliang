/**
 * Renders the 1200×630 pictures a shared link shows, one per published tool and
 * locale plus one for the site, from the tool catalog and the Design System's
 * colours. The files are committed under `public/share/`; run
 * `node scripts/generate-share-images.mjs` after a tool is added or renamed.
 *
 * No picture carries the site's name, so a rebrand leaves them as they are.
 */
import { chromium } from '@playwright/test'
import { build } from 'esbuild'
import * as lucide from '@lucide/vue'
import { mkdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const OUTPUT_DIR = join(ROOT, 'public', 'share')
const SIZE = { width: 1200, height: 630 }
const PAGES_AT_ONCE = 4

const FILLS = {
  'image-commerce': '#ff9ed8',
  'document': '#86bbff',
  'time-calendar': '#ff7f5c',
  'calculation': '#63dca8',
  'random-selection': '#ffd23f',
}
const ICON_ALIASES = { table: 'TableProperties' }
const SITE = {
  'zh-tw': { title: '免費線上工具', description: '圖片、文件、計算與台灣行事曆，打開就能用，檔案不上傳。', tag: '免註冊' },
  'en': { title: 'Free online tools', description: 'Images, documents, calculators, and Taiwan’s calendar. Open and use; nothing is uploaded.', tag: 'No sign-up' },
}

async function loadCatalog() {
  const { outputFiles } = await build({
    stdin: { contents: `export * from './app/features/tools/catalog'`, resolveDir: ROOT, loader: 'ts' },
    bundle: true, format: 'esm', platform: 'node', write: false, logLevel: 'error',
    alias: { '@': join(ROOT, 'app') },
  })
  return import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)
}

function iconSvg(name) {
  const component = lucide[ICON_ALIASES[name] ?? name.replace(/(^|-)([a-z])/g, (_, __, letter) => letter.toUpperCase())]
  if (!component) throw new Error(`No icon drawing for ${name}`)
  return renderToString(createSSRApp({ render: () => h(component, { size: 132, strokeWidth: 1.8 }) }))
}

const escapeHtml = value => value.replace(/[&<>"]/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[character])
const font = readFileSync(join(ROOT, 'node_modules/@fontsource-variable/archivo/files/archivo-latin-wdth-normal.woff2')).toString('base64')

function card({ locale, title, description, tag, fill, icon }) {
  return `<!doctype html><html lang="${locale === 'en' ? 'en' : 'zh-Hant-TW'}"><style>
    @font-face { font-family: Archivo; src: url(data:font/woff2;base64,${font}); font-weight: 100 900; font-stretch: 62% 125%; }
    * { box-sizing: border-box; margin: 0; }
    body { width: ${SIZE.width}px; height: ${SIZE.height}px; padding: 44px; background: ${fill}; color: #0b0b0b;
      font-family: Archivo, "PingFang TC", "Noto Sans TC", "Microsoft JhengHei", sans-serif; }
    main { height: 100%; display: grid; grid-template-columns: minmax(0, 1fr) 240px; gap: 48px; align-items: center;
      padding: 60px 64px; border: 5px solid #0b0b0b; border-radius: 44px; background: #fff; }
    h1 { font-size: calc(96px * var(--fit, 1)); font-weight: 800; line-height: 1.12; letter-spacing: -.03em; text-wrap: balance; }
    p { margin-top: 26px; font-size: calc(36px * var(--fit-copy, 1)); font-weight: 500; line-height: 1.45; color: #3b3a36; ${locale === 'en' ? '' : 'word-break: keep-all; overflow-wrap: anywhere;'} }
    .tag { display: inline-block; margin-top: 34px; padding: 10px 26px; border: 4px solid #0b0b0b; border-radius: 999px; font-size: 28px; font-weight: 800; }
    .icon { width: 240px; height: 240px; display: grid; place-items: center; border: 5px solid #0b0b0b; border-radius: 52px; background: ${fill}; }
  </style><main><div><h1>${escapeHtml(title)}</h1><p>${escapeHtml(description)}</p><span class="tag">${escapeHtml(tag)}</span></div><div class="icon">${icon}</div></main></html>`
}

/** Runs in the page: shrinks the wording until it fits inside the frame, and refuses to crop it. */
async function fitCopy(name) {
  await document.fonts.ready
  const frame = document.querySelector('main')
  const copy = frame.firstElementChild
  const room = frame.clientHeight - 2 * 48
  for (let fit = 1; fit >= 0.55; fit -= 0.03) {
    document.body.style.setProperty('--fit', fit)
    document.body.style.setProperty('--fit-copy', Math.max(fit, 0.8))
    if (copy.offsetHeight <= room && copy.scrollWidth <= copy.clientWidth) return
  }
  throw new Error(`The wording of ${name} does not fit its share image`)
}

const { publishedTools, supportedLocales } = await loadCatalog()
const only = process.argv.slice(2)
const jobs = []
for (const locale of supportedLocales) {
  mkdirSync(join(OUTPUT_DIR, locale), { recursive: true })
  jobs.push({ name: 'site', locale, ...SITE[locale], fill: FILLS['random-selection'], icon: await iconSvg('layout-grid') })
  for (const tool of publishedTools) {
    jobs.push({
      name: tool.slug, locale,
      title: tool.name[locale], description: tool.description[locale],
      tag: locale === 'en' ? 'Free' : '免費',
      fill: FILLS[tool.category], icon: await iconSvg(tool.icon),
    })
  }
}
const queue = only.length ? jobs.filter(job => only.includes(job.name)) : jobs

const browser = await chromium.launch()
await Promise.all(Array.from({ length: PAGES_AT_ONCE }, async () => {
  const page = await browser.newPage({ viewport: SIZE })
  for (let job = queue.shift(); job; job = queue.shift()) {
    await page.setContent(card(job))
    await page.evaluate(fitCopy, `${job.locale}/${job.name}`)
    await page.screenshot({ path: join(OUTPUT_DIR, job.locale, `${job.name}.png`) })
  }
}))
await browser.close()
console.log(`wrote ${OUTPUT_DIR}`)
