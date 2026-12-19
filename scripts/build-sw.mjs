// Writes out/sw.js after a build. It lists every exported file, so the whole app works offline.
import { createHash } from "node:crypto";
import { readdir, readFile, writeFile } from "node:fs/promises";
import { join, relative, sep } from "node:path";

const out = "out";
const files = (await readdir(out, { recursive: true, withFileTypes: true }))
  .filter((f) => f.isFile())
  .map((f) => relative(out, join(f.parentPath, f.name)).split(sep).join("/"))
  .filter((f) => f !== "sw.js" && !f.startsWith("_not-found") && !f.startsWith("404") && !f.endsWith(".map"))
  .sort();

const hash = createHash("sha256");
for (const f of files) hash.update(f).update(await readFile(join(out, f)));

// Hosts often redirect /new/index.html to /new/, and redirected responses can't answer a navigation.
const urls = files.map((f) => (f.endsWith("index.html") ? f.slice(0, -"index.html".length) : f));

await writeFile(join(out, "sw.js"), `const CACHE = "siebner-${hash.digest("hex").slice(0, 12)}";
// Relative to this file, so the site can live in any folder.
const URLS = ${JSON.stringify(urls)}.map((u) => new URL("./" + u, self.location).href);

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(URLS.map((u) => new Request(u, { cache: "reload" })))));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("siebner-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

// Sent by the update button. Until then, or until the app is fully closed, the old version stays in charge.
self.addEventListener("message", (e) => {
  if (e.data === "update") self.skipWaiting();
});

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  // Next checks links with HEAD before preloading them, so answer those from the cache as well.
  if (!["GET", "HEAD"].includes(e.request.method) || url.origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const path = e.request.mode === "navigate" && !url.pathname.endsWith("/") ? url.pathname + "/" : url.pathname;
    return (await cache.match(path, { ignoreSearch: true, ignoreVary: true })) ?? fetch(e.request);
  })());
});
`);
console.log(`sw.js: ${urls.length} files`);
