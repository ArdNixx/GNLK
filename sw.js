/* ============================================================
   sw.js — Service worker.
   Uygulama dosyalarını cihaza kaydeder; böylece internet olmasa da açılır.
   Dosyaları değiştirdiğinde ÖNBELLEK adındaki sayıyı bir artır,
   yoksa telefonda eski sürüm görünmeye devam eder.
   ============================================================ */

const ONBELLEK = "gunlugum-v5";
const DOSYALAR = [
  "./",
  "index.html",
  "manifest.json",
  "css/style.css",
  "js/depo.js",
  "js/notlar.js",
  "js/gorevler.js",
  "js/projeler.js",
  "js/xox.js",
  "js/ayarlar.js",
  "js/app.js",
  "icons/icon.svg",
  "icons/icon-192.png",
  "icons/icon-512.png",
];

self.addEventListener("install", (e) => {
  // cache: "reload" → dosyaların en yeni halini doğrudan sunucudan al
  e.waitUntil(caches.open(ONBELLEK).then((c) => c.addAll(DOSYALAR.map((d) => new Request(d, { cache: "reload" })))));
  self.skipWaiting();
});

// Eski sürümün önbelleğini sil
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((adlar) => Promise.all(adlar.filter((a) => a !== ONBELLEK).map((a) => caches.delete(a))))
  );
  self.clients.claim();
});

// Önce internetten dene (güncel olsun), olmazsa önbellekten ver.
// cache: "no-cache" → tarayıcının kendi önbelleğine güvenme, her seferinde sunucuya
// "değişti mi?" diye sor. (GitHub Pages dosyaları 10 dk önbellekte tutturuyor.)
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    fetch(new Request(e.request.url, { cache: "no-cache" }))
      .then((yanit) => {
        const kopya = yanit.clone();
        caches.open(ONBELLEK).then((c) => c.put(e.request, kopya));
        return yanit;
      })
      .catch(() => caches.match(e.request))
  );
});
