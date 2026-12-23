import { useState } from "react";
import { ArrowRight, RefreshCw } from "lucide-react";
import { APLIKASI, ENTITAS, KONEKTOR, SUMBER } from "../../components/data";
import entities from "../../data/entities.json";
import goSecs from "../../data/go-secs.json";
import { Badge, Card, Kpi, Page, SourceNote, bukaHref } from "../../components/shell";
import { pergi } from "../../components/shell";

export function Ekosistem() {
  const [waktu, setWaktu] = useState("");
  const refresh = () => setWaktu(new Date().toLocaleTimeString("id-ID"));
  return <Page title="Pusat Ekosistem Terpadu" sub="Induk, enam unit usaha, 12 aplikasi, direktori modul, dan register konektor. Angka adalah status register, bukan bukti transaksi produksi.">
    <div className="portal-grid k5"><Kpi label="Entitas" value="7" sub="HOLD + 6 unit" /><Kpi label="Bagan akun" value="51" sub="PSAK 65/71" /><Kpi label="Aplikasi" value="12" sub="RCOS v9.2.0" /><Kpi label="Agen AI" value="30" sub="Definisi aktif ≠ eksekusi" /><Kpi label="Cakupan DB" value="252 / 252" sub="FORCE RLS menurut sumber" /></div>
    {/* Kartu 7 entitas berwarna — port dari Ekosistem.jsx lama (borderAtas + chips pajak) */}
    <Card title="Peta Ekosistem & 7 Entitas" sub="Induk dan enam unit usaha dengan peran, status pajak, dan label GM" className="portal-mt">
      <div className="portal-card-grid">
        {(entities as Array<{ code: string; short_name: string; name: string; role_summary: string; color: string; tax_status: string; entity_type: string; gm_label: string }>).map((e) => (
          <div key={e.code} className="portal-mini-card" style={{ borderTop: `3px solid ${e.color}`, textAlign: "left" }}>
            <div className="portal-flex portal-between">
              <Badge tone="info">{e.short_name}</Badge>
              <span style={{ fontSize: 10.5, color: "var(--p-muted)" }}>{e.entity_type}</span>
            </div>
            <h3 className="portal-mt" style={{ fontSize: 13 }}>{e.name}</h3>
            <p style={{ fontSize: 12 }}>{e.role_summary}</p>
            <div className="portal-actions" style={{ marginTop: 6 }}>
              <Badge>{e.tax_status}</Badge>
              <Badge tone="ok">{e.gm_label}</Badge>
            </div>
          </div>
        ))}
      </div>
    </Card>
    {/* Direktori Modul Ekosistem — 6 grup, 49 tautan dari modules.json / goSecs */}
    <Card title="Direktori Modul Ekosistem" sub={`${goSecs.length} grup · ${goSecs.reduce((n, g) => n + g.items.length, 0)} tautan internal`} className="portal-mt">
      <div className="portal-grid k3">
        {goSecs.map((g) => (
          <div key={g.judul}>
            <div className="portal-section-title">{g.judul}</div>
            {g.items.map((it) => (
              <button key={it.href + it.label} type="button" onClick={() => bukaHref(it.href)} style={{ display: "block", width: "100%", textAlign: "left", border: "1px solid var(--p-line)", background: "var(--p-card)", borderRadius: 7, padding: "6px 9px", marginBottom: 5, cursor: "pointer" }}>
                <b style={{ fontSize: 12.5 }}>{it.label}</b>
                <small style={{ display: "block", color: "var(--p-muted)", fontSize: 11 }}>{it.desc}</small>
              </button>
            ))}
          </div>
        ))}
      </div>
    </Card>
    <Card title="Induk dan enam unit usaha (register ringkas)" className="portal-mt">{ENTITAS.map((e) => <div key={e.kode} className="portal-stat-row"><span><b style={{ color: e.warna }}>{e.kode}</b> · {e.nama}</span><span>{e.bidang}</span></div>)}</Card>
    <Card title="Akses aplikasi grup" className="portal-mt"><div className="portal-card-grid">{APLIKASI.map(([r, n, d, b]) => <button key={r} type="button" className="portal-mini-card" onClick={() => pergi(r)}><div className="portal-flex portal-between"><Badge tone="info">{b}</Badge><ArrowRight size={14} /></div><h3 className="portal-mt">{n}</h3><p>{d}</p></button>)}</div></Card>
    <Card title="Akses produksi asli" className="portal-mt"><div className="portal-table-wrap"><table className="portal-table"><thead><tr><th>Proyek</th><th>Peran</th><th>URL Produksi</th><th>Status</th></tr></thead><tbody>{[ ["gio910-portal-cermin", "Holding Primary + RCOS", "/rcos.html"], ["gio910-pusat-kendali", "Pusat Kendali HA & BCP (83 Rantai)", "/kendali.html"], ["gio910gerai", "PT Gerai Storefront & POS", "/gerai.html"], ["gio910-biz.vercel.app", "Custom Domain", "/"] ].map(([p, r, u]) => <tr key={p}><td className="name">{p}</td><td>{r}</td><td><a className="portal-link" href={SUMBER.url + u.slice(1)} target="_blank" rel="noreferrer">{u}</a></td><td><Badge>Tautan</Badge></td></tr>)}</tbody></table></div></Card>
    <Card title="Konektor · status register" className="portal-mt" actions={<button className="portal-btn" onClick={refresh}><RefreshCw size={13} /> Refresh</button>}><div className="portal-table-wrap"><table className="portal-table"><thead><tr><th>Konektor</th><th>Kategori</th><th>Status</th><th>Mode Runtime</th></tr></thead><tbody>{KONEKTOR.map(([n, k, s]) => <tr key={n}><td className="name">{n}</td><td>{k}</td><td><Badge tone={s === "Aktif" ? "ok" : s === "Jeda" ? "danger" : "warn"}>{s}</Badge></td><td>{n === "Dropbox" ? "Standby" : n === "GitHub" ? "Register" : "Server-side"}</td></tr>)}</tbody></table></div>{waktu && <p className="portal-note portal-mt">Tanda waktu refresh lokal: {waktu}. Tidak menguji koneksi atau kredensial.</p>}</Card>
    <SourceNote>Data 7 entitas, 12 aplikasi, dan 14 konektor diadopsi dari halaman Ekosistem publik. Tautan produksi tetap mengarah ke portal asli.</SourceNote>
  </Page>;
}
