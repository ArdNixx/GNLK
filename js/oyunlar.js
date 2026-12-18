/* ============================================================
   oyunlar.js — "Oyunlar" sekmesindeki oyun menüsü.
   Menüden bir oyun seçilince o oyun açılır. Oyundayken alttaki
   "Oyunlar" sekmesine tekrar basınca menüye dönülür (app.js).
   Yeni bir oyun eklemek için:
   1) index.html'de #oyun-menu içine bir .oyun-kart (data-oyun="ad") ekle
   2) Altına <div id="oyun-ad" class="oyun gizli"> ekle
   3) js/ad.js yaz, index.html'de ve sw.js listesinde yükle, app.js'te başlat
   ============================================================ */

const Oyunlar = {
  baslat() {
    document.querySelectorAll(".oyun-kart").forEach((k) => k.addEventListener("click", () => this.ac(k.dataset.oyun)));
    this.ac(Depo.oku("oyun.son", null));
  },

  // ad = null ise menüyü gösterir
  ac(ad) {
    if (ad && !document.getElementById("oyun-" + ad)) ad = null;
    document.getElementById("oyun-menu").classList.toggle("gizli", !!ad);
    document.querySelectorAll("#bolum-oyunlar .oyun").forEach((o) => o.classList.toggle("gizli", o.id !== "oyun-" + ad));
    Depo.yaz("oyun.son", ad);
    window.scrollTo(0, 0);
  },
};
