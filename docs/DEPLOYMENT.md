# Cloudflare 部署

網站以 Cloudflare Workers Static Assets 提供，只有靜態檔案（[ADR-0028](./adr/0028-serve-the-anonymous-site-as-static-assets.md)）。

## 環境

| 分支 | 環境 | Worker | 網址 | 搜尋引擎 |
| --- | --- | --- | --- | --- |
| Pull Request | `preview` | `toolsliang-preview` | 每個 PR 一個 `workers.dev` 網址 | noindex |
| `develop` | `staging` | `toolsliang-staging` | `toolsliang-staging.<子網域>.workers.dev` | noindex |
| `release/*` | `release-candidate` | `toolsliang-release-candidate` | `toolsliang-release-candidate.<子網域>.workers.dev` | noindex |
| `main` | `production` | `toolsliang` | `toolsliang.com` | 可收錄 |

- `NUXT_DEPLOY_ENVIRONMENT` 與 `NUXT_SITE_ORIGIN` 決定建置目標。非正式環境的 canonical、hreflang 與 sitemap 都指向自己的網址，頁面上方會顯示環境名稱。兩者搭配錯誤時建置直接中止。
- 部署前由 `scripts/check-deploy-build.mjs` 核對環境、commit、noindex 與網址，不符就停止。
- staging、release candidate 與 production 都要先通過品質閘門。production 另外需要人工核准；沒有設定核准人時，流程會自己停下來。

## 第一次設定

完成以下步驟之前，流程只會跑品質閘門，不會部署任何東西。

1. 註冊 Cloudflare 帳號，開啟兩步驟驗證，並在 **Workers & Pages** 設定 `workers.dev` 子網域。
2. 在 Cloudflare 建立四個空的 Worker，名稱依上表。先建立好，之後的 token 才能只授權給單一 Worker。
3. 在 **Manage Account → Account API Tokens** 建立四個 token，各自只選一個 Worker，角色選 **Editor**。production 的 token 另外需要正式網域的 **Zone → Workers Routes → Write**。
4. 在 GitHub **Settings → Environments** 建立 `preview`、`staging`、`release-candidate`、`production`，各自加入 secret `CLOUDFLARE_API_TOKEN` 與 `CLOUDFLARE_ACCOUNT_ID`。不要放在 repository 層級的 secrets，否則每個流程都讀得到。
5. `production` 設定 **Required reviewers**，並把 deployment branches 限制為 `main`。只有一位維護者時，不要勾選 **Prevent self-review**。
6. 最後在 **Settings → Secrets and variables → Actions → Variables** 加入 `CLOUDFLARE_WORKERS_SUBDOMAIN`，值是子網域名稱，不含 `.workers.dev`。加入後部署才會啟用。

production 還需要正式網域已加入同一個 Cloudflare 帳號，否則綁定網域時會失敗。`www` 轉到主網域以 Cloudflare 的 Redirect Rules 設定。

如果日後更換網域，要同時修改 `app/features/deploy/environment.ts` 的 `productionOrigin`、`wrangler.jsonc` 與 `.github/workflows/deploy.yml`；前兩者不一致時單元測試會失敗。

## 本機檢查

```bash
npm run build
npm run preview
```

`npm run preview` 以 `wrangler dev` 在 `http://127.0.0.1:4173` 提供建置結果，標頭、轉址與 404 的規則和 Cloudflare 相同，e2e 也使用它。這兩個指令不需要 Cloudflare 帳號，也不會部署。

## 退回上一版

在 Cloudflare 的 Worker → **Deployments** 選擇先前的版本並 Rollback，或執行：

```bash
npx wrangler rollback --env production
```

退回後仍要以 `hotfix/*` 修正 `main`，否則下一次部署會再送出同樣的問題。

## 已知限制

- `wrangler preview` 仍是 Cloudflare 的公開測試功能。它只用在 PR 預覽，不影響其他環境。
- 每個 Worker 在免費方案最多保留 100 個預覽，超過時 Cloudflare 會自動刪除最久沒更新的。
- 開啟 Cloudflare Web Analytics 前，要先把它的腳本來源加入 `scripts/cloudflare-assets.ts` 的 CSP，並更新 e2e 的允許來源與隱私說明；目前的政策會擋下所有第三方腳本。免費方案可能自動啟用這項功能，綁定網域後要檢查。
