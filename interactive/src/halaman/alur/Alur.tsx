import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { AGEN, ANGGOTA_ID } from "../../data";
import { useKerja } from "../../lib/kerja";
import { useIoT } from "../../lib/iot";
import { ALUR } from "../../components/data";
import { Badge, Card, Field, Page, SourceNote } from "../../components/shell";
import { pergi } from "../../components/shell";

export function Alur() {
  const [pic, setPic] = useState(AGEN[0].id);
  const [catatan, setCatatan] = useState("");
  const log = useIoT((s) => s.log);
  const kerja = useKerja();
  const buatTugas = useKerja((s) => s.buatTugas);
  return <Page title="Alur Kerja & Orkestrasi" sub="D-07 intake sampai D-20 laporan risiko. Tugas yang dibuat di sini masuk ke Pusat Kerja dan dapat ditugaskan ke agen AI.">
    <Card title="Gerbang investasi"><div className="portal-flow besar">{ALUR.map(([k, n, d], i) => <button key={k} type="button" onClick={() => pergi("dokumen")}><span>{i + 1}</span><b>{k} · {n}</b><small>{d}</small><ArrowRight size={14} /></button>)}</div></Card>
    <div className="portal-grid k2 portal-mt">
      <Card title="Buat tugas proses" sub="PIC agen AI, target dan catatan">
        <div className="portal-form"><Field label="Agen AI"><select className="portal-select" value={pic} onChange={(e) => setPic(e.target.value)}>{AGEN.map((a) => <option key={a.id} value={a.id}>{a.id} · {a.nama}</option>)}</select></Field><Field label="Catatan proses"><textarea className="portal-textarea" value={catatan} onChange={(e) => setCatatan(e.target.value)} placeholder="Contoh: verifikasi intake D-07 untuk lahan ruko…" /></Field><button className="portal-btn primary" onClick={() => { if (!catatan.trim()) return; buatTugas({ sasaran: { jenis: "anggota", id: pic }, pic, judul: `Proses alur · ${pic}`, uraian: catatan.trim(), prioritas: "normal", tenggat: null }); setCatatan(""); }}>Kirim ke Pusat Kerja</button></div>
      </Card>
      <Card title="Jejak eksekusi" sub="Log sensor dan tugas dari modul"><div className="portal-scroll" style={{ maxHeight: 350 }}>{kerja.tugas.slice(0, 5).map((t) => <div key={t.id} className="portal-stat-row"><span>{t.judul}<small style={{ display: "block" }}>{t.pic ? ANGGOTA_ID[t.pic]?.nama : "Belum ditugaskan"} · {t.status}</small></span><Badge tone={t.status === "selesai" ? "ok" : "info"}>{t.status}</Badge></div>)}{log.slice(0, 8).map((e) => <div key={e.id} className="portal-stat-row"><span>{e.pesan}<small style={{ display: "block" }}>{e.sensor}</small></span><span>{e.at}</span></div>)}</div></Card>
    </div>
    <Card title="20 gateway / orkestrasi" sub="Status register, bukan klaim webhook berhasil" className="portal-mt"><div className="portal-pill-list">{["Google Drive", "Sheets", "Docs", "Slides", "Calendar", "Gmail", "Figma", "Notion", "Linear", "Supabase", "Vercel", "WordPress", "GitHub", "Dropbox", "Freename", "MetaMask", "IPFS", "Google Maps", "TikTok", "WhatsApp"].map((g, i) => <Badge key={g} tone={i === 14 ? "warn" : i === 16 ? "info" : "ok"}>{g}</Badge>)}</div><p className="portal-note portal-mt">Portal menyebutkan orkestrasi 30 agen dan 20 gateway dengan HMAC-SHA256. Aplikasi ini menyediakan titik integrasi dan tugas lokal; eksekusi server/webhook memerlukan konfigurasi backend.</p></Card>
    <SourceNote>Alur D-07 sampai D-20 mengikuti kerangka dokumen portal. Buat tugas proses untuk meneruskan pekerjaan ke Pusat Kerja.</SourceNote>
  </Page>;
}
