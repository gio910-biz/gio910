import aset from "../data/aset.json";
import dokumen from "../data/dokumen.json";

export const SUMBER = {
  nama: "Portal GIO910 · RCOS v9.2.0",
  url: "https://gio910-biz.vercel.app/",
  dibaca: "22 Des 2026",
};

export const ENTITAS = [
  { kode: "HOLD", nama: "PT GIO910 Holding Investasi", bidang: "Kebijakan modal dan konsolidasi", warna: "#38bdf8", entitas: "ENT-HOLD" },
  { kode: "SSKAI", nama: "PT Sentra Sistem & Layanan Terpadu", bidang: "Sistem & layanan · Kantor AI dan SDM", warna: "#6366f1", entitas: "ENT-SSKAI" },
  { kode: "DIGIP", nama: "PT Digital & IP", bidang: "Lisensi dan konten digital", warna: "#3b82f6", entitas: "ENT-DIGIP" },
  { kode: "PROP", nama: "PT Properti", bidang: "Unit dan sewa", warna: "#14b8a6", entitas: "ENT-PROP" },
  { kode: "AGRI", nama: "PT Aset Produktif & Agri", bidang: "Lot, mutu dan pasokan", warna: "#22c55e", entitas: "ENT-AGRI" },
  { kode: "KOLEK", nama: "PT Koleksi & Kustodian", bidang: "Inventaris dan penilaian", warna: "#ec4899", entitas: "ENT-KOLEK" },
  { kode: "GERAI", nama: "PT Gerai Inovasi Olahan", bidang: "Ritel, layanan dan media", warna: "#f59e0b", entitas: "ENT-GERAI" },
] as const;

export interface Aset {
  kode: string;
  simbol: string;
  nama: string;
  grup: string;
  kelas: string;
  bidang: string;
  risiko: number;
  target: string;
  minimum: number;
  likuiditas: string;
  kustodian: string;
}

/** 183 baris asli dari MASTER_Holding_Investasi.xlsx (tab A1) yang dipublikasikan portal. */
export const ASET: Aset[] = (aset as (string | number)[][]).map((a) => ({
  kode: String(a[0]),
  simbol: String(a[1]),
  nama: String(a[2]).split(/ [A-Z][a-z]+ [a-z]/)[0],
  grup: String(a[3]),
  kelas: String(a[4]),
  bidang: String(a[5]),
  risiko: Number(a[6]),
  target: String(a[7]),
  minimum: Number(a[8]) || 0,
  likuiditas: String(a[9]),
  kustodian: String(a[10]),
}));
export const GRUP_ASET = [...new Set(ASET.map((a) => a.grup))].sort();
export const KELAS_ASET = [...new Set(ASET.map((a) => a.kelas))].sort();

export interface DokumenTemplate {
  code: string;
  phase: string;
  category: string;
  title: string;
  kind: string;
  guideAnchor: string;
  owner: string;
  summary: string;
  draft: string;
}
export const DOKUMEN = dokumen as DokumenTemplate[];
export const FASE_DOKUMEN = [...new Set(DOKUMEN.map((d) => d.phase))];

export type JenisProduk = "fisik" | "digital" | "jasa" | "affiliate" | "mitra" | "vending";
export interface ProdukGerai {
  sku: string;
  nama: string;
  jenis: JenisProduk;
  harga: number | null;
  stok: number | null;
  satuan: string;
  keterangan: string;
  gambar?: string;
}

export const PRODUK: ProdukGerai[] = [
  { sku: "GIO910-EB-001", nama: "Arsitektur Website Anti-Mati — E-book", jenis: "digital", harga: 99000, stok: null, satuan: "lisensi", keterangan: "Akses baca 35 bab dan 20 skrip melalui Member Buku.", gambar: "https://gio910.biz.id/gerai-img17/GIO910-EB-001.webp" },
  { sku: "GIO910-BK-001", nama: "Arsitektur Website Anti-Mati — Buku Cetak", jenis: "fisik", harga: 299000, stok: null, satuan: "eks", keterangan: "Pre-order buku 418 halaman, harga di luar ongkir.", gambar: "https://gio910.biz.id/gerai-img17/GIO910-BK-001.webp" },
  { sku: "GIO910-ZM-1H", nama: "Jasa Zoom GIO910 — 1 jam", jenis: "jasa", harga: 5000, stok: null, satuan: "jadwal", keterangan: "Ruang Zoom dikelola GIO910 per acara; jadwal dikonfirmasi admin.", gambar: "https://gio910.biz.id/foto20/GIO910-ZM-1H.webp" },
  { sku: "GIO910-ZM-2H", nama: "Jasa Zoom GIO910 — 2 jam", jenis: "jasa", harga: 8000, stok: null, satuan: "jadwal", keterangan: "Ruang Zoom dikelola GIO910 per acara; jadwal dikonfirmasi admin.", gambar: "https://gio910.biz.id/foto20/GIO910-ZM-2H.webp" },
  { sku: "GIO910-ZM-6H", nama: "Jasa Zoom GIO910 — 6 jam", jenis: "jasa", harga: 10000, stok: null, satuan: "jadwal", keterangan: "Ruang Zoom dikelola GIO910 per acara; jadwal dikonfirmasi admin.", gambar: "https://gio910.biz.id/foto20/GIO910-ZM-6H.webp" },
  { sku: "GER-AFO-001", nama: "Paket Kemitraan Reseller & Affiliate Produk Olahan", jenis: "affiliate", harga: 890000, stok: 1000, satuan: "paket", keterangan: "Program referral produk olahan GIO910 dengan komisi 12% setelah verifikasi.", gambar: "https://gio910.biz.id/gerai-img17/GER-AFO-001.webp" },
  { sku: "GER-AFO-002", nama: "Akademi Trading & Manajemen Portofolio Risiko IPS", jenis: "affiliate", harga: 1490000, stok: 1000, satuan: "kelas", keterangan: "Kelas intensif dan simulator trading dengan komisi affiliate 20%.", gambar: "https://gio910.biz.id/gerai-img17/GER-AFO-002.webp" },
  { sku: "GER-FIS-003", nama: "Workstation Kit & Ergonomic Stand Kantor AI", jenis: "fisik", harga: 1490000, stok: 1000, satuan: "set", keterangan: "Dudukan laptop aluminium, keyboard compact, hub USB-C 7-in-1, dan alas meja.", gambar: "https://gio910.biz.id/gerai-img17/GER-FIS-003.webp" },
  { sku: "GER-JAS-001", nama: "Jasa Setup Website Enterprise, Domain & Integrasi Supabase/Vercel", jenis: "jasa", harga: 3500000, stok: null, satuan: "proyek", keterangan: "Setup situs enterprise beserta domain dan integrasi Supabase/Vercel dari tim GIO910.", gambar: "https://gio910.biz.id/gerai-img17/GER-JAS-001.webp" },
  { sku: "GER-JAS-002", nama: "Konsultasi Audit Pembukuan, Pajak PPN/PPh & Struktur Holding (90 Menit)", jenis: "jasa", harga: 950000, stok: null, satuan: "sesi", keterangan: "Sesi konsultasi90 menit bersama konsultan pajak dan struktur holding GIO910.", gambar: "https://gio910.biz.id/gerai-img17/GER-JAS-002.webp" },
  { sku: "GIO910-CAP-001", nama: "Tutup botol matcha Twizo", jenis: "fisik", harga: 25000, stok: 1000, satuan: "pcs", keterangan: "Satu tutup berisi bubuk matcha tanpa botol dan air; cek ukuran leher botol.", gambar: "https://gio910-biz.vercel.app/produk19/twizo.jpeg" },
  { sku: "GIO910-PRO-M", nama: "Analisa GIO910 — Terminal Pro Bulanan", jenis: "digital", harga: 99000, stok: null, satuan: "bulan", keterangan: "Radar pasar BEI, penyaring saham, analisis dan notifikasi simulasi.", gambar: "https://gio910.biz.id/foto20/GIO910-PRO-M.webp" },
  { sku: "GIO910-PRO-Y", nama: "Analisa GIO910 — Terminal Pro Tahunan", jenis: "digital", harga: 990000, stok: null, satuan: "tahun", keterangan: "Terminal Pro tahunan tanpa debit otomatis; bukan rekomendasi investasi.", gambar: "https://gio910.biz.id/foto20/GIO910-PRO-Y.webp" },
  { sku: "GER-DIG-001", nama: "Lisensi Portal Kantor AI", jenis: "digital", harga: 250000, stok: null, satuan: "lisensi", keterangan: "Paket ZIP dan lisensi penggunaan aplikasi internal.", gambar: "https://gio910.biz.id/gerai-img17/GER-DIG-001.webp" },
  { sku: "GER-DIG-002", nama: "Paket Anggota Member Digital", jenis: "digital", harga: 150000, stok: null, satuan: "bulan", keterangan: "Akses konten digital dan diskusi komunitas member.", gambar: "https://gio910.biz.id/gerai-img17/GER-DIG-002.webp" },
  { sku: "GER-DIG-003", nama: "Paket Template Dokumen Holding", jenis: "digital", harga: 200000, stok: null, satuan: "paket", keterangan: "Kumpulan template dokumen operasional dan tata kelola.", gambar: "https://gio910.biz.id/gerai-img17/GER-DIG-003.webp" },
  { sku: "VM-AQUA", nama: "AQUA 600 ml", jenis: "vending", harga: 6000, stok: 18, satuan: "botol", keterangan: "Air mineral dingin dari mesin vending pantry." },
  { sku: "VM-BAY", nama: "Susu cokelat 250 ml", jenis: "vending", harga: 9000, stok: 12, satuan: "botol", keterangan: "Minuman dingin siap ambil." },
  { sku: "VM-WIFI", nama: "Voucher Wi-Fi Tamu", jenis: "vending", harga: 5000, stok: 20, satuan: "voucher", keterangan: "Akses Wi-Fi tamu sesuai ketentuan gerai." },
  { sku: "VM-CHG", nama: "Loker cas HP berbayar", jenis: "vending", harga: 5000, stok: 8, satuan: "sesi", keterangan: "Loker pengisian daya dengan durasi terbatas." },
  { sku: "VM-IOT-3", nama: "Fitbar Cokelat 22 g", jenis: "vending", harga: 12000, stok: 9, satuan: "batang", keterangan: "Satu bungkus Fitbar Cokelat 22 gram." },
  { sku: "GER-AFP-001", nama: "Domain Web3 & Custom TLD Freename", jenis: "mitra", harga: null, stok: null, satuan: "tautan", keterangan: "Transaksi dilakukan di situs mitra Freename.", gambar: "https://gio910.biz.id/foto20/GER-AFP-001.webp" },
  { sku: "GER-AFP-002", nama: "Cloud Hosting & Domain .ID Citrahost", jenis: "mitra", harga: null, stok: null, satuan: "tautan", keterangan: "Transaksi dan ketentuan layanan di situs mitra Citrahost.", gambar: "https://gio910.biz.id/foto20/GER-AFP-002.webp" },
  { sku: "GER-AFP-003", nama: "Perangkat kasir POS & printer thermal", jenis: "mitra", harga: null, stok: null, satuan: "tautan", keterangan: "Rujukan marketplace; konfirmasi model dan garansi kepada penjual.", gambar: "https://gio910.biz.id/foto20/GER-AFP-003.webp" },
];

export const KONEKTOR = [
  ["Google Drive", "Arsip", "Aktif"], ["Google Sheets", "Laporan", "Aktif"], ["Google Docs", "Dokumen", "Aktif"],
  ["Google Slides", "Presentasi", "Aktif"], ["Google Calendar", "Jadwal", "Aktif"], ["Gmail", "Surat", "Aktif"],
  ["Figma", "Desain", "Aktif"], ["Notion", "Pengetahuan", "Aktif"], ["Linear", "Tugas", "Aktif"],
  ["Supabase", "Database", "Aktif"], ["Vercel", "Deployment", "Aktif"], ["WordPress", "Publikasi", "Aktif"],
  ["Dropbox", "Arsip", "Jeda"], ["GitHub", "Kode", "Register"],
] as const;

export const APLIKASI = [
  ["investasi", "GIO910 Investment OS", "IPS, skrining 183 aset, valuasi, IC dan NAV↔GL", "BARU · v7.0"],
  ["rcos", "RCOS Command Center", "13 tab enterprise: scorecard, 7 PT, pendanaan, stakeholder, AR, P2P, HR", "Utama"],
  ["gerai", "PT Gerai Toko Publik", "Katalog publik, kasir multi-item, diskon, Z-Report dan mode simulasi", "Gerai"],
  ["pos", "Multi-Outlet POS", "Ritel, F&B, jasa/booking, grosir/B2B, shift dan transfer gudang", "BARU · v9.2.0"],
  ["parameter", "Pusat Parameter 1-Pintu", "Pajak, kredit karyawan, kuota divisi, periode dan geofence", "1-Pintu"],
  ["kantor", "Portal Kantor AI", "Denah B1–Lt.7, absensi, tugas, pesan dan buku besar 3101", "Core Portal"],
  ["copy-hub", "Copy Hub · 5 Mode", "Lisensi dan distribusi produk digital untuk 5 mode domain", "HMAC-SHA256"],
  ["unduh", "Pusat Unduhan & Installer", "PWA Android, iOS, Windows, macOS dan Linux", "Offline-first"],
  ["karir", "Rekrutmen Terpadu", "Pra-kualifikasi, asesmen 33 soal, 6 lab praktik, dan penempatan", "SSKAI"],
  ["dao", "Full DAO Console", "Registri kontrak, proposal, voting, enkripsi dokumen IPFS", "Sandbox"],
  ["ekosistem", "Pusat Ekosistem", "Status 7 entitas, 12 aplikasi, dan 14 konektor", "Terpadu"],
  ["analisa", "Analisa Pribadi", "Portofolio pribadi pengguna dengan akses terpisah", "Terminal"],
] as const;

export const AKSES_KELAS = [
  { kode: "AS-KAS", nama: "Kas & setara kas" }, { kode: "AS-SBN", nama: "Surat berharga negara" },
  { kode: "AS-FI", nama: "Pendapatan tetap" }, { kode: "AS-EQ", nama: "Ekuitas" },
  { kode: "AS-KOM", nama: "Komoditas" }, { kode: "AS-ALT", nama: "Aset alternatif" },
  { kode: "AS-DIG", nama: "Aset digital" }, { kode: "AS-DER", nama: "Derivatif" },
  { kode: "AS-RA", nama: "Properti & real asset" }, { kode: "AS-INS", nama: "Asuransi & pensiun" },
];

export const COA = [
  ["1101", "Kas & bank"], ["1105", "Persediaan barang"], ["1201", "Piutang usaha"], ["1501", "Aset investasi"],
  ["2101", "Deposit pelanggan"], ["2201", "Utang usaha"], ["3101", "Surplus / ekuitas"], ["4101", "Pendapatan gerai"],
  ["4201", "Pendapatan investasi"], ["5101", "Beban SDM & gaji"], ["5201", "Harga pokok penjualan"], ["5301", "Beban operasional"],
] as const;

export const ALUR = [
  ["D-07", "Intake peluang", "Sumber, pemilik legal, kelas aset, nilai indikatif, konflik dan gate screening awal."],
  ["D-08", "5-pilar due diligence", "Legal, keuangan, pajak, operasional dan ESG/reputasi."],
  ["D-09", "Memo investasi", "Data bertanggal, sumber, valuasi bull/base/bear, dan margin of safety."],
  ["D-10", "Komite Investasi", "Risalah, kuorum, voting, konflik kepentingan dan keputusan IC."],
  ["D-11", "Closing maker-checker", "Eksekusi dua mata, rekonsiliasi bukti dan transaksi."],
  ["D-12", "Register & monitoring", "Posisi, MOIC/exit, risiko IPS, dan laporan berkala."],
  ["D-18", "Board pack", "Ringkasan untuk Direksi/Dewan dengan bukti dan pengecualian."],
  ["D-20", "Laporan risiko", "Pelanggaran IPS, konsentrasi, likuiditas dan tindakan korektif."],
] as const;

export const DOMAIN_MODE = [
  ["Opsi 1", ".eth · ENS", "Web3 / Ethereum", "Identitas dan alamat dompet", "Kepemilikan on-chain"],
  ["Opsi 2", ".biz.id", "Web2 Indonesia", "Entitas usaha lokal", "SEO dan email bisnis"],
  ["Opsi 3", ".io / Vercel", "Web2 global", "Aplikasi produksi", "Vercel Edge CDN"],
  ["Opsi 4", ".dao", "Web3 / Unstoppable", "Komunitas dan tata kelola", "Desentralisasi"],
  ["Opsi 5", ".gio910", "Web3 / Freename", "Custom TLD dan royalti", "Kepemilikan tanpa perpanjangan tahunan"],
] as const;

export const rupiah = (n: number) => `Rp ${Math.round(n).toLocaleString("id-ID")}`;
