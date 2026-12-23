import { useState } from "react";
import { Trash2 } from "lucide-react";
import { useMod } from "../../components/store";
import { Card, Empty, Field, Kpi, Page, SourceNote } from "../../components/shell";
import { rupiah } from "../../components/data";

export function Analisa() {
  const m = useMod();
  const [f, setF] = useState({ nama: "", qty: 1, beli: 0, harga: 0, benchmark: 0 });
  const total = m.portofolio.reduce((n, p) => n + p.qty * p.harga, 0);
  const modal = m.portofolio.reduce((n, p) => n + p.qty * p.beli, 0);
  const benchmark = m.portofolio.reduce((n, p) => n + p.qty * p.benchmark, 0);
  const max = Math.max(total, benchmark, modal, 1);
  const points = (key: "harga" | "benchmark") => m.portofolio.map((p, i) => `${(i / Math.max(1, m.portofolio.length - 1)) * 300},${105 - (p.qty * p[key] / max) * 95}`).join(" ");
  return <Page title="Analisa Pribadi" sub="Portofolio pribadi pengguna, terpisah dari data grup. Harga dan benchmark adalah masukan manual, bukan feed pasar.">
    <div className="portal-grid k4"><Kpi label="Nilai portofolio" value={rupiah(total)} sub="Harga manual" /><Kpi label="Modal" value={rupiah(modal)} sub="Harga beli" /><Kpi label="P/L" value={rupiah(total - modal)} sub={`${modal ? ((total / modal - 1) * 100).toFixed(2) : 0}%`} /><Kpi label="Benchmark" value={rupiah(benchmark)} sub={`Selisih ${rupiah(total - benchmark)}`} /></div>
    <div className="portal-grid k2 portal-mt"><Card title="Tambah posisi"><div className="portal-form"><Field label="Nama aset"><input className="portal-input" value={f.nama} onChange={(e) => setF({ ...f, nama: e.target.value })} /></Field><div className="portal-form-row"><Field label="Qty"><input className="portal-input" type="number" value={f.qty} onChange={(e) => setF({ ...f, qty: +e.target.value })} /></Field><Field label="Harga beli"><input className="portal-input" type="number" value={f.beli} onChange={(e) => setF({ ...f, beli: +e.target.value })} /></Field></div><div className="portal-form-row"><Field label="Harga kini"><input className="portal-input" type="number" value={f.harga} onChange={(e) => setF({ ...f, harga: +e.target.value })} /></Field><Field label="Benchmark"><input className="portal-input" type="number" value={f.benchmark} onChange={(e) => setF({ ...f, benchmark: +e.target.value })} /></Field></div><button className="portal-btn primary" onClick={() => { if (!f.nama.trim()) return; m.tambahPortofolio({ ...f }); setF({ nama: "", qty: 1, beli: 0, harga: 0, benchmark: 0 }); }}>Tambah posisi</button></div><p className="portal-note portal-mt">Terminal Pro dan preview game Ruang Pasar tersedia dari portal asli. Klik tautan di bawah untuk membuka aplikasi penyedia.</p><a className="portal-btn portal-mt" href="https://gio910-game.vercel.app/" target="_blank" rel="noreferrer">Buka preview game Ruang Pasar</a></Card>
      <Card title="Perbandingan" sub="Nilai posisi vs benchmark"><svg viewBox="0 0 300 110" className="portal-chart"><line x1="0" y1="105" x2="300" y2="105" stroke="#2a3e5e" /><polyline points={points("harga")} fill="none" stroke="#38bdf8" strokeWidth="2.5" /><polyline points={points("benchmark")} fill="none" stroke="#fbbf24" strokeWidth="2" strokeDasharray="5 4" /></svg><div className="portal-flex"><span style={{ color: "#38bdf8" }}>Portofolio</span><span style={{ color: "#fbbf24" }}>Benchmark</span></div></Card></div>
    <Card title="Posisi" className="portal-mt"><div className="portal-table-wrap"><table className="portal-table"><thead><tr><th>Aset</th><th className="num">Qty</th><th className="num">Beli</th><th className="num">Kini</th><th className="num">Nilai</th><th></th></tr></thead><tbody>{m.portofolio.map((p) => <tr key={p.id}><td className="name">{p.nama}</td><td className="num">{p.qty}</td><td className="num">{rupiah(p.beli)}</td><td className="num">{rupiah(p.harga)}</td><td className="num">{rupiah(p.qty * p.harga)}</td><td><button className="portal-btn ghost" onClick={() => m.hapusPortofolio(p.id)}><Trash2 size={13} /></button></td></tr>)}</tbody></table>{!m.portofolio.length && <Empty>Belum ada posisi pribadi.</Empty>}</div></Card>
    <SourceNote>Data pribadi disimpan lokal di browser ini. Tidak ada rekening, transaksi, atau data grup yang diakses.</SourceNote>
  </Page>;
}
