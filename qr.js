import QRCode from "./qrcode.js";

export function normalizeUrl(input) {
  let value = input.trim();
  if (!value || /[\s\\]/.test(value)) return null;
  if (!/^https?:\/\//i.test(value)) {
    if (/^[a-z][\w+.-]*:/i.test(value) && !/^(localhost|[^/:]+\.[^/:]+):\d+(?:[/?#]|$)/i.test(value)) return null;
    value = "https://" + value;
  }
  if (!/^https?:\/\/[^/?#]/i.test(value)) return null;
  try {
    const url = new URL(value);
    return url.username || url.password || url.hostname.includes("..") ? null : url.href;
  } catch {
    return null;
  }
}

export const qrMarks = {
  logo: { name: "Logo", src: "assets/logo/logo-mark.svg", ratio: 284 / 273 },
  bezier: { name: "Bezier", src: "assets/mascots/bezier-sticker.svg", ratio: 171 / 149 },
  clipdrop: { name: "Clipdrop", src: "assets/mascots/clipdrop-sticker.svg", ratio: 277 / 124 },
};

// 主青在白底上的對比只有約 2:1，所以只當底色，搭配黑方格（用炭灰有些掃描程式讀不到）。
export const qrColors = {
  black: { name: "黑", dark: "#1f1f1f", light: "#ffffff" },
  charcoal: { name: "炭灰", dark: "#414141", light: "#ffffff" },
  tealInk: { name: "墨青", dark: "#006f73", light: "#ffffff" },
  deepTeal: { name: "深青", dark: "#147f83", light: "#ffffff" },
  pink: { name: "粉紅", dark: "#e35097", light: "#ffffff" },
  teal: { name: "主青底", dark: "#1f1f1f", light: "#40c2c2" },
};

export function makeQR(href, hasMark = false) {
  const qr = new QRCode(-1, hasMark ? 2 : 0);
  qr.addData(href);
  qr.make();
  return qr;
}

export function markLayout(count, cell, ratio = qrMarks.logo.ratio) {
  const logoWidth = Math.floor(count * cell * 0.22);
  // 四邊各留圖高的 1/8，底板寬高比為 (ratio + 0.25) / 1.25。
  // 固定面積時，寬度隨寬高比的平方根增加。兩側各保留八格給定位角。
  const limit = (count - 16) * cell;
  const scale = Math.sqrt((ratio + 0.25) / (qrMarks.logo.ratio + 0.25));
  const width = Math.min(Math.floor(logoWidth * scale), limit, limit * (ratio + 0.25) / 1.25);
  const imageHeight = width / (ratio + 0.25);
  const padding = imageHeight / 8;
  return { width, height: imageHeight + 2 * padding, padding };
}

// Safari 對 SVG 呼叫 decode() 可能失敗，改等 onload。
export function loadImage(src) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("圖案載入失敗：" + src));
    image.src = src;
  });
}

export function drawQR(ctx, qr, { x, y, cell, color = qrColors.black, mark }) {
  const count = qr.getModuleCount();
  const side = (count + 8) * cell;
  ctx.save();
  // 直接用輸出像素畫方格，避免縮放造成模糊邊緣。
  ctx.resetTransform();
  ctx.fillStyle = color.light;
  ctx.fillRect(x, y, side, side);
  ctx.fillStyle = color.dark;
  for (let row = 0; row < count; row++) {
    for (let col = 0; col < count; col++) {
      if (qr.isDark(row, col)) ctx.fillRect(x + (col + 4) * cell, y + (row + 4) * cell, cell, cell);
    }
  }
  if (mark) {
    const { width: w, height: h, padding } = markLayout(count, cell, mark.ratio);
    const left = x + (side - w) / 2;
    const top = y + (side - h) / 2;
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.roundRect(left, top, w, h, padding);
    ctx.fill();
    ctx.drawImage(mark.image, left + padding, top + padding, w - 2 * padding, h - 2 * padding);
  }
  ctx.restore();
}
