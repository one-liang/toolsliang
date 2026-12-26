/**
 * Writes what Cloudflare Workers Static Assets needs beside the prerendered
 * pages: response headers, redirects, and the 404 page of each language. The
 * site is served without Worker code (ADR-0028), so these files are the only
 * place a response can be shaped.
 */
import { createHash } from 'node:crypto'
import { copyFile, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { DeployTarget } from '../app/features/deploy/environment'

/** Cloudflare ignores a longer line, which would silently drop the policy. */
const HEADER_LINE_LIMIT = 2_000
const DATA_BLOCK_TYPES = ['application/json', 'application/ld+json']

/**
 * CSP hashes of every inline script a browser would run. Data blocks are not
 * executed, so the policy does not cover them.
 */
export function inlineScriptHashes(html: string): string[] {
  return [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)]
    .filter(([, attributes = '']) => !/\ssrc\s*=/i.test(attributes))
    .filter(([, attributes = '']) => !DATA_BLOCK_TYPES.includes(/\stype\s*=\s*"?([^"\s]+)/i.exec(attributes)?.[1] ?? ''))
    .map(([, , body = '']) => `'sha256-${createHash('sha256').update(body).digest('base64')}'`)
}

export function contentSecurityPolicy(scriptHashes: string[]): string {
  return [
    'default-src \'self\'',
    // `wasm-unsafe-eval` allows compiling WebAssembly only; JavaScript `eval` stays refused.
    `script-src 'self' 'wasm-unsafe-eval' ${[...new Set(scriptHashes)].sort().join(' ')}`.trim(),
    // Prerendered pages carry `style` attributes, which a hash cannot cover.
    'style-src \'self\' \'unsafe-inline\'',
    // Files a visitor picks are shown and processed from Blob URLs on the device.
    'img-src \'self\' data: blob:',
    'worker-src \'self\' blob:',
    'connect-src \'self\' blob:',
    'object-src \'none\'',
    'frame-src \'none\'',
    'frame-ancestors \'none\'',
    'base-uri \'self\'',
    'form-action \'self\'',
  ].join('; ')
}

export function renderHeaders(target: DeployTarget, scriptHashes: string[], frameworkRules = ''): string {
  const everywhere: Record<string, string> = {
    'content-security-policy': contentSecurityPolicy(scriptHashes),
    'strict-transport-security': 'max-age=31536000',
    'x-content-type-options': 'nosniff',
    'x-frame-options': 'DENY',
    'referrer-policy': 'strict-origin-when-cross-origin',
    'cross-origin-opener-policy': 'same-origin',
    'permissions-policy': 'camera=(), geolocation=(), microphone=(), payment=(), usb=()',
    ...(target.environment === 'production' ? {} : { 'x-robots-tag': 'noindex, nofollow' }),
  }
  const lines = [
    '/*',
    ...Object.entries(everywhere).map(([name, value]) => `  ${name}: ${value}`),
    // The version is part of the path, so the bytes behind one URL never change.
    '/assets/offline/*',
    '  cache-control: public, max-age=31536000, immutable',
    frameworkRules.trim(),
  ]

  const tooLong = lines.find(line => line.length > HEADER_LINE_LIMIT)
  if (tooLong) throw new Error(`_headers 單行上限 ${HEADER_LINE_LIMIT} 字元，實際 ${tooLong.length}：${tooLong.slice(0, 60)}…`)
  return `${lines.filter(Boolean).join('\n')}\n`
}

/** Both spellings of a withdrawn address are listed: a redirect only matches the path as written. */
export function renderRedirects(withdrawn: Array<{ from: string, to: string }>): string {
  return [
    '/ /zh-tw/ 302',
    ...withdrawn.flatMap(({ from, to }) => [`${from} ${to} 301`, `${from.replace(/\/$/, '')} ${to} 301`]),
  ].join('\n') + '\n'
}

export async function writeCloudflareAssets(options: {
  publicDir: string
  recordFile: string
  target: DeployTarget
  commit: string
  locales: readonly string[]
  withdrawn: Array<{ from: string, to: string }>
}) {
  const { publicDir, target } = options
  const file = (...segments: string[]) => join(publicDir, ...segments)

  // Cloudflare answers a missing address with the nearest `404.html` above it.
  for (const locale of options.locales) {
    await copyFile(file(locale, 'not-found', 'index.html'), file(locale, '404.html'))
    await rm(file(locale, 'not-found'), { recursive: true })
  }
  await copyFile(file(options.locales[0]!, '404.html'), file('404.html'))

  const pages = (await readdir(publicDir, { recursive: true })).filter(path => path.endsWith('.html'))
  const hashes = (await Promise.all(pages.map(async path => inlineScriptHashes(await readFile(file(path), 'utf8'))))).flat()

  const frameworkRules = await readFile(file('_headers'), 'utf8').catch(() => '')
  await writeFile(file('_headers'), renderHeaders(target, hashes, frameworkRules))
  await writeFile(file('_redirects'), renderRedirects(options.withdrawn))
  await writeFile(options.recordFile, `${JSON.stringify({ ...target, commit: options.commit }, null, 2)}\n`)
}
