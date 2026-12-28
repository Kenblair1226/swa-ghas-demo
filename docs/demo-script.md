# Demo 劇本

三個情境，GitHub 與 Azure DevOps 使用相同的 git 指令，差別只在網頁上看到的畫面。

| 情境 | 展示的關卡 | 結果 |
|---|---|---|
| 一、寫死的金鑰 | Push protection | 推送被擋下，金鑰進不了儲存庫 |
| 二、程式碼弱點，修正後上線 | 合併前關卡、IT 審核、部署前關卡、登入 | 先被擋，修正後走完整個流程 |
| 三、沒有問題的網站（短版） | IT 審核、部署前關卡、登入 | 直接走完整個流程 |

時間有限時，做情境一加情境三即可。

## Demo 前檢查

- [ ] 已完成 `setup-azure.md`，以及 `setup-github.md` 或 `setup-azure-devops.md`。
- [ ] `main` 上的掃描與部署都成功跑過一次，網站可以用公司帳號登入。
- [ ] 準備兩個身分：一個扮演提交的同仁，一個扮演 IT 審核者。提交者不能核准自己的變更。
- [ ] 情境一需要一組**測試用權杖**（見下方）。
- [ ] 整份劇本事先完整跑過一次。

### 準備測試用權杖

Push protection 只會擋下它認得的權杖格式，隨手打的字串不會觸發。請準備一組真的、但沒有任何權限的權杖：

- **GitHub**：建立一組 fine-grained personal access token，不授予任何 repo 存取權，效期選最短。
- **Azure DevOps**：建立一組個人存取權杖，範圍選最小，效期選最短。

**Demo 結束後立刻撤銷這組權杖**，不論推送有沒有被擋下。各平台支援的權杖類型不同，請先在測試分支確認這組權杖會被擋下。

## 情境一：寫死的金鑰被擋下

說明：「AI 幫我做了一個業務週報頁面，它把 API 金鑰直接寫在程式裡。」

```bash
git switch main && git pull
git switch -c demo/sales-report
mkdir -p sites/sales-report
cp demo-samples/01-hardcoded-secret/index.html.sample sites/sales-report/index.html
```

打開 `sites/sales-report/index.html`，把 `__在這裡貼上測試用權杖__` 換成測試用權杖，然後：

```bash
git add sites/sales-report
git commit -m "Add sales report page"
git push -u origin demo/sales-report
```

**預期結果**：推送被拒絕，訊息指出偵測到的機密類型、檔案與行號。金鑰沒有進到儲存庫。

講解重點：

- 同仁在推送的當下就知道原因，不必等 IT 事後通知。
- 畫面上可能出現「略過保護」的選項。可以說明略過會留下紀錄，並且可以設定成需要審核；Demo 時不要略過。
- 正確的修正不是把金鑰藏得更好。靜態網頁的內容對登入者完全可見，金鑰不該放在前端；需要呼叫後端服務時，改由 Static Web Apps 的 API 代為呼叫。

收尾：

```bash
git reset --soft HEAD~1            # 取消含金鑰的 commit
git restore --staged sites/sales-report
rm -r sites/sales-report
git switch main
git branch -D demo/sales-report
```

然後撤銷測試用權杖。

## 情境二：程式碼弱點無法合併，修正後上線

說明：「這次是一個報價試算頁面，沒有金鑰，但 AI 用了一個危險的寫法。」

### 步驟 1：提交有弱點的網站

```bash
git switch main && git pull
git switch -c feature/quote-calculator
mkdir -p sites/quote-calculator
cp demo-samples/02-code-injection/index.html.sample sites/quote-calculator/index.html
cp demo-samples/02-code-injection/calc.js.sample sites/quote-calculator/calc.js
```

在 `sites/sites.json` 的陣列最後加一筆（記得在前一筆後面補逗號）：

```json
{
  "path": "quote-calculator/",
  "title": "報價試算",
  "description": "輸入單價、數量與折扣，計算報價金額。",
  "owner": "業務部",
  "type": "一頁式網站"
}
```

```bash
git add sites
git commit -m "Add quote calculator"
git push -u origin feature/quote-calculator
```

推送成功（沒有金鑰）。接著開 Pull Request 到 `main`，填寫 PR 範本。

### 步驟 2：掃描擋下合併

**預期結果**：

| | GitHub | Azure DevOps |
|---|---|---|
| 掃描 | PR 的 checks 出現 CodeQL，回報 `calc.js` 的 code injection | Build validation 執行管線的 Scan 階段 |
| 看到警示的位置 | PR 頁面與 Security 分頁 | PR 頁面的註解 |
| 無法合併的原因 | Ruleset 的 code scanning 規則未通過 | Status check `AdvancedSecurity/NewHighAndCritical` 未通過 |

講解重點：`calc.js` 把網址 `#` 後面的內容交給 `eval()` 執行，任何人都能用一條連結讓開啟頁面的同仁執行任意程式碼。這不是靠同仁自律，而是規則不讓它合併。

### 步驟 3：修正並通過掃描

```bash
cp demo-samples/02-code-injection/calc.fixed.js.sample sites/quote-calculator/calc.js
git commit -am "Replace eval with explicit arithmetic"
git push
```

**預期結果**：掃描重新執行並通過，警示消失。

### 步驟 4：IT 審核

切換到 IT 審核者的身分，對照 [`review-checklist.md`](review-checklist.md) 審核後核准 PR，然後合併。

講解重點：掃描通過不代表可以上線。頁面裡有沒有真實資料、誰可以看，這些工具不會判斷，要靠 IT 的檢核表。

### 步驟 5：IT 核准部署

**預期結果**：合併後部署自動開始，但停在等待核准。

| | GitHub | Azure DevOps |
|---|---|---|
| 位置 | Actions 的 Deploy to Azure Static Web Apps | Pipelines 的 Deploy 階段 |
| 動作 | Review deployments，核准 `production` | 在 Approvals 按 Approve |

IT 核准後部署完成。提交者自己無法核准。

### 步驟 6：登入使用

1. 用無痕視窗開啟網站，被導向公司的登入頁。
2. 以公司帳號登入，入口頁出現「報價試算」。
3. 回到儲存庫，展示這次上線留下的紀錄：誰提交、掃描結果、誰核准 PR、誰核准部署、何時上線。

## 情境三：沒有問題的網站（短版）

```bash
git switch main && git pull
git switch -c feature/room-usage
mkdir -p sites/room-usage
cp demo-samples/03-good-site/index.html.sample sites/room-usage/index.html
```

在 `sites/sites.json` 加一筆：

```json
{
  "path": "room-usage/",
  "title": "會議室使用統計",
  "description": "本週各會議室的使用率。",
  "owner": "總務部",
  "type": "一頁式網站"
}
```

```bash
git add sites
git commit -m "Add room usage page"
git push -u origin feature/room-usage
```

開 PR 後，從情境二的步驟 4 接著做：IT 審核、合併、核准部署、登入確認。

## Demo 後重置

要讓 repo 回到初始狀態，開一個 PR 移除 Demo 時新增的資料夾，並把 `sites/sites.json` 改回原本的兩筆：

```bash
git switch main && git pull
git switch -c chore/reset-demo
git rm -r sites/quote-calculator sites/room-usage
# 編輯 sites/sites.json，移除 Demo 時加入的項目
git commit -am "Reset demo"
git push -u origin chore/reset-demo
```

這個 PR 同樣要經過掃描、審核與核准部署。
