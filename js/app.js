/* ============================================================
   app.js — Uygulamayı başlatır ve sekmeler arası geçişi yönetir.
   Yeni bir bölüm (ör. XOX oyunu) eklemek için:
   1) index.html'e <section id="bolum-xxx"> ve alt menüye bir düğme ekle
   2) js/xxx.js dosyası yaz ve index.html'de yükle
   3) Aşağıdaki baslat listesine ekle
   ============================================================ */

const SURUM = "0.2.0";

function bolumAc(ad) {
  document.querySelectorAll(".bolum").forEach((b) => b.classList.toggle("aktif", b.id === "bolum-" + ad));
  document.querySelectorAll(".sekme").forEach((s) => s.classList.toggle("secili", s.dataset.bolum === ad));
  Depo.yaz("sonBolum", ad);
}

document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("surum").textContent = SURUM;
  document.getElementById("tarih").textContent = new Date().toLocaleDateString("tr-TR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  Notlar.baslat();
  Gorevler.baslat();
  XOX.baslat();
  Ayarlar.baslat();

  document.querySelectorAll(".sekme").forEach((s) => s.addEventListener("click", () => bolumAc(s.dataset.bolum)));
  bolumAc(Depo.oku("sonBolum", "notlar"));

  // Çevrimdışı çalışma ve "uygulama olarak kurma" için service worker
  if ("serviceWorker" in navigator && location.protocol !== "file:") {
    navigator.serviceWorker.register("sw.js");
  }
});
