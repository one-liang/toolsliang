import { getPublicToolRoutes, supportedLocales } from './catalog'
import { getCalendarYearRoutes } from './taiwan-calendar/domain/year-pages'

/**
 * Every address a search engine is invited to index. Pages that exist for the
 * project or for one device — the Design System, licences, local assets, the
 * offline page — are prerendered too but stay out of this list and carry
 * `noindex`.
 */
export function getIndexableRoutes() {
  return [
    ...supportedLocales.flatMap(locale => [`/${locale}/`, `/${locale}/tools/`]),
    ...getPublicToolRoutes(),
    ...getCalendarYearRoutes(),
  ]
}

export function renderToolSitemap(baseUrl: string) {
  const origin = baseUrl.replace(/\/$/, '')
  const urls = getIndexableRoutes()
    .map(path => `  <url><loc>${origin}${path}</loc></url>`)
    .join('\n')

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`
}

/**
 * Everything may be crawled: a page kept out of the index says so itself with
 * `noindex`, which a crawler can only read when it is allowed to open the page.
 */
export function renderRobots(baseUrl: string) {
  return `User-agent: *\nAllow: /\n\nSitemap: ${baseUrl.replace(/\/$/, '')}/sitemap.xml\n`
}
