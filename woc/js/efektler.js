/* ============================================================
   efektler.js — War of Countries'in sesleri. GNLK ve online sürüm ortak kullanır.
   Ses dosyası yok, hepsi o anda üretilir. Ses seviyesi ses.js'teki çubuktan gelir.

   Sesler birbirine uysun diye:
   - Bütün notalar tek bir diziden (re minör) seçilir
   - Aynı dört "çalgı" kullanılır: boru, davul, trampet, kâğıt
   - Hepsi aynı büyük salonun yankısından geçer
   ============================================================ */

const Efekt = {
  // Notalar (Hz)
  RE1: 73.42, LA1: 110, RE2: 146.83, FA2: 174.61, LA2: 220, SIB2: 233.08, DO3: 261.63, RE3: 293.66, FA3: 349.23, LA3: 440, RE4: 587.33,
  BASAMAKLAR: [293.66, 349.23, 392, 440, 523.25, 587.33], // Boyarken çıkılan basamaklar
  basamak: 0,
  sonBoya: 0,

  // Seslerin geçtiği yol: kuru ses + yankı → sıkıştırıcı → ana ses düğmesi
  hazirla() {
    const c = Ses.hazirla();
    if (!c || this.baglam === c) return c;
    this.baglam = c;
    const sikistir = c.createDynamicsCompressor();
    sikistir.threshold.value = -16;
    sikistir.ratio.value = 4;
    sikistir.connect(Ses.ana);
    this.cikis = c.createGain();
    this.cikis.connect(sikistir);
    // Yankı: giderek sönen gürültü
    const uzunluk = Math.round(c.sampleRate * 1.4), oda = c.createBuffer(2, uzunluk, c.sampleRate);
    for (let k = 0; k < 2; k++) {
      const d = oda.getChannelData(k);
      for (let i = 0; i < uzunluk; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / uzunluk) ** 3.5;
    }
    const yanki = c.createConvolver(), miktar = c.createGain(), yumusat = c.createBiquadFilter();
    yanki.buffer = oda;
    miktar.gain.value = 0.22;
    yumusat.frequency.value = 2600;
    this.cikis.connect(yumusat).connect(yanki).connect(miktar).connect(sikistir);
    // Trampet ve kâğıt için hazır gürültü
    this.gurultuKaydi = c.createBuffer(1, c.sampleRate, c.sampleRate);
    const g = this.gurultuKaydi.getChannelData(0);
    for (let i = 0; i < g.length; i++) g[i] = Math.random() * 2 - 1;
    return c;
  },

  // Sesin zamanla yükselip sönmesi
  zarf(c, t, giris, sure, siddet) {
    const k = c.createGain();
    k.gain.setValueAtTime(0.0001, t);
    k.gain.exponentialRampToValueAtTime(siddet, t + giris);
    k.gain.exponentialRampToValueAtTime(0.0001, t + sure);
    k.connect(this.cikis);
    return k;
  },

  ton(f, gecikme, sure, siddet, { dalga = "sine", bitis = f, giris = 0.006 } = {}) {
    const c = this.hazirla();
    if (!c) return;
    const t = c.currentTime + gecikme, o = c.createOscillator();
    o.type = dalga;
    o.frequency.setValueAtTime(f, t);
    o.frequency.exponentialRampToValueAtTime(bitis, t + sure);
    o.connect(this.zarf(c, t, giris, sure, siddet));
    o.start(t);
    o.stop(t + sure + 0.05);
  },

  // Süzülmüş gürültü: f → bitis arası kayar
  gurultu(gecikme, sure, siddet, f, { bitis = f, tur = "bandpass", q = 0.8, giris = 0.004 } = {}) {
    const c = this.hazirla();
    if (!c) return;
    const t = c.currentTime + gecikme, k = c.createBufferSource(), s = c.createBiquadFilter();
    k.buffer = this.gurultuKaydi;
    s.type = tur;
    s.Q.value = q;
    s.frequency.setValueAtTime(f, t);
    s.frequency.exponentialRampToValueAtTime(bitis, t + sure);
    k.connect(s).connect(this.zarf(c, t, giris, sure, siddet));
    k.start(t, Math.random() * 0.4, sure + 0.05);
  },

  /* ---------- Çalgılar ---------- */
  boru(f, gecikme, sure, siddet) {
    const c = this.hazirla();
    if (!c) return;
    const t = c.currentTime + gecikme, s = c.createBiquadFilter(), k = c.createGain();
    // Üflemeye başlayınca parlar, sonra yumuşar
    s.frequency.setValueAtTime(f * 1.2, t);
    s.frequency.linearRampToValueAtTime(f * 4.5, t + 0.07);
    s.frequency.linearRampToValueAtTime(f * 2.4, t + sure);
    k.gain.setValueAtTime(0.0001, t);
    k.gain.linearRampToValueAtTime(siddet, t + 0.05);
    k.gain.setValueAtTime(siddet, t + sure * 0.6);
    k.gain.linearRampToValueAtTime(0.0001, t + sure);
    [-6, 5].forEach((akort) => {
      const o = c.createOscillator();
      o.type = "sawtooth";
      o.frequency.value = f;
      o.detune.value = akort;
      o.connect(s);
      o.start(t);
      o.stop(t + sure + 0.05);
    });
    s.connect(k).connect(this.cikis);
  },

  davul(gecikme, siddet, f = this.RE1) {
    this.ton(f * 1.5, gecikme, 0.6, siddet, { bitis: f });
    this.ton(f * 3, gecikme, 0.16, siddet * 0.3, { dalga: "triangle", bitis: f * 2 }); // Telefon hoparlöründe de duyulsun
    this.gurultu(gecikme, 0.05, siddet * 0.35, 500);
  },

  trampet(gecikme, siddet) {
    this.gurultu(gecikme, 0.11, siddet, 2100, { q: 0.6 });
    this.ton(220, gecikme, 0.06, siddet * 0.6, { dalga: "triangle", bitis: 165 });
  },

  kagit(gecikme, sure, siddet) {
    this.gurultu(gecikme, sure, siddet, 1500, { bitis: 4200, giris: sure * 0.45 });
  },

  /* ---------- Oyundaki olaylar ---------- */
  // Düğme: metal bir mandal
  dugme() {
    this.gurultu(0, 0.04, 0.2, 2600, { q: 2 });
    this.ton(this.RE3, 0, 0.08, 0.15, { dalga: "triangle", bitis: this.RE2 });
  },

  // Ülke seçimi: belgeye vurulan mühür
  muhur() {
    this.gurultu(0, 0.12, 0.4, 420, { bitis: 180 });
    this.ton(this.RE2, 0, 0.18, 0.35, { bitis: this.RE1 });
    this.boru(this.RE3, 0.1, 0.35, 0.025);
  },

  // Savaş başlıyor: trampet ve iki boru
  savas() {
    [0, 0.12, 0.24, 0.3, 0.36].forEach((t, i) => this.trampet(t, 0.05 + i * 0.012));
    this.davul(0.48, 0.2);
    this.boru(this.RE2, 0.48, 0.8, 0.05);
    this.boru(this.LA2, 0.48, 0.8, 0.045);
    this.boru(this.RE3, 0.62, 0.7, 0.045);
  },

  // Zar: tahtada sekerek yuvarlanır (animasyonla aynı anlarda)
  zarAt(sure) {
    [0.44, 0.52, 0.59, 0.66, 0.74, 0.83].forEach((k, i) => {
      this.gurultu(k * sure, 0.04, 0.17 - i * 0.02, 950 - i * 60, { q: 2.5 });
      this.ton(this.LA2, k * sure, 0.07, 0.12 - i * 0.014, { dalga: "triangle", bitis: this.LA1 });
    });
    this.davul(0.83 * sure, 0.09);
  },

  // Kitap: ağır kapak açılır, sayfalar çevrilir, altta pes bir akor kabarır
  sayfaCevir(adet, gecikme) {
    if (gecikme) {
      this.gurultu(0.55, 0.35, 0.05, 240, { bitis: 520, q: 5, giris: 0.15 }); // Deri gıcırtısı
      this.ton(this.LA1, 0.95, 0.25, 0.14, { bitis: this.RE1 });
      [this.RE2, this.LA2].forEach((f) => this.ton(f, 0.5, 1.7, 0.035, { dalga: "triangle", giris: 0.8 }));
    }
    for (let i = 0; i < adet; i++) this.kagit(gecikme + 0.08 + i * 0.13, 0.17, 0.085);
  },

  // Boş kare alındı: haritaya raptiye. Ardı ardına alınca nota nota yükselir
  boya() {
    const c = this.hazirla();
    if (!c) return;
    if (c.currentTime - this.sonBoya < 0.045) return; // Hızlı sürükleyince üst üste binmesin
    this.basamak = c.currentTime - this.sonBoya < 0.4 ? this.basamak + 1 : 0;
    this.sonBoya = c.currentTime;
    // Yukarı çıkıp geri iner: 0 1 2 3 4 5 4 3 2 1 ...
    const n = this.BASAMAKLAR.length - 1, s = this.basamak % (2 * n);
    this.ton(this.BASAMAKLAR[s > n ? 2 * n - s : s], 0, 0.14, 0.11, { dalga: "triangle" });
    this.gurultu(0, 0.03, 0.1, 1800, { q: 1.5 });
  },

  // Düşman karesi alındı: kısa bir trampet vuruşu ve uzaktan top sesi
  saldir() {
    const c = this.hazirla();
    if (!c) return;
    if (c.currentTime - this.sonBoya < 0.06) return;
    this.sonBoya = c.currentTime;
    this.trampet(0, 0.16);
    this.ton(this.LA1, 0, 0.2, 0.24, { bitis: this.RE1 });
  },

  // Kare silindi ya da geri verildi: haritadan sürtülerek kalkar
  sil() {
    this.gurultu(0, 0.12, 0.28, 2400, { bitis: 900 });
  },

  // Sayfa iyi geldi / kötü geldi (Şanslı mod)
  iyi() {
    this.boru(this.LA2, 0, 0.18, 0.045);
    this.boru(this.RE3, 0.15, 0.45, 0.055);
  },
  kotu() {
    this.boru(this.FA2, 0, 0.25, 0.05);
    this.boru(this.RE2, 0.22, 0.6, 0.06);
    this.davul(0.22, 0.12);
  },

  // Kuşatma tamam: davul yuvarlanır, borular basar
  kusatma() {
    for (let i = 0; i < 7; i++) this.davul(i * 0.06, 0.05 + i * 0.018);
    [this.RE2, this.FA2, this.LA2].forEach((f) => this.boru(f, 0.44, 0.7, 0.04));
    this.boru(this.RE3, 0.56, 0.7, 0.045);
  },

  // Tur bitti: emir verildi, iki davul
  turBitti() {
    this.davul(0, 0.16);
    this.davul(0.16, 0.11, this.LA1);
  },

  // Online: sıra sana geçti, uzaktan boru
  sira() {
    this.boru(this.LA2, 0, 0.2, 0.05);
    this.boru(this.RE3, 0.18, 0.5, 0.055);
    this.davul(0.18, 0.09);
  },

  // Zafer: re minörden majöre çıkan bando
  galibiyet() {
    [0, 0.1, 0.2].forEach((t) => this.trampet(t, 0.06));
    [[this.RE3, 0.3, 0.2], [this.RE3, 0.5, 0.12], [this.FA3, 0.64, 0.26], [this.LA3, 0.92, 0.3], [this.RE4, 1.24, 1.3]].forEach(([f, t, s]) => this.boru(f, t, s, 0.05));
    [this.RE2, this.LA2, 369.99].forEach((f) => this.boru(f, 1.24, 1.3, 0.035));
    [0.3, 0.64, 0.92, 1.24].forEach((t) => this.davul(t, 0.17));
  },

  // Beraberlik: ateşkes, çözülmeyen iki akor
  beraberlik() {
    [this.SIB2, this.RE3].forEach((f) => this.boru(f, 0, 0.5, 0.04));
    [this.LA2, this.RE3].forEach((f) => this.boru(f, 0.48, 0.9, 0.04));
    this.davul(0.48, 0.12);
  },
};
