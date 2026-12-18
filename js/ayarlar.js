/* ============================================================
   ayarlar.js — Yedek alma, yedekten yükleme, verileri silme.
   ============================================================ */

const Ayarlar = {
  baslat() {
    document.getElementById("yedek-al").addEventListener("click", () => this.yedekAl());
    document.getElementById("yedek-yukle").addEventListener("change", (e) => this.yedekYukle(e.target));
    document.getElementById("hepsini-sil").addEventListener("click", () => this.hepsiniSil());
  },

  // Tüm verileri bir .json dosyası olarak indirir
  yedekAl() {
    const veri = { uygulama: "gunlugum", surum: 1, tarih: new Date().toISOString(), veriler: Depo.hepsi() };
    const blob = new Blob([JSON.stringify(veri, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `gunlugum-yedek-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    bildir("Yedek indirildi");
  },

  // Seçilen yedek dosyasını okuyup verileri geri yükler
  async yedekYukle(input) {
    const dosya = input.files[0];
    input.value = ""; // Aynı dosya tekrar seçilebilsin
    if (!dosya) return;

    try {
      const veri = JSON.parse(await dosya.text());
      if (veri.uygulama !== "gunlugum" || typeof veri.veriler !== "object") {
        throw new Error("Bu dosya bir Günlüğüm yedeği değil");
      }
      if (!confirm("Mevcut veriler yedektekilerle değiştirilecek. Devam edilsin mi?")) return;

      Depo.temizle();
      Object.entries(veri.veriler).forEach(([k, v]) => Depo.yaz(k, v));
      bildir("Yedek yüklendi");
      setTimeout(() => location.reload(), 600);
    } catch (hata) {
      alert("Yedek yüklenemedi: " + hata.message);
    }
  },

  hepsiniSil() {
    if (!confirm("Tüm notlar ve işler kalıcı olarak silinecek. Emin misin?")) return;
    Depo.temizle();
    location.reload();
  },
};
