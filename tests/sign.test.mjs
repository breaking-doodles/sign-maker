import { test } from "node:test";
import assert from "node:assert/strict";
import { normalizeUrl, papers, fitText, qrLayout, makeQR, markLayout } from "../sign.js";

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
  const fit = (text, wrap = true) => fitText(text, (s, n) => Array.from(s).length * n, 24, 10, 6, wrap);
  assert.deepEqual(fit("塗鴉牆"), { lines: ["塗鴉牆"], size: 8 });
  assert.deepEqual(fit("𠮷祥物合照"), { lines: ["𠮷祥物", "合照"], size: 8 });
  assert.equal(fit("吉祥物合照", false), null);
  assert.equal(fit("ABCDE"), null);
  assert.equal(fit("畫".repeat(9)), null);
});

test("兩種紙張皆保留四格白邊，A4 黑格區寬至少 90 mm", () => {
  assert.deepEqual(papers.A4, { width: 2480, height: 3508 });
  assert.deepEqual(papers.A5, { width: 1748, height: 2480 });
  for (const { width } of Object.values(papers)) {
    for (let n = 21; n <= 177; n += 4) {
      const { cell, side } = qrLayout(width, n);
      assert.ok(Number.isInteger(cell) && cell > 0);
      assert.equal(side, cell * (n + 8));
      assert.ok(side <= width * 1540 / 2480);
      if (width === 2480) assert.ok(cell * n * 25.4 / 300 >= 90);
    }
  }
});

test("預設及關閉 Logo 時用 M，開啟時用 H", () => {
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
      const logoHeight = mark.height - 2 * mark.padding;
      assert.ok(Math.abs(logoHeight / 4 - mark.padding) < 1e-8);
      assert.ok(Math.abs((mark.width - 2 * mark.padding) / logoHeight - 284 / 273) < 1e-8);
    }
  }
});
