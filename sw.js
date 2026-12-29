/* ============================================================
   sw.js — Service worker.
   Uygulama dosyalarını cihaza kaydeder; böylece internet olmasa da açılır.
   Dosyaları değiştirdiğinde ÖNBELLEK adındaki sayıyı bir artır,
   yoksa telefonda eski sürüm görünmeye devam eder.
   ============================================================ */

const ONBELLEK = "gunlugum-v30";

// Uygulamanın içindeki yazı tipleri (css/yazitipleri.css bunları kullanır)
const YAZI_TIPLERI = [
  "roboto-latin-400-700", "roboto-latin-ext-400-700",
  "inter-latin-400-700", "inter-latin-ext-400-700",
  "open-sans-latin-400-700", "open-sans-latin-ext-400-700",
  "poppins-latin-400", "poppins-latin-ext-400", "poppins-latin-500", "poppins-latin-ext-500",
  "poppins-latin-600", "poppins-latin-ext-600", "poppins-latin-700", "poppins-latin-ext-700",
  "montserrat-latin-400-700", "montserrat-latin-ext-400-700",
  "lato-latin-400", "lato-latin-ext-400", "lato-latin-700", "lato-latin-ext-700",
  "nunito-latin-400-700", "nunito-latin-ext-400-700",
  "noto-sans-latin-400-700", "noto-sans-latin-ext-400-700",
  "raleway-latin-400-700", "raleway-latin-ext-400-700",
  "rubik-latin-400-700", "rubik-latin-ext-400-700",
].map((ad) => `fonts/${ad}.woff2`);

const DOSYALAR = [
  "./",
  "index.html",
  "manifest.json",
  "css/style.css",
  "css/yazitipleri.css",
  "js/depo.js",
  "js/gorunum.js",
  "js/notlar.js",
  "js/gorevler.js",
  "js/projeler.js",
  "js/ses.js",
  "js/xox.js",
  "js/yazitura.js",
  "js/hafiza.js",
  "woc/js/efektler.js",
  "woc/js/ulkeler.js",
  "woc/js/oyun.js",
  "woc/css/woc.css",
  "woc/img/kapak.svg",
  "woc/img/sayfa.svg",
  "js/oyunlar.js",
  "js/ayarlar.js",
  "js/app.js",
  "icons/icon.svg",
  "icons/icon-192.png",
  "icons/icon-512.png",
  ...YAZI_TIPLERI,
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
