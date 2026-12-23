import { ArrowRight, Box, FileText, Users } from "lucide-react";
import { AGEN, LANTAI, ORANG, orangDiLantai } from "../../data";
import homeCards from "../../data/home_cards.json";
import { diMeja, statusDari, useAbsensi } from "../../lib/absensi";
import { useKerja } from "../../lib/kerja";
import { useIoT } from "../../lib/iot";
import { AKSES_KELAS, ASET, rupiah } from "../../components/data";
import { useMod } from "../../components/store";
import { Badge, Card, Kpi, Page, SourceNote, bukaHref } from "../../components/shell";
import { Pasar } from "../pasar/Pasar";
import { pergi } from "../../components/shell";
import { wa } from "../../components/utils";

export function Ringkas() {
  const catatan = useAbsensi((s) => s.catatan);
  const sekarang = useAbsensi((s) => s.sekarang);
  const kerja = useKerja();
  const iot = useIoT();
  const mod = useMod();
  const hadir = ORANG.filter((o) => diMeja(statusDari(catatan[o.id], sekarang))).length;
  const aktifAI = AGEN.filter((a) => diMeja(statusDari(catatan[a.id], sekarang))).length;
  const hadirLantai = orangDiLantai.map((l) => l.filter((o) => diMeja(statusDari(catatan[o.id], sekarang))).length);
  const asetKelas = AKSES_KELAS.map((k) => ({ ...k, n: ASET.filter((a) => a.kelas === k.kode).length }));
  const max = Math.max(...asetKelas.map((k) => k.n));
  return <Page title="Ringkasan Holding" sub="Satu pintu untuk denah, investasi, operasional, gerai, dan dokumen. Angka dibaca dari data modul aplikasi; status koneksi tidak diklaim live.">
    {/* Hero landing — port dari Home.jsx ekosistem lama */}
    <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 18, alignItems: "center", marginBottom: 18 }}>
      <div>
        <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: "0.14em", color: "#38bdf8", marginBottom: 6 }}>PT GIO910 HOLDING INVESTASI</div>
        <h1 style={{ fontSize: 30, fontWeight: 800, lineHeight: 1.2, margin: "0 0 10px" }}>Kantor AI &amp; Sistem Kerja Terpadu</h1>
        <p style={{ fontSize: 13.5, color: "var(--p-muted)", margin: "0 0 14px", maxWidth: 560 }}>
          Satu portal untuk denah gedung interaktif B1–Lt.7, struktur 17 posisi eksekutif, 18 agen AI,
          katalog 183 kategori aset, konsol keuangan RCOS, dan layanan publik gerai — seluruh kode dan
          database berada di bawah kendali Anda.
        </p>
        <div className="portal-actions">
          <button className="portal-btn primary" onClick={() => pergi("kantor")}>Buka Denah Kantor →</button>
          <button className="portal-btn" onClick={() => pergi("absen")}>Login &amp; Absensi</button>
        </div>
        <div className="portal-grid k3 portal-mt" style={{ maxWidth: 420 }}>
          {[["Posisi SDM", ORANG.length], ["Agen AI", AGEN.length], ["Entitas", 7]].map(([k, v]) => (
            <div key={String(k)} style={{ border: "1px solid var(--p-line)", background: "var(--p-card)", borderRadius: 10, padding: "8px 6px", textAlign: "center" }}>
              <div style={{ fontSize: 20, fontWeight: 800, color: "#7dd3fc" }}>{v}</div>
              <div style={{ fontSize: 10.5, color: "var(--p-muted)" }}>{k}</div>
            </div>
          ))}
        </div>
      </div>
      <div style={{ display: "grid", gap: 10 }}>
        <img src="assets/hero-aset-digital.jpg" alt="Ilustrasi aset digital GIO910" style={{ width: "100%", height: 150, objectFit: "cover", borderRadius: 12, border: "1px solid var(--p-line)" }} />
        <img src="assets/ilustrasi-web2-web3.jpg" alt="Ilustrasi ekosistem digital" style={{ width: "100%", height: 150, objectFit: "cover", borderRadius: 12, border: "1px solid var(--p-line)" }} />
      </div>
    </section>
    <Pasar />
    <div className="portal-grid k5 portal-mt">
      <Kpi label="Entitas hukum" value="7" sub="Holding + 6 unit usaha" onClick={() => pergi("inv")} />
      <Kpi label="Katalog aset" value="183" sub="14 kelas · A–N" onClick={() => pergi("aset")} />
      <Kpi label="Karyawan hadir" value={`${hadir}/${ORANG.length}`} sub={`${aktifAI}/${AGEN.length} agen AI aktif`} onClick={() => pergi("kantor")} />
      <Kpi label="Parkir B1" value={`${iot.parkir.filter((p) => p.plat).length}/${iot.parkir.length}`} sub={`${iot.kartu.filter((k) => k.jenis === "tamu" && k.aktif).length} tamu aktif`} onClick={() => pergi("kantor")} />
      <Kpi label="Tugas aktif" value={kerja.tugas.filter((t) => t.status !== "selesai" && t.status !== "dibatalkan").length} sub={`${mod.orders.length} order · ${mod.deals.length} deal`} onClick={() => pergi("tugas")} />
    </div>
    <div className="portal-grid k3 portal-mt">
      <Card title="Kehadiran per lantai" sub="Status denah yang sama dengan modul absensi" actions={<button className="portal-btn ghost" onClick={() => pergi("kantor")}>Buka denah</button>}>
        {LANTAI.map((l, i) => <div key={l.kode} className="portal-bar-row"><span>{l.kode === "B1" ? "B1" : `L${l.kode}`}</span><div className="portal-bar"><i style={{ width: `${l.meja ? hadirLantai[i] / l.meja * 100 : 0}%` }} /></div><b>{hadirLantai[i]}/{l.meja}</b></div>)}
      </Card>
      <Card title="Komposisi 183 kategori aset" sub="14 kelas instrumen · non-pialang" actions={<button className="portal-btn ghost" onClick={() => pergi("aset")}>Katalog</button>}>
        {asetKelas.map((k) => <div key={k.kode} className="portal-bar-row"><span title={k.nama}>{k.kode.replace("AS-", "")}</span><div className="portal-bar"><i style={{ width: `${k.n / max * 100}%`, background: "#38bdf8" }} /></div><b>{k.n}</b></div>)}
      </Card>
      <Card title="Akses cepat" sub="Modul yang saling terhubung">
        <div className="portal-quick">
          {([ ["aset", "Skrining 183 aset", Box], ["investasi", "Valuasi & komite", ArrowRight], ["gerai", "Katalog & keranjang", Box], ["pos", "Kasir & shift", Box], ["dokumen", "33 template dokumen", FileText], ["karir", "Pra-kualifikasi", Users] ] as const).map(([r, n, Ikon]) => <button key={n} type="button" onClick={() => pergi(r)}><Ikon size={16} /><span>{n}</span><ArrowRight size={14} /></button>)}
        </div>
      </Card>
    </div>
    <div className="portal-grid k2 portal-mt">
      <Card title="Status operasi" sub="Ringkasan data contoh dan aktivitas pengguna">
        <div className="portal-stat-row"><span>Entitas hukum</span><b>7 · HOLD + 6</b></div>
        <div className="portal-stat-row"><span>Standar akuntansi</span><b>51 COA · PSAK 65/71</b></div>
        <div className="portal-stat-row"><span>Mode domain</span><b>5 · .eth .biz.id .io .dao .gio910</b></div>
        <div className="portal-stat-row"><span>Sensor online</span><b>{iot.sensor.filter((s) => s.online).length}/{iot.sensor.length}</b></div>
        <div className="portal-stat-row"><span>Stok perlu isi</span><b>{iot.produk.filter((p) => p.kanal !== "dropbox" && p.stok <= p.minimum).length} SKU</b></div>
        <div className="portal-stat-row"><span>Pengumuman aktif</span><b>{kerja.pengumuman.filter((p) => !p.arsip).length}</b></div>
        <div className="portal-stat-row"><span>Penjualan tercatat</span><b>{rupiah(mod.orders.filter((o) => o.status === "Lunas").reduce((n, o) => n + o.total, 0))}</b></div>
      </Card>
      <Card title="Kanal resmi & pasar" sub="Tautan eksternal, bukan feed harga live">
        <p className="portal-note">Portal menampilkan USD/IDR, BTC, Emas, dan IHSG. Aplikasi ini tidak mengambil feed; halaman Analisa dapat dipakai untuk mencatat harga manual.</p>
        <div className="portal-pill-list portal-mt">
          <a className="portal-btn" href={wa} target="_blank" rel="noreferrer">WhatsApp resmi</a>
          <a className="portal-btn ghost" href="https://vt.tiktok.com/@slametsugiono910.myid" target="_blank" rel="noreferrer">TikTok</a>
          <a className="portal-btn ghost" href="https://maps.app.goo.gl/VSkBEYvRMTRcWDJo7" target="_blank" rel="noreferrer">Google Maps</a>
        </div>
        <div className="portal-stat-row portal-mt"><span>Berita & analisis pasar</span><button className="portal-btn" onClick={() => pergi("analisa")}>Buka Analisa</button></div>
        <div className="portal-stat-row"><span>Indikator grup & waktu pemeriksaan</span><button className="portal-btn" onClick={() => pergi("ekosistem")}>Ekosistem</button></div>
      </Card>
    </div>
    {/* Direktori Pusat Layanan — 13 kanal dari Home.jsx ekosistem lama */}
    <section className="portal-mt">
      <div className="portal-section-title" style={{ fontSize: 17, fontWeight: 700, color: "var(--p-text)" }}>Direktori Pusat Layanan</div>
      <p style={{ fontSize: 12.5, color: "var(--p-muted)", margin: "0 0 10px" }}>13 kanal utama ekosistem — semuanya menjadi halaman internal.</p>
      <div className="portal-card-grid">
        {homeCards.map((c) => (
          <button key={c.href + c.title} type="button" className="portal-mini-card" onClick={() => bukaHref(c.href)} style={{ textAlign: "left" }}>
            <div className="portal-flex portal-between">
              <span style={{ fontSize: 22 }}>{c.icon}</span>
              <Badge tone="info">{c.badge}</Badge>
            </div>
            <h3 className="portal-mt" style={{ fontSize: 13.5 }}>{c.title}</h3>
            <p style={{ fontSize: 12 }}>{c.desc}</p>
          </button>
        ))}
      </div>
    </section>
    {/* Banner Mode Publik Zero-Trust — port dari Home.jsx lama */}
    <section style={{ marginTop: 16, border: "1px solid var(--p-line)", borderRadius: 12, padding: "14px 16px", background: "linear-gradient(90deg, #0a1224, #0e1a33)", display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center", justifyContent: "space-between" }}>
      <div>
        <b style={{ fontSize: 13.5, display: "block", marginBottom: 4 }}>GIO910 Holding OS · Mode Publik Zero-Trust</b>
        <span style={{ fontSize: 12, color: "var(--p-muted)", maxWidth: 640, display: "block" }}>
          Denah arsitektur GIO910 Gedung Baru Lt.6, 7 entitas hukum, 51 COA PSAK 65/71, dan katalog 183 kategori aset
          tersedia untuk tinjauan publik. Data kehadiran SDM, aliran peristiwa CDC realtime, alur kerja agen AI,
          dan konsol keuangan internal terkunci hingga verifikasi.
        </span>
      </div>
      <div className="portal-actions">
        <Badge tone="ok">29/29 FORCE RLS</Badge>
        <Badge>bhgaryezfehvfrhzlgaa</Badge>
      </div>
    </section>
    <SourceNote>Katalog aset dan dokumen diimpor dari halaman publik. Data absensi, parkir, stok, dan transaksi tetap bersifat lokal/contoh.</SourceNote>
  </Page>;
}
