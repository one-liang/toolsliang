# 前端品質閘門

本品質閘門以已發布的「新臺幣國字大寫」工具作為 tracer bullet，從公開 locale route 驗證所有後續工具都必須維持的產品邊界。每個新工具再以自己的 spec 覆蓋該工具特有的流程；工具內容網路邊界的攔截器由 `tests/e2e/support/tool-content-boundary.ts` 共用，各 spec 只需宣告自己流程的 canary 清單。測試要從已開啟的頁面前往下一頁或重新載入時，用 `tests/e2e/support/hydration.ts` 的 `openRoute`、`gotoHydrated`、`reloadHydrated`：它們先等目前頁面的預載跑完才離開，否則 WebKit 與 Firefox 會把被取消的預載記成主控台錯誤，回應一慢測試就會誤報。離線流程例外，由 `expectOfflineRequests` 處理。

## 本機執行

第一次執行先安裝 Playwright 的 Chromium、Firefox 與 WebKit：

```bash
npx playwright install chromium firefox webkit
```

完整驗證：

```bash
npm run quality
```

開發時可縮小回饋範圍：

```bash
npm run test:unit
npm run test:e2e -- --project=chromium
```

行事曆的年度資料不在執行期擷取：`python3 scripts/ingest_taiwan_calendar.py` 由維運者執行，從人事行政總處、中央氣象署與香港天文台擷取、逐條驗證後寫入 `app/features/tools/taiwan-calendar/data/`，並隨版本控制提交。它需要 Python 3 與 `pdfminer`；擷取失敗時以 `docs/research/004-taiwan-calendar-sources-and-data-contract.md` §5.5 的錯誤 key 中止，不寫出半套年度。CI 與瀏覽器都不會連到任何來源。

圖片去背的候選評估同樣不在執行期或 CI 進行：`node scripts/evaluate-background-removal.mjs` 由維運者執行，把釘選 commit 的模型與 onnxruntime-web 下載到已忽略版本控制的 `artifacts/`、逐檔比對 SHA-256，再開一個可見的 Chromium 視窗量測。它需要可見視窗：headless Chromium 只提供 SwiftShader 介面卡，也不回答 `measureUserAgentSpecificMemory`，量到的會是軟體算圖的時間與空白的記憶體。測試圖片全部由程式繪製，結果寫入 `docs/research/data/007-background-removal-measurements.json` 並隨版本控制提交；CI 只讀這份 JSON，不下載模型也不執行推論。

三個瀏覽器量測腳本共用的下載、完整性比對、解壓、localhost 供應與 Playwright 驅動放在 `scripts/support/measurement-harness.mjs`；`evaluate-pdf-engine.mjs` 與 `evaluate-word-to-pdf.mjs` 都從那裡取用。`evaluate-background-removal.mjs` 仍保有自己的一份：它下載的是模型權重而不是 npm tarball，也需要有視窗的 GPU Chromium，遷移它必須以重跑推論驗證，不能靠重播快取。

PDF 引擎的候選評估同樣不在執行期或 CI 進行：`node scripts/evaluate-pdf-engine.mjs` 由維運者執行，把釘選版本的 npm tarball 下載到已忽略版本控制的 `artifacts/`、以 registry 發布的 `sha512` integrity 逐檔比對，只解出 harness 會載入的檔案，再依序在 Chromium、Firefox 與 WebKit 量測。Chromium 以有視窗的模式啟動，因為 `performance.measureUserAgentSpecificMemory()` 只有它提供，而且需要跨來源隔離與可見分頁才會取樣。測試 PDF 全部由 `scripts/pdf-engine/fixtures.mjs` 依 ISO 32000-1 以程式產生，包含多頁大檔、旋轉頁、偏移頁框、交叉參考串流、兩種標準安全處理器加密檔、一份只設擁有者密碼的權限受限檔、一份宣告指令碼與各種動作的檔案，以及兩種損毀檔；沒有任何真實 PDF。量測期間伺服器記錄每一個被請求的路徑，任何預期以外的路徑都會寫進結果，這是「文件裡的動作沒有被跟隨」的證據來源。結果寫入 `docs/research/data/009-pdf-engine-measurements.json` 並隨版本控制提交，CI 只讀這份 JSON。

Word 轉 PDF 的可行性驗證同樣不在執行期或 CI 進行：`node scripts/evaluate-word-to-pdf.mjs` 由維運者執行，把釘選版本的 npm tarball 下載到已忽略版本控制的 `artifacts/`、以 registry 發布的 `sha512` integrity 逐檔比對，只解出 harness 會載入的檔案，再依序在 Chromium、Firefox 與 WebKit 量測四條轉換管線。Chromium 以有視窗的模式啟動，因為 `performance.measureUserAgentSpecificMemory()` 只有它提供；該 API 在下一次垃圾回收才回覆，因此只在六份代表性文件上取樣。測試用的四十二份 DOCX 全部由 `scripts/word-to-pdf/fixtures.mjs` 依 ECMA-376 以程式產生，涵蓋文字、表格、清單、圖片、頁首頁尾、註腳、方程式、追蹤修訂、分節與分頁，以及必須被拒絕的巨集、加密、舊版二進位與損毀檔；沒有任何真實 Word 文件。其中一份文件指向一個不存在的位址，量測期間記錄瀏覽器發出的每一個請求，任何預期以外的位址都會寫進結果；另有一份文件指定一個不可能存在的字型家族，用來讓「字型被安靜替代」成為量得到的事實。結果寫入 `docs/research/data/011-word-to-pdf-measurements.json` 並隨版本控制提交，CI 只讀這份 JSON。這次驗證的判定是 no-go（ADR-0017），因此 `word-to-pdf` 只以未發布狀態保留 slug，`tests/word-to-pdf-reference.test.ts` 與既有的未發布工具測試一起確保它不會出現在任何公開面上。

PDF 手寫簽名的輸出驗證同樣不在執行期或 CI 進行：`node scripts/verify-pdf-signature-output.mjs` 由維運者執行，以專案自己的 esbuild 打包工具實際出貨的 Worker，對 `scripts/pdf-engine/fixtures.mjs` 產生的合成文件跑完開檔、預覽與匯出，再用一份獨立的 pdf.js 把輸出讀回並逐像素比對：簽名是否落在放置的矩形內、矩形外有沒有任何像素改變、透明度是否還在、沒有簽名的頁面是否一個像素都沒動。它同時記錄每一次執行的主控台錯誤、Worker 崩潰與被請求的位址。結果寫入 `docs/research/data/010-pdf-signature-verification.json` 並隨版本控制提交，CI 只讀這份 JSON。

Service Worker 由 production build 產出到 `/sw.js`，`nuxt dev` 不註冊也不快取；離線與更新行為只能在 `npm run preview` 或 e2e 產出的 production build 上驗證。安裝圖示由 `node scripts/generate-app-icons.mjs` 從 Design System token 產生並提交到版本控制。

分享圖（`public/share/`）由 `node scripts/generate-share-images.mjs` 從工具註冊表產生並提交到版本控制；新增工具、改工具名稱或改簡介後要重新產生，加上工具 slug 可只產生那幾張。圖上不放網站名稱，品牌改名時不必重做。`tests/share-image.test.ts` 會檢查每個已發布工具與語系都有圖，但看不出圖上的文字是否過期。

瀏覽器失敗時，截圖、trace 與 HTML report 會寫入已忽略版本控制的 `artifacts/`。

## 自動檢查內容

- 隱私：攔截瀏覽器請求與 WebSocket frame，任何未列入允許來源的 request，或 URL、header、body 內含各流程工具輸入、輸出、檔名 canary 時立即失敗。訊息只指出內容類別，不回印工具內容。
- 隱私（同源）：本站沒有任何接受工具內容的端點；`sitemap.xml` 與雙語 manifest 雖然由 Nitro route 產生，但都在建置時預渲染成靜態檔案，執行期不接受請求主體。因此同源請求只允許 GET 與 HEAD。瀏覽器不會把 `sendBeacon` 的 Blob 或其他二進位 payload 交給檢查器，`postData()` 與 `postDataBuffer()` 都會回 null，所以改以請求方法本身把關，避免讀不到的 payload 夾帶工具內容溜過閘門。
- 核心流程：透過公開工具頁完成輸入、結果顯示與鍵盤操作，並檢查 console 與未捕捉例外。
- 工具狀態標籤：以假時鐘把裝置日期移到 NEW 效期之外與之內，各載入一次預先產生的工具頁與工具目錄，確認標籤依訪客裝置的日期出現或消失；同時直接取回未執行 JavaScript 的 HTML，確認裡面沒有任何由日期推導的標籤。NEW 若在建置時就決定，hydration 會與訪客裝置的日期不一致，主控台的 mismatch 由既有的 console 檢查判定失敗。標籤是掛載後才出現的元素，因此同一頁另比對標籤出現前後，標題列、說明、工具契約、側邊欄分組與工具卡的位置與高度必須完全相同，證明版面已預留它的位置而不是被它推開。效期判定規則、伺服器端不輸出 NEW，以及「只有一個元件求值狀態效期」的不變式由單元測試負責。 徽章版面比較沿用 App Shell 的新臺幣國字大寫基準頁，避免註冊順序選到 Worker 工具，將非同步能力檢查提示的消失誤判為徽章造成的位移。
- 無障礙：light／dark 模式執行 axe WCAG 2.2 AA 規則，另驗證可見 focus 與至少 44 × 44 CSS px 的核心操作及行動導覽目標。
- 響應式：在 375、768、1024 與 1440 CSS px 檢查無橫向跑版及正確的手機／桌面導覽。
- 動態與效能：驗證 `prefers-reduced-motion`、工具頁載入 smoke budget，以及新臺幣轉換須於 50ms 內完成。
- 瀏覽器：相同核心 suite 必須在 Chromium、Firefox 與 WebKit 通過。
- PWA：驗證雙語 manifest、圖示可下載、離線說明頁 noindex 且通過 axe，以及安裝捷徑只指向已可離線使用的工具。Service Worker 生命週期（首次載入後離線啟動、未快取頁面的離線說明、等待中新版本的通知與確認）只在 Chromium 執行，因為 Playwright 的 Firefox 與 WebKit 版本沒有可驗證的 Service Worker 生命週期；跨瀏覽器共用的快取政策由單元測試覆蓋。例外是「首次安裝途中重新載入不誤報新版本」：Firefox 會把還在 `waiting`、尚未啟用的第一個 worker 交給重新載入的頁面，這個時序只在 Firefox 出現，因此這一項在 Chromium 與 Firefox 都跑，只略過 WebKit；判斷規則（`waiting` 旁邊要有 `active` 才算新版本）由單元測試負責。
- BMI 計算：以公制與英制代表案例驗證計算結果與分級文字、逾範圍與格式錯誤的可修正訊息、尚未填寫時不觸發 alert、結果由 `aria-live` 宣告且不移動焦點，並確認公式與成人分級表可見、工作區只有輸入與結果，使用限制以一句話寫在「開始前先知道」，雙語 FAQ 與附說明的來源連結都在頁面下方。中英文頁各驗證一次錯誤訊息語言。第一個畫面（#91）由 `tests/e2e/first-screen.spec.ts` 在 1366×768 與 375×812 驗證：不捲動就看得到體重欄位、重設按鈕與計算結果，欄位與按鈕仍至少 44px；手機上身高與體重並排，結果框只有內容的高度。
- 新臺幣國字大寫：以工具自己的 spec 驗證三種用途對同一筆金額的寫法差異、國庫用途的四捨五入前後對照、支票拒絕角分與超出上限時寫出該用途上限、複製成功與失敗都由 `role="status"` 宣告，以及工作區只有用途、金額、用途規則與結果，免責內容在「開始前先知道」，各用途依據的來源在「資料來源與審閱」以一句說明標出。中英文頁各驗證一次錯誤訊息語言。這個工具同時是品質閘門的 tracer bullet，頁面層級的鍵盤、無障礙、響應式與效能檢查只在 `quality-gates.spec.ts` 執行一次，不重複。第一個畫面（#91）由 `tests/e2e/first-screen.spec.ts` 在 1366×768 與 375×812 驗證：不捲動就看得到金額欄位、轉換結果與「複製結果」；用途規則因此移到結果與按鈕之後。
- 抽籤與輪盤：以工具自己的 spec 驗證名單解析摘要（空白行、合併重複）、重複項目策略切換時的機會說明、多名抽選不重複中選、抽出人數超出名單時寫出可抽筆數、輪盤只在抽 1 名且名單 2–48 筆時提供並說明替代呈現、動畫進行中 `aria-busy` 為 true 且不先宣告結果、跳過動畫不改變已決定的結果，以及 `prefers-reduced-motion` 下直接顯示同一個結果。#83 的單一畫面在 1366×768 與 375×812、名單與輪盤兩種呈現各跑一次：貼上 20 筆後，抽選、再抽一次與重設的按鈕都必須已經完整在畫面內且沒有被其他介面蓋住，按下後頁面位置不變，結果也在畫面內；鍵盤操作時焦點留在結果旁的按鈕。輪盤、進度與手機底部的結果區是這個工具特有的圖形與 widget，因此另在此頁跑桌面與 375px 的 light／dark axe 檢查、375px 觸控目標與鍵盤流程；等機率本身由單元測試的取樣不變式與統計煙霧測試負責，不在瀏覽器重複驗證。中英文頁各驗證一次錯誤訊息語言。
- 台灣行事曆：以工具自己的 spec 驗證 T13 代表性日期（農曆除夕落在十二月廿九、春節為正月初一、民族掃墓節等於當年清明節氣）、跨年翻月不重新起算星期、已修正年度顯示採用的版本、尚未公告年度不畫空白月曆而是說明尚未公告、補班日與補假在格子內有文字而非只有顏色、手機以標示清單呈現同一份資訊、方向鍵移動焦點且網格只保留一個 Tab 停留點，授權要求的資料提供機關、資料集、版本與授權連結常駐在月曆下方的資料版本一行，以及六則免責收合在那一行的 `details` 裡。年檢視另驗證 2026 年逐日與人事行政總處公告的辦公日曆表一致（放假日與補班日，比對的是 `tests/support/dgpa-2026-office-calendar.ts` 依公告另行寫下的清單，而不是烘焙資料本身）、週末以外的放假日寫有「休」字、手機一欄／平板兩欄／桌面三欄且不出現橫向捲動、點選日期切回月檢視並選到該日，以及離線重新啟動後仍可使用（只在 Chromium，理由與 Service Worker 生命週期相同）。月曆是這個工具特有的網格 widget，因此另在此頁對月檢視與年檢視各跑 375px light／dark 的 axe 檢查與觸控目標量測；曆法換算、資料契約不變式與烘焙資料是否符合 T13 向量由單元測試負責，不在瀏覽器重複驗證。中英文頁各驗證一次。第一個畫面（#91）由 `tests/e2e/first-screen.spec.ts` 在 1366×768 與 375×812 驗證：開啟時選取今天但不搶走焦點，頁面不會自己捲動，年份選單、「回到今天」與月曆第一週都不捲動就看得到；手機上前後月按鈕與「回到今天」同一列，月份名稱由月曆標題顯示。
- 下架工具：`tests/e2e/withdrawn-tools.spec.ts` 驗證註冊表裡每個帶 `redirectTo` 的下架工具，其雙語舊網址（含不帶結尾斜線的寫法）都由伺服器回 301 轉到接手的工具頁，從舊網址進來的人落在可用的頁面而不是錯誤頁。轉址寫在 `_redirects`，由 Cloudflare 回應（ADR-0028）；GitHub Pages demo 沒有伺服器，`npm run generate:demo` 才把它們寫成載入即轉向的頁面（ADR-0021）。下架工具不出現在工具目錄、搜尋、sitemap、常用工具與首頁，由 `tests/tool-catalog.test.ts`、`tests/tool-sitemap.test.ts`、`tests/saved-tools-navigation.test.ts` 與既有的未發布工具測試負責。
- 常用工具：驗證未收藏前不寫入本機儲存、重新載入與離線後仍保留、鍵盤與觸控可完成加入、排序與移除、操作目標至少 44 × 44 CSS px、下架與未知工具會被清除、舊版紀錄可升級，以及中英文切換後指向同一個工具。常用工具檢視在 375px 下另跑 light／dark 的 axe 檢查。離線重新啟動同樣只在 Chromium 驗證，理由與 Service Worker 生命週期相同。
- 民國西元對照：以工具自己的 spec 驗證民國年與西元年雙向查詢（民國 1 年＝1912、民國 115 年＝2026、1911＝民國前 1 年）、切換方向時保留同一個年份、民國 0 年與非數字的可修正訊息，以及頁面任何地方都不出現「民國 0 年」。裝置時鐘以 `page.clock` 固定，驗證「今年」與對照表的最後一年都跟著訪客裝置走，而預先產生的 HTML 不含今年；輸入年份後只捲動對照表自己的區塊、不捲動整頁，查到的列與今年那一列都有文字標示。375×812 與 1366×768 不捲動就看得到輸入欄位與對照結果，桌面另要看得到對照表的今年；另跑 light／dark 的 axe 檢查、觸控目標與 Chromium 的離線重新開啟。換算邊界、對照表範圍、文案不含技術名詞與來源只引用政府網域由單元測試負責。同一組畫面另由 `tests/e2e/first-screen.spec.ts` 與其他工具一起檢查切換方向的選項（#91）。
- 工作天計算：以工具自己的 spec 驗證三種算法（2026-02-13 往後 3 個工作天＝2026-02-25、2026-03-02 往前 3 個工作天＝2026-02-24、2026-04-01 到 2026-04-10＝6 個工作天）、明細列出跳過的放假日、碰到還沒公告的 2028 年時拒答且不顯示任何日期，以及 0 與空白欄位的訊息。裝置時鐘以 `page.clock` 固定，驗證起算日預設是訪客裝置的今天，而預先產生的 HTML 不含工作區狀態；結果更新不搬動焦點；辦公日曆表的資料提供機關與授權條款連結常駐在結果下方。台灣行事曆與工作天計算的互相連結以點擊驗證。另跑 light／dark 的 axe 檢查、375／768／1366px 的跑版與觸控目標，以及 Chromium 離線重新開啟後跨年計算（2025-12-30 往後 3 個工作天＝2026-01-05）。計算向量、範圍規則（只有需要判斷的日子必須在已收錄年度內）、補班日、拒答原因、文案不含技術名詞與避免用語由單元測試負責，單元測試直接讀網站實際提供的年度資料。同一組畫面另由 `tests/e2e/first-screen.spec.ts` 與其他工具一起檢查（#91）。
- QR Code 產生器：以工具自己的 spec 驗證開啟時是網址模式且沒有可下載的碼；貼上網址就出現 QR Code、自動補上 `https://` 並顯示實際寫進碼裡的網址，預覽更新不搬動焦點；下載的 PNG 是 1024×1024 px、SVG 不含輸入的文字，檔名不含使用者內容。文字與 Wi-Fi 切換時保留各自的內容，Wi-Fi 缺密碼或缺名稱時只提示、不當成錯誤，密碼預設顯示可切換隱藏，選「無密碼」後密碼欄消失。內容超過容量與看不清的顏色（淺色碼配深色底、對比不足）都以文字說明並停用下載，「改回黑碼白底」可恢復。網址、文字、Wi-Fi 名稱與密碼的 canary 不出現在任何請求、網址列、`localStorage`、`sessionStorage` 或 IndexedDB 名稱中。另跑 light／dark 的 axe 檢查、375／768／1366px 的跑版與觸控目標（375×812 與 1366×768 第一個畫面看得到網址欄位、預覽與兩個下載鈕），以及 Chromium 離線重新開啟後仍能產生。Wi-Fi 字串格式與跳脫、網址補前綴、容量上限（M 等級 777 個中文字／2,331 個英數字）、顏色門檻與 PNG 的整數像素版面由單元測試負責；單元測試把產生的碼畫成 PNG 實際使用的像素後，以 `jsqr` 解回原文比對。手機相機的實機掃描不在自動測試範圍，發布前由維運者依 `docs/research/012-qr-code-scan-verification.md` 執行並記錄。同一組畫面另由 `tests/e2e/first-screen.spec.ts` 與其他工具一起檢查（#91）。
- 本機資產：以雙語 `/storage/` 頁驗證匯入、更名、逐筆刪除、全部清除與匯出都由使用者確認並在重新載入後保留；讀不到與較新版本的紀錄可辨識且可刪除；自訂行事曆下架前留在裝置上的紀錄仍會列出、標示已下架，並可刪除且不報錯；讀取失敗的匯入檔不改變裝置上的資產。另列舉 Cache Storage 項目、`localStorage` 與 `sessionStorage`，證明資產名稱與內容不在網路請求、Service Worker 快取或偏好命名空間出現。375px 另跑 light／dark 的 axe 檢查、觸控目標與鍵盤更名流程；資料庫結構遷移、配額保留、損毀與版本錯誤、匯出入格式與 rollback 由單元測試負責。離線重新啟動同樣只在 Chromium 驗證，理由與 Service Worker 生命週期相同。
- 規格工具 slug：`tests/tool-spec-routes.test.ts` 在執行時讀取 `docs/specs/002-product-and-technical-specification.md`，檢查 §12 每個宣告具體 slug 的工具小節與 `app/features/tools/catalog.ts` 一致：宣告的 stable slug 必須是註冊表裡真的有的工具（含未發布），同一條 bullet 寫出的 `/{locale}/tools/…/` 路徑也必須用同一個 slug。ADR-0011 把 slug 視為穩定 URL 契約，只改規格或只改註冊表的更名會讓這個閘門失敗。未保留 slug 的小節（例如 HEIC 範圍）不宣告也不受檢。
- 去背決策紀錄：`tests/image-background-remover-reference.test.ts` 檢查 `docs/research/007-image-background-removal-model-evaluation.md`、`app/features/tools/image-background-remover/domain/reference.ts` 與量測 JSON 三者一致：候選、排除原因與原因分類、能力層級、失敗代碼、模型 commit 與 SHA-256 都必須逐字相同，文件裡的每個數字都必須等於量測檔中的值，選定方案的授權必須落在可自行散布的清單內，模型下載網址只能指向釘選 commit 的允許來源，且文件必須寫明像素不離開裝置。`tests/image-background-remover-model.test.ts` 再往下一層：版本一實際採用的權重必須就是紀錄推薦的那一個、範圍必須是人像、前處理與授權逐字沿用紀錄，而且 `public/` 裡真正提交的模型與 runtime 檔案要逐一雜湊，位元組數與 SHA-256 都必須等於註冊表宣告的值。
- PDF 引擎決策紀錄：`tests/pdf-signature-reference.test.ts` 檢查 `docs/research/009-pdf-local-editing-engine-and-safety-boundary.md`、`app/features/tools/pdf-signature/domain/reference.ts` 與量測 JSON 三者一致：候選、版本、授權與是否可自行散布、排除原因與原因分類、代表性文件的頁數／位元組／SHA-256、48 格相容性矩陣與 12 格保護檔矩陣的每一個判定、效能與記憶體的每一個數字、讀回保真的每一個比例都必須逐一相符；選定的兩個引擎必須落在可自行散布的清單內，宣告授權與實際散布內容不符的候選不得入選；上限必須低於實測可處理的規模，預算必須在三個瀏覽器的實測值之上；文件裡的每個網址只能指向套件與規格來源。同一份測試另以四個旋轉角度、偏移頁框與越界矩形固定座標換算的來回不變式，逐案比對 harness 與 domain 模組兩份實作是否一致，並要求量測中每一頁讀回的越界像素與未簽頁變動像素為 0、每一次執行都沒有文件指令碼被執行、也沒有預期以外的請求。禁止用語清單由文件 §10.2 提供，雙語文案不得出現其中任何一個。
- Word 轉 PDF 可行性紀錄：`tests/word-to-pdf-reference.test.ts` 檢查 `docs/research/011-word-to-pdf-local-conversion-feasibility.md`、`app/features/tools/word-to-pdf/domain/reference.ts` 與量測 JSON 三者一致：函式庫、版本、授權與是否可自行散布、管線組成與傳輸大小、排除原因與原因分類、四十二份測試文件的類別／宣告頁數／位元組／SHA-256、每一格開啟判定、每一列分頁數、每一項保真判定、每一個時間與阻塞數字、每一份輸出檔的頁數與文字項目數都必須逐一相符。同一份測試另要求測試集達到規格 §12.13 的規模與涵蓋範圍、每一次執行的預期外請求為 0、文件裡的外部連結探針從未被請求、五個規格階段各自對應到承擔它的管線階段（`font-resolution` 對應到「無」），以及三個瀏覽器在成敗、頁數與文字項目數上得到相同結果——那是 §4.3 只印一組數字的前提。字型解析是唯一三個瀏覽器不一致的量測，因此 §4.4 逐一瀏覽器列出。閘門有 fail 時判定必須是 no-go，而 no-go 期間 `word-to-pdf` 必須註冊為未發布、不出現在公開 route、sitemap、搜尋結果或工具目錄。禁止用語清單由文件 §10 提供。
- PDF 手寫簽名：以工具自己的 spec 驗證多頁與旋轉文件的開啟、放置、換頁與輸出，並把下載到的檔案讀回 Node 檢查結構——未加密文件的輸出必須以原始位元組開頭（增量更新，未簽頁保留原本的位元組），加密文件則不得以原始位元組開頭且輸出不再帶有 `/Encrypt`。另驗證純鍵盤完成定位（從「文字」按鈕到 Enter 建立簽名、新簽名自動取得焦點、方向鍵與 Shift 粗調、加減號縮放、Delete 與工具列的刪除、復原）、錯誤密碼與正確密碼的差別、權限不允許修改／損毀／超過頁數上限／非 PDF 的說明都可理解且可恢復、不透明的簽名圖片會被擋下而透明 PNG 選完就以縮圖出現在清單並放上頁面、保存的簽名在開啟 PDF 前就以縮圖排在清單最前面且點一次就放到目前頁面、重新載入後仍在、不進入偏好命名空間並可在本機資產頁刪除、雙語 canonical 與 hreflang、工具頁在 1366×768 開啟 PDF 後不捲動就看得到頁面預覽、簽名清單與下載（1920×1080 驗證整頁比 980px 寬，且自 #124 起標題、工作區與說明區塊左右邊緣一致），以及 375×812 的主要動作捲動距離、觸控目標與亮暗模式 axe（含簽名對話框）。代表性 20 頁 20 MiB 文件只在 chromium 跑一次煙霧量測，界線刻意寬鬆（20 秒）：這條流程量到的時間包含把 20 MiB 交給瀏覽器的驅動端傳檔，那是測試架構而不是工具。規格 §12.12 的 3 秒預覽與 15 秒匯出以瀏覽器內的量測值判定，由 `tests/pdf-signature-output.test.ts` 讀取維運者的量測檔把關。像素層級的保真（簽名落點、透出比例、未簽頁）由 `tests/pdf-signature-output.test.ts` 讀取維運者的量測檔負責，不在瀏覽器重複驗證。
- 商品圖工作台：以工具自己的 spec 驗證一個畫面的整批作業（#112）。三瀏覽器驗證三張商品圖套上同一個 Logo 後一次處理，逐張讀回確認 1000 × 1000、自動格式沿用每張原圖的格式（兩張 PNG、一張 JPEG，不看套版產生的 PNG）、商品圖各自填滿商品圖層且 Logo 位置一致，「全部下載（ZIP）」的檔名只由 `product-image` 與序號組成、不含原始檔名，改動版面後所有輸出一起失效；只勾壓縮時維持原尺寸並以工具自己的檔名下載；不能處理的那一張只停在自己那一格、不提供無效的重試，其餘照常完成；1366×768 不捲動就看得到縮圖列、畫布上半部、三個選項、處理與下載按鈕，捲到工作區後整張畫布在畫面內且至少 400px 高；中英文頁各驗證一次 canonical／hreflang、選檔前就寫出的上限、被拒絕輸入的訊息語言、頁面沒有通路規格與步驟導覽列、320–1440px reflow 與亮暗模式 axe。勾選去背後以真實模型完成一張並讀回透明背景的流程只在 Chromium 執行一次，理由與人像去背相同。四個多圖工具（圖片壓縮、人像去背、商品圖工作台、品牌宣傳圖）由 `tests/e2e/image-batch-layout.spec.ts` 共同驗證：放滿 20 張後在 1920、1366、1024、768、375 寬，縮圖列只在自己的欄內捲動，縮圖列與預覽不超出工作區、不壓到右側操作欄，頁面不橫向捲動。
- 白話說明：`tests/plain-language-copy.test.ts` 掃描每個已上線工具的名稱、描述、「開始前先知道」、常見問題、結構化資料、「資料來源與審閱」與各工具 `content.ts` 匯出的所有文案，`tests/e2e/plain-language.spec.ts` 再於 Chromium 讀取雙語工具頁實際呈現的文字，兩者都不得出現程式介面、演算法、程式庫、模型或規格名稱（清單在 `tests/support/technical-terms.ts`）。只有真正回答內容的工具（BMI 計算、新臺幣國字大寫、台灣行事曆）列「資料來源與審閱」，每個來源都要附一句雙語說明，且不得指向規格或程式庫網站；其餘工具改顯示「這個工具怎麼處理你的內容」。送到瀏覽器的 PDF.js、pdf-lib、ONNX Runtime Web 與 MODNet，版權聲明與授權全文放在 `/third-party-notices.txt`；它是純文字檔，不是頁面，網站上也沒有連結。`tests/third-party-notices.test.ts` 以 `package.json`、決策紀錄模組與套件內附的授權檔對照版本、版權行與全文。其他 issue 正在改寫的文案（#86、#88、#89）在 `technical-terms.ts` 以 issue 編號列為暫時豁免，該 issue 合併後移除。
- 主機回應：`tests/e2e/hosting.spec.ts` 驗證每種回應都帶安全標頭、正式建置不帶 noindex、版本化大型資產長期快取而頁面與 Service Worker 每次重新確認、根網址轉到繁體中文首頁，以及不存在的網址以同一種語言回 404、保留訪客輸入的網址並通過 axe。全部 e2e 都在實際的 Content Security Policy 之下執行，工具用到政策沒有允許的能力時會直接失敗。`tests/cloudflare-deploy.test.ts` 驗證部署目標、標頭與轉址的產生規則，以及送錯環境或 commit 的建置會被擋下。
- 預載資產：每個工具頁宣告的 `preload` 與 `modulepreload` 都必須回 200。client 與 server 各自打包一次 Worker，只有純由應用程式碼組成的 Worker 兩邊才會產出相同的雜湊檔名；這個檢查擋下由 SSR 算出、實際不存在的資產網址，因為它同時是主控台錯誤與離線快取的破口。
- PWA 快取邊界：列舉所有 Cache Storage 名稱與項目，證明只有 `toolsliang-` 前綴的版本化應用資產、沒有查詢字串，也不含任何工具內容 canary。

離線測試會刻意中斷連線，瀏覽器因此回報無法送出的請求。只有這類網路不可用訊息在明確標記的離線測試中被容許，應用層錯誤仍然是失敗。

新增流程或檔案型工具時，測試必須把每條流程實際使用的輸入、fixture 檔名、具辨識度的內容片段與輸出片段加入 canary 清單。不得改用真實使用者檔案，也不得把工具內容加入錯誤訊息、報告或 trace 標題。

E2E 以 `wrangler dev` 提供建置結果，標頭、轉址與 404 的規則和 Cloudflare 相同。每次自行啟動並關閉，不重用既有伺服器，避免 fresh build 後誤接到持有舊 manifest 的程序。

## CI

Pull Request 會執行 `.github/workflows/quality.yml`。流程只進行 lint、strict typecheck、單元測試、production build 與三瀏覽器測試，不部署任何環境，也不連接分析或外部處理服務。`develop`、`release/*` 與 `main` 更新時，`.github/workflows/deploy.yml` 先呼叫同一份閘門，全部通過才會部署（[Cloudflare 部署](./DEPLOYMENT.md)）。

### 執行策略

閘門拆成四個平行 job：`lint、型別與單元測試` 一個，`e2e：chromium`、`e2e：firefox`、`e2e：webkit` 各一。三個瀏覽器各自安裝、各自建置、各自啟動 preview，並各自以 `workers: 1` 依序跑完自己的 project。wall-clock 因此是最慢的那一個瀏覽器，不再是三者相加；每新增一個工具，成長的是單一瀏覽器的那一段，不是它的三倍。

`workers: 1` 與 CI 的 `retries` 都維持原樣。效能預算（12 MP 處理時間、主執行緒長工作、單次更新 16ms）量的是一台機器上依序執行時的表現，提高 worker 數會讓這些數字變成在量 runner 還剩多少 CPU。拆成不同 job 之後每個瀏覽器仍獨佔一台 runner，量測條件與拆分前相同。

覆蓋範圍沒有任何增減：同一組 spec、同樣三個瀏覽器、同樣的 skip 條件，只是換一種排程方式。

失敗仍可定位到單一 spec 與瀏覽器：每個 job 的 log 只有一個瀏覽器，不會交錯；`fail-fast` 關閉，一個瀏覽器失敗時其餘兩個仍會跑完，才分得出這是共通的問題還是引擎差異。失敗診斷（截圖、trace、HTML report）依瀏覽器分開上傳為 `playwright-failure-<瀏覽器>-<run id>`。

代價是同一份依賴與 build 會做三次，帳單上的 job 分鐘數約從 31 分鐘增為 35 分鐘，換到 wall-clock 從約 31 分鐘降為約 11 分鐘。另一種作法是先 build 一次再把 `.output` 當 artifact 傳給三個 job，但上傳與下載的時間與省下的 build 時間相當，還會把三個 job 串在一個前置 job 之後，反而拉長 wall-clock，因此不採用。

`timeout-minutes` 依下方的觀測值設定，理由寫在 workflow 的註解裡：靜態檢查 10 分鐘、每個瀏覽器 22 分鐘。

### 時間分布

以下為 2026-09-10 `develop` 上 run 34443059971 的觀測值——拆分前的最後一次完整執行，job 全長 30m43s，其中 e2e 佔 26m32s：

| 步驟 | 時間 |
| --- | --- |
| npm ci | 15.7s |
| lint | 9.5s |
| strict typecheck | 10.0s |
| 單元測試 | 93.1s |
| 安裝三個瀏覽器（apt 依賴 36s＋三份下載 25s） | 61.4s |
| production build | 41.3s |
| e2e 測試本身（453 題執行、42 skipped） | 1525s |

e2e 的 1525 秒依瀏覽器分為 chromium 474s（165 題）、firefox 536s（144 題）、webkit 514s（144 題）。三者相近，是依 project 平行化幾乎剛好把時間除以三的原因；chromium 題數較多是因為 Service Worker 生命週期、離線重啟與長工作量測只在該瀏覽器執行。

依 spec 的分布（秒）：

| spec | chromium | firefox | webkit | 合計 | 題數 |
| --- | ---: | ---: | ---: | ---: | ---: |
| `image-background-remover` | 46.0 | 131.7 | 56.6 | 234.3 | 25 |
| `product-image-workbench` | 67.5 | 57.0 | 52.3 | 176.8 | 29 |
| `compliant-product-image` | 75.6 | 49.2 | 46.6 | 171.4 | 37 |
| `image-compressor` | 39.6 | 35.8 | 49.9 | 125.3 | 34 |
| `custom-calendar` | 40.4 | 28.2 | 37.7 | 106.3 | 31 |
| `brand-promo-image` | 27.9 | 29.4 | 34.4 | 91.7 | 25 |
| `app-shell` | 23.4 | 26.3 | 37.1 | 86.8 | 27 |
| `random-picker` | 19.3 | 22.8 | 25.5 | 67.6 | 27 |
| `quality-gates` | 17.8 | 22.9 | 26.3 | 67.0 | 36 |
| `taiwan-calendar` | 18.2 | 19.2 | 25.0 | 62.4 | 21 |
| `device-time` | 17.2 | 20.0 | 23.5 | 60.7 | 28 |
| `bmi-calculator` | 15.2 | 20.1 | 22.0 | 57.3 | 30 |
| `local-assets` | 14.6 | 16.4 | 18.4 | 49.4 | 22 |
| `saved-tools` | 13.8 | 17.4 | 17.9 | 49.1 | 19 |
| `landing` | 11.6 | 15.8 | 19.3 | 46.7 | 30 |
| `pwa` | 17.1 | 7.7 | 8.4 | 33.2 | 17 |
| `ntd-uppercase` | 7.5 | 9.2 | 11.0 | 27.7 | 15 |

五個影像類 spec（去背、工作台、合規主圖、壓縮、宣傳圖）合計 799.5s，佔 53%，與它們實際處理像素的工作量相稱。唯一與其他瀏覽器不成比例的是 Firefox 的人像去背：131.7s，是 Chromium 的 2.9 倍，其中最慢的五題各佔 24.1 至 26.5 秒，全部是實際執行推論的流程。下一次還需要壓縮時間時，這裡是唯一有明顯落差、值得先看的地方；其餘 spec 的三瀏覽器差距都在合理範圍內，減下去就是減覆蓋範圍。

拆分後的第一次執行（run 34459243506）：整體 wall-clock 11m02s，其中 `lint、型別與單元測試` 2m30s、`e2e：chromium` 9m31s、`e2e：webkit` 10m52s、`e2e：firefox` 10m58s。最慢的一個離 22 分鐘的上限有兩倍餘裕，靜態檢查離 10 分鐘有四倍。

重新量測：`gh run view <run id> --log` 保留 list reporter 的每題耗時，格式為 `✓ 12 [chromium] › tests/e2e/x.spec.ts:3:1 › 標題 (1.2s)`，依 project 與 spec 加總即可重建同一張表。拆分後每個瀏覽器的 job 時間，以及建置與測試各自的步驟時間，都直接出現在 Actions 頁面上。

## 人工驗證邊界

裝置時間專屬驗證位於 `tests/device-time.test.ts`、`tests/device-time-page.test.ts` 與 `tests/e2e/device-time.spec.ts`。以注入時間驗證跨年、閏日、DST、非整點 UTC offset 與 Intl 降級；透過雙語公開工具頁驗證秒／分鐘邊界更新、背景暫停、前景校正、剪貼簿拒絕與重試、可聚焦的等待狀態、SSR FAQ 與 metadata、無工具讀值傳輸或保存。三瀏覽器另檢查 320／375／768／1024／1440px、文字間距覆寫、200% CSS zoom、light／dark 的 axe 與單次更新 16ms 預算；離線重啟與快取無讀值的 Service Worker 驗證僅在 Chromium 執行。第一個畫面（#91）由 `tests/e2e/first-screen.spec.ts` 在 1366×768 與 375×812 驗證：時鐘、時間格式與「複製時間資訊」不捲動就看得到；複製是主要動作，排在全螢幕與秒數之前。

axe 與 headless 瀏覽器不能取代螢幕閱讀器、完整鍵盤、200% zoom、文字間距與實機觸控檢查；release candidate 仍須完成規格中的人工 checklist。本機效能 smoke budget 也不等於正式環境的 p75 Web Vitals。

圖片壓縮專屬驗證位於 `tests/image-compressor-engine.test.ts`、`tests/image-compressor-workspace.test.ts`、`tests/image-compressor-privacy.test.ts`、`tests/image-png-palette.test.ts` 與 `tests/e2e/image-compressor.spec.ts`。驗證解碼前 HEIC／HEIF 排除、可用編碼格式、PNG 透明像素、JPEG EXIF 方向與中繼資料清理、WebP 轉換、品質極值、容器大小與工作記憶體限制、逐階段取消、能力及編碼錯誤後重試、Blob URL 與 Worker 釋放。三瀏覽器覆蓋雙語頁、320–1440px、200% zoom、文字間距、light/dark axe、鍵盤及 12 MP 桌面／手機版面效能量測；手機版面量測仍使用本機桌面硬體，不代替參考手機實測。Chromium 另停用 HTTP 快取並延後 Service Worker，確認公開 Worker 程式由 PWA 快取、離線重啟可重新處理，且圖片與檔名不在快取／偏好儲存中。合成素材與限制記錄於 `docs/research/006-image-compressor-engine.md`。主執行緒回應預算依引擎分開：Chromium 與 WebKit 維持 250ms，Firefox 為 600ms。原因不在這個工具——Firefox 在 Worker 解碼大圖時，會在內容行程的主執行緒上做與圖片大小成正比的工作。以 12 MP JPEG 對同一條流程量測：工具自己的主執行緒呼叫合計約 3ms（`blob.slice` 0ms、4 KiB `arrayBuffer` 1ms、取得 Worker 程式 1ms，`new Worker`、`postMessage` 與 `createObjectURL` 各 0ms），但約 120ms 內沒有任何 task 能執行。該停滯是真的主執行緒被餓死而非計時器節流（`MessageChannel` 與 `requestAnimationFrame` 與 `setInterval` 同時停滯），與圖片大小成正比（80 × 40 的來源完全沒有停滯），在 Chromium 與 WebKit 不出現，且在更早的建置上量到相同數值。CPU 受限的 runner 上同一段會放大到約 300ms，因此在 Firefox 用 250ms 判定等於在量 runner 還剩多少 CPU；放寬後的界線仍足以在處理搬回主執行緒時失敗。 自 #108 起選好圖片就自動壓縮、一次可放一張或多張：e2e 另驗證多張壓縮後縮圖列可切換預覽、合計大小與「全部下載（ZIP）」讀回的檔名（原檔名加後綴、重名加序號），以及 1366×768 與 375×812 選好圖片後不捲動就看得到原圖、輸出、大小變化與下載按鈕，預覽框內沒有捲軸。 自動格式讓 PNG 維持 PNG 起：`tests/image-png-palette.test.ts` 把減色輸出讀回 Node，逐一檢查 chunk 的 CRC、解開 IDAT，驗證 256 色以內每個像素與透明度完全不變並使用最小位元深度、全不透明時不寫 tRNS、超過 256 色時實心像素維持不透明、全透明像素不帶顏色且平均誤差小於 4，以及挑顏色與寫檔各只逐段讀一遍、每段不超過 4 MiB；engine 測試把「減少顏色」納入逐階段取消。e2e 另以多色漸層、柔邊與陰影的合成 PNG 驗證自動格式輸出索引色 PNG（color type 3）、比原檔小、不透明與全透明像素不變。代表性截圖、去背商品圖與照片的大小、畫質與耗時量測記錄於 `docs/research/006-image-compressor-engine.md`。

合規主圖的獨立工具頁已依 ADR-0019 撤下，通路 preset、規則判定、來源與核對結果也已依 ADR-0022 移除；商品圖工作台自 #112 起改用品牌宣傳圖的畫布排版，原本留給版型步驟的版面引擎與它的測試也一併移除。`compliant-product-image` slug 以未發布狀態保留在註冊表，不產生公開 route 與 FAQ，由 `tests/tool-catalog.test.ts` 驗證。

人像去背專屬驗證位於 `tests/image-background-remover-model.test.ts`、`-content.test.ts`、`-engine.test.ts`、`-workspace.test.ts`、`-privacy.test.ts`、`tests/offline-asset-download.test.ts`、`tests/tool-offline-status-component.test.ts` 與 `tests/e2e/image-background-remover.spec.ts`。模型不需要使用者按下載：選好照片時才在背景開始取得，按「開始去背」時若還沒完成，就在按鈕旁顯示「準備中」與進度並自動接續（#86）。單元測試驗證選定方案與紀錄一致、提交的資產指紋相符、下載在寫入快取前比對 SHA-256 且不符時回報驗證失敗、先查過裝置上的快取才決定要不要連線、背景準備與按下開始共用同一次下載、晚到的取消不會搶走新一次下載的控制權、瀏覽器清掉已存檔案後重試會重新取得、解碼與載入模型前的 HEIC／HEIF 拒絕、規格 §12.8 的各階段進度、失敗代碼可恢復、離線／失敗／指紋不符／儲存空間不足都說明原因並提供「重試」、等待中取消會中止傳輸，以及取消後不交付部分結果；文案測試另確認準備與離線說明不要求使用者下載模型、也不出現技術名詞。三瀏覽器以網路請求紀錄驗證只開啟頁面不會取得模型、選好照片才開始，並以攔截延後模型回應的方式驗證按開始後顯示準備進度並自動接續、已準備好的裝置重新開啟後全程不出現準備或下載字樣也不再取得模型，另驗證離線與失敗後重試、等待中取消、本機推論、透明輸出的實際像素（角落透明、人物不透明）、去背中取消後重試、雙語文案、375px 觸控目標與 axe WCAG 2.2 AA；離線重新啟動後從快取重跑、以及列舉 Cache Storage 證明只有公開資產進入快取，只在 Chromium 執行，理由與 Service Worker 生命週期相同。模型與 runtime 隨版本控制提交，CI 不下載任何權重。合成素材、已知限制與未驗證項目記錄於 `docs/research/008-portrait-background-removal-implementation.md`。 自 #109 起一次可放一張或多張：按一次「開始去背」會一張一張依序處理，預覽框依視窗高度完整顯示整張原圖與結果、沒有放大倍率也沒有框內捲軸；e2e 另驗證 1366×768 與 375×812 去背後不捲動就看得到整張原圖、結果與下載按鈕，以及兩張依序完成後「全部下載（ZIP）」的檔名仍是工具自己的 `background-removed.png`、`background-removed-2.png`，不沿用原始檔名。

品牌宣傳圖專屬驗證位於 `tests/brand-promo-*.test.ts` 與 `tests/e2e/brand-promo-image.spec.ts`。場景只序列化資產識別碼與正規化變換，驗證排序、位置、縮放、顯示與復原分支。瀏覽器使用程式繪製的紅／藍素材，讀回 PNG 的尺寸及像素，驗證圖層順序、鍵盤復原／重做、損毀圖片、HEIC、大圖、取消及編碼失敗復原；每個流程套用共用工具內容網路邊界。工具不再保存素材，因此另驗證 1366×768 與 375×812 不捲動就看得到加入圖層、預覽與產生 PNG，以及離線重新載入後工作區清空、IndexedDB、`localStorage`、`sessionStorage` 與 Cache Storage 都沒有留下素材。以前保存的框版、Logo 與背景由本機資產頁的 spec 驗證仍可辨識並刪除。雙語頁驗證 canonical／hreflang、320–1440px reflow 及亮暗模式 axe。12 MP 輸出測試的 10 秒門檻為本機桌面 smoke budget，不代表實機手機效能或色彩準確度。 自 #110 起同一版面可套用到多張商品圖：e2e 另驗證加入三張商品圖與一個 Logo 後一次產生三張 PNG，逐張讀回確認尺寸相同、商品圖各自填滿商品圖層、Logo 位置一致，ZIP 內為工具自己的檔名（`brand-promo.png`、`-2`、`-3`），改動版面後所有輸出一起失效。

商品圖工作台專屬驗證位於 `tests/product-image-workbench-archive.test.ts`、`-content.test.ts`、`-workspace.test.ts`、`-privacy.test.ts` 與 `tests/e2e/product-image-workbench.spec.ts`。自 #112 起工作台不再有自己的步驟狀態機與佇列：它用人像去背、品牌宣傳圖（共用 `PromoCanvas`、`PromoLayers` 與 `usePromoEditor` 的插槽圖層）與圖片壓縮三個既有引擎，一次處理一張，像素層級的正確性由那三個引擎自己的測試負責。這裡驗證的是組合本身：三件事的說明與錯誤沿用各自工具的文案、瀏覽器做不到的那一件只停用自己並取消勾選、版面文件不含檔名或像素、輸出與封存檔名不帶來源檔名，以及封存檔不寫入裝置時間。

PDF 手寫簽名專屬驗證位於 `tests/pdf-signature-placement.test.ts`、`-signature.test.ts`、`-engine.test.ts`、`-workspace.test.ts`、`-content.test.ts`、`-privacy.test.ts`、`-output.test.ts` 與 `tests/e2e/pdf-signature.spec.ts`，並與 T24 既有的 `-reference.test.ts` 一起構成這個工具的契約。單元測試驗證座標換算與放置狀態機（含四分之一轉頁面、偏移頁框、貼齊邊緣與復原）、三種簽名形式的點陣化規則、工作階段的能力宣告與取消交還、十三個失敗代碼的雙語文案，以及執行期模組不含第三方位址也不碰本機儲存。簽名的實際點陣化不在單元測試進行：這個環境沒有 canvas，`getContext('2d')` 回 null，因此手寫、輸入文字與匯入圖片的產出由瀏覽器 spec 負責。像素層級的輸出保真由維運者執行的 `scripts/verify-pdf-signature-output.mjs` 量測後寫入 JSON，CI 只讀它；讀回用的 pdf.js 與工具內部是同一個程式庫，能證明幾何與透明度符合預期，不能證明其他閱讀器的顯示結果。合成文件全部由 `scripts/pdf-engine/fixtures.mjs` 產生，不使用任何真實 PDF。已知限制與刻意縮小的範圍（未打包標準字型、沒有縮圖列、表單欄位與 XFA 不在範圍）記錄於 `docs/research/010-pdf-signature-implementation.md`。
