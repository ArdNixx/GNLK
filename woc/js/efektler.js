/* ============================================================
   efektler.js — War of Countries'in sesleri. GNLK ve online sürüm ortak kullanır.
   Ses dosyası yok, hepsi o anda üretilir. Ses seviyesi ses.js'teki çubuktan gelir.

   Sesler birbirine uysun diye:
   - Bütün notalar tek bir diziden (re minör) seçilir
   - Aynı "çalgılar" kullanılır: boru, davul, trampet, darbe (tok vuruş), temas (tahta masa) ve süzülmüş gürültü
   - Hepsi aynı büyük salonun yankısından geçer
   ============================================================ */

const Efekt = {
  // Notalar (Hz)
  RE1: 73.42, LA1: 110, RE2: 146.83, FA2: 174.61, LA2: 220, SIB2: 233.08, DO3: 261.63, RE3: 293.66, FA3: 349.23, LA3: 440, RE4: 587.33,
  sonBoya: 0,
  sonSil: 0,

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

  // Darbe önce hızla oturur, sonra titreşim söner
  darbe(f, gecikme, sure, siddet, { bitis = f, giris = 0.002 } = {}) {
    const c = this.hazirla();
    if (!c) return;
    const t = c.currentTime + gecikme, o = c.createOscillator(), k = c.createGain();
    o.frequency.setValueAtTime(f, t);
    o.frequency.exponentialRampToValueAtTime(bitis, t + sure * 0.3);
    k.gain.setValueAtTime(0, t);
    k.gain.linearRampToValueAtTime(siddet, t + giris);
    k.gain.exponentialRampToValueAtTime(siddet * 0.2, t + sure * 0.4);
    k.gain.exponentialRampToValueAtTime(0.0001, t + sure);
    o.connect(k).connect(this.cikis);
    o.start(t);
    o.stop(t + sure);
  },

  // Kısa temasları tek tamponda karıştır. Gürültü kesilince her bant kendi hızında söner.
  temas(c, an, sure, tepe, olustur, { rms, kesim } = {}) {
    const hz = c.sampleRate, kayit = c.createBuffer(1, Math.ceil(sure * hz), hz);
    const ses = kayit.getChannelData(0), gurultu = this.gurultuKaydi.getChannelData(0);
    const bant = (t, f, q, guc, giris, uzunluk, bitis) => {
      // Bant genişliği değişse de uyarımın gücü aynı kalsın.
      const katsayi = (frekans) => {
        const w = 2 * Math.PI * Math.min(frekans / hz, 0.45), alfa = Math.sin(w) / (2 * q);
        return [Math.sqrt(alfa / (1 + alfa)) * guc, 2 * Math.cos(w) / (1 + alfa), (alfa - 1) / (1 + alfa)];
      };
      const ilkKatsayilar = katsayi(f);
      const [b, a1, a2] = ilkKatsayilar;
      const [bSon, a1Son, a2Son] = bitis ? katsayi(bitis) : ilkKatsayilar;
      const ilk = Math.round(t * hz), son = Math.min(ses.length - ilk, Math.ceil((uzunluk + 2 * q / (bitis || f)) * hz));
      let j = Math.floor(Math.random() * gurultu.length), x1 = 0, x2 = 0, y1 = 0, y2 = 0;
      for (let i = 0; i < son; i++) {
        const u = i / hz;
        const pay = u < giris ? u / giris : Math.max(0, (uzunluk - u) / (uzunluk - giris));
        // Sürtünmede frekans kayar, basınç yumuşakça artıp azalır. Darbe daha çabuk söner.
        const zarf = bitis ? pay * pay * (3 - 2 * pay) : (u < giris ? pay : pay * pay);
        const r = bitis ? Math.min(1, u / uzunluk) : 0;
        const x = gurultu[j] * zarf;
        const y = (b + r * (bSon - b)) * (x - x2)
          + (a1 + r * (a1Son - a1)) * y1 + (a2 + r * (a2Son - a2)) * y2;
        ses[ilk + i] += y;
        x2 = x1; x1 = x;
        y2 = y1; y1 = y;
        if (++j === gurultu.length) j = 0;
      }
    };
    olustur(bant);

    // İki kademeli alçak geçiren süzgeçten sonra tepeyi ve en güçlü 50 ms'yi ölç.
    const oran = kesim ? 1 - Math.exp(-2 * Math.PI * kesim / hz) : 0;
    const pencere = Math.round(0.05 * hz);
    let alt = 0, cikis = 0, zirve = 0, enerji = 0, enYuksek = 0;
    for (let i = 0; i < ses.length; i++) {
      if (kesim) {
        alt += oran * (ses[i] - alt);
        cikis += oran * (alt - cikis);
        ses[i] = cikis;
      }
      zirve = Math.max(zirve, Math.abs(ses[i]));
      if (rms) {
        enerji += ses[i] ** 2;
        if (i >= pencere) enerji -= ses[i - pencere] ** 2;
        enYuksek = Math.max(enYuksek, enerji);
      }
    }
    if (!zirve) return;
    const kazanc = rms ? rms * Math.sqrt(pencere / enYuksek) : tepe / zirve;
    const esik = tepe * 0.72, pay = tepe - esik;
    for (let i = 0; i < ses.length; i++) {
      const x = ses[i] * kazanc;
      ses[i] = rms && Math.abs(x) > esik
        ? Math.sign(x) * (esik + pay * Math.tanh((Math.abs(x) - esik) / pay)) : x;
    }
    // En alçak rezonans tamponun sonunda hâlâ sürüyorsa kesik bırakma.
    const sonum = Math.round(0.002 * hz);
    for (let i = 0; i < sonum; i++) ses[ses.length - 1 - i] *= i / sonum;
    const kaynak = c.createBufferSource();
    kaynak.buffer = kayit;
    kaynak.connect(this.cikis);
    kaynak.start(an);
  },

  // Masanın alt titreşimi az, üst titreşimleri temas noktasına göre daha çok değişir.
  tahta(bant, renk, uzunluk) {
    bant(0, 183 * (0.98 + Math.random() * 0.04), 5.5, 0.92, 0.0007, 0.016 * uzunluk);
    bant(0, 411 * renk, 4.2, 1, 0.0004, 0.01 * uzunluk);
    bant(0, 760 * renk, 3.1, 0.54, 0.0003, 0.006 * uzunluk);
  },

  // Hava akımının şiddeti dönmekte olan zarın yüzlerine göre değişir.
  doku(c, t, f, guc, noktalar) {
    const kaynak = c.createBufferSource(), s = c.createBiquadFilter(), k = c.createGain();
    kaynak.buffer = this.gurultuKaydi;
    kaynak.loop = true;
    s.type = "lowpass";
    s.frequency.value = f;
    s.Q.value = -3;
    k.gain.setValueAtTime(0, t);
    for (const [an, pay] of noktalar) k.gain.linearRampToValueAtTime(guc * pay, t + an);
    kaynak.connect(s).connect(k).connect(this.cikis);
    kaynak.start(t, Math.random() * 0.3);
    kaynak.stop(t + noktalar[noktalar.length - 1][0]);
  },

  /* ---------- Oyundaki olaylar ---------- */
  // Düğme: metal bir mandal
  dugme() {
    this.gurultu(0, 0.04, 0.2, 2600, { q: 2 });
    this.ton(this.RE3, 0, 0.08, 0.15, { dalga: "triangle", bitis: this.RE2 });
  },

  // Savaş başlıyor: trampet ve iki boru
  savas() {
    [0, 0.12, 0.24, 0.3, 0.36].forEach((t, i) => this.trampet(t, 0.05 + i * 0.012));
    this.davul(0.48, 0.2);
    this.boru(this.RE2, 0.48, 0.8, 0.05);
    this.boru(this.LA2, 0.48, 0.8, 0.045);
    this.boru(this.RE3, 0.62, 0.7, 0.045);
  },

  // Zar elden çıkarken parmağa sürtünür, tepede hava sesi neredeyse kesilir.
  zarAt(sure) {
    const c = this.hazirla();
    if (!c) return;
    const bas = c.currentTime;
    this.doku(c, bas, 890, 0.093, [[0.008, 1], [0.017, 0.38], [0.026, 0.63], [0.061, 0]]);
    const hava = [];
    for (let i = 0; i < 8; i++) {
      const an = 0.023 + i * 0.054;
      const hiz = 0.018 + Math.abs(an - 0.2) * 4.4;
      hava.push([an * sure, hiz], [(an + 0.021) * sure, hiz * 0.66]);
    }
    hava.push([0.435 * sure, 1.05], [0.44 * sure, 0]);
    this.doku(c, bas, 510, 0.046, hava);

    // Küçük sert köşe önce tıklar, masa daha uzun titreşir.
    const ilk = 0.44 * sure, son = 0.83 * sure;
    const carp = (t, guc, renk, uzunluk, yuz = 0) => {
      renk *= 0.93 + Math.random() * 0.14;
      this.temas(c, bas + t, 0.08, 0.235 * guc, (bant) => {
        this.tahta(bant, 0.9 + Math.random() * 0.2, uzunluk);
        if (t === ilk) bant(0.002, 128 + Math.random() * 12, 4.2, 0.52, 0.003, 0.046);
        bant(0, 2460 * renk, 4.2, 1.09, 0.00012, 0.0036);
        // Köşeden yüze geçtikçe sivri tık azalır, geniş temas daha uzun sürer.
        const kose = t === ilk ? 1.09 : 0.92 - 0.56 * yuz;
        bant(0.00018, 4210 * renk, 3.6, kose, 0.00009, 0.0021);
        bant(0.0007 + Math.random() * 0.0008, 1470 * renk, 2, 0.47 + 0.42 * yuz, 0.0002, 0.004 + 0.003 * yuz);
      });
    };
    carp(ilk, 1, 1.04, 1.45);
    carp(ilk + 0.011 + Math.random() * 0.004, 0.48, 0.87, 0.64, 0.45);
    carp(0.66 * sure, 0.68, 0.82, 1.05, 1);
    // İki köşe art arda değer, düz yüz son birkaç milimetreyi kayarak alır.
    const ikinci = son + 0.021 + Math.random() * 0.008;
    carp(son, 0.39, 1.09, 0.76);
    carp(ikinci, 0.29, 0.89, 0.53);
    this.doku(c, bas + ikinci + 0.002, 1120, 0.043,
      [[0.004, 1], [0.011, 0.57], [0.015, 0.68], [0.025 + Math.random() * 0.014, 0]]);
    // Zar karşılıklı iki kenar üzerinde hafifçe sallanıp durur.
    const salinim = ikinci + 0.032 + Math.random() * 0.014;
    carp(salinim, 0.11 + Math.random() * 0.035, 0.84, 0.44, 0.7);
    carp(salinim + 0.014 + Math.random() * 0.01, 0.055, 0.73, 0.36, 1);
  },

  // Kalın atlasın cildi ve yaprakları
  sayfaCevir(adet, gecikme) {
    const c = this.hazirla();
    if (!c) return;
    const bas = c.currentTime;
    if (gecikme > 0) {
      this.gurultu(0.65, 0.2, 0.136, 750, { bitis: 1600, giris: 0.045 });
      this.gurultu(0.74, 0.11, 0.078, 2100, { bitis: 950, giris: 0.018 });
      // Kapak açılırken deri sırtta hafifçe gerilir.
      const deri = 0.94 + Math.random() * 0.12;
      this.gurultu(0.76, 0.24, 0.084, 430 * deri, { bitis: 710 * deri, q: 3.6, giris: 0.088 });
      this.gurultu(0.81, 0.32, 0.188, 1200, { bitis: 420, giris: 0.18 });
      this.gurultu(1.08, 0.19, 0.44, 230, { bitis: 150, q: 0.65, giris: 0.008 });
      this.gurultu(1.084, 0.09, 0.123, 1150, { bitis: 600 });
      this.temas(c, bas + 1.088, 0.105, 0.021, (bant) => {
        bant(0, 183, 5.5, 1, 0.004, 0.051);
        bant(0.002, 411 * deri, 4.2, 0.42, 0.002, 0.027);
      });
    }
    for (let i = 0; i < adet; i++) {
      const t = gecikme + i * 0.13, guc = 0.8 + Math.random() * 0.3;
      const renk = 0.85 + Math.random() * 0.3;
      const sure = 0.29 + Math.random() * 0.1, kivrim = Math.random();
      // Kenar kalkar. Sıkı kıvrım açıldıkça hışırtı daha geç ve daha parlak yükselir.
      this.gurultu(t, 0.05 + Math.random() * 0.055, 0.078 * guc, 3300 * renk, { bitis: 1900, giris: 0.009 });
      const giris = sure * (0.36 + 0.22 * kivrim);
      const ust = (3700 + 850 * kivrim) * renk;
      this.gurultu(t + 0.055, sure, 0.116 * guc, 1550, { bitis: ust, giris });
      this.gurultu(t + 0.071 + 0.02 * kivrim, sure, 0.105 * guc, 1800, { bitis: 0.89 * ust, giris });

      // Kenar yayılırken arada kalan hava yaprağın altında boğukça patlar.
      const inis = t + sure + 0.11;
      this.gurultu(inis, 0.1, 0.049 * guc, 1900 * renk, { bitis: 1050, giris: 0.035 });
      this.temas(c, bas + inis + 0.026, 0.08, 0.033 * guc, (bant) => {
        bant(0, 830 * renk, 1.2, 0.61, 0.005, 0.024);
        bant(0.003, 415 * renk, 1.1, 1, 0.007, 0.045, 265 * renk);
      }, { kesim: 1650 });
    }
  },

  // Taş haritaya konur. İlk temastan sonra pürüzler ayrı ayrı oturur.
  boya() {
    const c = this.hazirla();
    if (!c) return;
    const an = c.currentTime, ara = an - this.sonBoya;
    if (this.sonBoya > 0 && ara < 0.045) return;
    const seri = this.sonBoya > 0 && ara < 0.19;
    const guc = seri ? 0.71 + Math.random() * 0.08 : 0.96 + Math.random() * 0.08;
    this.sonBoya = an || 1 / c.sampleRate;
    // Perdeyi en çok %3 oynat. Temasın rengini basınç ve yüzey belirlesin.
    const renk = 0.97 + Math.random() * 0.06;
    const sertlik = seri ? Math.random() * 0.9 : 0.28 + Math.random() * 0.72;
    const egim = Math.random();
    this.temas(c, an, 0.085, 0.117 * guc, (bant) => {
      this.tahta(bant, renk, 1.12 - 0.35 * sertlik + 0.32 * egim);
      bant(0, 1540 * renk, 1.2 + 1.4 * egim, 0.29 + 0.56 * sertlik, 0.0013 - 0.00105 * sertlik, 0.0045);
      let t = 0.001 + Math.random() * 0.003;
      const adet = 1 + Math.floor(egim * 3);
      for (let i = 0; i < adet; i++) {
        const basinc = (0.31 + 0.38 * Math.random()) / (1 + i * 0.5);
        bant(t, 1120 * renk, 1.6, basinc * (1 - 0.6 * sertlik), 0.00075, 0.0042);
        bant(t, 2250 * renk, 1.4, basinc * sertlik, 0.00025, 0.0026);
        t += 0.0014 + Math.random() * 0.0038;
      }
      // Tabla titreşirken taşın diğer kenarı da yerine oturur.
      bant(0.003, 252 * renk, 4.6, 0.36, 0.006, 0.055 + Math.random() * 0.018);
      bant(0.004, 143 * renk, 5.3, 0.16, 0.003, 0.034);
      bant(t + 0.009, 920 * renk, 1.9, 0.15 + 0.09 * egim, 0.0008, 0.007);
    }, { rms: 0.025 * guc });
  },

  // Düşman karesi: kısa bir top atışı
  saldir() {
    const c = this.hazirla();
    if (!c) return;
    if (c.currentTime - this.sonBoya < 0.06) return;
    const seri = this.sonBoya > 0 && c.currentTime - this.sonBoya < 0.15;
    this.sonBoya = c.currentTime;
    // Sürüklerken bası kıs, çatlamayı yumuşat
    this.gurultu(0, 0.034, seri ? 0.067 : 0.147, 2100, { bitis: 850, giris: 0.002 });
    this.darbe(this.RE3, 0.002, 0.051, seri ? 0.049 : 0.098, { bitis: this.FA2 });
    this.darbe(this.RE2, seri ? 0.008 : 0.018, seri ? 0.05 : 0.075, seri ? 0.085 : 0.219, {
      bitis: this.RE1, giris: seri ? 0.009 : 0.016
    });
    if (!seri) this.gurultu(0.043, 0.042, 0.125, 820, { bitis: 380 });
  },

  // Taş kayarken temas alanı daralır, yalnızca kenar sürtünmesi kalır.
  sil() {
    const c = this.hazirla();
    if (!c) return;
    const an = c.currentTime, ara = an - this.sonSil;
    if (this.sonSil > 0 && ara < 0.06) return;
    const seri = this.sonSil > 0 && ara < 0.15;
    this.sonSil = an || 1 / c.sampleRate;
    const renk = 0.84 + Math.random() * 0.29;
    const kalkis = (seri ? 0.016 : 0.021) + Math.random() * 0.007;
    this.temas(c, an, kalkis + 0.028, 0.048, (bant) => {
      // İlk sürtünme kâğıttan tablaya geçer, küçük bir pürüz kenara takılır.
      bant(0, 520 * renk, 1.5, 0.31, 0.004, kalkis, 350 * renk);
      bant(0, 198 * renk, 3.6, 0.26, 0.002, 0.018);
      bant(0.002, 330 * renk, 2.4, 0.74, kalkis * 0.47, kalkis + 0.005, 440 * renk);
      bant(0.003 + Math.random() * 0.006, 1510 * renk, 1.8, 0.38, 0.0005, 0.0045);
      // Yüzeyden ayrılan son kenarın kısa, kuru sesi.
      bant(kalkis, 690 * renk, 2, 0.64, 0.002, 0.017);
      bant(kalkis + 0.001, 980 * renk, 1.6, 0.32, 0.003, 0.016, 710 * renk);
    }, { rms: seri ? 0.0126 : 0.0138, kesim: 1850 });
  },

  // Sayfa iyi geldi / kötü geldi (Şanslı mod)
  iyi() {
    // Üç parlak çınlama
    [this.FA3, this.LA3, this.RE4].forEach((f, i) => {
      const t = i * 0.055, guc = 0.075 + i * 0.025;
      this.darbe(f, t, i === 2 ? 0.235 : 0.16, guc);
      this.darbe(f * 2, t, 0.105, guc * 0.16, { giris: 0.001 });
      this.darbe(f * 5, t, 0.047, guc * 0.08, { giris: 0.001 });
    });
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

  // Online: sıra sende, trampetle boru çağrısı
  sira() {
    this.trampet(0, 0.085);
    this.trampet(0.032, 0.13);
    this.boru(this.LA2, 0.045, 0.125, 0.05);
    this.gurultu(0.19, 0.09, 0.035, 1350, { bitis: 2700, giris: 0.018 });
    this.boru(this.RE3, 0.19, 0.3, 0.055);
    this.davul(0.19, 0.09);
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
