import { useState } from "react";
import { useMod } from "../../components/store";
import { Badge, Card, Field, Kpi, Page, SourceNote } from "../../components/shell";

/** Lab Simulasi Trading — port dari Karir.jsx ekosistem lama (asesmen kandidat, angka virtual). */
function LabTrading() {
  const [sim, setSim] = useState({ modal: 10000000, harga: 1000, lot: 10 });
  const nilai = sim.harga * sim.lot;
  const hasil = nilai - sim.modal;
  return (
    <Card title="📈 Lab Simulasi Trading (asesmen kandidat)" sub="Angka virtual — bukan rekomendasi investasi dan tidak menggunakan dana nyata." className="portal-mt">
      <div className="portal-grid k4">
        <Field label="Modal virtual (Rp)"><input className="portal-input" type="number" value={sim.modal} onChange={(e) => setSim({ ...sim, modal: +e.target.value })} /></Field>
        <Field label="Harga asumsi"><input className="portal-input" type="number" value={sim.harga} onChange={(e) => setSim({ ...sim, harga: +e.target.value })} /></Field>
        <Field label="Jumlah lot"><input className="portal-input" type="number" value={sim.lot} onChange={(e) => setSim({ ...sim, lot: +e.target.value })} /></Field>
        <Field label="Nilai posisi"><input className="portal-input" readOnly value={`Rp ${nilai.toLocaleString("id-ID")}`} /></Field>
      </div>
      <div style={{ marginTop: 12, fontSize: 15, fontWeight: 700, color: hasil >= 0 ? "#4ade80" : "#f87171" }}>
        Hasil simulasi: {hasil >= 0 ? "+" : ""}Rp {hasil.toLocaleString("id-ID")}
      </div>
    </Card>
  );
}

const SOAL = [
  "Saya memeriksa data sebelum mengambil keputusan", "Saya menjelaskan asumsi dan batas analisis", "Saya mencatat sumber informasi secara konsisten", "Saya menyelesaikan pekerjaan sampai tuntas", "Saya dapat menyusun prioritas harian", "Saya berkomunikasi dengan jelas dan ringkas", "Saya mendengarkan sebelum menanggapi", "Saya bekerja efektif dengan orang berbeda peran", "Saya siap menerima umpan balik", "Saya menepati tenggat tanpa mengorbankan akurasi", "Saya mengenali risiko operasional", "Saya menjaga kerahasiaan data dan dokumen", "Saya melaporkan kesalahan dengan jujur", "Saya mematuhi SOP dan batas kewenangan", "Saya tidak memanipulasi angka atau bukti", "Saya mampu membuat model sederhana di spreadsheet", "Saya teliti dalam rekonsiliasi data", "Saya memahami dasar akuntansi dan kas", "Saya dapat membaca laporan kinerja", "Saya terbiasa menggunakan alat digital", "Saya memecah masalah besar menjadi langkah kecil", "Saya mencari akar penyebab sebelum bertindak", "Saya membandingkan beberapa alternatif", "Saya membuat keputusan berdasarkan bukti", "Saya mengevaluasi hasil setelah tindakan", "Saya belajar hal baru secara mandiri", "Saya mengajarkan kembali hal yang saya pelajari", "Saya mencari umpan balik untuk berkembang", "Saya terbuka terhadap perubahan proses", "Saya menjaga kualitas saat tekanan tinggi", "Saya menjaga integritas dalam kondisi sulit", "Saya bersedia membantu rekan lintas divisi", "Saya menjaga reputasi perusahaan dan diri",
];

export function Karir() {
  const kandidat = useMod((s) => s.kandidat);
  const tambahKandidat = useMod((s) => s.tambahKandidat);
  const lanjutKandidat = useMod((s) => s.lanjutKandidat);
  const [form, setForm] = useState({ nama: "", email: "", telepon: "", pendidikan: "S1 / Sarjana", lahir: "", kolektibilitas: "Kol-1 — Lancar (0 hari tunggakan)", skck: true, sosial: "", consent: false });
  const [kode, setKode] = useState("");
  const [cari, setCari] = useState("");
  const [jawab, setJawab] = useState<Record<string, number>>({});
  const [mulai, setMulai] = useState(false);
  const [salah, setSalah] = useState("");
  const k = kandidat.find((x) => x.kode === (cari || kode).trim().toUpperCase());
  const jumlah = Object.keys(jawab).length;
  const skor = Math.round(Object.values(jawab).reduce((n, v) => n + v, 0) / (SOAL.length * 5) * 100);

  const daftar = () => {
    if (!form.nama.trim() || !/^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+$/.test(form.email) || !form.telepon.trim()) return setSalah("Nama, email valid, dan telepon wajib diisi.");
    if (!form.consent) return setSalah("Persetujuan pemrosesan data wajib dicentang.");
    const baru = tambahKandidat({ nama: form.nama, email: form.email, telepon: form.telepon, status: "Pra-kualifikasi", langkah: 2, skor: 0, jawaban: {} });
    setKode(baru.kode); setCari(baru.kode); setSalah(""); setMulai(true);
  };
  return <Page title="Rekrutmen Talenta Terpadu" sub="Pra-kualifikasi, asesmen 33 soal, lab praktik, dan kartu skor. Screening lanjutan KTP/NIK/SLIK/SKCK dan riwayat publik (media sosial & berita) dihimpun sebagai dasar seleksi dengan persetujuan calon karyawan.">
    <div className="portal-grid k4"><Kpi label="Langkah 1" value="Pra-kualifikasi" sub="Identitas & persetujuan" /><Kpi label="Langkah 2" value="33 soal" sub="Blind + integritas" /><Kpi label="Langkah 3" value="6 lab" sub="Praktik sesuai penempatan" /><Kpi label="Langkah 4" value="Skor & status" sub="Keputusan akhir oleh HR" /></div>
    <div className="portal-grid k2 portal-mt">
      <Card title="Kandidat / lanjutkan" sub={k ? `${k.kode} · ${k.status}` : "Belum ada kode dipilih"}>
        <Field label="Kode screening"><input className="portal-input" value={cari} onChange={(e) => setCari(e.target.value.toUpperCase())} placeholder="SCR-2026-1234" /></Field>
        {k && <><div className="portal-stat-row portal-mt"><span>Nama</span><b>{k.nama}</b></div><div className="portal-stat-row"><span>Langkah</span><b>{k.langkah} / 4</b></div><div className="portal-stat-row"><span>Skor</span><b>{k.skor || "—"}</b></div><div className="portal-progress portal-mt"><i style={{ width: `${k.skor}%` }} /></div><div className="portal-actions portal-mt">{k.langkah === 2 && <button className="portal-btn primary" onClick={() => { setKode(k.kode); setMulai(true); setJawab(k.jawaban); }}>Buka asesmen</button>}<button className="portal-btn" onClick={() => { setKode(""); setCari(""); setMulai(false); }}>Kode lain</button></div></>}
        {!k && cari && <p className="portal-note portal-mt">Kode tidak ditemukan di penyimpanan lokal.</p>}
      </Card>
      {!k && <Card title="Langkah 1 · Pra-kualifikasi"><div className="portal-form"><div className="portal-form-row"><Field label="Nama lengkap"><input className="portal-input" value={form.nama} onChange={(e) => setForm({ ...form, nama: e.target.value })} /></Field><Field label="Email"><input className="portal-input" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field></div><div className="portal-form-row"><Field label="Telepon"><input className="portal-input" value={form.telepon} onChange={(e) => setForm({ ...form, telepon: e.target.value })} /></Field><Field label="Tahun lahir"><input className="portal-input" value={form.lahir} onChange={(e) => setForm({ ...form, lahir: e.target.value })} placeholder="Contoh: 1996" /></Field></div><Field label="Pendidikan"><select className="portal-select" value={form.pendidikan} onChange={(e) => setForm({ ...form, pendidikan: e.target.value })}>{["SMA / SMK", "D3 / Diploma", "S1 / Sarjana", "S2 / Magister", "S3 / Doktor"].map((x) => <option key={x}>{x}</option>)}</select></Field><Field label="Kolektibilitas (deklarasi, tanpa nomor iDeb)" ><select className="portal-select" value={form.kolektibilitas} onChange={(e) => setForm({ ...form, kolektibilitas: e.target.value })}>{["Kol-1 — Lancar (0 hari tunggakan)", "Kol-2 — Dalam Perhatian Khusus (1–90 hari)", "Kol-3 — Kurang Lancar (91–120 hari)", "Kol-4 — Diragukan (121–180 hari)", "Kol-5 — Macet (> 180 hari)"].map((x) => <option key={x}>{x}</option>)}</select></Field><label className="portal-check"><input type="checkbox" checked={form.skck} onChange={(e) => setForm({ ...form, skck: e.target.checked })} /> Saya menyatakan tidak ada rekam hukum/penipuan yang belum diungkap</label><label className="portal-check"><input type="checkbox" checked={form.consent} onChange={(e) => setForm({ ...form, consent: e.target.checked })} /> Saya menyetujui pemrosesan data untuk rekrutmen sesuai UU PDP</label>{salah && <p className="kerja-error">{salah}</p>}<button className="portal-btn primary" onClick={daftar}>Ajukan & buat kode screening</button><p className="portal-note">Data yang disimpan lokal hanya identitas kontak dan jawaban asesmen. Screening menghimpun KTP, NIK, SLIK, SKCK, serta verifikasi latar belakang media sosial dan berita sebagai dasar seleksi dengan persetujuan calon karyawan.</p></div></Card>}
      {k && k.langkah === 2 && <Card title="Langkah 2 · Asesmen kompetensi 33 soal" sub={`Terjawab ${jumlah}/33 · skor sementara ${jumlah ? Math.round(Object.values(jawab).reduce((n, v) => n + v, 0) / (jumlah * 5) * 100) : 0}`}><div className="portal-scroll" style={{ maxHeight: 520 }}>{SOAL.map((q, i) => <div key={q} className="portal-soal"><span>{i + 1}. {q}</span><div>{[1, 2, 3, 4, 5].map((n) => <button key={n} type="button" aria-pressed={jawab[q] === n} onClick={() => setJawab({ ...jawab, [q]: n })}>{n}</button>)}</div></div>)}</div><button className="portal-btn primary portal-mt" disabled={jumlah < SOAL.length} onClick={() => { lanjutKandidat(k.kode, jawab, skor); }}>Kirim asesmen & buat skor</button>{jumlah < SOAL.length && <p className="portal-note portal-mt">Jawab semua 33 pernyataan untuk melanjutkan.</p>}</Card>}
      {k && k.langkah >= 3 && <Card title="Langkah 3 & 4 · Lab praktik dan kartu skor"><div className="portal-score"><span>SKOR</span><b>{k.skor}</b><Badge tone={k.skor >= 70 ? "ok" : "warn"}>{k.status}</Badge></div><div className="portal-card-grid portal-mt">{["Lab Data & Spreadsheet", "Lab Akuntansi & Kas", "Lab Investasi & Risiko", "Lab Digital & Konten", "Lab Operasi & Layanan", "Lab Kepatuhan & Audit"].map((l) => <div key={l} className="portal-mini-card"><h3>{l}</h3><p>Tugas praktik dan studi kasus 60–90 menit.</p></div>)}</div><p className="portal-note portal-mt">Hasil akhir dan penempatan tetap diputuskan HR setelah verifikasi resmi. Ini bukan pengumuman diterima kerja.</p></Card>}
    </div>
    {!k && !mulai && <Card title="Alur rekrutmen" className="portal-mt"><div className="portal-steps">{["Pra-kualifikasi", "Asesmen 33 soal", "Spesialis & 6 lab", "Kartu skor & keputusan HR"].map((x, i) => <div key={x}><span>{i + 1}</span><b>{x}</b></div>)}</div></Card>}
    <LabTrading />
    <SourceNote>Struktur 4 langkah dan 33 soal mengikuti modul Karir. Jawaban dan kode screening disimpan di browser ini untuk demo.</SourceNote>
  </Page>;
}
