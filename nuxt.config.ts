import tailwindcss from '@tailwindcss/vite'
import { join } from 'node:path'
import { buildServiceWorker } from './scripts/build-service-worker.mjs'
import { writeCloudflareAssets } from './scripts/cloudflare-assets'
import { deployTarget } from './app/features/deploy/environment'
import { offlineRoutes, storageRoutes } from './app/features/pwa/cache-policy'
import { manifestPaths } from './app/features/pwa/manifest'
import { themeBootstrapScript } from './app/features/shell/theme'
import { getPublicPageRoutes, getPublicToolRoutes, getWithdrawnToolRedirects, supportedLocales } from './app/features/tools/catalog'
import { getCalendarYearRoutes } from './app/features/tools/taiwan-calendar/domain/year-pages'

const pagesDemo = process.env.NUXT_PAGES_DEMO === 'true'
const baseURL = process.env.NUXT_APP_BASE_URL || '/'
const withdrawnToolRedirects = getWithdrawnToolRedirects()
const notFoundRoutes = supportedLocales.map(locale => `/${locale}/not-found/`)

export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: false },
  modules: ['shadcn-nuxt', '@nuxt/eslint'],
  css: ['@fontsource-variable/archivo/wdth.css', '~/assets/css/main.css'],
  vite: {
    plugins: [tailwindcss()],
    define: {
      'process.env.NUXT_APP_BASE_URL': JSON.stringify(baseURL),
      'process.env.NUXT_PAGES_DEMO': JSON.stringify(String(pagesDemo)),
      'process.env.NUXT_DEPLOY_ENVIRONMENT': JSON.stringify(deployTarget.environment),
      'process.env.NUXT_SITE_ORIGIN': JSON.stringify(deployTarget.siteOrigin),
    },
    /**
     * Workers are emitted as ES modules so the one that loads its inference
     * runtime at run time can use `import()`. A chunk without imports of its
     * own is still valid classic script, so `createLocalWorker` starts each
     * worker in the mode it actually needs.
     */
    worker: { format: 'es' },
  },
  shadcn: {
    prefix: '',
    componentDir: '@/components/ui',
  },
  typescript: {
    strict: true,
    typeCheck: true,
  },
  /**
   * A withdrawn tool page answers with a permanent redirect from the server, so
   * a bookmark or search result lands on its successor instead of a 404. Nitro
   * sends the target as written, without the app base, so the base is added
   * here. On Cloudflare the same list is written to `_redirects` instead.
   *
   * The 404 page answers for any address, so it is sent without the app: a
   * hydrated page would replace the address the visitor typed with its own.
   */
  routeRules: Object.fromEntries([
    ...withdrawnToolRedirects.map(({ from, to }) => [
      from,
      { redirect: { to: `${baseURL.replace(/\/$/, '')}${to}`, statusCode: 301 } },
    ]),
    ...notFoundRoutes.map(route => [route, { noScripts: true }]),
  ]),
  nitro: {
    prerender: {
      routes: [
        ...getPublicPageRoutes(),
        ...getPublicToolRoutes(),
        ...getCalendarYearRoutes(),
        ...offlineRoutes(),
        ...storageRoutes(),
        ...manifestPaths(),
        '/sitemap.xml',
        '/robots.txt',
        // A static host has no server to send the redirect, so the demo writes
        // each one out as a page that forwards on load. The Cloudflare build
        // answers them with a real 301 from `_redirects`, and turns the 404
        // pages into the `404.html` of each language.
        ...(pagesDemo ? withdrawnToolRedirects.map(({ from }) => from) : notFoundRoutes),
      ],
    },
  },
  hooks: {
    /**
     * Emits `/sw.js` from the same TypeScript cache policy the application and
     * the unit tests use. The build id scopes the shell and static caches, so a
     * deploy can be swept without touching downloaded offline assets.
     */
    'nitro:build:public-assets': async (nitro) => {
      const buildId = nitro.options.runtimeConfig?.app?.buildId ?? 'local'
      await buildServiceWorker(join(nitro.options.output.publicDir, 'sw.js'), buildId)
    },
    /** Runs last, once every page exists and Nitro has written its own cache rules. */
    'nitro:init': (nitro) => {
      if (!nitro.options.preset.startsWith('cloudflare')) return
      nitro.hooks.hook('compiled', () => writeCloudflareAssets({
        publicDir: nitro.options.output.publicDir,
        recordFile: join(nitro.options.output.dir, 'deploy-build.json'),
        target: deployTarget,
        commit: process.env.GITHUB_SHA ?? 'local',
        locales: supportedLocales,
        withdrawn: withdrawnToolRedirects,
      }))
    },
  },
  app: {
    baseURL,
    head: {
      titleTemplate: '%s · toolsliang',
      meta: [
        ...(pagesDemo ? [{ name: 'robots', content: 'noindex, nofollow' }] : []),
        { name: 'color-scheme', content: 'light dark' },
        { name: 'theme-color', content: '#ffffff' },
        { name: 'apple-mobile-web-app-capable', content: 'yes' },
        { name: 'apple-mobile-web-app-title', content: 'toolsliang' },
      ],
      link: [
        { rel: 'icon', type: 'image/png', sizes: '192x192', href: `${baseURL}icons/icon-192.png` },
        { rel: 'apple-touch-icon', sizes: '192x192', href: `${baseURL}icons/icon-192.png` },
      ],
      script: [{ innerHTML: themeBootstrapScript, tagPosition: 'head' }],
    },
  },
})
