import mentah from "./ekosistem-lengkap.json";
import { ANGGOTA_ID, ORANG } from "./index";

export interface AgenLengkap {
  id: string;
  nama: string;
  ruang: string;
  misi: string;
  proses: string[];
  input: string;
  output: string;
  ot: string;
  sla: string;
  tools: string;
  guard: string;
  owner: string;
  eskalasi: string;
  kpi: string;
  fail: string;
}

export interface AnggotaKantor {
  id: string;
  nama: string;
  jabatan: string;
  unit: string;
  warna: string;
  ruang: string;
  akses: string[];
  tugas: [string, string, string, string?][];
}

export interface BarisVendorStack {
  layer: string;
  kode: string;
  nama: string;
  fungsi: string;
  model: string;
  biaya: string;
  langkah: string;
  fase: string;
}

export interface SeksiPetaLayanan {
  judul: string;
  items: { href: string; label: string; desc: string }[];
}

export interface RantaiHA {
  kode: string;
  layer: string;
  t1: string;
  t2: string;
  t3: string;
  t4: string;
  mechanism: string;
  auto: boolean;
  implemented: boolean;
  rto: string;
  rpo: string;
  risk: string;
  evidence: string;
  next: string;
}

const data = mentah as unknown as {
  agents: AgenLengkap[];
  office: {
    members: AnggotaKantor[];
    meets: [string, string, number, number, string, string[]][];
    letters: string[][];
    projects: [string, string, string, string, number][];
    chats: Record<string, [string, string, number][]>;
    kanal: [string, string][];
    label: string;
    tamu: string[][];
    cuti: { id: string; uid: string; nama: string; jenis: string; tgl: string; hari: number; status: string }[];
    tiket: string[][];
    peng: { tgl: string; judul: string; isi: string }[];
    arsip: string[][];
    poll: { q: string; opts: [string, number][] }[];
    ttd: string[][];
    shift: string[][];
  };
  vendorRows: BarisVendorStack[];
  goSecs: SeksiPetaLayanan[];
  haChains: RantaiHA[];
  platforms: [string, string][];
};

export const AGEN_LENGKAP: AgenLengkap[] = data.agents;
export const AGEN_LENGKAP_ID: Record<string, AgenLengkap> = Object.fromEntries(AGEN_LENGKAP.map((a) => [a.id, a]));
export const KANTOR_DATA = data.office;
export const VENDOR_STACK: BarisVendorStack[] = data.vendorRows;
export const LAYER_VENDOR = [...new Set(VENDOR_STACK.map((v) => v.layer))];
export const PETA_LAYANAN: SeksiPetaLayanan[] = data.goSecs;
export const RANTAI_HA: RantaiHA[] = data.haChains;
export const PLATFORM_RESMI: [string, string][] = data.platforms;

export interface GeofenceKantor {
  kode: string;
  nama: string;
  entitas: string;
  lat: number;
  lng: number;
  radius: number;
  dalamKantor: boolean;
}

/** 11 lokasi geofence resmi holding & 6 anak usaha + opsi simulasi luar kantor. */
export const GEOFENCE_RESMI: GeofenceKantor[] = [
  { kode: "LOC-SCBD", nama: "Kantor Pusat Holding SCBD Jakarta (B1–Lt.7)", entitas: "ENT-HOLD", lat: -6.2297, lng: 106.8095, radius: 300, dalamKantor: true },
  { kode: "LOC-GERAI", nama: "Gerai Inovasi Olahan Flagship & PUDO", entitas: "ENT-GERAI", lat: -6.2088, lng: 106.8456, radius: 250, dalamKantor: true },
  { kode: "LOC-SSKAI", nama: "Sentra Sistem & Kantor AI Tower", entitas: "ENT-SSKAI", lat: -6.2294, lng: 106.8101, radius: 300, dalamKantor: true },
  { kode: "LOC-DIGIP", nama: "Studio Digital, IP & Domain Hub", entitas: "ENT-DIGIP", lat: -6.2245, lng: 106.8221, radius: 250, dalamKantor: true },
  { kode: "LOC-PROP", nama: "Superblok & Site Properti Depok", entitas: "ENT-PROP", lat: -6.4025, lng: 106.7942, radius: 400, dalamKantor: true },
  { kode: "LOC-AGRI", nama: "Lahan Kemitraan & Greenhouse Jabar", entitas: "ENT-AGRI", lat: -6.9175, lng: 107.6191, radius: 800, dalamKantor: true },
  { kode: "LOC-KOLEK", nama: "Vault Brankas & Kustodian Koleksi", entitas: "ENT-KOLEK", lat: -6.2261, lng: 106.8078, radius: 200, dalamKantor: true },
  { kode: "LOC-HOTEL", nama: "Sayap Baru · Hotel, Ballroom & Sky Lounge", entitas: "ENT-PROP", lat: -6.2299, lng: 106.8098, radius: 300, dalamKantor: true },
  { kode: "LOC-GUDANG", nama: "Hub Distribusi & Gudang Logistik", entitas: "ENT-GERAI", lat: -6.1823, lng: 106.9112, radius: 350, dalamKantor: true },
  { kode: "LOC-LAB", nama: "Academy & Lab Praktik Rekrutmen", entitas: "ENT-SSKAI", lat: -6.2312, lng: 106.8084, radius: 250, dalamKantor: true },
  { kode: "LOC-DR", nama: "Site Cadangan BCP / Disaster Recovery", entitas: "ENT-SSKAI", lat: -6.8915, lng: 107.6107, radius: 300, dalamKantor: true },
];

export function jarakMeter(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371000;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

export function cocokkanGeofence(lat: number, lng: number) {
  let terdekat = { ...GEOFENCE_RESMI[0], jarak: Infinity, diDalam: false };
  for (const g of GEOFENCE_RESMI) {
    const d = jarakMeter(lat, lng, g.lat, g.lng);
    if (d < terdekat.jarak) terdekat = { ...g, jarak: d, diDalam: d <= g.radius };
  }
  return terdekat;
}

export const SALURAN_RESMI = [
  { label: "Portal Utama GIO910", url: "https://gio910-biz.vercel.app/index.html", kat: "Portal" },
  { label: "Peta Layanan (/go/)", url: "https://gio910-biz.vercel.app/go/", kat: "Portal" },
  { label: "WhatsApp Resmi (+62 851-9551-6910)", url: "https://wa.me/6285195516910", kat: "Kontak" },
  { label: "Marketplace TikTok Shop / Tokopedia", url: "https://vt.tokopedia.com/t/ZS9PHfbJ6QRN9-eWOtc/", kat: "Niaga" },
  { label: "TikTok Resmi (@slametsugiono910.myid)", url: "https://www.tiktok.com/@slametsugiono910.myid", kat: "Media" },
  { label: "Instagram Reel Domain & Branding", url: "https://www.instagram.com/reel/CxOIye6P2OU/?evlk=MmdxcDJoeDJ4d3Bq", kat: "Media" },
  { label: "Lokasi Usaha Google Maps", url: "https://maps.app.goo.gl/VSkBEYvRMTRcWDJo7", kat: "Lokasi" },
  { label: "Freename Web3 & Custom TLD (.gio910)", url: "https://freename.com/home?ref=workshops-stored-textiles", kat: "Web3" },
  { label: "WordPress Publikasi Resmi", url: "https://gio910gerai.wordpress.com/", kat: "Media" },
  { label: "Gerai Storefront Mandiri", url: "https://gio910gerai.vercel.app/", kat: "Niaga" },
  { label: "Preview Game · Ruang Pasar 183 Level", url: "https://gio910-game.vercel.app/", kat: "Edukasi" },
  { label: "Bagan Organisasi 183 Resmi", url: "https://gio910-biz.vercel.app/organisasi.html", kat: "Korporat" },
  { label: "Pusat Ekosistem Terpadu", url: "https://gio910-biz.vercel.app/ekosistem.html", kat: "Korporat" },
  { label: "GIO910 Investment OS", url: "https://gio910-biz.vercel.app/investasi.html", kat: "Enterprise" },
  { label: "RCOS v9.2.0 Command Center", url: "https://gio910-biz.vercel.app/rcos.html", kat: "Enterprise" },
  { label: "Multi-Outlet POS", url: "https://gio910-biz.vercel.app/pos.html", kat: "Enterprise" },
  { label: "Pusat Parameter 1-Pintu", url: "https://gio910-biz.vercel.app/parameter.html", kat: "Enterprise" },
  { label: "Pusat Kendali HA & 83 Rantai", url: "https://gio910-biz.vercel.app/kendali.html", kat: "Enterprise" },
  { label: "Karir & Rekrutmen SSKAI", url: "https://gio910-biz.vercel.app/karir.html", kat: "SDM" },
  { label: "Copy Hub · 5 Mode Domain", url: "https://gio910-biz.vercel.app/copy-hub.html", kat: "Web3" },
  { label: "Konsol Hybrid DAO (Snapshot + Safe)", url: "https://gio910-biz.vercel.app/dao/hybrid/dao-hybrid-widget.html", kat: "Web3" },
  { label: "Konsol Full DAO On-Chain", url: "https://gio910-biz.vercel.app/dao-full-console.html", kat: "Web3" },
  { label: "Vending & Pesanan Matcha", url: "https://gio910-biz.vercel.app/vending.html", kat: "Niaga" },
  { label: "Pusat Video & Unduh Semua OS", url: "https://gio910-biz.vercel.app/pages-unduh.html", kat: "Aplikasi" },
] as const;

export type TierRBAC =
  | "Pemilik"
  | "Pengawas"
  | "Manajemen"
  | "Auditor"
  | "Direktur"
  | "General Manager"
  | "Senior Manager"
  | "Manager"
  | "Head"
  | "Supervisor"
  | "Staf"
  | "Agen AI";

export function tierDariId(id: string): TierRBAC {
  if (id === "OWN1") return "Pemilik";
  if (id === "KA1" || id === "KA2") return "Pengawas";
  if (id.startsWith("SKAI")) return "Auditor";
  if (["KOM2", "KOM3", "CLEVEL1", "CLEVEL2", "CLEVEL3", "SKRE", "KEP1"].includes(id)) return "Manajemen";
  if (id.startsWith("D-")) return "Direktur";
  const a = ANGGOTA_ID[id];
  if (a?.agen) return "Agen AI";
  const j = a?.jabatan ?? "";
  if (j.startsWith("General Manager")) return "General Manager";
  if (j.startsWith("Senior Manager")) return "Senior Manager";
  if (j.startsWith("Manager")) return "Manager";
  if (j.startsWith("Head")) return "Head";
  if (j.startsWith("Supervisor")) return "Supervisor";
  return "Staf";
}

export function emailDariId(id: string): string {
  if (id === "OWN1") return "slametsugiono.studio@gmail.com";
  const a = ANGGOTA_ID[id];
  if (!a) return `${id.toLowerCase()}@holding-investasi.id`;
  if (a.agen) return `${id.toLowerCase()}@ai.holding-investasi.id`;
  const slug = a.nama.toLowerCase().replace(/[^a-z0-9]+/g, ".").replace(/^\.|\.$/g, "");
  return `${slug}@holding-investasi.id`;
}

const SEMUA_MODUL_17 = ["tugas", "absen", "kom", "surat", "laporan", "proyek", "rapat", "cuti", "tiket", "tamu", "pengumuman", "kalender", "arsip", "polling", "shift", "ttd", "log"];

/** Mengambil profil tugas tetap asli dari portal atau menyusun tugas sesuai jabatan di bagan 183. */
export function profilKerjaDariId(id: string): AnggotaKantor {
  const asli = KANTOR_DATA.members.find((m) => m.id === id);
  if (asli) return asli;
  const o = ANGGOTA_ID[id] ?? ORANG[0];
  const tier = tierDariId(o.id);
  const akses = tier === "Auditor"
    ? ["absen", "kom", "laporan", "rapat", "log", "cuti", "kalender", "arsip", "tugas", "pengumuman"]
    : SEMUA_MODUL_17;
  return {
    id: o.id,
    nama: o.nama,
    jabatan: o.jabatan,
    unit: o.unit,
    warna: o.agen ? "#10b981" : "#0ea5e9",
    ruang: o.ruang,
    akses,
    tugas: [
      [`Menjalankan SOP harian jabatan ${o.jabatan} pada unit ${o.unit}`, "Harian · 07:15–17:30 WIB", "Bukti kerja & log terverifikasi", "Atasan langsung"],
      [`Menyusun rekonsiliasi data, dokumen D-00..D-32, dan pembaruan KPI unit`, "Mingguan", "Laporan unit & arsip digital", "Senior/General Manager"],
      [`Koordinasi lintas fungsi di denah kantor & tindak lanjut tiket/disposisi`, "Sesuai SLA", "Notulen & tiket tertutup", "COO / Sekretaris"],
    ],
  };
}

/** Membuat data URI avatar SVG rapi dengan inisial dan warna peran. */
export function avatarSvg(id: string): string {
  const o = ANGGOTA_ID[id];
  const nama = o?.nama ?? id;
  const inisial = nama.replace(/[^A-Za-z ]/g, "").split(" ").filter(Boolean).slice(0, 2).map((s) => s[0]).join("").toUpperCase() || "G9";
  const tier = tierDariId(id);
  const bg = tier === "Pemilik" ? "#0284c7" : tier === "Manajemen" ? "#059669" : tier === "Direktur" ? "#7c3aed" : tier === "Auditor" ? "#d97706" : o?.agen ? "#0d9488" : "#1e3a5f";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${bg}"/><stop offset="100%" stop-color="#0f172a"/></linearGradient></defs><rect width="80" height="80" rx="18" fill="url(#g)"/><circle cx="40" cy="30" r="14" fill="#fde68a"/><path d="M16 74c3-16 13-23 24-23s21 7 24 23" fill="#e2e8f0" fill-opacity="0.9"/><text x="40" y="35" text-anchor="middle" font-family="system-ui,sans-serif" font-size="12" font-weight="800" fill="#0f172a">${inisial}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
