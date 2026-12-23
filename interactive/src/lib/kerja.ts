import { create } from "zustand";
import { ANGGOTA_ID, LANTAI, ORANG, ruangDari } from "../data";
import { diMeja, namaStatus, statusDari, useAbsensi } from "./absensi";
import { jam, menitWIB, tanggalWIB } from "./waktu";

export type Sasaran =
  | { jenis: "anggota"; id: string }
  | { jenis: "ruang"; lantai: number; ruang: string };
export type JenisAksi = "pesan" | "tugas" | "laporan" | "pengumuman";
export type Prioritas = "normal" | "penting" | "mendesak";
export type StatusTugas = "ditugaskan" | "dikerjakan" | "selesai" | "dibatalkan";

export interface Pesan {
  id: string;
  sasaran: Sasaran;
  isi: string;
  prioritas: Prioritas;
  tautan?: string;
  dibuat: string;
  pengirim: string;
}
export interface Tugas {
  id: string;
  sasaran: Sasaran;
  pic: string | null;
  judul: string;
  uraian: string;
  prioritas: Prioritas;
  tenggat: string | null;
  status: StatusTugas;
  dibuat: string;
  diubah: string;
}
export interface Laporan {
  id: string;
  sasaran: Sasaran;
  judul: string;
  kategori: string;
  periode: string;
  isi: string;
  dibuat: string;
}
export type Lingkup = { jenis: "ruang"; lantai: number; ruang: string } | { jenis: "lantai"; lantai: number } | { jenis: "gedung" };
export interface Pengumuman {
  id: string;
  lingkup: Lingkup;
  judul: string;
  isi: string;
  prioritas: Prioritas;
  sampai: string | null;
  dibuat: string;
  arsip: boolean;
}
export interface PerintahKeluar {
  id: string;
  jenis: JenisAksi;
  ref: string;
  sasaran: Sasaran | Lingkup;
  dibuat: string;
  status: "lokal";
}

interface Simpan {
  pesan: Pesan[];
  tugas: Tugas[];
  laporan: Laporan[];
  pengumuman: Pengumuman[];
  keluar: PerintahKeluar[];
}

interface KeadaanKerja extends Simpan {
  aksi: { jenis: JenisAksi; sasaran: Sasaran } | null;
  pesanStatus: string;
  buka: (jenis: JenisAksi, sasaran: Sasaran) => void;
  tutup: () => void;
  kirimPesan: (v: Omit<Pesan, "id" | "dibuat" | "pengirim">) => Pesan;
  buatTugas: (v: Omit<Tugas, "id" | "dibuat" | "diubah" | "status">) => Tugas;
  ubahTugas: (id: string, status: StatusTugas) => void;
  buatLaporan: (v: Omit<Laporan, "id" | "dibuat">) => Laporan;
  buatPengumuman: (v: Omit<Pengumuman, "id" | "dibuat" | "arsip">) => Pengumuman;
  arsipkanPengumuman: (id: string, arsip?: boolean) => void;
  hapusPesan: (id: string) => void;
  hapusLaporan: (id: string) => void;
  hapusTugas: (id: string) => void;
  terima: (data: unknown) => boolean;
  bersihkanStatus: () => void;
}

const KUNCI = "gio-pusat-kerja-v1";
const id = (awal: string) => `${awal}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
const sekarang = () => new Date().toISOString();

export const kunciSasaran = (s: Sasaran) => (s.jenis === "anggota" ? `anggota:${s.id}` : `ruang:${s.lantai}:${s.ruang}`);
export const samaSasaran = (a: Sasaran, b: Sasaran) => kunciSasaran(a) === kunciSasaran(b);
export function namaSasaran(s: Sasaran): string {
  if (s.jenis === "anggota") {
    const a = ANGGOTA_ID[s.id];
    return a ? `${a.nama} · ${a.agen ? "Agen AI" : a.jabatan}` : s.id;
  }
  return ruangDari(s.lantai, s.ruang)?.nama ?? s.ruang;
}
export function labelLingkup(s: Lingkup): string {
  if (s.jenis === "gedung") return "Seluruh gedung";
  if (s.jenis === "lantai") return `Lantai ${LANTAI[s.lantai].kode}`;
  return ruangDari(s.lantai, s.ruang)?.nama ?? s.ruang;
}
export const pengumumanRuang = (p: Pengumuman[], lantai: number, ruang: string) =>
  p.filter((a) => !a.arsip && (!a.sampai || a.sampai >= tanggalWIB()) && (a.lingkup.jenis === "gedung" || (a.lingkup.jenis === "lantai" && a.lingkup.lantai === lantai) || (a.lingkup.jenis === "ruang" && a.lingkup.lantai === lantai && a.lingkup.ruang === ruang)));

function baca(): Simpan {
  const kosong = { pesan: [], tugas: [], laporan: [], pengumuman: [], keluar: [] };
  try {
    const d = JSON.parse(localStorage.getItem(KUNCI) ?? "null");
    if (!d || !Array.isArray(d.pesan) || !Array.isArray(d.tugas)) return kosong;
    return {
      pesan: d.pesan,
      tugas: d.tugas,
      laporan: Array.isArray(d.laporan) ? d.laporan : [],
      pengumuman: Array.isArray(d.pengumuman) ? d.pengumuman : [],
      keluar: Array.isArray(d.keluar) ? d.keluar : [],
    };
  } catch {
    return kosong;
  }
}

export const useKerja = create<KeadaanKerja>()((set, get) => {
  const catat = (jenis: JenisAksi, ref: string, sasaran: Sasaran | Lingkup) => {
    const keluar: PerintahKeluar = { id: id("OUT"), jenis, ref, sasaran, dibuat: sekarang(), status: "lokal" };
    set((s) => ({ keluar: [keluar, ...s.keluar].slice(0, 300) }));
    // Jembatan keluar. Tidak menandai pesan sebagai terkirim: server harus memasang listener sendiri.
    const detail = { ...keluar, data: dataTerakhir(jenis, ref, get()) };
    window.dispatchEvent(new CustomEvent("gio-office-command", { detail }));
    if (window.parent !== window) {
      try { window.parent.postMessage({ type: "gio-office-command", detail }, "https://gio910-biz.vercel.app"); } catch { /* iframe lain */ }
    }
  };
  return {
    ...baca(),
    aksi: null,
    pesanStatus: "",
    buka: (jenis, sasaran) => set({ aksi: { jenis, sasaran }, pesanStatus: "" }),
    tutup: () => set({ aksi: null }),
    kirimPesan: (v) => {
      const p: Pesan = { ...v, id: id("MSG"), dibuat: sekarang(), pengirim: "Operator Denah" };
      set((s) => ({ pesan: [p, ...s.pesan], pesanStatus: `Pesan untuk ${namaSasaran(p.sasaran)} masuk kotak keluar lokal.` }));
      catat("pesan", p.id, p.sasaran);
      return p;
    },
    buatTugas: (v) => {
      const t: Tugas = { ...v, id: id("TSK"), dibuat: sekarang(), diubah: sekarang(), status: "ditugaskan" };
      set((s) => ({ tugas: [t, ...s.tugas], pesanStatus: `Tugas “${t.judul}” dibuat.` }));
      catat("tugas", t.id, t.sasaran);
      return t;
    },
    ubahTugas: (idTugas, status) => set((s) => ({
      tugas: s.tugas.map((t) => t.id === idTugas ? { ...t, status, diubah: sekarang() } : t),
      pesanStatus: `Status tugas diubah menjadi ${status}.`,
    })),
    buatLaporan: (v) => {
      const l: Laporan = { ...v, id: id("RPT"), dibuat: sekarang() };
      set((s) => ({ laporan: [l, ...s.laporan], pesanStatus: `Laporan “${l.judul}” tersimpan dan siap dibagikan.` }));
      catat("laporan", l.id, l.sasaran);
      return l;
    },
    buatPengumuman: (v) => {
      const p: Pengumuman = { ...v, id: id("ANN"), dibuat: sekarang(), arsip: false };
      set((s) => ({ pengumuman: [p, ...s.pengumuman], pesanStatus: `Pengumuman “${p.judul}” diterbitkan untuk ${labelLingkup(p.lingkup)}.` }));
      catat("pengumuman", p.id, p.lingkup);
      return p;
    },
    arsipkanPengumuman: (idPengumuman, arsip = true) => set((s) => ({
      pengumuman: s.pengumuman.map((p) => p.id === idPengumuman ? { ...p, arsip } : p),
      pesanStatus: arsip ? "Pengumuman diarsipkan." : "Pengumuman diterbitkan kembali.",
    })),
    hapusPesan: (idPesan) => set((s) => ({ pesan: s.pesan.filter((p) => p.id !== idPesan), keluar: s.keluar.filter((q) => q.ref !== idPesan) })),
    hapusLaporan: (idLaporan) => set((s) => ({ laporan: s.laporan.filter((p) => p.id !== idLaporan), keluar: s.keluar.filter((q) => q.ref !== idLaporan) })),
    hapusTugas: (idTugas) => set((s) => ({ tugas: s.tugas.filter((p) => p.id !== idTugas), keluar: s.keluar.filter((q) => q.ref !== idTugas) })),
    terima: (data) => {
      if (!data || typeof data !== "object") return false;
      const d = data as { jenis?: string; data?: Record<string, unknown> };
      const v = d.data;
      if (!v || typeof v !== "object") return false;
      const t = v.dibuat;
      if (typeof t !== "string") return false;
      if (d.jenis === "pesan" && typeof v.isi === "string" && v.sasaran) {
        const p = { ...v, id: String(v.id ?? id("MSG")), pengirim: String(v.pengirim ?? "Portal") } as Pesan;
        if (get().pesan.some((q) => q.id === p.id)) return false;
        set((s) => ({ pesan: [p, ...s.pesan] }));
        return true;
      }
      if (d.jenis === "tugas" && typeof v.judul === "string" && v.sasaran) {
        const tgs = { ...v, id: String(v.id ?? id("TSK")), status: v.status ?? "ditugaskan", diubah: v.diubah ?? t } as Tugas;
        if (get().tugas.some((q) => q.id === tgs.id)) return false;
        set((s) => ({ tugas: [tgs, ...s.tugas] }));
        return true;
      }
      if (d.jenis === "pengumuman" && typeof v.judul === "string" && v.lingkup) {
        const p = { ...v, id: String(v.id ?? id("ANN")), arsip: !!v.arsip } as Pengumuman;
        if (get().pengumuman.some((q) => q.id === p.id)) return false;
        set((s) => ({ pengumuman: [p, ...s.pengumuman] }));
        return true;
      }
      if (d.jenis === "laporan" && typeof v.isi === "string" && v.sasaran) {
        const l = { ...v, id: String(v.id ?? id("RPT")) } as Laporan;
        if (get().laporan.some((q) => q.id === l.id)) return false;
        set((s) => ({ laporan: [l, ...s.laporan] }));
        return true;
      }
      return false;
    },
    bersihkanStatus: () => set({ pesanStatus: "" }),
  };
});

function dataTerakhir(jenis: JenisAksi, ref: string, s: KeadaanKerja) {
  if (jenis === "pesan") return s.pesan.find((p) => p.id === ref);
  if (jenis === "tugas") return s.tugas.find((p) => p.id === ref);
  if (jenis === "laporan") return s.laporan.find((p) => p.id === ref);
  return s.pengumuman.find((p) => p.id === ref);
}

let tunda: number | undefined;
useKerja.subscribe((s, lalu) => {
  if (s.pesan === lalu.pesan && s.tugas === lalu.tugas && s.laporan === lalu.laporan && s.pengumuman === lalu.pengumuman && s.keluar === lalu.keluar) return;
  window.clearTimeout(tunda);
  tunda = window.setTimeout(() => {
    try {
      const { pesan, tugas, laporan, pengumuman, keluar } = useKerja.getState();
      localStorage.setItem(KUNCI, JSON.stringify({ pesan, tugas, laporan, pengumuman, keluar }));
    } catch { /* penyimpanan privat */ }
  }, 100);
});

/** Ringkasan berbasis data nyata di store, bukan jawaban AI yang dibuat-buat. */
export function ringkasanOtomatis(s: Sasaran): string {
  const a = useAbsensi.getState();
  if (s.jenis === "anggota") {
    const o = ANGGOTA_ID[s.id];
    if (!o) return "";
    const c = a.catatan[o.id];
    const st = statusDari(c, a.sekarang);
    return [
      `Nama: ${o.nama}`,
      `Jabatan/peran: ${o.jabatan}`,
      `Unit: ${o.unit}`,
      `Lokasi meja/dok: ${LANTAI[o.lantai].kode} · ${ruangDari(o.lantai, o.ruang)?.nama ?? o.ruang}`,
      `Status pukul ${jam(a.sekarang)}: ${namaStatus(st, o.agen)}`,
      `Absen masuk: ${c?.masuk != null ? jam(c.masuk) : "—"} WIB · keluar: ${c?.keluar != null ? jam(c.keluar) : "—"} WIB`,
    ].join("\n");
  }
  const orang = ORANG.filter((o) => o.lantai === s.lantai && o.ruang === s.ruang);
  const hadir = orang.filter((o) => diMeja(statusDari(a.catatan[o.id], a.sekarang))).length;
  const r = ruangDari(s.lantai, s.ruang);
  return [
    `Ruang: ${r?.nama ?? s.ruang} · lantai ${LANTAI[s.lantai].kode}`,
    `Jenis ruang: ${r?.jenis ?? "—"}`,
    `Ukuran denah: ${r?.w.toFixed(2)} × ${r?.d.toFixed(2)} m`,
    `Karyawan di meja: ${hadir} dari ${orang.length}`,
    `Waktu ringkasan: ${jam(menitWIB())} WIB · ${tanggalWIB()}`,
  ].join("\n");
}

export function laporanMarkdown(l: Laporan): string {
  return `# ${l.judul}\n\n- Kategori: ${l.kategori}\n- Periode: ${l.periode}\n- Sasaran: ${namaSasaran(l.sasaran)}\n- Dibuat: ${l.dibuat}\n\n${l.isi}\n`;
}

export function unduhTeks(nama: string, isi: string, tipe = "text/plain") {
  const url = URL.createObjectURL(new Blob([isi], { type: `${tipe};charset=utf-8` }));
  const a = document.createElement("a");
  a.href = url;
  a.download = nama;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
