import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { defaultShareImage, shareImagePath, shareImageSize, shareImageUrl } from '@/features/shell/share-image'
import { publishedTools, supportedLocales } from '@/features/tools/catalog'

/** Width and height sit at fixed offsets in the first chunk of every PNG. */
function pngSize(path: string) {
  const file = readFileSync(join('public', path))
  expect(file.subarray(1, 4).toString('latin1'), path).toBe('PNG')
  return { width: file.readUInt32BE(16), height: file.readUInt32BE(20) }
}

describe('share images', () => {
  const names = [defaultShareImage, ...publishedTools.map(tool => tool.slug)]

  it.each(supportedLocales.flatMap(locale => names.map(name => [locale, name] as const)))(
    '%s %s has a committed picture of the declared size',
    (locale, name) => {
      expect(pngSize(shareImagePath(locale, name)), '新增或改名工具後請執行 node scripts/generate-share-images.mjs').toEqual(shareImageSize)
    },
  )

  it('is always an absolute address, which chat apps require', () => {
    expect(shareImageUrl('en', 'bmi-calculator')).toMatch(/^https:\/\/.+\/share\/en\/bmi-calculator\.png$/)
    expect(shareImageUrl('zh-tw')).toMatch(/\/share\/zh-tw\/site\.png$/)
  })
})
