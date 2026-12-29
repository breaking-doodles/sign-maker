import { normalizeUrl, papers, render } from "./sign.js";

const get = id => document.getElementById(id);
const canvas = document.querySelector("canvas");
const error = document.querySelector(".error");
const page = document.createElement("style");
document.head.append(page);

let revision = 0;
async function update() {
  const ticket = ++revision;
  const current = () => ticket === revision;
  const action = get("action").value.trim() || "掃我畫一張";
  const title = get("title").value.trim();
  const description = get("description").value.trim();
  const href = normalizeUrl(get("url").value);
  const paper = document.querySelector("input[name=paper]:checked").value;
  const showMark = get("mark").checked;
  const hint = showMark ? "列印前請先用手機掃一次" : "";
  if (get("hint").textContent !== hint) get("hint").textContent = hint;
  canvas.dataset.paper = paper;
  const { width, height } = papers[paper];
  get("size").textContent = paper + " · " + width + " × " + height + " px";
  page.textContent = "@page { size: " + paper + " portrait; margin: 0 }";
  get("print").disabled = get("download").disabled = true;
  canvas.setAttribute("aria-busy", "true");
  get("title").setAttribute("aria-invalid", !title);
  get("url").setAttribute("aria-invalid", !href);
  error.textContent = "";
  let message = !title ? "請填寫作品名稱。" : !href ? "請填寫有效的 HTTP 或 HTTPS 網址。" : "";
  if (!message) {
    try {
      message = await render(canvas, { action, title, description, href, paper, showMark }, current);
    } catch {
      message = "無法產生桌牌，請重新整理頁面。";
    }
  }
  if (!current()) return;
  canvas.setAttribute("aria-busy", "false");
  if (message) {
    error.textContent = message;
    canvas.setAttribute("aria-label", message);
    canvas.getContext("2d").resetTransform();
    canvas.getContext("2d").clearRect(0, 0, canvas.width, canvas.height);
    return;
  }
  canvas.setAttribute("aria-label", title + "桌牌，掃碼前往 " + href);
  get("print").disabled = get("download").disabled = false;
}

function preset(action, title, description, url) {
  get("action").value = action;
  get("title").value = title;
  get("description").value = description;
  get("url").value = url;
  update();
}

get("wall").onclick = () => preset("掃我畫一張", "塗鴉牆", "用手機畫一筆，亂入大螢幕", "https://demo.olt.qzz.io/");
get("photo").onclick = () => preset("掃我拍一張", "吉祥物合照", "讓 Bezier 和 Clipdrop 亂入你的照片", "https://breaking-doodles.github.io/mascot-photo/");
document.querySelector(".panel").addEventListener("input", update);
get("print").onclick = () => window.print();
get("download").onclick = () => {
  const link = document.createElement("a");
  link.download = "亂入中桌牌-" + document.querySelector("input[name=paper]:checked").value + ".png";
  canvas.toBlob(async blob => {
    if (!blob) {
      error.textContent = "下載失敗，請再試一次。";
      return;
    }
    link.href = URL.createObjectURL(await printDensity(blob));
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
  });
};
get("wall").click();

async function printDensity(blob) {
  // Canvas 預設輸出 96 dpi。以固定的 pHYs 區塊（每公尺 11811 像素，含 CRC）標示 300 dpi。
  const density = Uint8Array.of(
    0, 0, 0, 9, 112, 72, 89, 115, 0, 0, 46, 35, 0, 0, 46, 35, 1, 120, 165, 63, 118
  );
  const data = new DataView(await blob.arrayBuffer());
  let offset = 33;
  while (data.getUint32(offset + 4) !== 0x49444154) { // IDAT 前可能已有 pHYs，避免重複。
    if (data.getUint32(offset + 4) === 0x70485973) {
      return new Blob([blob.slice(0, offset), density, blob.slice(offset + 21)], { type: blob.type });
    }
    offset += data.getUint32(offset) + 12;
  }
  return new Blob([blob.slice(0, offset), density, blob.slice(offset)], { type: blob.type });
}
