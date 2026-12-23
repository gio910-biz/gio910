import mentah from "./denah.json";
import NAMA from "./nama.json";

export type JenisRuang =
  | "staf"
  | "direksi"
  | "kerja"
  | "rapat"
  | "gudang"
  | "lounge"
  | "aula"
  | "gerai"
  | "kamar"
  | "restoran"
  | "pantry"
  | "toilet"
  | "teknis"
  | "parkir"
  | "tangga"
  | "lift";

/** Satu ruang pada denah. Satuan meter, asal di pojok barat laut lantai. */
export interface Ruang {
  kunci: string;
  nama: string;
  x: number;
  y: number;
  w: number;
  d: number;
  /** titik tengah pintu */
  px: number;
  py: number;
  jenis: JenisRuang;
}

export interface Batas {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

export interface Lantai {
  indeks: number;
  kode: string;
  nama: string;
  ruang: Ruang[];
  koridor: number[][];
  mobil: number[][];
  slot: number[][];
  batas: Batas;
  /** jumlah meja karyawan di lantai ini */
  meja: number;
  /** jumlah dok agen AI di lantai ini */
  dok: number;
  /** jalur masuk keluarnya mobil: [tujuan masuk, tujuan keluar] */
  ruteMobil: [number, number][][];
  tanggaNaik: boolean;
  tanggaTurun: boolean;
}

/** Karyawan atau agen AI. Keduanya memakai catatan absen yang sama. */
export interface Anggota {
  id: string;
  nama: string;
  /** jabatan karyawan, atau nama agen AI */
  jabatan: string;
  unit: string;
  lantai: number;
  ruang: string;
  agen?: true;
}

interface LantaiMentah {
  kode: string;
  nama: string;
  ruang: (string | number)[][];
  koridor: number[][];
  mobil?: number[][];
  slot?: number[][];
}

const m = mentah as unknown as {
  lantai: LantaiMentah[];
  orang: (string | number)[][];
  agen: (string | number)[][];
};

export const ORANG: Anggota[] = m.orang.map(([id, jabatan, unit, lantai, ruang]) => ({
  id: String(id),
  nama: (NAMA as Record<string, string>)[String(id)] ?? String(jabatan),
  jabatan: String(jabatan),
  unit: String(unit),
  lantai: Number(lantai),
  ruang: String(ruang),
}));

export const AGEN: Anggota[] = m.agen.map(([id, nama, lantai, ruang]) => ({
  id: String(id),
  nama: String(nama),
  jabatan: String(nama),
  unit: "Agen AI",
  lantai: Number(lantai),
  ruang: String(ruang),
  agen: true,
}));

export const ANGGOTA_ID: Record<string, Anggota> = Object.fromEntries([...ORANG, ...AGEN].map((o) => [o.id, o]));

export const LANTAI: Lantai[] = m.lantai.map((l, indeks) => {
  const ruang: Ruang[] = l.ruang.map(([kunci, nama, x, y, w, d, px, py, jenis]) => ({
    kunci: String(kunci),
    nama: String(nama),
    x: +x,
    y: +y,
    w: +w,
    d: +d,
    px: +px,
    py: +py,
    jenis: jenis as JenisRuang,
  }));
  const kotak = [
    ...ruang.map((r) => [r.x, r.y, r.w, r.d]),
    ...l.koridor,
    ...(l.slot ?? []),
    ...(l.mobil ?? []),
  ];
  return {
    indeks,
    kode: l.kode,
    nama: l.nama,
    ruang,
    koridor: l.koridor,
    mobil: l.mobil ?? [],
    slot: l.slot ?? [],
    meja: ORANG.filter((o) => o.lantai === indeks).length,
    dok: AGEN.filter((o) => o.lantai === indeks).length,
    tanggaNaik: indeks < m.lantai.length - 1,
    tanggaTurun: indeks > 0,
    // basement: masuk dari selatan lewat koridor x≈46, keluar ke barat lewat koridor z≈11,7
    ruteMobil:
      indeks === 0
        ? [
            [[44.8, 37], [44.8, 34], [48.4, 31.8], [48.4, 9.4]],
            [[48.4, 9.4], [48.4, 31.8], [47.2, 34], [47.2, 37]],
          ]
        : [],
    batas: {
      x0: Math.min(...kotak.map((k) => k[0])),
      y0: Math.min(...kotak.map((k) => k[1])),
      x1: Math.max(...kotak.map((k) => k[0] + k[2])),
      y1: Math.max(...kotak.map((k) => k[1] + k[3])),
    },
  };
});

export const orangDiLantai = LANTAI.map((l) => ORANG.filter((o) => o.lantai === l.indeks));
export const agenDiLantai = LANTAI.map((l) => AGEN.filter((o) => o.lantai === l.indeks));

export function orangDiRuang(lantai: number, kunci: string): Anggota[] {
  return orangDiLantai[lantai].filter((o) => o.ruang === kunci);
}

export function agenDiRuang(lantai: number, kunci: string): Anggota[] {
  return agenDiLantai[lantai].filter((a) => a.ruang === kunci);
}

export function ruangDari(lantai: number, kunci: string): Ruang | undefined {
  return LANTAI[lantai].ruang.find((r) => r.kunci === kunci);
}
