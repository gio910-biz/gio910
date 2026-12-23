import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Activity, BarChart3, Box, Bot, BriefcaseBusiness, Building2, CircleHelp, ClipboardList, Download, FileText, Gavel, Globe2, LineChart, MapPin, Menu, MonitorPlay, Network, PanelLeftClose, Search, Settings, ShieldCheck, ShoppingBag, Store, Users, Wallet, X } from "lucide-react";
import { AGEN, LANTAI, ORANG, ruangDari } from "../data";
import { ASET, SUMBER } from "./data";
import { useAbsensi } from "../lib/absensi";
import { useSesi } from "../lib/sesi";
import { bolehNav, keputusanRute } from "../lib/hak";
import { ModalKeamanan } from "../components/ModalKeamanan";
import ModeEdit from "../components/ModeEdit";
import { db } from "../lib/db";
import { HalamanAsli, Tampilan } from "./Asli";
import { cn } from "../utils/cn";

export const RUTE: Record<string, { judul: string; kelompok?: string }> = {
  kantor: { judul: "Kantor AI & Denah" },
  ringkas: { judul: "Ringkasan Holding", kelompok: "Portal" },
  tugas: { judul: "Pembagian Tugas", kelompok: "Portal" },
  org: { judul: "Organisasi 183", kelompok: "Portal" },
  inv: { judul: "Struktur Investasi", kelompok: "Portal" },
  aset: { judul: "Katalog 183 Aset", kelompok: "Portal" },
  dokumen: { judul: "Dokumen & Arsip", kelompok: "Portal" },
  alur: { judul: "Alur Kerja", kelompok: "Portal" },
  vendor: { judul: "Vendor & Biaya", kelompok: "Portal" },
  unduh: { judul: "Pusat Unduh", kelompok: "Portal" },
  absen: { judul: "Login & Absensi", kelompok: "Akses & Kehadiran" },
  direktori: { judul: "Direktori Halaman", kelompok: "Akses & Kehadiran" },
  ekosistem: { judul: "Pusat Ekosistem", kelompok: "Perusahaan" },
  rcos: { judul: "RCOS Command Center", kelompok: "Perusahaan" },
  kendali: { judul: "Kendali HA & BCP", kelompok: "Perusahaan" },
  investasi: { judul: "Investment OS", kelompok: "Perusahaan" },
  gerai: { judul: "Gerai Online", kelompok: "Perusahaan" },
  pos: { judul: "Multi-Outlet POS", kelompok: "Perusahaan" },
  vending: { judul: "Vending & Dropbox PUDO", kelompok: "Perusahaan" },
  lelang: { judul: "Lelang Online", kelompok: "Perusahaan" },
  "bagan-183": { judul: "Bagan Resmi 183 SDM", kelompok: "Alat & Layanan" },
  "dao-hybrid": { judul: "Konsol Hybrid DAO", kelompok: "Alat & Layanan" },
  "peta-layanan": { judul: "Peta Layanan", kelompok: "Portal" },
  parameter: { judul: "Pusat Parameter", kelompok: "Perusahaan" },
  karir: { judul: "Karir & Rekrutmen", kelompok: "Perusahaan" },
  "copy-hub": { judul: "Copy Hub · 5 Mode", kelompok: "Alat & Layanan" },
  analisa: { judul: "Analisa Pribadi", kelompok: "Alat & Layanan" },
  dao: { judul: "Konsol DAO", kelompok: "Alat & Layanan" },
  info: { judul: "Info & Privasi", kelompok: "Alat & Layanan" },
  layar: { judul: "Pemutar Layar", kelompok: "Alat & Layanan" },
  lokal: { judul: "Di Sekitar Anda", kelompok: "Alat & Layanan" },
  edit: { judul: "Mode Edit", kelompok: "Alat & Layanan" },
  seo: { judul: "Widget SEO", kelompok: "Alat & Layanan" },
  asli: { judul: "Halaman Asli", kelompok: "Alat & Layanan" },
  tampil: { judul: "Halaman Asli", kelompok: "Alat & Layanan" },
  peta: { judul: "Peta Layanan", kelompok: "Portal" },
};

export type ItemNav = { label: string; href: string; judul: string; id?: string };

/** Peta href nav_items (ekosistem lama) → rute portal baru. */
const PETA: Record<string, string> = {
  "/": "kantor", "/ekosistem": "ekosistem", "/organisasi": "org", "/karir": "karir",
  "/absen": "absen", "/direktori": "direktori", "/unduh": "unduh",
  "/cermin": "ext:https://gio910-portal-cermin-xi.vercel.app/",
  "/gerai": "gerai", "/afiliasi": "gerai", "/pesanan": "gerai",
  "/vending": "vending", "/lokal": "lokal", "/panduan": "vending",
  "/lokasi": "tampil=lokasi-gio910.html", "/kasir": "tampil=Menu-Kasir-GIO910.html",
  "/pos": "pos", "/buku": "tampil=member-buku.html", "/zoom": "tampil=zoom.html",
  "/ebook": "tampil=Preview-Ebook.html", "/copyhub": "copy-hub",
  "/kontak": "info", "/iklan": "tampil=iklan.html", "/layar": "layar",
  "/kit-cetak": "tampil=kit-cetak.html", "/artikel": "gerai",
  "/investasi": "investasi", "/aset": "aset", "/analisa": "analisa",
  "/terminal": "tampil=analisa-pro.html", "/ringkas": "ringkas",
  "/dokumen": "dokumen", "/inv": "inv", "/tugas": "tugas", "/alur": "alur",
  "/vendor": "vendor", "/kendali": "kendali", "/dao": "dao",
};
const IKON_GRP: Record<string, typeof Users> = { kantor: Building2, akses: ShieldCheck, publik: Store, internal: Settings };
function targetDari(href: string): string {
  if (/^https?:/.test(href)) return `ext:${href}`;
  if (href.startsWith("#")) return href.slice(1);
  return PETA[href] ?? href.replace(/^\//, "");
}
/** Buka tujuan menu ekosistem lama: rute portal, halaman berkas .html (iframe), atau tautan eksternal. */
export function bukaHref(href: string): void {
  const t = targetDari(href);
  if (!t || t === "#") return;
  if (t.startsWith("ext:")) { window.open(t.slice(4), "_blank", "noopener,noreferrer"); return; }
  if (t.startsWith("tampil=")) { location.hash = t; return; }
  pergi(t);
}

export const NAV = [
  ["Portal", [["ringkas", "Ringkasan", BarChart3], ["kantor", "Kantor AI", Building2], ["tugas", "Pembagian Tugas", ClipboardList], ["org", "Organisasi", Users], ["inv", "Struktur Investasi", Network], ["aset", "Katalog Aset", Box], ["dokumen", "Dokumen & Arsip", FileText], ["alur", "Alur Kerja", PanelLeftClose], ["vendor", "Vendor & Biaya", BriefcaseBusiness], ["unduh", "Unduh", Download], ["peta", "Peta Layanan", MapPin]]],
  ["Perusahaan", [["ekosistem", "Pusat Ekosistem", Globe2], ["kendali", "Kendali HA & BCP", Activity], ["rcos", "RCOS Center", ShieldCheck], ["investasi", "Investment OS", LineChart], ["gerai", "Gerai Online", Store], ["pos", "Multi-POS", ShoppingBag], ["vending", "Vending & Dropbox", Bot], ["lelang", "Lelang", Gavel], ["parameter", "Pusat Parameter", Settings], ["karir", "Karir & Rekrutmen", BriefcaseBusiness]]],
  ["Alat & Layanan", [["copy-hub", "Copy Hub", Globe2], ["analisa", "Analisa Pribadi", LineChart], ["dao", "Konsol DAO", Wallet], ["info", "Info", CircleHelp], ["layar", "Pemutar Layar", MonitorPlay], ["lokal", "Di Sekitar Anda", MapPin], ["edit", "Mode Edit", Settings], ["seo", "Widget SEO", Search], ["asli", "Halaman Asli", FileText]]],
] as const;

function bacaRute() {
  const h = location.hash.replace(/^#/, "").split("?")[0];
  if (h.startsWith("tampil=")) return "tampil";
  return h || "kantor";
}

export function useRute() {
  const [rute, setRute] = useState(bacaRute);
  useEffect(() => {
    const f = () => setRute(bacaRute());
    addEventListener("hashchange", f);
    return () => removeEventListener("hashchange", f);
  }, []);
  return RUTE[rute] ? rute : "kantor";
}

export const pergi = (rute: string) => {
  if (location.hash === `#${rute}`) window.dispatchEvent(new HashChangeEvent("hashchange"));
  else location.hash = rute;
};

interface Cari {
  tipe: string;
  judul: string;
  sub: string;
  aksi: () => void;
}

function Pencarian({ buka, tutup }: { buka: boolean; tutup: () => void }) {
  const [q, setQ] = useState("");
  const indeks = useMemo<Cari[]>(
    () => [
      ...Object.entries(RUTE).map(([r, v]) => ({ tipe: "Halaman", judul: v.judul, sub: v.kelompok ?? "Kantor", aksi: () => pergi(r) })),
      ...ORANG.map((o) => ({ tipe: "Karyawan", judul: o.nama, sub: `${o.jabatan} · lantai ${LANTAI[o.lantai].kode}`, aksi: () => { useAbsensi.getState().pilih(o.id); pergi("kantor"); } })),
      ...AGEN.map((a) => ({ tipe: "Agen AI", judul: a.nama, sub: `${a.id} · ${ruangDari(a.lantai, a.ruang)?.nama}`, aksi: () => { useAbsensi.getState().pilih(a.id); pergi("kantor"); } })),
      ...ASET.map((a) => ({ tipe: "Aset", judul: `${a.kode} · ${a.simbol}`, sub: a.nama, aksi: () => pergi("aset") })),
      ...LANTAI.flatMap((l) => l.ruang.map((r) => ({ tipe: "Ruang", judul: r.nama, sub: `Lantai ${l.kode}`, aksi: () => { useAbsensi.getState().pilihLantai(l.indeks); pergi("kantor"); } }))),
    ],
    [],
  );
  useEffect(() => {
    if (buka) setQ("");
  }, [buka]);
  if (!buka) return null;
  const kata = q.trim().toLowerCase();
  const hasil = (kata ? indeks.filter((i) => `${i.judul} ${i.sub} ${i.tipe}`.toLowerCase().includes(kata)) : indeks.filter((i) => i.tipe === "Halaman")).slice(0, 24);
  return (
    <div className="portal-cmd-backdrop" onMouseDown={(e) => e.target === e.currentTarget && tutup()}>
      <div className="portal-cmd" role="dialog" aria-modal="true" aria-label="Pencarian global">
        <div className="portal-cmd-input"><Search size={18} /><input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari halaman, karyawan, agen AI, ruang, atau aset…" /><kbd>Esc</kbd></div>
        <div className="portal-cmd-list">
          {hasil.map((h, i) => <button key={`${h.tipe}-${h.judul}-${i}`} type="button" onClick={() => { h.aksi(); tutup(); }}><span className="portal-cmd-type">{h.tipe}</span><span><b>{h.judul}</b><small>{h.sub}</small></span></button>)}
          {!hasil.length && <p>Tidak ada hasil untuk “{q}”.</p>}
        </div>
      </div>
    </div>
  );
}

export function Shell({ rute, children }: { rute: string; children: ReactNode }) {
  const [cmd, setCmd] = useState(false);
  const [brand, setBrand] = useLocal("gio-brand", { nama: "GIO910", tagline: "", footer: "" });
  const [menu, setMenu] = useState(false);
  const [navDb, setNavDb] = useState<{ grp: string; judul: string; items: ItemNav[] }[] | null>(null);
  useEffect(() => {
    db.from("nav_items")
      .select("grp,grp_title,grp_sort,label,href,descr,visible,item_sort")
      .order("grp_sort")
      .limit(300)
      .then(({ data }) => {
        const rows = ((data as any[]) || []).filter((r: any) => r.visible !== false);
        if (!rows.length) return;
        const urut = rows.slice().sort((a: any, b: any) => a.grp_sort - b.grp_sort || a.item_sort - b.item_sort);
        const out: { grp: string; judul: string; items: ItemNav[] }[] = [];
        urut.forEach((r: any) => {
          let g = out.find((x) => x.grp === r.grp);
          if (!g) { g = { grp: r.grp, judul: r.grp_title, items: [] }; out.push(g); }
          g.items.push({ label: r.label, href: r.href, judul: r.descr || "" });
        });
        setNavDb(out);
      });
  }, []);
  const [teks, setTeks] = useState(() => localStorage.getItem("gio-teks") === "nyaman");
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setCmd(true); }
      if (e.key === "Escape") setCmd(false);
    };
    addEventListener("keydown", f);
    return () => removeEventListener("keydown", f);
  }, []);
  useEffect(() => {
    document.documentElement.dataset.teks = teks ? "nyaman" : "ringkas";
    localStorage.setItem("gio-teks", teks ? "nyaman" : "ringkas");
  }, [teks]);
  useEffect(() => setMenu(false), [rute]);
  useEffect(() => {
    const f = () => { try { setBrand(JSON.parse(localStorage.getItem("gio-brand") ?? "null") ?? { nama: "GIO910", tagline: "", footer: "" }); } catch { /* */ } };
    addEventListener("gio-brand", f);
    return () => removeEventListener("gio-brand", f);
  }, [setBrand]);
  const aktif = RUTE[rute];
  // Gerbang nav: hanya tampilkan rute yang berhak dibuka (tier + job desk dari server).
  const hak = useSesi((s) => s.hak);
  const login = useSesi((s) => !!s.tokenServer);

  return (
    <>
      <header className="portal-topbar">
        <button type="button" className="portal-burger" aria-label="Buka menu" onClick={() => setMenu(true)}><Menu size={19} /></button>
        <button type="button" className="portal-brand" onClick={() => pergi("kantor")}><span><img src="assets/identitas/1_20261216_053537_0000.png" alt="Lambang GIO910" style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: 7 }} /></span><b>{brand.nama}</b><small>HOLDING OS</small></button>
        <div className="portal-crumb"><span>{aktif?.kelompok ?? "Kantor AI"}</span><b>{aktif?.judul}</b></div>
        <button type="button" className="portal-search" onClick={() => setCmd(true)}><Search size={15} /><span>Cari</span><kbd>Ctrl K</kbd></button>
        <button type="button" className="portal-text" aria-pressed={teks} title="Ukuran teks nyaman" onClick={() => setTeks(!teks)}>Aa</button>
        <button type="button" className="portal-local" title="Mode data lokal" onClick={() => pergi("info")}><i />Lokal</button>
        <button type="button" className="portal-link" title="Masuk, absen biometrik & e-KYC" onClick={() => useSesi.getState().bukaModal({ mode: "masuk" })}>Masuk</button>
      </header>
      {menu && <button type="button" className="portal-nav-backdrop" aria-label="Tutup menu" onClick={() => setMenu(false)} />}
      <aside className={cn("portal-sidebar", menu && "buka")}>
        <div className="portal-side-head"><button type="button" onClick={() => pergi("kantor")}><span><img src="assets/identitas/1_20261216_053537_0000.png" alt="Lambang GIO910" style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: 7 }} /></span><b>GIO910</b><small>v9.2.0</small></button><button type="button" className="portal-side-close" aria-label="Tutup menu" onClick={() => setMenu(false)}><X size={19} /></button></div>
        <nav>
          {(navDb ?? NAV.map(([judul, items]) => ({
            grp: "", judul,
            items: items.map(([id, label]: any) => ({ label, href: id, judul: RUTE[id]?.judul || "", id })),
          }))).map((g) => (
            <div key={g.grp + g.judul}>
              <h4>{g.judul}</h4>
              {g.items
                .filter((it) => bolehNav(targetDari(it.href), hak, login))
                .map((it) => {
                const t = targetDari(it.href);
                const aktif = t.startsWith("ext:") ? false : t === rute || (t.startsWith("tampil=") && rute === "tampil");
                const Ikon = IKON_GRP[g.grp] ?? Users;
                return (
                  <button key={it.label + it.href} type="button" aria-current={aktif || undefined} title={it.judul || undefined} onClick={() => bukaHref(it.href)}>
                    <Ikon size={16} /><span>{it.label}</span>
                  </button>
                );
              })}
            </div>
          ))}
        </nav>
        <div className="portal-side-foot"><span>DATA PUBLIK</span><p>Diadopsi dari portal GIO910. Mode lokal — bukan sesi biometrik.</p></div>
      </aside>
      {children}
      {/* Mode Edit = kendali+edit — hanya tier berhak; PIN server bukan pengganti gerbang. */}
      {keputusanRute("edit", hak, login) === null && <ModeEdit />}
      <ModalKeamanan />
      <Pencarian buka={cmd} tutup={() => setCmd(false)} />
    </>
  );
}

export function Page({ title, sub, actions, children }: { title: string; sub?: string; actions?: ReactNode; children: ReactNode }) {
  return <main className="portal-page"><div className="portal-wrap"><header className="portal-page-head"><div><h1>{title}</h1>{sub && <p>{sub}</p>}</div>{actions && <div className="portal-page-actions">{actions}</div>}</header>{children}</div></main>;
}

export function Card({ children, className, title, sub, actions }: { children: ReactNode; className?: string; title?: string; sub?: string; actions?: ReactNode }) {
  return <section className={cn("portal-card", className)}>{(title || actions) && <header><div>{title && <h2>{title}</h2>}{sub && <p>{sub}</p>}</div>{actions}</header>}{children}</section>;
}
export function Kpi({ label, value, sub, onClick }: { label: string; value: ReactNode; sub?: ReactNode; onClick?: () => void }) {
  const isi = <><span>{label}</span><b>{value}</b>{sub && <small>{sub}</small>}</>;
  return onClick ? <button type="button" className="portal-kpi" onClick={onClick}>{isi}</button> : <div className="portal-kpi">{isi}</div>;
}
export function Badge({ children, tone = "" }: { children: ReactNode; tone?: string }) { return <span className={cn("portal-badge", tone)}>{children}</span>; }
export function Tabs<T extends string>({ tabs, aktif, pilih }: { tabs: readonly (readonly [T, string])[]; aktif: T; pilih: (t: T) => void }) {
  return <div className="portal-tabs">{tabs.map(([k, n]) => <button key={k} type="button" aria-current={aktif === k || undefined} onClick={() => pilih(k)}>{n}</button>)}</div>;
}
export function Empty({ children }: { children: ReactNode }) { return <p className="portal-empty">{children}</p>; }
export function Field({ label, children }: { label: string; children: ReactNode }) { return <label className="portal-field"><span>{label}</span>{children}</label>; }
export function Modal({ title, children, tutup }: { title: string; children: ReactNode; tutup: () => void }) {
  return <div className="portal-modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && tutup()}><section className="portal-modal" role="dialog" aria-modal="true"><h2>{title}</h2>{children}<button type="button" className="portal-modal-close" aria-label="Tutup" onClick={tutup}><X size={18} /></button></section></div>;
}
export function SearchInput({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return <label className="portal-search-input"><Search size={15} /><input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} /></label>;
}
export function SourceNote({ children }: { children?: ReactNode }) { return <p className="portal-source">Sumber acuan: <a href={SUMBER.url} target="_blank" rel="noreferrer">{SUMBER.nama}</a>, dibaca {SUMBER.dibaca}. {children ?? "Data dan transaksi di halaman ini berjalan lokal; bukan klaim sinkronisasi langsung."}</p>; }
export function useLocal<T>(kunci: string, awal: T) {
  const [v, setV] = useState<T>(() => { try { return JSON.parse(localStorage.getItem(kunci) ?? "null") ?? awal; } catch { return awal; } });
  useEffect(() => { try { localStorage.setItem(kunci, JSON.stringify(v)); } catch { /* */ } }, [kunci, v]);
  return [v, setV] as const;
}
export const tanggal = (iso: string) => new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Jakarta" }).format(new Date(iso));
export const unduh = (nama: string, isi: string, tipe = "text/plain") => {
  const url = URL.createObjectURL(new Blob([isi], { type: `${tipe};charset=utf-8` }));
  const a = document.createElement("a"); a.href = url; a.download = nama; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
};
