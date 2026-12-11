// Static server for _site that applies vercel.json redirects and trailingSlash, for local re-checks only.
import http from "node:http"; import fs from "node:fs"; import path from "node:path";
const [root, cfgPath, port] = process.argv.slice(2);
const cfg = JSON.parse(fs.readFileSync(cfgPath, "utf8"));
const rules = (cfg.redirects || []).map(r => ({ re: new RegExp("^" + r.source.replace(/:(\w+)\*/g, "(.*)").replace(/:(\w+)/g, "([^/]+)") + "$"), dest: r.destination, code: r.statusCode || (r.permanent === false ? 307 : 308) }));
const types = { ".html": "text/html; charset=utf-8", ".xml": "application/xml", ".txt": "text/plain", ".css": "text/css", ".js": "text/javascript", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".avif": "image/avif", ".ico": "image/x-icon" };
http.createServer((req, res) => {
  const u = new URL(req.url, "http://x"); let p = decodeURIComponent(u.pathname);
  for (const r of rules) { const m = p.match(r.re); if (m) { let d = r.dest; m.slice(1).forEach((g, i) => d = d.replace("$" + (i + 1), g)); res.writeHead(r.code, { location: d }); return res.end(); } }
  let f = path.join(root, p);
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) { if (!p.endsWith("/") && cfg.trailingSlash) { res.writeHead(308, { location: p + "/" + u.search }); return res.end(); } f = path.join(f, "index.html"); }
  if (!fs.existsSync(f)) { res.writeHead(404, { "content-type": "text/html" }); return res.end(fs.existsSync(path.join(root, "404.html")) ? fs.readFileSync(path.join(root, "404.html")) : "404"); }
  res.writeHead(200, { "content-type": types[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(res);
}).listen(+port);
