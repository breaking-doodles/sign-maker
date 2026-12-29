import QRCode from "./qrcode.js";

export const papers = {
  A4: { width: 2480, height: 3508 },
  A5: { width: 1748, height: 2480 },
};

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

export function fitText(text, measure, width, max, min, wrap = false) {
  function fit(lines, limit) {
    for (let size = limit; size >= min; size -= 2) {
      if (lines.every(line => measure(line, size) <= width)) return { lines, size };
    }
    return null;
  }

  const single = fit([text], max);
  if (single || !wrap || measure(text, min) > 2 * width || !/\p{Script=Han}/u.test(text)) return single;
  const chars = Array.from(new Intl.Segmenter("zh-TW").segment(text), part => part.segment);
  const mid = Math.ceil(chars.length / 2);
  // 混排英文時，兩行的視覺中點不一定在字數的一半。
  let best = null;
  for (let i = 1; i < chars.length; i++) {
    const lines = [chars.slice(0, i).join("").trim(), chars.slice(i).join("").trim()];
    if (!lines.every(Boolean) || lines.some(line => measure(line, min) > width)) continue;
    const candidate = fit(lines, Math.min(max, 108));
    if (!best || candidate.size > best.size ||
        (candidate.size === best.size && Math.abs(i - mid) < best.distance)) {
      best = { ...candidate, distance: Math.abs(i - mid) };
    }
  }
  return best && { lines: best.lines, size: best.size };
}

export function qrLayout(width, count) {
  const cell = Math.floor(1540 * width / 2480 / (count + 8));
  return { cell, side: cell * (count + 8) };
}

export function makeQR(href, showMark = false) {
  const qr = new QRCode(-1, showMark ? 2 : 0);
  qr.addData(href);
  qr.make();
  return qr;
}

export function markLayout(count, cell) {
  // 以原始 SVG 的 viewBox 計算比例，避免瀏覽器替無尺寸的 SVG 套用預設大小。
  const ratio = 284 / 273;
  const width = Math.floor(count * cell * 0.22);
  const logoHeight = width / (ratio + 0.5);
  const padding = logoHeight / 4;
  return { width, height: logoHeight + 2 * padding, padding };
}

function drawQR(ctx, href, mark) {
  const qr = makeQR(href, !!mark);
  const count = qr.getModuleCount();
  const { width, height } = ctx.canvas;
  const { cell, side } = qrLayout(width, count);
  const x = Math.round((width - side) / 2);
  const y = Math.round(height / 2 + 470 * width / 2480 - side / 2);
  // 直接用輸出像素畫方格，避免縮放造成模糊邊緣。
  ctx.resetTransform();
  ctx.fillStyle = "#fff";
  ctx.fillRect(x, y, side, side);
  ctx.fillStyle = "#1f1f1f";
  for (let row = 0; row < count; row++) {
    for (let col = 0; col < count; col++) {
      if (qr.isDark(row, col)) ctx.fillRect(x + (col + 4) * cell, y + (row + 4) * cell, cell, cell);
    }
  }
  if (mark) {
    const { width: w, height: h, padding } = markLayout(count, cell);
    const left = x + (side - w) / 2;
    const top = y + (side - h) / 2;
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.roundRect(left, top, w, h, padding);
    ctx.fill();
    ctx.drawImage(mark, left + padding, top + padding, w - 2 * padding, h - 2 * padding);
  }
}

// Safari 對 SVG 呼叫 decode() 可能失敗，改等 onload。
function loadImage(src) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("圖案載入失敗：" + src));
    image.src = src;
  });
}
const image = path => loadImage("assets/" + path + ".svg");

const heading = '700 100px "Sarasa Mono TC", sans-serif';
const body = '400 100px "GenSekiGothic TW", sans-serif';
let artwork;

export async function render(canvas, { action, title, description, href, paper, showMark }, current) {
  artwork ??= Promise.all([
    image("logo/wordmark-zh"), image("mascots/bezier-sticker"), image("mascots/clipdrop-sticker"),
    image("shapes/ring-dotted-pink"), image("shapes/starburst"),
  ]).catch(error => {
    artwork = null; // 網路恢復後，改一下欄位就能重試。
    throw error;
  });
  const [[logo, bezier, clipdrop, ring, star], mark] = await Promise.all([
    artwork, showMark ? image("logo/logo-mark") : null,
    document.fonts.load(heading, action + title), document.fonts.load(body, description + href),
  ]);
  if (!current()) return;

  const ctx = canvas.getContext("2d");
  function layout(text, font, width, max, min, wrap) {
    ctx.font = font;
    return fitText(text, (line, size) => ctx.measureText(line).width * size / 100, width, max, min, wrap);
  }
  const call = layout(action, heading, 1900, 350, 180);
  const name = layout(title, heading, 1660, 156, 78, true);
  const note = layout(description, body, 1870, 94, 54);
  const link = layout(href, body, 1530, 56, 40) || layout(new URL(href).hostname, body, 1530, 56, 40);
  if (!call) return "行動語太長，請縮短。";
  if (!name) return "作品名稱太長，請縮短。";
  if (!note) return "說明太長，請縮短。";
  if (!link) return "網址的主機名稱太長，請換短一點的網址。";

  const { width, height } = papers[paper];
  canvas.width = width;
  canvas.height = height;
  const scale = width / 2480;
  ctx.fillStyle = "#40c2c2";
  ctx.fillRect(0, 0, width, height);
  ctx.setTransform(scale, 0, 0, scale, 0, (height - 3508 * scale) / 2);

  function panel(x, y, w, h, radius, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, radius);
    ctx.fill();
  }
  function write({ lines, size }, y, font = heading, color = "#414141") {
    ctx.font = font.replace("100px", size + "px");
    ctx.fillStyle = color;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    lines.forEach((line, i) => ctx.fillText(line, 1240, y + (i - (lines.length - 1) / 2) * size * 1.15));
  }

  panel(130, 140, 2220, 3228, 200, "#f6f8f7");
  ctx.drawImage(ring, -180, -250, 760, 760);
  ctx.drawImage(ring, 2050, 2840, 850, 850);
  ctx.drawImage(star, 300, 255, 230, 230);
  ctx.drawImage(star, 2100, 2580, 250, 250);
  ctx.drawImage(logo, 925, 225, 630, 230);
  ctx.drawImage(clipdrop, 1710, 110, 740, 331);
  ctx.drawImage(bezier, 12, 2860, 444, 387);
  panel(305, 960, 1870, 314, 100, "#006f73");
  write(call, 700);
  write(name, 1117, heading, "#fff");
  write(note, 1365, body);
  write(link, 3130, body);
  try {
    drawQR(ctx, href, mark);
  } catch {
    return "網址太長，請縮短後再試。";
  }
}
