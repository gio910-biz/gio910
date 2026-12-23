/**
 * Menata isi tiap ruang: satu meja untuk tiap posisi, sisanya sesuai jenis ruang.
 * Koordinat sumber untuk kursi saling bertumpuk (108 orang berbagi 19 titik),
 * jadi letak meja dihitung dari ukuran ruang dan posisi pintunya.
 */
import { agenDiRuang, orangDiRuang, type Anggota, type Lantai, type Ruang } from "../data";

export type Tipe =
  | "meja"
  | "mejaDireksi"
  | "kursi"
  | "kursiTamu"
  | "mejaRapat"
  | "sofa"
  | "mejaKopi"
  | "rak"
  | "lemari"
  | "tanaman"
  | "kloset"
  | "wastafel"
  | "konter"
  | "kulkas"
  | "tangga"
  | "tanggaNaik"
  | "tanggaTurun"
  | "vending"
  | "dropbox"
  | "lift"
  | "kasur"
  | "panggung"
  | "mobil"
  | "server"
  | "papan"
  | "mejaBundar"
  | "etalase"
  | "dok"
  | "bangku"
  | "genset"
  | "partisi"
  | "karpet"
  | "sekat"
  | "tv"
  | "cermin"
  | "koper"
  | "shower"
  | "nakas"
  | "mejaRias";

export interface Benda {
  t: Tipe;
  x: number;
  z: number;
  /** putaran sumbu Y; pada r = 0 benda menghadap +z (selatan) */
  r: number;
  sx: number;
  sz: number;
  /** ruang berpenghuni diberi warna penuh, ruang lain dibiarkan pucat */
  hidup: boolean;
}

export interface Meja {
  id: string;
  x: number;
  z: number;
  r: number;
  direksi: boolean;
  ruang: string;
  /** dok agen AI: tanpa meja, kursi, dan lampu */
  agen?: true;
}

export interface Tata {
  benda: Benda[];
  meja: Meja[];
  dok: Meja[];
  /** titik depan pintu lift, tempat orang muncul dan pergi */
  lift: { x: number; z: number }[];
}

export const JARAK_KURSI = { staf: 0.74, direksi: 0.92 };

/** ukuran jejak benda (lebar x, dalam z) sebelum diputar dan diskala */
export const JEJAK: Record<Tipe, [number, number]> = {
  meja: [1.45, 0.7],
  mejaDireksi: [2, 0.95],
  kursi: [0.5, 0.5],
  kursiTamu: [0.5, 0.5],
  mejaRapat: [1, 1],
  sofa: [1.9, 0.85],
  mejaKopi: [0.84, 0.84],
  rak: [1.2, 0.36],
  lemari: [1, 0.45],
  tanaman: [0.55, 0.55],
  kloset: [0.5, 0.75],
  wastafel: [1, 0.5],
  konter: [1, 0.62],
  kulkas: [0.75, 0.7],
  tangga: [1, 1],
  tanggaNaik: [1, 1],
  tanggaTurun: [1, 1],
  vending: [1.1, 0.9],
  dropbox: [1.05, 0.85],
  lift: [2, 2],
  kasur: [1.5, 2.05],
  panggung: [1, 1],
  mobil: [1.8, 4.2],
  server: [0.7, 1],
  papan: [1.7, 0.2],
  mejaBundar: [1.05, 1.05],
  etalase: [0.95, 0.95],
  dok: [0.9, 0.9],
  bangku: [0.4, 0.4],
  genset: [2.4, 1.2],
  partisi: [1, 0.05],
  karpet: [1, 1],
  sekat: [0.05, 1.1],
  tv: [1.15, 0.22],
  cermin: [0.85, 0.09],
  koper: [0.62, 0.42],
  shower: [0.85, 0.85],
  nakas: [0.42, 0.38],
  mejaRias: [1.1, 0.52],
};

const PI = Math.PI;
const PITCH = 1.55;
const jepit = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

class Penata {
  benda: Benda[] = [];
  meja: Meja[] = [];
  dok: Meja[] = [];
  readonly hidup: boolean;
  /** pintu ada di sisi utara ruang */
  readonly utara: boolean;

  constructor(readonly R: Ruang) {
    this.hidup = R.jenis === "staf" || R.jenis === "direksi" || R.jenis === "lift";
    this.utara = Math.abs(R.py - R.y) < Math.abs(R.py - R.y - R.d);
  }

  /** x, z relatif terhadap pojok barat laut ruang */
  taruh(t: Tipe, x: number, z: number, r = 0, sx = 1, sz = 1) {
    this.benda.push({ t, x: this.R.x + x, z: this.R.y + z, r, sx, sz, hidup: this.hidup });
  }

  /** jarak dinding yang bukan sisi pintu, diukur dari utara */
  sisiJauh(jarak: number) {
    return this.utara ? this.R.d - jarak : jarak;
  }

  /** buang benda yang menghalangi bukaan pintu */
  bersihkanPintu() {
    const { R } = this;
    const zp = this.utara ? R.y + 0.6 : R.y + R.d - 0.6;
    this.benda = this.benda.filter((b) => {
      if (b.t === "lift" || b.t.startsWith("tangga") || b.t === "karpet" || b.t === "panggung") return true;
      const [lw, ld] = jejakPutar(b);
      return !(Math.abs(b.x - R.px) < 0.6 + lw / 2 && Math.abs(b.z - zp) < 0.5 + ld / 2);
    });
  }
}

export function jejakPutar(b: Benda): [number, number] {
  const [w, d] = JEJAK[b.t];
  const c = Math.abs(Math.cos(b.r));
  const s = Math.abs(Math.sin(b.r));
  return [w * b.sx * c + d * b.sz * s, w * b.sx * s + d * b.sz * c];
}

/* ------------------------------------------------------------------ */
/* Ruang berpenghuni                                                   */

function tataStaf(p: Penata, orang: Anggota[], agen: Anggota[]) {
  const { R } = p;
  const tukar = R.w < 4.4 && R.d > R.w; // ruang sempit: barisan meja mengikuti sisi panjang
  const L = tukar ? R.d : R.w;
  const D = tukar ? R.w : R.d;
  const pintuU = tukar ? R.py - R.y : R.px - R.x;
  // dok agen AI selalu di dinding barat supaya menghadap kamera; tanpa agen, kepala unit duduk jauh dari pintu
  const balik = !tukar && (agen.length > 0 || pintuU < L / 2 - 0.5);
  const lokal = (u: number, v: number, r: number): [number, number, number] => {
    const U = balik ? L - u : u;
    const q = balik ? -r : r;
    return tukar ? [v, U, PI / 2 - q] : [U, v, q];
  };
  const taruh = (t: Tipe, u: number, v: number, r = 0, sx = 1, sz = 1) => {
    const [x, z, q] = lokal(u, v, r);
    p.taruh(t, x, z, q, sx, sz);
  };
  const kursikan = (o: Anggota, u: number, v: number, r: number, direksi = false) => {
    const [x, z, q] = lokal(u, v, r);
    p.meja.push({ id: o.id, x: R.x + x, z: R.y + z, r: q, direksi, ruang: R.kunci });
  };

  const tepi = 0.35;
  const dalam = L - tepi * 2 - (agen.length ? 1.5 : 0);
  const baris = D >= 7 && orang.length > 8 ? 2 : 1;
  const kolom = (n: number) => Math.ceil(n / (2 * baris));
  const jumlahPulau = (c: number) => Math.ceil(c / 3);
  const lebarPulau = (c: number) => c * PITCH + (jumlahPulau(c) - 1) * 1.1;

  const kepala = orang.length > 4 && dalam - lebarPulau(kolom(orang.length - 1)) >= 4.1;
  const staf = kepala ? orang.slice(1) : orang;
  const c = kolom(staf.length);
  const pulau = jumlahPulau(c);
  const gang =
    pulau > 1 ? jepit((dalam - c * PITCH) / (pulau - 1), 0.45, 1.1) : 0;

  const zona: { j: "kepala" | "pulau" | "rapat" | "santai"; w: number }[] = [];
  if (kepala) zona.push({ j: "kepala", w: 4 });
  zona.push({ j: "pulau", w: c * PITCH + (pulau - 1) * gang });
  let sisa = dalam - zona.reduce((a, z) => a + z.w, 0);
  if (sisa >= 4) {
    zona.push({ j: "rapat", w: 3.6 });
    sisa -= 3.6;
  }
  if (sisa >= 3) {
    zona.push({ j: "santai", w: 2.7 });
    sisa -= 2.7;
  }
  const celah = Math.max(0, sisa) / (zona.length + 1);

  // pusat barisan meja, digeser menjauh dari pintu bila ada tempat
  const pusat =
    baris === 2 ? [2.02, D - 2.12] : [D >= 5.6 && !tukar ? D / 2 + (p.utara ? 0.5 : -0.1) : D / 2 + (tukar ? 0 : 0.08)];

  let u = tepi + celah;
  for (const z of zona) {
    const tengah = u + z.w / 2;
    if (z.j === "kepala") {
      const v = D / 2;
      taruh("karpet", u + 2, v, 0, 3.7, Math.min(3.2, D - 1.2));
      kursikan(orang[0], u + 1.65, v, -PI / 2, true);
      taruh("kursiTamu", u + 2.9, v - 0.55, PI / 2);
      taruh("kursiTamu", u + 2.9, v + 0.55, PI / 2);
      taruh("lemari", 0.3, v - 0.55, PI / 2);
      taruh("lemari", 0.3, v + 0.55, PI / 2);
      taruh("tanaman", 0.5, 0.5);
      if (D > 5) taruh("tanaman", 0.5, D - 0.5);
    } else if (z.j === "pulau") {
      const antre = [...staf];
      let k0 = 0;
      for (let i = 0; i < pulau; i++) {
        const isi = Math.floor(c / pulau) + (i < c % pulau ? 1 : 0);
        const uIsi = u + k0 * PITCH + i * gang;
        for (let k = 0; k < isi; k++)
          for (const v of pusat) {
            const uMeja = uIsi + (k + 0.5) * PITCH;
            if (antre.length) taruh("partisi", uMeja, v, 0, PITCH - 0.12);
            for (const arah of [-1, 1] as const) {
              const o = antre.shift();
              if (o) kursikan(o, uMeja, v + arah * 0.37, arah < 0 ? PI : 0);
            }
          }
        k0 += isi;
      }
      // rak arsip di dinding utara
      if (baris === 1 && !tukar && D >= 4.2)
        for (let q = 0; q < Math.floor(z.w / 1.35); q++) {
          const jeda = q % 4 === 3;
          taruh(jeda ? "tanaman" : "rak", u + 0.7 + q * 1.35, jeda ? 0.42 : 0.27);
        }
    } else if (z.j === "rapat") {
      const pj = Math.min(2.7, D - 2.6);
      const v = D / 2 + (D > 7 ? 0.5 : 0);
      taruh("karpet", tengah, v, 0, 3.1, Math.min(D - 1, pj + 1.4));
      taruh("mejaRapat", tengah, v, 0, 1.1, pj);
      const n = pj > 2.3 ? 3 : 2;
      for (let k = 0; k < n; k++) {
        const dv = (k - (n - 1) / 2) * 0.82;
        taruh("kursiTamu", tengah - 0.88, v + dv, -PI / 2);
        taruh("kursiTamu", tengah + 0.88, v + dv, PI / 2);
      }
      if (D > 5) taruh("papan", tengah, 0.3);
    } else {
      const v = p.utara && !tukar ? D - 0.65 : 0.65;
      const r = p.utara && !tukar ? PI : 0;
      const ke = p.utara && !tukar ? -1 : 1;
      taruh("sofa", tengah, v, r);
      taruh("mejaKopi", tengah, v + ke * 1.05);
      if (D > 5) {
        taruh("kursiTamu", tengah - 0.5, v + ke * 1.95, r + PI);
        taruh("kursiTamu", tengah + 0.5, v + ke * 1.95, r + PI);
      }
      taruh("tanaman", tengah + 1.25, v);
    }
    u += z.w + celah;
  }

  if (agen.length) tataDok(p, agen, (v) => lokal(L - 0.8, v, PI / 2), D);
}

/** Dok agen AI berjajar di dinding ujung, menghadap ke dalam ruang. */
function tataDok(
  p: Penata,
  agen: Anggota[],
  titik: (v: number) => [number, number, number],
  D: number,
) {
  // bila pintunya di sudut yang sama, barisan dok digeser menjauhi bukaan pintu
  const diPintu = Math.abs(p.R.px - p.R.x - titik(D / 2)[0]) < 1.15;
  const awal = diPintu && p.utara ? 1.15 : 0.35;
  const akhir = D - (diPintu && !p.utara ? 1.15 : 0.35);
  const jarak = Math.min(1.2, (akhir - awal) / agen.length);
  agen.forEach((a, i) => {
    const [x, z, r] = titik((awal + akhir) / 2 + (i - (agen.length - 1) / 2) * jarak);
    p.taruh("dok", x, z, r);
    p.dok.push({ id: a.id, x: p.R.x + x, z: p.R.y + z, r, direksi: false, ruang: p.R.kunci, agen: true });
  });
}

function tataDireksi(p: Penata, orang: Anggota[], agen: Anggota[]) {
  const { R } = p;
  const L = R.w;
  const D = R.d;
  const balik = agen.length > 0 || R.px - R.x < L / 2;
  const lokal = (u: number, v: number, r: number): [number, number, number] =>
    balik ? [L - u, v, -r] : [u, v, r];
  const taruh = (t: Tipe, u: number, v: number, r = 0, sx = 1, sz = 1) => {
    const [x, z, q] = lokal(u, v, r);
    p.taruh(t, x, z, q, sx, sz);
  };
  const dalam = L - 0.7 - (agen.length ? 1.4 : 0);
  const lebarKerja = Math.min(4.2, dalam);
  let sisa = dalam - lebarKerja;
  const zona: ("santai" | "bundar" | "rak")[] = [];
  if (sisa >= 3.1) {
    zona.push("santai");
    sisa -= 3.1;
  }
  if (sisa >= 2.9) {
    zona.push("bundar");
    sisa -= 2.9;
  }
  const celah = sisa / (zona.length + 1);

  // satu atau dua meja direksi menghadap ke tengah ruang
  orang.forEach((o, i) => {
    const v = orang.length === 1 ? D / 2 : D * (i ? 0.75 : 0.25);
    const [x, z, r] = lokal(0.35 + 1.6, v, -PI / 2);
    if (i === 0)
      taruh("karpet", 0.35 + 2.05, D / 2, 0, Math.min(3.9, lebarKerja), Math.min(D - 0.6, 5));
    p.meja.push({ id: o.id, x: R.x + x, z: R.y + z, r, direksi: true, ruang: R.kunci });
    taruh("kursiTamu", 0.35 + 2.85, v - 0.5, PI / 2);
    taruh("kursiTamu", 0.35 + 2.85, v + 0.5, PI / 2);
    if (D > 4) taruh("rak", 0.27, v, PI / 2);
  });
  taruh("tanaman", 0.5, 0.5);
  if (D > 4) taruh("tanaman", 0.5, D - 0.5);

  let u = 0.35 + lebarKerja + celah;
  const jauh = p.sisiJauh(0.62);
  const hadap = p.utara ? PI : 0;
  const ke = p.utara ? -1 : 1;
  for (const z of zona) {
    if (z === "santai") {
      taruh("sofa", u + 1.3, jauh, hadap);
      taruh("mejaKopi", u + 1.3, jauh + ke * 1);
      if (D > 5) taruh("sofa", u + 1.3, jauh + ke * 2.05, hadap + PI);
      taruh("tanaman", u + 2.6, jauh);
      u += 3.1 + celah;
    } else {
      const v = D / 2;
      taruh("mejaBundar", u + 1.4, v);
      const n = D > 4 ? 4 : 2;
      for (let k = 0; k < n; k++) {
        const q = n === 2 ? (k ? PI / 2 : -PI / 2) : PI / 4 + (k * PI) / 2;
        taruh("kursiTamu", u + 1.4 + Math.sin(q) * 0.9, v + Math.cos(q) * 0.9, q);
      }
      u += 2.9 + celah;
    }
  }
  if (agen.length) tataDok(p, agen, (v) => lokal(L - 0.75, v, PI / 2), D);
}

/* ------------------------------------------------------------------ */
/* Ruang lain                                                          */

function tataLain(p: Penata, F: Lantai) {
  const { R } = p;
  const { w, d } = R;
  const jauh = (j: number) => p.sisiJauh(j);
  const hadap = p.utara ? PI : 0; // membelakangi dinding jauh
  const ke = p.utara ? -1 : 1;
  const tangga = F.indeks === 0 ? "tanggaNaik" : F.indeks === 7 ? "tanggaTurun" : "tangga";

  switch (R.jenis) {
    case "lift": {
      const liftX = R.kunci === "F1R6" ? 1.2 : w - 1.25;
      const tanggaX = R.kunci === "F1R6" ? w - 0.85 : 0.85;
      p.taruh("lift", liftX, 1.35);
      p.taruh(tangga, tanggaX, 1.5, 0, 1.25, 2.5);
      break;
    }
    case "tangga":
      p.taruh(tangga, w / 2, d / 2 + (p.utara ? 0.4 : -0.4), 0, w - 0.5, d - 1.4);
      break;
    case "toilet": {
      const n = Math.min(8, Math.floor((w - 0.4) / 1.15));
      for (let i = 0; i < n; i++) {
        p.taruh("kloset", 0.75 + i * 1.15, jauh(0.55), hadap);
        p.taruh("sekat", 1.33 + i * 1.15, jauh(0.65));
      }
      if (d > 3)
        for (let i = 0; i < Math.min(3, n); i++) p.taruh("wastafel", 0.8 + i * 1.05, jauh(2.6), hadap + PI);
      break;
    }
    case "gudang": {
      const nx = Math.max(1, Math.floor((w - 0.9) / 1.3));
      const x0 = (w - (nx - 1) * 1.3) / 2;
      const nz = d < 4 ? 1 : Math.floor((d - 1.4) / 1.5);
      for (let j = 0; j < nz; j++)
        for (let i = 0; i < nx; i++) p.taruh("rak", x0 + i * 1.3, jauh(0.35 + j * 1.5), hadap);
      break;
    }
    case "rapat": {
      const panjang = w >= 3.6 || w >= d;
      if (panjang) {
        const tw = jepit(w - 2.6, 1.2, 5.4);
        const td = d < 3.4 ? 0.8 : 1.15;
        p.taruh("mejaRapat", w / 2, d / 2 + ke * -0.15, 0, tw, td);
        const n = Math.max(1, Math.floor(tw / 0.9));
        for (let i = 0; i < n; i++) {
          const x = w / 2 + (i - (n - 1) / 2) * 0.9;
          p.taruh("kursiTamu", x, d / 2 + ke * -0.15 - td / 2 - 0.32, PI);
          p.taruh("kursiTamu", x, d / 2 + ke * -0.15 + td / 2 + 0.32, 0);
        }
        p.taruh("papan", 0.35, d / 2, PI / 2);
      } else {
        const td = Math.min(3, d - 3);
        p.taruh("mejaRapat", w / 2, d / 2, 0, Math.min(0.9, w - 1.4), td);
        for (let i = 0; i < Math.floor(td / 0.9); i++) {
          const z = d / 2 + (i - (Math.floor(td / 0.9) - 1) / 2) * 0.9;
          if (w > 2) p.taruh("kursiTamu", 0.45, z, -PI / 2);
          p.taruh("kursiTamu", w - 0.45, z, PI / 2);
        }
      }
      p.taruh("tanaman", w - 0.45, jauh(0.45));
      break;
    }
    case "aula": {
      p.taruh("panggung", 1.2, d / 2, 0, 1.8, d - 1.2);
      const z0 = 0.9;
      for (let x = 3.5; x < w - 0.8; x += 1.15)
        for (let z = z0; z < d - (p.utara ? 0.6 : 2.1); z += 0.85)
          if (Math.abs(z - d / 2) > 0.5) p.taruh("kursiTamu", x, z, PI / 2);
      break;
    }
    case "gerai": {
      if (w > 3) p.taruh("konter", 1.2, p.sisiJauh(d - 1.4), 0, 1.6);
      for (let x = 0.9; x < w - 0.6; x += 1.35) p.taruh("rak", x, jauh(0.3), hadap);
      if (d > 4)
        for (let x = 1.4; x < w - 0.8; x += 2.1)
          for (let j = 0; j < Math.floor((d - 3.6) / 1.8) + 1; j++)
            p.taruh("etalase", x, jauh(1.75 + j * 1.8));
      break;
    }
    case "kamar": {
      // Kamar hotel lengkap: tempat tidur + nakas, kamar mandi, TV, meja rias, koper, cermin.
      const tengah = w / 2;
      const lapang = w > 4.4;
      p.taruh("karpet", tengah, jauh(1.7), 0, Math.min(w - 0.6, 3.3), 2.2);
      p.taruh("kasur", tengah, jauh(1.25), hadap);
      p.taruh("nakas", tengah - 1.05, jauh(0.35), hadap);
      p.taruh("nakas", tengah + 1.05, jauh(0.35), hadap);
      if (lapang && d > 5.5) p.taruh("tv", tengah, jauh(3.55), hadap + PI);
      // kamar mandi di pojok dekat pintu, di seberang tempat tidur
      const bz = jauh(d - 1.35);
      const bx = w - 0.62;
      p.taruh("shower", bx, bz, hadap);
      p.taruh("kloset", bx - 1.05, bz, hadap);
      p.taruh("wastafel", bx - 0.32, jauh(d - 2.35), hadap);
      p.taruh("sekat", bx - 1.5, bz, 0, 1, 1.7);
      if (lapang) {
        p.taruh("lemari", 0.62, jauh(0.4), PI / 2);
        p.taruh("mejaRias", 0.62, jauh(3.3), PI / 2);
        p.taruh("kursiTamu", 1.5, jauh(3.3), PI / 2);
        p.taruh("sofa", 0.72, jauh(5.15), PI / 2);
        p.taruh("mejaKopi", 1.75, jauh(5.15));
        p.taruh("koper", tengah + 0.9, jauh(2.65));
        p.taruh("tanaman", w - 0.55, jauh(d - 3.4));
      } else {
        p.taruh("mejaRias", 0.62, jauh(3.35), PI / 2);
        p.taruh("koper", tengah + 0.55, jauh(2.65));
      }
      p.taruh("cermin", 0.12, jauh(d - 1.15), PI / 2);
      break;
    }
    case "restoran": {
      const pas = d < 3.2 ? 2.2 : 2.5;
      for (let x = 1.2; x < w - 0.8; x += pas)
        for (let z = d < 3.2 ? d / 2 : 1.4; z < d - 0.7; z += 2.4) {
          p.taruh("mejaBundar", x, z);
          p.taruh("kursiTamu", x - 0.72, z, -PI / 2);
          p.taruh("kursiTamu", x + 0.72, z, PI / 2);
          if (d >= 3.2) {
            p.taruh("kursiTamu", x, z - 0.72, PI);
            p.taruh("kursiTamu", x, z + 0.72, 0);
          }
        }
      break;
    }
    case "pantry": {
      const pj = w < 2.4 ? w - 0.8 : w - 1.7;
      p.taruh("konter", 0.4 + pj / 2, jauh(0.42), hadap, pj);
      if (w >= 2.4) p.taruh("kulkas", w - 0.65, jauh(0.5), hadap);
      if (d > 4 && w > 2.4) {
        p.taruh("mejaBundar", w / 2, jauh(2.4));
        p.taruh("bangku", w / 2 - 0.75, jauh(2.4));
        p.taruh("bangku", w / 2 + 0.75, jauh(2.4));
        p.taruh("bangku", w / 2, jauh(2.4) + ke * 0.75);
      }
      break;
    }
    case "teknis": {
      if (/MEP/.test(R.nama)) {
        p.taruh("genset", 2, d / 2);
        p.taruh("genset", 5.2, d / 2);
      }
      const x0 = /MEP/.test(R.nama) ? 7.4 : 0.9;
      for (let j = 0; j < Math.max(1, Math.floor((d - 1.8) / 1.9)); j++)
        for (let x = x0; x < w - 0.5; x += 0.74) p.taruh("server", x, jauh(0.75 + j * 1.9), hadap);
      break;
    }
    case "parkir":
      // kendaraan berasal dari log parkir, bukan hiasan tetap
      break;
    case "lounge": {
      const n = Math.max(1, Math.floor((w - 0.4) / 4.2));
      for (let i = 0; i < n; i++) {
        const x = (w / n) * (i + 0.5);
        if (w < 2.6) {
          p.taruh("bangku", x, jauh(0.6));
          p.taruh("tanaman", x, jauh(1.5));
          continue;
        }
        p.taruh("sofa", x, jauh(0.6), hadap);
        p.taruh("mejaKopi", x, jauh(1.65));
        if (d > 4) p.taruh("kursiTamu", x - 0.5, jauh(2.6), hadap + PI);
        if (d > 4) p.taruh("kursiTamu", x + 0.5, jauh(2.6), hadap + PI);
        if (w / n > 3) p.taruh("tanaman", x + 1.35, jauh(0.5));
      }
      break;
    }
    default: {
      // ruang kerja cadangan
      const n = w > 6 ? 2 : 1;
      for (let i = 0; i < n; i++) {
        const x = w < 2.4 ? w / 2 : 1.25 + i * 2.6;
        const z = d < 4 ? d / 2 + ke * 0.2 : d / 2;
        p.taruh("meja", Math.min(x, w - 0.85), z, PI);
        p.taruh("kursi", Math.min(x, w - 0.85), z - JARAK_KURSI.staf, PI);
      }
      if (w > 3) p.taruh("rak", w - 0.95, jauh(0.3), hadap);
      if (w > 4) p.taruh("tanaman", w - 2.1, jauh(0.42));
    }
  }

  if (R.kunci === "F1R4") p.taruh("vending", w / 2, d / 2, PI);
  if (R.kunci === "F1R16") p.taruh("dropbox", w / 2, d / 2, PI);

}

export function tataLantai(F: Lantai): Tata {
  const hasil: Tata = { benda: [], meja: [], dok: [], lift: [] };
  for (const R of F.ruang) {
    const p = new Penata(R);
    const orang = orangDiRuang(F.indeks, R.kunci);
    const agen = agenDiRuang(F.indeks, R.kunci);
    if (R.jenis === "staf") tataStaf(p, orang, agen);
    else if (R.jenis === "direksi") tataDireksi(p, orang, agen);
    else {
      tataLain(p, F);
      if (agen.length) tataDok(p, agen, (v) => [0.8, v + R.d * 0.28, -PI / 2], R.d);
    }
    p.bersihkanPintu();
    hasil.benda.push(...p.benda);
    hasil.meja.push(...p.meja);
    hasil.dok.push(...p.dok);
    if (R.jenis === "lift") {
      const l = p.benda.find((b) => b.t === "lift");
      if (l) hasil.lift.push({ x: l.x, z: l.z + 1.05 });
    }
  }
  return hasil;
}
