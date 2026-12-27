/**
 * Refuses to deploy a build made for somewhere else. Run right before
 * `wrangler deploy`, on the files that are about to be uploaded:
 *
 *   node scripts/check-deploy-build.mjs <environment> <commit>
 */
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

export function findDeployProblems({ environment, commit, record, headers, sitemap }) {
  const problems = []
  const production = environment === 'production'

  if (record.environment !== environment) problems.push(`建置目標是 ${record.environment}，不是 ${environment}`)
  if (record.commit !== commit) problems.push(`建置的 commit 是 ${record.commit}，不是 ${commit}`)
  if (/^\s*x-robots-tag:.*\bnoindex\b/im.test(headers) === production) {
    problems.push(production ? '正式站的標頭含有 noindex' : '非正式環境的標頭缺少 noindex')
  }
  if (!/^\s*content-security-policy: \S/im.test(headers)) problems.push('標頭缺少 Content Security Policy')
  if (!sitemap.includes(`<loc>${record.siteOrigin}/`)) problems.push(`網站地圖不是以 ${record.siteOrigin} 產生`)

  return problems
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [, , environment, commit] = process.argv
  const output = join(fileURLToPath(import.meta.url), '..', '..', '.output')
  const read = file => readFile(join(output, file), 'utf8')
  const [record, headers, sitemap] = await Promise.all(['deploy-build.json', 'public/_headers', 'public/sitemap.xml'].map(read))

  const problems = findDeployProblems({ environment, commit, record: JSON.parse(record), headers, sitemap })
  if (problems.length) {
    console.error(problems.map(problem => `- ${problem}`).join('\n'))
    process.exit(1)
  }
  console.log(`可以部署：${environment}，commit ${commit}`)
}
