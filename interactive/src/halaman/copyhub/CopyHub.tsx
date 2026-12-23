import { useState } from "react";
import { CalendarDays, Check, Copy, ExternalLink } from "lucide-react";
import { DOMAIN_MODE, SUMBER } from "../../components/data";
import { useMod } from "../../components/store";
import { Card, Field, Page, SourceNote, useLocal } from "../../components/shell";
import { salin } from "../../components/utils";

const LINK = [
  ["Supabase", "https://supabase.com/"], ["Vercel", "https://vercel.com/"], ["Google Drive", "https://drive.google.com/"], ["Google Sheets", "https://sheets.google.com/"],
  ["Google Docs", "https://docs.google.com/"], ["Google Slides", "https://slides.google.com/"], ["Google Calendar", "https://calendar.google.com/"], ["Gmail", "https://mail.google.com/"],
  ["Figma", "https://figma.com/"], ["Notion", "https://notion.so/"], ["Linear", "https://linear.app/"], ["WordPress", "https://gio910gerai.wordpress.com/"],
  ["Dropbox", "https://dropbox.com/"], ["GitHub", "https://github.com/"], ["Freename", "https://freename.com/home?ref=workshops-stored-textiles"],
  ["WhatsApp Admin", "https://wa.me/6285195516910"], ["TikTok Shop / Tokopedia", "https://vt.tokopedia.com/t/ZS9PHfbJ6QRN9-eWOtc/"], ["TikTok", "https://www.tiktok.com/@slametsugiono910.myid"],
  ["Instagram Reel", "https://www.instagram.com/reel/CxOIye6P2OU/"], ["Google Maps", "https://maps.app.goo.gl/VSkBEYvRMTRcWDJo7"], ["Portal produksi", "https://gio910-biz.vercel.app/"], ["Investment OS", "https://gio910-biz.vercel.app/#investasi"], ["RCOS", "https://gio910-biz.vercel.app/#rcos"], ["Gerai", "https://gio910-biz.vercel.app/#gerai"],
] as const;

export function CopyHub() {
  const [copied, setCopied] = useLocal<string[]>("gio-copy-progress", []);
  const [nama, setNama] = useState("");
  const [email, setEmail] = useState("");
  const [slot, setSlot] = useState("");
  const [topik, setTopik] = useState("Konsultasi Web2 & Web3");
  const langganan = useMod((s) => s.langganan);
  const subscribe = useMod((s) => s.langganan);
  const progress = copied.length;
  const copy = async (url: string) => { await salin(url); if (!copied.includes(url)) setCopied([...copied, url]); };
  const kalender = () => {
    if (!slot) return;
    const mulai = new Date(slot);
    const selesai = new Date(mulai.getTime() + 30 * 60000);
    const fmt = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
    const url = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(topik)}&dates=${fmt(mulai)}/${fmt(selesai)}&details=${encodeURIComponent("Konsultasi GIO910 · " + nama)}`;
    window.open(url, "_blank", "noopener,noreferrer");
  };
  return <Page title="Copy Hub · Investasi Website & Domain" sub="Panduan 5 mode, perpustakaan link, progres salin, booking, dan formulir membership. Tidak ada klaim royalti atau sinkronisasi server.">
    <div className="portal-grid k3"><Card title="5 mode domain"> {DOMAIN_MODE.map(([o, d, jenis, peran, bukti]) => <div key={o} className="portal-stat-row"><span>{o} · <b style={{ color: "var(--p-text)" }}>{d}</b><small style={{ display: "block" }}>{jenis} · {peran}</small></span><span>{bukti}</span></div>)}</Card>
      <Card title="Progres menyalin"><div className="portal-progress"><i style={{ width: `${Math.min(100, progress / LINK.length * 100)}%` }} /></div><p className="portal-mt">{progress} / {LINK.length} tautan disalin</p><button className="portal-btn portal-mt" onClick={() => setCopied([])}>Reset centang</button></Card>
      <Card title="Membership & konsultasi"><div className="portal-form"><Field label="Nama"><input className="portal-input" value={nama} onChange={(e) => setNama(e.target.value)} /></Field><Field label="Email"><input className="portal-input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></Field><Field label="Jadwal"><input className="portal-input" type="datetime-local" value={slot} onChange={(e) => setSlot(e.target.value)} /></Field><Field label="Topik"><input className="portal-input" value={topik} onChange={(e) => setTopik(e.target.value)} /></Field><div className="portal-actions"><button className="portal-btn primary" onClick={() => { if (nama.trim() && email.includes("@")) subscribe(nama, email); }}>Simpan minat</button><button className="portal-btn" onClick={kalender}><CalendarDays size={14} /> Booking</button></div><small>{langganan.length} minat tersimpan lokal</small></div></Card></div>
    <Card title="Perpustakaan seluruh link" className="portal-mt">{LINK.map(([n, url]) => <div key={url} className="portal-stat-row"><span>{n}<small style={{ display: "block", wordBreak: "break-all" }}>{url}</small></span><div className="portal-actions"><button className="portal-btn" onClick={() => copy(url)}>{copied.includes(url) ? <Check size={13} /> : <Copy size={13} />} Salin</button><a className="portal-btn ghost" href={url} target="_blank" rel="noreferrer"><ExternalLink size={13} /></a></div></div>)}</Card>
    <SourceNote>Data 5 mode dan kanal mengikuti Copy Hub publik. Progres salin hanya di perangkat ini; booking membuka Google Calendar untuk konfirmasi Anda.</SourceNote>
  </Page>;
}
