# swa-ghas-demo：內部網站集中上架 Demo

把同仁用 AI 做的一頁式網站與管理頁面，集中放進一個儲存庫，經過自動資安掃描與 IT 審核後，自動部署到 Azure Static Web Apps，並限定公司帳號登入。

```
同仁開 PR → 自動資安掃描 → IT 審核並核准 → 自動部署 → 員工登入使用
```

同一個 repo 可以放在 **GitHub** 或 **Azure DevOps**，兩邊的設定檔都已備好，互不影響。

## 這個 repo 示範什麼

| 關卡 | GitHub | Azure DevOps |
|---|---|---|
| 推送時擋下金鑰 | Secret Protection：push protection | Secret Protection for Azure DevOps：push protection |
| 掃描未通過不得合併 | `.github/workflows/codeql.yml` 加上 ruleset | `azure-pipelines.yml` 的 Scan 階段加上分支原則 |
| IT 核准後才部署 | `.github/workflows/deploy-swa.yml` 加上 environment 審核 | `azure-pipelines.yml` 的 Deploy 階段加上環境核准 |
| 只有公司帳號能登入 | `sites/staticwebapp.config.json`（兩個平台共用） | 同左 |

## 資料夾結構

```
.
├── sites/                          會被部署的內容（整個資料夾上傳到 Static Web Apps）
│   ├── index.html                  入口頁，依 sites.json 列出所有網站
│   ├── sites.json                  已上架網站的清單
│   ├── staticwebapp.config.json    登入、路由與安全標頭（由 IT 管理）
│   ├── leave-dashboard/            範例：一頁式網站
│   └── asset-inventory/            範例：管理頁面
├── demo-samples/                   Demo 時要提交的範例（.sample 檔，不會被部署）
├── docs/
│   ├── setup-azure.md              共通：建立 Static Web App 與 Entra 登入
│   ├── setup-github.md             GitHub 方案的設定步驟
│   ├── setup-azure-devops.md       Azure DevOps 方案的設定步驟
│   ├── demo-script.md              Demo 劇本
│   └── review-checklist.md         IT 上架審核檢核表
├── .github/                        GitHub：工作流程、CODEOWNERS、PR 範本
├── .azuredevops/                   Azure DevOps：PR 範本
└── azure-pipelines.yml             Azure DevOps：掃描與部署管線
```

## 開始使用

1. **先改兩個預留值**
   - `sites/staticwebapp.config.json`：把 `<TENANT_ID>` 換成公司的 Microsoft Entra 租戶識別碼。
   - `.github/CODEOWNERS`：把 `@your-org/it-security` 換成實際的 IT／資安團隊（只用 Azure DevOps 可略過）。
2. **建立 Azure 資源**：依 [`docs/setup-azure.md`](docs/setup-azure.md) 建立 Standard 方案的 Static Web App 並設定 Entra 登入。
3. **選一個平台並完成設定**
   - GitHub：[`docs/setup-github.md`](docs/setup-github.md)
   - Azure DevOps：[`docs/setup-azure-devops.md`](docs/setup-azure-devops.md)
4. **照劇本 Demo**：[`docs/demo-script.md`](docs/demo-script.md)

推送到新的儲存庫：

```bash
git init -b main
git add .
git commit -m "Initial commit: SWA + GHAS demo"
git remote add origin <你的儲存庫網址>
git push -u origin main
```

## 同仁要怎麼上架一個網站

1. 建立分支，在 `sites/` 下新增一個資料夾（小寫英數與連字號，例如 `sites/room-usage/`），放入 `index.html`。
2. 在 `sites/sites.json` 加一筆資料，入口頁就會列出這個網站。
3. 開 Pull Request，填寫 PR 範本裡的說明。
4. 等掃描通過、IT 核准，合併後會自動部署。

## 本機預覽

```bash
cd sites
python3 -m http.server 8080
# 開啟 http://localhost:8080
```

本機預覽沒有登入功能，入口頁右上角不會顯示登入者；登入與路由規則要部署到 Static Web Apps 後才會生效。

## 使用前請先知道

- **這個 repo 的工作流程與管線尚未在實際的 GitHub、Azure DevOps 或 Azure 環境執行過。** 設定檔已通過語法檢查，欄位依官方文件撰寫；第一次執行時請預留調整時間，並在對客戶 Demo 前完整跑過一次。
- **Action 與工作的版本可能更新。** `actions/checkout@v6`、`github/codeql-action@v4`、`Azure/static-web-apps-deploy@v1` 是撰寫時查到的版本，使用前請確認。
- **GitHub 私有 repo 的 environment required reviewers 需要 GitHub Enterprise。** 其他方案的替代做法寫在 `docs/setup-github.md`。
- **需要 Static Web Apps 的 Standard 方案。** `staticwebapp.config.json` 使用自訂的 Entra 驗證，Free 方案不支援。
- **`sites/` 裡的資料都是虛構的。** 請不要把真實的業務資料或個資放進這個 Demo。
- **沒有納入 dependency review。** 範例網站是純 HTML，沒有套件清單；網站若有 `package.json`，建議再加上相依套件的檢查。
