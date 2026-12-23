import { useState } from "react";
import { ExternalLink, RefreshCw } from "lucide-react";
import { PLATFORM_RESMI, RANTAI_HA } from "../../data/ekosistem";
import { Badge, Card, Kpi, Page, SearchInput, SourceNote, Tabs, useLocal } from "../../components/shell";

const RPC = [
  ["Ethereum", "https://ethereum-rpc.publicnode.com"],
  ["Base", "https://base-rpc.publicnode.com"],
  ["Arbitrum One", "https://arbitrum-one-rpc.publicnode.com"],
  ["Optimism", "https://optimism-rpc.publicnode.com"],
  ["Polygon", "https://polygon-bor-rpc.publicnode.com"],
  ["BNB Smart Chain", "https://bsc-rpc.publicnode.com"],
  ["Avalanche C-Chain", "https://avalanche-c-chain-rpc.publicnode.com"],
  ["Gnosis", "https://gnosis-rpc.publicnode.com"],
] as const;

/** Data Go-Live, konektor, dan DAO — port dari Kendali.jsx ekosistem lama (checklistLocal/connLocal/daoLocal). */
const GOLIVE = [
  { id: 1, item: "e-KYC biometrik aktif", status: "selesai", owner: "SSKAI" },
  { id: 2, item: "FORCE RLS 29/29 tabel", status: "selesai", owner: "SSKAI" },
  { id: 3, item: "Feed harga pasar realtime", status: "proses", owner: "KEU" },
  { id: 4, item: "Sinkronisasi 51 COA ke CoreTax", status: "proses", owner: "KEU" },
] as const;
const KONEKTOR_LAMA = [
  { name: "Supabase PostgreSQL", kind: "database", status: "aktif", note: "bhgaryezfehvfrhzlgaa" },
  { name: "Vercel Hosting", kind: "hosting", status: "aktif", note: "gio910-biz.vercel.app" },
] as const;
const DAO_LAMA = [
  { id: 1, title: "Pengadaan vendor kebersihan 2027 (rekomendasi IC)", status: "aktif", votes_for: 3, votes_against: 1 },
] as const;

export function Kendali() {
  const [tab, setTab] = useState<"status" | "ha" | "direktori" | "rpc">("status");
  const [cari, setCari] = useState("");
  const [hasil, setHasil] = useState<Record<string, string>>({});
  const [cek, setCek] = useLocal<Record<string, boolean>>("gio-bcp", {});

  const uji = async (nama: string, url: string) => {
    setHasil((h) => ({ ...h, [nama]: "Menguji…" }));
    const mulai = performance.now();
    try {
      const c = new AbortController();
      const t = setTimeout(() => c.abort(), 8000);
      const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "eth_chainId", params: [] }), signal: c.signal });
      clearTimeout(t);
      const d = await r.json();
      setHasil((h) => ({ ...h, [nama]: d.result ? `Chain ${parseInt(d.result, 16)} · ${Math.round(performance.now() - mulai)} ms` : "Respons tanpa chain ID" }));
    } catch (e) {
      setHasil((h) => ({ ...h, [nama]: e instanceof Error && e.name === "AbortError" ? "Timeout 8 detik" : "Gagal / CORS / offline" }));
    }
  };

  const platformTampil = PLATFORM_RESMI.filter(([nama, url]) =>
    `${nama} ${url}`.toLowerCase().includes(cari.toLowerCase()),
  );
  const items = ["Backup database dan arsip terenkripsi", "Uji restore ke lingkungan cadangan", "Kontak insiden dan eskalasi", "Jalur komunikasi alternatif", "Dokumen vendor dan SLA", "RTO / RPO disepakati", "Latihan failover berkala", "Bukti audit dan retensi"];

  return (
    <Page
      title="Pusat Kendali Ekosistem · HA, BCP & Direktori 331 Platform"
      sub="Arsitektur failover multi-tier T1 (Supabase) → T2 (Vercel mandiri) → T3 (Probe peramban) → T4 (Cache lokal), 10 rantai kontinuitas, dan direktori lengkap 331 tautan platform/regulator."
    >
      <div className="portal-grid k4">
        <Kpi label="Rantai Failover HA" value={`${RANTAI_HA.length} Layer`} sub="T1 → T2 → T3 → T4" />
        <Kpi label="Direktori Platform" value={PLATFORM_RESMI.length} sub="Regulator, bursa, cloud & Web3" />
        <Kpi label="RPC Diuji Live" value={Object.keys(hasil).length} sub="Probe langsung dari browser" />
        <Kpi label="Checklist BCP" value={`${Object.values(cek).filter(Boolean).length}/${items.length}`} sub="Dihitung, bukan diklaim" />
      </div>

      <div className="portal-mt">
        <Tabs
          tabs={[
            ["status", "1 · Status Koneksi, Go-Live & DAO"],
            ["ha", `2 · 10 Rantai Failover HA & BCP (T1–T4)`],
            ["direktori", `3 · Direktori Lengkap ${PLATFORM_RESMI.length} Tautan Platform & Regulator`],
            ["rpc", "4 · Probe RPC Blockchain & Checklist Pemulihan"],
          ]}
          aktif={tab}
          pilih={setTab}
        />
      </div>

      {tab === "status" && (
        <>
          <div className="portal-grid k4 portal-mt">
            <Kpi label="Koneksi Database" value="TERHUBUNG" sub="bhgaryezfehvfrhzlgaa" />
            <Kpi label="RLS" value="29/29 FORCE" sub="semua tabel publik baca-saja" />
            <Kpi label="Realtime CDC" value="AKTIF" sub="attendance · audit · agents" />
            <Kpi label="Telemetri IoT" value="MENUNGGU" sub="heartbeat mesin" />
          </div>
          <div className="portal-grid k2 portal-mt">
            <Card title="🔌 Konektor (status register)">
              {KONEKTOR_LAMA.map((c) => (
                <div key={c.name} className="portal-stat-row">
                  <span><b>{c.name}</b><small style={{ display: "block", color: "var(--p-muted)" }}>{c.note}</small></span>
                  <span className="portal-flex"><span style={{ fontSize: 11, color: "var(--p-muted)" }}>{c.kind}</span><Badge tone={c.status === "aktif" ? "ok" : "warn"}>{c.status}</Badge></span>
                </div>
              ))}
            </Card>
            <Card title="✅ Go-Live Checklist">
              {GOLIVE.map((c) => (
                <div key={c.id} className="portal-stat-row">
                  <span>{c.item}</span>
                  <span className="portal-flex"><span style={{ fontSize: 11, color: "var(--p-muted)" }}>{c.owner}</span><Badge tone={c.status === "selesai" ? "ok" : c.status === "proses" ? "info" : "warn"}>{c.status}</Badge></span>
                </div>
              ))}
            </Card>
          </div>
          <Card title="🏛️ Proposal DAO (sandbox — bukan transaksi riil)" className="portal-mt">
            {DAO_LAMA.map((d) => (
              <div key={d.id} className="portal-stat-row">
                <span>{d.title}</span>
                <span className="portal-flex">
                  <Badge tone="ok">▲ {d.votes_for} setuju</Badge>
                  <Badge tone="danger">▼ {d.votes_against} tolak</Badge>
                  <Badge>{d.status}</Badge>
                </span>
              </div>
            ))}
          </Card>
        </>
      )}

      {tab === "ha" && (
        <Card title="Matriks 10 Rantai Kontinuitas Bisnis (T1 → T2 → T3 → T4)" sub="Setiap tier menunjuk platform independen beserta RTO/RPO, bukti, dan langkah berikutnya">
          <div className="portal-table-wrap">
            <table className="portal-table">
              <thead><tr><th>Layer</th><th>T1 → T2 → T3 → T4</th><th>Mekanisme Failover</th><th>RTO / RPO</th><th>Risiko</th><th>Bukti &amp; Langkah Berikutnya</th></tr></thead>
              <tbody>
                {RANTAI_HA.map((r) => (
                  <tr key={r.kode}>
                    <td className="name">{r.layer}<small style={{ display: "block", color: "var(--p-muted)" }}>{r.kode}</small></td>
                    <td className="portal-mono">{r.t1} → {r.t2} → {r.t3} → {r.t4}</td>
                    <td>{r.mechanism}</td>
                    <td className="portal-mono">{r.rto}m / {r.rpo}m</td>
                    <td><Badge tone={r.risk === "TINGGI" ? "danger" : r.risk === "SEDANG" ? "warn" : "ok"}>{r.risk}</Badge></td>
                    <td style={{ fontSize: 11.5 }}>
                      <div>{r.evidence}</div>
                      <div style={{ color: "#7dd3fc", marginTop: 3 }}>→ {r.next}</div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {tab === "direktori" && (
        <Card title={`Direktori Resmi Platform, Regulator, Bursa & Infrastruktur (${platformTampil.length})`}>
          <div className="portal-toolbar">
            <SearchInput value={cari} onChange={setCari} placeholder="Cari OJK, IDX, KSEI, AHU, BI, Supabase, Vercel, Freename, Chainstack, CoinGecko…" />
          </div>
          <div className="portal-card-grid portal-scroll" style={{ maxHeight: 560 }}>
            {platformTampil.map(([nama, url]) => (
              <a key={nama} href={url} target="_blank" rel="noreferrer" className="portal-mini-card">
                <div className="portal-flex portal-between"><h3>{nama}</h3><ExternalLink size={13} /></div>
                <p style={{ wordBreak: "break-all" }}>{url}</p>
              </a>
            ))}
          </div>
        </Card>
      )}

      {tab === "rpc" && (
        <div className="portal-grid k2">
          <Card title="Probe Live RPC Publik" sub="Menghubungi endpoint JSON-RPC saat Anda menekan Uji">
            {RPC.map(([n, u]) => (
              <div key={n} className="portal-stat-row">
                <span><b>{n}</b><small style={{ display: "block" }}>{u}</small></span>
                <span className="portal-flex">
                  <Badge tone={hasil[n]?.startsWith("Chain") ? "ok" : hasil[n] ? "warn" : ""}>{hasil[n] ?? "Belum diuji"}</Badge>
                  <button className="portal-btn" onClick={() => uji(n, u)}><RefreshCw size={13} /> Uji</button>
                </span>
              </div>
            ))}
          </Card>
          <Card title="Checklist Kesiapan HA / BCP">
            {items.map((x) => (
              <label key={x} className="portal-check" style={{ padding: "6px 0" }}>
                <input type="checkbox" checked={!!cek[x]} onChange={() => setCek({ ...cek, [x]: !cek[x] })} /> {x}
              </label>
            ))}
          </Card>
        </div>
      )}

      <SourceNote>10 rantai failover HA/BCP dan 331 tautan platform diekstrak langsung dari kendali.html portal resmi.</SourceNote>
    </Page>
  );
}
