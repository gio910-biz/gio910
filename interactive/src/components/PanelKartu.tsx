import { useState } from "react";
import { ArrowRight, IdCard, LogOut, MapPin, Plus, Search } from "lucide-react";
import { LANTAI, ruangDari } from "../data";
import { labelLantai } from "../data/iot";
import { useIoT } from "../lib/iot";
import { jam } from "../lib/waktu";
import { statusDari, useAbsensi } from "../lib/absensi";

export function PanelKartu() {
  const kartu = useIoT((s) => s.kartu);
  const fokus = useIoT((s) => s.fokus);
  const parkir = useIoT((s) => s.parkir);
  const catatan = useAbsensi((s) => s.catatan);
  const sekarang = useAbsensi((s) => s.sekarang);
  const { fokusKartu, fokusParkir, kartuTap, tamuMasuk, tamuKeluar, tujuanKartu } = useIoT.getState();
  const [jenis, setJenis] = useState<"tamu" | "karyawan">("tamu");
  const [cari, setCari] = useState("");
  const [pilih, setPilih] = useState<string | null>(null);
  const [lantai, setLantai] = useState(1);
  const [ruang, setRuang] = useState("F1R14");
  const [tujuan, setTujuan] = useState("F2R6");
  const [form, setForm] = useState(false);
  const [nama, setNama] = useState("");
  const [instansi, setInstansi] = useState("");
  const daftar = kartu.filter((k) => k.jenis === jenis && `${k.id} ${k.nama} ${k.instansi} ${k.lokasi ? ruangDari(k.lokasi.lantai, k.lokasi.ruang)?.nama : ""}`.toLowerCase().includes(cari.toLowerCase()));
  const terdeteksi = daftar.filter((k) => k.lokasi && k.aktif).length;
  const gantiLantai = (i: number) => { setLantai(i); setRuang(LANTAI[i].ruang[0].kunci); };

  return (
    <div className="iot-view">
      <div className="iot-heading"><div><h3>Pelacakan kartu</h3><p>Reader RFID di pintu · {terdeteksi} terdeteksi</p></div><IdCard size={22} /></div>
      <div className="iot-filters">
        <button type="button" aria-pressed={jenis === "tamu"} onClick={() => setJenis("tamu")}>Tamu</button>
        <button type="button" aria-pressed={jenis === "karyawan"} onClick={() => setJenis("karyawan")}>Karyawan</button>
      </div>
      <label className="iot-search"><Search size={15} /><input value={cari} onChange={(e) => setCari(e.target.value)} placeholder="Nama, kartu, atau ruang" aria-label="Cari kartu" /></label>
      {jenis === "tamu" && <button type="button" className="iot-primary" onClick={() => setForm(!form)}><Plus size={16} /> Terbitkan kartu tamu</button>}
      {form && <form className="iot-form" onSubmit={(e) => { e.preventDefault(); if (tamuMasuk(nama, instansi, tujuan)) { setNama(""); setInstansi(""); setForm(false); } }}>
        <label>Nama tamu<input value={nama} onChange={(e) => setNama(e.target.value)} required placeholder="Nama lengkap" /></label>
        <label>Instansi<input value={instansi} onChange={(e) => setInstansi(e.target.value)} placeholder="Perusahaan / tamu hotel" /></label>
        <label>Tujuan<select value={tujuan} onChange={(e) => setTujuan(e.target.value)}>{LANTAI.flatMap((f) => f.ruang.filter((r) => r.jenis === "rapat" || r.jenis === "lounge" || r.jenis === "kamar" || r.jenis === "direksi" || r.jenis === "gerai").map((r) => <option key={`${f.indeks}-${r.kunci}`} value={r.kunci}>{labelLantai(f.indeks)} · {r.nama}</option>))}</select></label>
        <button type="submit" className="iot-primary">Terbitkan & deteksi di lobi</button>
      </form>}
      <div className="iot-list">
        {daftar.map((k) => <div key={k.id} className={`iot-card ${fokus?.id === k.id ? "dipilih" : ""}`}>
          <button type="button" className="iot-row-main" onClick={() => { setPilih(pilih === k.id ? null : k.id); fokusKartu(k.id); setLantai(k.lokasi?.lantai ?? k.tujuanLantai); setRuang(k.lokasi?.ruang ?? k.tujuan); setTujuan(k.tujuan); }}>
            <span className={`iot-card-badge ${k.jenis}`}>{k.jenis === "tamu" ? <IdCard size={16} /> : <MapPin size={16} />}</span>
            <span><b>{k.nama}</b><small>{k.id} · {k.instansi}</small></span>
            <ArrowRight size={15} />
          </button>
          <div className="iot-location"><i className={k.aktif ? "on" : "off"} /><span>{k.lokasi ? `${k.aktif ? "Saat ini:" : "Terakhir:"} ${labelLantai(k.lokasi.lantai)} · ${ruangDari(k.lokasi.lantai, k.lokasi.ruang)?.nama}` : "Belum terdeteksi"}</span><span>{k.lokasi ? jam(k.lokasi.at) : "—"}</span></div>
          {k.jenis === "karyawan" && k.lokasi && statusDari(catatan[k.id.slice(2)], sekarang) === "belum" && <div className="iot-destination text-telat">Reader mendeteksi, tetapi belum absen.</div>}
          <div className="iot-destination">{k.lokasi?.ruang === k.tujuan && k.lokasi?.lantai === k.tujuanLantai ? "Sampai: " : "Menuju: "}{labelLantai(k.tujuanLantai)} · {ruangDari(k.tujuanLantai, k.tujuan)?.nama}</div>
          {pilih === k.id && <div className="iot-detail">
            <div className="iot-form-row"><label>Lantai<select value={lantai} onChange={(e) => gantiLantai(+e.target.value)}>{LANTAI.map((f) => <option key={f.indeks} value={f.indeks}>{f.kode} · {f.nama}</option>)}</select></label><label>Reader pintu<select value={ruang} onChange={(e) => setRuang(e.target.value)}>{LANTAI[lantai].ruang.map((r) => <option key={r.kunci} value={r.kunci}>{r.nama}</option>)}</select></label></div>
            <button type="button" className="iot-primary" onClick={() => kartuTap(k.id, lantai, ruang)}>Deteksi tap di pintu</button>
            <label className="iot-field">Tujuan perjalanan<select value={tujuan} onChange={(e) => setTujuan(e.target.value)}>{LANTAI.flatMap((f) => f.ruang.map((r) => <option key={`${f.indeks}-${r.kunci}`} value={r.kunci}>{labelLantai(f.indeks)} · {r.nama}</option>))}</select></label>
            <button type="button" className="iot-secondary" onClick={() => { const f = LANTAI.find((f) => f.ruang.some((r) => r.kunci === tujuan)); if (f) tujuanKartu(k.id, f.indeks, tujuan); }}>Simpan tujuan</button>
            {k.jenis === "tamu" && k.aktif && <button type="button" className="iot-secondary" onClick={() => tamuKeluar(k.id)}><LogOut size={14} /> Kembalikan kartu / keluar</button>}
            {(() => { const p = parkir.find((q) => q.plat && q.pemilik === k.nama); return p && <button type="button" className="iot-secondary" onClick={() => fokusParkir(p.id)}>Parkir B1 · {p.id} · {p.plat}</button>; })()}
            <div className="iot-trail"><b>Jejak reader</b>{k.riwayat.slice(-4).reverse().map((t, i) => <div key={`${t.at}-${i}`}><span>{jam(t.at)}</span> {labelLantai(t.lantai)} · {ruangDari(t.lantai, t.ruang)?.nama}</div>)}</div>
          </div>}
        </div>)}
        {!daftar.length && <p className="iot-empty">Tidak ada kartu yang cocok.</p>}
      </div>
    </div>
  );
}
