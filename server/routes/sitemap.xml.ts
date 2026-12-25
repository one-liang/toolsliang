import { siteOrigin } from '../../app/features/tools/catalog'
import { renderToolSitemap } from '../../app/features/tools/sitemap'

export default defineEventHandler((event) => {
  setResponseHeader(event, 'content-type', 'application/xml; charset=utf-8')
  return renderToolSitemap(siteOrigin)
})
