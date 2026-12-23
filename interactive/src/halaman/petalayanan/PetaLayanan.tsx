import { useState } from "react";
import { ArrowRight, ExternalLink, MapPin, Radio, ShieldCheck } from "lucide-react";
import { AGEN, LANTAI, ORANG } from "../../data";
import { PETA_LAYANAN, SALURAN_RESMI } from "../../data/ekosistem";
import { SUMBER } from "../../components/data";
import { SesiKantor17 } from "../../components/SesiKantor17";
import { diMeja, jumlahHadir, statusDari, useAbsensi } from "../../lib/absensi";
import { useIoT } from "../../lib/iot";
import { useSesi } from "../../lib/sesi";
import { jam } from "../../lib/waktu";
import { Badge, Card, Kpi, Page, SearchInput, SourceNote, pergi } from "../../components/shell";

function ruteDariHref(href: string): string | null {
  if (href === "/" || href === "/index.html" || href === "/index.html#kantor") return "kantor";
  const mHash = href.match(/#(ringkas|tugas|org|inv|aset|dokumen|alur|vendor|unduh|kantor)/);
  if (mHash) return mHash[1];
  if (href.includes("organisasi")) return "bagan-183";
  if (href.includes("ekosistem")) return "ekosistem";
  if (href.includes("rcos")) return "rcos";
  if (href.includes("parameter")) return "parameter";
  if (href.includes("karir")) return "karir";
  if (href.includes("vending")) return "vending";
  if (href.includes("gerai")) return "gerai";
  if (href.includes("pos")) return "pos";
  if (href.includes("analisa")) return "analisa";
  if (href.includes("copy-hub")) return "copy-hub";
  if (href.includes("investasi")) return "investasi";
  if (href.includes("kendali")) return "kendali";
  if (href.includes("dao-hybrid")) return "dao-hybrid";
  if (href.includes("dao")) return "dao";
  if (href.includes("layar")) return "layar";
  if (href.includes("lokal")) return "lokal";
  if (href.includes("unduh") || href.includes("wrappers")) return "unduh";
  if (href.includes("seo")) return "seo";
  return null;
}

export function PetaLayanan() {
  const [cari, setCari] = useState("");
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
  const q = norm(cari);

  const seksiTampil = PETA_LAYANAN.map((s) => ({
    ...s,
    items: s.items.filter((it) => !q || norm(`${s.judul} ${it.label} ${it.desc} ${it.href}`).includes(q)),
  })).filter((s) => s.items.length > 0);

  const totalLink = seksiTampil.reduce((n, s) => n + s.items.length, 0);

  return (
    <Page
      title="Peta Layanan Ekosistem (/go/)"
      sub="Direktori lengkap 6 kelompok & 49 tautan layanan PT GIO910 Holding Investasi beserta 6 unit usaha. Klik kartu untuk membuka modul di aplikasi ini, atau klik ikon ↗ untuk membuka URL eksternal."
      actions={<Badge tone="info">{totalLink} tautan aktif</Badge>}
    >
      <Card>
        <div className="portal-toolbar" style={{ marginBottom: 0 }}>
          <SearchInput value={cari} onChange={setCari} placeholder="Cari layanan, buku, mesin vending, DAO, RCOS, karir, iklan…" />
        </div>
      </Card>

      {seksiTampil.map((s) => (
        <Card key={s.judul} title={s.judul} sub={`${s.items.length} layanan`}>
          <div className="portal-card-grid">
            {s.items.map((it, idx) => {
              const lokal = ruteDariHref(it.href);
              const urlAsli = it.href.startsWith("http") ? it.href : `${SUMBER.url}${it.href.replace(/^\//, "")}`;
              return (
                <div key={`${it.href}-${idx}`} className="portal-mini-card">
                  <div className="portal-flex portal-between">
                    <h3>{it.label}</h3>
                    <a href={urlAsli} target="_blank" rel="noreferrer" className="portal-link" title={`Buka sumber: ${urlAsli}`}>
                      <ExternalLink size={13} />
                    </a>
                  </div>
                  <p>{it.desc || it.href}</p>
                  <div className="meta">
                    <span className="portal-mono">{it.href.slice(0, 28)}</span>
                    {lokal ? (
                      <button type="button" className="portal-btn primary" style={{ minHeight: 26, padding: "2px 8px", fontSize: 11 }} onClick={() => pergi(lokal)}>
                        Buka Modul <ArrowRight size={12} />
                      </button>
                    ) : (
                      <a href={urlAsli} target="_blank" rel="noreferrer" className="portal-btn" style={{ minHeight: 26, padding: "2px 8px", fontSize: 11 }}>
                        Kunjungi ↗
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      ))}

      <Card title="Saluran Resmi & Kemitraan Eksternal" sub={`${SALURAN_RESMI.length} kanal resmi`}>
        <div className="portal-card-grid">
          {SALURAN_RESMI.map((s) => (
            <a key={s.url} href={s.url} target="_blank" rel="noreferrer" className="portal-mini-card">
              <div className="portal-flex portal-between"><Badge tone="ok">{s.kat}</Badge><ExternalLink size={13} /></div>
              <h3 className="portal-mt">{s.label}</h3>
              <p style={{ wordBreak: "break-all" }}>{s.url}</p>
            </a>
          ))}
        </div>
      </Card>
      <SourceNote>Seluruh 49 tautan layanan diekstrak dari direktori /go/ portal resmi dan dihubungkan langsung ke modul aplikasi ini.</SourceNote>
    </Page>
  );
}

export function HalamanSesi17() {
  return (
    <Page
      title="Sesi Kantor Interaktif · 17 Modul Operasional"
      sub="Seluruh 17 modul kerja harian yang berjalan langsung dari jam kantor, sesi SSO RBAC, dan status kehadiran Denah 3D."
      actions={<button type="button" className="portal-btn primary" onClick={() => pergi("kantor")}>Buka Denah 3D →</button>}
    >
      <Card>
        <SesiKantor17 dalamHalaman />
      </Card>
    </Page>
  );
}

export function PortalMobile() {
  const catatan = useAbsensi((s) => s.catatan);
  const sekarang = useAbsensi((s) => s.sekarang);
  const pilihLantai = useAbsensi((s) => s.pilihLantai);
  const sesi = useSesi((s) => s.sesi);
  const { bukaModal } = useSesi.getState();
  const iot = useIoT();

  const hadir = jumlahHadir(ORANG, catatan, sekarang);
  const luar = ORANG.filter((o) => statusDari(catatan[o.id], sekarang) === "luar").length;
  const aiAktif = jumlahHadir(AGEN, catatan, sekarang);

  return (
    <Page
      title="Mobile Portal Kantor AI (PWA)"
      sub="Tampilan cepat satu tangan untuk absensi berlapis biometrik, pantauan lantai B1–Lt.7, parkir ANPR, dan akses lintas modul."
    >
      <div className="portal-grid k4">
        <Kpi label="Jam Kantor" value={`${jam(sekarang)} WIB`} sub="07:15–17:30 WIB" />
        <Kpi label="Hadir WFO" value={`${hadir}/${ORANG.length}`} sub={`${luar} luar kantor`} onClick={() => pergi("kantor")} />
        <Kpi label="Agen AI" value={`${aiAktif}/${AGEN.length}`} sub="Aktif di dok" onClick={() => pergi("bagan-183")} />
        <Kpi label="Parkir & Tamu" value={`${iot.parkir.filter((p) => p.plat).length}/31`} sub={`${iot.kartu.filter((k) => k.jenis === "tamu" && k.aktif).length} tamu RFID`} onClick={() => pergi("kantor")} />
      </div>

      <Card title={sesi ? `Sesi Aktif: ${sesi.nama} (${sesi.id})` : "Gerbang Absensi Cepat Mobile"} className="portal-mt">
        <div className="portal-actions">
          <button type="button" className="portal-btn primary" onClick={() => bukaModal({ mode: sesi ? "absen-masuk" : "masuk" })}>
            <ShieldCheck size={15} /> {sesi ? "Absen Masuk Biometrik" : "Login & Absen Biometrik"}
          </button>
          {sesi && (
            <button type="button" className="portal-btn ok" onClick={() => bukaModal({ mode: "absen-keluar", targetId: sesi.id })}>
              Absen Pulang Biometrik
            </button>
          )}
          <button type="button" className="portal-btn" onClick={() => bukaModal({ mode: "kyc" })}>🪪 e-KYC</button>
          <button type="button" className="portal-btn" onClick={() => pergi("lokal")}><MapPin size={14} /> Cek GPS</button>
        </div>
      </Card>

      <Card title="Lompat Lantai Denah 3D (B1–Lt.7)" className="portal-mt">
        <div className="portal-card-grid">
          {LANTAI.map((l) => (
            <button
              key={l.kode}
              type="button"
              className="portal-mini-card"
              onClick={() => { pilihLantai(l.indeks); pergi("kantor"); }}
            >
              <div className="portal-flex portal-between"><Badge tone="info">Lt. {l.kode}</Badge><Radio size={13} /></div>
              <h3 className="portal-mt">{l.nama}</h3>
              <p>{l.meja} meja SDM · {l.dok} dok AI · {l.ruang.length} ruang</p>
            </button>
          ))}
        </div>
      </Card>
    </Page>
  );
}
