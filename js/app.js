/* ============================================================
   app.js — Uygulamayı başlatır ve sekmeler arası geçişi yönetir.
   Yeni bir bölüm (ör. XOX oyunu) eklemek için:
   1) index.html'e <section id="bolum-xxx"> ve alt menüye bir düğme ekle
   2) js/xxx.js dosyası yaz ve index.html'de yükle
   3) Aşağıdaki baslat listesine ekle
   ============================================================ */

const SURUM = "0.23.0";

function bolumAc(ad) {
  document.querySelectorAll(".bolum").forEach((b) => b.classList.toggle("aktif", b.id === "bolum-" + ad));
  document.querySelectorAll(".sekme").forEach((s) => s.classList.toggle("secili", s.dataset.bolum === ad));
  Depo.yaz("sonBolum", ad);
}

// Otomatik güncelleme:
// - Uygulama her açıldığında / ön plana geldiğinde yeni sürüm var mı diye bakar.
// - Yeni sürüm kurulunca sayfayı bir kez yeniler, böylece değişiklikler hemen görünür.
async function guncellemeleriTakipEt() {
  const kayit = await navigator.serviceWorker.register("sw.js");
  const ilkKurulum = !navigator.serviceWorker.controller;

  let yenilendi = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (ilkKurulum || yenilendi) return; // İlk kurulumda yenilemeye gerek yok
    yenilendi = true;
    bildir("Yeni sürüm yüklendi");
    setTimeout(() => location.reload(), 400);
  });

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") kayit.update().catch(() => {});
  });
}

document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("surum").textContent = SURUM;
  document.getElementById("tarih").textContent = new Date().toLocaleDateString("tr-TR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  Ses.baslat();
  Notlar.baslat();
  Gorevler.baslat();
  Projeler.baslat();
  XOX.baslat();
  YaziTura.baslat();
  Hafiza.baslat();
  Woc.baslat(); // woc/js/oyun.js, online sürümle ortak
  Woc.yerelAc("woc.oyun");
  Oyunlar.baslat();
  Gorunum.baslat();
  Ayarlar.baslat();

  document.querySelectorAll(".sekme").forEach((s) =>
    s.addEventListener("click", () => {
      // Oyunlar sekmesi zaten açıkken tekrar basılırsa oyun menüsüne dön
      if (s.dataset.bolum === "oyunlar" && s.classList.contains("secili")) Oyunlar.ac(null);
      bolumAc(s.dataset.bolum);
    })
  );
  let son = Depo.oku("sonBolum", "notlar");
  if (son === "xox") son = "oyunlar"; // XOX artık Oyunlar sekmesinin içinde
  if (!document.getElementById("bolum-" + son)) son = "notlar";
  bolumAc(son);

  // Çevrimdışı çalışma ve "uygulama olarak kurma" için service worker
  if ("serviceWorker" in navigator && location.protocol !== "file:") {
    guncellemeleriTakipEt();
  }
});
