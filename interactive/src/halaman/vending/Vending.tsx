import { useState } from "react";
import { Check, Copy, KeyRound, Package, Wifi, Zap } from "lucide-react";
import { rupiah } from "../../components/data";
import { useIoT } from "../../lib/iot";
import { Badge, Card, Field, Kpi, Page, SourceNote, pergi, useLocal } from "../../components/shell";

interface PesananMatcha {
  kodeRahasia: string;
  nama: string;
  kontak: string;
  alamat: string;
  qty: number;
  total: number;
  status: string;
  buktiTransfer: string;
  dibuat: string;
}

function buatKode48(): string {
  const arr = crypto.getRandomValues(new Uint8Array(24));
  return [...arr].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function Vending() {
  const iot = useIoT();
  const [pesanan, setPesanan] = useLocal<PesananMatcha[]>("gio-vending-matcha", []);
  const [f, setF] = useState({ nama: "", kontak: "", alamat: "", qty: 2 });
  const [kodeBaru, setKodeBaru] = useState("");
  const [cariKode, setCariKode] = useState("");
  const [bukti, setBukti] = useState("");
  const [wifiDurasi, setWifiDurasi] = useState<"1 jam" | "3 jam" | "24 jam">("3 jam");
  const [lokerDurasi, setLokerDurasi] = useState<"30 menit" | "1 jam" | "2 jam">("1 jam");
  const [lahan, setLahan] = useLocal<{ nama: string; lokasi: string; kontak: string }[]>("gio-mitra-lahan", []);
  const [fLahan, setFLahan] = useState({ nama: "", lokasi: "", kontak: "" });
  const [info, setInfo] = useState("");

  const produkVendingIoT = iot.produk.filter((p) => p.kanal === "vending" || p.kanal === "dropbox");
  const pesananDitemukan = pesanan.find((p) => p.kodeRahasia === cariKode.trim().toLowerCase());

  const buatPesananMatcha = () => {
    if (!f.nama.trim() || !f.kontak.trim() || !f.alamat.trim()) {
      setInfo("Lengkapi nama penerima, nomor HP, dan alamat pengiriman.");
      return;
    }
    const kodeRahasia = buatKode48();
    const baru: PesananMatcha = {
      kodeRahasia,
      nama: f.nama.trim(),
      kontak: f.kontak.trim(),
      alamat: f.alamat.trim(),
      qty: Math.max(1, f.qty),
      total: Math.max(1, f.qty) * 25000,
      status: "Menunggu Konfirmasi Ukuran Botol & Jadwal Admin",
      buktiTransfer: "",
      dibuat: new Date().toLocaleString("id-ID"),
    };
    setPesanan([baru, ...pesanan]);
    setKodeBaru(kodeRahasia);
    setCariKode(kodeRahasia);
    setF({ nama: "", kontak: "", alamat: "", qty: 2 });
    setInfo("✓ Pesanan tutup botol matcha dibuat. Simpan kode rahasia 48 karakter Anda!");
  };

  return (
    <Page
      title="Vending, Smart Dropbox PUDO & Pesanan Matcha"
      sub="Minum, terhubung, isi daya — 4 layanan sesuai vending.html asli. Terhubung dengan simulasi stok sensor Lantai 1 di Denah 3D."
      actions={
        <div className="portal-actions">
          <button type="button" className="portal-btn" onClick={() => pergi("gerai")}>‹ Kembali ke Gerai Online</button>
          <button type="button" className="portal-btn primary" onClick={() => { iot.fokusStok("VM-AQUA"); pergi("kantor"); }}>Lihat Mesin di Denah 3D →</button>
        </div>
      }
    >
      <div className="portal-grid k4">
        <Kpi label="Stok Mesin Vending" value={iot.produk.filter((p) => p.kanal === "vending").reduce((n, p) => n + p.stok, 0)} sub="AQUA · PRIM-A · Tutup Matcha (Lt.1)" />
        <Kpi label="Layanan Mesin Asli" value="4" sub="AQUA · Matcha · Wi-Fi · Loker" />
        <Kpi label="Tutup Matcha Twizo" value="Rp 25.000" sub="Mesin + Permintaan Online" />
        <Kpi label="Mitra Lahan" value={lahan.length} sub="Pengajuan titik mesin baru" />
      </div>

      <Card title="🛒 Produk Tutup Botol Matcha Twizo" sub="GIO910-CAP-001 · resmi Vending VM-01 & Smart Dropbox PUDO" className="portal-mt" actions={<Badge tone="ok">Rp 25.000</Badge>}>
        <div className="portal-flex" style={{ gap: 14, alignItems: "flex-start" }}>
          <img src="produk19/twizo.jpeg" alt="Tutup botol matcha Twizo" style={{ width: 132, height: 132, objectFit: "cover", borderRadius: 8, border: "1px solid var(--p-line)", flex: "none" }} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <p className="portal-muted">Satu tutup berisi bubuk matcha tanpa botol dan air — dijual lewat mesin vending pantry dan permintaan online berkode rahasia 48 karakter. Cek ukuran leher botol sebelum membeli.</p>
            <div className="portal-stat-row"><span>SKU resmi</span><b>GIO910-CAP-001</b></div>
            <div className="portal-stat-row"><span>Kanal penjualan</span><b>Mesin Vending VM-01 · Smart Dropbox PUDO · Katalog Gerai</b></div>
            <div className="portal-actions portal-mt">
              <button type="button" className="portal-btn primary" onClick={() => pergi("gerai")}>Buka di Katalog Gerai →</button>
              <button type="button" className="portal-btn" onClick={() => pergi("pos")}>Beli lewat Multi-POS →</button>
            </div>
          </div>
        </div>
      </Card>

      {/* 4 Kartu Utama Sesuai vending.html */}
      <div className="portal-grid k2 portal-mt">
        <Card title="1 · AQUA Botol & Minuman Dingin" sub="MESIN · Lantai 1 Pantry & Smart Vending IoT" actions={<Badge tone="info">VM-01</Badge>}>
          <p className="portal-muted">Air mineral &amp; minuman kemasan dijual langsung per botol di mesin lokasi. Tutup matcha tidak termasuk.</p>
          <div className="portal-mt">
            {produkVendingIoT.filter((p) => p.id !== "GIO910-CAP-001").map((p) => (
              <div key={p.id} className="portal-stat-row">
                <span><b>{p.nama}</b> ({p.stok}/{p.kapasitas} {p.satuan})</span>
                <div className="portal-actions">
                  <span>{p.harga ? rupiah(p.harga) : "Harga di mesin"}</span>
                  <button
                    type="button"
                    className="portal-btn"
                    disabled={p.stok <= 0}
                    onClick={() => iot.stok(p.id, 1, p.kanal === "dropbox" ? "ambil" : "jual")}
                  >
                    {p.kanal === "dropbox" ? "Ambil" : "Beli 1"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card title="2 · Tutup Botol Matcha Twizo (Online + Mesin)" sub="Satu tutup putar berisi bubuk matcha tanpa air & botol · Rp 25.000/buah" actions={<Badge tone="ok">ONLINE AKTIF</Badge>}>
          <div className="portal-form">
            <div className="portal-form-row">
              <Field label="Nama Penerima"><input className="portal-input" value={f.nama} onChange={(e) => setF({ ...f, nama: e.target.value })} /></Field>
              <Field label="No. HP / WhatsApp"><input className="portal-input" value={f.kontak} onChange={(e) => setF({ ...f, kontak: e.target.value })} /></Field>
            </div>
            <div className="portal-form-row">
              <Field label="Jumlah Tutup"><input className="portal-input" type="number" min={1} value={f.qty} onChange={(e) => setF({ ...f, qty: +e.target.value })} /></Field>
              <Field label="Estimasi (di luar ongkir)"><input className="portal-input" readOnly value={rupiah(Math.max(1, f.qty) * 25000)} /></Field>
            </div>
            <Field label="Alamat Lengkap & Kode Pos"><input className="portal-input" value={f.alamat} onChange={(e) => setF({ ...f, alamat: e.target.value })} placeholder="Jalan, kecamatan, kota, kode pos & ukuran leher botol…" /></Field>
            <button type="button" className="portal-btn primary" onClick={buatPesananMatcha}>Buat Pesanan &amp; Terbitkan Kode 48 Karakter</button>
          </div>
          {kodeBaru && (
            <div className="portal-note warn portal-mt">
              <b>Simpan kode rahasia 48 karakter ini (kunci satu-satunya):</b>
              <div className="portal-mono" style={{ marginTop: 4, wordBreak: "break-all", color: "#fde68a" }}>{kodeBaru}</div>
              <button type="button" className="portal-btn portal-mt" onClick={() => navigator.clipboard?.writeText(kodeBaru)}><Copy size={13} /> Salin Kode</button>
            </div>
          )}
        </Card>

        <Card title="3 · Voucher Wi-Fi Lokasi Mesin" sub="Masa aktif mulai saat kode digunakan di lokasi mesin" actions={<Wifi size={18} />}>
          <div className="portal-actions">
            {(["1 jam", "3 jam", "24 jam"] as const).map((d) => (
              <button key={d} type="button" className={`portal-btn ${wifiDurasi === d ? "primary" : ""}`} onClick={() => setWifiDurasi(d)}>{d}</button>
            ))}
          </div>
          <p className="portal-note portal-mt">
            Durasi dipilih: <b>{wifiDurasi}</b> (Tarif mengikuti layar mesin lokasi — sesuai vending.html asli). Voucher Wi-Fi hanya diaktifkan langsung di lokasi mesin.
          </p>
        </Card>

        <Card title="4 · Loker Charging HP Berbayar" sub="Isi daya ponsel di loker terkunci · simpan tiket PIN untuk mengambil HP" actions={<Zap size={18} />}>
          <div className="portal-actions">
            {(["30 menit", "1 jam", "2 jam"] as const).map((d) => (
              <button key={d} type="button" className={`portal-btn ${lokerDurasi === d ? "primary" : ""}`} onClick={() => setLokerDurasi(d)}>{d}</button>
            ))}
          </div>
          <p className="portal-note portal-mt">
            Durasi dipilih: <b>{lokerDurasi}</b> (Tarif mengikuti layar mesin lokasi — sesuai vending.html asli). Jangan pernah membagikan PIN loker kepada siapa pun.
          </p>
        </Card>
      </div>

      {/* Pelacakan Kode Rahasia 48 Karakter & Pengajuan Lahan Mitra */}
      <div className="portal-grid k2 portal-mt">
        <Card title="Cek Pesanan Matcha Lama (Kode Rahasia 48 Karakter)" actions={<KeyRound size={17} />}>
          <Field label="Masukkan Kode 48 Karakter">
            <input className="portal-input portal-mono" value={cariKode} onChange={(e) => setCariKode(e.target.value)} placeholder="48 karakter heksadesimal…" />
          </Field>
          {pesananDitemukan ? (
            <div className="portal-note portal-mt">
              <div><b>{pesananDitemukan.nama}</b> · {pesananDitemukan.qty} tutup ({rupiah(pesananDitemukan.total)})</div>
              <div>Status: <b>{pesananDitemukan.status}</b></div>
              {pesananDitemukan.buktiTransfer && <div>Bukti transfer: {pesananDitemukan.buktiTransfer}</div>}
              <div className="portal-flex portal-mt">
                <input className="portal-input" value={bukti} onChange={(e) => setBukti(e.target.value)} placeholder="Nama pengirim & jam transfer…" />
                <button
                  type="button"
                  className="portal-btn ok"
                  onClick={() => {
                    if (!bukti.trim()) return;
                    setPesanan(pesanan.map((p) => p.kodeRahasia === pesananDitemukan.kodeRahasia ? { ...p, buktiTransfer: bukti, status: "Transfer Dilaporkan · Menunggu Verifikasi Admin" } : p));
                    setBukti("");
                  }}
                >
                  <Check size={13} /> Laporkan
                </button>
              </div>
            </div>
          ) : cariKode.trim() ? (
            <p className="portal-note portal-mt">Kode pesanan tidak ditemukan di perangkat ini.</p>
          ) : null}
        </Card>

        <Card title="Punya Lahan untuk Mesin Vending atau Smart Dropbox?" sub="Tawarkan titik lokasi usaha, lobi gedung, kampus, atau ruko" actions={<Package size={17} />}>
          <div className="portal-form">
            <div className="portal-form-row">
              <Field label="Nama Pemilik / Pengelola"><input className="portal-input" value={fLahan.nama} onChange={(e) => setFLahan({ ...fLahan, nama: e.target.value })} /></Field>
              <Field label="Kontak WhatsApp"><input className="portal-input" value={fLahan.kontak} onChange={(e) => setFLahan({ ...fLahan, kontak: e.target.value })} /></Field>
            </div>
            <Field label="Alamat Lokasi & Estimasi Trafik Harian"><input className="portal-input" value={fLahan.lokasi} onChange={(e) => setFLahan({ ...fLahan, lokasi: e.target.value })} /></Field>
            <button
              type="button"
              className="portal-btn primary"
              onClick={() => {
                if (!fLahan.nama.trim() || !fLahan.lokasi.trim()) return;
                setLahan([fLahan, ...lahan]);
                setFLahan({ nama: "", lokasi: "", kontak: "" });
                setInfo("✓ Pengajuan lokasi mitra Vending/Dropbox tercatat.");
              }}
            >
              Ajukan Lokasi Mitra
            </button>
          </div>
        </Card>
      </div>

      {info && <p className="portal-note portal-mt">{info}</p>}
      <SourceNote>Alur 4 produk mesin, kode rahasia 48 karakter pesanan matcha, dan penawaran mitra lahan mengikuti halaman resmi vending.html.</SourceNote>
    </Page>
  );
}
