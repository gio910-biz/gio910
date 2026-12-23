import { useEffect, useMemo, useState } from "react";
import { Archive, ArrowUpRight, Download, FileText, Inbox, ListChecks, Megaphone, Plus, Search, Send, X } from "lucide-react";
import { AGEN, ANGGOTA_ID, LANTAI, ORANG } from "../data";
import { useAbsensi } from "../lib/absensi";
import { useIoT } from "../lib/iot";
import { labelLingkup, laporanMarkdown, namaSasaran, unduhTeks, useKerja, type JenisAksi, type Sasaran, type StatusTugas } from "../lib/kerja";

const TAB = [["pesan", "Pesan", Send], ["tugas", "Tugas", ListChecks], ["laporan", "Laporan", FileText], ["pengumuman", "Pengumuman", Megaphone]] as const;
const ANGGOTA = [...ORANG, ...AGEN];
const tanggal = (iso: string) => new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" }).format(new Date(iso));

function LinkSasaran({ sasaran }: { sasaran: Sasaran }) {
  return <button type="button" className="kerja-link" onClick={() => {
    if (sasaran.jenis === "anggota") useAbsensi.getState().pilih(sasaran.id);
    else useIoT.getState().fokusRuang(sasaran.lantai, sasaran.ruang);
  }}>{namaSasaran(sasaran)}<ArrowUpRight size={12} /></button>;
}

export function PusatKerja() {
  const s = useKerja();
  const dipilih = useAbsensi((a) => a.dipilih);
  const fokus = useIoT((a) => a.fokus);
  const [tab, setTab] = useState<JenisAksi>("pesan");
  const [cari, setCari] = useState("");
  const [buka, setBuka] = useState<string | null>(null);
  const [mode, setMode] = useState<"anggota" | "ruang">("anggota");
  const [anggota, setAnggota] = useState(ORANG[0].id);
  const [lantai, setLantai] = useState(2);
  const [ruang, setRuang] = useState("F2R6");

  useEffect(() => { if (dipilih) { setMode("anggota"); setAnggota(dipilih); } }, [dipilih]);
  useEffect(() => {
    if (fokus && (fokus.jenis === "ruang" || fokus.jenis === "stok")) {
      setMode("ruang"); setLantai(fokus.lantai); setRuang(fokus.ruang ?? fokus.id);
    }
  }, [fokus]);

  const jumlah = {
    pesan: s.pesan.length,
    tugas: s.tugas.filter((t) => t.status !== "selesai" && t.status !== "dibatalkan").length,
    laporan: s.laporan.length,
    pengumuman: s.pengumuman.filter((p) => !p.arsip).length,
  };
  const cocok = (v: string) => v.toLowerCase().includes(cari.toLowerCase());
  const pesan = useMemo(() => s.pesan.filter((p) => cocok(`${p.isi} ${namaSasaran(p.sasaran)}`)), [s.pesan, cari]);
  const tugas = useMemo(() => s.tugas.filter((t) => cocok(`${t.judul} ${t.uraian} ${namaSasaran(t.sasaran)}`)), [s.tugas, cari]);
  const laporan = useMemo(() => s.laporan.filter((l) => cocok(`${l.judul} ${l.isi} ${l.kategori}`)), [s.laporan, cari]);
  const pengumuman = useMemo(() => s.pengumuman.filter((p) => cocok(`${p.judul} ${p.isi} ${labelLingkup(p.lingkup)}`)), [s.pengumuman, cari]);

  const baru = () => {
    const jenis = tab === "pengumuman" && mode === "anggota" ? "ruang" : mode;
    if (jenis === "ruang") s.buka(tab, { jenis: "ruang", lantai, ruang });
    else s.buka(tab, { jenis: "anggota", id: anggota });
  };

  return <section className="operasi pusat-kerja kertas" aria-label="Pusat kerja">
    <header className="iot-header"><div><h2>Pusat kerja</h2><p><i />Kotak keluar lokal · {s.keluar.length} perintah tercatat</p></div><Inbox size={22} /></header>
    <nav className="kerja-tabs" aria-label="Jenis pekerjaan">{TAB.map(([k, n, Ikon]) => <button key={k} type="button" aria-current={tab === k || undefined} onClick={() => { setTab(k); setBuka(null); }}><Ikon size={15} /><span>{n}</span><b>{jumlah[k]}</b></button>)}</nav>
    <div className="kerja-baru">
      <div className="kerja-target"><select aria-label="Jenis sasaran" value={mode} onChange={(e) => setMode(e.target.value as typeof mode)}><option value="anggota">Orang / AI</option><option value="ruang">Ruangan</option></select>
        {mode === "anggota" ? <select aria-label="Pilih orang atau AI" value={anggota} onChange={(e) => setAnggota(e.target.value)}>{ANGGOTA.map((a) => <option key={a.id} value={a.id}>{a.nama} · {a.agen ? "AI" : a.jabatan}</option>)}</select> : <>
          <select aria-label="Lantai sasaran" value={lantai} onChange={(e) => { const i = +e.target.value; setLantai(i); setRuang(LANTAI[i].ruang[0].kunci); }}>{LANTAI.map((f) => <option key={f.indeks} value={f.indeks}>{f.kode}</option>)}</select>
          <select aria-label="Ruang sasaran" value={ruang} onChange={(e) => setRuang(e.target.value)}>{LANTAI[lantai].ruang.map((r) => <option key={r.kunci} value={r.kunci}>{r.nama}</option>)}</select>
        </>}
      </div>
      <button type="button" className="iot-primary" onClick={baru}><Plus size={16} />{tab === "pesan" ? "Pesan baru" : tab === "tugas" ? "Tugas baru" : tab === "laporan" ? "Laporan baru" : "Pengumuman baru"}</button>
    </div>
    <label className="iot-search kerja-search"><Search size={15} /><input value={cari} onChange={(e) => setCari(e.target.value)} placeholder={`Cari ${tab}…`} aria-label={`Cari ${tab}`} />{cari && <button type="button" aria-label="Hapus pencarian" onClick={() => setCari("")}><X size={14} /></button>}</label>
    <div className="iot-content kerja-content">
      {tab === "pesan" && <div className="kerja-list">{pesan.map((p) => <article key={p.id} className="kerja-item"><button type="button" className="kerja-item-head" onClick={() => setBuka(buka === p.id ? null : p.id)}><span className={`kerja-priority ${p.prioritas}`} /><span><b>{namaSasaran(p.sasaran)}</b><small>{tanggal(p.dibuat)} · {p.pengirim}</small></span><span className="kerja-count">lokal</span></button><p>{p.isi}</p>{buka === p.id && <div className="kerja-detail"><LinkSasaran sasaran={p.sasaran} />{p.tautan && <a href={p.tautan} target="_blank" rel="noreferrer">Buka lampiran <ArrowUpRight size={12} /></a>}<span>Status: tersimpan lokal, menunggu jembatan server.</span><button type="button" onClick={() => s.hapusPesan(p.id)}>Hapus dari kotak keluar</button></div>}</article>)}{!pesan.length && <Kosong teks={cari ? "Tidak ada pesan yang cocok." : "Belum ada pesan. Pilih karyawan, AI, atau ruangan lalu kirim pesan pertama."} />}</div>}
      {tab === "tugas" && <div className="kerja-list">{tugas.map((t) => <article key={t.id} className="kerja-item"><button type="button" className="kerja-item-head" onClick={() => setBuka(buka === t.id ? null : t.id)}><span className={`kerja-priority ${t.prioritas}`} /><span><b>{t.judul}</b><small>{namaSasaran(t.sasaran)}{t.pic ? ` · PIC ${ANGGOTA_ID[t.pic]?.nama ?? t.pic}` : ""}</small></span><span className={`kerja-status ${t.status}`}>{t.status}</span></button>{buka === t.id && <div className="kerja-detail">{t.uraian && <p className="kerja-uraian">{t.uraian}</p>}<span>Tenggat: {t.tenggat ? tanggal(t.tenggat) : "tidak ditentukan"}</span><span>Dibuat {tanggal(t.dibuat)}</span><LinkSasaran sasaran={t.sasaran} /><label>Status<select value={t.status} onChange={(e) => s.ubahTugas(t.id, e.target.value as StatusTugas)}><option value="ditugaskan">Ditugaskan</option><option value="dikerjakan">Dikerjakan</option><option value="selesai">Selesai</option><option value="dibatalkan">Dibatalkan</option></select></label><button type="button" onClick={() => s.hapusTugas(t.id)}>Hapus tugas</button></div>}</article>)}{!tugas.length && <Kosong teks={cari ? "Tidak ada tugas yang cocok." : "Belum ada tugas. Tugas dapat diberikan ke karyawan, agen AI, atau seluruh ruangan."} />}</div>}
      {tab === "laporan" && <div className="kerja-list">{laporan.map((l) => <article key={l.id} className="kerja-item"><button type="button" className="kerja-item-head" onClick={() => setBuka(buka === l.id ? null : l.id)}><FileText size={17} /><span><b>{l.judul}</b><small>{l.kategori} · {l.periode} · {tanggal(l.dibuat)}</small></span><span className="kerja-count">laporan</span></button>{buka === l.id && <div className="kerja-detail"><LinkSasaran sasaran={l.sasaran} /><pre>{l.isi}</pre><div className="kerja-detail-actions"><button type="button" onClick={() => unduhTeks(`${l.id}.md`, laporanMarkdown(l), "text/markdown")}><Download size={13} /> Unduh Markdown</button><button type="button" onClick={() => s.hapusLaporan(l.id)}>Hapus</button></div></div>}</article>)}{!laporan.length && <Kosong teks={cari ? "Tidak ada laporan yang cocok." : "Belum ada laporan. Laporan dapat memuat data denah dan absensi saat ini."} />}</div>}
      {tab === "pengumuman" && <div className="kerja-list">{pengumuman.map((p) => <article key={p.id} className="kerja-item"><button type="button" className="kerja-item-head" onClick={() => setBuka(buka === p.id ? null : p.id)}><span className={`kerja-priority ${p.prioritas}`} /><span><b>{p.judul}</b><small>{labelLingkup(p.lingkup)} · {tanggal(p.dibuat)}</small></span><span className={`kerja-status ${p.arsip ? "dibatalkan" : "ditugaskan"}`}>{p.arsip ? "arsip" : "aktif"}</span></button><p>{p.isi}</p>{buka === p.id && <div className="kerja-detail"><span>Berlaku sampai: {p.sampai ?? "tanpa batas"}</span>{p.lingkup.jenis === "ruang" && <LinkSasaran sasaran={{ jenis: "ruang", lantai: p.lingkup.lantai, ruang: p.lingkup.ruang }} />}<button type="button" onClick={() => s.arsipkanPengumuman(p.id, !p.arsip)}><Archive size={13} />{p.arsip ? "Terbitkan kembali" : "Arsipkan"}</button></div>}</article>)}{!pengumuman.length && <Kosong teks={cari ? "Tidak ada pengumuman yang cocok." : "Belum ada pengumuman. Klik ruangan untuk membuat pengumuman khusus ruang itu."} />}</div>}
    </div>
    <footer className="kerja-footer"><span>{s.keluar.length} perintah · tersimpan lokal</span><button type="button" onClick={() => unduhTeks("kotak-keluar-kerja.json", JSON.stringify({ pesan: s.pesan, tugas: s.tugas, laporan: s.laporan, pengumuman: s.pengumuman, keluar: s.keluar }, null, 2), "application/json")}><Download size={14} /> Unduh data</button></footer>
  </section>;
}

function Kosong({ teks }: { teks: string }) {
  return <p className="kerja-empty">{teks}</p>;
}

export function StatusKerja() {
  const pesan = useKerja((s) => s.pesanStatus);
  const bersihkan = useKerja((s) => s.bersihkanStatus);
  useEffect(() => {
    if (!pesan) return;
    const t = window.setTimeout(bersihkan, 6000);
    return () => window.clearTimeout(t);
  }, [pesan, bersihkan]);
  if (!pesan) return null;
  return <div className="kerja-toast" role="status"><span>{pesan}</span><button type="button" aria-label="Tutup pesan kerja" onClick={bersihkan}><X size={16} /></button></div>;
}
