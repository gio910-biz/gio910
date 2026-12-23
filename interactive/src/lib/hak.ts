import { useSesi, type HakSesi } from "./sesi";

/**
 * GERBANG AKSES — tertutup default.
 * - Tanpa login server → hanya RUTE_PUBLIK yang terbuka.
 * - Dengan login → hak = tier DAN job desk (gio_sesi → gio_job_desk di Supabase):
 *   tier sama tapi job desk beda → modul/rute yang boleh dibuka bisa berbeda.
 */

/** Selalu terbuka (belum perlu sesi): denah kantor, halaman masuk/absen, info. */
export const RUTE_PUBLIK = new Set(["kantor", "absen", "info"]);

/** Rute yang menuntut modul tertentu dari job desk (akses[] di gio_job_desk). */
export const RUTE_MODUL: Record<string, string> = {
  tugas: "tugas",
  alur: "tugas",
  dokumen: "arsip",
  unduh: "arsip",
  aset: "arsip",
  org: "kom",
  ekosistem: "kom",
  inv: "laporan",
  rcos: "laporan",
  analisa: "laporan",
  gerai: "laporan",
  pos: "laporan",
  vendor: "laporan",
  kendali: "log",
  karir: "pengumuman",
};

/** Rute kendali+edit — hanya tier tertentu (di luar job desk biasa). */
export const RUTE_TIER: Record<string, string[]> = {
  edit: ["Pemilik", "Direktur", "Manajemen"],
  parameter: ["Pemilik", "Direktur", "Manajemen"],
};

export type KeputusanKunci = {
  judul: string;
  pesan: string;
  tombolMasuk?: boolean;
};

/**
 * null = rute terbuka; selain itu = layar kunci dengan alasan.
 * Prinsip: tertutup default → buka hanya setelah login + hak mencakup.
 */
export function keputusanRute(
  rute: string,
  hak: HakSesi | null,
  login: boolean,
): KeputusanKunci | null {
  if (RUTE_PUBLIK.has(rute)) return null;
  if (!login || !hak) {
    return {
      judul: "Halaman terkunci",
      pesan: "Masuk dengan akun terdaftar untuk membuka halaman ini. Semua halaman tertutup untuk pengunjung tanpa sesi.",
      tombolMasuk: true,
    };
  }
  const modul = RUTE_MODUL[rute];
  if (modul && !hak.akses.includes(modul)) {
    return {
      judul: "Tidak berhak",
      pesan: `Job desk Anda (${hak.jabatan || "-"} · tier ${hak.tier || "-"}) tidak mencakup modul "${modul}". Hubungi pengelola jika menurut Anda ini keliru.`,
    };
  }
  const tier = RUTE_TIER[rute];
  if (tier && !tier.includes(hak.tier)) {
    return {
      judul: "Khusus pengendali",
      pesan: `Rute ini hanya untuk tier ${tier.join(" / ")}. Tier Anda: ${hak.tier || "-"}.`,
    };
  }
  return null;
}

/** Untuk menyaring nav/pencarian: true = item boleh ditampilkan. */
export function bolehNav(rute: string, hak: HakSesi | null, login: boolean): boolean {
  if (rute.startsWith("ext:") || rute.startsWith("tampil=")) return true;
  return keputusanRute(rute, hak, login) === null;
}

/** Ambil hak dari store (reactive). */
export function useHak(): { hak: HakSesi | null; login: boolean } {
  const hak = useSesi((s) => s.hak);
  const login = useSesi((s) => !!s.tokenServer);
  return { hak, login };
}
