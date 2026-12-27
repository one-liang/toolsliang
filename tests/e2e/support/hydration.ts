import { setTimeout as delay } from 'node:timers/promises'
import type { Page, Request } from '@playwright/test'

/** How long nothing may be in flight before the page counts as quiet, the same as Playwright's `networkidle`. */
const QUIET_MS = 500
/** A request that never ends must not hold a test back; leaving then reports whatever it cuts off. */
const QUIET_LIMIT_MS = 10_000

const requestsInFlight = new WeakMap<Page, Set<Request>>()

function trackRequests(page: Page) {
  const tracked = requestsInFlight.get(page)
  if (tracked) return tracked

  const inFlight = new Set<Request>()
  page.on('request', request => inFlight.add(request))
  page.on('requestfinished', request => inFlight.delete(request))
  page.on('requestfailed', request => inFlight.delete(request))
  requestsInFlight.set(page, inFlight)
  return inFlight
}

/**
 * Leaving a page cancels what it is still fetching. The app prefetches the
 * payload of every route it can see, and WebKit and Firefox hand each cancelled
 * one to Nuxt as a failure, which logs NUXT_E7002 or NUXT_E5002 although the next
 * page fetches them again. Tests that mean to leave therefore wait for those
 * requests first, so an error that does appear is a real one.
 *
 * `waitForLoadState('networkidle')` is not enough: it reports the first quiet
 * moment of the document and misses what a later in-app navigation prefetches.
 */
async function waitForQuietNetwork(page: Page) {
  const inFlight = trackRequests(page)
  const limit = Date.now() + QUIET_LIMIT_MS
  let quietSince = Date.now()
  while (Date.now() < limit && Date.now() - quietSince < QUIET_MS) {
    await delay(25)
    if (inFlight.size) quietSince = Date.now()
  }
}

/** Opens a route, first letting the page being left finish what it is fetching. */
export async function openRoute(page: Page, route: string) {
  if (page.url() === 'about:blank') trackRequests(page)
  else await waitForQuietNetwork(page)
  return page.goto(route, { waitUntil: 'domcontentloaded' })
}

/** Interactive assertions must run after hydration, otherwise clicks reach static markup. */
export async function gotoHydrated(page: Page, route: string) {
  const response = await openRoute(page, route)
  await waitForHydration(page)
  return response
}

/** Reloads to check what persists, not what an interrupted load does. */
export async function reloadHydrated(page: Page) {
  await waitForQuietNetwork(page)
  await page.reload({ waitUntil: 'domcontentloaded' })
  await waitForHydration(page)
}

export async function waitForHydration(page: Page) {
  await page.waitForFunction(() => Boolean(
    (document.getElementById('__nuxt') as (HTMLElement & { __vue_app__?: unknown }) | null)?.__vue_app__,
  ))
}
