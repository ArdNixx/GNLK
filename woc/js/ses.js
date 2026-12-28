/* ses.js — Ses seviyesi ve ses motoru (GNLK'deki ses.js'ten). Sesler efektler.js içinde. */

const Ses = {
  baglam: null,
  ana: null, // Tüm seslerin geçtiği ana ses düğmesi
  seviye: 0.7, // 0 = kapalı, 1 = en yüksek

  baslat() {
    let s = Depo.oku("ses.seviye", null);
    if (s === null) s = 0.7;
    this.seviye = Math.min(1, Math.max(0, Number(s) || 0));

    // Sayfadaki tüm ses çubuklarını bağla ve birbirine eşitle
    document.querySelectorAll(".ses-cubugu").forEach((c) => {
      c.value = Math.round(this.seviye * 100);
      c.addEventListener("input", () => this.ayarla(c.value / 100));
      c.addEventListener("change", () => Efekt.dugme()); // Bırakınca örnek ses
    });
    this.simgeleriGuncelle();

    // Uygulamadaki her düğmeye hafif bir tıklama sesi
    document.addEventListener("click", (e) => {
      const hedef = e.target.closest("button, input[type=checkbox]");
      if (hedef && !hedef.disabled && !hedef.matches(".woc-zar, .woc-cilt")) Efekt.dugme();
    });
  },

  ayarla(deger) {
    this.seviye = deger;
    Depo.yaz("ses.seviye", deger);
    if (this.ana) this.ana.gain.value = this.kazanc();
    document.querySelectorAll(".ses-cubugu").forEach((c) => (c.value = Math.round(deger * 100)));
    this.simgeleriGuncelle();
  },

  // Kulak sesi doğrusal duymadığı için karesini alıyoruz; 0.7 ≈ eski ses yüksekliği
  kazanc() {
    return this.seviye * this.seviye * 2;
  },

  simgeleriGuncelle() {
    const simge = this.seviye === 0 ? "🔇" : this.seviye < 0.4 ? "🔈" : this.seviye < 0.75 ? "🔉" : "🔊";
    document.querySelectorAll(".ses-simge").forEach((s) => (s.textContent = simge));
  },

  // Ses motorunu hazırlar. Tarayıcılar sesi ancak bir dokunuştan sonra açar.
  hazirla() {
    if (this.seviye === 0) return null;
    if (!this.baglam) {
      const Motor = window.AudioContext || window.webkitAudioContext;
      if (!Motor) return null;
      this.baglam = new Motor();
      this.ana = this.baglam.createGain();
      this.ana.gain.value = this.kazanc();
      this.ana.connect(this.baglam.destination);
    }
    if (this.baglam.state === "suspended") this.baglam.resume();
    return this.baglam;
  },
};
