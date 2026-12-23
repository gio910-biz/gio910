import { useState } from "react";
import { Download, ExternalLink, Plug, Radio, ShoppingBag, Upload, X } from "lucide-react";
import { AGEN, ORANG } from "../data";
import { AGEN_LENGKAP, GEOFENCE_RESMI, SALURAN_RESMI } from "../data/ekosistem";
import { COA, DOMAIN_MODE, ENTITAS, KONEKTOR, SUMBER, rupiah } from "./data";
import { useMod } from "./store";
import { useIoT } from "../lib/iot";
import { useKerja } from "../lib/kerja";
import { sha256Hex, useSesi } from "../lib/sesi";
import { Badge, Modal, Tabs, pergi, unduh } from "./shell";

export type JenisUtilitas = null | "berita" | "pembaruan" | "cadangan" | "register" | "akuntansi" | "konektor" | "iot-cepat";

const SUMBER_BERITA = [
  ["Kontan", "https://www.kontan.co.id", "Pasar modal, obligasi, perbankan & emiten Indonesia"],
  ["Bisnis.com", "https://www.bisnis.com", "Makroekonomi, korporasi, properti, industri & pajak"],
  ["CNBC Indonesia", "https://www.cnbcindonesia.com", "Market realtime, komoditas, valas & teknologi"],
  ["Bursa Efek Indonesia (IDX)", "https://www.idx.co.id", "Keterbukaan informasi emiten, aksi korporasi & indeks"],
  ["Bank Indonesia (BI)", "https://www.bi.go.id", "BI-Rate, SRBI, kurs JISDOR & moneter"],
  ["OJK", "https://www.ojk.go.id", "Regulasi jasa keuangan, daftar entitas berizin & waspada investasi"],
  ["KSEI", "https://www.ksei.co.id", "Kustodian efek & distribusi kupon/dividen"],
  ["IDX Carbon", "https://www.idxcarbon.co.id", "Perdagangan unit karbon & ESG"],
  ["CoinGecko", "https://www.coingecko.com", "Kapitalisasi & likuiditas aset kripto/Web3"],
  ["Google News", "https://news.google.com", "Pemantauan berita lintas sumber"],
] as const;

export function ModalUtilitas({ aktif, tutup }: { aktif: JenisUtilitas; tutup: () => void }) {
  const mod = useMod();
  const iot = useIoT();
  const kerja = useKerja();
  const sesi = useSesi((s) => s.sesi);
  const [hashCadangan, setHashCadangan] = useState("");
  const [infoCadangan, setInfoCadangan] = useState("");
  const [tabAkun, setTabAkun] = useState<"closing" | "pajak" | "payroll" | "deposit" | "po" | "audit" | "ai">("closing");
  const [catatanKonektor, setCatatanKonektor] = useState<string[]>([]);

  if (!aktif) return null;

  if (aktif === "berita") {
    return (
      <Modal title="◉ Pemantauan Berita Pasar & Riset Kelas Aset (A–N)" tutup={tutup}>
        <p className="portal-muted" style={{ marginTop: 6 }}>
          Panduan pemantauan informasi material untuk 183 kategori aset. Simpan berita berdampak material ke arsip D-17/D-18 sebelum rapat Komite Investasi.
        </p>
        <div className="portal-card-grid portal-mt">
          {SUMBER_BERITA.map(([nama, url, ket]) => (
            <a key={nama} className="portal-mini-card" href={url} target="_blank" rel="noreferrer">
              <div className="portal-flex portal-between"><h3>{nama}</h3><ExternalLink size={13} /></div>
              <p>{ket}</p>
            </a>
          ))}
        </div>
        <p className="portal-note portal-mt">
          Catatan kepatuhan: Tautan berita eksternal berubah setiap saat di luar kendali holding; selalu verifikasi angka primer (BI-Rate, kupon SBN, keterbukaan IDX) sebelum eksekusi.
        </p>
      </Modal>
    );
  }

  if (aktif === "pembaruan") {
    return (
      <Modal title="ⓘ Riwayat Pembaruan Ekosistem Terpadu" tutup={tutup}>
        <div className="portal-mt" style={{ display: "grid", gap: 10 }}>
          {[
            ["Portal KAI v9.2.0 · Denah 3D Interaktif", "Denah B1–Lt.7 berbasis Three.js dengan orbit controls, pencahayaan pagi–malam, 213 meja/dok (183 SDM + 30 Agen AI), 420 sensor IoT, parkir ANPR 31 slot, dan sinkronisasi penuh absensi biometrik."],
            ["Gerbang Biometrik e-KYC & Kredensial AES-256", "Autentikasi berlapis Wajah 128-D + Voiceprint Suara atau OTP 6-Digit + berkas kredensial terenkripsi PBKDF2/AES-256-GCM + deteksi 11 lokasi geofence Maps."],
            ["Sesi Kantor Interaktif 17 Modul", "Papan tugas jabatan, komunikasi kanal SSO, surat bernomor otomatis, generator laporan resmi, proyek, rapat, persetujuan cuti ke denah, helpdesk, buku tamu RFID, 97 arsip, polling, shift & lembur, tanda tangan SHA-256, dan log audit."],
            ["RCOS v9.2.0 · Investment OS · Gerai 6-Tab · Multi-POS · DAO", "Seluruh 183 kategori aset, 33 template D-00..D-32, 80 matriks vendor Layer 1–13, 10 rantai HA/BCP, 331 direktori platform, Hybrid DAO & Full DAO terintegrasi dalam satu aplikasi."],
          ].map(([j, d]) => (
            <div key={j} className="portal-mini-card">
              <Badge tone="info">AKTIF</Badge>
              <h3 className="portal-mt">{j}</h3>
              <p>{d}</p>
            </div>
          ))}
        </div>
      </Modal>
    );
  }

  if (aktif === "cadangan") {
    const eksporSnapshot = async () => {
      const semua: Record<string, unknown> = {};
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && /^(gio-|denah-)/.test(k)) {
          try { semua[k] = JSON.parse(localStorage.getItem(k)!); } catch { semua[k] = localStorage.getItem(k); }
        }
      }
      const teks = JSON.stringify({ versi: "v9.2.0", dibuat: new Date().toISOString(), data: semua }, null, 2);
      const h = await sha256Hex(teks);
      setHashCadangan(h);
      unduh(`GIO910_Backup_${new Date().toISOString().slice(0, 10)}.json`, teks, "application/json");
      setInfoCadangan(`✓ Snapshot berhasil diunduh (${Object.keys(semua).length} kunci penyimpanan).`);
    };

    return (
      <Modal title="◴ Cadangan Snapshot & Pemulihan SHA-256" tutup={tutup}>
        <p className="portal-muted" style={{ marginTop: 6 }}>
          Ekspor atau pulihkan seluruh data absensi, sensor IoT, pusat kerja, jurnal RCOS, investasi, dan pengaturan parameter beserta checksum integritas SHA-256.
        </p>
        <div className="portal-actions portal-mt">
          <button type="button" className="portal-btn primary" onClick={eksporSnapshot}>
            <Download size={14} /> Ekspor Snapshot Lengkap (.json)
          </button>
          <label className="portal-btn" style={{ cursor: "pointer" }}>
            <Upload size={14} /> Pulihkan dari Berkas Snapshot
            <input
              type="file"
              accept="application/json,.json"
              className="portal-hidden"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                try {
                  const isi = await f.text();
                  const h = await sha256Hex(isi);
                  const obj = JSON.parse(isi) as { data?: Record<string, unknown> };
                  if (!obj.data || typeof obj.data !== "object") throw new Error("Format tidak sesuai");
                  for (const [k, v] of Object.entries(obj.data)) {
                    localStorage.setItem(k, typeof v === "string" ? v : JSON.stringify(v));
                  }
                  setHashCadangan(h);
                  setInfoCadangan("✓ Snapshot berhasil dipulihkan. Muat ulang halaman untuk menerapkan seluruh state.");
                } catch {
                  setInfoCadangan("Gagal membaca berkas snapshot JSON.");
                }
              }}
            />
          </label>
        </div>
        {hashCadangan && <p className="portal-note portal-mt">Checksum SHA-256: <code className="portal-mono">{hashCadangan}</code></p>}
        {infoCadangan && <p className="portal-note portal-mt">{infoCadangan}</p>}
      </Modal>
    );
  }

  if (aktif === "register") {
    return (
      <Modal title="▤ Register Resmi Grup Holding GIO910" tutup={tutup}>
        <div className="portal-grid k3 portal-mt">
          <div className="portal-mini-card"><h3>7 Badan Hukum</h3><p>{ENTITAS.map((e) => e.kode).join(" · ")}</p></div>
          <div className="portal-mini-card"><h3>213 Meja Denah</h3><p>{ORANG.length} SDM + {AGEN.length} Agen AI (B1–Lt.7)</p></div>
          <div className="portal-mini-card"><h3>51 COA &amp; 252 Tabel</h3><p>PSAK 65/71 · Non-PKP · Zero-Trust RLS</p></div>
        </div>
        <div className="portal-section-title">5 Mode Domain Web2 &amp; Web3</div>
        {DOMAIN_MODE.map(([opsi, dom, jenis, peran, ket]) => (
          <div key={opsi} className="portal-stat-row"><span><b>{opsi}</b> · {dom} ({jenis})</span><span>{peran} · {ket}</span></div>
        ))}
        <div className="portal-section-title">11 Lokasi Geofence Kantor Resmi</div>
        <div className="portal-scroll" style={{ maxHeight: 190 }}>
          {GEOFENCE_RESMI.map((g) => (
            <div key={g.kode} className="portal-stat-row">
              <span><b>{g.kode}</b> · {g.nama}</span>
              <span>{g.entitas} · ≤{g.radius} m</span>
            </div>
          ))}
        </div>
      </Modal>
    );
  }

  if (aktif === "akuntansi") {
    const totalDr = mod.jurnal.reduce((n, j) => n + j.jumlah, 0);
    return (
      <Modal title="📊 Pusat Akuntansi Live, Pajak, Payroll & Audit (GIO-5..11)" tutup={tutup}>
        <div className="portal-mt">
          <Tabs
            tabs={[
              ["closing", "1 · Closing 3101 & COA"],
              ["pajak", "2 · PPN & e-Faktur"],
              ["payroll", "3 · Payroll 5101"],
              ["deposit", "4 · Deposit 2101"],
              ["po", "5 · Procurement PO"],
              ["audit", "6 · Audit & RBAC"],
              ["ai", "7 · AI Live Analyst"],
            ]}
            aktif={tabAkun}
            pilih={setTabAkun}
          />
        </div>
        {tabAkun === "closing" && (
          <div>
            <div className="portal-stat-row"><span>Total mutasi buku besar seimbang</span><b>{rupiah(totalDr)}</b></div>
            <div className="portal-table-wrap portal-scroll portal-mt" style={{ maxHeight: 240 }}>
              <table className="portal-table">
                <thead><tr><th>Kode</th><th>Akun</th><th className="num">Saldo Neto</th></tr></thead>
                <tbody>
                  {COA.map(([k, n]) => {
                    const s = mod.jurnal.filter((j) => j.dr === k).reduce((a, b) => a + b.jumlah, 0) - mod.jurnal.filter((j) => j.cr === k).reduce((a, b) => a + b.jumlah, 0);
                    return <tr key={k}><td className="portal-mono">{k}</td><td className="name">{n}</td><td className="num">{rupiah(s)}</td></tr>;
                  })}
                </tbody>
              </table>
            </div>
            <button type="button" className="portal-btn primary portal-mt" onClick={() => { tutup(); pergi("rcos"); }}>Buka RCOS Penuh →</button>
          </div>
        )}
        {tabAkun === "pajak" && (
          <div>
            <div className="portal-stat-row"><span>Tarif PPN Parameter</span><b>{mod.params.ppn}%</b></div>
            <div className="portal-stat-row"><span>Tarif PPh Final</span><b>{mod.params.pph}%</b></div>
            <button type="button" className="portal-btn primary portal-mt" onClick={() => { tutup(); pergi("parameter"); }}>Atur Kebijakan Pajak →</button>
          </div>
        )}
        {tabAkun === "payroll" && (
          <div>
            <div className="portal-stat-row"><span>Cakupan Register SDM</span><b>{ORANG.length} posisi</b></div>
            <div className="portal-stat-row"><span>Jurnal Beban SDM (5101)</span><b>{rupiah(mod.jurnal.filter((j) => j.dr === "5101").reduce((a, b) => a + b.jumlah, 0))}</b></div>
            <button type="button" className="portal-btn primary portal-mt" onClick={() => { tutup(); pergi("rcos"); }}>Hitung &amp; Posting Payroll →</button>
          </div>
        )}
        {tabAkun === "deposit" && (
          <div>
            <div className="portal-stat-row"><span>Saldo Deposit Pelanggan (2101)</span><b>{rupiah(mod.jurnal.filter((j) => j.cr === "2101").reduce((a, b) => a + b.jumlah, 0))}</b></div>
            <div className="portal-stat-row"><span>Order Gerai &amp; POS Lunas</span><b>{mod.orders.filter((o) => o.status === "Lunas").length} order</b></div>
          </div>
        )}
        {tabAkun === "po" && (
          <div>
            <div className="portal-stat-row"><span>Vendor Aktif</span><b>{mod.vendors.filter((v) => v.status === "Aktif").length} vendor</b></div>
            <button type="button" className="portal-btn primary portal-mt" onClick={() => { tutup(); pergi("vendor"); }}>Buat PO Vendor →</button>
          </div>
        )}
        {tabAkun === "audit" && (
          <div>
            <div className="portal-stat-row"><span>Sesi SSO Aktif</span><b>{sesi ? `${sesi.nama} (${sesi.tier})` : "Mode Publik Zero-Trust"}</b></div>
            <div className="portal-stat-row"><span>Perintah Kerja Tercatat</span><b>{kerja.keluar.length} peristiwa</b></div>
          </div>
        )}
        {tabAkun === "ai" && (
          <div className="portal-scroll" style={{ maxHeight: 250 }}>
            {AGEN_LENGKAP.filter((a) => ["AG-04", "AG-12", "AG-13", "AG-14", "AG-24", "AG-25", "AG-26"].includes(a.id)).map((a) => (
              <div key={a.id} className="portal-stat-row">
                <span><b>{a.id} · {a.nama}</b><small style={{ display: "block" }}>{a.misi}</small></span>
                <Badge tone="ok">{a.ot.split(" ")[0]}</Badge>
              </div>
            ))}
          </div>
        )}
      </Modal>
    );
  }

  if (aktif === "konektor") {
    return (
      <Modal title="🔌 Hub 14 Konektor Ekosistem Terpadu" tutup={tutup}>
        <p className="portal-muted" style={{ marginTop: 6 }}>
          Status register 14 konektor (12 Aktif · 1 Standby Dropbox · 1 Register GitHub) beserta uji ekspor/aksi lokal.
        </p>
        <div className="portal-scroll portal-mt" style={{ maxHeight: 300 }}>
          {KONEKTOR.map(([nama, kat, st]) => (
            <div key={nama} className="portal-stat-row">
              <span><b>{nama}</b><small style={{ display: "block" }}>{kat}</small></span>
              <div className="portal-actions">
                <Badge tone={st === "Aktif" ? "ok" : st === "Jeda" ? "danger" : "warn"}>{st}</Badge>
                <button
                  type="button"
                  className="portal-btn"
                  onClick={() => setCatatanKonektor([`${new Date().toLocaleTimeString("id-ID")} · Paket sinkron ${nama} (${kat}) disiapkan di antrean lokal.`, ...catatanKonektor.slice(0, 5)])}
                >
                  Sinkron
                </button>
              </div>
            </div>
          ))}
        </div>
        {catatanKonektor.length > 0 && (
          <div className="portal-note portal-mt">
            {catatanKonektor.map((c, i) => <div key={i}>{c}</div>)}
          </div>
        )}
      </Modal>
    );
  }

  // iot-cepat
  return (
    <Modal title="📡 Monitor Cepat IoT Gedung & Gerai POS" tutup={tutup}>
      <div className="portal-grid k4 portal-mt">
        <div className="portal-mini-card"><h3>{iot.sensor.filter((s) => s.online).length}/{iot.sensor.length}</h3><p>Sensor ruangan online</p></div>
        <div className="portal-mini-card"><h3>{iot.parkir.filter((p) => p.plat).length}/{iot.parkir.length}</h3><p>Slot parkir B1 terisi</p></div>
        <div className="portal-mini-card"><h3>{iot.kartu.filter((k) => k.jenis === "tamu" && k.aktif).length}</h3><p>Kartu tamu RFID aktif</p></div>
        <div className="portal-mini-card"><h3>{mod.orders.length}</h3><p>Pesanan Gerai &amp; POS</p></div>
      </div>
      <div className="portal-actions portal-mt">
        <button type="button" className="portal-btn primary" onClick={() => { tutup(); pergi("kantor"); }}><Radio size={14} /> Buka Denah &amp; Panel IoT</button>
        <button type="button" className="portal-btn ok" onClick={() => { tutup(); pergi("pos"); }}><ShoppingBag size={14} /> Buka Terminal Multi-POS</button>
        <button type="button" className="portal-btn" onClick={() => { tutup(); pergi("gerai"); }}>Buka Gerai Online</button>
        <button type="button" className="portal-btn" onClick={() => { tutup(); pergi("vending"); }}>Mesin Vending</button>
      </div>
    </Modal>
  );
}

export function FooterPortal({ bukaUtilitas }: { bukaUtilitas: (u: JenisUtilitas) => void }) {
  return (
    <footer className="portal-footer">
      <div className="portal-footer-grid">
        <div>
          <b>GIO910 — GERAI INOVASI OLAHAN</b>
          <p style={{ marginTop: 6 }}>
            DARI PROSES INOVASI GAPAI KESEMPURNAAN · Holding Investasi, Kantor AI Denah 3D B1–Lt.7 (183 posisi SDM + 30 Agen AI), 183 kategori aset modal sendiri, dan 5 mode domain Web2 &amp; Web3.
          </p>
          <div className="portal-actions portal-mt">
            <button type="button" className="portal-btn" onClick={() => bukaUtilitas("akuntansi")}>📊 Akuntansi GIO-5..11</button>
            <button type="button" className="portal-btn" onClick={() => bukaUtilitas("konektor")}><Plug size={13} /> Hub 14 Konektor</button>
            <button type="button" className="portal-btn" onClick={() => pergi("peta-layanan")}>🗺️ Peta Layanan (49)</button>
          </div>
        </div>
        <div>
          <h4>Navigasi Cepat Portal</h4>
          <div className="portal-footer-links">
            {[
              ["kantor", "→ 1 · Kantor AI & Denah 3D"],
              ["ringkas", "→ 2 · Ringkasan & Ticker"],
              ["bagan-183", "→ 3 · Bagan Resmi 183 SDM + 30 AI"],
              ["sesi-kantor", "→ 4 · Sesi Kantor 17 Modul"],
              ["inv", "→ 5 · Struktur Investasi & GL 3101"],
              ["aset", "→ 6 · Katalog 183 Kategori Aset"],
              ["dokumen", "→ 7 · 33 Template & 97 Arsip"],
              ["vendor", "→ 8 · Matriks 80 Vendor (Layer 1–13)"],
              ["gerai", "→ 9 · Ekosistem Gerai & Affiliate"],
              ["dao-hybrid", "→ 10 · Hybrid DAO & Full DAO"],
            ].map(([r, lbl]) => (
              <button key={r} type="button" onClick={() => pergi(r)}>{lbl}</button>
            ))}
          </div>
        </div>
        <div>
          <h4>Saluran Resmi &amp; Kemitraan</h4>
          <div className="portal-footer-links">
            {SALURAN_RESMI.slice(0, 11).map((s) => (
              <a key={s.url} href={s.url} target="_blank" rel="noreferrer">
                ● {s.label} ↗
              </a>
            ))}
          </div>
        </div>
      </div>
      <div className="portal-footer-bottom">
        <span>Versi terpadu: Portal KAI v9.2.0 · RCOS v9.2.0 · Holding OS v4.0 · Denah 3D B1–Lt.7 (213 meja/dok)</span>
        <a href={SUMBER.url} target="_blank" rel="noreferrer" className="portal-link">Sumber: {SUMBER.url} ↗</a>
      </div>
    </footer>
  );
}

export function TombolMelayangIoT({ bukaUtilitas }: { bukaUtilitas: (u: JenisUtilitas) => void }) {
  return (
    <button type="button" className="portal-fab-iot" onClick={() => bukaUtilitas("iot-cepat")} title="Monitor IoT & Gerai POS">
      <Radio size={15} />
      <span>Monitor IoT &amp; Gerai Pos</span>
      <X size={1} style={{ display: "none" }} />
    </button>
  );
}
