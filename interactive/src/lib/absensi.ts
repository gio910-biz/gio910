import { create } from "zustand";
import { AGEN, ANGGOTA_ID, ORANG, type Anggota } from "../data";
import { BATAS_TEPAT, HARI_MULAI, HARI_SELESAI, menitWIB, tanggalWIB } from "./waktu";

/** Catatan absen hari ini untuk satu karyawan atau satu agen AI. */
export interface InfoBiometrik {
  metode: string;
  liveness: number;
  jarakMeter: number;
  lat: number;
  lng: number;
  lokasiLabel: string;
  kodeLokasi: string;
  diLuarKantor: boolean;
  /** Foto kamera live (data URI) — wajib untuk absensi masuk server-side (gio_complete_entry). */
  foto?: string;
}

export interface Catatan {
  masuk: number | null;
  keluar: number | null;
  izin?: string;
  luar?: string;
  /** alasan cuti / dinas luar */
  alasan?: string;
  /** milik agen AI: tidak mengenal terlambat */
  agen?: true;
  /** rincian verifikasi biometrik & geofence */
  bio?: InfoBiometrik;
}

export type Status = "belum" | "hadir" | "terlambat" | "luar" | "izin" | "pulang";

/**
 * Satu-satunya sumber status, untuk karyawan maupun agen AI. Kartu absen, daftar,
 * label ruang, dan denah 3D semuanya memanggil fungsi ini, jadi tidak mungkin berbeda.
 */
export function statusDari(c: Catatan | undefined, sekarang: number): Status {
  if (!c) return "belum";
  if (c.izin) return "izin";
  if (c.masuk == null || sekarang < c.masuk) return "belum";
  if (c.keluar != null && sekarang >= c.keluar) return "pulang";
  if (c.luar) return "luar";
  return c.masuk > BATAS_TEPAT && !c.agen ? "terlambat" : "hadir";
}

const NAMA_STATUS: Record<Status, string> = {
  belum: "Belum absen",
  hadir: "Hadir",
  terlambat: "Terlambat",
  luar: "Luar kantor",
  izin: "Izin",
  pulang: "Sudah pulang",
};
const NAMA_STATUS_AGEN: Partial<Record<Status, string>> = {
  belum: "Belum aktif",
  hadir: "Aktif",
  pulang: "Berhenti",
};

export const namaStatus = (s: Status, agen?: boolean) => (agen && NAMA_STATUS_AGEN[s]) || NAMA_STATUS[s];

/** Warna status, dipakai sama persis di panel dan di denah. */
export const WARNA_STATUS: Record<Status, string> = {
  belum: "#f4f3ec",
  hadir: "#35a574",
  terlambat: "#e0852f",
  luar: "#3f93c9",
  izin: "#8576d6",
  pulang: "#93a19d",
};

/** Ada di tempatnya: karyawan duduk di meja, agen AI bekerja di dok. */
export const diMeja = (s: Status) => s === "hadir" || s === "terlambat";

export function jumlahHadir(daftar: Anggota[], catatan: Record<string, Catatan>, sekarang: number): number {
  let n = 0;
  for (const o of daftar) if (diMeja(statusDari(catatan[o.id], sekarang))) n++;
  return n;
}

export type Mode = "simulasi" | "langsung";
export type Sumber = "contoh" | "kosong" | "portal";

export interface Keadaan {
  lantai: number;
  dipilih: string | null;
  disorot: string | null;
  sekarang: number;
  berjalan: boolean;
  mode: Mode;
  sumber: Sumber;
  catatan: Record<string, Catatan>;
  /** catatan sebelumnya per anggota, untuk tombol Urungkan */
  riwayat: Record<string, (Catatan | null)[]>;
  /** penanda perubahan oleh pengguna; denah memakainya untuk fokus kamera */
  peristiwa: { id: string; nomor: number } | null;
  /** nama asli tampil secara bawaan; bisa disembunyikan seperti tampilan tamu portal */
  tampilNama: boolean;

  pilihLantai: (i: number) => void;
  pilih: (id: string | null) => void;
  sorot: (id: string | null) => void;
  absenMasuk: (id: string, luar?: string, bio?: InfoBiometrik) => void;
  absenKeluar: (id: string, bio?: InfoBiometrik) => void;
  ajukanCuti: (id: string, jenis: string) => void;
  batalkanCuti: (id: string) => void;
  gantiNama: (tampil: boolean) => void;
  urungkan: (id: string) => void;
  aturJam: (menit: number) => void;
  putar: (jalan: boolean) => void;
  ikutiWIB: () => void;
  kosongkan: () => void;
  muatContoh: () => void;
  /** data portal datang terpisah: absen karyawan dan catatan agen AI */
  terimaPortal: (bagian: "karyawan" | "agen", catatan: Record<string, Catatan>) => void;
}

/* ------------------------------------------------------------------ */
/* Data contoh: hari kerja biasa, sama setiap kali dibuka.             */

/** Yang sengaja belum absen, supaya langsung bisa dicoba. */
export const CONTOH_BELUM = "ST-24";
const AGEN_BELUM = new Set(["AG-06", "AG-26"]);
const JAM_AWAL = 464; // 07:44

function acak(teks: string): () => number {
  let h = 2166136261;
  for (let i = 0; i < teks.length; i++) h = Math.imul(h ^ teks.charCodeAt(i), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

export function hariContoh(): Record<string, Catatan> {
  const hasil: Record<string, Catatan> = {};
  for (const o of ORANG) {
    if (o.id === CONTOH_BELUM) continue;
    const r = acak(o.id);
    r();
    const nasib = r();
    const normal = () => Math.sqrt(-2 * Math.log(1 - r() * 0.999)) * Math.cos(2 * Math.PI * r());
    if (nasib < 0.045) {
      hasil[o.id] = { masuk: null, keluar: null, izin: "Cuti" };
      continue;
    }
    if (nasib < 0.075) continue; // tidak pernah absen
    const masuk = Math.round(Math.min(528, Math.max(402, 461 + normal() * 21)));
    const keluar = Math.round(Math.min(1128, Math.max(1050, 1066 + normal() * 17)));
    hasil[o.id] = { masuk, keluar };
    if (nasib < 0.12) hasil[o.id].luar = "Dinas luar";
  }
  for (const a of AGEN) {
    if (AGEN_BELUM.has(a.id)) continue;
    const r = acak(a.id);
    r();
    // separuh berjalan sepanjang hari, sisanya dinyalakan pagi hari
    hasil[a.id] = { masuk: r() < 0.5 ? 0 : 420 + Math.floor(r() * 60), keluar: null, agen: true };
  }
  return hasil;
}

/* ------------------------------------------------------------------ */
/* Penyimpanan di peramban                                             */

/** Catatan absen: ditulis hanya saat ada absen, langsung, dan dibagi ke semua tab. */
const KUNCI = "denah-absen-v2";
/** Jam, lantai, dan pilihan: hanya untuk memulihkan tampilan setelah muat ulang. */
const KUNCI_TAMPILAN = "denah-tampilan-v2";

interface SimpananAbsen {
  tanggal: string;
  catatan: Record<string, Catatan>;
  sumber: Sumber;
  /** jam saat perubahan dibuat */
  sekarang: number;
}

interface SimpananTampilan {
  tanggal: string;
  sekarang: number;
  lantai: number;
  dipilih: string | null;
}

function urai<T extends { tanggal: string }>(teks: string | null): T | null {
  try {
    const s = JSON.parse(teks ?? "null") as T | null;
    return s?.tanggal === tanggalWIB() ? s : null;
  } catch {
    return null;
  }
}

function ambil(kunci: string): string | null {
  try {
    return localStorage.getItem(kunci);
  } catch {
    return null;
  }
}

function tulis(kunci: string, isi: object) {
  try {
    localStorage.setItem(kunci, JSON.stringify({ tanggal: tanggalWIB(), ...isi }));
  } catch {
    /* mode privat: cukup di memori */
  }
}

const absenAwal = urai<SimpananAbsen>(ambil(KUNCI));
const tampilanAwal = urai<SimpananTampilan>(ambil(KUNCI_TAMPILAN));
const jepit = (t: number) => Math.min(HARI_SELESAI, Math.max(HARI_MULAI, t));

export const useAbsensi = create<Keadaan>()((set, get) => {
  /** Semua perubahan absen lewat sini: catat riwayat lalu ganti catatannya. */
  const ubah = (id: string, baru: Catatan | null) => {
    if (!ANGGOTA_ID[id]) return;
    const { catatan, riwayat, peristiwa } = get();
    const lama = catatan[id] ?? null;
    const berikut = { ...catatan };
    if (baru) berikut[id] = baru;
    else delete berikut[id];
    set({
      catatan: berikut,
      riwayat: { ...riwayat, [id]: [...(riwayat[id] ?? []), lama].slice(-10) },
      peristiwa: { id, nomor: (peristiwa?.nomor ?? 0) + 1 },
      dipilih: id,
      lantai: ANGGOTA_ID[id].lantai,
    });
  };

  return {
    lantai: tampilanAwal?.lantai ?? 2,
    dipilih: tampilanAwal ? tampilanAwal.dipilih : CONTOH_BELUM,
    disorot: null,
    sekarang: tampilanAwal?.sekarang ?? absenAwal?.sekarang ?? JAM_AWAL,
    berjalan: false,
    mode: "simulasi",
    sumber: absenAwal?.sumber ?? "contoh",
    catatan: absenAwal?.catatan ?? hariContoh(),
    riwayat: {},
    peristiwa: null,
    tampilNama: true,

    pilihLantai: (i) =>
      set((s) => ({
        lantai: Math.max(0, Math.min(7, i)),
        disorot: null,
        dipilih: s.dipilih && ANGGOTA_ID[s.dipilih].lantai === Math.max(0, Math.min(7, i)) ? s.dipilih : null,
      })),
    pilih: (id) => set(id ? { dipilih: id, lantai: ANGGOTA_ID[id].lantai } : { dipilih: null }),
    sorot: (id) => {
      if (get().disorot !== id) set({ disorot: id });
    },

    absenMasuk: (id, luar, bio) =>
      ubah(id, {
        masuk: Math.floor(get().sekarang),
        keluar: null,
        ...(luar ? { luar } : {}),
        ...(bio ? { bio } : {}),
        ...(ANGGOTA_ID[id]?.agen ? { agen: true as const } : {}),
      }),
    absenKeluar: (id, bio) => {
      const c = get().catatan[id];
      if (c?.masuk != null) ubah(id, { ...c, keluar: Math.floor(get().sekarang), ...(bio ? { bio } : {}) });
    },
    ajukanCuti: (id, jenis) => {
      const dinas = /dinas|lapangan|kunjungan|survei/i.test(jenis);
      ubah(id, {
        // dinas luar tetap punya jam masuk, hanya lokasinya yang di luar kantor
        masuk: dinas ? Math.floor(get().sekarang) : null,
        keluar: null,
        izin: dinas ? undefined : jenis,
        ...(dinas ? { luar: jenis } : {}),
        alasan: jenis,
        ...(ANGGOTA_ID[id]?.agen ? { agen: true as const } : {}),
      });
    },
    batalkanCuti: (id) => ubah(id, null),
    gantiNama: (tampil) => set({ tampilNama: tampil }),
    urungkan: (id) => {
      const { riwayat, catatan, peristiwa } = get();
      const tumpukan = riwayat[id];
      if (!tumpukan?.length) return;
      const lama = tumpukan[tumpukan.length - 1];
      const berikut = { ...catatan };
      if (lama) berikut[id] = lama;
      else delete berikut[id];
      set({
        catatan: berikut,
        riwayat: { ...riwayat, [id]: tumpukan.slice(0, -1) },
        peristiwa: { id, nomor: (peristiwa?.nomor ?? 0) + 1 },
      });
    },

    aturJam: (t) => set({ sekarang: jepit(t), mode: "simulasi" }),
    putar: (jalan) => set({ berjalan: jalan, mode: "simulasi", sekarang: jepit(get().sekarang) }),
    ikutiWIB: () => set({ mode: "langsung", berjalan: true, sekarang: menitWIB() }),
    kosongkan: () => set({ catatan: {}, riwayat: {}, sumber: "kosong" }),
    muatContoh: () =>
      set({
        catatan: hariContoh(),
        riwayat: {},
        sumber: "contoh",
        mode: "simulasi",
        sekarang: JAM_AWAL,
      }),
    terimaPortal: (bagian, baru) =>
      set((s) => {
        // bagian lain dipertahankan hanya bila sudah dari portal; data contoh tidak boleh tercampur
        const sisa =
          s.sumber === "portal"
            ? Object.entries(s.catatan).filter(([id]) => !!ANGGOTA_ID[id]?.agen !== (bagian === "agen"))
            : [];
        return {
          catatan: { ...Object.fromEntries(sisa), ...baru },
          riwayat: {},
          sumber: "portal",
          mode: "langsung",
          berjalan: true,
          sekarang: menitWIB(),
        };
      }),
  };
});

let dariTabLain = false;
let tunda: number | undefined;
useAbsensi.subscribe((s, lalu) => {
  if (s.sumber === "portal") return; // data portal tidak disalin ke peramban
  if (s.catatan !== lalu.catatan && !dariTabLain)
    tulis(KUNCI, { catatan: s.catatan, sumber: s.sumber, sekarang: s.sekarang });
  if (s.sekarang === lalu.sekarang && s.lantai === lalu.lantai && s.dipilih === lalu.dipilih) return;
  window.clearTimeout(tunda);
  tunda = window.setTimeout(() => {
    const { sekarang, lantai, dipilih } = useAbsensi.getState();
    tulis(KUNCI_TAMPILAN, { sekarang, lantai, dipilih });
  }, 150);
});

window.addEventListener("storage", (e) => {
  if (e.key !== KUNCI || useAbsensi.getState().sumber === "portal") return;
  const s = urai<SimpananAbsen>(e.newValue);
  if (!s) return;
  dariTabLain = true;
  // Jam tiap tab bisa berbeda. Tanpa ikut jam pengirim, absen keluar pukul 17:05
  // belum terlihat di tab yang jamnya masih 16:50.
  useAbsensi.setState((k) => ({
    catatan: s.catatan,
    sumber: s.sumber,
    ...(k.mode === "simulasi" ? { sekarang: s.sekarang } : {}),
  }));
  dariTabLain = false;
});

/* Jam: 1 menit simulasi tiap 3 detik, atau jam WIB sungguhan. */
const DETIK_PER_MENIT = 3;
let sisa = 0;
let terakhir = performance.now();
window.setInterval(() => {
  const kini = performance.now();
  const dt = Math.min(1, (kini - terakhir) / 1000);
  terakhir = kini;
  const s = useAbsensi.getState();
  if (s.mode === "langsung") {
    const t = menitWIB();
    if (t !== s.sekarang) useAbsensi.setState({ sekarang: t });
    return;
  }
  if (!s.berjalan) return;
  sisa += dt / DETIK_PER_MENIT;
  if (sisa >= 1) {
    const maju = Math.floor(sisa);
    sisa -= maju;
    const t = s.sekarang + maju;
    useAbsensi.setState(
      t >= HARI_SELESAI ? { sekarang: HARI_SELESAI, berjalan: false } : { sekarang: t },
    );
  }
}, 200);
