// 依照 app.js 傳來的紙張和文字排版，畫到預覽畫布上。QR Code 由 qr.js 編碼和繪製。
import { drawQR, loadImage, makeQR } from "./qr.js";

// 每英吋是 25.4 公釐。列印用公釐，畫布用換算後的整數像素。
function paper(name, mmWidth, mmHeight, dpi = 300) {
  const px = mm => Math.round(mm / 25.4 * dpi);
  return { name, mmWidth, mmHeight, dpi, width: px(mmWidth), height: px(mmHeight) };
}

export const papers = {
  // iPhone 畫布上限為 16,777,216 像素，A3 降到 250 dpi。
  A3: paper("A3", 297, 420, 250),
  B4: paper("B4（JIS）", 257, 364),
  A4: paper("A4", 210, 297),
  B5: paper("B5（JIS）", 182, 257),
  A5: paper("A5", 148, 210),
  A6: paper("A6", 105, 148),
  "4x6": paper("4×6 相紙", 102, 152),
};

// 先試單行縮字。允許換行且含漢字時，才考慮分成兩行。放得下就回傳各行文字和字級，否則回傳 null。
export function fitText(text, measure, width, max, min, wrap = false) {
  function fit(lines, limit) {
    for (let size = limit; size >= min; size -= 2) {
      if (lines.every(line => measure(line, size) <= width)) return { lines, size };
    }
    return null;
  }

  const single = fit([text], max);
  if (single || !wrap || measure(text, min) > 2 * width || !/\p{Script=Han}/u.test(text)) return single;
  // 按看得見的字元切分，避免把組合字元拆到兩行。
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

// count 是本體每邊的格數。兩端各留四格，所以整張圖的邊長 side 要多算八格。
export function qrLayout(width, count) {
  // 讓 4×6 相紙的 21 格 QR 每格至少 26 像素，本體才有 45 mm。
  const cell = Math.floor(1552 * width / 2480 / (count + 8));
  return { cell, side: cell * (count + 8) };
}

// 彩蛋：作品名稱只填「乖乖」，就變成放在機器旁的守護桌牌，沒有 QR Code。
export const isSnackSign = title => title.trim() === "乖乖";
export const snackText = { action: "機器運作中", title: "請勿食用", description: "有乖乖在，機器要乖喔" };
// 零食包放在原本 QR Code 的位置，座標以 2480 寬的版面計算。
export const snackBox = { x: 675, y: 1525, width: 1130, height: 1130 * 208 / 168 };

const image = path => loadImage("assets/" + path + ".svg");

const heading = '700 100px "Sarasa Mono TC", sans-serif';
const body = '400 100px "GenSekiGothic TW", sans-serif';
let artwork;

// 文字放不下或 QR Code 產生失敗時，回傳給使用者看的提示。素材載入失敗則交給 app.js 捕捉。
export async function render(canvas, { action, title, description, href, paper, mark, color }, current) {
  const snack = isSnackSign(title);
  if (snack) {
    ({ action, title, description } = snackText);
    href = "";
    mark = null;
  }
  // 連續打字時共用同一個 Promise，前一批固定插圖還沒載完也不用重抓。
  artwork ??= Promise.all([
    image("logo/wordmark-zh"), image("mascots/bezier-sticker"), image("mascots/clipdrop-sticker"),
    image("shapes/ring-dotted-pink"), image("shapes/starburst"),
  ]).catch(error => {
    artwork = null; // 網路恢復後，改一下欄位就能重試。
    throw error;
  });
  const [[logo, bezier, clipdrop, ring, star], markImage, bag] = await Promise.all([
    artwork, mark ? loadImage(mark.src) : null, snack ? image("mascots/snack-bag") : null,
    document.fonts.load(heading, action + title), document.fonts.load(body, description + href),
  ]);
  // 等待期間可能又改了欄位，過期的結果要在動到共用畫布前丟掉。
  if (!current()) return;

  const ctx = canvas.getContext("2d");
  // 兩套字型都先用 100px 量寬，再按候選字級換算。確定排版後才由 write 換成實際字級。
  function layout(text, font, width, max, min, wrap) {
    ctx.font = font;
    return fitText(text, (line, size) => ctx.measureText(line).width * size / 100, width, max, min, wrap);
  }
  const call = layout(action, heading, 1900, 350, 180);
  const name = layout(title, heading, 1660, 156, 78, true);
  const note = layout(description, body, 1870, 94, 54);
  // 印在紙上的網址太長才改印主機名稱，QR Code 仍用完整網址。
  const link = snack || layout(href, body, 1530, 56, 40) || layout(new URL(href).hostname, body, 1530, 56, 40);
  if (!call) return "行動語太長，請縮短。";
  if (!name) return "作品名稱太長，請縮短。";
  if (!note) return "說明太長，請縮短。";
  if (!link) return "網址的主機名稱太長，請換短一點的網址。";

  const { width, height } = papers[paper];
  canvas.width = width;
  canvas.height = height;
  // 以 A4 的 2480 × 3508 像素為基準。先鋪滿底色，再按紙寬縮放，把版面上下置中。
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
  // y 是整段文字的中心。分兩行時，兩行中心相距字級的 1.15 倍。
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
  if (snack) {
    ctx.drawImage(bag, snackBox.x, snackBox.y, snackBox.width, snackBox.height);
    return;
  }
  write(link, 3130, body);
  try {
    const qr = makeQR(href, !!mark);
    const { cell, side } = qrLayout(width, qr.getModuleCount());
    // drawQR 會取消畫布縮放，所以這裡直接算出左上角在輸出圖上的整數像素座標。
    const x = Math.round((width - side) / 2);
    const y = Math.round(height / 2 + 470 * width / 2480 - side / 2);
    drawQR(ctx, qr, { x, y, cell, color, mark: mark && { image: markImage, ratio: mark.ratio } });
  } catch {
    return "網址太長，請縮短後再試。";
  }
}
