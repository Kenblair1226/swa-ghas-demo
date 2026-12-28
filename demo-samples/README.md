# demo-samples：Demo 用的範例檔

這個資料夾放 Demo 時要「提交進來」的範例網站。

- 所有檔案都以 `.sample` 結尾。這樣它們平常不會被當成程式碼掃描，也不在 `sites/` 裡，所以不會被部署。
- Demo 時把檔案複製到 `sites/<網站名稱>/`，並去掉 `.sample`，就成為一個待上架的網站。

| 資料夾 | 用途 | 預期結果 |
|---|---|---|
| `01-hardcoded-secret/` | 金鑰寫死在前端 | 推送時被 push protection 擋下 |
| `02-code-injection/` | 把網址內容交給 `eval()` | PR 上出現 CodeQL 警示，無法合併 |
| `03-good-site/` | 沒有問題的網站 | 掃描通過，IT 核准後自動上線 |

操作步驟請看 [`docs/demo-script.md`](../docs/demo-script.md)。
