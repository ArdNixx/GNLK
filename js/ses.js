/* ============================================================
   ses.js — Küçük ses efektleri.
   Ses dosyası yok: sesler tarayıcının kendi ses motoruyla (Web Audio)
   o anda üretilir. Dışarıdan hiçbir şey indirilmez.
   Tüm sesler tek bir ses seviyesinden geçer (Ayarlar ve XOX'taki çubuk).
   iPhone'da telefon sessizdeyse (yan düğme) ses çıkmaz.
   ============================================================ */

const Ses = {
  baglam: null,
  ana: null, // Tüm seslerin geçtiği ana ses düğmesi
  seviye: 0.7, // 0 = kapalı, 1 = en yüksek

  baslat() {
    let s = Depo.oku("ses.seviye", null);
    // Eski sürümdeki "ses kapalı" tercihi korunsun
    if (s === null) s = Depo.oku("xox.ses", true) === false ? 0 : 0.7;
    this.seviye = Math.min(1, Math.max(0, Number(s) || 0));

    // Sayfadaki tüm ses çubuklarını bağla ve birbirine eşitle
    document.querySelectorAll(".ses-cubugu").forEach((c) => {
      c.value = Math.round(this.seviye * 100);
      c.addEventListener("input", () => this.ayarla(c.value / 100));
      c.addEventListener("change", () => this.tik()); // Bırakınca örnek ses
    });
    this.simgeleriGuncelle();

    // Uygulamadaki her düğmeye hafif bir tıklama sesi
    // (XOX kareleri, para ve hafıza kartları kendi seslerini çaldığı için hariç)
    document.addEventListener("click", (e) => {
      const hedef = e.target.closest("button, input[type=checkbox]");
      if (hedef && !hedef.disabled && !hedef.matches(".xox-kare, .para, .hafiza-kart, .woc-zar, .woc-cilt")) this.tik();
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

  // Tek bir kısa nota çalar: yumuşak başlar, hızla söner.
  // frekans: perde (Hz), gecikme/sure: saniye, siddet: 0–1 (çok küçük tutuluyor)
  nota(frekans, gecikme, sure, siddet, dalga = "sine", bitisFrekansi = frekans) {
    const c = this.hazirla();
    if (!c) return;
    const t = c.currentTime + gecikme;
    const osilator = c.createOscillator();
    const kazanc = c.createGain();
    osilator.type = dalga;
    osilator.frequency.setValueAtTime(frekans, t);
    osilator.frequency.exponentialRampToValueAtTime(bitisFrekansi, t + sure);
    kazanc.gain.setValueAtTime(0.0001, t);
    kazanc.gain.exponentialRampToValueAtTime(siddet, t + 0.01);
    kazanc.gain.exponentialRampToValueAtTime(0.0001, t + sure);
    osilator.connect(kazanc).connect(this.ana);
    osilator.start(t);
    osilator.stop(t + sure + 0.05);
  },

  // Düğme tıklaması: kısa, kısık ve tok bir "tık"
  // (pes bir gövde + çok hafif bir üst ses, böylece telefon hoparlöründe de duyulur)
  tik() {
    this.nota(420, 0, 0.06, 0.05, "triangle", 260);
    this.nota(900, 0, 0.02, 0.012, "sine", 700);
  },

  // Yazı Tura: para her tur döndüğünde hafif bir "tır".
  // Dönüş sona doğru yavaşladığı için sesler de giderek seyrekleşir
  // (zamanlar, CSS'teki yavaşlama eğrisinin tersinden hesaplanır).
  paraAt(tur, sure) {
    for (let k = 1; k < tur; k++) {
      const zaman = sure * (1 - Math.cbrt(1 - k / tur));
      this.nota(1400 - k * 25, zaman, 0.03, 0.022, "sine", 1050);
    }
  },

  // Para yere düşünce kısa, metalik bir "çın"
  paraDus() {
    this.nota(1568, 0, 0.35, 0.04, "sine");
    this.nota(2350, 0, 0.25, 0.02, "sine");
    this.nota(300, 0, 0.06, 0.05, "triangle", 200);
  },

  // Hafıza Kartları: kart çevrilince yumuşak, hızla alçalan kısa bir ses
  kartCevir() {
    this.nota(900, 0, 0.07, 0.03, "triangle", 450);
  },

  // İki kart eşleşti: kısa, parlak, yükselen iki nota
  eslesme() {
    this.nota(784, 0.05, 0.1, 0.05, "sine");
    this.nota(1175, 0.13, 0.18, 0.05, "sine");
  },

  // Eşleşmedi: kısık, hafifçe alçalan tek nota
  eslesmedi() {
    this.nota(330, 0.08, 0.16, 0.04, "triangle", 280);
  },

  // War of Countries: zar masada sekerek yuvarlanır (sona doğru seyrekleşen tok sesler)
  zarAt(sure) {
    [0.44, 0.52, 0.59, 0.66, 0.74, 0.83].forEach((k, i) => {
      this.nota(520 - i * 25, k * sure, 0.05, 0.07 - i * 0.008, "triangle", 220);
      this.nota(1500 - i * 60, k * sure, 0.02, 0.015, "sine", 1100);
    });
  },

  // War of Countries: art arda çevrilen kitap sayfaları
  sayfaCevir(adet, gecikme) {
    if (gecikme) this.nota(260, 0.7, 0.12, 0.05, "triangle", 150); // Kapak
    for (let i = 0; i < adet; i++) this.nota(1300 + i * 60, gecikme + 0.1 + i * 0.13, 0.09, 0.02, "triangle", 500);
  },

  // War of Countries: kare boyarken kalem gibi çok kısa, kısık bir ses
  kalem() {
    this.nota(620, 0, 0.04, 0.025, "triangle", 480);
  },

  // Hamle: kısa, yumuşak bir "tık". X biraz tiz, O biraz pes.
  hamle(isaret) {
    const f = isaret === "X" ? 700 : 520;
    this.nota(f, 0, 0.09, 0.07, "sine", f * 0.6);
  },

  // Galibiyet: yükselen dört nota (Do-Mi-Sol-Do)
  galibiyet() {
    [523, 659, 784, 1047].forEach((f, i) => this.nota(f, 0.12 + i * 0.09, i === 3 ? 0.4 : 0.16, 0.06, "triangle"));
  },

  // Mağlubiyet: alçalan üç nota, son nota hafifçe aşağı kayar ("ııı...")
  maglubiyet() {
    [392, 330].forEach((f, i) => this.nota(f, 0.12 + i * 0.16, 0.2, 0.055, "triangle"));
    this.nota(262, 0.44, 0.5, 0.055, "triangle", 220);
  },

  // Beraberlik: aynı perdede iki nötr nota
  beraberlik() {
    this.nota(523, 0.12, 0.13, 0.05, "triangle");
    this.nota(523, 0.28, 0.22, 0.05, "triangle");
  },
};
