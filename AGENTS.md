# 亂入中桌牌產生器：工作規則

給工作人員和各組作品團隊用。網址：https://breaking-doodles.github.io/sign-maker/

- 用繁體中文寫說明與註解，說明要簡單好懂。先讀 `README.md` 和 `docs/SPEC.md`。
- 不直接改 `main`：先開分支，平行開發用 worktree（放在 `.worktrees/`，已被忽略），通過 `npm test` 再合併。推送 `main` 會直接更新線上，推送前先取得使用者同意。
- 純靜態網站：HTML、CSS、原生 JavaScript。不加框架、不需要建置、不載入外部資源，全程 0 元。
- 這是**公開倉庫**，不要放密碼或金鑰。不要讀 `../sources-keys.json`。
- `assets/` 的 SVG 從 `../doodle-brand/` 複製，不要直接改。上線前先跑 `npm run brand:check`。
- 要多用一個素材：從 `../doodle-brand/` 複製進來，在 `brand-assets.json` 加一筆（`sha256` 填 `"new"`），再跑 `npm run brand:accept`。
- 每個給人開的頁面都要有連結分享用的 meta 標籤和 1200 × 630 預覽圖，寫法照 `../doodle-brand/美術規範.md` 第 09 節。
- 組織團隊 `idea` 對這個倉庫有 **Maintain** 權限，可以直接推送，所以更要遵守：先開分支，再發 Pull Request，通過檢查才合併到 `main`。合併到 `main` 會直接更新線上。
- 組織 `breaking-doodles` 的每個 GitHub 倉庫都要填 **About**：說明（格式「亂入中 Breaking Doodles — 名稱：一句說明」）、網址（有網站才填）和主題標籤（至少 `breaking-doodles`、`exhibition`）。新倉庫第一次推送時就一起設定，改名或換網址時也要更新。用 `gh repo edit` 設定。
- 改了功能要一起更新 `README.md`。
- 分工：Claude 規劃、審查與合併；codex 和 agy 寫程式並互相審查。
- `styles/kit.css`、`qr.js`、`qrcode.js` 是從 `doodle-brand/kit/` 複製來的，不要直接改。只改本工具寫在 `styles/tool.css`；共用外觀去 `doodle-brand` 改，再執行 `npm run brand:sync`。
