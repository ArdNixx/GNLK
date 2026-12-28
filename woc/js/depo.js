/* depo.js — Verileri bu cihazda saklayan yardımcı (GNLK'deki depo.js'ten) */

const Depo = {
  ONEK: "wocoyun.", // Anahtarların başına eklenir, karışmasın diye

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
