---
status: accepted
---

# 匿名版只以靜態檔案提供，不部署 Worker 程式

匿名版的每個公開頁面、sitemap、robots.txt 與 manifest 都在建置時產生，沒有任何需要在請求當下執行的程式。因此四個環境都只把 `.output/public` 交給 Cloudflare Workers Static Assets，`wrangler.jsonc` 不設 `main`。平台、測試與發布流程仍依 ADR-0005 與 ADR-0009；這裡只決定「登入上線之前，Worker 裡放什麼」。

選這個做法的理由是免費方案。靜態檔案的請求不限次數也不收費；Worker 程式則有每天 10 萬次請求與每次 10 ms CPU 的上限，而且爬蟲掃描不存在的網址也會算進去。只有靜態檔案時，流量再大也不會因為額度用完而停止服務。

代價是回應只能用建置時寫好的檔案調整，由 `scripts/cloudflare-assets.ts` 負責：

- **安全標頭**寫在 `_headers`。行內腳本以 SHA-256 雜湊放行，建置時從全部頁面收集。樣式仍允許 `'unsafe-inline'`，因為預先產生的頁面帶有 `style` 屬性，雜湊無法涵蓋。Trusted Types 沒有啟用：本機 Worker 由 Blob 網址啟動，需要先改寫啟動方式。
- **跨來源隔離（COEP）沒有啟用**，去背因此維持單執行緒（研究紀錄 008）。它會限制日後的廣告腳本（ADR-0026），要一起評估。
- **轉址**寫在 `_redirects`，包含根網址與下架工具的 301。這取代 ADR-0021「由 Nitro route rule 在伺服器回應」的部分，對訪客與搜尋引擎的結果相同。
- **404** 是每個語系一份 `404.html`，由 Cloudflare 回傳最近的一份。這一頁不載入應用程式，否則網址列會被換成頁面自己的路徑。

以下任何一件事發生時，要加回 Worker 程式並重新評估額度：登入與帳號路由（#30、#31）、AdSense 需要逐次產生的 nonce CSP（ADR-0026），或任何不能預先產生的回應。
