import { create } from "zustand";
import { LANTAI, ruangDari } from "../data";
import { KARTU_AWAL, LOG_AWAL, PARKIR_AWAL, PRODUK_AWAL, SENSOR_AWAL, tap, type Kartu, type Peristiwa, type Produk, type Sensor, type SlotParkir, type Sumber } from "../data/iot";
import { useAbsensi } from "./absensi";
import { tanggalWIB } from "./waktu";

export type Fokus = { jenis: "ruang" | "parkir" | "kartu" | "stok"; id: string; lantai: number; ruang?: string; x: number; z: number; n: number } | null;
export interface IoTState {
  parkir: SlotParkir[];
  kartu: Kartu[];
  produk: Produk[];
  sensor: Sensor[];
  log: Peristiwa[];
  sumber: Sumber;
  fokus: Fokus;
  terakhir: number;
  pesan: string;
  laporkan: (pesan: string) => void;
  fokusRuang: (lantai: number, ruang: string) => void;
  fokusParkir: (id: string) => void;
  fokusKartu: (id: string) => void;
  fokusStok: (id: string) => void;
  tujuanKartu: (id: string, lantai: number, ruang: string) => void;
  parkirMasuk: (plat: string, pemilik: string, slot?: string) => boolean;
  parkirKeluar: (id: string) => boolean;
  kartuTap: (id: string, lantai: number, ruang: string) => boolean;
  tamuMasuk: (nama: string, instansi: string, tujuan: string) => string | null;
  tamuKeluar: (id: string) => boolean;
  stok: (sku: string, qty: number, aksi: "jual" | "restock" | "paket" | "ambil") => boolean;
  heartbeat: (id: string, online?: boolean) => void;
  terima: (e: Peristiwa) => boolean;
  impor: (data: unknown) => number;
}

const KUNCI = "gio-iot-v3";
const acak = () => Math.random().toString(36).slice(2, 8);
const waktu = () => Math.floor(useAbsensi.getState().sekarang);
const bersih = (s: string) => s.trim().toUpperCase().replace(/\s+/g, " ");

function baca(): Partial<IoTState> | null {
  try {
    const d = JSON.parse(localStorage.getItem(KUNCI) ?? "null");
    return d?.tanggal === tanggalWIB() && Array.isArray(d.parkir) && Array.isArray(d.kartu) ? d : null;
  } catch { return null; }
}
const awal = baca();

export const useIoT = create<IoTState>()((set, get) => {
  const log = (e: Omit<Peristiwa, "id" | "at" | "sumber"> & { id?: string; at?: number; sumber?: Sumber }) => {
    const id = e.id ?? `EV-${Date.now()}-${acak()}`;
    if (get().log.some((q) => q.id === id)) return false;
    const item: Peristiwa = { ...e, id, at: e.at ?? waktu(), sumber: e.sumber ?? "simulasi" };
    set((s) => ({ log: [item, ...s.log].slice(0, 250), terakhir: item.at }));
    return true;
  };
  const fokus = (f: NonNullable<Fokus>) => {
    useAbsensi.getState().pilihLantai(f.lantai);
    set((s) => ({ fokus: { ...f, n: (s.fokus?.n ?? 0) + 1 } }));
  };
  const valid = (lantai: number, ruang: string) => !!ruangDari(lantai, ruang);

  return {
    parkir: awal?.parkir ?? PARKIR_AWAL,
    kartu: awal?.kartu ?? KARTU_AWAL,
    produk: awal?.produk ?? PRODUK_AWAL,
    sensor: awal?.sensor ?? SENSOR_AWAL,
    log: awal?.log ?? LOG_AWAL,
    sumber: awal?.sumber ?? "simulasi",
    fokus: null,
    terakhir: awal?.terakhir ?? 464,
    pesan: "",
    laporkan: (pesan) => set({ pesan }),
    fokusRuang: (lantai, ruang) => {
      const r = ruangDari(lantai, ruang);
      if (r) fokus({ jenis: "ruang", id: ruang, lantai, ruang, x: r.x + r.w / 2, z: r.y + r.d / 2, n: 0 });
    },
    fokusParkir: (id) => {
      const p = get().parkir.find((s) => s.id === id);
      if (p) fokus({ jenis: "parkir", id, lantai: 0, ruang: "F0R9", x: p.x, z: p.z, n: 0 });
    },
    fokusKartu: (id) => {
      const k = get().kartu.find((s) => s.id === id);
      if (!k) return;
      const l = k.lokasi ?? { lantai: k.tujuanLantai, ruang: k.tujuan };
      const r = ruangDari(l.lantai, l.ruang);
      if (r) fokus({ jenis: "kartu", id, lantai: l.lantai, ruang: r.kunci, x: r.x + r.w / 2, z: r.y + r.d / 2, n: 0 });
    },
    fokusStok: (id) => {
      const p = get().produk.find((s) => s.id === id);
      if (p) {
        const r = ruangDari(p.lantai, p.ruang);
        if (r) fokus({ jenis: "stok", id, lantai: p.lantai, ruang: p.ruang, x: r.x + r.w / 2, z: r.y + r.d / 2, n: 0 });
      }
    },
    tujuanKartu: (id, lantai, ruang) => {
      if (!valid(lantai, ruang)) return;
      set({ kartu: get().kartu.map((k) => k.id === id ? { ...k, tujuan: ruang, tujuanLantai: lantai } : k), pesan: `Tujuan diperbarui · ${ruangDari(lantai, ruang)?.nama}` });
      get().fokusKartu(id);
    },
    parkirMasuk: (plat, pemilik, slot) => {
      const p = get().parkir.find((s) => slot ? s.id === slot : !s.plat);
      if (!p || p.plat) { set({ pesan: "Slot penuh. Pilih slot kosong." }); return false; }
      const nomor = bersih(plat);
      if (!nomor || nomor.length < 4) { set({ pesan: "Isi nomor plat kendaraan." }); return false; }
      if (get().parkir.some((s) => s.plat === nomor)) { set({ pesan: "Plat ini sudah terdeteksi di parkir." }); return false; }
      set({ parkir: get().parkir.map((s) => s.id === p.id ? { ...s, plat: nomor, pemilik: pemilik || "Tamu", jenis: pemilik ? "karyawan" : "tamu", masuk: waktu() } : s), pesan: `${nomor} masuk · slot ${p.id}` });
      log({ jenis: "parkir.masuk", pesan: `${nomor} terdeteksi ANPR · ${p.id}`, sensor: "ANPR-IN", slot: p.id, lantai: 0, ruang: "F0R9" });
      get().fokusParkir(p.id);
      return true;
    },
    parkirKeluar: (id) => {
      const p = get().parkir.find((s) => s.id === id && s.plat);
      if (!p) { set({ pesan: "Slot sudah kosong." }); return false; }
      set({ parkir: get().parkir.map((s) => s.id === id ? { ...s, plat: null, pemilik: null, masuk: null } : s), pesan: `${p.plat} keluar · ${id} kosong` });
      log({ jenis: "parkir.keluar", pesan: `${p.plat} keluar · ${id} kosong`, sensor: "ANPR-OUT", slot: id, lantai: 0, ruang: "F0R9" });
      return true;
    },
    kartuTap: (id, lantai, ruang) => {
      const k = get().kartu.find((s) => s.id === id);
      if (!k || !valid(lantai, ruang)) { set({ pesan: "Kartu atau ruang tidak dikenal." }); return false; }
      const t = tap(lantai, ruang, waktu());
      const sensor = get().sensor.find((s) => s.id === t.sensor);
      if (sensor && !sensor.online) { set({ pesan: "Reader offline. Uji sensor sebelum mendeteksi kartu." }); return false; }
      set({ kartu: get().kartu.map((s) => s.id === id ? { ...s, lokasi: t, riwayat: [...s.riwayat, t].slice(-30), aktif: true, masuk: s.masuk ?? waktu(), keluar: null } : s), pesan: `${k.nama} terdeteksi · ${ruangDari(lantai, ruang)?.nama}` });
      log({ jenis: "kartu.tap", pesan: `${k.nama} terdeteksi · ${ruangDari(lantai, ruang)?.nama}`, sensor: t.sensor, kartu: id, lantai, ruang });
      get().fokusKartu(id);
      return true;
    },
    tamuMasuk: (nama, instansi, tujuan) => {
      if (!nama.trim()) { set({ pesan: "Isi nama tamu." }); return null; }
      const r = LANTAI.flatMap((f) => f.ruang.map((r) => ({ f, r }))).find(({ r }) => r.kunci === tujuan);
      if (!r) return null;
      const n = Math.max(0, ...get().kartu.filter((k) => k.jenis === "tamu").map((k) => Number(k.id.slice(2)))) + 1;
      const id = `T-${String(n).padStart(3, "0")}`;
      const lokasi = tap(1, "F1R14", waktu());
      const k: Kartu = { id, nama: nama.trim(), instansi: instansi.trim() || "Tamu", jenis: "tamu", tuan: r.r.nama, tujuan, tujuanLantai: r.f.indeks, lokasi, riwayat: [lokasi], masuk: waktu(), keluar: null, aktif: true };
      set({ kartu: [...get().kartu, k], pesan: `${id} diterbitkan · ${nama}` });
      log({ jenis: "kartu.masuk", pesan: `${nama} · kartu ${id} diterbitkan`, sensor: lokasi.sensor, kartu: id, lantai: 1, ruang: "F1R14" });
      get().fokusKartu(id);
      return id;
    },
    tamuKeluar: (id) => {
      const k = get().kartu.find((s) => s.id === id && s.aktif);
      if (!k) return false;
      const lokasi = tap(1, "F1R14", waktu());
      set({ kartu: get().kartu.map((s) => s.id === id ? { ...s, aktif: false, keluar: waktu(), lokasi, riwayat: [...s.riwayat, lokasi].slice(-30) } : s), pesan: `${k.nama} keluar · kartu dikembalikan` });
      log({ jenis: "kartu.keluar", pesan: `${k.nama} keluar · kartu dikembalikan`, sensor: lokasi.sensor, kartu: id, lantai: 1, ruang: "F1R14" });
      return true;
    },
    stok: (sku, qty, aksi) => {
      const p = get().produk.find((s) => s.id === sku);
      if (!p || !["jual", "restock", "paket", "ambil"].includes(aksi) || !Number.isInteger(qty) || qty < 1) { set({ pesan: "Jumlah harus bilangan bulat positif." }); return false; }
      if (p.kanal === "dropbox" && (aksi === "jual" || aksi === "restock")) return false;
      if (p.kanal !== "dropbox" && (aksi === "paket" || aksi === "ambil")) return false;
      const tambah = aksi === "restock" || aksi === "paket";
      const n = p.stok + (tambah ? qty : -qty);
      if (n < 0 || n > p.kapasitas) { set({ pesan: n < 0 ? `Stok ${p.nama} tidak cukup.` : `Kapasitas ${p.nama} penuh (${p.kapasitas}).` }); return false; }
      set({ produk: get().produk.map((s) => s.id === sku ? { ...s, stok: n } : s), pesan: `${p.nama} · ${tambah ? "+" : "−"}${qty} ${p.satuan} · tersisa ${n}` });
      log({ jenis: `stok.${aksi}`, pesan: `${p.nama} · ${tambah ? "+" : "−"}${qty} ${p.satuan}`, sensor: p.sensor, sku, qty, harga: aksi === "jual" ? p.harga * qty : 0, lantai: p.lantai, ruang: p.ruang });
      return true;
    },
    heartbeat: (id, online) => {
      const s = get().sensor.find((q) => q.id === id);
      if (!s) return;
      const ke = online ?? !s.online;
      set({ sensor: get().sensor.map((q) => q.id === id ? { ...q, online: ke, terakhir: waktu() } : q), pesan: `${s.nama}: ${ke ? "sensor merespons" : "sensor offline"}` });
      log({ jenis: "sensor.heartbeat", pesan: `${s.nama}: ${ke ? "online" : "offline"}`, sensor: id, lantai: s.lantai, ruang: s.ruang, online: ke });
    },
    terima: (e) => {
      if (!e || !e.id || typeof e.jenis !== "string" || !Number.isFinite(e.at) || !e.sensor || get().log.some((q) => q.id === e.id)) return false;
      if (e.jenis === "kartu.tap" && e.kartu && e.lantai !== undefined && e.ruang) {
        const id = e.kartu.startsWith("K-") || e.kartu.startsWith("T-") ? e.kartu : `K-${e.kartu}`;
        if (!get().kartuTap(id, e.lantai, e.ruang)) return false;
        set({ kartu: get().kartu.map((k) => k.id === id ? { ...k, lokasi: { ...k.lokasi!, at: e.at }, riwayat: k.riwayat.map((t, i) => i === k.riwayat.length - 1 ? { ...t, at: e.at } : t) } : k) });
      }
      else if (e.jenis === "parkir.masuk" && e.slot) {
        if (!get().parkirMasuk(e.plat ?? (e.pesan ?? "").split(" ").slice(0, 3).join(" "), e.pemilik ?? "Data sensor", e.slot)) return false;
        set({ parkir: get().parkir.map((p) => p.id === e.slot ? { ...p, masuk: e.at } : p) });
      }
      else if (e.jenis === "parkir.keluar" && e.slot) { if (!get().parkirKeluar(e.slot)) return false; }
      else if (e.jenis.startsWith("stok.") && e.sku) {
        if (!get().stok(e.sku, e.qty ?? 1, e.jenis.slice(5) as "jual" | "restock" | "paket" | "ambil")) return false;
      }
      else if (e.jenis === "sensor.heartbeat") {
        if (!get().sensor.some((s) => s.id === e.sensor)) return false;
        get().heartbeat(e.sensor, e.online ?? true);
        set({ sensor: get().sensor.map((s) => s.id === e.sensor ? { ...s, terakhir: e.at } : s) });
      }
      else { set({ pesan: "Jenis peristiwa sensor tidak dikenal." }); return false; }
      const baru = get().log[0];
      if (baru) set({ sumber: e.sumber, log: [{ ...baru, id: e.id, at: e.at, sensor: e.sensor, pesan: e.pesan || baru.pesan, sumber: e.sumber }, ...get().log.slice(1)] });
      return true;
    },
    impor: (data) => {
      const a = Array.isArray(data) ? data : [data];
      let n = 0;
      for (const e of a) {
        if (!e || typeof e !== "object" || !e.id || !e.jenis) continue;
        const at = typeof e.at === "number" ? e.at : typeof e.at === "string" && /^\d{1,2}:\d{2}$/.test(e.at) ? Number(e.at.split(":")[0]) * 60 + Number(e.at.split(":")[1]) : Date.parse(e.at ?? e.timestamp);
        const menit = typeof e.at === "number" || typeof e.at === "string" && /^\d{1,2}:\d{2}$/.test(e.at) ? at : Number.isFinite(at) ? Math.floor((new Date(at).getUTCHours() * 60 + new Date(at).getUTCMinutes() + 420) % 1440) : NaN;
        if (!Number.isFinite(menit)) continue;
        if (get().terima({ ...e, at: menit, sumber: "impor" })) n++;
      }
      set({ pesan: `${n} peristiwa sensor dibaca.` });
      return n;
    },
  };
});

let tunda: number | undefined;
useIoT.subscribe((s, lalu) => {
  if (s.sumber === "portal" || (s.parkir === lalu.parkir && s.kartu === lalu.kartu && s.produk === lalu.produk && s.sensor === lalu.sensor && s.log === lalu.log)) return;
  window.clearTimeout(tunda);
  tunda = window.setTimeout(() => {
    try {
      const { parkir, kartu, produk, sensor, log, sumber, terakhir } = useIoT.getState();
      localStorage.setItem(KUNCI, JSON.stringify({ tanggal: tanggalWIB(), parkir, kartu, produk, sensor, log, sumber, terakhir }));
    } catch { /* mode privat */ }
  }, 120);
});

export function ruteParkir(slot: SlotParkir, keluar = false): [number, number][] {
  const aisle = slot.z < 10 ? 9.2 : slot.z < 20 ? 12.4 : slot.z < 27 ? 21.4 : 31.6;
  const r: [number, number][] = [[44.8, 37], [44.8, 34], [48.4, 31.8], [48.4, aisle], [slot.x, aisle], [slot.x, slot.z]];
  if (!keluar) return r;
  return [[slot.x, slot.z], [slot.x, aisle], [48.4, aisle], [48.4, 31.8], [47.2, 34], [47.2, 37]];
}
