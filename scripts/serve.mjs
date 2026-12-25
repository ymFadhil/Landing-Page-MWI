// Minimal static server for checking the production export locally: npm run preview
import http from "node:http";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { gzipSync } from "node:zlib";
const root = path.resolve("out");
const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".webp": "image/webp", ".avif": "image/avif", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".xml": "application/xml", ".txt": "text/plain", ".mp4": "video/mp4", ".webm": "video/webm" };
http.createServer(async (req, res) => {
  let file = path.join(root, decodeURIComponent(new URL(req.url, "http://x").pathname));
  if (!file.startsWith(root)) return res.writeHead(403).end();
  try {
    if ((await stat(file)).isDirectory()) file = path.join(file, "index.html");
  } catch { if (!path.extname(file)) file += ".html"; }
  try {
    let body = await readFile(file);
    const ext = path.extname(file);
    const head = { "Content-Type": types[ext] ?? "application/octet-stream", "Cache-Control": /_next|assets/.test(file) ? "max-age=31536000" : "no-cache" };
    if (/html|js|css|svg|json|xml|txt/.test(ext)) { body = gzipSync(body); head["Content-Encoding"] = "gzip"; }
    res.writeHead(200, head).end(body);
  } catch { res.writeHead(404, { "Content-Type": "text/plain" }).end("Not found"); }
}).listen(3211, () => console.log("Serving out/ on http://localhost:3211"));
