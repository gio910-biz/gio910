import { LANTAI, ORANG, type Anggota } from "./index";

export type Sumber = "simulasi" | "portal" | "impor";
export type Kanal = "vending" | "gerai" | "dropbox";
export type JenisSensor = "ruang" | "parkir" | "gerbang" | Kanal;
export interface Sensor {
  id: string;
  nama: string;
  jenis: JenisSensor;
  lantai: number;
  ruang: string;
  x: number;
  z: number;
  online: boolean;
  terakhir: number;
  baterai: number;
}
export interface SlotParkir {
  id: string;
  x: number;
  z: number;
  w: number;
  d: number;
  plat: string | null;
  pemilik: string | null;
  jenis: "karyawan" | "tamu" | "driver";
  masuk: number | null;
  sensor: string;
}
export interface Tap {
  lantai: number;
  ruang: string;
  sensor: string;
  at: number;
}
export interface Kartu {
  id: string;
  nama: string;
  jenis: "tamu" | "karyawan";
  instansi: string;
  tuan: string;
  tujuan: string;
  tujuanLantai: number;
  lokasi: Tap | null;
  riwayat: Tap[];
  masuk: number | null;
  keluar: number | null;
  aktif: boolean;
}
export interface Produk {
  id: string;
  nama: string;
  kanal: Kanal;
  lantai: number;
  ruang: string;
  sensor: string;
  stok: number;
  kapasitas: number;
  minimum: number;
  harga: number;
  satuan: string;
}
export interface Peristiwa {
  id: string;
  at: number;
  jenis: string;
  pesan: string;
  sensor: string;
  sumber: Sumber;
  lantai?: number;
  ruang?: string;
  slot?: string;
  kartu?: string;
  sku?: string;
  qty?: number;
  harga?: number;
  plat?: string;
  pemilik?: string;
  online?: boolean;
}

/** Sensor pintu/ruang: satu reader untuk setiap 384 ruangan denah. */
export const SENSOR_RUANG: Sensor[] = LANTAI.flatMap((f) =>
  f.ruang.map((r, i) => ({
    id: `DR-${f.kode}-${r.kunci}`,
    nama: r.nama,
    jenis: "ruang" as const,
    lantai: f.indeks,
    ruang: r.kunci,
    x: r.px,
    z: r.py,
    online: !["F3R15", "fl5-15", "fl7-11"].includes(r.kunci),
    terakhir: 464 - (i % 9),
    baterai: 70 + ((i * 7) % 30),
  })),
);

export const SENSOR_PARKIR: Sensor[] = LANTAI[0].slot.map((s, i) => ({
  id: `LOOP-P${String(i + 1).padStart(2, "0")}`,
  nama: `Sensor slot P-${String(i + 1).padStart(2, "0")}`,
  jenis: "parkir",
  lantai: 0,
  ruang: "F0R9",
  x: s[0] + s[2] / 2,
  z: s[1] + s[3] / 2,
  online: true,
  terakhir: 464,
  baterai: 94,
}));

export const SENSOR_GERBANG: Sensor[] = [
  { id: "ANPR-IN", nama: "Kamera plat masuk", jenis: "gerbang", lantai: 0, ruang: "F0R9", x: 45.9, z: 36.4, online: true, terakhir: 464, baterai: 100 },
  { id: "ANPR-OUT", nama: "Kamera plat keluar", jenis: "gerbang", lantai: 0, ruang: "F0R9", x: 47.2, z: 36.4, online: true, terakhir: 464, baterai: 100 },
];

const plat = ["B 1908 GIO", "B 2841 KAI", "B 1234 AG", "B 7652 SR", "B 9301 HM", "B 6712 DK", "B 4128 LP", "B 2403 RS", "B 8192 FT", "B 5590 NA", "B 7011 PR", "B 4002 MR", "B 1823 TA", "B 8529 RD"];
const pemilik = [ORANG[0].nama, ORANG[2].nama, "Budi Hartono", ORANG[7].nama, "Ratna Sari, S.H.", ORANG[11].nama, "Agus Prakoso", ORANG[15].nama, "Driver — H. Sutikno", ORANG[19].nama, ORANG[23].nama, ORANG[27].nama, ORANG[31].nama, ORANG[35].nama];

/** Slot memakai koordinat denah asli; 14 kendaraan contoh terparkir, 17 kosong. */
export const PARKIR_AWAL: SlotParkir[] = LANTAI[0].slot.map(([x, z, w, d], i) => {
  const terisi = i < 28 && i % 2 === 0;
  const k = Math.floor(i / 2);
  return {
    id: `P-${String(i + 1).padStart(2, "0")}`,
    x: x + w / 2,
    z: z + d / 2,
    w,
    d,
    plat: terisi ? plat[k] : null,
    pemilik: terisi ? pemilik[k] : null,
    jenis: terisi ? (k === 8 ? "driver" : [2, 4, 6].includes(k) ? "tamu" : "karyawan") : "karyawan",
    masuk: terisi ? 415 + k * 3 : null,
    sensor: SENSOR_PARKIR[i].id,
  };
});

export const PRODUK_AWAL: Produk[] = [
  // Hanya SKU yang terverifikasi ada di versi asli (gerai.html E-map + Menu-Kasir + vending.html).
  // Harga 0 = "Harga di mesin" (vending.html: harga/tarif mengikuti layar mesin).
  { id: "VM-AQUA", nama: "AQUA 600 ml", kanal: "vending", lantai: 1, ruang: "F1R4", sensor: "VM-01", stok: 18, kapasitas: 30, minimum: 5, harga: 0, satuan: "botol" },
  { id: "VM-IOT-2", nama: "PRIM-A · 600 ml", kanal: "vending", lantai: 1, ruang: "F1R4", sensor: "VM-01", stok: 12, kapasitas: 24, minimum: 5, harga: 0, satuan: "botol" },
  { id: "GIO910-CAP-001", nama: "Tutup botol matcha Twizo", kanal: "vending", lantai: 1, ruang: "F1R4", sensor: "VM-01", stok: 40, kapasitas: 100, minimum: 10, harga: 25000, satuan: "pcs" },
];

export const SENSOR_STOK: Sensor[] = [
  { id: "VM-01", nama: "Smart vending · pantry", jenis: "vending", lantai: 1, ruang: "F1R4", x: 42.8, z: 4.4, online: true, terakhir: 464, baterai: 100 },
  { id: "POS-01", nama: "POS & rak gerai", jenis: "gerai", lantai: 1, ruang: "G1R1", x: 13.4, z: 4.4, online: true, terakhir: 464, baterai: 100 },
  { id: "DB-01", nama: "Smart dropbox · loker", jenis: "dropbox", lantai: 1, ruang: "F1R16", x: 67.9, z: 4.4, online: true, terakhir: 464, baterai: 100 },
];

export const SENSOR_AWAL = [...SENSOR_RUANG, ...SENSOR_PARKIR, ...SENSOR_GERBANG, ...SENSOR_STOK];

export function tap(lantai: number, ruang: string, at = 464): Tap {
  return { lantai, ruang, sensor: `DR-${LANTAI[lantai].kode}-${ruang}`, at };
}

export const TAMU_AWAL: Kartu[] = [
  { id: "T-001", nama: "Budi Hartono", jenis: "tamu", instansi: "PT Bersih Cemerlang", tuan: "Sarana & Prasarana", tujuan: "F4R12", tujuanLantai: 3, lokasi: tap(1, "F1R14", 460), riwayat: [tap(1, "F1R14", 460)], masuk: 460, keluar: null, aktif: true },
  { id: "T-002", nama: "Ratna Sari, S.H.", jenis: "tamu", instansi: "Notaris Ratna & Rekan", tuan: "Legal & Corporate Sec.", tujuan: "F2R9", tujuanLantai: 3, lokasi: tap(3, "F2R9", 457), riwayat: [tap(1, "F1R14", 445), tap(3, "F2R9", 457)], masuk: 445, keluar: null, aktif: true },
  { id: "T-003", nama: "Agus Prakoso", jenis: "tamu", instansi: "KJPP Mitra Nilai", tuan: "GM 5 · Properti", tujuan: "F2R6", tujuanLantai: 2, lokasi: tap(2, "F2R6", 459), riwayat: [tap(1, "F1R14", 447), tap(2, "F2R6", 459)], masuk: 447, keluar: null, aktif: true },
  { id: "T-004", nama: "Rani Putri", jenis: "tamu", instansi: "PT Sumber Makmur", tuan: "Gerai GIO910", tujuan: "G1R1", tujuanLantai: 1, lokasi: tap(1, "G1R1", 462), riwayat: [tap(1, "F1R14", 452), tap(1, "G1R1", 462)], masuk: 452, keluar: null, aktif: true },
  { id: "T-005", nama: "Dimas Prasetyo", jenis: "tamu", instansi: "PT Solusi Digital", tuan: "Ruang Rapat Direktur", tujuan: "F5R10", tujuanLantai: 4, lokasi: tap(4, "F5R10", 458), riwayat: [tap(1, "F1R14", 450), tap(4, "F5R10", 458)], masuk: 450, keluar: null, aktif: true },
  { id: "T-006", nama: "Maya Lestari", jenis: "tamu", instansi: "Tamu hotel", tuan: "Resepsionis hotel", tujuan: "G5S1", tujuanLantai: 6, lokasi: tap(6, "G5R1", 461), riwayat: [tap(1, "F1R14", 453), tap(6, "G5R1", 461)], masuk: 453, keluar: null, aktif: true },
];

const deteksi: [string, number, string, number][] = [
  ["SGM-13", 2, "F2R6", 461],
  ["MGR-16", 2, "F2R3", 463],
  ["ST-24", 2, "F3S1", 460],
  ["SGM-02", 3, "F3R6", 458],
  ["MGR-01", 3, "F1R7", 462],
  ["CLEVEL1", 4, "F6R4", 459],
  ["DIR-AK", 4, "F5R10", 457],
  ["SPV-15", 2, "F3S1", 462],
];

export function kartuKaryawan(o: Anggota): Kartu {
  const d = deteksi.find(([id]) => id === o.id);
  const lokasi = d ? tap(d[1], d[2], d[3]) : null;
  return {
    id: `K-${o.id}`,
    nama: o.nama,
    jenis: "karyawan",
    instansi: o.unit,
    tuan: o.jabatan,
    tujuan: o.ruang,
    tujuanLantai: o.lantai,
    lokasi,
    riwayat: lokasi ? [lokasi] : [],
    masuk: lokasi?.at ?? null,
    keluar: null,
    aktif: !!lokasi,
  };
}

export const KARTU_AWAL = [...TAMU_AWAL, ...ORANG.map(kartuKaryawan)];

export const LOG_AWAL: Peristiwa[] = [
  { id: "seed-1", at: 460, jenis: "kartu.tap", pesan: "Budi Hartono terdeteksi di Lobi Utama", sensor: "DR-1-F1R14", sumber: "simulasi", lantai: 1, ruang: "F1R14", kartu: "T-001" },
  { id: "seed-2", at: 463, jenis: "stok.jual", pesan: "AQUA 600 ml · 1 botol terjual", sensor: "VM-01", sumber: "simulasi", lantai: 1, ruang: "F1R4", sku: "VM-AQUA", qty: 1, harga: 0 },
  { id: "seed-3", at: 462, jenis: "stok.jual", pesan: "Tutup botol matcha Twizo · 1 pcs terjual", sensor: "VM-01", sumber: "simulasi", lantai: 1, ruang: "F1R4", sku: "GIO910-CAP-001", qty: 1, harga: 25000 },
  { id: "seed-4", at: 415, jenis: "parkir.masuk", pesan: "B 1908 GIO terparkir di P-01", sensor: "LOOP-P01", sumber: "simulasi", lantai: 0, ruang: "F0R9", slot: "P-01" },
  { id: "seed-5", at: 458, jenis: "stok.jual", pesan: "PRIM-A · 600 ml · 1 botol terjual", sensor: "VM-01", sumber: "simulasi", lantai: 1, ruang: "F1R4", sku: "VM-IOT-2", qty: 1, harga: 0 },
  { id: "seed-6", at: 455, jenis: "stok.jual", pesan: "AQUA 600 ml · 2 botol terjual", sensor: "VM-01", sumber: "simulasi", lantai: 1, ruang: "F1R4", sku: "VM-AQUA", qty: 2, harga: 0 },
  { id: "seed-7", at: 451, jenis: "parkir.keluar", pesan: "B 7782 RF keluar dari P-29", sensor: "ANPR-OUT", sumber: "simulasi", lantai: 0, ruang: "F0R9", slot: "P-29" },
].sort((a, b) => b.at - a.at) as Peristiwa[];

export const NAMA_KANAL: Record<Kanal, string> = { vending: "Vending", gerai: "Gerai", dropbox: "Dropbox" };
export const rupiah = (n: number) => `Rp ${n.toLocaleString("id-ID")}`;
export const labelLantai = (i: number) => (i === 0 ? "B1" : String(i));
