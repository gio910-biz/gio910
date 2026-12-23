import { create } from "zustand";
import { AGEN } from "../data";
import { ASET, DOKUMEN, PRODUK } from "./data";

export type TahapDeal = "Intake" | "Skrining" | "DD" | "IC" | "Closing" | "Monitoring" | "Ditolak";
export interface Deal { id: string; nama: string; aset: string; nilai: number; tahap: TahapDeal; dd: Record<string, boolean>; dibuat: string }
export interface IC { id: string; deal: string; judul: string; rekomendasi: string; voting: Record<string, "setuju" | "tolak" | "abstain">; status: "Terbuka" | "Disetujui" | "Ditolak"; dibuat: string }
export interface Jurnal { id: string; tanggal: string; ref: string; ket: string; dr: string; cr: string; jumlah: number }
export interface Transaksi { id: string; tanggal: string; aset: string; jenis: "Beli" | "Jual"; qty: number; harga: number; biaya: number }
export interface DokArsip { id: string; kode: string; judul: string; entitas: string; status: "Draf" | "Review" | "Final" | "Arsip"; klasifikasi: string; isi: string; dibuat: string }
export interface Kontak { id: string; nama: string; org: string; email: string; jenis: "Mitra" | "Investor" | "Vendor" | "Kandidat"; tahap: string; dibuat: string }
export interface Tiket { id: string; judul: string; lokasi: string; prioritas: "Rendah" | "Sedang" | "Tinggi"; status: "Baru" | "Proses" | "Selesai"; dibuat: string }
export interface Vendor { id: string; nama: string; kategori: string; biaya: number; periode: "bulan" | "tahun" | "sekali"; sla: string; status: "Aktif" | "Review" | "Ditangguhkan"; dibuat: string }
export interface Order { id: string; no: string; items: { sku: string; nama: string; qty: number; harga: number }[]; subtotal: number; diskon: number; total: number; metode: string; dibuat: string; channel: "Gerai" | "POS"; status: "Lunas" | "Void" }
export interface Shift { id: string; outlet: string; mode: string; kasir: string; awal: number; mulai: string; selesai: string | null; akhir: number | null }
export interface Parameter { pph: number; ppn: number; plafon: number; tenor: number; kuota: number; geofence: number; periodeTerkunci: boolean; modal: string; hurdle: number }
export interface Kandidat { kode: string; nama: string; email: string; telepon: string; status: string; langkah: number; skor: number; dibuat: string; jawaban: Record<string, number> }
export interface Portofolio { id: string; nama: string; qty: number; beli: number; harga: number; benchmark: number }

interface State {
  deals: Deal[]; ic: IC[]; jurnal: Jurnal[]; transaksi: Transaksi[]; arsip: DokArsip[];
  kontak: Kontak[]; tiket: Tiket[]; vendors: Vendor[]; orders: Order[];
  shift: Shift | null; shifts: Shift[]; params: Parameter; kandidat: Kandidat[];
  watchlist: string[]; penilaian: Record<string, { skor: number; core: boolean }>;
  portofolio: Portofolio[]; dibaca: string[]; subscribers: { nama: string; email: string }[];
  tambahDeal: (v: Omit<Deal, "id" | "dibuat" | "tahap" | "dd">) => void;
  tahapDeal: (id: string, tahap: TahapDeal) => void;
  ddToggle: (id: string, pilar: string) => void;
  buatIC: (v: Omit<IC, "id" | "dibuat" | "voting" | "status">) => void;
  voteIC: (id: string, voter: string, vote: "setuju" | "tolak" | "abstain") => void;
  tutupIC: (id: string, setujui: boolean) => void;
  tambahJurnal: (v: Omit<Jurnal, "id">) => boolean;
  tambahTransaksi: (v: Omit<Transaksi, "id">) => void;
  tambahArsip: (v: Omit<DokArsip, "id" | "dibuat">) => void;
  statusArsip: (id: string, status: DokArsip["status"]) => void;
  tambahKontak: (v: Omit<Kontak, "id" | "dibuat">) => void;
  tambahTiket: (v: Omit<Tiket, "id" | "status" | "dibuat">) => void;
  statusTiket: (id: string, status: Tiket["status"]) => void;
  tambahVendor: (v: Omit<Vendor, "id" | "dibuat">) => void;
  tambahOrder: (v: Omit<Order, "id" | "dibuat" | "status">) => Order;
  voidOrder: (id: string) => void;
  bukaShift: (v: Omit<Shift, "id" | "mulai" | "selesai" | "akhir">) => void;
  tutupShift: (akhir: number) => void;
  aturParam: (v: Partial<Parameter>) => void;
  tambahKandidat: (v: Omit<Kandidat, "kode" | "dibuat">) => Kandidat;
  lanjutKandidat: (kode: string, jawaban: Record<string, number>, skor: number) => void;
  watch: (kode: string) => void;
  nilaiAset: (kode: string, skor: number, core: boolean) => void;
  tambahPortofolio: (v: Omit<Portofolio, "id">) => void;
  hapusPortofolio: (id: string) => void;
  langganan: (nama: string, email: string) => void;
  tandaiBaca: (sku: string) => void;
  reset: () => void;
}

const KUNCI = "gio-mod-v1";
const uid = (p: string) => `${p}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
const now = () => new Date().toISOString();
const seed = {
  deals: [
    { id: "D-001", nama: "Lahan ruko Kemang", aset: "J-01", nilai: 1850000000, tahap: "DD", dd: { Legal: true, Keuangan: true, Pajak: false, Operasional: false, ESG: false }, dibuat: now() },
    { id: "D-002", nama: "Diversifikasi ORI & sukuk ritel", aset: "B-01", nilai: 500000000, tahap: "IC", dd: { Legal: true, Keuangan: true, Pajak: true, Operasional: true, ESG: true }, dibuat: now() },
    { id: "D-003", nama: "Peremajaan workstation gerai", aset: "GER-FIS-003", nilai: 75000000, tahap: "Skrining", dd: {}, dibuat: now() },
  ] as Deal[],
  ic: [{ id: "IC-001", deal: "D-002", judul: "Alokasi pendapatan tetap · ORI", rekomendasi: "Maksimal 5% NAV; verifikasi pajak dan likuiditas.", voting: { "Pemilik": "setuju" }, status: "Terbuka", dibuat: now() }] as IC[],
  jurnal: [
    { id: "J-001", tanggal: new Date().toISOString().slice(0, 10), ref: "SALDO-AWAL", ket: "Saldo awal kas", dr: "1101", cr: "3101", jumlah: 2500000000 },
  ] as Jurnal[],
  transaksi: [] as Transaksi[],
  arsip: [] as DokArsip[],
  kontak: [
    { id: "C-001", nama: "Ratna Sari, S.H.", org: "Notaris Ratna & Rekan", email: "ratna@example.test", jenis: "Mitra", tahap: "Aktif", dibuat: now() },
    { id: "C-002", nama: "Agus Prakoso", org: "KJPP Mitra Nilai", email: "agus@example.test", jenis: "Mitra", tahap: "Penilaian", dibuat: now() },
  ] as Kontak[],
  tiket: [
    { id: "T-001", judul: "AC ruang rapat tidak dingin", lokasi: "Lantai 2 · Ruang Rapat", prioritas: "Tinggi", status: "Proses", dibuat: now() },
    { id: "T-002", judul: "Printer lantai 3 macet", lokasi: "Lantai 3 · TI", prioritas: "Rendah", status: "Baru", dibuat: now() },
  ] as Tiket[],
  vendors: [
    { id: "V-001", nama: "Supabase", kategori: "Database & Realtime", biaya: 350000, periode: "bulan", sla: "Status register portal", status: "Aktif", dibuat: now() },
    { id: "V-002", nama: "Vercel", kategori: "Hosting & CDN", biaya: 320000, periode: "bulan", sla: "Pantau uptime", status: "Aktif", dibuat: now() },
    { id: "V-003", nama: "Freename", kategori: "Domain Web3", biaya: 0, periode: "sekali", sla: "Sesuai kontrak mitra", status: "Review", dibuat: now() },
    { id: "V-004", nama: "Teknisi AC", kategori: "Fasilitas", biaya: 450000, periode: "sekali", sla: "Respon < 24 jam", status: "Aktif", dibuat: now() },
  ] as Vendor[],
  orders: [] as Order[],
  shift: null as Shift | null,
  shifts: [] as Shift[],
  params: { pph: 0.5, ppn: 11, plafon: 5000000, tenor: 6, kuota: 25, geofence: 300, periodeTerkunci: false, modal: "Privat", hurdle: 8 },
  kandidat: [] as Kandidat[],
  watchlist: ["B-01", "J-01"] as string[],
  penilaian: { "B-01": { skor: 84, core: true }, "N-07": { skor: 8, core: false }, "N-08": { skor: 5, core: false }, "N-09": { skor: 4, core: false } } as Record<string, { skor: number; core: boolean }>,
  portofolio: [{ id: "P-001", nama: "ORI024", qty: 10, beli: 1000000, harga: 1025000, benchmark: 1010000 }] as Portofolio[],
  dibaca: [] as string[],
  subscribers: [] as { nama: string; email: string }[],
};

function baca(): Partial<State> {
  try { const d = JSON.parse(localStorage.getItem(KUNCI) ?? "null"); return d && Array.isArray(d.deals) ? d : {}; } catch { return {}; }
}
const awal = baca();

export const useMod = create<State>()((set, get) => ({
  ...seed,
  ...awal,
  tambahDeal: (v) => set((s) => ({ deals: [{ ...v, id: uid("DEAL"), tahap: "Intake", dd: {}, dibuat: now() }, ...s.deals] })),
  tahapDeal: (id, tahap) => set((s) => ({ deals: s.deals.map((d) => d.id === id ? { ...d, tahap } : d) })),
  ddToggle: (id, pilar) => set((s) => ({ deals: s.deals.map((d) => d.id === id ? { ...d, dd: { ...d.dd, [pilar]: !d.dd[pilar] } } : d) })),
  buatIC: (v) => set((s) => ({ ic: [{ ...v, id: uid("IC"), voting: {}, status: "Terbuka", dibuat: now() }, ...s.ic] })),
  voteIC: (id, voter, vote) => set((s) => ({ ic: s.ic.map((i) => i.id === id && i.status === "Terbuka" ? { ...i, voting: { ...i.voting, [voter]: vote } } : i) })),
  tutupIC: (id, setujui) => set((s) => ({ ic: s.ic.map((i) => i.id === id ? { ...i, status: setujui ? "Disetujui" : "Ditolak" } : i) })),
  tambahJurnal: (v) => {
    if (!v.jumlah || v.jumlah <= 0 || v.dr === v.cr || !v.ket.trim()) return false;
    set((s) => ({ jurnal: [{ ...v, id: uid("J") }, ...s.jurnal] }));
    return true;
  },
  tambahTransaksi: (v) => {
    set((s) => ({ transaksi: [{ ...v, id: uid("TX") }, ...s.transaksi] }));
    const jumlah = v.qty * v.harga + v.biaya;
    get().tambahJurnal({ tanggal: v.tanggal, ref: "TX", ket: `${v.jenis} ${v.aset} · ${v.qty} unit`, dr: v.jenis === "Beli" ? "1501" : "1101", cr: v.jenis === "Beli" ? "1101" : "1501", jumlah });
  },
  tambahArsip: (v) => set((s) => ({ arsip: [{ ...v, id: uid("DOC"), dibuat: now() }, ...s.arsip] })),
  statusArsip: (id, status) => set((s) => ({ arsip: s.arsip.map((a) => a.id === id ? { ...a, status } : a) })),
  tambahKontak: (v) => set((s) => ({ kontak: [{ ...v, id: uid("C"), dibuat: now() }, ...s.kontak] })),
  tambahTiket: (v) => set((s) => ({ tiket: [{ ...v, id: uid("TK"), status: "Baru", dibuat: now() }, ...s.tiket] })),
  statusTiket: (id, status) => set((s) => ({ tiket: s.tiket.map((t) => t.id === id ? { ...t, status } : t) })),
  tambahVendor: (v) => set((s) => ({ vendors: [{ ...v, id: uid("V"), dibuat: now() }, ...s.vendors] })),
  tambahOrder: (v) => {
    const o: Order = { ...v, id: uid("ORD"), dibuat: now(), status: "Lunas" };
    set((s) => ({ orders: [o, ...s.orders] }));
    return o;
  },
  voidOrder: (id) => set((s) => ({ orders: s.orders.map((o) => o.id === id ? { ...o, status: "Void" } : o) })),
  bukaShift: (v) => set((s) => { const sh: Shift = { ...v, id: uid("SHIFT"), mulai: now(), selesai: null, akhir: null }; return { shift: sh, shifts: [sh, ...s.shifts] }; }),
  tutupShift: (akhir) => set((s) => {
    if (!s.shift) return s;
    const sh = { ...s.shift, selesai: now(), akhir };
    return { shift: null, shifts: s.shifts.map((x) => x.id === sh.id ? sh : x) };
  }),
  aturParam: (v) => set((s) => ({ params: { ...s.params, ...v } })),
  tambahKandidat: (v) => {
    const k: Kandidat = { ...v, kode: `SCR-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 8999)}`, dibuat: now() };
    set((s) => ({ kandidat: [k, ...s.kandidat] }));
    return k;
  },
  lanjutKandidat: (kode, jawaban, skor) => set((s) => ({ kandidat: s.kandidat.map((k) => k.kode === kode ? { ...k, jawaban, skor, langkah: 3, status: skor >= 70 ? "Lulus asesmen · lab praktik" : "Tinjauan HR" } : k) })),
  watch: (kode) => set((s) => ({ watchlist: s.watchlist.includes(kode) ? s.watchlist.filter((k) => k !== kode) : [...s.watchlist, kode] })),
  nilaiAset: (kode, skor, core) => set((s) => ({ penilaian: { ...s.penilaian, [kode]: { skor, core } } })),
  tambahPortofolio: (v) => set((s) => ({ portofolio: [{ ...v, id: uid("P") }, ...s.portofolio] })),
  hapusPortofolio: (id) => set((s) => ({ portofolio: s.portofolio.filter((p) => p.id !== id) })),
  langganan: (nama, email) => set((s) => ({ subscribers: [...s.subscribers, { nama, email }] })),
  tandaiBaca: (sku) => set((s) => ({ dibaca: s.dibaca.includes(sku) ? s.dibaca.filter((x) => x !== sku) : [...s.dibaca, sku] })),
  reset: () => { localStorage.removeItem(KUNCI); set({ ...seed }); },
}));

let tunda: number | undefined;
useMod.subscribe((s) => {
  window.clearTimeout(tunda);
  tunda = window.setTimeout(() => {
    try {
      const { tambahDeal, tahapDeal, ddToggle, buatIC, voteIC, tutupIC, tambahJurnal, tambahTransaksi, tambahArsip, statusArsip, tambahKontak, tambahTiket, statusTiket, tambahVendor, tambahOrder, voidOrder, bukaShift, tutupShift, aturParam, tambahKandidat, lanjutKandidat, watch, nilaiAset, tambahPortofolio, hapusPortofolio, langganan, tandaiBaca, reset, ...data } = s;
      localStorage.setItem(KUNCI, JSON.stringify(data));
    } catch { /* privat */ }
  }, 150);
});

export const asetDari = (kode: string) => ASET.find((a) => a.kode === kode);
export const dokDari = (kode: string) => DOKUMEN.find((d) => d.code === kode);
export const produkDari = (sku: string) => PRODUK.find((p) => p.sku === sku);
export { ASET, AGEN };
