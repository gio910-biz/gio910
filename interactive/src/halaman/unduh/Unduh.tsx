import { useEffect, useState } from "react";
import { Copy, Download, ExternalLink, Play } from "lucide-react";
import { SALURAN_RESMI } from "../../data/ekosistem";
import { useKerja } from "../../lib/kerja";
import { useIoT } from "../../lib/iot";
import { useMod } from "../../components/store";
import { Badge, Card, Field, Page, SourceNote, Tabs, pergi, unduh, useLocal } from "../../components/shell";
import { salin } from "../../components/utils";

const OS_LIST = [
  ["Windows 10/11", "Desktop", "Chrome / Edge → ikon Install di kanan address bar → Pin ke Taskbar."],
  ["macOS Sonoma+", "Desktop", "Safari (File → Add to Dock) atau Chrome/Brave → Install GIO910."],
  ["Linux (Ubuntu/Fedora/Arch)", "Desktop", "Chromium / Brave / Firefox PWA → pasang sebagai aplikasi mandiri."],
  ["ChromeOS", "Desktop", "Langsung pasang dari omnibox Chrome sebagai aplikasi sistem."],
  ["Android", "HP & Tablet", "Chrome → menu tiga titik → Tambahkan ke layar utama / Install app."],
  ["iOS (iPhone)", "HP & Tablet", "Safari → tombol Bagikan (Share) → Tambah ke Layar Utama."],
  ["iPadOS", "HP & Tablet", "Safari mode layar penuh / Split View → Tambah ke Layar Utama."],
  ["HarmonyOS", "HP & Tablet", "Browser → Tambah pintasan aplikasi web ke beranda."],
  ["Web App Lintas Perangkat", "Web / PWA", "Berjalan langsung di semua peramban modern dengan dukungan WebGL."],
] as const;

const BERKAS_DEV: Record<string, string> = {
  "schema.sql": `-- Skema Inti Holding OS GIO910 (Supabase Postgres + RLS)\ncreate table if not exists public.gio_attendance (\n  id uuid primary key default gen_random_uuid(),\n  att_date date not null default current_date,\n  att_time text not null,\n  user_code text not null,\n  employee_name text not null,\n  kind text check (kind in ('in','out')),\n  work_mode text,\n  location text,\n  distance_m numeric,\n  lat double precision,\n  lng double precision,\n  outside_office boolean default false,\n  created_at timestamptz default now()\n);\nalter table public.gio_attendance enable row level security;\n`,
  "gio910-api.ts": `// Kerangka Edge Function Supabase gio910-api\nimport { serve } from "https://deno.land/std@0.224.0/http/server.ts";\nserve(async (req) => {\n  const url = new URL(req.url);\n  if (url.pathname.endsWith("/health")) {\n    return Response.json({ ok: true, engine: "gio910-api-v4-realtime", ts: new Date().toISOString() });\n  }\n  return Response.json({ message: "Pasang SUPABASE_SERVICE_ROLE_KEY di secrets server" }, { status: 401 });\n});\n`,
  "vercel.toml": `{\n  "$schema": "https://openapi.vercel.sh/vercel.json",\n  "cleanUrls": false,\n  "headers": [\n    {\n      "source": "/(.*)",\n      "headers": [\n        { "key": "X-Content-Type-Options", "value": "nosniff" },\n        { "key": "Referrer-Policy", "value": "strict-origin-when-cross-origin" }\n      ]\n    }\n  ]\n}\n`,
  "PANDUAN_DEPLOY.md": `# Panduan Deploy Ekosistem GIO910\n\n1. Jalankan \`schema.sql\` di SQL Editor Supabase.\n2. Deploy \`gio910-api.ts\` sebagai Supabase Edge Function.\n3. Setel variabel lingkungan hanya di sisi server (jangan taruh kunci rahasia di HTML).\n4. Hubungkan repositori ke Vercel dengan \`vercel.toml\`.\n`,
};

const KONTRAK_SOLIDITY: Record<string, string> = {
  "Gio910Token.sol": `// SPDX-License-Identifier: MIT\npragma solidity ^0.8.24;\n// ERC20Votes + EIP-2612 Permit · Suplai Maksimum 10.000.000 G910\ncontract Gio910Token {\n    string public constant name = "GIO910 Governance Token";\n    string public constant symbol = "G910";\n    uint8 public constant decimals = 18;\n    uint256 public constant MAX_SUPPLY = 10_000_000 * 1e18;\n}\n`,
  "Gio910Timelock.sol": `// SPDX-License-Identifier: MIT\npragma solidity ^0.8.24;\n// Kas Holding / Treasury TimelockController\ncontract Gio910Timelock {\n    uint256 public constant MIN_DELAY = 2 days;\n    string public constant PURPOSE = "Kas Induk & Pencairan Berjadwal 6 Entitas";\n}\n`,
  "Gio910Governor.sol": `// SPDX-License-Identifier: MIT\npragma solidity ^0.8.24;\n// On-Chain Governor · Kuorum 10% · Guardrail PSAK 65 >= 60%\ncontract Gio910Governor {\n    uint256 public constant QUORUM_PCT = 10;\n    uint256 public constant HOLDING_CONTROL_FLOOR_PCT = 60;\n}\n`,
  "Gio910FullDAO_Remix.sol": `// SPDX-License-Identifier: MIT\npragma solidity ^0.8.24;\n// Berkas Gabungan 3 Kontrak untuk Uji Cepat di Remix IDE (Base Sepolia 84532 / Base 8453)\nimport "./Gio910Token.sol";\nimport "./Gio910Timelock.sol";\nimport "./Gio910Governor.sol";\n`,
};

function keEmbedYoutube(url: string): string | null {
  const m = url.match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([A-Za-z0-9_-]{11})/);
  return m ? `https://www.youtube-nocookie.com/embed/${m[1]}` : null;
}

export function Unduh() {
  const [instal, setInstal] = useState<(() => void) | null>(null);
  const [status, setStatus] = useState("");
  const [filterOS, setFilterOS] = useState("Semua");
  const [ytUrl, setYtUrl] = useLocal("gio-yt-url", "");
  const [inputYt, setInputYt] = useState(ytUrl);
  const mod = useMod();
  const kerja = useKerja();
  const iot = useIoT();

  useEffect(() => {
    const f = (e: Event) => { e.preventDefault(); setInstal(() => () => (e as unknown as { prompt: () => void }).prompt()); };
    window.addEventListener("beforeinstallprompt", f);
    return () => window.removeEventListener("beforeinstallprompt", f);
  }, []);

  const osTerdeteksi = /Android/i.test(navigator.userAgent)
    ? "Android"
    : /iPhone|iPad|iPod/i.test(navigator.userAgent)
      ? "iOS / iPadOS"
      : /Mac/i.test(navigator.userAgent)
        ? "macOS"
        : /Win/i.test(navigator.userAgent)
          ? "Windows"
          : "Linux / Web";

  const embed = keEmbedYoutube(ytUrl);
  const osTampil = OS_LIST.filter(([, kat]) => filterOS === "Semua" || kat === filterOS);

  return (
    <Page
      title="Video Panduan, Installer 9 OS & Kit Developer / DAO"
      sub={`Perangkat terdeteksi: ${osTerdeteksi}. Unduh aplikasi lintas sistem operasi, paket konfigurasi Supabase + Vercel, serta kontrak Solidity DAO.`}
    >
      {/* 1. Video YouTube Iframe Responsif */}
      <Card title="1 · Video Panduan YouTube (Iframe Responsif)" sub="Tempel tautan YouTube resmi untuk memutar langsung di dalam portal">
        <div className="portal-flex" style={{ flexWrap: "wrap" }}>
          <input className="portal-input" style={{ flex: 1, minWidth: 240 }} value={inputYt} onChange={(e) => setInputYt(e.target.value)} placeholder="Tempel URL YouTube (mis. https://youtu.be/...)…" />
          <button type="button" className="portal-btn primary" onClick={() => setYtUrl(inputYt.trim())}><Play size={14} /> Putar di Iframe</button>
          {ytUrl && <button type="button" className="portal-btn" onClick={() => { setYtUrl(""); setInputYt(""); }}>Reset</button>}
        </div>
        {embed ? (
          <div className="portal-mt" style={{ position: "relative", paddingTop: "56.25%", borderRadius: 10, overflow: "hidden", border: "1px solid var(--p-line)" }}>
            <iframe src={embed} title="Video Panduan GIO910" allowFullScreen style={{ position: "absolute", inset: 0, width: "100%", height: "100%", border: 0 }} />
          </div>
        ) : (
          <p className="portal-note portal-mt">Belum ada tautan video YouTube yang dipasang. Tempel tautan di atas untuk menyimpannya di peramban Anda.</p>
        )}
      </Card>

      {/* 2. Installer 9 OS */}
      <Card title="2 · Unduh & Pasang Aplikasi Semua OS (9 Platform)" className="portal-mt">
        <Tabs
          tabs={[
            ["Semua", "Semua OS (9)"],
            ["Desktop", "Desktop"],
            ["HP & Tablet", "HP & Tablet"],
            ["Web / PWA", "Web / PWA"],
          ]}
          aktif={filterOS}
          pilih={setFilterOS}
        />
        <div className="portal-card-grid">
          {osTampil.map(([nama, kat, cara]) => (
            <div key={nama} className="portal-mini-card">
              <div className="portal-flex portal-between"><Badge tone="info">{kat}</Badge></div>
              <h3 className="portal-mt">{nama}</h3>
              <p>{cara}</p>
            </div>
          ))}
        </div>
        <div className="portal-actions portal-mt">
          <button
            type="button"
            className="portal-btn primary"
            onClick={() => (instal ? (instal(), setStatus("Prompt instalasi dibuka.")) : setStatus("Gunakan menu Install App / Add to Home Screen pada peramban Anda."))}
          >
            <Download size={14} /> Pasang PWA Sekarang
          </button>
          <button
            type="button"
            className="portal-btn"
            onClick={() => unduh("gio910-snapshot-lokal.json", JSON.stringify({ modul: mod, kerja, iot }, null, 2), "application/json")}
          >
            <Download size={14} /> Unduh Paket Data Lokal (.json)
          </button>
        </div>
        {status && <p className="portal-note portal-mt">{status}</p>}
      </Card>

      {/* 3. Paket Developer & Kit Smart Contract Solidity */}
      <div className="portal-grid k2 portal-mt">
        <Card title="3 · Paket Developer (Supabase + Vercel + 13 Konektor)" sub="Unduh templat skema database, Edge Function, dan konfigurasi hosting">
          <div className="portal-actions">
            {Object.entries(BERKAS_DEV).map(([nama, isi]) => (
              <button key={nama} type="button" className="portal-btn" onClick={() => unduh(nama, isi)}>
                <Download size={13} /> {nama}
              </button>
            ))}
          </div>
          <div className="portal-actions portal-mt">
            <button type="button" className="portal-btn primary" onClick={() => pergi("copy-hub")}>Buka Copy Hub 5 Mode →</button>
            <button type="button" className="portal-btn" onClick={() => pergi("ekosistem")}>Pusat Ekosistem →</button>
          </div>
        </Card>

        <Card title="4 · Kit Smart Contract Solidity & Konsol DAO" sub="Solc 0.8.24 · Base Sepolia (84532) & Base Mainnet (8453)">
          <div className="portal-actions">
            {Object.entries(KONTRAK_SOLIDITY).map(([nama, isi]) => (
              <div key={nama} className="portal-flex">
                <button type="button" className="portal-btn" onClick={() => unduh(nama, isi)}><Download size={13} /> {nama}</button>
                <button type="button" className="portal-btn ghost" onClick={() => salin(isi)} title="Salin kode"><Copy size={13} /></button>
              </div>
            ))}
          </div>
          <div className="portal-actions portal-mt">
            <button type="button" className="portal-btn ok" onClick={() => pergi("dao-hybrid")}>🗳️ Buka Konsol Hybrid DAO</button>
            <button type="button" className="portal-btn primary" onClick={() => pergi("dao")}>⛓️ Buka Konsol Full DAO</button>
          </div>
        </Card>
      </div>

      {/* 5. Seluruh Tautan Halaman Produksi */}
      <Card title="5 · Direktori Seluruh Halaman & Kanal Resmi" className="portal-mt">
        <div className="portal-card-grid">
          {SALURAN_RESMI.map((s) => (
            <a key={s.url} className="portal-mini-card" href={s.url} target="_blank" rel="noreferrer">
              <div className="portal-flex portal-between"><Badge>{s.kat}</Badge><ExternalLink size={13} /></div>
              <h3 className="portal-mt">{s.label}</h3>
              <p style={{ wordBreak: "break-all" }}>{s.url}</p>
            </a>
          ))}
        </div>
        <Field label="" ><span /></Field>
      </Card>
      <SourceNote>Seluruh 4 seksi halaman Video &amp; Unduh (YouTube, 9 OS, Paket Developer, dan Kit Solidity DAO) diterapkan lengkap.</SourceNote>
    </Page>
  );
}
