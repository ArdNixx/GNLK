/* ============================================================
   ayarlar.js — Yedek alma, yedekten yükleme (birleştir / değiştir),
   verileri silme.
   ============================================================ */

const Ayarlar = {
  yuklemeModu: "birlestir", // "birlestir" | "degistir"

  baslat() {
    const girdi = document.getElementById("yedek-yukle");
    document.getElementById("yedek-al").addEventListener("click", () => this.yedekAl());
    document.getElementById("yedek-birlestir").addEventListener("click", () => {
      this.yuklemeModu = "birlestir";
      girdi.click();
    });
    document.getElementById("yedek-degistir").addEventListener("click", () => {
      this.yuklemeModu = "degistir";
      girdi.click();
    });
    girdi.addEventListener("change", () => this.yedekYukle(girdi));
    document.getElementById("hepsini-sil").addEventListener("click", () => this.hepsiniSil());
  },

  // Tüm verileri bir .json dosyası olarak indirir
  yedekAl() {
    const veri = { uygulama: "gunlugum", surum: 2, tarih: new Date().toISOString(), veriler: Depo.hepsi() };
    const blob = new Blob([JSON.stringify(veri, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `gunlugum-yedek-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    bildir("Yedek indirildi");
  },

  // Seçilen yedek dosyasını okur, sonra birleştirir ya da değiştirir
  async yedekYukle(input) {
    const dosya = input.files[0];
    input.value = ""; // Aynı dosya tekrar seçilebilsin
    if (!dosya) return;

    try {
      const veri = JSON.parse(await dosya.text());
      if (veri.uygulama !== "gunlugum" || !veri.veriler || typeof veri.veriler !== "object") {
        throw new Error("Bu dosya bir Günlüğüm yedeği değil");
      }

      if (this.yuklemeModu === "birlestir") {
        const ozet = this.birlestir(veri.veriler);
        alert(`Birleştirme tamamlandı.\n\n${ozet}`);
      } else {
        if (!confirm("Bu cihazdaki TÜM veriler silinip yerine yedektekiler konacak. Devam edilsin mi?")) return;
        Depo.temizle();
        Object.entries(veri.veriler).forEach(([k, v]) => Depo.yaz(k, v));
        bildir("Yedek yüklendi");
      }
      setTimeout(() => location.reload(), 300);
    } catch (hata) {
      alert("Yedek yüklenemedi: " + hata.message);
    }
  },

  /* ---------- Birleştirme ----------
     Kurallar:
     - Yedekte olup cihazda olmayan not/iş/proje eklenir.
     - İkisinde de varsa, en son düzenlenen hali kalır.
     - Bir tarafta silinmiş olan (ve silindikten sonra düzenlenmemiş olan) şey silinir.
     - XOX skorlarında her değerin büyük olanı kalır.
     - Cihazdaki hiçbir şey sebepsiz yere silinmez. */
  birlestir(gelen) {
    const zaman = (o) => o.guncelleme || o.olusturma || 0;

    // 1) Silinenler listelerini birleştir (aynı şey iki yerde silindiyse en geç zamanı al)
    const silinenler = Depo.oku("silinenler", {});
    for (const [id, z] of Object.entries(gelen.silinenler || {})) {
      silinenler[id] = Math.max(silinenler[id] || 0, z);
    }
    Depo.yaz("silinenler", silinenler);

    // 2) Notlar, işler ve projeler
    const adlar = { notlar: "Notlar", gorevler: "İşler", projeler: "Projeler" };
    const satirlar = [];

    for (const [anahtar, ad] of Object.entries(adlar)) {
      const yerel = Depo.oku(anahtar, []);
      const harita = new Map(yerel.map((o) => [o.id, o]));
      const eklenenler = new Set(), guncellenenler = new Set();

      for (const oge of Array.isArray(gelen[anahtar]) ? gelen[anahtar] : []) {
        if (!oge || !oge.id) continue;
        const mevcut = harita.get(oge.id);
        if (!mevcut) {
          harita.set(oge.id, oge);
          eklenenler.add(oge.id);
        } else if (zaman(oge) > zaman(mevcut)) {
          harita.set(oge.id, oge);
          guncellenenler.add(oge.id);
        }
      }

      // Silinmiş olarak işaretlenenleri çıkar (silindikten sonra düzenlenmediyse)
      let silinen = 0;
      for (const [id, oge] of harita) {
        if (silinenler[id] && silinenler[id] >= zaman(oge)) {
          harita.delete(id);
          if (yerel.some((o) => o.id === id)) silinen++;
        }
      }

      let sonuc = [...harita.values()];
      if (anahtar === "gorevler") sonuc.sort((a, b) => b.olusturma - a.olusturma); // Yeniler üstte
      Depo.yaz(anahtar, sonuc);

      // Sadece sonunda gerçekten kalanları say (silinmiş olarak gelen "yeni" sayılmasın)
      const eklenen = [...eklenenler].filter((id) => harita.has(id)).length;
      const guncellenen = [...guncellenenler].filter((id) => harita.has(id)).length;

      const parca = [];
      if (eklenen) parca.push(`${eklenen} yeni`);
      if (guncellenen) parca.push(`${guncellenen} güncellendi`);
      if (silinen) parca.push(`${silinen} silindi`);
      satirlar.push(`${ad}: ${parca.length ? parca.join(", ") : "değişiklik yok"}`);
    }

    // 3) Oyun skorları (XOX ve Yazı Tura sayıları): her değerin büyüğü
    for (const [anahtar, skor] of Object.entries(gelen)) {
      const skorMu = anahtar.startsWith("xox.skor.") || anahtar === "yazitura.sayim";
      if (!skorMu || !skor || typeof skor !== "object") continue;
      const yerel = Depo.oku(anahtar, {});
      for (const [k, v] of Object.entries(skor)) yerel[k] = Math.max(Number(yerel[k]) || 0, Number(v) || 0);
      Depo.yaz(anahtar, yerel);
    }

    return satirlar.join("\n");
  },

  hepsiniSil() {
    if (!confirm("Tüm notlar, işler, projeler ve skorlar kalıcı olarak silinecek. Emin misin?")) return;
    Depo.temizle();
    location.reload();
  },
};
