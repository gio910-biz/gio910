import { useEffect, useState } from "react";
import { ExternalLink, Maximize2, MapPin, Pause, Play, Save } from "lucide-react";
import { RUTE, useLocal, Card, Page, SourceNote } from "../../components/shell";
import { pergi } from "../../components/shell";
import { SUMBER } from "../../components/data";

const hapusData = () => {
  if (!confirm("Hapus seluruh data aplikasi lokal (absensi, IoT, kerja, investasi, pengaturan)?")) return;
  Object.keys(localStorage).filter((k) => /^(gio-|denah-)/.test(k)).forEach((k) => localStorage.removeItem(k));
  location.reload();
};

export function Info() {
  return <Page title="Info & Privasi" sub="Versi, cakupan data, dan kendali penyimpanan lokal.">
    <div className="portal-grid k2"><Card title="Tentang implementasi"><div className="portal-stat-row"><span>Versi acuan</span><b>Portal KAI / RCOS v9.2.0</b></div><div className="portal-stat-row"><span>Holding OS</span><b>v4.0 · realtime</b></div><div className="portal-stat-row"><span>Mode aplikasi</span><b>Lokal, zero-trust</b></div><div className="portal-stat-row"><span>Hal. utama</span><b>{Object.keys(RUTE).length} rute</b></div><div className="portal-stat-row"><span>Katalog aset</span><b>183 · 14 grup</b></div><div className="portal-stat-row"><span>Template dokumen</span><b>33 · D-00–D-32</b></div><p className="portal-note portal-mt">Ini adalah aplikasi pendamping yang mengadopsi struktur dan data publik portal, bukan pengganti backend, biometrik e-KYC, atau otorisasi RLS produksi.</p></Card>
      <Card title="Privasi & penyimpanan"><p>Absensi (termasuk verifikasi biometrik e-KYC), IoT, kerja, investasi, parameter, dan portofolio disimpan di localStorage browser Anda. Screening karyawan menghimpun KTP, NIK, SLIK, SKCK, serta riwayat publik — media sosial dan berita — sebagai dasar seleksi dengan persetujuan calon karyawan, memakai integrasi pihak ketiga, AI, dan blockchain. Tidak ada transaksi on-chain otomatis.</p><div className="portal-actions portal-mt"><button className="portal-btn danger" onClick={hapusData}>Hapus semua data lokal</button></div></Card></div>
    <Card title="Peta semua rute" className="portal-mt"><div className="portal-card-grid">{Object.entries(RUTE).map(([r, v]) => <button key={r} type="button" className="portal-mini-card" onClick={() => pergi(r)}><h3>{v.judul}</h3><p>{v.kelompok ?? "Kantor AI"} · #{r}</p></button>)}</div></Card>
    <SourceNote>Informasi acuan dibaca dari portal publik pada {SUMBER.dibaca}. Perubahan data produksi tidak otomatis tersalin.</SourceNote>
  </Page>;
}

export function Layar() {
  const routes = Object.entries(RUTE).filter(([r]) => r !== "kantor" && r !== "layar");
  const [i, setI] = useState(0);
  const [jalan, setJalan] = useState(false);
  const [detik, setDetik] = useState(8);
  useEffect(() => {
    if (!jalan) return;
    const t = window.setInterval(() => setI((n) => (n + 1) % routes.length), detik * 1000);
    return () => window.clearInterval(t);
  }, [jalan, detik, routes.length]);
  const [rute, info] = routes[i];
  return <Page title="Pemutar Layar" sub="Putar ringkasan modul untuk monitor lobi. Layar tetap di halaman ini; tidak memutar ulang aplikasi atau mengubah data.">
    <div className="portal-grid k3"><Card title="Kontrol"><div className="portal-actions"><button className="portal-btn primary" onClick={() => setJalan(!jalan)}>{jalan ? <Pause size={14} /> : <Play size={14} />} {jalan ? "Jeda" : "Putar"}</button><button className="portal-btn" onClick={() => setI((i + 1) % routes.length)}>Berikutnya</button><button className="portal-btn" onClick={() => document.documentElement.requestFullscreen?.()}><Maximize2 size={14} /> Layar penuh</button></div><label className="portal-field portal-mt">Durasi: {detik} detik<input className="portal-input" type="range" min="3" max="30" value={detik} onChange={(e) => setDetik(+e.target.value)} /></label></Card>
      <Card title="Modul sekarang"><span className="portal-badge info">{info.kelompok ?? "Kantor AI"}</span><h2 style={{ fontSize: 24, marginTop: 10 }}>{info.judul}</h2><p className="portal-mt">Rute #{rute} · {i + 1} dari {routes.length}</p><button className="portal-btn primary portal-mt" onClick={() => pergi(rute)}>Buka modul</button></Card>
      <Card title="Daftar putar"><div className="portal-scroll" style={{ maxHeight: 280 }}>{routes.map(([r, v], n) => <button key={r} type="button" className={`portal-asset-row ${n === i ? "aktif" : ""}`} onClick={() => setI(n)}><span>{v.judul}</span><span>{n + 1}</span></button>)}</div></Card></div>
    <SourceNote>Pemutar layar hanya mengontrol ringkasan lokal. Gunakan tombol Layar penuh untuk tampilan monitor.</SourceNote>
  </Page>;
}

export function Lokal() {
  const [pos, setPos] = useState<GeolocationPosition | null>(null);
  const [err, setErr] = useState("");
  const cari = () => navigator.geolocation?.getCurrentPosition((p) => { setPos(p); setErr(""); }, (e) => setErr(e.message), { enableHighAccuracy: true, timeout: 10000 });
  const q = pos ? `${pos.coords.latitude},${pos.coords.longitude}` : "";
  return <Page title="Di Sekitar Anda" sub="Lokasi hanya diminta saat Anda menekan tombol dan tidak dikirim ke server.">
    <Card title="Lokasi perangkat"><button className="portal-btn primary" onClick={cari}><MapPin size={15} /> Minta lokasi</button>{err && <p className="portal-note portal-mt">{err}</p>}{pos && <><div className="portal-stat-row portal-mt"><span>Lintang / bujur</span><b>{q}</b></div><div className="portal-stat-row"><span>Akurasi</span><b>±{Math.round(pos.coords.accuracy)} meter</b></div><a className="portal-btn portal-mt" href={`https://maps.google.com/?q=${q}`} target="_blank" rel="noreferrer"><ExternalLink size={14} /> Buka Google Maps</a></>}</Card>
    <Card title="Lokasi usaha resmi" className="portal-mt"><p>GIO910 - GERAI INOVASI OLAHAN</p><a className="portal-btn primary portal-mt" href="https://maps.app.goo.gl/VSkBEYvRMTRcWDJo7" target="_blank" rel="noreferrer">Buka peta usaha</a><p className="portal-note portal-mt">Pencarian fasilitas terdekat mengikuti kebijakan lokasi perangkat dan Google Maps.</p></Card>
  </Page>;
}

export function Edit() {
  const [data, setData] = useLocal("gio-brand", { nama: "GIO910", tagline: "DARI PROSES INOVASI GAPAI KESEMPURNAAN", footer: "Holding Investasi — Portal Terpadu" });
  const simpan = () => { localStorage.setItem("gio-brand", JSON.stringify(data)); dispatchEvent(new Event("gio-brand")); };
  return <Page title="Mode Edit" sub="Ubah identitas tampilan lokal lalu simpan. Perubahan tidak mengubah data sumber atau website produksi.">
    <div className="portal-grid k2"><Card title="Identitas lokal"><div className="portal-form"><label className="portal-field">Nama merek<input className="portal-input" value={data.nama} onChange={(e) => setData({ ...data, nama: e.target.value })} /></label><label className="portal-field">Tagline<input className="portal-input" value={data.tagline} onChange={(e) => setData({ ...data, tagline: e.target.value })} /></label><label className="portal-field">Footer<input className="portal-input" value={data.footer} onChange={(e) => setData({ ...data, footer: e.target.value })} /></label><button className="portal-btn primary" onClick={simpan}><Save size={14} /> Simpan & terapkan</button></div></Card>
      <Card title="Pratinjau"><div style={{ padding: 20, border: "1px solid var(--p-line)", borderRadius: 8, textAlign: "center" }}><b style={{ fontSize: 24 }}>{data.nama}</b><p style={{ fontSize: 11, marginTop: 6, color: "var(--p-muted)" }}>{data.tagline}</p><p style={{ marginTop: 16 }}>{data.footer}</p></div></Card></div>
    <SourceNote>Edit hanya mengubah tampilan browser ini. Tidak ada publikasi ke website produksi.</SourceNote>
  </Page>;
}

export function SEO() {
  const [m, setM] = useLocal("gio-seo", { judul: "GIO910 - GERAI INOVASI OLAHAN", deskripsi: "Holding Investasi — portal terpadu, kantor AI, investasi 183 aset, gerai dan dokumen.", url: "https://gio910-biz.vercel.app/", leads: [] as { nama: string; email: string }[] });
  const [nama, setNama] = useState("");
  const [email, setEmail] = useState("");
  const snippet = `<title>${m.judul}</title>\n<meta name="description" content="${m.deskripsi}" />\n<meta property="og:title" content="${m.judul}" />\n<meta property="og:description" content="${m.deskripsi}" />\n<meta property="og:url" content="${m.url}" />\n<meta name="twitter:card" content="summary_large_image" />`;
  return <Page title="Widget SEO & Lead" sub="Pratinjau metadata, salin snippet, dan tangkap lead secara lokal.">
    <div className="portal-grid k2"><Card title="Metadata"><div className="portal-form"><label className="portal-field">Judul<input className="portal-input" value={m.judul} onChange={(e) => setM({ ...m, judul: e.target.value })} /></label><label className="portal-field">Deskripsi<textarea className="portal-textarea" value={m.deskripsi} onChange={(e) => setM({ ...m, deskripsi: e.target.value })} /></label><label className="portal-field">URL kanonik<input className="portal-input" value={m.url} onChange={(e) => setM({ ...m, url: e.target.value })} /></label><button className="portal-btn primary" onClick={() => navigator.clipboard?.writeText(snippet)}>Salin HTML</button><pre className="portal-pre">{snippet}</pre></div></Card>
      <Card title="Lead lokal"><div className="portal-form"><label className="portal-field">Nama<input className="portal-input" value={nama} onChange={(e) => setNama(e.target.value)} /></label><label className="portal-field">Email<input className="portal-input" value={email} onChange={(e) => setEmail(e.target.value)} /></label><button className="portal-btn primary" onClick={() => { if (!nama.trim() || !email.includes("@")) return; setM({ ...m, leads: [...m.leads, { nama, email }] }); setNama(""); setEmail(""); }}>Tambah lead</button></div><div className="portal-table-wrap portal-mt"><table className="portal-table"><thead><tr><th>Nama</th><th>Email</th></tr></thead><tbody>{m.leads.map((l, i) => <tr key={i}><td className="name">{l.nama}</td><td>{l.email}</td></tr>)}</tbody></table>{!m.leads.length && <p className="portal-empty">Belum ada lead lokal.</p>}</div></Card></div>
    <SourceNote>Snippet dan lead bersifat lokal; belum dikirim ke seo_leads atau WordPress produksi.</SourceNote>
  </Page>;
}
