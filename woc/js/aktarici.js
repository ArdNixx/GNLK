/* ============================================================
   aktarici.js — Mesaj aktarıcısına bağlantı (küçük bir MQTT 3.1.1 istemcisi).
   İki oyuncunun cihazı birbirini doğrudan bulamaz; mesajlar herkese açık,
   ücretsiz aktarıcılardan geçer. Aktarıcı içeriği okuyamaz: mesajlar
   js/online.js'te şifrelenir.
   "Saklı" (retain) mesajı aktarıcı tutar; sonradan bağlanan da son hali alır.
   Hazır kütüphane kullanılmadı, sadece bu oyuna gereken kısmı yazıldı.
   ============================================================ */

class Aktarici {
  // adres: wss://..., konu: dinlenecek konu, olay: { mesaj(konu, bayt), durum(bagliMi) }
  constructor(adres, konu, olay) {
    this.adres = adres;
    this.konu = konu;
    this.olay = olay;
    this.bagli = false;
    this.bekleme = 1000; // Kopunca yeniden denemeden önceki süre (giderek uzar)
    this.baglan();
    this.canlilik = setInterval(() => this.yokla(), 25000);
  }

  baglan() {
    clearTimeout(this.zamanlayici);
    this.tampon = new Uint8Array(0);
    let s;
    try {
      s = this.soket = new WebSocket(this.adres, "mqtt");
    } catch {
      return this.koptu();
    }
    s.binaryType = "arraybuffer";
    // Cevap vermeyen aktarıcıda sonsuza kadar bekleme
    const sure = setTimeout(() => s === this.soket && !this.bagli && s.close(), 10000);
    s.onopen = () => {
      const kimlik = "woc" + [...crypto.getRandomValues(new Uint8Array(9))].map((b) => b.toString(36)).join("").slice(0, 18);
      // Bağlan: protokol "MQTT" sürüm 4, temiz oturum, 60 sn canlılık süresi
      this.yolla(0x10, [...this.metin("MQTT"), 4, 2, 0, 60, ...this.metin(kimlik)]);
    };
    s.onmessage = (e) => s === this.soket && this.oku(new Uint8Array(e.data));
    s.onclose = () => {
      clearTimeout(sure);
      if (s === this.soket) this.koptu();
    };
  }

  // Bağlantıyı bırakır, bir daha denemez
  kapat() {
    this.bitti = true;
    this.bagli = false;
    clearInterval(this.canlilik);
    clearTimeout(this.zamanlayici);
    clearTimeout(this.cevap);
    if (this.soket) this.soket.close();
  }

  koptu() {
    if (this.bitti) return;
    const oncekiHal = this.bagli;
    this.bagli = false;
    this.soket = null;
    if (oncekiHal) this.olay.durum(false);
    clearTimeout(this.zamanlayici);
    this.zamanlayici = setTimeout(() => this.baglan(), this.bekleme);
    this.bekleme = Math.min(this.bekleme * 2, 30000);
  }

  // Sayfa yeniden öne gelince beklemeden dene
  uyan() {
    if (this.bitti) return;
    if (!this.soket) {
      this.bekleme = 1000;
      this.baglan();
    } else this.yokla();
  }

  // Canlı mı diye sorar; 8 sn içinde cevap gelmezse bağlantıyı yeniler
  yokla() {
    if (!this.bagli) return;
    const s = this.soket;
    this.yolla(0xc0, []);
    clearTimeout(this.cevap);
    this.cevap = setTimeout(() => {
      if (s !== this.soket) return;
      s.onclose = null;
      s.close();
      this.bekleme = 1000;
      this.koptu();
    }, 8000);
  }

  // Saklı ve boş mesaj, aktarıcının o konuda tuttuğu kopyayı siler
  gonder(konu, bayt, sakli) {
    if (!this.bagli) return;
    this.yolla(sakli ? 0x31 : 0x30, [...this.metin(konu), ...bayt]);
  }

  /* ---------- MQTT paketleri ---------- */
  metin(yazi) {
    const b = new TextEncoder().encode(yazi);
    return [b.length >> 8, b.length & 255, ...b];
  }

  yolla(tur, govde) {
    if (!this.soket || this.soket.readyState !== WebSocket.OPEN) return;
    const uzunluk = [];
    let n = govde.length;
    do {
      const b = n % 128;
      n = Math.floor(n / 128);
      uzunluk.push(n ? b | 128 : b);
    } while (n);
    this.soket.send(new Uint8Array([tur, ...uzunluk, ...govde]));
  }

  // Bir paket birkaç parçada, birkaç paket tek parçada gelebilir
  oku(parca) {
    const t = new Uint8Array(this.tampon.length + parca.length);
    t.set(this.tampon);
    t.set(parca, this.tampon.length);
    let bas = 0;
    while (t.length - bas >= 2) {
      let uzunluk = 0, carpan = 1, i = bas + 1, b;
      do {
        if (i >= t.length) return (this.tampon = t.slice(bas));
        b = t[i++];
        uzunluk += (b & 127) * carpan;
        carpan *= 128;
      } while (b & 128 && i - bas < 5);
      if (uzunluk > 200000) return this.soket.close(); // Bu oyunun mesajları bu kadar büyük olamaz
      if (i + uzunluk > t.length) break;
      this.paket(t[bas], t.subarray(i, i + uzunluk));
      bas = i + uzunluk;
    }
    this.tampon = t.slice(bas);
  }

  paket(ilk, govde) {
    const tur = ilk >> 4;
    if (tur === 2) {
      // Bağlantı kabul edildi mi?
      if (govde[1] !== 0) return this.soket.close();
      this.yolla(0x82, [0, 1, ...this.metin(this.konu), 0]); // Konuyu dinle
    } else if (tur === 9) {
      if (govde[2] === 128) return this.soket.close();
      this.bagli = true;
      this.bekleme = 1000;
      this.olay.durum(true);
    } else if (tur === 3) {
      const n = (govde[0] << 8) | govde[1];
      const konu = new TextDecoder().decode(govde.subarray(2, 2 + n));
      const kayma = (ilk >> 1) & 3 ? 2 : 0; // Paket numarası varsa atla
      this.olay.mesaj(konu, govde.slice(2 + n + kayma));
    } else if (tur === 13) clearTimeout(this.cevap);
  }
}
