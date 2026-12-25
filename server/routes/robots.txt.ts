import { siteOrigin } from '../../app/features/tools/catalog'
import { renderRobots } from '../../app/features/tools/sitemap'

export default defineEventHandler((event) => {
  setResponseHeader(event, 'content-type', 'text/plain; charset=utf-8')
  return renderRobots(siteOrigin)
})
