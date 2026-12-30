// Packs the words of a gift into a short link, and back.
// It guesses every next bit from the letters before it (eight guesses, weighed by how well each did so far) and has read BEKAL first, so it already knows some Indonesian. 1,000 letters take about 440 signs.
// DON'T CHANGE ANYTHING IN THIS FILE, not even one letter of BEKAL: links that are already sent could not be read any more. For something better: a new file and a new first letter in payload.js.
const BEKAL = 'tahunbaru,emas,auld\0Rini\0Panji\0Selamat tahun baru! Semoga 2027 lebih ringan, lebih lucu, dan kita tetap sering ketemu.\0natal,natal,jingle\0Budi Santoso\0Dewi\0Selamat Natal. Semoga Natalmu hangat, rumahmu ramai, dan damainya awet.\0ultah,rame,ultah\0Mbak Sari\0Andi\0Selamat ulang tahun ya! Semoga panjang umur, sehat selalu, dan yang kamu doain cepat kejadian. Amin.\0bebas,laut,nyala\0Ibu\0Kakak\0Nggak ada acara apa-apa. Cuma pengin kamu senyum hari ini.\0bebas,mawar,malam\0Bapak Agus, Keluarga Besar Pak Joko\0Teman-teman SMA\0'
  + 'Halo, apa kabar? Aku mau bilang terima kasih banyak buat semuanya. Makasih ya, udah jadi teman yang selalu ada, udah nemenin aku, udah dengerin cerita aku sepanjang tahun ini. Aku tahu tahun ini nggak gampang, tapi kamu sudah sejauh ini dan aku bangga banget sama kamu. Maaf kalau aku pernah salah, jarang kasih kabar, atau bikin kamu kesal.\n\nTahun depan jangan ke mana-mana ya. Semoga rezeki lancar, kerjaan lancar, sekolah lancar, tidur cukup, cicilan lunas, dan semua yang kita harapkan jadi kenyataan. Jangan lupa makan, jangan lupa istirahat, jangan lupa bahagia. Kalau ada apa-apa, telepon aja, kapan pun juga boleh. Aku sayang kamu, sekarang dan nanti. Kangen kumpul bareng lagi, ngobrol sampai malam, ketawa sampai sakit perut. '
  + 'Sampai ketemu lagi di rumah, peluk dari jauh. Salam buat keluarga di sana, semoga sehat semua.\n\nTerima kasih untuk setiap waktu, perhatian, dan doa yang telah diberikan kepada kami sekeluarga. Mohon maaf lahir dan batin. Semoga Tuhan memberkati kita semua dengan kesehatan, kebahagiaan, dan damai sejahtera di tahun yang baru. Semoga Allah selalu melindungi langkahmu, memudahkan urusanmu, dan membalas semua kebaikanmu. Dari kami yang selalu mendoakan. '
  + 'Bro, traktirannya aku tunggu! Lu gue emang paling asik, gokil banget wkwkwk. Kita harus liburan bareng, nonton, main game, ngopi, makan bakso. Gak usah baper, santai aja. Orang yang paling penting dalam hidupku itu kamu, sayang. Dulu waktu pertama kali kita bertemu, aku belum percaya bisa seperti ini. Bukan karena apa, tetapi karena kamu membuat semuanya terasa lebih mudah. '
  + 'Happy new year! Thank you for everything, my friend. I love you and I wish you all the best for the year ahead. Merry Christmas and happy birthday to you. \u2764\ufe0f \ud83d\ude0a \ud83d\ude02 \ud83e\udd73 \ud83c\udf89 \ud83c\udf86 \ud83d\ude4f \ud83d\ude18\0';
const N = 8, SLOT = 1 << 18, ABJAD = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', BYTE = 16777216;

// how sure: from a score (-2047..2047) to a chance (0..4095), and back. Whole numbers only, so every phone gets exactly the same answer
const S = [1, 2, 3, 6, 10, 16, 27, 45, 73, 120, 194, 310, 488, 747, 1101, 1546, 2047, 2549, 2994, 3348, 3607, 3785, 3901, 3975, 4022, 4050, 4068, 4079, 4085, 4089, 4092, 4093, 4094, 4095];
const peluang = (d) => { if (d > 2047) return 4095; if (d < -2047) return 0; const q = d & 127, i = (d >> 7) + 16; return (S[i] * (128 - q) + S[i + 1] * q + 64) >> 7; };
const NILAI = new Int16Array(4096); { let k = 0; for (let x = -2047; x <= 2047; x++) { const v = peluang(x); while (k <= v) NILAI[k++] = x; } while (k < 4096) NILAI[k++] = 2047; }

class Tebak {
  constructor(p, n, w) { this.p = p; this.n = n; this.w = w; this.at = new Int32Array(N); this.dasar = new Int32Array(N); this.x = new Int32Array(N); this.dulu = [0, 0, 0, 0, 0, 0]; this.kata = this.lalu = 0; this.mulai(); }
  mulai() { // the letters before this one: the last 0 to 5, the word so far, and that word with the one before it
    let h = 0; for (let k = 0; k < 6; k++) { this.dasar[k] = Math.imul(h + k * 7919 + 1, 0x9e3779b1); h = Math.imul(h ^ (this.dulu[k] + 1), 0x01000193) + 0x5bd1; }
    this.dasar[6] = Math.imul(this.kata + 77777, 0x9e3779b1); this.dasar[7] = Math.imul(this.kata ^ Math.imul(this.lalu + 5, 0x2545f491), 0x9e3779b1) + 99; this.simpul = 1;
  }
  tebak() { // chance that the next bit is 1, 1..4094
    const { p, n, w, at, dasar, x } = this; let m = 0, t = 0;
    for (let k = 0; k < N; k++) { let h = Math.imul(dasar[k] ^ Math.imul(this.simpul, 0x2545f491), 0x5bd1e995); h ^= h >>> 15; const j = at[k] = (h >>> 0) % SLOT; if (n[j]) { m++; x[k] = NILAI[p[j] >> 4]; } else x[k] = 0; }
    this.m = m * N; for (let k = 0; k < N; k++) t += w[this.m + k] * x[k];
    return this.kira = Math.min(4094, Math.max(1, peluang(Math.max(-2047, Math.min(2047, Math.floor(t / 65536))))));
  }
  belajar(bit) {
    const { p, n, w, at, x } = this, salah = (bit * 4096 - this.kira) * 10;
    for (let k = 0; k < N; k++) { const j = at[k]; w[this.m + k] += Math.floor((x[k] * salah + 32768) / 65536); p[j] += Math.floor((bit * 65535 - p[j]) * 4 / (n[j] * 4 + 5)); if (n[j] < 30) n[j]++; }
    this.simpul = this.simpul * 2 + bit; if (this.simpul < 256) return;
    const c = this.simpul - 256, l = c >= 65 && c <= 90 ? c + 32 : c; this.dulu.unshift(c); this.dulu.pop();
    if ((l >= 97 && l <= 122) || l > 127) this.kata = Math.imul(this.kata + l, 0x01000193) ^ (this.kata >>> 9); else if (this.kata) { this.lalu = this.kata; this.kata = 0; }
    this.mulai();
  }
}
let siap = null; const baru = () => {
  if (!siap) { siap = new Tebak(new Uint16Array(SLOT).fill(32768), new Uint8Array(SLOT), new Int32Array(N * (N + 1)).fill(22000)); for (const c of new TextEncoder().encode(BEKAL)) for (let i = 7; i >= 0; i--) { siap.tebak(); siap.belajar((c >> i) & 1); } }
  const t = new Tebak(siap.p.slice(), siap.n.slice(), siap.w.slice()); t.dulu = siap.dulu.slice(); t.kata = siap.kata; t.lalu = siap.lalu; t.mulai(); return t;
};
const cek = (u) => { let h = 7; for (const c of u) h = (Math.imul(h, 131) + c + 1) >>> 0; return (h ^ (h >>> 12)) & 4095; }; // a link that lost a piece must not turn into nonsense
const tengah = (a, b, p) => a + Math.floor((b - a) * p / 4096), atas = (v) => Math.floor(v / BYTE);

// The result always ends with a letter: some apps leave a "-" at the end out of the link.
export function padat(teks) {
  const u = new TextEncoder().encode(teks), t = baru(), out = []; let a = 0, b = 0xffffffff;
  for (const c of u) for (let i = 7; i >= 0; i--) { const bit = (c >> i) & 1, m = tengah(a, b, t.tebak()); if (bit) b = m; else a = m + 1; t.belajar(bit); while (atas(a) === atas(b)) { out.push(atas(a)); a = (a % BYTE) * 256; b = (b % BYTE) * 256 + 255; } }
  for (let n = 1; n <= 4; n++) { const s = 2 ** (32 - n * 8), v = Math.ceil(a / s) * s; if (v <= b) { for (let i = 0; i < n; i++) out.push(Math.floor(v / 2 ** (24 - i * 8)) % 256); break; } } // the fewest bytes that still point at this text
  const k = cek(u); let s = ABJAD[k >> 6] + ABJAD[k & 63], sisa = 0, bit = 0; for (const c of out) { sisa = (sisa << 8) | c; bit += 8; while (bit >= 6) { bit -= 6; s += ABJAD[(sisa >> bit) & 63]; } sisa &= 255; } if (bit) s += ABJAD[(sisa << (6 - bit)) & 63];
  return s + 'z';
}
// The text runs until its `akhir`-th zero letter. Gives null when a piece of the link is missing.
export function lega(s, akhir = 4) {
  if (!/^[\w-]{3,}z$/.test(s)) return null; const k = ABJAD.indexOf(s[0]) * 64 + ABJAD.indexOf(s[1]), B = []; let sisa = 0, bit = 0; for (const h of s.slice(2, -1)) { sisa = (sisa << 6) | ABJAD.indexOf(h); bit += 6; if (bit >= 8) { bit -= 8; B.push((sisa >> bit) & 255); } sisa &= 255; }
  const t = baru(), u = []; let a = 0, b = 0xffffffff, x = 0, j = 0; const baca = () => B[j++] || 0; for (let i = 0; i < 4; i++) x = x * 256 + baca();
  while (u.length < 20000 && j < B.length + 12) {
    let c = 1; while (c < 256) { const m = tengah(a, b, t.tebak()), q = x <= m ? 1 : 0; if (q) b = m; else a = m + 1; t.belajar(q); c = c * 2 + q; while (atas(a) === atas(b)) { a = (a % BYTE) * 256; b = (b % BYTE) * 256 + 255; x = (x % BYTE) * 256 + baca(); } }
    u.push(c - 256); if (c > 256 || --akhir) continue;
    const isi = Uint8Array.from(u); if (cek(isi) !== k) return null; try { return new TextDecoder('utf-8', { fatal: true }).decode(isi); } catch { return null; }
  }
  return null;
}
