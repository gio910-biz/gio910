import { useState } from "react";
import { ANGGOTA_ID, LANTAI, ORANG, AGEN } from "../../data";
import tasksSeed from "../../data/tasks.json";
import { useKerja } from "../../lib/kerja";
import { useMod } from "../../components/store";
import { Badge, Card, Empty, Field, Kpi, Page, SearchInput, SourceNote, Tabs } from "../../components/shell";

export function Tugas() {
  const tugas = useKerja((s) => s.tugas);
  const kontak = useMod((s) => s.kontak);
  const tiket = useMod((s) => s.tiket);
  const buatTugas = useKerja((s) => s.buatTugas);
  const ubahTugas = useKerja((s) => s.ubahTugas);
  const tambahKontak = useMod((s) => s.tambahKontak);
  const tambahTiket = useMod((s) => s.tambahTiket);
  const statusTiket = useMod((s) => s.statusTiket);
  const [tab, setTab] = useState<"kode" | "tugas" | "crm" | "fasilitas">("kode");
  const [cari, setCari] = useState("");
  const [f, setF] = useState({ judul: "", pic: ORANG[0].id, uraian: "", prioritas: "normal" as "normal" | "penting" | "mendesak" });
  const [k, setK] = useState({ nama: "", org: "", email: "", jenis: "Mitra" as const, tahap: "Baru" });
  const [t, setT] = useState({ judul: "", lokasi: LANTAI[2].ruang[0].nama, prioritas: "Sedang" as "Rendah" | "Sedang" | "Tinggi" });
  const hasilKode = (tasksSeed as Array<Record<string, string>>).filter((x) => Object.values(x).join(" ").toLowerCase().includes(cari.toLowerCase()));
  return <Page title="Pembagian Tugas, CRM & Fasilitas" sub="Daftar terpadu 23 kode tugas holding (TGS-001…023), papan kanban, mitra CRM, dan tiket fasilitas dalam satu halaman.">
    <div className="portal-grid k4"><Kpi label="Kode tugas resmi" value={(tasksSeed as unknown[]).length} sub="TGS-001 … TGS-023" /><Kpi label="Tugas kanban aktif" value={tugas.filter((t) => t.status !== "selesai" && t.status !== "dibatalkan").length} sub={`${tugas.length} total lokal`} /><Kpi label="Kontak CRM" value={kontak.length} sub="Mitra & calon mitra" /><Kpi label="Tiket terbuka" value={tiket.filter((t) => t.status !== "Selesai").length} sub="Fasilitas kantor" /></div>
    <div className="portal-mt"><Tabs tabs={[["kode", `📋 Daftar Tugas Terpadu (${(tasksSeed as unknown[]).length} Kode)`], ["tugas", "Papan kerja"], ["crm", "CRM Mitra"], ["fasilitas", "Tiket fasilitas"]]} aktif={tab} pilih={setTab} /></div>
    {tab === "kode" && (
      <Card title="Daftar Tugas Terpadu Holding (23 Kode Tugas)" sub="Kategori, mode, pelaksana, bukti, dan status — data resmi dari tasks.json" className="portal-mt">
        <div className="portal-toolbar"><SearchInput value={cari} onChange={setCari} placeholder="Cari kode, kategori, tugas, pelaksana…" /></div>
        <div className="portal-table-wrap portal-scroll" style={{ maxHeight: 560 }}>
          <table className="portal-table">
            <thead><tr><th>Kode</th><th>Kategori</th><th>Tugas</th><th>Mode</th><th>Pelaksana</th><th>Bukti</th><th>Status</th></tr></thead>
            <tbody>
              {hasilKode.map((x) => (
                <tr key={x.Kode}>
                  <td className="portal-mono">{x.Kode}</td>
                  <td style={{ fontSize: 11.5 }}>{x.Kategori}</td>
                  <td className="name" style={{ fontSize: 12 }}>{x.Tugas}</td>
                  <td><Badge tone={x.Mode === "AI" ? "info" : x.Mode === "Hybrid" ? "warn" : ""}>{x.Mode}</Badge></td>
                  <td style={{ fontSize: 11.5 }}>{x.Pelaksana}</td>
                  <td style={{ fontSize: 11.5, color: "var(--p-muted)" }}>{x.Bukti}</td>
                  <td><Badge tone={x.Status === "Aktif" ? "ok" : ""}>{x.Status}</Badge></td>
                </tr>
              ))}
            </tbody>
          </table>
          {!hasilKode.length && <Empty>Tidak ada kode tugas yang cocok.</Empty>}
        </div>
      </Card>
    )}
    {tab === "tugas" && <><Card title="Tugas baru"><div className="portal-form"><div className="portal-form-row"><Field label="Judul"><input className="portal-input" value={f.judul} onChange={(e) => setF({ ...f, judul: e.target.value })} /></Field><Field label="Penanggung jawab"><select className="portal-select" value={f.pic} onChange={(e) => setF({ ...f, pic: e.target.value })}>{[...ORANG, ...AGEN].map((a) => <option key={a.id} value={a.id}>{a.nama} · {a.agen ? "AI" : a.jabatan}</option>)}</select></Field></div><Field label="Uraian"><textarea className="portal-textarea" value={f.uraian} onChange={(e) => setF({ ...f, uraian: e.target.value })} /></Field><button className="portal-btn primary" onClick={() => { if (!f.judul.trim()) return; buatTugas({ sasaran: { jenis: "anggota", id: f.pic }, pic: f.pic, judul: f.judul, uraian: f.uraian, prioritas: f.prioritas, tenggat: null }); setF({ ...f, judul: "", uraian: "" }); }}>Buat tugas</button></div></Card>
      <Card title="Papan kerja" className="portal-mt"><div className="portal-kanban">{(["ditugaskan", "dikerjakan", "selesai"] as const).map((st) => <div key={st}><h3>{st}</h3>{tugas.filter((t) => t.status === st).map((t) => <article key={t.id}><b>{t.judul}</b><p>{t.uraian}</p><small>{t.pic ? ANGGOTA_ID[t.pic]?.nama : "Belum ditentukan"}</small><div className="portal-actions">{st !== "ditugaskan" && <button className="portal-btn ghost" onClick={() => ubahTugas(t.id, st === "selesai" ? "dikerjakan" : "ditugaskan")}>Kembali</button>}{st !== "selesai" && <button className="portal-btn ok" onClick={() => ubahTugas(t.id, st === "ditugaskan" ? "dikerjakan" : "selesai")}>{st === "ditugaskan" ? "Kerjakan" : "Selesai"}</button>}</div></article>)}{!tugas.some((t) => t.status === st) && <Empty>Kosong</Empty>}</div>)}</div></Card></>}
    {tab === "crm" && <Card title="Kontak CRM"><div className="portal-form"><div className="portal-form-row"><Field label="Nama"><input className="portal-input" value={k.nama} onChange={(e) => setK({ ...k, nama: e.target.value })} /></Field><Field label="Organisasi"><input className="portal-input" value={k.org} onChange={(e) => setK({ ...k, org: e.target.value })} /></Field></div><div className="portal-form-row"><Field label="Email"><input className="portal-input" value={k.email} onChange={(e) => setK({ ...k, email: e.target.value })} /></Field><Field label="Tahap"><input className="portal-input" value={k.tahap} onChange={(e) => setK({ ...k, tahap: e.target.value })} /></Field></div><button className="portal-btn primary" onClick={() => { if (!k.nama.trim()) return; tambahKontak({ ...k }); setK({ ...k, nama: "", org: "", email: "" }); }}>Tambah kontak</button></div><div className="portal-table-wrap portal-mt"><table className="portal-table"><thead><tr><th>Nama</th><th>Organisasi</th><th>Email</th><th>Jenis</th><th>Tahap</th></tr></thead><tbody>{kontak.map((x) => <tr key={x.id}><td className="name">{x.nama}</td><td>{x.org}</td><td>{x.email}</td><td>{x.jenis}</td><td>{x.tahap}</td></tr>)}</tbody></table></div></Card>}
    {tab === "fasilitas" && <Card title="Tiket fasilitas"><div className="portal-form"><div className="portal-form-row"><Field label="Judul"><input className="portal-input" value={t.judul} onChange={(e) => setT({ ...t, judul: e.target.value })} /></Field><Field label="Lokasi"><input className="portal-input" value={t.lokasi} onChange={(e) => setT({ ...t, lokasi: e.target.value })} /></Field></div><Field label="Prioritas"><select className="portal-select" value={t.prioritas} onChange={(e) => setT({ ...t, prioritas: e.target.value as typeof t.prioritas })}><option>Rendah</option><option>Sedang</option><option>Tinggi</option></select></Field><button className="portal-btn primary" onClick={() => { if (!t.judul.trim()) return; tambahTiket({ ...t }); setT({ ...t, judul: "" }); }}>Buat tiket</button></div><div className="portal-table-wrap portal-mt"><table className="portal-table"><thead><tr><th>ID</th><th>Masalah</th><th>Lokasi</th><th>Prioritas</th><th>Status</th></tr></thead><tbody>{tiket.map((x) => <tr key={x.id}><td className="portal-mono">{x.id}</td><td className="name">{x.judul}</td><td>{x.lokasi}</td><td><Badge tone={x.prioritas === "Tinggi" ? "danger" : x.prioritas === "Sedang" ? "warn" : ""}>{x.prioritas}</Badge></td><td><select className="portal-select" style={{ width: 100, height: 28 }} value={x.status} onChange={(e) => statusTiket(x.id, e.target.value as typeof x.status)}>{["Baru", "Proses", "Selesai"].map((s) => <option key={s}>{s}</option>)}</select></td></tr>)}</tbody></table></div></Card>}
    <SourceNote>Modul CRM dan tiket berjalan lokal dan saling terhubung dengan Pusat Kerja serta Denah.</SourceNote>
  </Page>;
}
