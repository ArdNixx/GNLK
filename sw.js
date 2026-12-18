/* ============================================================
   sw.js — Service worker.
   Uygulama dosyalarını cihaza kaydeder; böylece internet olmasa da açılır.
   Dosyaları değiştirdiğinde ÖNBELLEK adındaki sayıyı bir artır,
   yoksa telefonda eski sürüm görünmeye devam eder.
   ============================================================ */

const ONBELLEK = "gunlugum-v2";
const DOSYALAR = [
  "./",
  "index.html",
  "manifest.json",
  "css/style.css",
  "js/depo.js",
  "js/notlar.js",
  "js/gorevler.js",
  "js/xox.js",
  "js/ayarlar.js",
  "js/app.js",
  "icons/icon.svg",
  "icons/icon-192.png",
  "icons/icon-512.png",
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(ONBELLEK).then((c) => c.addAll(DOSYALAR)));
  self.skipWaiting();
});

// Eski sürümün önbelleğini sil
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((adlar) => Promise.all(adlar.filter((a) => a !== ONBELLEK).map((a) => caches.delete(a))))
  );
  self.clients.claim();
});

// Önce internetten dene (güncel olsun), olmazsa önbellekten ver
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  e.respondWith(
    fetch(e.request)
      .then((yanit) => {
        const kopya = yanit.clone();
        caches.open(ONBELLEK).then((c) => c.put(e.request, kopya));
        return yanit;
      })
      .catch(() => caches.match(e.request))
  );
});
