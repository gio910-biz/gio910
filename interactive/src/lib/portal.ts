/**
 * Jembatan ke portal GIO910.
 *
 * Portal menyiarkan dua peristiwa di halamannya sendiri:
 *   "gio-live-attendance"  absen dan cuti karyawan
 *   "gio-live-agents"      catatan eksekusi agen AI
 * Denah mendengar keduanya bila dipasang di halaman yang sama. Bila dipasang lewat iframe,
 * portal perlu meneruskannya, misalnya:
 *
 *   for (const type of ["gio-live-attendance", "gio-live-agents"])
 *     addEventListener(type, (e) => bingkai.contentWindow.postMessage({ type, detail: e.detail }, asalDenah));
 *
 * dengan asalDenah = alamat tempat denah ini dipasang. Jangan pakai "*": isinya data absen.
 */
import { AGEN, ORANG } from "../data";
import { useAbsensi, type Catatan } from "./absensi";
import { menitWIB, tanggalWIB } from "./waktu";
import { useIoT } from "./iot";
import type { Peristiwa } from "../data/iot";
import { useKerja } from "./kerja";

interface BarisAbsen {
  att_date?: string;
  att_time?: string;
  user_code?: string;
  kind?: string;
  location?: string;
  location_code?: string;
  work_mode?: string;
  outside_office?: boolean;
  distance_m?: number | string | null;
}

interface BarisCuti {
  user_code?: string;
  status?: string;
  jenis?: string;
  tgl_mulai?: string;
  tgl_selesai?: string;
}

interface RincianAbsen {
  attendance?: BarisAbsen[];
  rows?: BarisAbsen[];
  leaveRequests?: BarisCuti[];
  wibDate?: string;
}

interface RincianAgen {
  byId?: Record<string, { status?: string; created_at?: string | null } | undefined>;
}

const ASAL_PORTAL = "https://gio910-biz.vercel.app";
const KARYAWAN = new Map(ORANG.map((o) => [o.id.toUpperCase(), o.id]));

function menit(teks?: string): number | null {
  const m = /^(\d{1,2})[:.](\d{2})/.exec(teks ?? "");
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
}

/** Aturan "di luar kantor" yang sama dengan portal: kode lokasi, kata kunci, atau jarak > 300 m. */
function diLuar(b: BarisAbsen): boolean {
  const mode = b.work_mode ?? "";
  return (
    !!b.outside_office ||
    b.location_code?.toUpperCase() === "LOC-REMOTE" ||
    /luar kantor|remote|wfh|dinas|lapangan/i.test(`${b.location ?? ""} ${mode}`) ||
    (!/^WFO\b/i.test(mode) && b.distance_m != null && Number(b.distance_m) > 300)
  );
}

function catatanKaryawan(d: RincianAbsen, cuti: BarisCuti[]): Record<string, Catatan> {
  const hariIni = d.wibDate ?? tanggalWIB();
  const hasil: Record<string, Catatan> = {};
  for (const b of d.attendance ?? d.rows ?? []) {
    const id = KARYAWAN.get((b.user_code ?? "").trim().toUpperCase());
    const t = menit(b.att_time);
    if (!id || t == null || b.att_date !== hariIni) continue;
    const c = (hasil[id] ??= { masuk: null, keluar: null });
    if (b.kind === "out") c.keluar ??= t;
    else {
      c.masuk ??= t;
      if (diLuar(b)) c.luar = b.location || "Luar kantor";
    }
  }
  for (const b of cuti) {
    const id = KARYAWAN.get((b.user_code ?? "").trim().toUpperCase());
    const akhir = b.tgl_selesai || b.tgl_mulai;
    if (!id || hasil[id] || b.status !== "Disetujui") continue;
    if (b.tgl_mulai && (hariIni < b.tgl_mulai || hariIni > akhir!)) continue;
    hasil[id] = { masuk: null, keluar: null, izin: b.jenis || "Izin" };
  }
  return hasil;
}

/** Agen aktif sejak eksekusinya hari ini. Tanpa eksekusi hari ini, statusnya belum aktif. */
function catatanAgen(d: RincianAgen): Record<string, Catatan> {
  const hasil: Record<string, Catatan> = {};
  for (const a of AGEN) {
    const saat = new Date(d.byId?.[a.id]?.created_at ?? NaN);
    if (Number.isNaN(saat.getTime()) || tanggalWIB(saat) !== tanggalWIB()) continue;
    hasil[a.id] = { masuk: menitWIB(saat), keluar: null, agen: true };
  }
  return hasil;
}

export function dengarkanPortal(): () => void {
  // kiriman satu baris absen tidak membawa daftar cuti, jadi yang terakhir diingat
  let cuti: BarisCuti[] = [];
  const penerima: Record<string, (d: object) => void> = {
    "gio-live-attendance": (d: RincianAbsen) => {
      cuti = d.leaveRequests ?? cuti;
      useAbsensi.getState().terimaPortal("karyawan", catatanKaryawan(d, cuti));
    },
    "gio-live-agents": (d: RincianAgen) => useAbsensi.getState().terimaPortal("agen", catatanAgen(d)),
    "gio-iot-event": (d: object) => useIoT.getState().terima({ ...(d as Peristiwa), sumber: "portal" }),
    "gio-office-incoming": (d: object) => useKerja.getState().terima(d),
  };
  const terima = (jenis: string, d: unknown) => {
    if (d && typeof d === "object") penerima[jenis]?.(d);
  };
  const langsung = (e: Event) => terima(e.type, (e as CustomEvent).detail);
  const pesan = (e: MessageEvent) => {
    if (e.origin === location.origin || e.origin === ASAL_PORTAL) terima(String(e.data?.type), e.data?.detail);
  };
  const jenis = Object.keys(penerima);
  jenis.forEach((j) => window.addEventListener(j, langsung));
  window.addEventListener("message", pesan);
  return () => {
    jenis.forEach((j) => window.removeEventListener(j, langsung));
    window.removeEventListener("message", pesan);
  };
}
