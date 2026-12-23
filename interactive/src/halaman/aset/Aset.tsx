import { useState } from "react";
import { Download, Star } from "lucide-react";
import { ASET, GRUP_ASET, KELAS_ASET, rupiah } from "../../components/data";
import { useMod } from "../../components/store";
import { Badge, Card, Empty, Field, Kpi, Modal, Page, SearchInput, SourceNote, unduh } from "../../components/shell";

export function KatalogAset() {
  const [cari, setCari] = useState("");
  const [grup, setGrup] = useState("");
  const [kelas, setKelas] = useState("");
  const [risiko, setRisiko] = useState("");
  const [pilih, setPilih] = useState<string | null>(null);
  const [skor, setSkor] = useState(50);
  const watchlist = useMod((s) => s.watchlist);
  const penilaian = useMod((s) => s.penilaian);
  const watch = useMod((s) => s.watch);
  const nilaiAset = useMod((s) => s.nilaiAset);
  const csv = () => unduh("katalog-aset.csv", ["Kode,Simbol,Nama,Grup,Kelas,Risiko,Target,Minimum,Likuiditas,Kustodian", ...ASET.map((a) => [a.kode, a.simbol, `"${a.nama}"`, a.grup, a.kelas, a.risiko, `"${a.target}"`, a.minimum, `"${a.likuiditas}"`, `"${a.kustodian}"`].join(","))].join("\n"), "text/csv");
  const hasil = ASET.filter((a) => (!grup || a.grup === grup) && (!kelas || a.kelas === kelas) && (!risiko || a.risiko === +risiko) && `${a.kode} ${a.simbol} ${a.nama} ${a.kustodian}`.toLowerCase().includes(cari.toLowerCase()));
  const a = pilih ? ASET.find((x) => x.kode === pilih) : null;
  const buka = (k: string) => { setPilih(k); setSkor(penilaian[k]?.skor ?? 50); };
  return <Page title="Katalog 183 Kategori Aset" sub="Seluruh katalog MASTER tab A1: kode, kelas, risiko, target, minimum, likuiditas, kustodian. Skrining disimpan lokal." actions={<button className="portal-btn" onClick={csv}><Download size={14} /> CSV</button>}>
    <div className="portal-grid k4"><Kpi label="Kategori" value="183" sub="14 grup · 10 kelas" /><Kpi label="Watchlist" value={watchlist.length} sub="Pilihan Anda" /><Kpi label="Sudah diskrining" value={Object.keys(penilaian).length} sub="Skor lokal" /><Kpi label="Blacklist N-07–09" value="3" sub="Opsi biner, robot, Ponzi" /></div>
    <Card title="Penyaring" className="portal-mt">
      {/* Letter chips A–N — setara filter huruf Aset.jsx lama */}
      <div className="portal-pill-list" style={{ marginBottom: 8 }}>
        <button type="button" className={grup === "" ? "portal-pill aktif" : "portal-pill"} onClick={() => setGrup("")}>SEMUA</button>
        {GRUP_ASET.map((g) => (
          <button key={g} type="button" className={grup === g ? "portal-pill aktif" : "portal-pill"} onClick={() => setGrup(g)}>{g}</button>
        ))}
      </div>
      <div className="portal-toolbar"><SearchInput value={cari} onChange={setCari} placeholder="Cari kode, simbol, nama, kustodian…" /><select className="portal-select" style={{ width: 120 }} value={grup} onChange={(e) => setGrup(e.target.value)}><option value="">Semua grup</option>{GRUP_ASET.map((g) => <option key={g}>{g}</option>)}</select><select className="portal-select" style={{ width: 150 }} value={kelas} onChange={(e) => setKelas(e.target.value)}><option value="">Semua kelas</option>{KELAS_ASET.map((k) => <option key={k}>{k}</option>)}</select><select className="portal-select" style={{ width: 120 }} value={risiko} onChange={(e) => setRisiko(e.target.value)}><option value="">Semua risiko</option>{[1, 2, 3, 4, 5].map((r) => <option key={r} value={r}>Risiko {r}</option>)}</select></div>
      <div className="portal-table-wrap portal-scroll" style={{ maxHeight: 570 }}><table className="portal-table"><thead><tr><th>Kode</th><th>Simbol / nama</th><th>Grup</th><th>Kelas</th><th>Risiko</th><th>Target</th><th>Min.</th><th>Likuiditas</th><th>Skor</th></tr></thead><tbody>{hasil.map((x) => <tr key={x.kode} onClick={() => buka(x.kode)} style={{ cursor: "pointer" }}><td className="portal-mono">{x.kode}</td><td className="name">{x.simbol}<small style={{ display: "block", fontWeight: 400, color: "var(--p-muted)" }}>{x.nama}</small></td><td>{x.grup}</td><td>{x.kelas}</td><td><Badge tone={x.risiko >= 5 ? "danger" : x.risiko >= 4 ? "warn" : "ok"}>{x.risiko}</Badge></td><td>{x.target}</td><td className="num">{rupiah(x.minimum)}</td><td>{x.likuiditas}</td><td>{penilaian[x.kode]?.skor ?? "—"}</td></tr>)}</tbody></table>{!hasil.length && <Empty>Tidak ada aset yang cocok.</Empty>}</div>
    </Card>
    {a && <Modal title={`${a.kode} · ${a.simbol}`} tutup={() => setPilih(null)}><p className="portal-muted">{a.nama}</p><div className="portal-grid k3 portal-mt"><Field label="Grup / kelas"><input className="portal-input" readOnly value={`${a.grup} / ${a.kelas}`} /></Field><Field label="Risiko"><input className="portal-input" readOnly value={`${a.risiko} / 5`} /></Field><Field label="Bidang"><input className="portal-input" readOnly value={a.bidang} /></Field></div><div className="portal-grid k2 portal-mt"><Field label="Target indikatif"><input className="portal-input" readOnly value={a.target} /></Field><Field label="Minimum"><input className="portal-input" readOnly value={rupiah(a.minimum)} /></Field></div><Field label="Kustodian"><input className="portal-input" readOnly value={a.kustodian} /></Field><Field label="Likuiditas"><input className="portal-input" readOnly value={a.likuiditas} /></Field><div className="portal-section-title">Skrining IPS lokal</div><label className="portal-field">Skor 0–100: {skor}<input type="range" min="0" max="100" value={skor} onChange={(e) => setSkor(+e.target.value)} /></label><label className="portal-check"><input type="checkbox" checked={penilaian[a.kode]?.core ?? false} onChange={(e) => nilaiAset(a.kode, skor, e.target.checked)} /> Masuk kelompok Core</label><div className="portal-actions portal-mt"><button className="portal-btn primary" onClick={() => nilaiAset(a.kode, skor, penilaian[a.kode]?.core ?? false)}>Simpan skor</button><button className="portal-btn" onClick={() => watch(a.kode)}><Star size={14} />{watchlist.includes(a.kode) ? "Hapus watchlist" : "Watchlist"}</button></div><p className="portal-note portal-mt">Target dan likuiditas adalah data katalog, bukan janji hasil. N-07/N-08/N-09 ditandai blacklist oleh kerangka portal.</p></Modal>}
    <SourceNote>183 kategori dari MASTER_Holding_Investasi.xlsx tab A1. Skor skrining Anda disimpan di perangkat ini.</SourceNote>
  </Page>;
}
