import { useState } from "react";
import { Copy, ExternalLink, Gavel, Minus, Plus, Trash2 } from "lucide-react";
import { ORANG } from "../../data";
import { PRODUK, rupiah, type ProdukGerai } from "../../components/data";
import storeProduk from "../../data/store-produk.json";
import storePolicy from "../../data/store-policy.json";
import { useIoT } from "../../lib/iot";
import { useSesi } from "../../lib/sesi";
import { useMod, type Order } from "../../components/store";
import { Badge, Card, Empty, Field, Kpi, Modal, Page, SearchInput, SourceNote, Tabs, pergi, unduh, useLocal } from "../../components/shell";
import { salin } from "../../components/utils";

/** Data lengkap dari /api/store/home (snapshot jujur): deskripsi + spesifikasi + foto. */
type ProdukStore = {
  sku: string; name?: string; description?: string; specifications?: Record<string, unknown>;
  price?: number; product_type?: string; category?: string; subcategory?: string;
  images?: string[]; stock_quantity?: number; unit?: string; employee_discount_pct?: number;
  trust_profile?: Record<string, unknown>; seo_description?: string;
};
const STORE: Record<string, ProdukStore> = Object.fromEntries((storeProduk as ProdukStore[]).map((p) => [p.sku, p]));

/** Thumb galeri dengan cadangan: URL mati → inisial SKU (bukan ikon rusak). */
function FotoThumb({ url, alt, sku }: { url: string; alt: string; sku: string }) {
  const [mati, setMati] = useState(false);
  if (mati) {
    return (
      <div style={{ height: 72, borderRadius: 6, border: "1px solid var(--p-line)", background: "#0f1d32", display: "grid", placeItems: "center", fontSize: 11, fontWeight: 700, color: "#7dd3fc" }}>
        {sku.split("-")[0].slice(0, 6)}
      </div>
    );
  }
  return (
    <a href={url} target="_blank" rel="noreferrer" title="Buka foto penuh">
      <img src={url} alt={alt} loading="lazy" onError={() => setMati(true)} style={{ width: "100%", height: 72, objectFit: "cover", borderRadius: 6, border: "1px solid var(--p-line)", display: "block" }} />
    </a>
  );
}

type Baris = { sku: string; qty: number };
const kategori: [string, string][] = [["", "Semua"], ["fisik", "Fisik"], ["digital", "Digital"], ["jasa", "Jasa"], ["affiliate", "Affiliate"], ["vending", "Vending"], ["mitra", "Mitra"]];
const barisProduk = (cart: Baris[]) => cart.map((b) => ({ ...b, p: PRODUK.find((p) => p.sku === b.sku)! })).filter((b) => b.p);
const total = (cart: Baris[]) => barisProduk(cart).reduce((n, b) => n + (b.p.harga ?? 0) * b.qty, 0);
const struk = (o: Order) => `GIO910 - GERAI INOVASI OLAHAN\n${o.no} · ${new Date(o.dibuat).toLocaleString("id-ID")}\n${o.channel} · ${o.metode}\n${"-".repeat(34)}\n${o.items.map((i) => `${i.nama}\n  ${i.qty} x ${rupiah(i.harga)} = ${rupiah(i.qty * i.harga)}`).join("\n")}\n${"-".repeat(34)}\nSubtotal ${rupiah(o.subtotal)}\nDiskon ${rupiah(o.diskon)}\nTOTAL ${rupiah(o.total)}\nStatus ${o.status}\n`;

const lokalGambar = (url: string) => url.replace(/^https?:\/\/(?:gio910\.biz\.id|gio910-biz\.vercel\.app)\//, "/aset/");
function kandidatGambar(p: ProdukGerai): string[] {
  return [...new Set([
    p.gambar ? lokalGambar(p.gambar) : "",
    `gerai-img17/${p.sku}.webp`,
    `foto20/${p.sku}.webp`,
    `pak21/${p.sku}.webp`,
    `produk/${p.sku}.jpg`,
    `produk19/${p.sku}.jpeg`,
  ].filter(Boolean))];
}
/** Gambar produk asli (foto versi asli) dengan rantai cadangan huruf bila berkas tiada. */
function GambarProduk({ p, besar = false, mini = false }: { p: ProdukGerai; besar?: boolean; mini?: boolean }) {
  const [i, setI] = useState(0);
  const k = kandidatGambar(p);
  if (i >= k.length) {
    if (mini) return null;
    return <div className={"portal-product-art" + (besar ? " besar" : "")}><span>{p.sku.split("-")[0].slice(0, 4)}</span></div>;
  }
  if (mini) return <img src={k[i]} alt="" onError={() => setI(i + 1)} style={{ width: 34, height: 34, flex: "none", objectFit: "cover", borderRadius: 5, border: "1px solid var(--p-line)" }} />;
  return (
    <div className={"portal-product-art" + (besar ? " besar" : "")} style={{ padding: 0, overflow: "hidden" }}>
      <img src={k[i]} alt={p.nama} onError={() => setI(i + 1)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
    </div>
  );
}

const ARTIKEL_WP = [
  ["2026-12-19", "Layanan Terpadu Satu Pintu", "Memudahkan seluruh unit bisnis memperoleh bantuan teknis, pengadaan, dan administrasi tanpa berpindah-pindah kanal.", "https://gio910gerai.wordpress.com/"],
  ["2026-12-19", "Kebijakan Penggunaan TI yang Jelas", "Menetapkan aturan pemakaian perangkat, akun SSO, dan klasifikasi kerahasiaan data agar aman dan produktif.", "https://gio910gerai.wordpress.com/"],
  ["2026-12-19", "Evaluasi Kinerja Sistem Berkelanjutan", "Pemantauan SLA mesin, sensor IoT, dan umpan balik pelanggan sebagai dasar peningkatan layanan.", "https://gio910gerai.wordpress.com/"],
  ["2026-12-19", "Pelatihan Literasi Digital Karyawan", "Meningkatkan kecakapan 183 personel menggunakan alat digital, AI pendamping, dan keamanan siber.", "https://gio910gerai.wordpress.com/"],
  ["2026-12-19", "Arsip Digital Terpadu", "Penataan dokumen D-00..D-32 dan bukti transaksi agar mudah ditelusuri serta hemat ruang.", "https://gio910gerai.wordpress.com/"],
] as const;

const FNB_ASLI: [string, string, string, string][] = [
  ["POS-FNB-TRK", "Turkish Coffee", "Minuman", "Kopi bubuk halus diseduh ala Turki dan disajikan bersama ampasnya."],
  ["POS-FNB-AME", "Iced Americano", "Minuman", "Espresso dengan air dingin dan es batu."],
  ["POS-FNB-CLD", "Cold Brew", "Minuman", "Kopi yang diekstrak perlahan dengan air dingin, bukan espresso."],
  ["POS-FNB-MTC", "Creamy Matcha", "Minuman", "Matcha dengan susu bertekstur lembut. Disajikan dingin."],
  ["POS-FNB-SOS", "Teh Botol Sosro", "Minuman", "Teh siap minum dalam botol. Periksa ukuran pada kemasan."],
  ["POS-FNB-AQU", "AQUA 600 ml", "Minuman", "Air mineral dalam botol 600 ml. Tutup matcha tidak termasuk."],
  ["POS-FNB-KTS", "Ketan Susu", "Makanan", "Ketan santan dengan taburan gula pasir dan susu."],
  ["POS-FNB-RTB", "Roti Bakar", "Makanan", "Roti bakar isi selai cokelat dan keju."],
  ["POS-FNB-IBG", "Indomie Bangladesh", "Makanan", "Mi instan goreng gaya Bangladesh dengan telur."],
  ["POS-FNB-SAT", "Sate Angkringan", "Makanan", "Sate ayam/ambal ala angkringan dengan bumbu kacang."],
  ["POS-FNB-BAY", "Bubur Ayam", "Makanan", "Bubur nasi gurih dengan suwiran ayam."],
];

const GALERI_ASLI: string[] = [
  "gerai-img17/GER-AFO-001.webp", "gerai-img17/GER-AFO-002.webp",
  "gerai-img17/GER-AFP-001.webp", "gerai-img17/GER-AFP-002.webp", "gerai-img17/GER-AFP-003.webp",
  "gerai-img17/GER-DIG-001.webp", "gerai-img17/GER-DIG-002.webp", "gerai-img17/GER-DIG-003.webp",
  "gerai-img17/GER-FIS-003.webp", "gerai-img17/GER-JAS-001.webp", "gerai-img17/GER-JAS-002.webp",
  "gerai-img17/GIO910-BK-001.webp", "gerai-img17/GIO910-EB-001.webp",
  "gerai-img17/GIO910-PRO-M.webp", "gerai-img17/GIO910-PRO-Y.webp",
  "gerai-img17/GIO910-ZM-1H.webp", "gerai-img17/GIO910-ZM-2H.webp", "gerai-img17/GIO910-ZM-6H.webp",
  "gerai-img17/VM-BAY.webp", "gerai-img17/VM-IBG.webp", "gerai-img17/VM-IOT-3.webp",
  "gerai-img17/VM-KTS.webp", "gerai-img17/VM-RTB.webp", "gerai-img17/VM-SAT.webp", "gerai-img17/VM-WIFI.webp",
  "foto20/VM-AQUA.webp", "foto20/VM-CHG.webp",
];

export function Gerai() {
  const m = useMod();
  const iot = useIoT();
  const sesi = useSesi((s) => s.sesi);
  const [cart, setCart] = useLocal<Baris[]>("gio-gerai-cart", []);
  const [cari, setCari] = useState("");
  const [jenis, setJenis] = useState("");
  const [diskon, setDiskon] = useState(0);
  const [metode, setMetode] = useState("Transfer");
  const [pembeli, setPembeli] = useState("");
  const [detail, setDetail] = useState<ProdukGerai | null>(null);
  const [tab, setTab] = useState<"beranda" | "katalog" | "vending" | "member" | "affiliate" | "pesanan">("katalog");
  const [kodeRef, setKodeRef] = useState(() => sesi?.id ?? "GIO910-MITRA");
  const [iklan, setIklan] = useLocal<{ usaha: string; durasi: number; radiusKm: number }[]>("gio-gerai-iklan", []);
  const [fIklan, setFIklan] = useState({ usaha: "", durasi: 7 });

  const hasil = PRODUK.filter((p) => (!jenis || p.jenis === jenis) && `${p.nama} ${p.sku} ${p.keterangan}`.toLowerCase().includes(cari.toLowerCase()));
  const subtotal = total(cart);
  const grand = Math.max(0, subtotal - diskon);
  const tambah = (sku: string, n = 1) => setCart((c) => { const q = c.find((x) => x.sku === sku); return q ? c.map((x) => x.sku === sku ? { ...x, qty: Math.max(1, x.qty + n) } : x) : [...c, { sku, qty: n }]; });
  const checkout = () => {
    if (!cart.length || !pembeli.trim()) return;
    const items = barisProduk(cart).map((b) => ({ sku: b.sku, nama: b.p.nama, qty: b.qty, harga: b.p.harga ?? 0 }));
    const o = m.tambahOrder({ no: `GR-${Date.now().toString().slice(-8)}`, items, subtotal, diskon, total: grand, metode: `${metode} · ${pembeli}`, channel: "Gerai" });
    setCart([]); setDiskon(0); setPembeli("");
    unduh(`${o.no}.txt`, struk(o));
  };

  return (
    <Page
      title="Gerai Online GIO910 · PT Gerai Inovasi Olahan"
      sub="Ekosistem niaga 6-pilar: Artikel WordPress, Katalog 22 Produk, Mesin Vending & Dropbox PUDO, Membership & Kredit Karyawan, Affiliate 2-Arah (12%–20%), serta Iklan Layar Rp99.000/7 hari."
      actions={
        <div className="portal-actions">
          <button type="button" className="portal-btn" onClick={() => pergi("vending")}>🤖 Halaman Vending &amp; Matcha</button>
          <button type="button" className="portal-btn primary" onClick={() => pergi("pos")}>🧾 Kasir Multi-POS</button>
        </div>
      }
    >
      <div className="portal-grid k4">
        <Kpi label="Katalog Online" value="22 Produk" sub="Fisik · Digital · Jasa · Affiliate" />
        <Kpi label="Keranjang Aktif" value={cart.reduce((n, b) => n + b.qty, 0)} sub={rupiah(subtotal)} />
        <Kpi label="Plafon Kredit SDM" value={rupiah(m.params.plafon)} sub={`Tenor maks. ${m.params.tenor} bln (${ORANG.length} SDM)`} />
        <Kpi label="Total GMV Lokal" value={rupiah(m.orders.filter((o) => o.status === "Lunas").reduce((n, o) => n + o.total, 0))} sub={`${m.orders.length} pesanan`} />
      </div>

      <div className="portal-mt">
        <Tabs
          tabs={[
            ["beranda", "🏠 1 · Beranda & Artikel WordPress"],
            ["katalog", "🛒 2 · Online Store (22)"],
            ["vending", "🤖 3 · Vending & Dropbox PUDO"],
            ["member", "⭐ 4 · Membership & Kredit SDM"],
            ["affiliate", "🤝 5 · Affiliate 2-Arah & Iklan"],
            ["pesanan", `📦 6 · Pesanan Saya (${m.orders.length})`],
          ]}
          aktif={tab}
          pilih={setTab}
        />
      </div>

      {tab === "beranda" && (
        <div>
          <div className="portal-grid k2">
            <img src="media32.jpg" alt="Gerai GIO910" style={{ width: "100%", height: 150, objectFit: "cover", borderRadius: 10, border: "1px solid var(--p-line)" }} />
            <img src="assets/banner-gio910-olahan.jpg" alt="Banner produk olahan GIO910" style={{ width: "100%", height: 150, objectFit: "cover", borderRadius: 10, border: "1px solid var(--p-line)" }} />
          </div>
          <Card title="📰 Artikel & Publikasi Resmi Gerai · WordPress" sub="gio910gerai.wordpress.com">
            <div className="portal-card-grid">
              {ARTIKEL_WP.map(([tgl, judul, ringkas, url]) => (
                <a key={judul} href={url} target="_blank" rel="noreferrer" className="portal-mini-card">
                  <div className="portal-flex portal-between"><Badge tone="info">WordPress · {tgl}</Badge><ExternalLink size={13} /></div>
                  <h3 className="portal-mt">{judul}</h3>
                  <p>{ringkas}</p>
                </a>
              ))}
            </div>
          </Card>
          <Card title="🔥 Pilihan Unggulan & Pratinjau Gratis" className="portal-mt">
            <div className="portal-actions">
              <button type="button" className="portal-btn primary" onClick={() => setTab("katalog")}>Buka Katalog Lengkap 22 Produk →</button>
              <a className="portal-btn ok" href="https://gio910-game.vercel.app/" target="_blank" rel="noreferrer">▶ Preview Game Ruang Pasar (Gratis) ↗</a>
              <button type="button" className="portal-btn" onClick={() => pergi("karir")}>🎯 Karir &amp; Rotasi Divisi GIO910 →</button>
            </div>
          </Card>
          <Card title="📷 Galeri Foto Asli Gerai" sub={`${GALERI_ASLI.length} foto aset versi asli — klik untuk memperbesar`} className="portal-mt">
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(118px, 1fr))", gap: 8 }}>
              {GALERI_ASLI.map((g) => (
                <a key={g} href={g} target="_blank" rel="noreferrer" title={g.split("/").pop()}>
                  <img src={g} alt="" loading="lazy" style={{ width: "100%", height: 84, objectFit: "cover", borderRadius: 6, border: "1px solid var(--p-line)", display: "block" }} />
                </a>
              ))}
            </div>
          </Card>
        </div>
      )}

      {tab === "katalog" && (
        <div className="portal-grid k3">
          <div style={{ gridColumn: "span 2" }}>
            <Card title="Katalog Lengkap Gerai" sub={`${hasil.length} produk ditampilkan`}>
              <div className="portal-actions" style={{ marginBottom: 8 }}>
                <button className="portal-btn" onClick={() => pergi("lelang")}><Gavel size={14} /> 🔨 Lelang produk fisik — penawaran terbuka</button>
              </div>
              <div className="portal-toolbar">
                <SearchInput value={cari} onChange={setCari} placeholder="Cari e-book, buku cetak, Zoom, workstation, matcha, Freename…" />
                <select className="portal-select" style={{ width: 140 }} value={jenis} onChange={(e) => setJenis(e.target.value)}>
                  {kategori.map(([k, n]) => <option key={k} value={k}>{n}</option>)}
                </select>
              </div>
              <div className="portal-product-grid">
                {hasil.map((p) => (
                  <article key={p.sku} className="portal-product">
                    <GambarProduk p={p} />
                    <div>
                      <Badge tone={p.jenis === "mitra" ? "warn" : p.jenis === "digital" ? "info" : "ok"}>{p.jenis}</Badge>
                      <h3>{p.nama}</h3>
                      <p>{p.keterangan}</p>
                      <div className="portal-product-foot">
                        <b>{p.harga == null ? "Harga di mitra" : rupiah(p.harga)}</b>
                        <span>{p.stok == null ? "Selalu tersedia" : `Stok ${p.stok}`}</span>
                      </div>
                      <div className="portal-actions" style={{ marginTop: 6 }}>
                        <button className="portal-btn" onClick={() => setDetail(p)}>Detail</button>
                        {p.jenis !== "mitra" && <button className="portal-btn primary" onClick={() => tambah(p.sku)}>+ Keranjang</button>}
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </Card>
          </div>
          <Card title="Keranjang & Checkout" sub={pembeli ? `Pembeli: ${pembeli}` : "Isi nama pembeli"}>
            {barisProduk(cart).map((b) => (
              <div key={b.sku} className="portal-cart-row">
                <span><b>{b.p.nama}</b><small>{rupiah(b.p.harga ?? 0)}</small></span>
                <div>
                  <button onClick={() => tambah(b.sku, -1)}><Minus size={13} /></button>
                  <b>{b.qty}</b>
                  <button onClick={() => tambah(b.sku, 1)}><Plus size={13} /></button>
                  <button onClick={() => setCart((c) => c.filter((x) => x.sku !== b.sku))}><Trash2 size={13} /></button>
                </div>
              </div>
            ))}
            {!cart.length && <Empty>Keranjang kosong. Pilih produk dari katalog.</Empty>}
            <Field label="Nama pembeli"><input className="portal-input" value={pembeli} onChange={(e) => setPembeli(e.target.value)} /></Field>
            <div className="portal-form-row portal-mt">
              <Field label="Diskon (Rp)"><input className="portal-input" type="number" value={diskon} onChange={(e) => setDiskon(+e.target.value)} /></Field>
              <Field label="Pembayaran">
                <select className="portal-select" value={metode} onChange={(e) => setMetode(e.target.value)}>
                  <option>Transfer</option><option>QRIS</option><option>Tunai</option><option>Kredit karyawan</option>
                </select>
              </Field>
            </div>
            <div className="portal-stat-row portal-mt"><span>Subtotal</span><b>{rupiah(subtotal)}</b></div>
            <div className="portal-stat-row"><span>Total</span><b>{rupiah(grand)}</b></div>
            <button className="portal-btn primary portal-w-full portal-mt" disabled={!cart.length || !pembeli.trim()} onClick={checkout}>
              Checkout &amp; Unduh Struk
            </button>
          </Card>
        </div>
      )}

      {tab === "vending" && (
        <Card title="Stok Mesin Vending & Smart Dropbox PUDO" sub="Hanya layanan asli vending.html: AQUA botol, Tutup matcha, Voucher Wi-Fi, Loker charging · simulasi stok sensor Lantai 1">
          <div className="portal-grid k2">
            <div>
              {iot.produk.filter((p) => p.kanal === "vending" || p.kanal === "dropbox").map((p) => (
                <div key={p.id} className="portal-stat-row">
                  <span><b>{p.id} · {p.nama}</b> ({p.kanal})</span>
                  <span>{p.stok}/{p.kapasitas} {p.satuan} · {p.harga ? rupiah(p.harga) : "Harga di mesin"}</span>
                </div>
              ))}
            </div>
            <div>
              <p className="portal-note">
                Untuk pemesanan online Tutup Botol Matcha Twizo berkode rahasia 48 karakter, voucher Wi-Fi lokasi, atau pengajuan lahan mesin mandiri, buka halaman khusus Vending.
              </p>
              <div className="portal-actions portal-mt">
                <button type="button" className="portal-btn primary" onClick={() => pergi("vending")}>Buka Halaman Vending &amp; Kode 48 Karakter →</button>
                <button type="button" className="portal-btn" onClick={() => { iot.fokusStok("VM-AQUA"); pergi("kantor"); }}>Lihat Mesin di Denah 3D →</button>
              </div>
            </div>
          </div>
        </Card>
      )}

      {tab === "member" && (
        <div className="portal-grid k2">
          <Card title="Tier Membership Pelanggan & Diskon Paket ZIP 30%">
            {[
              ["Member Reguler", "Gratis", "Akses katalog publik, pelacakan pesanan, dan promo lokal 1 km."],
              ["Member Buku & Analisa Pro", "Rp 99.000 / bln", "Akses baca 35 bab e-book, 20 skrip konfigurasi, dan radar simulasi pasar."],
              ["Mitra Bisnis Web2 & Web3", "Diskon ZIP 30%", "Potongan paket lisensi Copy Hub & konsultasi arsitektur domain."],
            ].map(([nama, harga, ket]) => (
              <div key={nama} className="portal-deal">
                <div className="portal-flex portal-between"><b>{nama}</b><Badge tone="ok">{harga}</Badge></div>
                <p className="portal-muted" style={{ marginTop: 4 }}>{ket}</p>
              </div>
            ))}
          </Card>
          <Card title="Fasilitas Kredit Karyawan Terverifikasi (183 SDM)">
            <div className="portal-stat-row"><span>Akun SSO Aktif</span><b>{sesi ? `${sesi.nama} (${sesi.id})` : "Belum login"}</b></div>
            <div className="portal-stat-row"><span>Plafon Maksimum (Parameter 1-Pintu)</span><b>{rupiah(m.params.plafon)}</b></div>
            <div className="portal-stat-row"><span>Tenor Cicilan Potong Payroll</span><b>Maks. {m.params.tenor} bulan</b></div>
            <p className="portal-note portal-mt">Plafon kredit karyawan mengikuti kebijakan Pusat Parameter 1-Pintu dan wajib berstatus e-KYC terverifikasi.</p>
          </Card>
        </div>
      )}

      {tab === "affiliate" && (
        <div className="portal-grid k2">
          <Card title="Program Affiliate 2-Arah (Komisi 12% & 20%)">
            <Field label="Kode Referral Anda"><input className="portal-input" value={kodeRef} onChange={(e) => setKodeRef(e.target.value)} /></Field>
            <div className="portal-mt">
              {[
                ["GER-AFO-001", "Paket Kemitraan Produk Olahan", 890000, 12],
                ["GER-AFO-002", "Akademi Trading & Portofolio Risiko IPS", 1490000, 20],
              ].map(([sku, nama, hrg, pct]) => {
                const link = `https://gio910-biz.vercel.app/gerai.html?sku=${sku}&ref=${encodeURIComponent(kodeRef)}`;
                return (
                  <div key={sku as string} className="portal-deal">
                    <div className="portal-flex portal-between"><b>{nama}</b><Badge tone="ok">Komisi {pct}% ({rupiah(Number(hrg) * Number(pct) / 100)})</Badge></div>
                    <div className="portal-mono" style={{ fontSize: 10.5, color: "var(--p-muted)", marginTop: 4, wordBreak: "break-all" }}>{link}</div>
                    <button type="button" className="portal-btn portal-mt" onClick={() => salin(link)}><Copy size={12} /> Salin Link Referral</button>
                  </div>
                );
              })}
            </div>
          </Card>

          <Card title="GIO910 Media · Pasang Iklan Layar & Promo Lokal 1 km" sub="Mulai Rp 99.000 / 7 hari · Satu layar + bonus promo radius 1 km">
            <div className="portal-form">
              <Field label="Nama Usaha / Promo"><input className="portal-input" value={fIklan.usaha} onChange={(e) => setFIklan({ ...fIklan, usaha: e.target.value })} placeholder="Contoh: Kopi Susu Tetangga Diskon 20%" /></Field>
              <Field label="Durasi Tayang (kelipatan 7 hari)"><input className="portal-input" type="number" step={7} min={7} value={fIklan.durasi} onChange={(e) => setFIklan({ ...fIklan, durasi: +e.target.value })} /></Field>
              <div className="portal-stat-row"><span>Estimasi Tarif</span><b>{rupiah(Math.ceil(Math.max(7, fIklan.durasi) / 7) * 99000)}</b></div>
              <button
                type="button"
                className="portal-btn primary"
                onClick={() => {
                  if (!fIklan.usaha.trim()) return;
                  setIklan([{ usaha: fIklan.usaha, durasi: fIklan.durasi, radiusKm: 1 }, ...iklan]);
                  setFIklan({ usaha: "", durasi: 7 });
                }}
              >
                Ajukan Slot Iklan Layar
              </button>
              {iklan.map((ik, idx) => (
                <div key={idx} className="portal-stat-row"><span><b>{ik.usaha}</b> ({ik.durasi} hari)</span><Badge tone="info">Radius {ik.radiusKm} km</Badge></div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {tab === "pesanan" && (
        <Card title="Riwayat Pesanan & Akses Pembelian">
          <div className="portal-table-wrap">
            <table className="portal-table">
              <thead><tr><th>No</th><th>Pembeli / Metode</th><th>Item</th><th className="num">Total</th><th>Status</th><th></th></tr></thead>
              <tbody>
                {m.orders.map((o) => (
                  <tr key={o.id}>
                    <td className="portal-mono">{o.no}</td>
                    <td>{o.metode}<small style={{ display: "block" }}>{new Date(o.dibuat).toLocaleString("id-ID")}</small></td>
                    <td>{o.items.reduce((n, i) => n + i.qty, 0)} item</td>
                    <td className="num">{rupiah(o.total)}</td>
                    <td><Badge tone={o.status === "Lunas" ? "ok" : "danger"}>{o.status}</Badge></td>
                    <td>
                      <div className="portal-actions">
                        <button className="portal-btn" onClick={() => unduh(`${o.no}.txt`, struk(o))}>Struk</button>
                        {o.status === "Lunas" && <button className="portal-btn danger" onClick={() => m.voidOrder(o.id)}>Void</button>}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!m.orders.length && <Empty>Belum ada pesanan tercatat.</Empty>}
          </div>
        </Card>
      )}

      {detail && (
        <Modal title={detail.nama} tutup={() => setDetail(null)}>
          {(() => {
            const s = STORE[detail.sku];
            // Semua foto diarahkan ke path lokal (gio910.biz.id diblokir pendaftar; file ada di deploy/)
            const foto = [...new Set([...(s?.images ?? []).map(lokalGambar), ...kandidatGambar(detail)])]
              .filter((f) => !f.startsWith("http") || f.includes("gio910-biz.vercel.app"))
              .slice(0, 6);
            const spec = Object.entries(s?.specifications ?? {});
            const diskon = s?.employee_discount_pct;
            const ppn = (storePolicy as { tax_payment_policy?: { ppn_rate_pct?: number; pkp_legal_note?: string; payment_methods?: string[] } }).tax_payment_policy;
            return (
              <div>
                {foto.length > 0 && (
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(96px, 1fr))", gap: 6, marginBottom: 10 }}>
                    {foto.map((g, i) => <FotoThumb key={g + i} url={g} alt={`${detail.nama} ${i + 1}`} sku={detail.sku} />)}
                  </div>
                )}
                <div className="portal-actions" style={{ marginBottom: 6 }}>
                  <Badge tone={detail.jenis === "mitra" ? "warn" : detail.jenis === "digital" ? "info" : "ok"}>{detail.jenis}</Badge>
                  <Badge tone="info">{s?.category ?? "Gerai"}</Badge>
                  {s?.subcategory && <Badge>{s.subcategory}</Badge>}
                </div>
                <p style={{ fontSize: 13, lineHeight: 1.6 }}>{s?.description ?? detail.keterangan}</p>
                <div className="portal-stat-row"><span>SKU</span><b>{detail.sku}</b></div>
                <div className="portal-stat-row"><span>Harga</span><b>{detail.harga == null ? "Di situs mitra" : rupiah(detail.harga)}{s?.unit ? ` / ${s.unit}` : ""}</b></div>
                <div className="portal-stat-row"><span>Jenis</span><b>{detail.jenis}</b></div>
                {diskon != null && diskon > 0 && <div className="portal-stat-row"><span>Diskon karyawan</span><b style={{ color: "var(--p-green)" }}>{diskon}%</b></div>}
                {ppn && (
                  <div className="portal-stat-row">
                    <span>Pajak &amp; pembayaran</span>
                    <b style={{ fontSize: 11.5 }}>
                      PPN {ppn.ppn_rate_pct ?? 0}%{ppn.payment_methods ? ` · ${ppn.payment_methods.join(" / ").toUpperCase()}` : ""}
                    </b>
                  </div>
                )}
                {ppn?.pkp_legal_note && <p className="portal-note" style={{ marginTop: 4 }}>{ppn.pkp_legal_note}</p>}
                {spec.length > 0 && (
                  <>
                    <div className="portal-section-title">Spesifikasi &amp; fitur</div>
                    <div className="portal-table-wrap">
                      <table className="portal-table">
                        <tbody>
                          {spec.map(([k, v]) => (
                            <tr key={k}>
                              <td style={{ color: "var(--p-muted)", width: "38%" }}>{k.replace(/_/g, " ")}</td>
                              <td>{typeof v === "object" ? JSON.stringify(v) : String(v)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </>
                )}
                {detail.jenis === "mitra" ? (
                  <p className="portal-note portal-mt">Produk ini adalah rujukan mitra eksternal; periksa harga dan garansi langsung di situs penyedia.</p>
                ) : (
                  <button className="portal-btn primary portal-mt" onClick={() => { tambah(detail.sku); setDetail(null); }}>Tambahkan ke keranjang</button>
                )}
                <div className="portal-actions portal-mt">
                  <button className="portal-btn" onClick={() => pergi("lelang")}><Gavel size={14} /> Lelang produk fisik</button>
                  <button className="portal-btn ghost" onClick={() => { setTab("pesanan"); setDetail(null); }}>Cek pesanan saya</button>
                </div>
              </div>
            );
          })()}
        </Modal>
      )}
      <SourceNote>Seluruh 6 tab ekosistem Gerai Online (Artikel, Store, Vending/PUDO, Membership/Kredit, Affiliate/Iklan, dan Pesanan) diterapkan lengkap.</SourceNote>
    </Page>
  );
}

export function POS() {
  const m = useMod();
  const [cart, setCart] = useLocal<Baris[]>("gio-pos-cart", []);
  const [form, setForm] = useState({ outlet: "Gerai GIO910 · Pusat", mode: "Ritel", kasir: "Kasir 1", awal: 200000 });
  const [tunai, setTunai] = useState(0);
  const [tutup, setTutup] = useState(false);
  const [akhir, setAkhir] = useState(0);
  const subtotal = total(cart);
  const grand = subtotal;
  const orderShift = m.orders.filter((o) => o.channel === "POS" && o.status === "Lunas" && m.shift && new Date(o.dibuat) >= new Date(m.shift.mulai));
  const expected = (m.shift?.awal ?? 0) + orderShift.reduce((n, o) => n + o.total, 0);
  const tambah = (sku: string, n = 1) => setCart((c) => { const q = c.find((x) => x.sku === sku); return q ? c.map((x) => x.sku === sku ? { ...x, qty: Math.max(1, x.qty + n) } : x) : [...c, { sku, qty: n }]; });
  const bayar = () => {
    if (!m.shift || !cart.length || tunai < grand) return;
    const items = barisProduk(cart).map((b) => ({ sku: b.sku, nama: b.p.nama, qty: b.qty, harga: b.p.harga ?? 0 }));
    const o = m.tambahOrder({ no: `POS-${Date.now().toString().slice(-8)}`, items, subtotal, diskon: 0, total: grand, metode: `Tunai · kembali ${rupiah(tunai - grand)}`, channel: "POS" });
    m.tambahJurnal({ tanggal: new Date().toISOString().slice(0, 10), ref: o.no, ket: `Penjualan POS ${m.shift.outlet}`, dr: "1101", cr: "4101", jumlah: grand });
    setCart([]); setTunai(0);
    unduh(`${o.no}.txt`, struk(o));
  };
  return (
    <Page title="Multi-Outlet POS (4 Mode · Shift · Auto-GL)" sub="Terminal Ritel, F&B (Meja & Split-Pay), Jasa/Booking, dan Grosir/B2B dengan Shift Kasir, Struk 80mm, Void, Z-Report, serta jurnal otomatis ke akun 1101/4101." actions={m.shift ? <Badge tone="ok">Shift berjalan · {m.shift.mode}</Badge> : <Badge tone="warn">Shift tertutup</Badge>}>
      {!m.shift && (
        <>
          <Card title="Buka Shift Kasir">
            <div className="portal-form-row">
              <Field label="Outlet"><select className="portal-select" value={form.outlet} onChange={(e) => setForm({ ...form, outlet: e.target.value })}><option>Gerai GIO910 · Pusat</option><option>Gerai Lantai 1 · Gedung Baru</option><option>Vending &amp; Dropbox</option></select></Field>
              <Field label="Mode"><select className="portal-select" value={form.mode} onChange={(e) => setForm({ ...form, mode: e.target.value })}><option>Ritel</option><option>F&amp;B · Meja &amp; Split-Pay</option><option>Jasa / Booking</option><option>Grosir / B2B</option></select></Field>
            </div>
            <div className="portal-form-row portal-mt">
              <Field label="Kasir"><input className="portal-input" value={form.kasir} onChange={(e) => setForm({ ...form, kasir: e.target.value })} /></Field>
              <Field label="Kas awal (Rp)"><input className="portal-input" type="number" value={form.awal} onChange={(e) => setForm({ ...form, awal: +e.target.value })} /></Field>
            </div>
            <button className="portal-btn primary portal-mt" onClick={() => m.bukaShift(form)}>Buka shift</button>
          </Card>
          {/* Pratinjau 4 mode + menu — tampil walau shift tertutup (setara versi lama) */}
          <Card title="4 Mode Terminal" sub="Pilih mode saat membuka shift" className="portal-mt">
            <div className="portal-card-grid">
              {[
                ["Ritel", "Barcode, stok, struk 80mm, void, dan Z-Report per shift."],
                ["F&amp;B · Meja &amp; Split-Pay", "Nomor meja, pembayaran terbagi, dan status pesanan dapur."],
                ["Jasa / Booking", "Slot jadwal, deposit, dan pelunasan akhir layanan."],
                ["Grosir / B2B", "Harga bertingkat, tempo, dan faktur untuk mitra usaha."],
              ].map(([n, d]) => (
                <div key={n} className="portal-mini-card" style={{ textAlign: "left" }}>
                  <h3 dangerouslySetInnerHTML={{ __html: n }} />
                  <p dangerouslySetInnerHTML={{ __html: d }} />
                </div>
              ))}
            </div>
          </Card>
          <div className="portal-grid k2 portal-mt">
            <Card title="📋 Menu F&amp;B Asli (pratinjau)" sub="Harga tercantum — transaksi aktif setelah shift dibuka">
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))", gap: 8 }}>
                {FNB_ASLI.map(([sku, nama, kat, ket]) => (
                  <div key={sku} title={ket} style={{ border: "1px solid var(--p-line)", borderRadius: 6, overflow: "hidden", background: "#0f1d32" }}>
                    <img src={`menu23/${sku}.webp`} alt="" loading="lazy" style={{ width: "100%", height: 74, objectFit: "cover", display: "block" }} />
                    <div style={{ padding: "6px 8px" }}>
                      <b style={{ display: "block", fontSize: 11.5 }}>{nama}</b>
                      <small style={{ fontSize: 10, color: "var(--p-muted)" }}>{kat}</small>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
            <Card title="🧾 Pratinjau Struk 80mm" sub="Format struk resmi pos.html">
              <pre style={{ fontSize: 11, lineHeight: 1.5, background: "#f8fafc", color: "#0f172a", padding: 12, borderRadius: 8, margin: 0, fontFamily: "monospace", whiteSpace: "pre-wrap" }}>
{`GIO910 - GERAI INOVASI OLAHAN
${"=".repeat(30)}
POS-00000001   17/12/2026 09:15
Kasir: ${form.kasir} · ${form.outlet}
${"-".repeat(30)}
Creamy Matcha          25.000
  2 x 25.000     = 50.000
AQUA 600 ml             4.000
  1 x  4.000      =  4.000
${"-".repeat(30)}
Subtotal               54.000
PPN 11%                 5.940
TOTAL                  59.940
Tunai                  100.000
Kembali                40.060
${"=".repeat(30)}
Terima kasih · gio910.biz.id`}
              </pre>
              <p className="portal-note portal-mt">Buka shift untuk mencetak struk sesungguhnya.</p>
            </Card>
          </div>
        </>
      )}
      {m.shift && (
        <div className="portal-grid k3">
          <Card title="Produk" sub={`${m.shift.outlet} · ${m.shift.mode}`} className="pos-produk">
            <div className="portal-pos-grid">
              {PRODUK.filter((p) => p.harga != null && p.jenis !== "mitra").map((p) => (
                <button key={p.sku} type="button" onClick={() => tambah(p.sku)} style={{ display: "flex", gap: 8, alignItems: "center" }}>
                    <GambarProduk p={p} mini />
                    <span style={{ flex: 1, minWidth: 0 }}><b>{p.nama}</b><span>{rupiah(p.harga ?? 0)}</span></span>
                  </button>
              ))}
            </div>
          </Card>
          <Card title="📋 Menu F&B Asli" sub="Foto & deskripsi dari versi asli pos.html — harga tercantum di menu kasir">
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))", gap: 8 }}>
              {FNB_ASLI.map(([sku, nama, kat, ket]) => (
                <div key={sku} title={ket} style={{ border: "1px solid var(--p-line)", borderRadius: 6, overflow: "hidden", background: "#0f1d32" }}>
                  <img src={`menu23/${sku}.webp`} alt="" loading="lazy" style={{ width: "100%", height: 74, objectFit: "cover", display: "block" }} />
                  <div style={{ padding: "6px 8px" }}>
                    <b style={{ display: "block", fontSize: 11.5 }}>{nama}</b>
                    <small style={{ fontSize: 10, color: "var(--p-muted)" }}>{kat}</small>
                  </div>
                </div>
              ))}
            </div>
          </Card>
          <Card title="Transaksi Aktif">
            <div className="portal-scroll" style={{ maxHeight: 330 }}>
              {barisProduk(cart).map((b) => (
                <div key={b.sku} className="portal-cart-row">
                  <span><b>{b.p.nama}</b><small>{rupiah(b.p.harga ?? 0)}</small></span>
                  <div><button onClick={() => tambah(b.sku, -1)}><Minus size={13} /></button><b>{b.qty}</b><button onClick={() => tambah(b.sku, 1)}><Plus size={13} /></button></div>
                </div>
              ))}
              {!cart.length && <Empty>Pilih produk untuk memulai.</Empty>}
            </div>
            <div className="portal-stat-row"><span>Total</span><b>{rupiah(grand)}</b></div>
            <Field label="Tunai diterima"><input className="portal-input" type="number" value={tunai} onChange={(e) => setTunai(+e.target.value)} /></Field>
            <div className="portal-stat-row"><span>Kembali</span><b>{rupiah(Math.max(0, tunai - grand))}</b></div>
            <button className="portal-btn primary portal-w-full portal-mt" disabled={!cart.length || tunai < grand} onClick={bayar}>Bayar &amp; cetak</button>
            <button className="portal-btn portal-w-full portal-mt" onClick={() => setTutup(true)}>Tutup shift / Z-Report</button>
          </Card>
          <Card title="Transaksi Shift Ini">
            <div className="portal-stat-row"><span>Kas awal</span><b>{rupiah(m.shift.awal)}</b></div>
            <div className="portal-stat-row"><span>Penjualan</span><b>{orderShift.length} transaksi</b></div>
            <div className="portal-stat-row"><span>Kas seharusnya</span><b>{rupiah(expected)}</b></div>
            <div className="portal-scroll" style={{ maxHeight: 240 }}>
              {orderShift.map((o) => <div key={o.id} className="portal-stat-row"><span>{o.no}</span><b>{rupiah(o.total)}</b></div>)}
            </div>
          </Card>
        </div>
      )}
      {tutup && m.shift && (
        <Modal title="Tutup Shift & Z-Report" tutup={() => setTutup(false)}>
          <Field label="Kas fisik dihitung (Rp)"><input className="portal-input" type="number" value={akhir} onChange={(e) => setAkhir(+e.target.value)} /></Field>
          <div className="portal-stat-row portal-mt"><span>Kas seharusnya</span><b>{rupiah(expected)}</b></div>
          <div className="portal-stat-row"><span>Selisih</span><b>{rupiah(akhir - expected)}</b></div>
          <button className="portal-btn primary portal-mt" onClick={() => { m.tutupShift(akhir); setTutup(false); setAkhir(0); }}>Tutup &amp; simpan</button>
        </Modal>
      )}
      {!m.shift && m.shifts.length > 0 && (
        <Card title="Riwayat Shift / Z-Report" className="portal-mt">
          {m.shifts.map((s) => (
            <div key={s.id} className="portal-stat-row">
              <span>{s.outlet} · {s.mode}<small style={{ display: "block" }}>{new Date(s.mulai).toLocaleString("id-ID")} {s.selesai ? `→ ${new Date(s.selesai).toLocaleTimeString("id-ID")}` : "· berjalan"}</small></span>
              <b>{rupiah(s.akhir ?? s.awal)}</b>
            </div>
          ))}
        </Card>
      )}
      <SourceNote>POS mencatat penjualan sekaligus memposting jurnal lokal Dr Kas 1101 / Cr Pendapatan Gerai 4101.</SourceNote>
    </Page>
  );
}
