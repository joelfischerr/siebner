// Serves the exported site. Local only by default; pass --lan to open it to phones on the same network.
import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { createServer } from "node:http";
import { networkInterfaces } from "node:os";
import { extname, join, resolve } from "node:path";

const root = resolve(process.env.OUT_DIR ?? "out");
const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const port = Number(process.env.PORT ?? 4173);
const lan = process.argv.includes("--lan");
const types = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".txt": "text/plain; charset=utf-8",
  ".png": "image/png", ".woff2": "font/woff2", ".json": "application/json", ".webmanifest": "application/manifest+json",
};

createServer(async (req, res) => {
  try {
    const path = decodeURIComponent(new URL(req.url, "http://x").pathname);
    if (!path.startsWith(`${base}/`)) throw new Error("outside base path");
    let file = resolve(join(root, path.slice(base.length)));
    if (file !== root && !file.startsWith(root + "/")) throw new Error("outside root");
    if ((await stat(file)).isDirectory()) {
      if (!path.endsWith("/")) return res.writeHead(308, { location: `${path}/` }).end();
      file = join(file, "index.html");
      await stat(file);
    }
    res.writeHead(200, { "content-type": types[extname(file)] ?? "application/octet-stream", "cache-control": "no-cache" });
    createReadStream(file).pipe(res);
  } catch {
    res.writeHead(404, { "content-type": "text/plain" }).end("Not found");
  }
}).listen(port, lan ? "0.0.0.0" : "127.0.0.1", () => {
  console.log(`http://localhost:${port}${base}/`);
  if (lan) {
    for (const net of Object.values(networkInterfaces()).flat()) {
      if (net.family === "IPv4" && !net.internal) console.log(`http://${net.address}:${port}${base}/`);
    }
  }
});
