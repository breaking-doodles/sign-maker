// 檢查 sign.js 的版面計算和 qr.js 的網址、編碼與圖案尺寸。這些測試不用開瀏覽器。
import { test } from "node:test";
import assert from "node:assert/strict";
import { papers, fitText, qrLayout, isSnackSign, snackBox } from "../sign.js";
import { normalizeUrl, makeQR, markLayout } from "../qr.js";

test("補上 HTTPS、保留通訊埠並編碼中文", () => {
  assert.equal(normalizeUrl(" example.com:8080/畫 "), "https://example.com:8080/%E7%95%AB");
  assert.equal(normalizeUrl("HTTP://localhost:3000"), "http://localhost:3000/");
  assert.match(normalizeUrl("測試.tw"), /^https:\/\/xn--/);
});

test("拒絕空白、缺主機、其他協定和帳密", () => {
  for (const value of [" ", "https://", "http:///x", "a b", "ftp://example.com", "javascript:alert(1)", "mailto:a@b.com", "https://a:b@example.com"]) {
    assert.equal(normalizeUrl(value), null, value);
  }
});

test("先縮字，中文名稱才換行，保留完整字元", () => {
  // 假設每個字的寬度等於字級，讓斷行結果不受電腦安裝的字型影響。
  const fit = (text, wrap = true) => fitText(text, (s, n) => Array.from(s).length * n, 24, 10, 6, wrap);
  assert.deepEqual(fit("塗鴉牆"), { lines: ["塗鴉牆"], size: 8 });
  assert.deepEqual(fit("𠮷祥物合照"), { lines: ["𠮷祥物", "合照"], size: 8 });
  assert.equal(fit("吉祥物合照", false), null);
  assert.equal(fit("ABCDE"), null);
  assert.equal(fit("畫".repeat(9)), null);
});

test("七種直式紙張的解析度和畫布大小", () => {
  assert.equal(Object.keys(papers).length, 7);
  for (const p of Object.values(papers)) {
    assert.equal(p.dpi, p === papers.A3 ? 250 : 300);
    assert.ok(p.width < p.height && p.width * p.height <= 16_777_216);
    assert.equal(p.width, Math.round(p.mmWidth / 25.4 * p.dpi));
    assert.equal(p.height, Math.round(p.mmHeight / 25.4 * p.dpi));
  }
  assert.deepEqual([papers.A4.width, papers.A4.height], [2480, 3508]);
  assert.deepEqual([papers.A5.width, papers.A5.height], [1748, 2480]);
});

test("字標、文字與 QR 四格留白均離紙邊至少 8 mm", () => {
  for (const p of Object.values(papers)) {
    const { width, height, mmWidth, mmHeight } = p;
    const scale = width / 2480;
    const top = (height - 3508 * scale) / 2;
    // 把框線到四邊的像素距離換成公釐，檢查印表機需要的安全邊界。
    function safe(x, y, w, h) {
      assert.ok(Math.min(x, width - x - w) * mmWidth / width >= 8, p.name);
      assert.ok(Math.min(y, height - y - h) * mmHeight / height >= 8, p.name);
    }
    // A4 版面中心線上的字標、行動語、雙行名稱、說明與網址，取最大文字框。
    for (const [y, w, h] of [[340, 630, 230], [700, 1900, 350], [1117, 1660, 108 * 2.15],
                             [1365, 1870, 94], [3130, 1530, 56]]) {
      safe((width - w * scale) / 2, top + (y - h / 2) * scale, w * scale, h * scale);
    }
    // QR Code 從第 1 版的每邊 21 格到第 40 版的 177 格，每升一版多四格。
    for (let n = 21; n <= 177; n += 4) {
      const { cell, side } = qrLayout(width, n);
      assert.ok(Number.isInteger(cell) && cell > 0);
      assert.equal(side, cell * (n + 8));
      assert.ok(side <= width);
      safe(Math.round((width - side) / 2), Math.round(height / 2 + 470 * scale - side / 2), side, side);
      // 掃碼圖案的實際寬度只算本體，不含兩側留白。
      const body = cell * n * mmWidth / width;
      if (p === papers.A4) assert.ok(body >= 90);
      if (p === papers.A6 || p === papers["4x6"]) assert.ok(body >= 45);
    }
  }
});

test("只有「乖乖」會變成守護桌牌，零食包在面板內且不壓到文字", () => {
  assert.ok(isSnackSign("乖乖") && isSnackSign(" 乖乖 "));
  for (const title of ["", "乖", "乖乖牆", "塗鴉牆"]) assert.equal(isSnackSign(title), false, title);
  const { x, y, width, height } = snackBox;
  assert.equal(x + width / 2, 1240);
  assert.ok(y > 1365 + 94 / 2 && y + height < 140 + 3228);
});

test("預設及不放圖案時用 M，放圖案時用 H", () => {
  const href = "https://demo.olt.qzz.io/";
  assert.equal(makeQR(href).errorCorrectLevel, 0);
  assert.equal(makeQR(href, false).errorCorrectLevel, 0);
  assert.equal(makeQR(href, true).errorCorrectLevel, 2);
});

test("Logo 含底板不超過本體 22%，置中後避開三個定位角和分隔線", () => {
  for (const { width } of Object.values(papers)) {
    for (let count = 21; count <= 177; count += 4) {
      const { cell } = qrLayout(width, count);
      const body = count * cell;
      const mark = markLayout(count, cell);
      assert.ok(mark.width > 0 && mark.width <= body * 0.22);
      for (const length of [mark.width, mark.height]) {
        assert.ok((body - length) / 2 >= 8 * cell);
      }
      // 扣掉上下留白後才是圖案高度。比較比例時容許浮點數運算的小誤差。
      const logoHeight = mark.height - 2 * mark.padding;
      assert.ok(Math.abs(logoHeight / 8 - mark.padding) < 1e-8);
      assert.ok(Math.abs((mark.width - 2 * mark.padding) / logoHeight - 284 / 273) < 1e-8);
    }
  }
});
