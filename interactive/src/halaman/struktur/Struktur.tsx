import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { ALUR, COA, ENTITAS, rupiah } from "../../components/data";
import { Badge, Card, Field, Page, SourceNote } from "../../components/shell";
import { pergi } from "../../components/shell";

export function Struktur() {
  const [modal, setModal] = useState(1000000000);
  const [invest, setInvest] = useState(250000000);
  const [valuasi, setValuasi] = useState(4000000000);
  const lembar = 1000000;
  const harga = valuasi / lembar;
  const baru = invest / harga;
  const dilusi = baru / (lembar + baru) * 100;
  return <Page title="Struktur Investasi & Tata Kelola" sub="7 badan hukum, bagan akun grup, RAPID dan simulator dilusi. Bukan penawaran efek kepada publik.">
    <div className="portal-card-grid">{ENTITAS.map((e) => <button key={e.kode} type="button" className="portal-mini-card" style={{ borderTop: `3px solid ${e.warna}` }} onClick={() => pergi("aset")}><div className="portal-flex portal-between"><Badge tone="info">{e.kode}</Badge><span className="portal-mono" style={{ fontSize: 10 }}>{e.entitas}</span></div><h3 className="portal-mt">{e.nama}</h3><p>{e.bidang}</p><div className="meta"><span>Perusahaan grup</span><ArrowRight size={14} /></div></button>)}</div>
    <div className="portal-grid k2 portal-mt">
      <Card title="Bagan akun grup" sub="COA utama · closing 3101, kas 1101, HPP 5201/1105"><div className="portal-table-wrap"><table className="portal-table"><thead><tr><th>Kode</th><th>Akun</th><th>Kelompok</th></tr></thead><tbody>{COA.map(([k, n]) => <tr key={k}><td className="portal-mono">{k}</td><td className="name">{n}</td><td>{k.startsWith("1") ? "Aset" : k.startsWith("2") ? "Liabilitas" : k.startsWith("3") ? "Ekuitas" : k.startsWith("4") ? "Pendapatan" : "Beban"}</td></tr>)}</tbody></table></div></Card>
      <Card title="Simulator dilusi" sub="Perhitungan ilustratif · bukan transaksi">
        <div className="portal-form-row"><Field label="Investasi (Rp)"><input className="portal-input" type="number" value={invest} onChange={(e) => setInvest(+e.target.value)} /></Field><Field label="Valuasi pradin (Rp)"><input className="portal-input" type="number" value={valuasi} onChange={(e) => setValuasi(+e.target.value)} /></Field></div>
        <div className="portal-form-row portal-mt"><Field label="Modal sebelum (Rp)"><input className="portal-input" type="number" value={modal} onChange={(e) => setModal(+e.target.value)} /></Field><Field label="Lembar awal"><input className="portal-input" readOnly value={lembar.toLocaleString("id-ID")} /></Field></div>
        <div className="portal-stat-row portal-mt"><span>Harga per lembar</span><b>{rupiah(harga)}</b></div><div className="portal-stat-row"><span>Lembar baru</span><b>{Math.round(baru).toLocaleString("id-ID")}</b></div><div className="portal-stat-row"><span>Dilusi pemilik lama</span><b>{dilusi.toFixed(2)}%</b></div><div className="portal-stat-row"><span>Kepemilikan investor baru</span><b>{(baru / (lembar + baru) * 100).toFixed(2)}%</b></div>
      </Card>
    </div>
    <Card title="Gerbang dokumen investasi" className="portal-mt"><div className="portal-flow">{ALUR.map(([k, n, d], i) => <button key={k} type="button" onClick={() => pergi("dokumen")}><span>{i + 1}</span><b>{k} · {n}</b><small>{d}</small></button>)}</div></Card>
    <SourceNote>Struktur 7 entitas dan alur D-07–D-20 mengacu pada portal. Angka modal dan valuasi di simulator adalah masukan ilustratif Anda.</SourceNote>
  </Page>;
}
