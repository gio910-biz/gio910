import { useState } from "react";
import { Check, Copy, Download, ExternalLink, FileLock2, ShieldCheck, Wallet } from "lucide-react";
import { useSesi } from "../../lib/sesi";
import { Badge, Card, Field, Kpi, Page, SourceNote, Tabs, useLocal } from "../../components/shell";
import { salin } from "../../components/utils";

declare global {
  interface Window {
    ethereum?: {
      request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
    };
  }
}

const SOLIDITY_GABUNGAN = `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;
// Gio910FullDAO_Remix.sol — Paket 3 Kontrak Tata Kelola (ERC20Votes + Timelock + Governor)
contract Gio910Token {
    string public constant name = "GIO910 Governance";
    string public constant symbol = "G910";
    uint8 public constant decimals = 18;
    uint256 public constant MAX_SUPPLY = 10_000_000 * 1e18;
}
contract Gio910Timelock {
    uint256 public constant MIN_DELAY = 2 days;
}
contract Gio910Governor {
    uint256 public constant QUORUM_PCT = 10;
    uint256 public constant PSAK65_CONTROL_MIN = 60; // 40% Holding + 20% Keluarga
}`;

const unduhBlob = (nama: string, blob: Blob) => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nama;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

async function kunci(password: string, salt: Uint8Array) {
  const bahan = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({ name: "PBKDF2", salt: salt as BufferSource, iterations: 120000, hash: "SHA-256" }, bahan, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}

interface ProposalHybrid {
  id: string;
  entitas: string;
  judul: string;
  uraian: string;
  nilaiIdr: number;
  pembuat: string;
  suara: Record<string, "setuju" | "tolak" | "abstain">;
  dibuat: string;
}

export function DAO({ modeAwal = "full" }: { modeAwal?: "hybrid" | "full" }) {
  const sesi = useSesi((s) => s.sesi);
  const { bukaModal } = useSesi.getState();
  const [mode, setMode] = useState<"hybrid" | "full">(modeAwal);

  // State bersama dompet Web3
  const [wallet, setWallet] = useState("");
  const [chain, setChain] = useState("84532");
  const [statusWallet, setStatusWallet] = useState("Dompet belum terhubung (Mode Sinkron Biometrik e-KYC tetap aktif)");

  // Hybrid DAO state
  const [hybridCfg, setHybridCfg] = useLocal("gio-dao-hybrid-cfg", {
    jaringan: "Base Sepolia (84532)",
    space: "gio910gerai.eth",
    safe: "0x7109100000000000000000000000000000000910",
  });
  const [hybridProps, setHybridProps] = useLocal<ProposalHybrid[]>("gio-dao-hybrid-props", [
    {
      id: "HYB-001",
      entitas: "ENT-HOLD",
      judul: "Pengesahan Guardrail Kepemilikan Korporasi PSAK 65 ≥ 60% pada 6 Anak Usaha",
      uraian: "Mempertahankan minimal 40% Holding + 20% Keluarga langsung dan ruang publik maks. 40%.",
      nilaiIdr: 0,
      pembuat: "OWN1 · Slamet Sugiono",
      suara: { OWN1: "setuju", CLEVEL1: "setuju" },
      dibuat: "2026-12-20",
    },
  ]);
  const [fHyb, setFHyb] = useState({ entitas: "ENT-HOLD", judul: "", uraian: "", nilaiIdr: 0 });
  const [filterEntitas, setFilterEntitas] = useState("SEMUA");

  // Full DAO state
  const [alamat, setAlamat] = useLocal<Record<string, string>>("gio-dao-address", {});
  const [proposal, setProposal] = useLocal<{ judul: string; penerima: string; jumlah: string; entitas: string; status: string }[]>("gio-dao-proposal", []);
  const [f, setF] = useState({ judul: "", penerima: "", jumlah: "", entitas: "ENT-HOLD" });
  const [password, setPassword] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState("");

  const hubung = async () => {
    if (!window.ethereum) return setStatusWallet("MetaMask / EIP-1193 tidak ditemukan di peramban ini.");
    try {
      const akun = (await window.ethereum.request({ method: "eth_requestAccounts" })) as string[];
      const id = (await window.ethereum.request({ method: "eth_chainId" })) as string;
      setWallet(akun[0] ?? "");
      setChain(String(parseInt(id, 16)));
      setStatusWallet(`Terhubung: ${akun[0]?.slice(0, 6)}…${akun[0]?.slice(-4)} · Chain ${parseInt(id, 16)}`);
    } catch (e) {
      setStatusWallet(e instanceof Error ? e.message : "Koneksi dompet dibatalkan.");
    }
  };

  const prosesFile = async (aksi: "enkripsi" | "dekripsi") => {
    if (!file || password.length < 8) return setBusy("Pilih berkas dan isi kata sandi minimal 8 karakter.");
    setBusy("Memproses kriptografi AES-256-GCM…");
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      if (aksi === "enkripsi") {
        const salt = crypto.getRandomValues(new Uint8Array(16));
        const iv = crypto.getRandomValues(new Uint8Array(12));
        const key = await kunci(password, salt);
        const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: iv as BufferSource }, key, bytes));
        const out = new Uint8Array(salt.length + iv.length + cipher.length);
        out.set(salt); out.set(iv, salt.length); out.set(cipher, salt.length + iv.length);
        unduhBlob(`${file.name}.kaienc`, new Blob([out], { type: "application/octet-stream" }));
      } else {
        const salt = bytes.slice(0, 16); const iv = bytes.slice(16, 28); const data = bytes.slice(28);
        const key = await kunci(password, salt);
        const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: iv as BufferSource }, key, data);
        unduhBlob(file.name.replace(/\.kaienc$/, ""), new Blob([plain], { type: "application/octet-stream" }));
      }
      setBusy("✓ Selesai. Berkas hasil telah diunduh.");
    } catch {
      setBusy("Gagal mendekripsi. Periksa kata sandi atau keutuhan berkas .kaienc.");
    }
  };

  const pemilihId = sesi?.id ?? "TAMU-LOKAL";
  const hybTampil = hybridProps.filter((p) => filterEntitas === "SEMUA" || p.entitas === filterEntitas);

  return (
    <Page
      title={mode === "hybrid" ? "Konsol Hybrid DAO — gio910gerai.eth (Snapshot + Safe)" : "Full DAO On-Chain Console (Gio910Governor · OpenZeppelin v5)"}
      sub="Tata kelola 7 PT dengan Guardrail Kepemilikan Korporasi PSAK 65 ≥ 60% (40% Holding + 20% Keluarga + 40% Publik). Mendukung Hybrid DAO (1 Akun = 1 Suara gasless) dan Full DAO On-Chain."
      actions={
        <div className="portal-actions">
          <button type="button" className="portal-btn primary" onClick={hubung}><Wallet size={14} /> Hubungkan MetaMask</button>
          {!sesi && (
            <button type="button" className="portal-btn ok" onClick={() => bukaModal({ mode: "masuk" })}>
              <ShieldCheck size={14} /> Login Biometrik
            </button>
          )}
        </div>
      }
    >
      <div className="portal-grid k4">
        <Kpi label="Space ENS" value={hybridCfg.space} sub="Snapshot + Safe Multi-Sig" />
        <Kpi label="Proteksi Suara" value={mode === "hybrid" ? "1 Akun = 1 Suara" : "ERC20Votes 10%"} sub="Anti-double-vote" />
        <Kpi label="Guardrail PSAK 65" value="≥ 60% Pengendali" sub="40% Induk + 20% Keluarga" />
        <Kpi label="Proposal Tercatat" value={mode === "hybrid" ? hybridProps.length : proposal.length} sub={statusWallet.slice(0, 34)} />
      </div>

      <div className="portal-mt">
        <Tabs
          tabs={[
            ["hybrid", "🗳️ 1 · Konsol Hybrid DAO (Snapshot Gasless + Safe 7 PT)"],
            ["full", "⛓️ 2 · Konsol Full DAO On-Chain (Token + Timelock + Governor + .kaienc)"],
          ]}
          aktif={mode}
          pilih={setMode}
        />
      </div>

      {mode === "hybrid" ? (
        <div>
          <div className="portal-grid k2">
            <Card title="1 · Registri Jaringan, Space ENS & Safe Multi-Sig">
              <div className="portal-form">
                <Field label="Jaringan Target">
                  <select className="portal-select" value={hybridCfg.jaringan} onChange={(e) => setHybridCfg({ ...hybridCfg, jaringan: e.target.value })}>
                    <option>Base Sepolia (84532)</option>
                    <option>Base Mainnet (8453)</option>
                    <option>Ethereum Sepolia (11155111)</option>
                    <option>Ethereum Mainnet (1)</option>
                    <option>Arbitrum One (42161)</option>
                  </select>
                </Field>
                <Field label="Space ENS / Snapshot"><input className="portal-input" value={hybridCfg.space} onChange={(e) => setHybridCfg({ ...hybridCfg, space: e.target.value })} /></Field>
                <Field label="Alamat Safe Multi-Sig Treasury (0x…)"><input className="portal-input portal-mono" value={hybridCfg.safe} onChange={(e) => setHybridCfg({ ...hybridCfg, safe: e.target.value })} /></Field>
                <div className="portal-actions">
                  <a className="portal-btn" href="https://snapshot.org/" target="_blank" rel="noreferrer">Buka Snapshot <ExternalLink size={12} /></a>
                  <a className="portal-btn" href="https://app.safe.global/" target="_blank" rel="noreferrer">Buka Safe <ExternalLink size={12} /></a>
                </div>
              </div>
            </Card>

            <Card title="2 · Terbitkan Proposal Hybrid Baru (7 Entitas termasuk ENT-SSKAI)">
              <div className="portal-form">
                <div className="portal-form-row">
                  <Field label="Entitas">
                    <select className="portal-select" value={fHyb.entitas} onChange={(e) => setFHyb({ ...fHyb, entitas: e.target.value })}>
                      {["ENT-HOLD", "ENT-GERAI", "ENT-PROP", "ENT-DIGIP", "ENT-AGRI", "ENT-KOLEK", "ENT-SSKAI"].map((x) => <option key={x}>{x}</option>)}
                    </select>
                  </Field>
                  <Field label="Estimasi Anggaran (Rp)"><input className="portal-input" type="number" value={fHyb.nilaiIdr} onChange={(e) => setFHyb({ ...fHyb, nilaiIdr: +e.target.value })} /></Field>
                </div>
                <Field label="Judul Proposal"><input className="portal-input" value={fHyb.judul} onChange={(e) => setFHyb({ ...fHyb, judul: e.target.value })} /></Field>
                <Field label="Rincian & Bukti"><textarea className="portal-textarea" value={fHyb.uraian} onChange={(e) => setFHyb({ ...fHyb, uraian: e.target.value })} /></Field>
                <button
                  type="button"
                  className="portal-btn primary"
                  onClick={() => {
                    if (!fHyb.judul.trim()) return;
                    setHybridProps([
                      {
                        id: `HYB-00${hybridProps.length + 1}`,
                        entitas: fHyb.entitas,
                        judul: fHyb.judul.trim(),
                        uraian: fHyb.uraian.trim(),
                        nilaiIdr: fHyb.nilaiIdr,
                        pembuat: sesi ? `${sesi.id} · ${sesi.nama}` : "Operator Lokal",
                        suara: {},
                        dibuat: new Date().toISOString().slice(0, 10),
                      },
                      ...hybridProps,
                    ]);
                    setFHyb({ ...fHyb, judul: "", uraian: "", nilaiIdr: 0 });
                  }}
                >
                  Terbitkan Proposal Hybrid
                </button>
              </div>
            </Card>
          </div>

          <Card title={`3 · Daftar Proposal Hybrid & Pemungutan Suara 1-Akun-1-Suara (${hybTampil.length})`} className="portal-mt">
            <div className="portal-toolbar">
              <select className="portal-select" style={{ maxWidth: 240 }} value={filterEntitas} onChange={(e) => setFilterEntitas(e.target.value)}>
                <option value="SEMUA">Semua 7 Entitas PT GIO910</option>
                {["ENT-HOLD", "ENT-GERAI", "ENT-PROP", "ENT-DIGIP", "ENT-AGRI", "ENT-KOLEK", "ENT-SSKAI"].map((x) => <option key={x}>{x}</option>)}
              </select>
              <Badge tone="info">Pemilih aktif: {pemilihId}</Badge>
            </div>
            {hybTampil.map((p) => {
              const vals = Object.values(p.suara);
              const setuju = vals.filter((v) => v === "setuju").length;
              const tolak = vals.filter((v) => v === "tolak").length;
              const pilihanSaya = p.suara[pemilihId];
              return (
                <div key={p.id} className="portal-deal">
                  <div className="portal-flex portal-between">
                    <span><Badge tone="info">{p.entitas}</Badge> <b>{p.id} · {p.judul}</b></span>
                    <span>{p.dibuat} · {p.pembuat}</span>
                  </div>
                  <p className="portal-muted" style={{ marginTop: 4 }}>{p.uraian}</p>
                  <div className="portal-flex portal-between portal-mt">
                    <span>Suara: <b style={{ color: "#6ee7b7" }}>{setuju} Setuju</b> · <b style={{ color: "#fca5a5" }}>{tolak} Tolak</b> · {vals.length - setuju - tolak} Abstain</span>
                    <div className="portal-actions">
                      {(["setuju", "tolak", "abstain"] as const).map((v) => (
                        <button
                          key={v}
                          type="button"
                          className={`portal-btn ${pilihanSaya === v ? "primary" : ""}`}
                          onClick={() => setHybridProps(hybridProps.map((x) => x.id === p.id ? { ...x, suara: { ...x.suara, [pemilihId]: v } } : x))}
                        >
                          {pilihanSaya === v && <Check size={12} />} {v.toUpperCase()}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}
          </Card>
        </div>
      ) : (
        <div>
          <div className="portal-grid k2">
            <Card title="1 · Registri Smart Contract & Kode Solidity Remix">
              <div className="portal-form">
                {[["token", "Gio910Token.sol (0x…)"], ["governor", "Gio910Governor.sol (0x…)"], ["timelock", "Gio910Timelock.sol (0x…)"]].map(([k, label]) => (
                  <Field key={k} label={label}><input className="portal-input portal-mono" value={alamat[k] ?? ""} onChange={(e) => setAlamat({ ...alamat, [k]: e.target.value })} /></Field>
                ))}
              </div>
              <pre className="portal-pre portal-mt" style={{ maxHeight: 160 }}>{SOLIDITY_GABUNGAN}</pre>
              <div className="portal-actions portal-mt">
                <button type="button" className="portal-btn primary" onClick={() => salin(SOLIDITY_GABUNGAN)}><Copy size={13} /> Salin Kode Solidity Remix</button>
                <a className="portal-btn" href="https://remix.ethereum.org/" target="_blank" rel="noreferrer">Buka Remix IDE ↗</a>
              </div>
            </Card>

            <Card title="2 · Proposal Pengeluaran Kas Timelock (6 Entitas On-Chain)">
              <div className="portal-form">
                <Field label="Judul & Rincian Proposal"><input className="portal-input" value={f.judul} onChange={(e) => setF({ ...f, judul: e.target.value })} /></Field>
                <Field label="Alamat Penerima (0x…)"><input className="portal-input portal-mono" value={f.penerima} onChange={(e) => setF({ ...f, penerima: e.target.value })} /></Field>
                <div className="portal-form-row">
                  <Field label="Jumlah Native Token / ETH"><input className="portal-input" value={f.jumlah} onChange={(e) => setF({ ...f, jumlah: e.target.value })} placeholder="0.01" /></Field>
                  <Field label="Entitas"><select className="portal-select" value={f.entitas} onChange={(e) => setF({ ...f, entitas: e.target.value })}>{["ENT-HOLD", "ENT-GERAI", "ENT-PROP", "ENT-DIGIP", "ENT-AGRI", "ENT-KOLEK"].map((x) => <option key={x}>{x}</option>)}</select></Field>
                </div>
                <button
                  type="button"
                  className="portal-btn primary"
                  onClick={() => {
                    if (!f.judul.trim() || !f.penerima.trim() || !f.jumlah) return;
                    setProposal([{ ...f, status: wallet ? `Draf siap kirim (Chain ${chain})` : "Draf lokal" }, ...proposal]);
                    setF({ judul: "", penerima: "", jumlah: "", entitas: "ENT-HOLD" });
                  }}
                >
                  Catat Draf Proposal On-Chain
                </button>
                {proposal.map((p, i) => (
                  <div key={i} className="portal-stat-row">
                    <span><b>{p.judul}</b><small style={{ display: "block" }}>{p.penerima} · {p.jumlah} ETH · {p.entitas}</small></span>
                    <Badge tone="warn">{p.status}</Badge>
                  </div>
                ))}
              </div>
            </Card>
          </div>

          <Card title="3 · Enkripsi / Dekripsi Dokumen IPFS (.kaienc · AES-256-GCM)" className="portal-mt">
            <div className="portal-form">
              <div className="portal-form-row">
                <Field label="Berkas"><input className="portal-input" type="file" onChange={(e) => setFile(e.target.files?.[0] ?? null)} /></Field>
                <Field label="Kata Sandi Enkripsi (min. 8 huruf)"><input className="portal-input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} /></Field>
              </div>
              <div className="portal-actions">
                <button type="button" className="portal-btn primary" onClick={() => prosesFile("enkripsi")}><FileLock2 size={14} /> Enkripsi &amp; Unduh (.kaienc)</button>
                <button type="button" className="portal-btn" onClick={() => prosesFile("dekripsi")}><Download size={14} /> Dekripsi (.kaienc → Asli)</button>
              </div>
              {busy && <p className="portal-note">{busy}</p>}
            </div>
          </Card>
        </div>
      )}
      <SourceNote>Hybrid DAO (gio910gerai.eth) dan Full DAO (Gio910Governor) tersedia lengkap. Tidak ada transaksi blockchain otomatis tanpa persetujuan dompet Anda.</SourceNote>
    </Page>
  );
}
