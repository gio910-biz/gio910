import { useState } from "react";
import { Download } from "lucide-react";
import { ORANG } from "../../data";
import { COA, rupiah } from "../../components/data";
import { useMod } from "../../components/store";
import { Badge, Card, Field, Kpi, Page, SourceNote, Tabs } from "../../components/shell";
import { unduh } from "../../components/shell";

const TABS = [["scorecard", "Scorecard"], ["closing", "Closing 3101"], ["coa", "COA"], ["pajak", "PPN & e-Faktur"], ["payroll", "Payroll"], ["deposit", "Deposit 2101"], ["ar", "AR Aging"], ["procurement", "Procurement"], ["audit", "Audit & RBAC"], ["struktur", "Struktur Grup"], ["pendanaan", "18 Pendanaan"], ["stakeholder", "Stakeholder 360"], ["hr", "HR & 30 AI"]] as const;
type Tab = (typeof TABS)[number][0];

export function RCOS() {
  const [tab, setTab] = useState<Tab>("scorecard");
  const m = useMod();
  const debit = m.jurnal.reduce((n, j) => n + j.jumlah, 0);
  return <Page title="RCOS · Unified Command Center" sub="Scorecard, closing, pajak, payroll, deposit, AR, procurement, audit, struktur, pendanaan, stakeholder, dan HR. Jurnal lokal selalu seimbang Dr = Cr.">
    <div className="portal-grid k5"><Kpi label="Entitas" value="7" sub="HOLD + 6 PT" /><Kpi label="COA" value="51" sub="PSAK 65/71" /><Kpi label="Jurnal lokal" value={m.jurnal.length} sub={`${rupiah(debit)} debet`} /><Kpi label="Periode" value={m.params.periodeTerkunci ? "Terkunci" : "Terbuka"} sub="Kunci di Parameter" /><Kpi label="Order / deal" value={`${m.orders.length} / ${m.deals.length}`} sub="Data modul" /></div>
    <div className="portal-mt"><Tabs tabs={TABS} aktif={tab} pilih={setTab} /></div>
    {tab === "scorecard" && <Scorecard />}
    {tab === "closing" && <Closing />}
    {tab === "coa" && <Card title="Chart of Accounts" sub="12 akun utama yang dipakai modul"><div className="portal-table-wrap"><table className="portal-table"><thead><tr><th>Kode</th><th>Akun</th><th>Kelompok</th><th>Saldo jurnal lokal</th></tr></thead><tbody>{COA.map(([k, n]) => { const saldo = m.jurnal.filter((j) => j.dr === k).reduce((s, j) => s + j.jumlah, 0) - m.jurnal.filter((j) => j.cr === k).reduce((s, j) => s + j.jumlah, 0); return <tr key={k}><td className="portal-mono">{k}</td><td className="name">{n}</td><td>{k[0] === "1" ? "Aset" : k[0] === "2" ? "Liabilitas" : k[0] === "3" ? "Ekuitas" : k[0] === "4" ? "Pendapatan" : "Beban"}</td><td className="num">{rupiah(saldo)}</td></tr>; })}</tbody></table></div></Card>}
    {tab === "pajak" && <Pajak />}
    {tab === "payroll" && <Payroll />}
    {tab === "deposit" && <Deposit />}
    {tab === "ar" && <AR />}
    {tab === "procurement" && <Procurement />}
    {tab === "audit" && <Audit />}
    {tab === "struktur" && <StrukturMini />}
    {tab === "pendanaan" && <Pendanaan />}
    {tab === "stakeholder" && <Stakeholder />}
    {tab === "hr" && <HR />}
    <SourceNote>RCOS adalah implementasi lokal dari modul enterprise portal. Tidak ada koneksi ke Supabase produksi, e-Faktur, payroll bank, atau sistem pajak.</SourceNote>
  </Page>;
}

function Scorecard() {
  const m = useMod();
  const masuk = m.jurnal.filter((j) => j.dr === "1101").reduce((n, j) => n + j.jumlah, 0);
  const keluar = m.jurnal.filter((j) => j.cr === "1101").reduce((n, j) => n + j.jumlah, 0);
  const kas = masuk - keluar;
  const beban = m.jurnal.filter((j) => ["5101", "5201", "5301"].includes(j.dr)).reduce((n, j) => n + j.jumlah, 0);
  const sales = m.orders.filter((o) => o.status === "Lunas").reduce((n, o) => n + o.total, 0);
  return <div className="portal-grid k3"><Card title="Kas & operasi"><div className="portal-stat-row"><span>Kas neto lokal</span><b>{rupiah(kas)}</b></div><div className="portal-stat-row"><span>Pendapatan order</span><b>{rupiah(sales)}</b></div><div className="portal-stat-row"><span>Beban tercatat</span><b>{rupiah(beban)}</b></div></Card><Card title="Kepatuhan"><div className="portal-stat-row"><span>Periode</span><b>{m.params.periodeTerkunci ? "Terkunci" : "Terbuka"}</b></div><div className="portal-stat-row"><span>Mode PPN</span><b>{m.params.ppn}%</b></div><div className="portal-stat-row"><span>PPh final</span><b>{m.params.pph}%</b></div></Card><Card title="Sumber daya"><div className="portal-stat-row"><span>SDM / AI</span><b>{ORANG.length} / 30</b></div><div className="portal-stat-row"><span>Tugas / deal</span><b>{m.tiket.length} / {m.deals.length}</b></div><div className="portal-stat-row"><span>Vendor</span><b>{m.vendors.length}</b></div></Card></div>;
}

function Closing() {
  const m = useMod();
  const [f, setF] = useState({ tanggal: new Date().toISOString().slice(0, 10), ref: "", ket: "", dr: "1101", cr: "3101", jumlah: 0 });
  const totalDr = m.jurnal.reduce((n, j) => n + j.jumlah, 0);
  const totalCr = m.jurnal.reduce((n, j) => n + j.jumlah, 0);
  return <div className="portal-grid k2"><Card title="Entri jurnal" sub="Dr dan Cr harus akun berbeda, jumlah > 0"><div className="portal-form"><div className="portal-form-row"><Field label="Tanggal"><input className="portal-input" type="date" value={f.tanggal} onChange={(e) => setF({ ...f, tanggal: e.target.value })} /></Field><Field label="Ref"><input className="portal-input" value={f.ref} onChange={(e) => setF({ ...f, ref: e.target.value })} placeholder="Otomatis jika kosong" /></Field></div><Field label="Keterangan"><input className="portal-input" value={f.ket} onChange={(e) => setF({ ...f, ket: e.target.value })} /></Field><div className="portal-form-row"><Field label="Debet"><select className="portal-select" value={f.dr} onChange={(e) => setF({ ...f, dr: e.target.value })}>{COA.map(([k, n]) => <option key={k} value={k}>{k} · {n}</option>)}</select></Field><Field label="Kredit"><select className="portal-select" value={f.cr} onChange={(e) => setF({ ...f, cr: e.target.value })}>{COA.map(([k, n]) => <option key={k} value={k}>{k} · {n}</option>)}</select></Field></div><Field label="Jumlah"><input className="portal-input" type="number" value={f.jumlah} onChange={(e) => setF({ ...f, jumlah: +e.target.value })} /></Field><button className="portal-btn primary" onClick={() => { if (m.tambahJurnal({ ...f, ref: f.ref || `J-${Date.now().toString().slice(-6)}` })) setF({ ...f, ket: "", jumlah: 0, ref: "" }); }}>Posting jurnal</button></div></Card>
    <Card title="Closing 3101 & buku besar" actions={<button className="portal-btn" onClick={() => unduh("jurnal-rcos.csv", "Tanggal,Ref,Keterangan,Dr,Cr,Jumlah\n" + m.jurnal.map((j) => [j.tanggal, j.ref, `"${j.ket}"`, j.dr, j.cr, j.jumlah].join(",")).join("\n"), "text/csv")}><Download size={13} /> CSV</button>}><div className="portal-stat-row"><span>Total Debet = Kredit</span><b>{rupiah(totalDr)} = {rupiah(totalCr)}</b></div><div className="portal-stat-row"><span>Kunci periode</span><b>{m.params.periodeTerkunci ? <Badge tone="danger">Terkunci</Badge> : <Badge tone="ok">Terbuka</Badge>}</b></div><div className="portal-table-wrap portal-scroll" style={{ maxHeight: 330 }}><table className="portal-table"><thead><tr><th>Ref</th><th>Ket.</th><th>Dr</th><th>Cr</th><th className="num">Jumlah</th></tr></thead><tbody>{m.jurnal.slice(0, 25).map((j) => <tr key={j.id}><td className="portal-mono">{j.ref}</td><td>{j.ket}</td><td>{j.dr}</td><td>{j.cr}</td><td className="num">{rupiah(j.jumlah)}</td></tr>)}</tbody></table></div></Card></div>;
}

function Pajak() {
  const m = useMod();
  const [dpp, setDpp] = useState(10000000);
  const ppn = dpp * m.params.ppn / 100;
  const pph = dpp * m.params.pph / 100;
  return <Card title="Kalkulator PPN & PPh" sub="Simulasi, bukan penerbitan faktur pajak"><Field label="DPP (Rp)"><input className="portal-input" type="number" value={dpp} onChange={(e) => setDpp(+e.target.value)} /></Field><div className="portal-stat-row portal-mt"><span>PPN {m.params.ppn}%</span><b>{rupiah(ppn)}</b></div><div className="portal-stat-row"><span>PPh final {m.params.pph}%</span><b>{rupiah(pph)}</b></div><div className="portal-stat-row"><span>Total tagihan (DPP + PPN)</span><b>{rupiah(dpp + ppn)}</b></div><p className="portal-note portal-mt">e-Faktur dan rekonsiliasi pajak produksi membutuhkan backend dan kredensial resmi. Ubah tarif di Pusat Parameter.</p></Card>;
}

function Payroll() {
  const m = useMod();
  const [pilih, setPilih] = useState(ORANG[0].id);
  const [gaji, setGaji] = useState(5000000);
  const [tunjangan, setTunjangan] = useState(500000);
  const [potongan, setPotongan] = useState(150000);
  const total = gaji + tunjangan - potongan;
  return <div className="portal-grid k2"><Card title="Hitung payroll"><div className="portal-form"><Field label="Karyawan"><select className="portal-select" value={pilih} onChange={(e) => setPilih(e.target.value)}>{ORANG.map((o) => <option key={o.id} value={o.id}>{o.id} · {o.nama}</option>)}</select></Field><Field label="Gaji pokok"><input className="portal-input" type="number" value={gaji} onChange={(e) => setGaji(+e.target.value)} /></Field><div className="portal-form-row"><Field label="Tunjangan"><input className="portal-input" type="number" value={tunjangan} onChange={(e) => setTunjangan(+e.target.value)} /></Field><Field label="Potongan"><input className="portal-input" type="number" value={potongan} onChange={(e) => setPotongan(+e.target.value)} /></Field></div><div className="portal-stat-row"><span>Take home pay</span><b>{rupiah(total)}</b></div><button className="portal-btn primary" onClick={() => m.tambahJurnal({ tanggal: new Date().toISOString().slice(0, 10), ref: `PAY-${pilih}`, ket: `Payroll ${ORANG.find((o) => o.id === pilih)?.nama}`, dr: "5101", cr: "1101", jumlah: total })}>Posting ke jurnal</button></div></Card><Card title="Catatan"><p className="portal-note">Jangan gunakan data gaji contoh sebagai slip nyata. Jurnal payroll lokal akan muncul di Closing 3101 dan COA.</p></Card></div>;
}

function Deposit() {
  const m = useMod();
  const [nilai, setNilai] = useState(5000000);
  const [bunga, setBunga] = useState(3);
  const [bulan, setBulan] = useState(12);
  const hasil = nilai * (1 + bunga / 100 * bulan / 12);
  return <Card title="Deposit 2101 & simulasi imbal hasil"><Field label="Nominal (Rp)"><input className="portal-input" type="number" value={nilai} onChange={(e) => setNilai(+e.target.value)} /></Field><div className="portal-form-row"><Field label="Imbal hasil / tahun (%)"><input className="portal-input" type="number" value={bunga} onChange={(e) => setBunga(+e.target.value)} /></Field><Field label="Tenor (bulan)"><input className="portal-input" type="number" value={bulan} onChange={(e) => setBulan(+e.target.value)} /></Field></div><div className="portal-stat-row portal-mt"><span>Estimasi nilai akhir</span><b>{rupiah(hasil)}</b></div><div className="portal-stat-row"><span>Estimasi imbal hasil</span><b>{rupiah(hasil - nilai)}</b></div><p className="portal-note portal-mt">Ini simulasi, bukan deposit bank. Pencatatan deposit produksi perlu rekening dan bukti resmi.</p><button className="portal-btn portal-mt" onClick={() => m.tambahJurnal({ tanggal: new Date().toISOString().slice(0, 10), ref: "DEP-2101", ket: "Pencatatan deposit pelanggan", dr: "1101", cr: "2101", jumlah: nilai })}>Contoh jurnal deposit</button></Card>;
}

function AR() {
  const [inv, setInv] = useLocalAR();
  const [f, setF] = useState({ pelanggan: "", nomor: "", nilai: 0, tempo: 30 });
  return <Card title="AR Aging" sub="Faktur lokal untuk simulasi piutang"><div className="portal-form-row"><Field label="Pelanggan"><input className="portal-input" value={f.pelanggan} onChange={(e) => setF({ ...f, pelanggan: e.target.value })} /></Field><Field label="Nomor faktur"><input className="portal-input" value={f.nomor} onChange={(e) => setF({ ...f, nomor: e.target.value })} /></Field></div><div className="portal-form-row"><Field label="Nilai (Rp)"><input className="portal-input" type="number" value={f.nilai} onChange={(e) => setF({ ...f, nilai: +e.target.value })} /></Field><Field label="Umur (hari)"><input className="portal-input" type="number" value={f.tempo} onChange={(e) => setF({ ...f, tempo: +e.target.value })} /></Field></div><button className="portal-btn primary" onClick={() => { if (!f.pelanggan.trim()) return; setInv([...inv, { ...f, id: Date.now().toString() }]); setF({ pelanggan: "", nomor: "", nilai: 0, tempo: 30 }); }}>Tambah faktur</button><div className="portal-table-wrap portal-mt"><table className="portal-table"><thead><tr><th>Pelanggan</th><th>Faktur</th><th className="num">Nilai</th><th>Bucket</th><th></th></tr></thead><tbody>{inv.map((x) => <tr key={x.id}><td>{x.pelanggan}</td><td>{x.nomor}</td><td className="num">{rupiah(x.nilai)}</td><td><Badge tone={x.tempo > 60 ? "danger" : x.tempo > 30 ? "warn" : "ok"}>{x.tempo > 60 ? "> 60 hari" : x.tempo > 30 ? "31–60 hari" : "0–30 hari"}</Badge></td><td><button className="portal-btn ghost" onClick={() => setInv(inv.filter((y) => y.id !== x.id))}>Hapus</button></td></tr>)}</tbody></table>{!inv.length && <p className="portal-empty">Belum ada faktur lokal.</p>}</div></Card>;
}

function useLocalAR() {
  const [v, setV] = useState<{ id: string; pelanggan: string; nomor: string; nilai: number; tempo: number }[]>(() => { try { return JSON.parse(localStorage.getItem("gio-ar") ?? "[]"); } catch { return []; } });
  const set = (x: typeof v) => { setV(x); try { localStorage.setItem("gio-ar", JSON.stringify(x)); } catch { /* */ } };
  return [v, set] as const;
}

function Procurement() {
  const m = useMod();
  return <Card title="Procurement & vendor" sub="PO lokal dan jurnal beban operasional"><div className="portal-table-wrap"><table className="portal-table"><thead><tr><th>Vendor</th><th>Kategori</th><th>Biaya</th><th>Status</th></tr></thead><tbody>{m.vendors.map((v) => <tr key={v.id}><td className="name">{v.nama}</td><td>{v.kategori}</td><td className="num">{rupiah(v.biaya)} / {v.periode}</td><td><Badge tone={v.status === "Aktif" ? "ok" : "warn"}>{v.status}</Badge></td></tr>)}</tbody></table></div><p className="portal-note portal-mt">Buat PO dan jurnal melalui halaman Vendor & Biaya.</p></Card>;
}

function Audit() {
  const m = useMod();
  const [cek, setCek] = useState<Record<string, boolean>>(() => { try { return JSON.parse(localStorage.getItem("gio-audit") ?? "{}"); } catch { return {}; } });
  const simpan = (k: string) => { const n = { ...cek, [k]: !cek[k] }; setCek(n); localStorage.setItem("gio-audit", JSON.stringify(n)); };
  const items = ["Review akses dan RLS", "Uji rekonsiliasi bank", "Bukti closing & persetujuan", "Review jurnal manual", "Backup dan retensi arsip", "Uji restore dan BCP"];
  return <div className="portal-grid k2"><Card title="Checklist audit">{items.map((x) => <label key={x} className="portal-check" style={{ padding: "6px 0" }}><input type="checkbox" checked={!!cek[x]} onChange={() => simpan(x)} /> {x}</label>)}</Card><Card title="Jejak perubahan lokal"><div className="portal-stat-row"><span>Jurnal</span><b>{m.jurnal.length}</b></div><div className="portal-stat-row"><span>Order</span><b>{m.orders.length}</b></div><div className="portal-stat-row"><span>Deal / IC</span><b>{m.deals.length} / {m.ic.length}</b></div><div className="portal-stat-row"><span>Dokumen arsip</span><b>{m.arsip.length}</b></div><p className="portal-note portal-mt">Checklist audit lokal, bukan pengganti audit independen atau verifikasi RLS produksi.</p></Card></div>;
}

function StrukturMini() {
  return <Card title="Struktur grup & 7 entitas"><div className="portal-card-grid">{[["ENT-HOLD", "PT GIO910 Holding Investasi", "Kas induk & timelock"], ["ENT-SSKAI", "PT Sentra Sistem & Layanan Terpadu", "Sistem & SDM"], ["ENT-DIGIP", "PT Digital & IP", "Lisensi & domain"], ["ENT-PROP", "PT Properti", "Unit & sewa"], ["ENT-AGRI", "PT Aset Produktif & Agri", "Lot & pasokan"], ["ENT-KOLEK", "PT Koleksi & Kustodian", "Brankas & penilaian"], ["ENT-GERAI", "PT Gerai Inovasi Olahan", "Ritel & media"]].map(([k, n, b]) => <div key={k} className="portal-mini-card"><Badge>{k}</Badge><h3 className="portal-mt">{n}</h3><p>{b}</p></div>)}</div></Card>;
}

function Pendanaan() {
  const [v, setV] = useLocalPend();
  const jalur = ["Modal sendiri", "Sukuk / obligasi privat", "Kredit bank", "Equity privat", "Revenue sharing", "Hibah riset", "Vendor financing", "Leasing", "Crowdfunding privat", "Konversi aset", "Joint venture", "Royalti lisensi", "Dividen anak usaha", "Reksa dana", "SBN", "P2P syariah", "Grants ESG", "Strategic partner"];
  return <Card title="18 jalur pendanaan" sub="Kerangka perencanaan; bukan penawaran efek"><div className="portal-card-grid">{jalur.map((j, i) => <label key={j} className="portal-mini-card" style={{ cursor: "pointer" }}><input type="checkbox" checked={!!v[j]} onChange={() => setV({ ...v, [j]: !v[j] })} /> {i + 1}. {j}</label>)}</div></Card>;
}

function useLocalPend() {
  const [v, setV] = useState<Record<string, boolean>>(() => { try { return JSON.parse(localStorage.getItem("gio-pendanaan") ?? "{}"); } catch { return {}; } });
  const set = (x: typeof v) => { setV(x); localStorage.setItem("gio-pendanaan", JSON.stringify(x)); };
  return [v, set] as const;
}

function Stakeholder() {
  const kontak = useMod((s) => s.kontak);
  const clusters = ["Pemilik", "Dewan", "Manajemen", "Karyawan", "Investor", "Bank", "Vendor", "Pelanggan", "Regulator", "Komunitas", "Mitra teknologi", "Media"];
  return <div className="portal-grid k2"><Card title="12 klaster stakeholder"><div className="portal-pill-list">{clusters.map((c) => <Badge key={c}>{c}</Badge>)}</div></Card><Card title="Kontak aktif"><div className="portal-stat-row"><span>Total kontak CRM</span><b>{kontak.length}</b></div><p className="portal-note portal-mt">Tambah dan kelola kontak di Vendor & Biaya atau Pembagian Tugas.</p></Card></div>;
}

function HR() {
  const m = useMod();
  return <div className="portal-grid k3"><Card title="SDM"><div className="portal-stat-row"><span>Posisi resmi</span><b>{ORANG.length}</b></div><div className="portal-stat-row"><span>Eksekutif</span><b>17</b></div><div className="portal-stat-row"><span>Kredit karyawan</span><b>{rupiah(m.params.plafon)}</b></div></Card><Card title="Kuota divisi"><div className="portal-stat-row"><span>Target kuota</span><b>{m.params.kuota}</b></div><div className="portal-stat-row"><span>Tenor maks.</span><b>{m.params.tenor} bulan</b></div><div className="portal-stat-row"><span>Geofence</span><b>{m.params.geofence} m</b></div></Card><Card title="Agen AI"><div className="portal-stat-row"><span>Definisi</span><b>30</b></div><div className="portal-stat-row"><span>Tugas dibuat</span><b>{m.deals.length + m.ic.length}</b></div><div className="portal-stat-row"><span>Status</span><Badge tone="info">Definisi ≠ eksekusi</Badge></div></Card></div>;
}
