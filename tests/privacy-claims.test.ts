import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * ADR-0026: the site will carry non-personalized Google ads, whose script runs
 * in the same page as the tools. Copy may promise what the platform itself does
 * — nothing is uploaded, nothing is handed to an advertiser — but never that
 * the site has no ads, no third-party scripts or no cookies, because that
 * sentence turns false the day the ads ship.
 */
const shortLivedClaims = [
  /(?:沒有|無|零|不放|不含|永無|絕無)(?:任何)?廣告/,
  /(?:沒有|無|不載入|不使用)(?:任何)?第三方(?:腳本|程式|追蹤)/,
  /第三方(?:腳本|程式)?(?:都)?(?:讀|看|碰)不到/,
  /(?:沒有|無|不使用|不設)(?:任何)?\s*cookie/i,
  /\b(?:no|zero|without|never any) (?:ads|advertising|advertisements|cookies|trackers|third-party scripts)\b/i,
  /\bad-free\b/i,
]

function sourceFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name)
    if (entry.isDirectory()) return sourceFiles(path)
    return /\.(?:ts|vue)$/.test(entry.name) ? [path] : []
  })
}

function claimsIn(text: string) {
  return shortLivedClaims.flatMap(pattern => text.match(pattern)?.[0] ?? [])
}

describe('privacy claims that outlive the arrival of ads', () => {
  it('makes no promise about ads, cookies or third-party scripts anywhere in the app', () => {
    const found = sourceFiles('app').flatMap(path => claimsIn(readFileSync(path, 'utf8')).map(claim => `${path}: ${claim}`))

    expect(found, 'ADR-0026：只承諾平台自己做得到的事').toEqual([])
  })

  it('recognises the sentences it exists to stop, and leaves the ones that stay true', () => {
    for (const claim of ['本站沒有任何廣告', '不載入第三方腳本', '第三方讀不到你的檔案', '不使用 Cookie', 'No ads, ever', 'An ad-free toolbox']) {
      expect(claimsIn(claim), claim).not.toEqual([])
    }
    for (const claim of ['不會送到 toolsliang 或第三方服務', '檔案不上傳', '不載入第三方字型 CDN', 'never sent to a third-party service']) {
      expect(claimsIn(claim), claim).toEqual([])
    }
  })
})
