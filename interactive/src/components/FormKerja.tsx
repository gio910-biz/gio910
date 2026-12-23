import { useEffect, useRef, useState } from "react";
import { Building2, FileText, ListChecks, Megaphone, Send, UserRound, X } from "lucide-react";
import { AGEN, LANTAI, ORANG, ruangDari } from "../data";
import { namaSasaran, ringkasanOtomatis, useKerja, type Lingkup, type Prioritas } from "../lib/kerja";
import { tanggalWIB } from "../lib/waktu";

const JUDUL = { pesan: "Kirim pesan", tugas: "Buat tugas", laporan: "Buat laporan", pengumuman: "Buat pengumuman" } as const;
const IKON = { pesan: Send, tugas: ListChecks, laporan: FileText, pengumuman: Megaphone };
const KATEGORI_LAPORAN = ["Harian", "Operasional", "Insiden", "Audit", "Kustom"];
const ANGGOTA = [...ORANG, ...AGEN];

/** Satu formulir untuk semua sasaran. Data disimpan oleh useKerja, bukan hanya ditutup setelah diklik. */
export function FormKerja() {
  const aksi = useKerja((s) => s.aksi);
  const tutup = useKerja((s) => s.tutup);
  const { kirimPesan, buatTugas, buatLaporan, buatPengumuman } = useKerja.getState();
  const [isi, setIsi] = useState("");
  const [judul, setJudul] = useState("");
  const [uraian, setUraian] = useState("");
  const [prioritas, setPrioritas] = useState<Prioritas>("normal");
  const [tenggat, setTenggat] = useState("");
  const [pic, setPic] = useState("");
  const [kategori, setKategori] = useState(KATEGORI_LAPORAN[0]);
  const [periode, setPeriode] = useState(tanggalWIB());
  const [sampai, setSampai] = useState("");
  const [tautan, setTautan] = useState("");
  const [lingkup, setLingkup] = useState<"ruang" | "lantai" | "gedung">("ruang");
  const [sertakan, setSertakan] = useState(true);
  const [error, setError] = useState("");
  const kotak = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!aksi) return;
    setIsi(""); setJudul(""); setUraian(""); setPrioritas("normal"); setTenggat(""); setPic(aksi.sasaran.jenis === "anggota" ? aksi.sasaran.id : "");
    setKategori(KATEGORI_LAPORAN[0]); setPeriode(tanggalWIB()); setSampai(""); setTautan(""); setLingkup("ruang"); setSertakan(true); setError("");
    const f = (e: KeyboardEvent) => { if (e.key === "Escape") tutup(); };
    window.addEventListener("keydown", f);
    const terakhir = document.activeElement as HTMLElement | null;
    window.setTimeout(() => kotak.current?.querySelector<HTMLElement>("textarea, input")?.focus(), 20);
    return () => { window.removeEventListener("keydown", f); terakhir?.focus(); };
  }, [aksi, tutup]);

  if (!aksi) return null;
  const { jenis, sasaran } = aksi;
  const Ikon = IKON[jenis];
  const anggotaRuang = sasaran.jenis === "ruang" ? ANGGOTA.filter((a) => a.lantai === sasaran.lantai && a.ruang === sasaran.ruang) : [];
  const pilihanPic = sasaran.jenis === "anggota" ? ANGGOTA.filter((a) => a.id === sasaran.id) : anggotaRuang.length ? anggotaRuang : ANGGOTA;
  const ruangTerpilih = sasaran.jenis === "ruang" ? ruangDari(sasaran.lantai, sasaran.ruang) : null;

  const kirim = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (jenis === "pesan") {
      if (!isi.trim()) return setError("Tulis isi pesan terlebih dahulu.");
      kirimPesan({ sasaran, isi: isi.trim(), prioritas, ...(tautan.trim() ? { tautan: tautan.trim() } : {}) });
    } else if (jenis === "tugas") {
      if (!judul.trim()) return setError("Isi judul tugas.");
      buatTugas({ sasaran, pic: pic || null, judul: judul.trim(), uraian: uraian.trim(), prioritas, tenggat: tenggat || null });
    } else if (jenis === "laporan") {
      if (!judul.trim() || !isi.trim()) return setError("Judul dan isi laporan wajib diisi.");
      const data = sertakan ? `\n\n## Data denah saat ini\n${ringkasanOtomatis(sasaran)}` : "";
      buatLaporan({ sasaran, judul: judul.trim(), kategori, periode, isi: isi.trim() + data });
    } else {
      if (!judul.trim() || !isi.trim()) return setError("Judul dan isi pengumuman wajib diisi.");
      if (sasaran.jenis !== "ruang") return;
      const target: Lingkup = lingkup === "gedung" ? { jenis: "gedung" } : lingkup === "lantai" ? { jenis: "lantai", lantai: sasaran.lantai } : { jenis: "ruang", lantai: sasaran.lantai, ruang: sasaran.ruang };
      buatPengumuman({ lingkup: target, judul: judul.trim(), isi: isi.trim(), prioritas, sampai: sampai || null });
    }
    tutup();
  };

  return (
    <div className="kerja-overlay" onMouseDown={(e) => e.target === e.currentTarget && tutup()}>
      <div ref={kotak} className="kerja-dialog kertas" role="dialog" aria-modal="true" aria-labelledby="judul-kerja">
        <header>
          <span className="kerja-dialog-icon"><Ikon size={20} /></span>
          <div><h2 id="judul-kerja">{JUDUL[jenis]}</h2><p>{sasaran.jenis === "anggota" ? <UserRound size={13} /> : <Building2 size={13} />}{namaSasaran(sasaran)}</p></div>
          <button type="button" className="kerja-close" aria-label="Tutup formulir" onClick={tutup}><X size={19} /></button>
        </header>
        <form onSubmit={kirim}>
          {jenis !== "pesan" && <label>Judul<input value={judul} onChange={(e) => setJudul(e.target.value)} maxLength={140} placeholder={jenis === "tugas" ? "Contoh: Verifikasi stok vending" : jenis === "laporan" ? "Laporan operasional hari ini" : "Perubahan jadwal rapat"} required /></label>}
          {jenis === "pesan" && <label>Pesan<textarea value={isi} onChange={(e) => setIsi(e.target.value)} rows={5} maxLength={2000} placeholder="Tulis pesan untuk penerima…" required /></label>}
          {jenis === "tugas" && <>
            <label>Uraian<textarea value={uraian} onChange={(e) => setUraian(e.target.value)} rows={4} maxLength={2000} placeholder="Hasil yang diharapkan, langkah, dan catatan…" /></label>
            <div className="kerja-grid">
              <label>Penanggung jawab<select value={pic} onChange={(e) => setPic(e.target.value)}><option value="">Semua di ruangan / belum ditentukan</option>{pilihanPic.map((a) => <option key={a.id} value={a.id}>{a.nama} · {a.jabatan}</option>)}</select></label>
              <label>Tenggat<input type="datetime-local" value={tenggat} onChange={(e) => setTenggat(e.target.value)} /></label>
            </div>
          </>}
          {jenis === "laporan" && <>
            <div className="kerja-grid"><label>Kategori<select value={kategori} onChange={(e) => setKategori(e.target.value)}>{KATEGORI_LAPORAN.map((k) => <option key={k}>{k}</option>)}</select></label><label>Periode<input type="date" value={periode} onChange={(e) => setPeriode(e.target.value)} required /></label></div>
            <label>Isi laporan<textarea value={isi} onChange={(e) => setIsi(e.target.value)} rows={7} maxLength={8000} placeholder="Ringkasan, temuan, tindak lanjut…" required /></label>
            <label className="kerja-check"><input type="checkbox" checked={sertakan} onChange={(e) => setSertakan(e.target.checked)} /> Lampirkan data denah/absensi saat ini</label>
          </>}
          {jenis === "pengumuman" && <>
            <label>Isi pengumuman<textarea value={isi} onChange={(e) => setIsi(e.target.value)} rows={5} maxLength={3000} placeholder="Informasi yang perlu diketahui penghuni ruangan…" required /></label>
            <div className="kerja-grid"><label>Jangkauan<select value={lingkup} onChange={(e) => setLingkup(e.target.value as typeof lingkup)}><option value="ruang">{ruangTerpilih?.nama}</option><option value="lantai">Seluruh lantai {sasaran.jenis === "ruang" && LANTAI[sasaran.lantai].kode}</option><option value="gedung">Seluruh gedung</option></select></label><label>Berlaku sampai<input type="date" min={tanggalWIB()} value={sampai} onChange={(e) => setSampai(e.target.value)} /></label></div>
          </>}
          {jenis !== "pengumuman" && jenis !== "laporan" && <div className="kerja-grid"><label>Prioritas<select value={prioritas} onChange={(e) => setPrioritas(e.target.value as Prioritas)}><option value="normal">Normal</option><option value="penting">Penting</option><option value="mendesak">Mendesak</option></select></label>{jenis === "pesan" ? <label>Tautan lampiran (opsional)<input type="url" value={tautan} onChange={(e) => setTautan(e.target.value)} placeholder="https://…" /></label> : <span />}</div>}
          {jenis === "pengumuman" && <label>Prioritas<select value={prioritas} onChange={(e) => setPrioritas(e.target.value as Prioritas)}><option value="normal">Normal</option><option value="penting">Penting</option><option value="mendesak">Mendesak</option></select></label>}
          {error && <p className="kerja-error" role="alert">{error}</p>}
          <footer><span>Disimpan di perangkat dan diteruskan sebagai peristiwa <code>gio-office-command</code>. Tidak ditandai terkirim tanpa server.</span><div><button type="button" className="tombol-kertas" onClick={tutup}>Batal</button><button type="submit" className="kerja-submit"><Ikon size={16} />{jenis === "pengumuman" ? "Terbitkan" : jenis === "tugas" ? "Buat tugas" : jenis === "laporan" ? "Simpan laporan" : "Kirim pesan"}</button></div></footer>
        </form>
      </div>
    </div>
  );
}
