import { Building2, FileText, ListChecks, Megaphone, Radio, Send, X } from "lucide-react";
import { agenDiRuang, orangDiRuang, ruangDari } from "../data";
import { diMeja, statusDari, useAbsensi } from "../lib/absensi";
import { useIoT } from "../lib/iot";
import { pengumumanRuang, useKerja } from "../lib/kerja";
import { jam } from "../lib/waktu";

/** Kartu tindakan yang muncul ketika sebuah ruangan diklik di denah. */
export function PanelRuang({ bukaPusat }: { bukaPusat: () => void }) {
  const fokus = useIoT((s) => s.fokus);
  const sensor = useIoT((s) => s.sensor);
  const catatan = useAbsensi((s) => s.catatan);
  const sekarang = useAbsensi((s) => s.sekarang);
  const pengumuman = useKerja((s) => s.pengumuman);
  const tugas = useKerja((s) => s.tugas);
  const buka = useKerja((s) => s.buka);
  if (!fokus || (fokus.jenis !== "ruang" && fokus.jenis !== "stok")) return null;
  const r = ruangDari(fokus.lantai, fokus.ruang ?? fokus.id);
  if (!r) return null;
  const sasaran = { jenis: "ruang" as const, lantai: fokus.lantai, ruang: r.kunci };
  const orang = orangDiRuang(fokus.lantai, r.kunci);
  const agen = agenDiRuang(fokus.lantai, r.kunci);
  const hadir = orang.filter((o) => diMeja(statusDari(catatan[o.id], sekarang))).length;
  const infoSensor = sensor.find((s) => s.lantai === fokus.lantai && s.ruang === r.kunci && s.jenis === "ruang");
  const aktif = pengumumanRuang(pengumuman, fokus.lantai, r.kunci);
  const tugasRuang = tugas.filter((t) => t.status !== "selesai" && t.status !== "dibatalkan" && t.sasaran.jenis === "ruang" && t.sasaran.lantai === fokus.lantai && t.sasaran.ruang === r.kunci);

  return (
    <section className="panel-ruang kertas" aria-label={`Aksi ruangan ${r.nama}`}>
      <header><span className="panel-ruang-icon"><Building2 size={18} /></span><div><h2>{r.nama}</h2><p>Lantai {fokus.lantai === 0 ? "B1" : fokus.lantai} · {r.w.toFixed(1)} × {r.d.toFixed(1)} m</p></div><button type="button" aria-label="Tutup aksi ruangan" onClick={() => useIoT.setState({ fokus: null })}><X size={17} /></button></header>
      <div className="panel-ruang-info"><span>{orang.length ? `${hadir}/${orang.length} hadir` : "Ruang fasilitas"}{agen.length ? ` · ${agen.length} AI` : ""}</span><span className={infoSensor?.online ? "online" : "offline"}><Radio size={13} />{infoSensor?.online ? "Reader online" : "Reader offline"}</span></div>
      <div className="panel-ruang-actions">
        <button type="button" onClick={() => buka("pesan", sasaran)}><Send size={15} /><span>Pesan</span></button>
        <button type="button" onClick={() => buka("tugas", sasaran)}><ListChecks size={15} /><span>Tugas</span></button>
        <button type="button" className="utama" onClick={() => buka("pengumuman", sasaran)}><Megaphone size={15} /><span>Pengumuman</span></button>
        <button type="button" onClick={() => buka("laporan", sasaran)}><FileText size={15} /><span>Laporan</span></button>
      </div>
      {aktif.length > 0 && <div className="panel-ruang-pengumuman"><b>Pengumuman aktif ({aktif.length})</b>{aktif.slice(0, 2).map((a) => <button type="button" key={a.id} onClick={bukaPusat}><span>{a.judul}</span><small>{a.prioritas} · {jam(new Date(a.dibuat).getHours() * 60 + new Date(a.dibuat).getMinutes())}</small></button>)}</div>}
      {tugasRuang.length > 0 && <div className="panel-ruang-tugas">{tugasRuang.length} tugas ruang aktif</div>}
    </section>
  );
}
