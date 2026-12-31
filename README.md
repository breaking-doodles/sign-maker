<p align="center">
  <img src="assets/logo/logo-mark.svg" alt="亂入中 Breaking Doodles" width="84" />
</p>

<h1 align="center">亂入中 Breaking Doodles｜桌牌產生器</h1>

<p align="center">
  給工作人員和各組作品團隊，輸入作品資訊就能印出掃碼桌牌。<br />
  <strong>風格固定，不用自己排版。</strong>
</p>

<p align="center">
  <img alt="七種直式尺寸，250 或 300 dpi" src="https://img.shields.io/badge/Print-7_sizes_250_%2F_300_dpi-40c2c2?style=flat-square" />
  <img alt="Vanilla JS" src="https://img.shields.io/badge/Frontend-ES_Modules-40c2c2?style=flat-square&logo=javascript&logoColor=white" />
  <img alt="No build" src="https://img.shields.io/badge/Build-not_needed-e35097?style=flat-square" />
  <img alt="GitHub Pages" src="https://img.shields.io/badge/GitHub_Pages-auto_deploy-2088FF?style=flat-square&logo=githubactions&logoColor=white" />
</p>

<p align="center">
  <a href="https://breaking-doodles.github.io/sign-maker/"><strong>開啟桌牌產生器</strong></a>　·　
  <a href="#能做什麼">能做什麼</a>　·　
  <a href="#快速開始">快速開始</a>　·　
  <a href="#專案結構">專案結構</a>　·　
  <a href="#維護">維護</a>
</p>

![桌牌產生器](docs/images/page.jpg)

| A4：塗鴉牆 | A5：吉祥物合照 |
|:---:|:---:|
| <img src="docs/images/a4-wall.jpg" alt="塗鴉牆 A4 桌牌" width="300" /> | <img src="docs/images/a5-photo.jpg" alt="吉祥物合照 A5 桌牌" width="300" /> |

---

## 能做什麼

| | 功能 | 說明 |
|---|---|---|
| 🪧 | **即時預覽** | 依序設定文字、QR Code 和紙張尺寸。桌機右側可預覽、列印或下載，手機先顯示預覽，再列出設定 |
| ⚡ | **快速帶入** | 一鍵帶入塗鴉牆或吉祥物合照的內容，會蓋掉目前四個欄位 |
| 🔳 | **QR Code** | 保留完整網址。桌牌上的網址太長時只印主機名稱 |
| 🏃 | **中間圖案** | 預設不放。選 Logo、Bezier 或 Clipdrop 會提高容錯等級，列印前請先用手機掃一次 |
| 🎨 | **配色** | 黑（預設）、炭灰、墨青、深青、粉紅、主青底。不用黑色時，列印前請先用手機掃一次 |
| 🖨️ | **列印** | 七種直式尺寸，預設 A4，剛好一頁 |
| 💾 | **下載 PNG** | A3 用 250 dpi，其餘用 300 dpi。A4 為 2480 × 3508，A5 為 1748 × 2480 像素 |
| 🟢 | **隱藏桌牌** | 作品名稱只填「乖乖」，會變成放在機器旁的守護桌牌，沒有 QR Code |
| 🟢 | **404 彩蛋** | 在 404 頁點中間的「0」，它會變成乖乖，再被兩隻吉祥物吃掉。再點一次復原 |
| 📏 | **字數提醒** | 文字太長會先縮小或換行，還是放不下才提示縮短 |

> [!IMPORTANT]
> 列印前請先用手機掃預覽，確認網址正確。印表機設定選直式、邊界為零、比例 100%。

## 運作方式

```mermaid
flowchart LR
  A[輸入作品資訊] --> B[檢查網址與字數]
  B --> C[畫出桌牌與 QR Code]
  C --> D[列印直式桌牌]
  C --> E[下載 PNG]
```

---

## 快速開始

線上版直接開 https://breaking-doodles.github.io/sign-maker/ 。要在自己電腦上改，需要 **Node.js 20 以上**，不用安裝套件。

```powershell
npm start    # 本機預覽，開啟 http://127.0.0.1:4187/sign-maker/
npm test     # 執行檢查
```

---

## 專案結構

有 ★ 的是最常改的檔案。

```text
sign-maker/
├── sign.js              # ★ 版面、尺寸、斷行與 QR Code 定位
├── app.js               # ★ 快速帶入、提示、列印與下載
├── year.js              # 頁尾年份自動顯示今年，從 doodle-brand 複製
├── qr.js                # 網址整理、QR 配色、圖案與繪製（從 doodle-brand/kit 複製）
├── qrcode.js            # QR 編碼（從 doodle-brand/kit 複製，MIT 授權）
├── index.html           # 頁面，含連結分享用的 meta 標籤
├── 404.html             # 找不到頁面
├── styles/              # 樣式；色票在 tokens.css，字體在 fonts.css
├── assets/              # 從 doodle-brand 複製的素材，不要直接改
├── fonts/               # 字型與授權
├── tests/               # 自動檢查
├── tools/preview.mjs    # 本機預覽
└── docs/SPEC.md         # 規格
```

支援 A3、B4（JIS）、A4、B5（JIS）、A5、A6 和 4×6 相紙（102 × 152 mm）。版面以 A4 像素定位，依紙寬等比例縮放，垂直置中，多出的高度補青底。

---

## 維護

> [!WARNING]
> 合併到 `main` 會直接更新線上。請先開分支，再發 Pull Request。

- 上線前執行 `npm run brand:check`，確認素材和 `doodle-brand` 一致（兩個專案要放在同一層）。不一致時 GitHub 不會部署。
- 每天 09:27 GitHub 會自動同步素材並上線。404 範本有變時要手動改。
- 開發規則在 [`AGENTS.md`](AGENTS.md)。

## 授權

字型 Sarasa Mono TC 與 GenSekiGothic TW 採 SIL Open Font License 1.1，授權檔在 `fonts/`。`qrcode.js` 採 MIT 授權，條款寫在檔案開頭。
