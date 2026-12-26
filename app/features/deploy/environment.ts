/** Every place the site is deployed to (ADR-0009). Only production may be indexed. */
export const deployEnvironments = ['production', 'release-candidate', 'staging', 'preview'] as const
export type DeployEnvironment = typeof deployEnvironments[number]

export const productionOrigin = 'https://toolsliang.com'

export interface DeployTarget {
  environment: DeployEnvironment
  /** The origin canonical URLs, hreflang, the sitemap and structured data are written with. */
  siteOrigin: string
}

/**
 * Reads the target a build is for and refuses a mix of the two sides: a
 * non-production build that names the production origin would publish canonical
 * URLs for a site it is not, and a production build with any other origin would
 * point search engines at a test site.
 */
export function resolveDeployTarget(environmentName: string | undefined, origin: string | undefined): DeployTarget {
  const environment = (environmentName || 'production') as DeployEnvironment
  if (!deployEnvironments.includes(environment)) throw new Error(`未知的部署環境：${environmentName}`)

  const siteOrigin = origin || (environment === 'production' ? productionOrigin : '')
  if (!siteOrigin) throw new Error(`${environment} 必須以 NUXT_SITE_ORIGIN 提供自己的網址`)
  if (new URL(siteOrigin).origin !== siteOrigin) throw new Error(`NUXT_SITE_ORIGIN 只能是來源，不含路徑或結尾斜線：${siteOrigin}`)
  if ((environment === 'production') !== (siteOrigin === productionOrigin)) {
    throw new Error(`${environment} 不能使用 ${siteOrigin} 作為網站來源`)
  }

  return { environment, siteOrigin }
}

/** Replaced at build time, so the bundle holds one target and no switch. */
export const deployTarget = resolveDeployTarget(process.env.NUXT_DEPLOY_ENVIRONMENT, process.env.NUXT_SITE_ORIGIN)
