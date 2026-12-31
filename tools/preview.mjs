/** 本機預覽：npm start，然後開 http://127.0.0.1:4187/sign-maker/ 。只開給這台電腦。 */
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
// 沿用線上網站的子路徑。只輸入這段路徑時，就讀取專案根目錄的 index.html。
const base = "/sign-maker/";
const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".woff2": "font/woff2" };

createServer(async (req, res) => {
  try {
    const path = decodeURIComponent(new URL(req.url, "http://local").pathname);
    if (!path.startsWith(base)) throw new Error("not found");
    const file = resolve(root, path.slice(base.length) || "index.html");
    // 先化簡路徑再檢查。根目錄後面要加分隔符號，才不會把同名前綴的隔壁資料夾也算進來。
    if (!file.startsWith(root + sep)) throw new Error("not found");
    const body = await readFile(file);
    res.writeHead(200, { "Content-Type": types[extname(file)] ?? "application/octet-stream", "Cache-Control": "no-store" }).end(body);
  } catch {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" }).end("找不到檔案");
  }
}).listen(4187, "127.0.0.1", () => console.log("http://127.0.0.1:4187" + base));
