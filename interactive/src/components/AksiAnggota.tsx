import { Bot, FileText, ListChecks, Send } from "lucide-react";
import { ANGGOTA_ID } from "../data";
import { useAbsensi } from "../lib/absensi";
import { useKerja } from "../lib/kerja";

/** Aksi yang selalu muncul setelah meja karyawan atau robot AI dipilih. */
export function AksiAnggota() {
  const id = useAbsensi((s) => s.dipilih);
  const pesan = useKerja((s) => s.pesan);
  const tugas = useKerja((s) => s.tugas);
  const laporan = useKerja((s) => s.laporan);
  const buka = useKerja((s) => s.buka);
  if (!id || !ANGGOTA_ID[id]) return null;
  const a = ANGGOTA_ID[id];
  const sasaran = { jenis: "anggota" as const, id };
  const nPesan = pesan.filter((p) => p.sasaran.jenis === "anggota" && p.sasaran.id === id).length;
  const nTugas = tugas.filter((t) => t.status !== "selesai" && t.status !== "dibatalkan" && (t.pic === id || (t.sasaran.jenis === "anggota" && t.sasaran.id === id))).length;
  const nLaporan = laporan.filter((l) => l.sasaran.jenis === "anggota" && l.sasaran.id === id).length;

  return (
    <section className="aksi-anggota kertas" aria-label={`Aksi untuk ${a.nama}`}>
      <div className="aksi-anggota-title"><span>{a.agen ? <Bot size={16} /> : <Send size={16} />}<b>Aksi untuk {a.agen ? "agen AI" : "karyawan"}</b></span><small>{nPesan} pesan · {nTugas} tugas aktif · {nLaporan} laporan</small></div>
      <div className="aksi-anggota-buttons">
        <button type="button" onClick={() => buka("pesan", sasaran)}><Send size={16} /><span>Pesan</span></button>
        <button type="button" onClick={() => buka("tugas", sasaran)}><ListChecks size={16} /><span>Tugas</span></button>
        <button type="button" onClick={() => buka("laporan", sasaran)}><FileText size={16} /><span>Laporan</span></button>
      </div>
    </section>
  );
}
