# 亂入中桌牌產生器

[開啟桌牌產生器](https://breaking-doodles.github.io/sign-maker/)

1. 預設顯示塗鴉牆。可按「吉祥物合照」換範例，快速帶入會覆蓋四個欄位。
2. 填作品名稱和網址。網址只接受 HTTP 或 HTTPS，省略開頭會補上 https://。行動語留空會用「掃我畫一張」，說明可留空。
3. 選 A4 或 A5，掃描預覽確認連結。長網址在桌牌上只顯示主機名稱，QR Code 保留完整網址。文字放不下時請依提示縮短。
4. 按「列印」，確認紙張一致、直式、邊界為零。也可下載原尺寸 PNG，以 300 dpi 排印，A4 為 2480 × 3508，A5 為 1748 × 2480 像素。

## 本機預覽與修改

使用 Node.js 20 以上，在專案目錄執行 `npm start`，開啟 http://127.0.0.1:4187/sign-maker/ 。按 Ctrl+C 停止。不需安裝套件或建置。

- 修改欄位與畫面請看 `index.html`、`styles/tool.css`。
- 修改範例、驗證提示與輸出操作請看 `app.js`。
- 修改尺寸、斷行、桌牌位置及 QR Code 留白請看 `sign.js`。版面以 A4 像素定位，A5 等比例縮放。品牌 SVG 請從 doodle-brand 同步。
- 執行 `npm test` 檢查排版函式、網址、檔案和分享標籤。上線前在與 doodle-brand 並列的專案目錄執行 `npm run brand:check`。

Sarasa Mono TC 和 GenSekiGothic TW 字型及各自的 SIL OFL 1.1 授權文件都在 `fonts/`。
