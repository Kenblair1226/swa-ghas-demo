# Azure DevOps 方案的設定步驟

先完成 [`setup-azure.md`](setup-azure.md)。以下步驟需要專案管理員權限；啟用 Advanced Security 需要 Project Collection Administrator，或具備 Advanced Security: manage settings 權限。

GitHub Advanced Security for Azure DevOps 只支援 Azure DevOps Services 的 Git 儲存庫。

## 1. 建立儲存庫並推送

在專案中建立 Git 儲存庫，把這個資料夾推上去（指令見根目錄 README）。推送前確認已經改好 `<TENANT_ID>`。

## 2. 啟用 Advanced Security

到 **Project settings > Repositories**，選這個 repo 的 **Settings**：

| 項目 | 設定 |
|---|---|
| Secret Protection | 啟用，並開啟 push protection |
| Code Security | 啟用 |

程式碼掃描使用 **advanced setup**，也就是這個 repo 的 `azure-pipelines.yml`。Default setup 只掃描預設分支，無法在 PR 階段把關。

## 3. 確認允許 Marketplace 工作

到 **Organization settings > Pipelines > Settings > Task restrictions**，確認 **Disable Marketplace tasks** 是關閉的。程式碼掃描與相依套件掃描的工作透過 Marketplace 發佈，停用後管線會回報找不到工作。

## 4. 建立變數群組

到 **Pipelines > Library > + Variable group**：

| 欄位 | 設定 |
|---|---|
| 名稱 | `swa-production`（要和 `azure-pipelines.yml` 一致） |
| 變數 | `SWA_DEPLOYMENT_TOKEN`，值為 Static Web App 的部署權杖，並按鎖頭圖示設為秘密 |

## 5. 建立 production 環境（部署前關卡）

到 **Pipelines > Environments > New environment**，名稱填 `production`，Resource 選 None。

接著在這個環境的 **Approvals and checks** 新增：

| 檢查 | 設定 |
|---|---|
| Approvals | 核准者選 IT／資安群組；取消勾選 **Allow approvers to approve their own runs** |
| Branch control | Allowed branches 填 `refs/heads/main` |

核准與檢查由環境的擁有者在網頁上設定，不在 YAML 裡，所以修改 `azure-pipelines.yml` 的人無法更動。

## 6. 建立管線

到 **Pipelines > New pipeline**，選 Azure Repos Git 與這個 repo，再選 **Existing Azure Pipelines YAML file**，路徑 `/azure-pipelines.yml`。

第一次執行時，管線會要求授權使用變數群組 `swa-production` 與環境 `production`，請由管理員按 **Permit**。

## 7. 設定 main 的分支原則（合併前關卡）

到 **Project settings > Repositories**，選這個 repo 的 **Policies**，在 Branch Policies 選 `main`：

| 原則 | 設定 |
|---|---|
| Require a minimum number of reviewers | 至少 1 位；取消勾選 **Allow requestors to approve their own changes** |
| Automatically included reviewers | 加入 IT／資安群組，設為 Required |
| Build Validation | 選上一步建立的管線，Policy requirement 設為 Required |
| Status Checks | 新增 `AdvancedSecurity/NewHighAndCritical`，Policy requirement 設為 Required |

說明：

- Azure Repos 沒有 CODEOWNERS 檔。指定審核者是用 **Automatically included reviewers**，可以加上路徑篩選，例如把 `/azure-pipelines.yml` 與 `/sites/staticwebapp.config.json` 另外指定給資安人員。
- `AdvancedSecurity/NewHighAndCritical` 會在 PR 帶入新的 critical 或 high 弱點時阻擋合併。它需要搭配含 Advanced Security 工作的 build validation，也就是上表的第三列。
- 另一個內建檢查 `AdvancedSecurity/AllHighAndCritical` 更嚴格：儲存庫只要有任何未解決的 critical 或 high 弱點就阻擋。導入初期建議先用 `NewHighAndCritical`。

## 8. 驗證設定

1. 在 `main` 手動執行管線。Scan 階段完成後，Deploy 階段應該停在等待核准；由 IT 核准後完成部署。
2. 到 **Repos > Advanced Security** 確認可以看到掃描結果頁面。
3. 開啟網站，確認登入行為符合 `setup-azure.md` 的驗證項目。

## 選用：防止管線被改掉掃描步驟

在 `production` 環境再加一個 **Required template** 檢查，要求管線必須沿用 IT 核可的範本。這樣即使有人修改 `azure-pipelines.yml` 拿掉掃描，也無法部署到正式環境。
