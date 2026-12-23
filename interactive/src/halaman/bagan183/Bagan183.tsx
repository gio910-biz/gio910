import { useState } from "react";
import { Bot, Building2, Download, ShieldCheck } from "lucide-react";
import { LANTAI, ORANG, ruangDari } from "../../data";
import { AGEN_LENGKAP, avatarSvg, emailDariId, tierDariId, type AgenLengkap } from "../../data/ekosistem";
import { diMeja, namaStatus, statusDari, useAbsensi } from "../../lib/absensi";
import { useSesi } from "../../lib/sesi";
import { Badge, Card, Kpi, Modal, Page, SearchInput, SourceNote, Tabs, pergi, unduh } from "../../components/shell";

const PILAR_EKSEKUTIF = [
  {
    judul: "Organ Pengawas Utama · Lantai 7 (Dewan Komisaris — 3 Posisi)",
    sub: "Mandat RUPS · Pengawasan Strategi, GCG & Portofolio Grup",
    ids: ["OWN1", "KOM2", "KOM3"],
    catatan: "Slamet Sugiono (Komisaris Utama · model 30%), Sudarto (Komisaris), Agus Wargo (Komisaris Independen).",
  },
  {
    judul: "Komite Pendukung Dewan · Lantai 7 (Komite Audit — 2 Posisi)",
    sub: "Garis pelaporan fungsional langsung dari Satuan Audit Internal (SKAI)",
    ids: ["KA1", "KA2"],
    catatan: "Pemeriksaan integritas laporan keuangan PSAK 65/71, pajak, dan pengendalian internal.",
  },
  {
    judul: "Kepemimpinan Eksekutif C-Suite & Kesekretariatan · Lantai 6/4",
    sub: "CEO (+5 Agen AI), CFO (+2 Agen AI), COO (+3 Agen AI), VP Kepatuhan (+2 Agen AI) & Asisten CEO (+3 Agen AI)",
    ids: ["CLEVEL1", "SKRE", "CLEVEL2", "CLEVEL3", "KEP1"],
    catatan: "Pusat komando operasional harian dan persetujuan berjenjang maker-checker.",
  },
  {
    judul: "Satuan Audit Internal (SKAI) · 3 Posisi + 3 Agen AI",
    sub: "Independen terhadap unit operasional, melapor ke CEO & Komite Audit",
    ids: ["SKAI1", "SKAI2", "SKAI3"],
    catatan: "Audit keuangan, audit operasional, pengamanan kas & kepatuhan SOP.",
  },
  {
    judul: "4 Direktur Fungsi · Membawahi 10 Senior Manager Holding & 7 General Manager Anak Usaha",
    sub: "Bisnis & Komersial (+10 Agen AI), Pemasaran & Usaha, HRD & PR, Akuntansi & Pelaporan",
    ids: ["DIR-EKO", "DIR-PEM", "DIR-SDM", "DIR-AK"],
    catatan: "Mengampu 6 anak usaha operasional serta 10 divisi fungsi holding.",
  },
];

export function Bagan183() {
  const catatan = useAbsensi((s) => s.catatan);
  const sekarang = useAbsensi((s) => s.sekarang);
  const { pilih } = useAbsensi.getState();
  const { bukaModal } = useSesi.getState();

  const [tab, setTab] = useState<"hierarki" | "direktori" | "agen">("hierarki");
  const [cari, setCari] = useState("");
  const [agenAktif, setAgenAktif] = useState<AgenLengkap | null>(null);

  const sdmTersaring = ORANG.filter((o) =>
    `${o.id} ${o.nama} ${o.jabatan} ${o.unit} ${tierDariId(o.id)}`.toLowerCase().includes(cari.toLowerCase()),
  );
  const agenTersaring = AGEN_LENGKAP.filter((a) =>
    `${a.id} ${a.nama} ${a.ruang} ${a.misi} ${a.owner} ${a.ot}`.toLowerCase().includes(cari.toLowerCase()),
  );

  return (
    <Page
      title="Bagan Organisasi Resmi 183 SDM & 30 Agen AI"
      sub="Hierarki korporat lengkap dari RUPS, Dewan Komisaris, Komite Audit, C-Suite, SKAI, 4 Direktur Fungsi, 7 GM Anak Usaha, dan 10 SM Holding hingga 183 posisi SDM + 30 Agen AI tertanam di meja kerja."
      actions={
        <button
          type="button"
          className="portal-btn"
          onClick={() =>
            unduh(
              "bagan-resmi-183-sdm-30-ai.json",
              JSON.stringify({ sdm: ORANG, agen: AGEN_LENGKAP }, null, 2),
              "application/json",
            )
          }
        >
          <Download size={14} /> Unduh JSON Bagan
        </button>
      }
    >
      <div className="portal-grid k5">
        <Kpi label="Total Posisi SDM" value="183" sub="17 Eksekutif + 166 GM/SM/Mgr/Spv/Staf" />
        <Kpi label="Agen AI Terpisah" value="30" sub="A0 Saran · A1 Siapkan · A2 Terbatas" />
        <Kpi label="Kapasitas Denah" value="213" sub="183 meja SDM + 30 dok AI" />
        <Kpi label="Guardrail PSAK 65" value="≥ 60%" sub="40% Holding + 20% Keluarga + 40% Publik" />
        <Kpi label="Hadir Saat Ini" value={ORANG.filter((o) => diMeja(statusDari(catatan[o.id], sekarang))).length} sub="Tersinkron langsung ke Denah 3D" />
      </div>

      <div className="portal-mt">
        <Tabs
          tabs={[
            ["hierarki", "1 · Hierarki Korporat (RUPS → GM/SM)"],
            ["direktori", "2 · Register Lengkap 183 Posisi SDM"],
            ["agen", "3 · Matriks Lengkap 30 Agen AI (Misi, SLA & Guardrail)"],
          ]}
          aktif={tab}
          pilih={setTab}
        />
      </div>

      {tab === "hierarki" && (
        <div>
          <Card title="RUPS — Rapat Umum Pemegang Saham" sub="Pemegang mandat tertinggi perseroan · Mengangkat Dewan Komisaris & Direksi">
            <p className="portal-note">
              Model struktur grup untuk perencanaan tata kelola &amp; pembagian kewenangan RAPID/DoA — bukan akta status hukum publik. Pengendalian minimal 60% dipertahankan pada 6 anak usaha.
            </p>
          </Card>

          {PILAR_EKSEKUTIF.map((pilar) => (
            <Card key={pilar.judul} title={pilar.judul} sub={pilar.sub}>
              <p className="portal-muted" style={{ marginBottom: 10, fontSize: 12 }}>{pilar.catatan}</p>
              <div className="portal-card-grid">
                {pilar.ids.map((id) => {
                  const o = ORANG.find((x) => x.id === id);
                  if (!o) return null;
                  const st = statusDari(catatan[o.id], sekarang);
                  return (
                    <div key={o.id} className="portal-mini-card">
                      <div className="portal-flex">
                        <img src={avatarSvg(o.id)} alt="" style={{ width: 38, height: 38, borderRadius: 9 }} />
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <h3>{o.nama}</h3>
                          <p style={{ marginTop: 1 }}>{o.jabatan}</p>
                        </div>
                        <Badge tone={diMeja(st) ? "ok" : "info"}>{namaStatus(st)}</Badge>
                      </div>
                      <p className="portal-mt">{o.id} · {tierDariId(o.id)} · {emailDariId(o.id)}</p>
                      <div className="portal-actions portal-mt">
                        <button type="button" className="portal-btn" onClick={() => { pilih(o.id); pergi("kantor"); }}>
                          <Building2 size={13} /> Meja Lt.{LANTAI[o.lantai].kode}
                        </button>
                        <button type="button" className="portal-btn primary" onClick={() => bukaModal({ mode: "masuk", targetId: o.id })}>
                          <ShieldCheck size={13} /> Masuk / Absen
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>
          ))}

          <Card title="7 Unit Anak Usaha (General Manager · Lantai 2) & 10 Divisi Fungsi Holding (Senior Manager · Lantai 3)">
            <div className="portal-card-grid">
              {ORANG.filter((o) => o.id.startsWith("SGM-")).map((o) => (
                <div key={o.id} className="portal-mini-card">
                  <div className="portal-flex portal-between">
                    <Badge tone="info">{o.id}</Badge>
                    <span>Lt.{LANTAI[o.lantai].kode} · {ruangDari(o.lantai, o.ruang)?.nama}</span>
                  </div>
                  <h3 className="portal-mt">{o.nama}</h3>
                  <p>{o.jabatan} · {o.unit}</p>
                  <div className="meta">
                    <span>{ORANG.filter((x) => x.lantai === o.lantai && x.ruang === o.ruang).length} kursi di ruang ini</span>
                    <button type="button" className="portal-link" onClick={() => { pilih(o.id); pergi("kantor"); }}>Buka Denah →</button>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {tab === "direktori" && (
        <Card title={`Register 183 Posisi SDM (${sdmTersaring.length})`}>
          <div className="portal-toolbar">
            <SearchInput value={cari} onChange={setCari} placeholder="Cari ID, nama, jabatan, unit, tier…" />
          </div>
          <div className="portal-table-wrap portal-scroll" style={{ maxHeight: 540 }}>
            <table className="portal-table">
              <thead><tr><th>ID</th><th>Nama &amp; Email</th><th>Jabatan</th><th>Unit</th><th>Tier RBAC</th><th>Lokasi Meja</th><th>Status</th><th>Aksi</th></tr></thead>
              <tbody>
                {sdmTersaring.map((o) => {
                  const st = statusDari(catatan[o.id], sekarang);
                  return (
                    <tr key={o.id}>
                      <td className="portal-mono">{o.id}</td>
                      <td className="name">{o.nama}<small style={{ display: "block", fontWeight: 400, color: "var(--p-muted)" }}>{emailDariId(o.id)}</small></td>
                      <td>{o.jabatan}</td>
                      <td>{o.unit}</td>
                      <td><Badge>{tierDariId(o.id)}</Badge></td>
                      <td>Lt.{LANTAI[o.lantai].kode} · {ruangDari(o.lantai, o.ruang)?.nama}</td>
                      <td><Badge tone={diMeja(st) ? "ok" : st === "luar" ? "warn" : ""}>{namaStatus(st)}</Badge></td>
                      <td>
                        <div className="portal-actions">
                          <button type="button" className="portal-btn" onClick={() => { pilih(o.id); pergi("kantor"); }}>3D</button>
                          <button type="button" className="portal-btn primary" onClick={() => bukaModal({ mode: "masuk", targetId: o.id })}>Login</button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {tab === "agen" && (
        <Card title={`Matriks Lengkap 30 Agen AI (${agenTersaring.length})`} sub="Klik kartu agen untuk melihat 5 langkah proses, input/output, tools, guardrail, eskalasi, dan KPI">
          <div className="portal-toolbar">
            <SearchInput value={cari} onChange={setCari} placeholder="Cari ID agen (AG-01..AG-30), misi, pemilik, ruang…" />
          </div>
          <div className="portal-card-grid">
            {agenTersaring.map((a) => {
              const st = statusDari(catatan[a.id], sekarang);
              return (
                <div key={a.id} className="portal-mini-card">
                  <div className="portal-flex portal-between">
                    <Badge tone="ok"><Bot size={11} /> {a.id}</Badge>
                    <Badge tone={diMeja(st) ? "ok" : "warn"}>{namaStatus(st, true)} · {a.ot.split("—")[0].trim()}</Badge>
                  </div>
                  <h3 className="portal-mt">{a.nama}</h3>
                  <p>{a.misi}</p>
                  <div className="meta">
                    <span>SLA: {a.sla} · {a.owner}</span>
                  </div>
                  <div className="portal-actions portal-mt">
                    <button type="button" className="portal-btn primary" onClick={() => setAgenAktif(a)}>Rincian SOP</button>
                    <button type="button" className="portal-btn" onClick={() => { pilih(a.id); pergi("kantor"); }}>Dok 3D →</button>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {agenAktif && (
        <Modal title={`${agenAktif.id} · ${agenAktif.nama}`} tutup={() => setAgenAktif(null)}>
          <div className="portal-flex" style={{ flexWrap: "wrap", marginTop: 6 }}>
            <Badge tone="ok">{agenAktif.ot}</Badge>
            <Badge tone="info">SLA: {agenAktif.sla}</Badge>
            <Badge>{agenAktif.ruang}</Badge>
          </div>
          <p className="portal-mt"><b>Misi:</b> {agenAktif.misi}</p>
          <div className="portal-section-title">Alur Kerja 5 Langkah</div>
          <ol className="portal-list">
            {agenAktif.proses.map((p) => <li key={p}>{p}</li>)}
          </ol>
          <div className="portal-stat-row portal-mt"><span>Input</span><b>{agenAktif.input}</b></div>
          <div className="portal-stat-row"><span>Output</span><b>{agenAktif.output}</b></div>
          <div className="portal-stat-row"><span>Tools</span><b>{agenAktif.tools}</b></div>
          <div className="portal-stat-row"><span>Pemilik Manusia</span><b>{agenAktif.owner}</b></div>
          <div className="portal-stat-row"><span>Eskalasi Wajib</span><b>{agenAktif.eskalasi}</b></div>
          <div className="portal-stat-row"><span>KPI</span><b>{agenAktif.kpi}</b></div>
          <p className="portal-note warn portal-mt"><b>Guardrail Keamanan:</b> {agenAktif.guard}</p>
          <button type="button" className="portal-btn primary portal-mt" onClick={() => { pilih(agenAktif.id); setAgenAktif(null); pergi("kantor"); }}>
            Lihat Robot di Dok Denah 3D →
          </button>
        </Modal>
      )}

      <SourceNote>Seluruh 183 posisi SDM dan 30 spesifikasi Agen AI diekstrak utuh dari bagan organisasi dan definisi agen portal resmi.</SourceNote>
    </Page>
  );
}
