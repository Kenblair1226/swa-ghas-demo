# GitHub 方案的設定步驟

先完成 [`setup-azure.md`](setup-azure.md)。以下步驟需要 repo 的管理員權限。

## 1. 建立儲存庫並推送

在組織下建立**私有** repo，把這個資料夾推上去（指令見根目錄 README）。推送前確認已經改好 `CODEOWNERS` 與 `<TENANT_ID>`。

## 2. 啟用 Advanced Security

到 **Settings > Advanced Security**：

| 項目 | 設定 |
|---|---|
| Secret Protection | 啟用，並開啟 **Push protection** |
| Code Security | 啟用 |
| CodeQL analysis | 使用 **Advanced** 設定。這個 repo 已經有 `.github/workflows/codeql.yml`，不要同時啟用 default setup |

## 3. 建立 production environment（部署前關卡）

到 **Settings > Environments > New environment**，名稱填 `production`（要和 `deploy-swa.yml` 一致）：

| 項目 | 設定 |
|---|---|
| Required reviewers | 指定 IT／資安團隊 |
| Prevent self-review | 勾選，提交者不能核准自己的部署 |
| Deployment branches and tags | 選 Selected branches，只允許 `main` |
| Environment secrets | 新增 `AZURE_STATIC_WEB_APPS_API_TOKEN`，值為 Static Web App 的部署權杖 |

部署權杖請存成 **environment secret**，不要存成 repository secret。這樣在 IT 核准之前，部署工作讀不到權杖。

> 私有 repo 的 required reviewers 需要 GitHub Enterprise。見本頁最後的替代做法。

## 4. 建立 main 的 ruleset（合併前關卡）

到 **Settings > Rules > Rulesets > New branch ruleset**，目標分支選預設分支，Enforcement status 設為 Active：

| 規則 | 設定 |
|---|---|
| Restrict deletions | 啟用 |
| Block force pushes | 啟用 |
| Require a pull request before merging | Required approvals 設為 1；勾選 **Require review from Code Owners** |
| Require code scanning results | 工具選 **CodeQL**；Security alerts 門檻選 **High or higher** |

設定之後，以下情況 PR 都無法合併：CodeQL 發現達到門檻的警示、分析尚未完成、或 PR 沒有 CodeQL 結果。

## 5. 驗證設定

1. 到 **Actions** 確認 CodeQL 在 `main` 上已經成功跑過一次。
2. 手動執行 **Deploy to Azure Static Web Apps**（Run workflow）。工作應該停在等待核准；由 IT 核准後完成部署。
3. 開啟網站，確認登入行為符合 `setup-azure.md` 的驗證項目。

## 沒有 GitHub Enterprise 時的替代做法

在 GitHub Team 的私有 repo，environment 可以建立，但 required reviewers 無法使用，部署工作不會暫停等待核准。這時 IT 的把關改放在合併前：

- 保留第 4 步的 ruleset：至少 1 位核准，並要求 Code Owners 審核。
- `CODEOWNERS` 已經把所有路徑指定給 IT 團隊，所以每個 PR 都要 IT 核准才能合併。
- 合併到 `main` 之後會直接部署，因此「合併」就等於「核准上線」。

部署權杖仍然建議存成 environment secret，並把 deployment branches 限制為 `main`。
