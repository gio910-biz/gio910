import { useMemo, useState } from "react";
import { Bot } from "lucide-react";
import { AGEN } from "../../data";
import entities from "../../data/entities.json";
import { useKerja } from "../../lib/kerja";
import { ASET, rupiah } from "../../components/data";
import { useMod } from "../../components/store";
import { Badge, Card, Empty, Field, Kpi, Page, SearchInput, SourceNote, Tabs } from "../../components/shell";
import { unduh } from "../../components/shell";

const TABS = [["katalog", "1 · 183 Aset & IPS"], ["valuasi", "2 · Valuasi"], ["dd", "3 · Deal & 5-Pilar DD"], ["ic", "4 · Komite Investasi"], ["trade", "5 · Eksekusi & NAV"], ["risiko", "6 · Risiko & Agen AI"]] as const;
const PILAR = ["Legal", "Keuangan", "Pajak", "Operasional", "ESG"];
const TAHAP = ["Intake", "Skrining", "DD", "IC", "Closing", "Monitoring", "Ditolak"] as const;

export function Investasi() {
  const [tab, setTab] = useState<(typeof TABS)[number][0]>("katalog");
  const m = useMod();
  const posisi = useMemo(() => {
    const p: Record<string, { qty: number; nilai: number }> = {};
    for (const t of m.transaksi) {
      const tanda = t.jenis === "Beli" ? 1 : -1;
      p[t.aset] ??= { qty: 0, nilai: 0 };
      p[t.aset].qty += tanda * t.qty;
      p[t.aset].nilai += tanda * t.qty * t.harga;
    }
    return p;
  }, [m.transaksi]);
  const nav = Object.values(posisi).reduce((n, p) => n + p.nilai, 0);
  return <Page title="GIO910 Investment Operating System" sub="183 aset, IPS & blacklist, valuasi Bull/Base/Bear, 5-pilar DD, IC, eksekusi, dan rekonsiliasi NAV↔GL. Semua transaksi bersifat simulasi lokal.">
    <div className="portal-grid k5">
      <Kpi label="Aset dimodelkan" value={Object.keys(m.penilaian).length} sub={`${Object.values(m.penilaian).filter((p) => p.core).length} Core`} />
      <Kpi label="Deal pipeline" value={m.deals.length} sub={`${m.deals.filter((d) => d.tahap === "DD").length} due diligence`} />
      <Kpi label="IC terbuka" value={m.ic.filter((i) => i.status === "Terbuka").length} sub={`${m.ic.length} memo`} />
      <Kpi label="NAV lokal" value={rupiah(nav)} sub={`${m.transaksi.length} transaksi`} />
      <Kpi label="Guardrail" value={`${m.deals.filter((d) => d.tahap === "Ditolak").length} ditolak`} sub="Bukan rekomendasi investasi" />
    </div>
    <div className="portal-mt"><Tabs tabs={TABS} aktif={tab} pilih={setTab} /></div>
    {tab === "katalog" && <KatalogIPS />}
    {tab === "valuasi" && <Valuasi />}
    {tab === "dd" && <Pipeline />}
    {tab === "ic" && <Komite />}
    {tab === "trade" && <Trade posisi={posisi} nav={nav} />}
    {tab === "risiko" && <Risiko posisi={posisi} />}
    {/* Port dari Investasi.jsx lama: sumber pendanaan, target stakeholder, entitas dalam mandat */}
    <div className="portal-grid k2 portal-mt">
      <Card title="Sumber pendanaan (18 instrumen)">
        <div className="portal-pill-list">
          {["Kas Internal & Laba Ditahan", "Dividen Anak Usaha", "Pinjaman Bank Modal Kerja", "Obligasi Korporasi / MTN", "Sukuk Ijarah / Mudharabah", "Investor Strategis Privat", "Venture / Angel Co-Investment", "Joint Venture", "Seed & Early Stage", "Private Equity", "Convertible Note", "Crowdfunding Syariah", "Imbal Hasil Sewa", "Royalty & Lisensi", "Insentif Fiskal", "Retensi Ekspor", "Penjualan Aset", "Kas Kelebihan"].map((x) => (
            <span key={x} className="portal-pill">{x}</span>
          ))}
        </div>
      </Card>
      <Card title="Target stakeholder">
        <div className="portal-pill-list">
          {["Pemegang Saham Pendiri", "Calon Investor Publik", "Dewan Komisaris & Komite Audit", "Direksi & Manajemen Holding", "General Manager & Staf 7 PT", "Pelanggan Gerai & Vending", "Dropshipper & Reseller", "Mitra Lokasi", "Karyawan & Keluarga", "Kreditur Bank", "Regulator OJK/DJP", "Masyarakat & Media"].map((x) => (
            <span key={x} className="portal-pill">{x}</span>
          ))}
        </div>
      </Card>
    </div>
    <Card title="Entitas dalam mandat" className="portal-mt">
      <div className="portal-card-grid">
        {(entities as Array<{ short_name: string; entity_type: string; color: string }>).map((e) => (
          <div key={e.short_name} className="portal-mini-card" style={{ textAlign: "left", borderTop: `3px solid ${e.color}` }}>
            <b style={{ color: e.color }}>{e.short_name}</b> · {e.entity_type}
          </div>
        ))}
      </div>
    </Card>
    <SourceNote>Katalog dan kerangka IPS mengikuti portal. Harga, transaksi, voting, dan NAV di bawah adalah simulasi tersimpan lokal—bukan data pasar/transaksi nyata.</SourceNote>
  </Page>;
}

function KatalogIPS() {
  const m = useMod();
  const [cari, setCari] = useState("");
  const [pilih, setPilih] = useState(ASET[0].kode);
  const a = ASET.find((x) => x.kode === pilih)!;
  const p = m.penilaian[pilih];
  const blacklist = ["N-07", "N-08", "N-09"].includes(a.kode);
  const hasil = ASET.filter((x) => `${x.kode} ${x.simbol} ${x.nama}`.toLowerCase().includes(cari.toLowerCase())).slice(0, 50);
  return <div className="portal-grid k2">
    <Card title="Katalog & watchlist"><div className="portal-toolbar"><SearchInput value={cari} onChange={setCari} placeholder="Cari aset…" /></div><div className="portal-scroll" style={{ maxHeight: 450 }}>{hasil.map((x) => <button key={x.kode} type="button" className={`portal-asset-row ${pilih === x.kode ? "aktif" : ""}`} onClick={() => setPilih(x.kode)}><span><b>{x.kode}</b> {x.simbol}</span><span>{m.penilaian[x.kode]?.skor ?? "—"}/100</span></button>)}</div></Card>
    <Card title={`${a.kode} · ${a.simbol}`} sub={`${a.kelas} · risiko ${a.risiko}/5`} actions={<button className="portal-btn" onClick={() => m.watch(a.kode)}>{m.watchlist.includes(a.kode) ? "Hapus watchlist" : "+ Watchlist"}</button>}>
      <div className="portal-stat-row"><span>Nama</span><b>{a.nama}</b></div><div className="portal-stat-row"><span>Target indikatif</span><b>{a.target}</b></div><div className="portal-stat-row"><span>Minimum / kustodian</span><b>{rupiah(a.minimum)} · {a.kustodian}</b></div>
      <div className="portal-stat-row"><span>Status IPS</span><b>{blacklist ? <Badge tone="danger">Blacklist</Badge> : p?.core ? <Badge tone="ok">Core</Badge> : <Badge tone="warn">Satellite</Badge>}</b></div>
      {!blacklist && <><Field label={`Skor skrining: ${p?.skor ?? 50}`}><input type="range" min="0" max="100" value={p?.skor ?? 50} onChange={(e) => m.nilaiAset(a.kode, +e.target.value, p?.core ?? false)} /></Field><label className="portal-check"><input type="checkbox" checked={p?.core ?? false} onChange={(e) => m.nilaiAset(a.kode, p?.skor ?? 50, e.target.checked)} /> Layak masuk kelompok Core</label></>}
      {blacklist && <p className="portal-note warn portal-mt">Instrumen ini termasuk larangan IPS N-07–N-09. Jangan masukkan ke pipeline.</p>}
      <button className="portal-btn primary portal-mt" disabled={blacklist} onClick={() => m.tambahDeal({ nama: `Intake ${a.simbol}`, aset: a.kode, nilai: a.minimum })}>Buat intake deal dari aset</button>
    </Card>
  </div>;
}

function Valuasi() {
  const m = useMod();
  const [aset, setAset] = useState(ASET[10].kode);
  const [modal, setModal] = useState(1000000000);
  const [arus, setArus] = useState(140000000);
  const [tahun, setTahun] = useState(5);
  const [diskon, setDiskon] = useState(10);
  const [exit, setExit] = useState(1.1);
  const hitung = (faktor: number) => {
    let npv = -modal;
    for (let t = 1; t <= tahun; t++) npv += (arus * faktor) / (1 + diskon / 100) ** t;
    const terminal = (modal * exit * faktor) / (1 + diskon / 100) ** tahun;
    const masuk = arus * faktor * tahun + modal * exit * faktor;
    return { npv: npv + terminal, moic: masuk / modal, masuk };
  };
  const simpan = () => { m.tambahDeal({ nama: `Model valuasi ${aset}`, aset, nilai: modal }); };
  return <Card title="Model valuasi Bull / Base / Bear" sub="NPV arus kas + terminal value. Input sepenuhnya asumsi Anda.">
    <div className="portal-form-row"><Field label="Aset"><select className="portal-select" value={aset} onChange={(e) => setAset(e.target.value)}>{ASET.filter((a) => a.risiko <= 4).map((a) => <option key={a.kode} value={a.kode}>{a.kode} · {a.simbol}</option>)}</select></Field><Field label="Modal (Rp)"><input className="portal-input" type="number" value={modal} onChange={(e) => setModal(+e.target.value)} /></Field></div>
    <div className="portal-form-row"><Field label="Arus kas tahunan (Rp)"><input className="portal-input" type="number" value={arus} onChange={(e) => setArus(+e.target.value)} /></Field><Field label="Tahun"><input className="portal-input" type="number" value={tahun} onChange={(e) => setTahun(+e.target.value)} /></Field></div>
    <div className="portal-form-row"><Field label="Diskonto (%)"><input className="portal-input" type="number" value={diskon} onChange={(e) => setDiskon(+e.target.value)} /></Field><Field label="Exit multiple (x modal)"><input className="portal-input" type="number" step="0.05" value={exit} onChange={(e) => setExit(+e.target.value)} /></Field></div>
    <div className="portal-grid k3 portal-mt">{[["Bear", 0.65], ["Base", 1], ["Bull", 1.35]].map(([n, f]) => { const h = hitung(f as number); return <Kpi key={n as string} label={n as string} value={`${h.moic.toFixed(2)}x`} sub={`NPV ${rupiah(h.npv)}`} />; })}</div>
    <button className="portal-btn primary portal-mt" onClick={simpan}>Simpan sebagai intake deal</button>
    <p className="portal-note portal-mt">Model tidak memakai harga live dan tidak menghasilkan rekomendasi beli/jual otomatis.</p>
  </Card>;
}

function Pipeline() {
  const m = useMod();
  const [f, setF] = useState({ nama: "", aset: ASET[10].kode, nilai: 0 });
  return <div className="portal-grid k2"><Card title="Intake deal"><div className="portal-form"><Field label="Nama deal"><input className="portal-input" value={f.nama} onChange={(e) => setF({ ...f, nama: e.target.value })} /></Field><Field label="Aset"><select className="portal-select" value={f.aset} onChange={(e) => setF({ ...f, aset: e.target.value })}>{ASET.filter((a) => a.risiko <= 4).map((a) => <option key={a.kode} value={a.kode}>{a.kode} · {a.simbol}</option>)}</select></Field><Field label="Nilai estimasi (Rp)"><input className="portal-input" type="number" value={f.nilai} onChange={(e) => setF({ ...f, nilai: +e.target.value })} /></Field><button className="portal-btn primary" onClick={() => { if (!f.nama.trim()) return; m.tambahDeal(f); setF({ ...f, nama: "", nilai: 0 }); }}>Tambah deal</button></div></Card>
    <Card title="Pipeline & 5-pilar DD"><div className="portal-scroll" style={{ maxHeight: 500 }}>{m.deals.map((d) => <div key={d.id} className="portal-deal"><div className="portal-flex portal-between"><span><b>{d.nama}</b><small style={{ display: "block" }}>{d.aset} · {rupiah(d.nilai)}</small></span><select className="portal-select" style={{ width: 115, height: 29 }} value={d.tahap} onChange={(e) => m.tahapDeal(d.id, e.target.value as typeof d.tahap)}>{TAHAP.map((t) => <option key={t}>{t}</option>)}</select></div><div className="portal-dd">{PILAR.map((p) => <label key={p}><input type="checkbox" checked={!!d.dd[p]} onChange={() => m.ddToggle(d.id, p)} /> {p}</label>)}</div><div className="portal-progress"><i style={{ width: `${PILAR.filter((p) => d.dd[p]).length / 5 * 100}%` }} /></div></div>)}{!m.deals.length && <Empty>Belum ada deal.</Empty>}</div></Card></div>;
}

function Komite() {
  const m = useMod();
  const [f, setF] = useState({ deal: m.deals[0]?.id ?? "", judul: "", rekomendasi: "" });
  const [voter, setVoter] = useState("Pemilik");
  return (
    <div className="portal-grid k2">
      <Card title="Buat IC memo">
        <div className="portal-form">
          <Field label="Deal"><select className="portal-select" value={f.deal} onChange={(e) => setF({ ...f, deal: e.target.value })}>{m.deals.map((d) => <option key={d.id} value={d.id}>{d.id} · {d.nama}</option>)}</select></Field>
          <Field label="Judul memo"><input className="portal-input" value={f.judul} onChange={(e) => setF({ ...f, judul: e.target.value })} /></Field>
          <Field label="Rekomendasi / syarat"><textarea className="portal-textarea" value={f.rekomendasi} onChange={(e) => setF({ ...f, rekomendasi: e.target.value })} /></Field>
          <button className="portal-btn primary" onClick={() => { if (!f.deal || !f.judul.trim()) return; m.buatIC(f); setF({ ...f, judul: "", rekomendasi: "" }); }}>Buat memo</button>
        </div>
      </Card>
      <Card title="Voting & keputusan">
        <div className="portal-scroll" style={{ maxHeight: 500 }}>
          {m.ic.map((i) => {
            const v = Object.values(i.voting);
            const setuju = v.filter((x) => x === "setuju").length;
            const tolak = v.filter((x) => x === "tolak").length;
            return (
              <div key={i.id} className="portal-deal">
                <div className="portal-flex portal-between">
                  <span><b>{i.judul}</b><small style={{ display: "block" }}>{i.deal} · {i.rekomendasi}</small></span>
                  <Badge tone={i.status === "Disetujui" ? "ok" : i.status === "Ditolak" ? "danger" : "warn"}>{i.status}</Badge>
                </div>
                <div className="portal-stat-row"><span>Voting</span><b>{setuju} setuju · {tolak} tolak · {v.length - setuju - tolak} abstain</b></div>
                {i.status === "Terbuka" && (
                  <>
                    <Field label="Pemilih"><input className="portal-input" value={voter} onChange={(e) => setVoter(e.target.value)} /></Field>
                    <div className="portal-actions">
                      <button className="portal-btn ok" onClick={() => m.voteIC(i.id, voter, "setuju")}>Setuju</button>
                      <button className="portal-btn danger" onClick={() => m.voteIC(i.id, voter, "tolak")}>Tolak</button>
                      <button className="portal-btn" onClick={() => m.voteIC(i.id, voter, "abstain")}>Abstain</button>
                      <button className="portal-btn" onClick={() => m.tutupIC(i.id, true)}>Sah-kan</button>
                      <button className="portal-btn ghost" onClick={() => m.tutupIC(i.id, false)}>Tolak final</button>
                    </div>
                  </>
                )}
              </div>
            );
          })}
          {!m.ic.length && <Empty>Belum ada IC memo.</Empty>}
        </div>
      </Card>
    </div>
  );
}

function Trade({ posisi, nav }: { posisi: Record<string, { qty: number; nilai: number }>; nav: number }) {
  const m = useMod();
  const [f, setF] = useState({ tanggal: new Date().toISOString().slice(0, 10), aset: ASET[10].kode, jenis: "Beli" as "Beli" | "Jual", qty: 1, harga: 1000000, biaya: 0 });
  return <div className="portal-grid k2"><Card title="Catat transaksi" sub="Membuat jurnal aset/kas otomatis"><div className="portal-form"><div className="portal-form-row"><Field label="Tanggal"><input className="portal-input" type="date" value={f.tanggal} onChange={(e) => setF({ ...f, tanggal: e.target.value })} /></Field><Field label="Jenis"><select className="portal-select" value={f.jenis} onChange={(e) => setF({ ...f, jenis: e.target.value as typeof f.jenis })}><option>Beli</option><option>Jual</option></select></Field></div><Field label="Aset"><select className="portal-select" value={f.aset} onChange={(e) => setF({ ...f, aset: e.target.value })}>{ASET.filter((a) => a.risiko <= 4).map((a) => <option key={a.kode} value={a.kode}>{a.kode} · {a.simbol}</option>)}</select></Field><div className="portal-form-row"><Field label="Qty"><input className="portal-input" type="number" value={f.qty} onChange={(e) => setF({ ...f, qty: +e.target.value })} /></Field><Field label="Harga satuan"><input className="portal-input" type="number" value={f.harga} onChange={(e) => setF({ ...f, harga: +e.target.value })} /></Field></div><Field label="Biaya"><input className="portal-input" type="number" value={f.biaya} onChange={(e) => setF({ ...f, biaya: +e.target.value })} /></Field><button className="portal-btn primary" onClick={() => m.tambahTransaksi(f)}>Catat transaksi</button></div></Card>
    <Card title="Posisi & rekonsiliasi NAV↔GL" actions={<button className="portal-btn" onClick={() => unduh("jurnal.csv", "Tanggal,Ref,Keterangan,Dr,Cr,Jumlah\n" + m.jurnal.map((j) => [j.tanggal, j.ref, `"${j.ket}"`, j.dr, j.cr, j.jumlah].join(",")).join("\n"), "text/csv")}>Ekspor jurnal</button>}>
      <div className="portal-stat-row"><span>NAV posisi</span><b>{rupiah(nav)}</b></div>
      {Object.entries(posisi).map(([k, p]) => <div key={k} className="portal-stat-row"><span>{k} · {p.qty} unit</span><b>{rupiah(p.nilai)}</b></div>)}
      <div className="portal-table-wrap portal-scroll portal-mt" style={{ maxHeight: 240 }}><table className="portal-table"><thead><tr><th>Tanggal</th><th>Ref</th><th>Ket.</th><th>Dr</th><th>Cr</th><th className="num">Jumlah</th></tr></thead><tbody>{m.jurnal.slice(0, 15).map((j) => <tr key={j.id}><td>{j.tanggal}</td><td className="portal-mono">{j.ref}</td><td>{j.ket}</td><td>{j.dr}</td><td>{j.cr}</td><td className="num">{rupiah(j.jumlah)}</td></tr>)}</tbody></table></div>
    </Card></div>;
}

function Risiko({ posisi }: { posisi: Record<string, { qty: number; nilai: number }> }) {
  const buatTugas = useKerja((s) => s.buatTugas);
  const total = Object.values(posisi).reduce((n, p) => n + p.nilai, 0) || 1;
  const [ran, setRan] = useState<Record<string, string>>({});
  return <div className="portal-grid k2"><Card title="Konsentrasi & guardrail" sub="Batas bobot 10% per posisi (ilustrasi)">{Object.entries(posisi).map(([k, p]) => { const pct = p.nilai / total * 100; return <div key={k} className="portal-stat-row"><span>{k}</span><span className={pct > 10 ? "portal-danger" : ""}>{pct.toFixed(1)}% {pct > 10 ? "· breach" : "· OK"}</span></div>; })}{!Object.keys(posisi).length && <Empty>Belum ada posisi untuk diuji.</Empty>}</Card>
    <Card title="30 agen AI" sub="Menjalankan tugas lokal, bukan klaim eksekusi server"><div className="portal-scroll" style={{ maxHeight: 420 }}>{AGEN.map((a) => <div key={a.id} className="portal-stat-row"><span>{a.id} · {a.nama}<small style={{ display: "block" }}>{ran[a.id] ?? "Siap"} · {a.unit}</small></span><button className="portal-btn" onClick={() => { setRan((r) => ({ ...r, [a.id]: "Tugas dibuat" })); buatTugas({ sasaran: { jenis: "anggota", id: a.id }, pic: a.id, judul: `Analisis risiko · ${a.id}`, uraian: "Tinjau posisi, konsistensi NAV/GL dan guardrail IPS.", prioritas: "normal", tenggat: null }); }}><Bot size={13} /> Jalankan</button></div>)}</div></Card></div>;
}
