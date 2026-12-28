# 共通設定：Azure Static Web Apps 與 Entra 登入

不論程式儲存庫用 GitHub 或 Azure DevOps，這一份都要先做。

## 1. 建立 Static Web App

在 Azure 入口網站建立 Static Web App：

| 欄位 | 設定 |
|---|---|
| Plan type | **Standard**（自訂驗證只有 Standard 提供） |
| Deployment source | **Other**（部署由這個 repo 的工作流程或管線負責，不需要 Azure 自動產生設定檔） |

建立後記下兩樣東西：

- **網站網址**：Overview 頁的 URL，例如 `https://<名稱>.azurestaticapps.net`。
- **部署權杖**：Overview 頁的 **Manage deployment token**。這是機密，只貼到下面指定的位置，不要寫進任何檔案。

## 2. 註冊 Entra 應用程式

在 Microsoft Entra 系統管理中心建立 App registration：

1. **Supported account types** 選「僅此組織目錄中的帳戶」（單一租戶）。
2. **Redirect URI** 選 Web，填入 `https://<你的網站網址>/.auth/login/aad/callback`。
3. 在 **Authentication** 勾選 **ID tokens**。
4. 在 **Certificates & secrets** 建立一組 client secret，記下它的值。
5. 記下 **Application (client) ID** 與 **Directory (tenant) ID**。

## 3. 把設定填進 Static Web App

在 Static Web App 的 **Settings > Environment variables** 新增兩個應用程式設定：

| 名稱 | 值 |
|---|---|
| `AZURE_CLIENT_ID` | 上一步的 Application (client) ID |
| `AZURE_CLIENT_SECRET` | 上一步的 client secret 值 |

這兩個名稱要和 `sites/staticwebapp.config.json` 裡的 `clientIdSettingName`、`clientSecretSettingName` 一致。client secret 只存在這裡，不進版控。

## 4. 修改 `sites/staticwebapp.config.json`

把 `openIdIssuer` 裡的 `<TENANT_ID>` 換成公司的 Directory (tenant) ID，然後 commit。

這個檔案做了四件事：

| 區段 | 作用 |
|---|---|
| `auth` | 使用自訂的 Entra provider，只接受指定租戶的帳號。使用自訂註冊後，預設的 provider 會全部停用。 |
| `routes` | `/*` 要求 `authenticated` 角色，未登入者看不到任何內容。 |
| `responseOverrides` | 未登入時自動導向 Entra 登入頁，登入後回到原本的頁面。 |
| `globalHeaders` | 安全標頭。Content-Security-Policy 只允許載入同網站的腳本與連線，外部 CDN 腳本與對外的 API 呼叫預設都會被瀏覽器擋下。 |

網站如果確實需要外部來源，必須修改這個檔案；這個檔案的變更只有 IT 能核准，所以等於每一個外部來源都經過 IT 審核。

## 5. 選用：只讓特定群組登入

預設情況下，租戶內所有帳號都能登入。要再縮小範圍，可以在 Entra 的 **Enterprise applications** 找到這個應用程式，把 **Assignment required** 設為 Yes，再指派可以使用的使用者或群組。

## 驗證

部署完成後：

- 用無痕視窗開啟網站，應該被導向公司的登入頁。
- 以公司帳號登入後看到入口頁，右上角顯示帳號。
- 以非公司的 Microsoft 帳號登入，應該被拒絕。
