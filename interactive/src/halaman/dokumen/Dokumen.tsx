import { useState } from "react";
import { Copy, Download, Plus } from "lucide-react";
import { KANTOR_DATA } from "../../data/ekosistem";
import { DOKUMEN, ENTITAS, FASE_DOKUMEN } from "../../components/data";
import { useMod } from "../../components/store";
import { Badge, Card, Empty, Field, Kpi, Modal, Page, SearchInput, SourceNote, Tabs, tanggal, unduh } from "../../components/shell";
import { salin } from "../../components/utils";

export function Dokumen() {
  const arsip = useMod((s) => s.arsip);
  const tambahArsip = useMod((s) => s.tambahArsip);
  const statusArsip = useMod((s) => s.statusArsip);
  const [tab, setTab] = useState<"template" | "register97" | "arsip">("template");
  const [cari, setCari] = useState("");
  const [fase, setFase] = useState("");
  const [pilih, setPilih] = useState<string | null>(null);
  const [baru, setBaru] = useState(false);
  const [form, setForm] = useState({ kode: "D-00", judul: "", entitas: "HOLD", klasifikasi: "Internal", isi: "" });

  const hasil = DOKUMEN.filter((d) => (!fase || d.phase === fase) && `${d.code} ${d.title} ${d.category} ${d.summary}`.toLowerCase().includes(cari.toLowerCase()));
  const reg97 = KANTOR_DATA.arsip.filter((r) => !cari.trim() || r.join(" ").toLowerCase().includes(cari.toLowerCase()));
  const d = pilih ? DOKUMEN.find((x) => x.code === pilih) : null;
  const buat = (t = DOKUMEN[0]) => { setForm({ kode: t.code, judul: t.title, entitas: "HOLD", klasifikasi: "Internal", isi: t.draft }); setBaru(true); };

  return (
    <Page
      title="Dokumen, 33 Template Kerja & 97 Register Arsip"
      sub="Dari pra-pendirian, tata kelola, investasi 183 aset, perpajakan, korespondensi regulator, hingga arsip pasca-operasi."
      actions={<button className="portal-btn primary" onClick={() => buat()}><Plus size={14} /> Buat Arsip Baru</button>}
    >
      <div className="portal-grid k4">
        <Kpi label="Template Kerja" value={DOKUMEN.length} sub="D-00 s.d. D-32" />
        <Kpi label="Register Keluarga Arsip" value={KANTOR_DATA.arsip.length} sub="AR · GOV · REG · TAX · FIN · OPS" />
        <Kpi label="Fase Siklus Hidup" value={FASE_DOKUMEN.length} sub="Pra-pendirian → penutupan" />
        <Kpi label="Arsip Buatan Anda" value={arsip.length} sub={`${arsip.filter((a) => a.status === "Final").length} berstatus Final`} />
      </div>

      <div className="portal-mt">
        <Tabs
          tabs={[
            ["template", `1 · Pustaka 33 Template (${DOKUMEN.length})`],
            ["register97", `2 · Register 97 Keluarga Arsip Resmi`],
            ["arsip", `3 · Arsip Saya (${arsip.length})`],
          ]}
          aktif={tab}
          pilih={setTab}
        />
      </div>

      {tab === "template" && (
        <Card>
          <div className="portal-toolbar">
            <SearchInput value={cari} onChange={setCari} placeholder="Cari D-00..D-32, judul, kategori, ringkasan…" />
            <select className="portal-select" style={{ width: 220 }} value={fase} onChange={(e) => setFase(e.target.value)}>
              <option value="">Semua fase</option>
              {FASE_DOKUMEN.map((f) => <option key={f}>{f}</option>)}
            </select>
          </div>
          <div className="portal-card-grid">
            {hasil.map((x) => (
              <button key={x.code} type="button" className="portal-mini-card" onClick={() => setPilih(x.code)}>
                <div className="portal-flex portal-between"><Badge tone="info">{x.code}</Badge><span style={{ fontSize: 10 }}>{x.phase}</span></div>
                <h3 className="portal-mt">{x.title}</h3>
                <p>{x.summary}</p>
                <div className="meta"><span>{x.category}</span><span>{x.kind}</span></div>
              </button>
            ))}
          </div>
          {!hasil.length && <Empty>Tidak ada template yang cocok.</Empty>}
        </Card>
      )}

      {tab === "register97" && (
        <Card title="Register Arsip & Klasifikasi Kerahasiaan Holding" sub={`${reg97.length} dari ${KANTOR_DATA.arsip.length} keluarga arsip`}>
          <div className="portal-toolbar">
            <SearchInput value={cari} onChange={setCari} placeholder="Cari AR-001, GOV-01, REG-01, TAX-01, FIN-01, Akta, NPWP, Kustodian…" />
          </div>
          <div className="portal-table-wrap portal-scroll" style={{ maxHeight: 540 }}>
            <table className="portal-table">
              <thead><tr><th>Kode</th><th>Judul / Keluarga Dokumen</th><th>Kategori</th><th>Pemilik Proses</th><th>Tanggal</th><th>Klasifikasi</th></tr></thead>
              <tbody>
                {reg97.map((r) => (
                  <tr key={r[0]}>
                    <td className="portal-mono">{r[0]}</td>
                    <td className="name">{r[1]}</td>
                    <td>{r[2]}</td>
                    <td>{r[3]}</td>
                    <td>{r[4]}</td>
                    <td><Badge tone={r[5].includes("Sangat") ? "danger" : r[5].includes("Rahasia") ? "warn" : "info"}>{r[5]}</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {tab === "arsip" && (
        <Card>
          <div className="portal-table-wrap">
            <table className="portal-table">
              <thead><tr><th>Kode</th><th>Judul</th><th>Entitas</th><th>Klasifikasi</th><th>Status</th><th>Dibuat</th><th></th></tr></thead>
              <tbody>
                {arsip.map((a) => (
                  <tr key={a.id}>
                    <td className="portal-mono">{a.kode}</td>
                    <td className="name">{a.judul}</td>
                    <td>{a.entitas}</td>
                    <td>{a.klasifikasi}</td>
                    <td>
                      <select className="portal-select" style={{ width: 95, height: 28 }} value={a.status} onChange={(e) => statusArsip(a.id, e.target.value as typeof a.status)}>
                        {["Draf", "Review", "Final", "Arsip"].map((s) => <option key={s}>{s}</option>)}
                      </select>
                    </td>
                    <td>{tanggal(a.dibuat)}</td>
                    <td><button className="portal-btn ghost" onClick={() => unduh(`${a.kode}-${a.id}.txt`, a.isi)}><Download size={13} /></button></td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!arsip.length && <Empty>Belum ada arsip buatan Anda. Pilih salah satu dari 33 template atau klik “Buat Arsip Baru”.</Empty>}
          </div>
        </Card>
      )}

      {d && (
        <Modal title={`${d.code} · ${d.title}`} tutup={() => setPilih(null)}>
          <div className="portal-flex" style={{ flexWrap: "wrap", marginTop: 6 }}>
            <Badge tone="info">{d.phase}</Badge><Badge>{d.category}</Badge><Badge>{d.kind}</Badge>
          </div>
          <p className="portal-mt">{d.summary}</p>
          <p className="portal-muted" style={{ fontSize: 11 }}>Pemilik proses: {d.owner}</p>
          <pre className="portal-pre portal-mt">{d.draft}</pre>
          <div className="portal-actions portal-mt">
            <button className="portal-btn primary" onClick={() => { buat(d); setPilih(null); }}>Pakai template</button>
            <button className="portal-btn" onClick={() => salin(d.draft)}><Copy size={14} /> Salin</button>
            <button className="portal-btn" onClick={() => unduh(`${d.code}-${d.guideAnchor}.txt`, `${d.title}\n\n${d.draft}`)}><Download size={14} /> Unduh</button>
          </div>
        </Modal>
      )}

      {baru && (
        <Modal title="Buat Arsip Dokumen" tutup={() => setBaru(false)}>
          <div className="portal-form">
            <div className="portal-form-row">
              <Field label="Kode template">
                <select className="portal-select" value={form.kode} onChange={(e) => { const t = DOKUMEN.find((x) => x.code === e.target.value)!; setForm({ ...form, kode: t.code, judul: t.title, isi: t.draft }); }}>
                  {DOKUMEN.map((t) => <option key={t.code} value={t.code}>{t.code} · {t.title}</option>)}
                </select>
              </Field>
              <Field label="Entitas"><select className="portal-select" value={form.entitas} onChange={(e) => setForm({ ...form, entitas: e.target.value })}>{ENTITAS.map((e) => <option key={e.kode}>{e.kode}</option>)}</select></Field>
            </div>
            <Field label="Judul"><input className="portal-input" value={form.judul} onChange={(e) => setForm({ ...form, judul: e.target.value })} /></Field>
            <Field label="Klasifikasi"><select className="portal-select" value={form.klasifikasi} onChange={(e) => setForm({ ...form, klasifikasi: e.target.value })}>{["Publik", "Internal", "Rahasia", "Sangat Rahasia"].map((k) => <option key={k}>{k}</option>)}</select></Field>
            <Field label="Isi / draf"><textarea className="portal-textarea" rows={10} value={form.isi} onChange={(e) => setForm({ ...form, isi: e.target.value })} /></Field>
            <button className="portal-btn primary" onClick={() => { if (!form.judul.trim()) return; tambahArsip({ ...form, status: "Draf" }); setBaru(false); }}>Simpan arsip</button>
          </div>
        </Modal>
      )}
      <SourceNote>33 template D-00..D-32 dan 97 keluarga arsip diekstrak dari pustaka dokumen portal resmi.</SourceNote>
    </Page>
  );
}
