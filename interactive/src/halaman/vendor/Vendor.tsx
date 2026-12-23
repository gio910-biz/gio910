import { useState } from "react";
import { Download } from "lucide-react";
import { LAYER_VENDOR, VENDOR_STACK } from "../../data/ekosistem";
import { KONEKTOR, rupiah } from "../../components/data";
import { useMod } from "../../components/store";
import { Badge, Card, Empty, Field, Kpi, Page, SearchInput, SourceNote, Tabs, unduh } from "../../components/shell";

export function Vendor() {
  const vendors = useMod((s) => s.vendors);
  const kontak = useMod((s) => s.kontak);
  const tambahVendor = useMod((s) => s.tambahVendor);
  const tambahKontak = useMod((s) => s.tambahKontak);
  const tambahJurnal = useMod((s) => s.tambahJurnal);

  const [tab, setTab] = useState<"matriks" | "vendor" | "po" | "crm" | "konektor">("matriks");
  const [cari, setCari] = useState("");
  const [layer, setLayer] = useState("");
  const [fase, setFase] = useState("");
  const [form, setForm] = useState({ nama: "", kategori: "Operasional", biaya: 0, periode: "bulan" as "bulan" | "tahun" | "sekali", sla: "", status: "Aktif" as "Aktif" | "Review" | "Ditangguhkan" });
  const [po, setPo] = useState({ vendor: vendors[0]?.id ?? "", ket: "", jumlah: 0 });
  const [k, setK] = useState({ nama: "", org: "", email: "", jenis: "Mitra" as const, tahap: "Baru" });

  const stackHasil = VENDOR_STACK.filter(
    (v) =>
      (!layer || v.layer === layer) &&
      (!fase || v.fase === fase) &&
      `${v.kode} ${v.nama} ${v.fungsi} ${v.biaya} ${v.langkah}`.toLowerCase().includes(cari.toLowerCase()),
  );

  const totalBulan = vendors.filter((v) => v.status === "Aktif").reduce((n, v) => n + (v.periode === "bulan" ? v.biaya : v.periode === "tahun" ? v.biaya / 12 : 0), 0);

  return (
    <Page
      title="Pihak Ketiga, Matriks 80 Stack (Layer 1–13) & Biaya"
      sub="Matriks lengkap P-01 s.d. P-80 (AI, Database, Hosting, Keamanan, Akuntansi, Legal, Kustodian, Operasional), 14 Konektor, PO Vendor, dan CRM Mitra."
      actions={
        <button
          type="button"
          className="portal-btn"
          onClick={() =>
            unduh(
              "matriks-vendor-p01-p80.csv",
              ["Kode,Layer,Vendor,Fungsi,Model,Estimasi Biaya,Fase", ...VENDOR_STACK.map((v) => [v.kode, `"${v.layer}"`, `"${v.nama}"`, `"${v.fungsi}"`, `"${v.model}"`, `"${v.biaya}"`, v.fase].join(","))].join("\n"),
              "text/csv",
            )
          }
        >
          <Download size={14} /> CSV P-01..P-80
        </button>
      }
    >
      <div className="portal-grid k5">
        <Kpi label="Matriks Stack" value={`${VENDOR_STACK.length} Vendor`} sub={`${LAYER_VENDOR.length} Layer (P-01..P-80)`} />
        <Kpi label="Fase 1 Inti" value={VENDOR_STACK.filter((v) => v.fase === "Fase 1").length} sub="Prioritas awal operasi" />
        <Kpi label="Kontrak Lokal" value={vendors.length} sub={rupiah(totalBulan) + " / bln"} />
        <Kpi label="Kontak CRM" value={kontak.length} sub="Mitra, investor & vendor" />
        <Kpi label="Hub Konektor" value="12 / 14" sub="1 Standby (Dropbox)" />
      </div>

      <div className="portal-mt">
        <Tabs
          tabs={[
            ["matriks", `1 · Matriks Stack P-01..P-80 (${VENDOR_STACK.length})`],
            ["vendor", "2 · Kontrak Vendor Aktif"],
            ["po", "3 · Procurement PO & Jurnal"],
            ["crm", "4 · CRM Mitra & Leads"],
            ["konektor", "5 · 14 Konektor"],
          ]}
          aktif={tab}
          pilih={setTab}
        />
      </div>

      {tab === "matriks" && (
        <Card title="Arsitektur Pihak Ketiga & Estimasi Biaya (Layer 1–13)" sub={`${stackHasil.length} dari ${VENDOR_STACK.length} penyedia tampil`}>
          <div className="portal-toolbar">
            <SearchInput value={cari} onChange={setCari} placeholder="Cari P-01..P-80, Anthropic, Supabase, OJK, KJPP, Notaris, Asuransi…" />
            <select className="portal-select" style={{ maxWidth: 260 }} value={layer} onChange={(e) => setLayer(e.target.value)}>
              <option value="">Semua Layer ({LAYER_VENDOR.length})</option>
              {LAYER_VENDOR.map((l) => <option key={l} value={l}>{l}</option>)}
            </select>
            <select className="portal-select" style={{ width: 130 }} value={fase} onChange={(e) => setFase(e.target.value)}>
              <option value="">Semua Fase</option>
              <option value="Fase 1">Fase 1</option>
              <option value="Fase 2">Fase 2</option>
              <option value="Fase 3">Fase 3</option>
            </select>
          </div>
          <div className="portal-table-wrap portal-scroll" style={{ maxHeight: 560 }}>
            <table className="portal-table">
              <thead><tr><th>Kode</th><th>Vendor / Layanan</th><th>Fungsi di Holding</th><th>Model &amp; Estimasi Biaya</th><th>Langkah Implementasi Inti</th><th>Fase</th></tr></thead>
              <tbody>
                {stackHasil.map((v) => (
                  <tr key={v.kode}>
                    <td className="portal-mono">{v.kode}</td>
                    <td className="name">
                      {v.nama}
                      <small style={{ display: "block", fontWeight: 400, color: "#7dd3fc" }}>{v.layer}</small>
                    </td>
                    <td>{v.fungsi}</td>
                    <td>
                      <b>{v.biaya}</b>
                      <small style={{ display: "block", color: "var(--p-muted)" }}>{v.model}</small>
                    </td>
                    <td style={{ fontSize: 11.5, color: "var(--p-muted)" }}>{v.langkah}</td>
                    <td><Badge tone={v.fase === "Fase 1" ? "ok" : v.fase === "Fase 2" ? "info" : "warn"}>{v.fase}</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!stackHasil.length && <Empty>Tidak ada penyedia yang cocok dengan penyaring.</Empty>}
          </div>
        </Card>
      )}

      {tab === "vendor" && (
        <Card title="Daftar Kontrak Vendor Operasional">
          <div className="portal-form-row">
            <Field label="Nama vendor"><input className="portal-input" value={form.nama} onChange={(e) => setForm({ ...form, nama: e.target.value })} /></Field>
            <Field label="Kategori"><input className="portal-input" value={form.kategori} onChange={(e) => setForm({ ...form, kategori: e.target.value })} /></Field>
          </div>
          <div className="portal-form-row portal-mt">
            <Field label="Biaya (Rp)"><input className="portal-input" type="number" value={form.biaya} onChange={(e) => setForm({ ...form, biaya: +e.target.value })} /></Field>
            <Field label="Periode"><select className="portal-select" value={form.periode} onChange={(e) => setForm({ ...form, periode: e.target.value as typeof form.periode })}><option>bulan</option><option>tahun</option><option>sekali</option></select></Field>
          </div>
          <Field label="SLA / catatan"><input className="portal-input" value={form.sla} onChange={(e) => setForm({ ...form, sla: e.target.value })} /></Field>
          <button className="portal-btn primary portal-mt" onClick={() => { if (!form.nama.trim()) return; tambahVendor({ ...form, status: "Aktif" }); setForm({ nama: "", kategori: "Operasional", biaya: 0, periode: "bulan", sla: "", status: "Aktif" }); }}>Tambah vendor</button>
          <div className="portal-table-wrap portal-mt">
            <table className="portal-table">
              <thead><tr><th>Vendor</th><th>Kategori</th><th>Biaya</th><th>SLA</th><th>Status</th></tr></thead>
              <tbody>{vendors.map((v) => <tr key={v.id}><td className="name">{v.nama}</td><td>{v.kategori}</td><td>{rupiah(v.biaya)} / {v.periode}</td><td>{v.sla}</td><td><Badge tone={v.status === "Aktif" ? "ok" : v.status === "Review" ? "warn" : "danger"}>{v.status}</Badge></td></tr>)}</tbody>
            </table>
          </div>
        </Card>
      )}

      {tab === "po" && (
        <Card title="Purchase Order (PO) & Jurnal Beban Operasional (Dr 5301 / Cr 1101)">
          <div className="portal-form">
            <Field label="Vendor"><select className="portal-select" value={po.vendor} onChange={(e) => setPo({ ...po, vendor: e.target.value })}>{vendors.map((v) => <option key={v.id} value={v.id}>{v.nama}</option>)}</select></Field>
            <Field label="Keterangan PO"><input className="portal-input" value={po.ket} onChange={(e) => setPo({ ...po, ket: e.target.value })} /></Field>
            <Field label="Jumlah (Rp)"><input className="portal-input" type="number" value={po.jumlah} onChange={(e) => setPo({ ...po, jumlah: +e.target.value })} /></Field>
            <button className="portal-btn primary" onClick={() => { if (tambahJurnal({ tanggal: new Date().toISOString().slice(0, 10), ref: `PO-${Date.now().toString().slice(-6)}`, ket: po.ket || `PO ${vendors.find((v) => v.id === po.vendor)?.nama}`, dr: "5301", cr: "1101", jumlah: po.jumlah })) setPo({ ...po, ket: "", jumlah: 0 }); }}>Buat PO &amp; Posting Jurnal</button>
          </div>
        </Card>
      )}

      {tab === "crm" && (
        <Card title="CRM Kontak Mitra, Investor & Vendor">
          <div className="portal-form-row">
            <Field label="Nama"><input className="portal-input" value={k.nama} onChange={(e) => setK({ ...k, nama: e.target.value })} /></Field>
            <Field label="Organisasi"><input className="portal-input" value={k.org} onChange={(e) => setK({ ...k, org: e.target.value })} /></Field>
          </div>
          <div className="portal-form-row portal-mt">
            <Field label="Email"><input className="portal-input" type="email" value={k.email} onChange={(e) => setK({ ...k, email: e.target.value })} /></Field>
            <Field label="Tahap"><input className="portal-input" value={k.tahap} onChange={(e) => setK({ ...k, tahap: e.target.value })} /></Field>
          </div>
          <button className="portal-btn primary portal-mt" onClick={() => { if (!k.nama.trim()) return; tambahKontak({ ...k }); setK({ nama: "", org: "", email: "", jenis: "Mitra", tahap: "Baru" }); }}>Tambah kontak</button>
          <div className="portal-table-wrap portal-mt">
            <table className="portal-table"><thead><tr><th>Nama</th><th>Organisasi</th><th>Email</th><th>Jenis</th><th>Tahap</th></tr></thead><tbody>{kontak.map((x) => <tr key={x.id}><td className="name">{x.nama}</td><td>{x.org}</td><td>{x.email}</td><td>{x.jenis}</td><td>{x.tahap}</td></tr>)}</tbody></table>
          </div>
        </Card>
      )}

      {tab === "konektor" && (
        <Card title="Status Register 14 Konektor Ekosistem">
          {KONEKTOR.map(([nama, kategori, status]) => (
            <div key={nama} className="portal-stat-row">
              <span><b>{nama}</b><small style={{ display: "block" }}>{kategori}</small></span>
              <Badge tone={status === "Aktif" ? "ok" : status === "Jeda" ? "danger" : "warn"}>{status}</Badge>
            </div>
          ))}
        </Card>
      )}

      <SourceNote>Matriks P-01 s.d. P-80 diekstrak lengkap dari tabel pihak ketiga &amp; biaya pada portal resmi.</SourceNote>
    </Page>
  );
}
