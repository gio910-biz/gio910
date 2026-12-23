import { useEffect, useMemo, useState } from "react";
import { Download, Users } from "lucide-react";
import { AGEN, ANGGOTA_ID, LANTAI, ORANG, ruangDari } from "../../data";
import positionsData from "../../data/positions.json";
import agentsData from "../../data/agents.json";
import { useAbsensi } from "../../lib/absensi";
import { Badge, Card, Empty, Field, Kpi, Modal, Page, SearchInput, SourceNote, Tabs, unduh } from "../../components/shell";
import { pergi } from "../../components/shell";
import { entitasDari, level } from "../../components/utils";

/** Posisi eksekutif dari data denah (17 posisi, parentId → hierarki, avatar SVG data-URI). */
type PosisiExec = { id: string; parentId?: string | null; name: string; title: string; unit?: string; floor?: number; color?: string; avatar?: string; tier?: string; active?: boolean };
/** Agen AI (18 definisi) menempel di bawah supervisorId posisi. */
type AgenRow = { id: string; name: string; roleDesc?: string; supervisorId?: string; unitLabel?: string; status?: string };

/** Bangun pohon dari daftar posisi: cari anak per parentId, agen per supervisorId. */
function PohonHierarki({ pilih }: { pilih: (id: string) => void }) {
  const posisi = positionsData as unknown as PosisiExec[];
  const agen = agentsData as unknown as AgenRow[];
  const [tampilkanAgen, setTampilkanAgen] = useState(true);
  const anakDari = (id: string) => posisi.filter((x) => x.parentId === id);
  const akar = posisi.filter((x) => !x.parentId || !posisi.some((y) => y.id === x.parentId));
  const render = (p: PosisiExec, d: number) => (
    <div key={p.id} style={{ marginLeft: d ? 18 : 0, borderLeft: d ? "1px dashed #2a4668" : "none", paddingLeft: d ? 12 : 0 }}>
      <button
        type="button"
        onClick={() => pilih(p.id)}
        style={{
          display: "flex", alignItems: "center", gap: 10, width: "100%", textAlign: "left",
          border: "1px solid var(--p-line)", background: "var(--p-card)", borderRadius: 10,
          padding: "8px 10px", marginBottom: 6, cursor: "pointer", borderLeft: `3px solid ${p.color ?? "#0ea5e9"}`,
        }}
      >
        <img src={p.avatar || ""} alt="" width={34} height={34} style={{ borderRadius: "50%", border: `2px solid ${p.color ?? "#0ea5e9"}`, flex: "none", background: "#0f1d32" }} />
        <span style={{ minWidth: 0, flex: 1 }}>
          <b style={{ display: "block", fontSize: 13 }}>{p.name}</b>
          <small style={{ color: "var(--p-muted)", fontSize: 11 }}>{p.title}{p.unit ? ` · ${p.unit}` : ""}{p.floor != null ? ` · Lt.${p.floor}` : ""}</small>
        </span>
        {p.tier && <Badge tone={p.tier === "Pemilik" || p.tier === "Direktur" ? "ok" : "info"}>{p.tier}</Badge>}
      </button>
      {tampilkanAgen && agen.filter((a) => a.supervisorId === p.id).length > 0 && (
        <div style={{ marginLeft: 22, borderLeft: "1px solid #2a4668", paddingLeft: 10, marginBottom: 6 }}>
          {agen.filter((a) => a.supervisorId === p.id).map((a) => (
            <div key={a.id} style={{ display: "flex", alignItems: "center", gap: 8, padding: "4px 0", fontSize: 12, flexWrap: "wrap" }}>
              <span style={{ width: 8, height: 8, borderRadius: "50%", background: "#14b8a6", flex: "none" }} />
              <b>{a.name}</b>
              <span style={{ color: "var(--p-muted)", fontSize: 11 }}>{a.roleDesc || a.unitLabel || "Agen AI"}</span>
              {a.status && <Badge tone={a.status === "aktif" ? "ok" : "warn"}>{a.status}</Badge>}
            </div>
          ))}
        </div>
      )}
      {anakDari(p.id).map((c) => render(c, d + 1))}
    </div>
  );
  if (!posisi.length) return <Empty>Memuat struktur posisi…</Empty>;
  return (
    <div>
      <div className="portal-actions" style={{ marginBottom: 10 }}>
        <button type="button" className={tampilkanAgen ? "portal-btn ok" : "portal-btn"} onClick={() => setTampilkanAgen(!tampilkanAgen)}>
          <Users size={13} /> {tampilkanAgen ? "Sembunyikan Agen AI" : "Tampilkan Agen AI"}
        </button>
        <Badge tone="info">{posisi.length} posisi eksekutif</Badge>
        <Badge tone="ok">{agen.length} agen AI</Badge>
      </div>
      {akar.map((p) => render(p, 0))}
      {tampilkanAgen && agen.filter((a) => !a.supervisorId || !posisi.some((p) => p.id === a.supervisorId)).length > 0 && (
        <div style={{ marginLeft: 0 }}>
          <div className="portal-section-title">Agen AI tanpa supervisor posisi</div>
          {agen.filter((a) => !a.supervisorId || !posisi.some((p) => p.id === a.supervisorId)).map((a) => (
            <div key={a.id} style={{ display: "flex", alignItems: "center", gap: 8, padding: "4px 0", fontSize: 12 }}>
              <span style={{ width: 8, height: 8, borderRadius: "50%", background: "#14b8a6" }} />
              <b>{a.name}</b>
              <span style={{ color: "var(--p-muted)", fontSize: 11 }}>{a.roleDesc || a.unitLabel || "Agen AI"}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function Organisasi() {
  const [cari, setCari] = useState("");
  const [jenis, setJenis] = useState("semua");
  const [unit, setUnit] = useState("semua");
  const [pilih, setPilih] = useState<string | null>(null);
  const [tampilan, setTampilan] = useState<"pohon" | "direktori">("pohon");
  const [avatar, setAvatar] = useState<Record<string, string>>({});
  useEffect(() => {
    fetch("avatars.json")
      .then((r) => (r.ok ? r.json() : {}))
      .then((d) => setAvatar(d))
      .catch(() => undefined);
  }, []);
  const foto = (id: string, nama: string) => avatar[id] || avatar[nama] || "";
  const semua = useMemo(() => [...ORANG, ...AGEN], []);
  const units = [...new Set(semua.map((o) => o.unit))].sort();
  const hasil = semua.filter((o) => (jenis === "semua" || (jenis === "ai" ? o.agen : !o.agen)) && (unit === "semua" || o.unit === unit) && `${o.id} ${o.nama} ${o.jabatan} ${o.unit}`.toLowerCase().includes(cari.toLowerCase()));
  const terpilih = pilih ? ANGGOTA_ID[pilih] : null;
  const unitStats = Object.entries(ORANG.reduce<Record<string, number>>((m, o) => { m[o.unit] = (m[o.unit] || 0) + 1; return m; }, {})).sort((a, b) => b[1] - a[1]);
  return <Page title="Organisasi 183 + 30 Agen AI" sub="Pohon hierarki beravatar (17 posisi eksekutif + 18 agen AI), bagan posisi resmi, unit, lokasi meja/dok, dan status kehadiran. Klik baris/node untuk membuka orangnya di denah." actions={<button className="portal-btn" onClick={() => unduh("organisasi-gio910.csv", "ID,Nama,Jabatan,Unit,Lantai,Ruang\n" + ORANG.map((o) => [o.id, o.nama, `"${o.jabatan}"`, `"${o.unit}"`, o.lantai, o.ruang].join(",")).join("\n"), "text/csv")}><Download size={14} /> CSV</button>}>
    <div className="portal-grid k5">
      <Kpi label="Posisi SDM" value="183" sub="17 eksekutif · 166 lainnya" />
      <Kpi label="Agen AI" value="30" sub="Definisi, dipisah dari SDM" />
      <Kpi label="Entitas" value="7" sub="HOLD + 6 unit" />
      <Kpi label="Unit kerja" value={new Set(ORANG.map((o) => o.unit)).size} sub="Termasuk unit penunjang" />
      <Kpi label="Kapasitas denah" value="213" sub="B1–Lt.7 · 8 lantai" />
    </div>
    <div className="portal-mt">
      <Tabs
        tabs={[
          ["pohon", "🌳 Pohon Hierarki Beravatar"],
          ["direktori", "📋 Direktori Lengkap 183"],
        ]}
        aktif={tampilan}
        pilih={setTampilan}
      />
    </div>
    {tampilan === "pohon" && (
      <Card title="Hierarki RUPS → Dewan Komisaris → Komite → C-Suite → Direktur Fungsi → GM → Agen AI" sub="Avatar resmi per posisi; klik node untuk membuka detail" className="portal-mt">
        <PohonHierarki pilih={setPilih} />
      </Card>
    )}
    <Card title="Struktur per unit" className={tampilan === "pohon" ? "portal-mt" : "portal-mt"}><div className="portal-card-grid">{unitStats.slice(0, 9).map(([u, n]) => <div key={u} className="portal-mini-card"><h3>{u}</h3><p>{n} posisi · {entitasDari(u)}</p></div>)}</div></Card>
    <Card title="Direktori" sub={`${hasil.length} hasil`} className="portal-mt">
      <div className="portal-toolbar"><SearchInput value={cari} onChange={setCari} placeholder="Cari ID, nama, jabatan, unit…" /><select className="portal-select" style={{ width: 130 }} value={jenis} onChange={(e) => setJenis(e.target.value)}><option value="semua">Semua jenis</option><option value="sdm">Karyawan</option><option value="ai">Agen AI</option></select><select className="portal-select" style={{ maxWidth: 280 }} value={unit} onChange={(e) => setUnit(e.target.value)}><option value="semua">Semua unit</option>{units.map((u) => <option key={u}>{u}</option>)}</select></div>
      <div className="portal-table-wrap portal-scroll"><table className="portal-table"><thead><tr><th>ID</th><th>Nama</th><th>Jabatan / peran</th><th>Unit</th><th>Tingkat</th><th>Meja / dok</th></tr></thead><tbody>{hasil.map((o) => <tr key={o.id} onClick={() => setPilih(o.id)} style={{ cursor: "pointer" }}><td className="portal-mono">{o.id}</td><td className="name"><span style={{ display: "flex", alignItems: "center", gap: 8 }}>{foto(o.id, o.nama)
                ? <img src={foto(o.id, o.nama)} alt="" width={26} height={26} style={{ borderRadius: "50%", border: "1px solid var(--p-line)", objectFit: "cover", flex: "none" }} />
                : <span aria-hidden style={{ width: 26, height: 26, flex: "none", borderRadius: "50%", display: "grid", placeItems: "center", background: "#163453", border: "1px solid #2a4668", fontSize: 10, fontWeight: 750, color: "#7dd3fc" }}>{o.nama.split(" ").map((x) => x[0]).slice(0, 2).join("")}</span>}{o.nama}</span></td><td>{o.jabatan}</td><td>{o.unit}</td><td>{o.agen ? <Badge tone="ok">Agen AI</Badge> : level(o.jabatan)}</td><td>{LANTAI[o.lantai].kode} · {ruangDari(o.lantai, o.ruang)?.nama}</td></tr>)}</tbody></table>{!hasil.length && <Empty>Tidak ada anggota yang cocok.</Empty>}</div>
    </Card>
    {terpilih && <Modal title={terpilih.nama} tutup={() => setPilih(null)}>{foto(terpilih.id, terpilih.nama) && <img src={foto(terpilih.id, terpilih.nama)} alt="" style={{ width: 72, height: 72, borderRadius: "50%", border: "2px solid var(--p-accent)", objectFit: "cover", display: "block", marginBottom: 10 }} />}<div className="portal-grid k2"><Field label="ID"><input className="portal-input" readOnly value={terpilih.id} /></Field><Field label="Peran"><input className="portal-input" readOnly value={terpilih.agen ? "Agen AI" : level(terpilih.jabatan)} /></Field></div><Field label="Jabatan / unit"><input className="portal-input" readOnly value={`${terpilih.jabatan} · ${terpilih.unit}`} /></Field><Field label="Lokasi"><input className="portal-input" readOnly value={`Lantai ${LANTAI[terpilih.lantai].kode} · ${ruangDari(terpilih.lantai, terpilih.ruang)?.nama} · ${terpilih.ruang}`} /></Field><button className="portal-btn primary portal-mt" onClick={() => { useAbsensi.getState().pilih(terpilih.id); pergi("kantor"); }}>Buka di denah & kirim pesan</button></Modal>}
    <SourceNote>Nama dan posisi mengikuti data publik bagan organisasi 183 posisi serta 30 definisi agen AI. Pohon hierarki memakai data denah positions.json (parentId + avatar resmi) dan agents.json (supervisorId).</SourceNote>
  </Page>;
}
