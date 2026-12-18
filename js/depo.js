/* ============================================================
   depo.js — Verileri cihazda saklayan yardımcı.
   Tüm bölümler verilerini bu üç fonksiyonla okur/yazar.
   Veriler tarayıcının "localStorage" alanında durur:
   sadece bu cihazda ve sadece bu uygulamanın erişebildiği bir yer.
   ============================================================ */

const Depo = {
  ONEK: "gunlugum.", // Anahtarların başına eklenir, karışmasın diye

  oku(anahtar, varsayilan) {
    try {
      const ham = localStorage.getItem(this.ONEK + anahtar);
      return ham === null ? varsayilan : JSON.parse(ham);
    } catch {
      return varsayilan;
    }
  },

  yaz(anahtar, deger) {
    localStorage.setItem(this.ONEK + anahtar, JSON.stringify(deger));
  },

  // Yedekleme için: uygulamaya ait tüm verileri tek nesne olarak verir
  hepsi() {
    const sonuc = {};
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k.startsWith(this.ONEK)) {
        sonuc[k.slice(this.ONEK.length)] = this.oku(k.slice(this.ONEK.length));
      }
    }
    return sonuc;
  },

  temizle() {
    Object.keys(this.hepsi()).forEach((k) => localStorage.removeItem(this.ONEK + k));
  },

  // Silinen not/iş/projelerin kimliğini ve silinme zamanını hatırlar.
  // Böylece yedekleri birleştirirken, bir cihazda silinen şey
  // diğer cihazın yedeğinden geri gelmez.
  silindiIsaretle(idler) {
    const silinenler = this.oku("silinenler", {});
    const simdi = Date.now();
    idler.forEach((id) => (silinenler[id] = simdi));
    this.yaz("silinenler", silinenler);
  },
};

// Benzersiz kimlik üretir (her not/görev için)
function yeniId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

// Ekranın altında kısa bir mesaj gösterir
function bildir(mesaj) {
  const kutu = document.getElementById("bildirim");
  kutu.textContent = mesaj;
  kutu.classList.add("goster");
  clearTimeout(bildir.zamanlayici);
  bildir.zamanlayici = setTimeout(() => kutu.classList.remove("goster"), 2200);
}
