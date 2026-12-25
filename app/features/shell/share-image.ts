import { siteOrigin, type LocaleCode } from '../tools/catalog'

/**
 * The picture a chat app or social site shows beside a shared link. One file
 * per tool and locale is rendered by `scripts/generate-share-images.mjs` and
 * committed; a page without one of its own uses the site's.
 */
export const shareImageSize = { width: 1200, height: 630 } as const
export const defaultShareImage = 'site'

export function shareImagePath(locale: LocaleCode, name: string = defaultShareImage) {
  return `/share/${locale}/${name}.png`
}

export function shareImageUrl(locale: LocaleCode, name?: string) {
  return `${siteOrigin}${shareImagePath(locale, name)}`
}
