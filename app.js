// 串接 index.html 的表單和預覽。用 qr.js 整理網址，再交給 sign.js 畫出列印和下載共用的桌牌。
import { normalizeUrl, qrMarks, qrColors } from "./qr.js";
import { isSnackSign, papers, render, snackText } from "./sign.js";

const get = id => document.getElementById(id);
const canvas = document.querySelector("canvas");
const error = document.querySelector(".error");
const tip = document.querySelector(".tip");
const scanTip = tip.textContent;
const page = document.createElement("style");
document.head.append(page);

// group 同時是容器的 id 和單選按鈕的群組名稱。選項的鍵就是之後查資料用的值。
function addOptions(group, options, initial) {
  for (const [key, option] of Object.entries(options)) {
    const label = document.createElement("label");
    label.className = "kit-option";
    const input = document.createElement("input");
    input.type = "radio";
    input.name = group;
    input.value = key;
    input.checked = key === initial;
    label.append(input);
    if (option.src) {
      const icon = new Image();
      icon.alt = "";
      icon.src = option.src;
      label.append(icon);
    } else if (option.dark) {
      const swatch = document.createElement("span");
      swatch.style.background = option.dark;
      swatch.style.borderColor = option.light;
      label.append(swatch);
    }
    label.append(option.name);
    if (option.mmWidth) {
      const size = document.createElement("small");
      size.textContent = dimensions(option);
      label.append(size);
    }
    get(group).append(label);
  }
}

const dimensions = p => `${p.mmWidth} × ${p.mmHeight} mm`;
addOptions("paper", papers, "A4");
addOptions("marks", { none: { name: "不放" }, ...qrMarks }, "none");
addOptions("colors", qrColors, "black");
const selected = group => document.querySelector("input[name=" + group + "]:checked").value;

// 每次輸入都拿一個新編號。等圖案和字型載好後，只有最新的一次能畫圖或更新按鈕。
let revision = 0;
async function update() {
  const ticket = ++revision;
  const current = () => ticket === revision;
  const action = get("action").value.trim() || "掃我畫一張";
  const title = get("title").value.trim();
  const description = get("description").value.trim();
  const href = normalizeUrl(get("url").value);
  const snack = isSnackSign(title);
  const paper = selected("paper");
  const mark = qrMarks[selected("marks")];
  const color = qrColors[selected("colors")];
  const p = papers[paper];
  canvas.style.setProperty("--ratio", p.mmWidth / papers.A4.mmWidth);
  get("size").textContent = `${p.name} · ${dimensions(p)} · ${p.width} × ${p.height} px · ${p.dpi} dpi`;
  // 直接指定公釐尺寸，避免列印時把日規 B4、B5 當成 ISO 規格。
  page.textContent = `@page { size: ${p.mmWidth}mm ${p.mmHeight}mm; margin: 0 }`;
  get("print").disabled = get("download").disabled = true;
  canvas.setAttribute("aria-busy", "true");
  get("title").setAttribute("aria-invalid", !title);
  get("url").setAttribute("aria-invalid", !snack && !href);
  tip.textContent = snack ? "找到隱藏桌牌！放在機器旁，記得擺綠色的，不可以偷吃。" : scanTip;
  error.textContent = "";
  let message = !title ? "請填寫作品名稱。" : !snack && !href ? "請填寫有效的 HTTP 或 HTTPS 網址。" : "";
  if (!message) {
    try {
      message = await render(canvas, { action, title, description, href, paper, mark, color }, current);
    } catch {
      message = "無法產生桌牌，請重新整理頁面。";
    }
  }
  if (!current()) return;
  canvas.setAttribute("aria-busy", "false");
  if (message) {
    error.textContent = message;
    canvas.setAttribute("aria-label", message);
    // 上次畫圖可能縮放或平移過。先還原座標，才能清掉整張舊圖。
    canvas.getContext("2d").resetTransform();
    canvas.getContext("2d").clearRect(0, 0, canvas.width, canvas.height);
    return;
  }
  canvas.setAttribute("aria-label", snack ? `乖乖守護桌牌：${snackText.action}，${snackText.title}` : title + "桌牌，掃碼前往 " + href);
  get("print").disabled = get("download").disabled = false;
}

function preset(action, title, description, url) {
  get("action").value = action;
  get("title").value = title;
  get("description").value = description;
  get("url").value = url;
  // 程式填入欄位不會觸發 input 事件，四欄填完要主動更新一次。
  update();
}

get("wall").onclick = () => preset("掃我畫一張", "塗鴉牆", "用手機畫一筆，亂入大螢幕", "https://demo.olt.qzz.io/");
get("photo").onclick = () => preset("掃我拍一張", "吉祥物合照", "讓 Bezier 和 Clipdrop 亂入你的照片", "https://breaking-doodles.github.io/mascot-photo/");
document.querySelector(".panel").addEventListener("input", update);
get("print").onclick = () => window.print();
get("download").onclick = () => {
  const link = document.createElement("a");
  const paper = selected("paper");
  link.download = "亂入中桌牌-" + paper + ".png";
  canvas.toBlob(async blob => {
    if (!blob) {
      error.textContent = "下載失敗，請再試一次。";
      return;
    }
    link.href = URL.createObjectURL(await printDensity(blob, papers[paper].dpi));
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
  });
};
get("wall").click();

// 回傳標好列印解析度的新 PNG，保留原本的像素資料。
async function printDensity(blob, dpi) {
  // pHYs 以每公尺像素數標示兩軸解析度，CRC 涵蓋區塊名稱和資料。
  const density = new Uint8Array(21);
  const view = new DataView(density.buffer);
  view.setUint32(0, 9);
  view.setUint32(4, 0x70485973);
  const ppm = Math.round(dpi / 0.0254);
  view.setUint32(8, ppm);
  view.setUint32(12, ppm);
  density[16] = 1;
  let crc = -1;
  for (const byte of density.subarray(4, 17)) {
    crc ^= byte;
    for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
  }
  view.setUint32(17, ~crc);
  const data = new DataView(await blob.arrayBuffer());
  // 跳過 PNG 檔頭的 8 位元組和第一個區塊 IHDR 的 25 位元組。
  let offset = 33;
  while (data.getUint32(offset + 4) !== 0x49444154) { // IDAT 前可能已有 pHYs，避免重複。
    if (data.getUint32(offset + 4) === 0x70485973) {
      return new Blob([blob.slice(0, offset), density, blob.slice(offset + 21)], { type: blob.type });
    }
    // 區塊長度只算資料，還要加上長度、名稱和 CRC 各 4 位元組。
    offset += data.getUint32(offset) + 12;
  }
  return new Blob([blob.slice(0, offset), density, blob.slice(offset)], { type: blob.type });
}
