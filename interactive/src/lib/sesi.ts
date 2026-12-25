import { create } from "zustand";
import { ANGGOTA_ID, ORANG } from "../data";
import { avatarSvg, emailDariId, tierDariId, type TierRBAC } from "../data/ekosistem";
import { useAbsensi, type InfoBiometrik } from "./absensi";
import { db } from "./db";
import { jam } from "./waktu";

export interface AkunSesi {
  id: string;
  nama: string;
  jabatan: string;
  unit: string;
  tier: TierRBAC;
  email: string;
  avatar: string;
  metodeAuth: string;
  token: string;
  masukPada: string;
  berlakuSampai: string;
}

export type StatusKYC = "terverifikasi" | "menunggu_hr" | "ditolak" | "belum";

export interface ProfilKYC {
  uid: string;
  status: StatusKYC;
  jenisDok: "KTP" | "KIA" | "Paspor";
  nomorMask: string;
  namaDok: string;
  kewarganegaraan: string;
  wajahTerdaftar: boolean;
  skorWajah: number;
  suaraTerdaftar: boolean;
  sampelSuara: number;
  catatanHR?: string;
  diperbarui: string;
}

/** Hak akses dari server (gio_sesi): tier + job desk + modul yang boleh dibuka. */
export interface HakSesi {
  tier: string;
  jabatan: string;
  unit: string;
  akses: string[];
}

export interface LogAuditKantor {
  id: string;
  jam: string;
  pelaku: string;
  modul: string;
  aksi: string;
}

export type JenisModalKeamanan =
  | null
  | { mode: "masuk" | "absen-masuk" | "absen-keluar"; targetId?: string }
  | { mode: "kyc"; tabAwal?: "wajah" | "suara" | "dokumen" | "hr" }
  | { mode: "password-zip" };

interface KeadaanSesi {
  sesi: AkunSesi | null;
  kycById: Record<string, ProfilKYC>;
  sandiHash: Record<string, string>;
  otpAktif: { uid: string; email: string; kode: string; kedaluwarsa: number } | null;
  logAudit: LogAuditKantor[];
  modal: JenisModalKeamanan;

  bukaModal: (m: JenisModalKeamanan) => void;
  tutupModal: () => void;
  catatAudit: (aksi: string, modul: string, pelaku?: string) => void;
  masukDanAbsen: (p: {
    uid: string;
    jenis: "masuk" | "absen-masuk" | "absen-keluar";
    bio: InfoBiometrik;
    catatAbsen?: boolean;
  }) => AkunSesi | null;
  keluarSesi: () => void;
  simpanKYC: (uid: string, patch: Partial<ProfilKYC>) => void;
  putuskanKYC: (uid: string, setuju: boolean, catatanHR: string) => void;
  kirimOTP: (uid: string) => { kode: string; email: string };
  setelPassword: (uid: string, password: string) => Promise<void>;
  periksaPassword: (uid: string, password: string) => Promise<boolean>;

  /** Token sesi server (gio_masuk) — sumber identitas login yang sesungguhnya. */
  tokenServer: string | null;
  /** uid (entity) pemilik sesi server — dasar pengecekan e-KYC wajib tier tinggi. */
  uidLogin: string | null;
  /** null = belum ada hak dari server → semua halaman non-publik tertutup. */
  hak: HakSesi | null;
  /** Hasil absensi terakhir ke server (gio_complete_entry / fn_clock_out) — dilaporkan apa adanya. */
  hasilAbsenServer: { ok: boolean; pesan: string } | null;
  masukServer: (email: string, sandi: string) => Promise<{ ok: boolean; error?: string; uid?: string }>;
  /** Login biometrik (wajah128-D + timbre suara16-D) — server yang mencocokkan ke master e-KYC. */
  masukBio: (wajah: number[], suara: number[]) => Promise<{ ok: boolean; error?: string; uid?: string }>;
  /** Login OTP: kode6 digit dari email — identifier akun (bukan email yang diketik pengguna). */
  masukOtp: (identifier: string, kode: string) => Promise<{ ok: boolean; error?: string; uid?: string }>;
  cekWajah: (wajah: number[]) => Promise<{ ok: boolean; error?: string; uid?: string }>;
  cekSuara: (suara: number[]) => Promise<{ ok: boolean; error?: string; uid?: string }>;
  cekOtp: (identifier: string, kode: string) => Promise<{ ok: boolean; error?: string; email?: string; uid?: string }>;
  cekZip: (uid: string, sha256: string) => Promise<{ ok: boolean; error?: string; uid?: string }>;
  periksaSesiServer: () => Promise<boolean>;
  keluarServer: () => Promise<void>;
  /** Minta kode OTP dikirim ke email terdaftar — kode TIDAK pernah ditampilkan di layar. */
  kirimOTPNyata: (email: string) => Promise<{ ok: boolean; pesan: string }>;
  /** Verifikasi kode OTP yang diketik pengguna dari inbox-nya. */
  verifikasiOTPNyata: (email: string, kode: string) => Promise<{ ok: boolean; error?: string }>;
}

const KUNCI_SESI = "gio-sesi-sso-v2";
const KUNCI_KYC = "gio-kyc-store-v2";
const KUNCI_AUDIT = "gio-audit-kantor-v2";
const KUNCI_SANDI = "gio-sandi-hash-v2";
const KUNCI_TOKEN = "gio-token-server-v1";

/** Edge Function auth GIO910 — send-otp/verify-otp mengirim kode ke EMAIL terdaftar (tidak pernah ditampilkan). */
const FN_AUTH = "https://bhgaryezfehvfrhzlgaa.supabase.co/functions/v1/gio910-auth";
const ANON_AUTH = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJoZ2FyeWV6ZmVodmZyaHpsZ2FhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc0NDI2MzgsImV4cCI6MjExMzAxODYzOH0.WEJ8C9KrmDBqsVSyi43vhe4n5adYTiQQdGK8BB9u0-8";

async function panggilAuth(
  rute: string,
  body: Record<string, unknown>,
): Promise<{ ok?: boolean; error?: string; message?: string; maskedEmail?: string; token?: string }> {
  const coba = async (url: string, hdr: Record<string, string>) => {
    const r = await fetch(url, {
      method: "POST",
      headers: hdr,
      body: JSON.stringify(body),
      signal: typeof AbortSignal !== "undefined" && "timeout" in AbortSignal
        ? AbortSignal.timeout(15000)
        : undefined,
    });
    const t = (await r.json().catch(() => ({}))) as Record<string, unknown>;
    return { status: r.status, t };
  };
  const h = typeof location !== "undefined" ? location.hostname : "";
  const lokal = h === "localhost" || h === "127.0.0.1";
  try {
    if (!lokal) {
      // Domain resmi: proxy same-origin Vercel (/api/auth/* → Edge Function) — lolos CORS.
      const a = await coba(`/api/auth/${rute}`, { "Content-Type": "application/json" });
      if (a.status === 200 && ("ok" in a.t || "error" in a.t)) return a.t as never;
    }
    // Cadangan: langsung ke Edge Function (hanya lolos CORS dari origin resmi).
    const b = await coba(`${FN_AUTH}/${rute}`, {
      "Content-Type": "application/json",
      apikey: ANON_AUTH,
      Authorization: `Bearer ${ANON_AUTH}`,
    });
    if (b.status === 200) return b.t as never;
    return { ok: false, error: "OTP hanya tersedia dari domain resmi (pembatasan CORS function)." };
  } catch (e) {
    return {
      ok: false,
      error: lokal
        ? "OTP hanya tersedia di domain resmi (gio910-biz.vercel.app) — pengujian lokal dibatasi CORS."
        : e instanceof Error
          ? e.message
          : String(e),
    };
  }
}

function kycAwal(): Record<string, ProfilKYC> {
  let map: Record<string, ProfilKYC> = {};
  let dariLokal = false;
  try {
    const tersimpan = JSON.parse(localStorage.getItem(KUNCI_KYC) ?? "null");
    if (tersimpan && typeof tersimpan === "object" && Object.keys(tersimpan).length > 0) {
      map = tersimpan;
      dariLokal = true;
    }
  } catch { /* abaikan */ }
  if (!dariLokal) {
  ORANG.forEach((o, idx) => {
    const terverifikasi = idx < 38 || ["OWN1", "CLEVEL1", "CLEVEL2", "CLEVEL3", "ST-24"].includes(o.id);
    const menunggu = !terverifikasi && idx % 9 === 0;
    map[o.id] = {
      uid: o.id,
      status: terverifikasi ? "terverifikasi" : menunggu ? "menunggu_hr" : "belum",
      jenisDok: "KTP",
      nomorMask: terverifikasi || menunggu ? `3174••••••••${String(1000 + idx).slice(-4)}` : "",
      namaDok: o.nama,
      kewarganegaraan: "WNI",
      wajahTerdaftar: terverifikasi || menunggu,
      skorWajah: terverifikasi ? 96.4 + (idx % 3) * 0.8 : menunggu ? 92.1 : 0,
      suaraTerdaftar: terverifikasi,
      sampelSuara: terverifikasi ? 2 : menunggu ? 1 : 0,
      diperbarui: "2026-12-22T07:15:00.000Z",
    };
  });
  }
  // Pemilik (OWN1) telah menyerahkan dokumen KYC & mengesahkan sendiri → selalu terverifikasi,
  // termasuk bila data lama di localStorage menyimpan status lain.
  if (map["OWN1"]) {
    map["OWN1"].status = "terverifikasi";
    map["OWN1"].jenisDok = "KTP";
    map["OWN1"].wajahTerdaftar = true;
    map["OWN1"].suaraTerdaftar = true;
    map["OWN1"].sampelSuara = 2;
  }
  return map;
}

function bacaSesi(): AkunSesi | null {
  try {
    const s = JSON.parse(localStorage.getItem(KUNCI_SESI) ?? "null") as AkunSesi | null;
    if (s && s.id && ANGGOTA_ID[s.id] && Date.parse(s.berlakuSampai) > Date.now()) return s;
  } catch { /* abaikan */ }
  return null;
}

function bacaAudit(): LogAuditKantor[] {
  try {
    const a = JSON.parse(localStorage.getItem(KUNCI_AUDIT) ?? "null");
    if (Array.isArray(a) && a.length) return a;
  } catch { /* abaikan */ }
  return [
    { id: "AUD-1", jam: "07:18", pelaku: "Slamet Sugiono (OWN1)", modul: "SSO", aksi: "Pemeriksaan pagi sistem Holding OS & Denah B1–Lt.7" },
    { id: "AUD-2", jam: "07:32", pelaku: "Sri Sugiarti (CLEVEL2)", modul: "Keuangan", aksi: "Rekonsiliasi kas 1101 & kesiapan rapat Komite Investasi" },
    { id: "AUD-3", jam: "07:40", pelaku: "AG-23 Facility Mapper", modul: "Denah", aksi: "Sinkronisasi okupansi 213 meja & 420 sensor ruangan" },
  ];
}

export async function sha256Hex(teks: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(teks));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function kunciAES(password: string, salt: Uint8Array) {
  const dasar = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt: salt as BufferSource, iterations: 120000, hash: "SHA-256" },
    dasar,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

/** Membuat berkas paket kredensial terenkripsi AES-256-GCM + PBKDF2 yang bisa dipakai login Jalur 2. */
export async function buatBerkasKredensial(akun: { id: string; nama: string; tier: string; email: string }, password: string) {
  const manifest = {
    schema: "gio910-access-card-v2",
    uid: akun.id,
    nama: akun.nama,
    tier: akun.tier,
    email: akun.email,
    iat: new Date().toISOString(),
    exp: new Date(Date.now() + 90 * 86400000).toISOString(),
    nonce: crypto.randomUUID(),
  };
  const plain = new TextEncoder().encode(JSON.stringify(manifest));
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await kunciAES(password, salt);
  const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: iv as BufferSource }, key, plain));
  const paket = {
    magic: "GIO910-ENCRYPTED-ZIP-CARD",
    alg: "PBKDF2-SHA256-AES-256-GCM",
    iter: 120000,
    uidHint: akun.id,
    salt: btoa(String.fromCharCode(...salt)),
    iv: btoa(String.fromCharCode(...iv)),
    payload: btoa(String.fromCharCode(...cipher)),
  };
  const namaBerkas = `GIO910_AccessCard_${akun.id}.kaienc.json`;
  return { namaBerkas, isi: JSON.stringify(paket, null, 2), manifest };
}

export async function bukaBerkasKredensial(isiBerkas: string, password: string): Promise<{ uid: string; nama: string; exp: string }> {
  const p = JSON.parse(isiBerkas) as { magic?: string; salt: string; iv: string; payload: string };
  if (p.magic !== "GIO910-ENCRYPTED-ZIP-CARD") throw new Error("Format berkas kredensial tidak dikenali.");
  const keBytes = (b64: string) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
  const key = await kunciAES(password, keBytes(p.salt));
  const plainBuf = await crypto.subtle.decrypt({ name: "AES-GCM", iv: keBytes(p.iv) as BufferSource }, key, keBytes(p.payload));
  const data = JSON.parse(new TextDecoder().decode(plainBuf)) as { uid: string; nama: string; exp: string };
  if (Date.parse(data.exp) < Date.now()) throw new Error("Berkas kredensial sudah kedaluwarsa.");
  return data;
}

export function maskNomorIdentitas(nomor: string): string {
  const bersih = nomor.trim();
  if (bersih.length <= 6) return bersih;
  return `${bersih.slice(0, 4)}${"•".repeat(Math.max(4, bersih.length - 8))}${bersih.slice(-4)}`;
}

export const useSesi = create<KeadaanSesi>()((set, get) => ({
  sesi: bacaSesi(),
  tokenServer: (() => {
    try { return localStorage.getItem(KUNCI_TOKEN); } catch { return null; }
  })(),
  hasilAbsenServer: null,
  hak: null,
  kycById: kycAwal(),
  uidLogin: null,
  sandiHash: (() => {
    try { return JSON.parse(localStorage.getItem(KUNCI_SANDI) ?? "{}") || {}; } catch { return {}; }
  })(),
  otpAktif: null,
  logAudit: bacaAudit(),
  modal: null,

  bukaModal: (modal) => set({ modal }),
  tutupModal: () => set({ modal: null }),

  catatAudit: (aksi, modul, pelaku) => {
    const s = get().sesi;
    const t = jam(useAbsensi.getState().sekarang);
    const entri: LogAuditKantor = {
      id: `AUD-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      jam: t,
      pelaku: pelaku ?? (s ? `${s.nama} (${s.id})` : "Tamu"),
      modul,
      aksi,
    };
    set((st) => {
      const logAudit = [entri, ...st.logAudit].slice(0, 250);
      try { localStorage.setItem(KUNCI_AUDIT, JSON.stringify(logAudit)); } catch { /* abaikan */ }
      return { logAudit };
    });
  },

  masukDanAbsen: ({ uid, jenis, bio, catatAbsen = true }) => {
    const anggota = ANGGOTA_ID[uid];
    if (!anggota) return null;
    const token = crypto.randomUUID();
    const sekarangIso = new Date().toISOString();
    const berlakuSampai = new Date(Date.now() + 8 * 3600000).toISOString();
    const sesi: AkunSesi = {
      id: anggota.id,
      nama: anggota.nama,
      jabatan: anggota.jabatan,
      unit: anggota.unit,
      tier: tierDariId(anggota.id),
      email: emailDariId(anggota.id),
      avatar: avatarSvg(anggota.id),
      metodeAuth: bio.metode,
      token,
      masukPada: sekarangIso,
      berlakuSampai,
    };

    try {
      localStorage.setItem(KUNCI_SESI, JSON.stringify(sesi));
      const kompat = JSON.stringify({
        token,
        user: { ID: sesi.id, Nama: sesi.nama, Jabatan: sesi.jabatan, Unit: sesi.unit, Tier: sesi.tier, Email: sesi.email },
        authMethod: bio.metode,
        expires_at: berlakuSampai,
      });
      sessionStorage.setItem("hi_session_v1", kompat);
      localStorage.setItem("gio910_shared_session_v1", kompat);
    } catch { /* mode privat */ }

    set({ sesi, modal: null });

    const abs = useAbsensi.getState();
    if (jenis === "absen-keluar") {
      abs.absenKeluar(anggota.id, bio);
      get().catatAudit(`Absen pulang terverifikasi (${bio.metode} · ${bio.lokasiLabel})`, "Absensi", `${sesi.nama} (${sesi.id})`);
    } else if (catatAbsen && !anggota.agen) {
      abs.absenMasuk(anggota.id, bio.diLuarKantor ? bio.lokasiLabel : undefined, bio);
      get().catatAudit(
        `${jenis === "masuk" ? "Login SSO + Absen masuk" : "Absen masuk"} (${bio.metode} · ${bio.lokasiLabel})`,
        "Absensi",
        `${sesi.nama} (${sesi.id})`,
      );
    } else {
      abs.pilih(anggota.id);
      get().catatAudit(`Login SSO (${bio.metode})`, "SSO", `${sesi.nama} (${sesi.id})`);
    }

    // ── Catat kehadiran ke server — terikat token hasil login, bukan pilihan akun ──
    const tokenSrv = get().tokenServer;
    if (tokenSrv) {
      const setHasil = (ok: boolean, pesan: string) => {
        set({ hasilAbsenServer: { ok, pesan } });
        if (ok) get().catatAudit(pesan, "Absensi Server", `${sesi.nama} (${sesi.id})`);
      };
      const galatServer = (r: unknown) => {
        const rr = r as Record<string, unknown> | null;
        return String(rr?.error ?? rr?.message ?? rr?.hint ?? "galat server");
      };
      const perluAbsenMasuk =
        jenis === "absen-masuk" || (jenis === "masuk" && catatAbsen && !anggota.agen);

      if (jenis === "absen-keluar") {
        void db
          .rpc("fn_clock_out", { p_token: tokenSrv, p_lat: bio.lat, p_lng: bio.lng, p_note: bio.lokasiLabel })
          .then((r) => {
            const rr = r as Record<string, unknown>;
            if (rr?.ok === true) {
              setHasil(true, `Absen pulang tercatat di server ✓ (${String(rr.code ?? "")} · ${String(rr.worked_minutes ?? "")} menit)`);
            } else {
              setHasil(false, `Absen pulang belum tercatat di server: ${galatServer(r)}`);
            }
          })
          .catch((e) => setHasil(false, `Absen pulang server gagal: ${e instanceof Error ? e.message : String(e)}`));
      } else if (perluAbsenMasuk) {
        if (bio.foto && bio.foto.startsWith("data:image/")) {
          const payload = {
            captureSource: "live-camera",
            faceImage: bio.foto,
            livenessScore: bio.liveness,
            lat: bio.lat,
            lng: bio.lng,
            lokasiLabel: bio.lokasiLabel,
          };
          void db
            .rpc("gio_complete_entry", { p_token: tokenSrv, p_payload: payload })
            .then((r) => {
              const rr = r as Record<string, unknown>;
              if (rr?.ok === true || rr?.success === true) {
                const att = rr.attendance as { code?: string } | undefined;
                setHasil(true, String(rr.message ?? "Absen masuk tercatat di server ✓") + (att?.code ? ` (${att.code})` : ""));
              } else {
                setHasil(false, `Absen masuk belum tercatat di server: ${galatServer(r)}`);
              }
            })
            .catch((e) => setHasil(false, `Absen masuk server gagal: ${e instanceof Error ? e.message : String(e)}`));
        } else {
          setHasil(false, "Absen masuk server memerlukan foto kamera live — foto belum terkunci, catatan server belum tercatat.");
        }
      }
    }

    window.dispatchEvent(new CustomEvent("kai-session-change", { detail: sesi }));
    return sesi;
  },

  keluarSesi: () => {
    const lama = get().sesi;
    void get().keluarServer();
    try {
      localStorage.removeItem(KUNCI_SESI);
      sessionStorage.removeItem("hi_session_v1");
      localStorage.removeItem("gio910_shared_session_v1");
    } catch { /* abaikan */ }
    set({ sesi: null });
    if (lama) get().catatAudit("Keluar dari sesi SSO", "SSO", `${lama.nama} (${lama.id})`);
  },

  simpanKYC: (uid, patch) => {
    const ada = get().kycById[uid] ?? {
      uid,
      status: "belum",
      jenisDok: "KTP",
      nomorMask: "",
      namaDok: ANGGOTA_ID[uid]?.nama ?? uid,
      kewarganegaraan: "WNI",
      wajahTerdaftar: false,
      skorWajah: 0,
      suaraTerdaftar: false,
      sampelSuara: 0,
      diperbarui: new Date().toISOString(),
    };
    const baru: ProfilKYC = { ...ada, ...patch, diperbarui: new Date().toISOString() };
    const kycById = { ...get().kycById, [uid]: baru };
    try { localStorage.setItem(KUNCI_KYC, JSON.stringify(kycById)); } catch { /* abaikan */ }
    set({ kycById });
    get().catatAudit(`Pembaruan profil e-KYC ${uid} → ${baru.status}`, "e-KYC");
  },

  putuskanKYC: (uid, setuju, catatanHR) => {
    get().simpanKYC(uid, { status: setuju ? "terverifikasi" : "ditolak", catatanHR });
    get().catatAudit(`Review HR e-KYC ${uid}: ${setuju ? "Disetujui" : "Ditolak"} (${catatanHR || "tanpa catatan"})`, "HR e-KYC");
  },

  kirimOTP: (uid) => {
    const kode = String(Math.floor(100000 + Math.random() * 900000));
    const email = emailDariId(uid);
    set({ otpAktif: { uid, email, kode, kedaluwarsa: Date.now() + 5 * 60000 } });
    get().catatAudit(`OTP 6 digit diterbitkan untuk ${uid} (${email})`, "OTP");
    return { kode, email };
  },

  setelPassword: async (uid, password) => {
    const h = await sha256Hex(`gio910:${uid}:${password}`);
    const sandiHash = { ...get().sandiHash, [uid]: h };
    try { localStorage.setItem(KUNCI_SANDI, JSON.stringify(sandiHash)); } catch { /* abaikan */ }
    set({ sandiHash });
    get().catatAudit(`Password kredensial diperbarui untuk ${uid}`, "Keamanan");
  },

  periksaPassword: async (uid, password) => {
    const tersimpan = get().sandiHash[uid];
    if (!tersimpan) return password.length >= 6;
    return (await sha256Hex(`gio910:${uid}:${password}`)) === tersimpan;
  },

  /* ── Autentikasi server-side (Supabase RPC: gio_masuk / gio_sesi / gio_keluar) ── */

  masukServer: async (email, sandi) => {
    try {
      const r = (await db.rpc("gio_masuk", {
        p_email: email,
        p_sandi: sandi,
        p_ua: typeof navigator !== "undefined" ? navigator.userAgent : "",
      })) as Record<string, unknown> & { ok?: boolean; error?: string; message?: string; token?: string };
      if (!r || r.ok !== true || typeof r.token !== "string") {
        return { ok: false, error: r?.error || r?.message || "Server tidak merespons. Coba lagi." };
      }
      try { localStorage.setItem(KUNCI_TOKEN, r.token); } catch { /* mode privat */ }
      const u = r.user as { email?: string; role?: string; entity?: string } | undefined;
      set({ tokenServer: r.token, hasilAbsenServer: null, hak: null, uidLogin: u?.entity ?? null });
      if (u?.entity) { try { localStorage.setItem("gio_uid_terakhir", u.entity); } catch { /* abaikan */ } }
      get().catatAudit(`Login server terverifikasi (${u?.email ?? email}${u?.role ? ` · ${u.role}` : ""})`, "SSO Server");
      // Ambil hak (tier + job desk + modul) dari gio_sesi supaya gerbang terbuka sesuai peran.
      void get().periksaSesiServer();
      return { ok: true, uid: u?.entity };
    } catch (e) {
      return { ok: false, error: e instanceof Error ? e.message : String(e) };
    }
  },

  masukBio: async (wajah, suara) => {
    try {
      const r = (await db.rpc("gio_masuk_bio", {
        p_wajah: wajah,
        p_suara: suara,
        p_ua: typeof navigator !== "undefined" ? navigator.userAgent : "",
      })) as Record<string, unknown> & { ok?: boolean; error?: string; token?: string; user?: { entity?: string } };
      if (!r || r.ok !== true || typeof r.token !== "string") {
        return { ok: false, error: r?.error || "Wajah atau suara tidak cocok dengan master e-KYC." };
      }
      try { localStorage.setItem(KUNCI_TOKEN, r.token); } catch { /* mode privat */ }
      set({ tokenServer: r.token, hasilAbsenServer: null, hak: null, uidLogin: r.user?.entity ?? null });
      if (r.user?.entity) { try { localStorage.setItem("gio_uid_terakhir", r.user.entity); } catch { /* abaikan */ } }
      const u = r.user as { email?: string } | undefined;
      get().catatAudit(`Login biometrik e-KYC terverifikasi (${u?.email ?? r.user?.entity ?? "?"})`, "Biometrik");
      void get().periksaSesiServer();
      return { ok: true, uid: r.user?.entity };
    } catch (e) {
      return { ok: false, error: e instanceof Error ? e.message : String(e) };
    }
  },

  masukOtp: async (identifier, kode) => {
    try {
      const r = (await db.rpc("gio_masuk_otp", {
        p_identifier: identifier,
        p_kode: kode,
        p_ua: typeof navigator !== "undefined" ? navigator.userAgent : "",
      })) as Record<string, unknown> & { ok?: boolean; error?: string; token?: string; user?: { entity?: string } };
      if (!r || r.ok !== true || typeof r.token !== "string") {
        return { ok: false, error: r?.error || "Kode OTP tidak sah." };
      }
      try { localStorage.setItem(KUNCI_TOKEN, r.token); } catch { /* mode privat */ }
      const uid = r.user?.entity ?? null;
      set({ tokenServer: r.token, hasilAbsenServer: null, hak: null, uidLogin: uid });
      if (uid) { try { localStorage.setItem("gio_uid_terakhir", uid); } catch { /* abaikan */ } }
      get().catatAudit(`Login OTP email terverifikasi (${r.user?.entity ?? "?"})`, "OTP");
      void get().periksaSesiServer();
      return { ok: true, uid: uid ?? undefined };
    } catch (e) {
      return { ok: false, error: e instanceof Error ? e.message : String(e) };
    }
  },

  cekWajah: async (wajah) => {
    try {
      const r = (await db.rpc("gio_cek_wajah", { p_wajah: wajah })) as Record<string, unknown> & { ok?: boolean; error?: string; uid?: string };
      if (!r || r.ok !== true) return { ok: false, error: r?.error || "Wajah tidak cocok dengan KTP terverifikasi." };
      return { ok: true, uid: r.uid };
    } catch (e) {
      return { ok: false, error: e instanceof Error ? e.message : String(e) };
    }
  },

  cekSuara: async (suara) => {
    try {
      const r = (await db.rpc("gio_cek_suara", { p_suara: suara })) as Record<string, unknown> & { ok?: boolean; error?: string; uid?: string };
      if (!r || r.ok !== true) return { ok: false, error: r?.error || "Suara tidak cocok dengan master e-KYC." };
      return { ok: true, uid: r.uid };
    } catch (e) {
      return { ok: false, error: e instanceof Error ? e.message : String(e) };
    }
  },

  cekOtp: async (identifier, kode) => {
    try {
      const r = (await db.rpc("gio_cek_otp", { p_identifier: identifier, p_kode: kode })) as Record<string, unknown> & { ok?: boolean; error?: string; email?: string; uid?: string };
      if (!r || r.ok !== true) return { ok: false, error: r?.error || "Kode OTP tidak sah." };
      return { ok: true, email: r.email, uid: r.uid };
    } catch (e) {
      return { ok: false, error: e instanceof Error ? e.message : String(e) };
    }
  },

  cekZip: async (uid, sha256) => {
    try {
      const r = (await db.rpc("gio_cek_zip", { p_uid: uid, p_sha256: sha256 })) as Record<string, unknown> & { ok?: boolean; error?: string; uid?: string };
      if (!r || r.ok !== true) return { ok: false, error: r?.error || "File ZIP tidak cocok dengan arsip terdaftar." };
      return { ok: true, uid: r.uid };
    } catch (e) {
      return { ok: false, error: e instanceof Error ? e.message : String(e) };
    }
  },

  periksaSesiServer: async () => {
    const t = get().tokenServer;
    if (!t) return false;
    try {
      const r = (await db.rpc("gio_sesi", { p_token: t })) as {
        ok?: boolean;
        user?: { entity?: string };
        hak?: { tier?: string; jabatan?: string; unit?: string; akses?: string[] };
      };
      if (r?.ok === true) {
        const h = r.hak;
        set({
          hak: h
            ? { tier: h.tier ?? "", jabatan: h.jabatan ?? "", unit: h.unit ?? "", akses: h.akses ?? [] }
            : null,
          uidLogin: r.user?.entity ?? get().uidLogin,
        });
        return true;
      }
    } catch { /* jatuh ke pembuangan di bawah */ }
    // Token ditolak server (kedaluwarsa/dicabut) → buang, jangan percaya lokal.
    try { localStorage.removeItem(KUNCI_TOKEN); } catch { /* abaikan */ }
    const adaSesi = !!get().sesi;
    set({ tokenServer: null, hasilAbsenServer: null, hak: null, uidLogin: null });
    if (adaSesi) {
      try { localStorage.removeItem(KUNCI_SESI); } catch { /* abaikan */ }
      sessionStorage.removeItem("hi_session_v1");
      localStorage.removeItem("gio910_shared_session_v1");
      set({ sesi: null });
      window.dispatchEvent(new CustomEvent("kai-session-change", { detail: null }));
      get().catatAudit("Sesi lokal dicabut — token server tidak sah", "SSO Server");
    }
    return false;
  },

  keluarServer: async () => {
    const t = get().tokenServer;
    try { localStorage.removeItem(KUNCI_TOKEN); } catch { /* abaikan */ }
    set({ tokenServer: null, hasilAbsenServer: null, hak: null, uidLogin: null });
    if (t) {
      try { await db.rpc("gio_keluar", { p_token: t }); } catch { /* abaikan */ }
    }
  },

  kirimOTPNyata: async (identifier) => {
    // identifier = ID akun ATAU email — edge meresolve ke email terdaftar, pengguna tidak mengetik email.
    const r = await panggilAuth("send-otp", { identifier });
    if (r.ok !== true) return { ok: false, pesan: r.error || r.message || "Gagal mengirim kode OTP." };
    get().catatAudit(`OTP dikirim ke email terdaftar (${r.maskedEmail ?? identifier}) — kode tidak ditampilkan di layar`, "OTP");
    return { ok: true, pesan: r.message || `Kode OTP dikirim ke email terdaftar (berlaku 5 menit).` };
  },

  verifikasiOTPNyata: async (email, kode) => {
    if (!kode || kode.length < 4) return { ok: false, error: "Masukkan kode 6 digit dari email Anda." };
    const r = await panggilAuth("verify-otp", { email, code: kode });
    if (r.ok !== true || !r.token) return { ok: false, error: r.error || r.message || "Kode OTP tidak sah." };
    get().catatAudit(`Kode OTP terverifikasi untuk ${email}`, "OTP");
    return { ok: true };
  },
}));
