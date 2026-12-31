// Offline support. Always tries the network first so a new log shows up right away;
// the last good copy is used only when there is no (or very slow) connection.
const CACHE = "wali-ahd-app-v13";
const FILES = ["index.html", "materials.html", "stock.json", "manifest.webmanifest", "app/app.css", "app/app.js", "app/ar.js",
               "app/icon-192.png", "app/icon-512.png", "app/apple-touch-icon.png"];
const SLOW_MS = 8000;

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE)
    .then(c => c.addAll(FILES.map(f => new Request(f, {cache: "reload"}))))
    .then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith("wali-ahd-app-") && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
// "./", "index.html" and "index.html?x=123" are all the same page.
function keyOf(url) {
  const u = new URL(url);
  u.search = ""; u.hash = "";
  if (u.pathname.endsWith("/")) u.pathname += "index.html";
  return u.href;
}
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET" || !req.url.startsWith(self.registration.scope)) return;
  const key = keyOf(req.url);
  if (!FILES.some(f => new URL(f, self.registration.scope).href === key)) return;
  const net = fetch(req, {cache: "no-cache"}).then(async r => {
    if (r.ok) await (await caches.open(CACHE)).put(key, r.clone());
    return r;
  });
  e.waitUntil(net.catch(() => {}));
  e.respondWith((async () => {
    const saved = await caches.match(key);
    if (!saved) return net;
    const slow = new Promise(res => setTimeout(() => res(saved), SLOW_MS));
    return Promise.race([net.then(r => r.ok ? r : saved, () => saved), slow]);
  })());
});
