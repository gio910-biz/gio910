import { useMemo } from "react";
import { LANTAI, agenDiLantai, orangDiLantai } from "../data";
import { jumlahHadir, useAbsensi } from "../lib/absensi";

/** Pemilih lantai berbentuk panel tombol lift, sekaligus rincian jumlah per lantai. */
export function PanelLift() {
  const lantai = useAbsensi((s) => s.lantai);
  const catatan = useAbsensi((s) => s.catatan);
  const sekarang = useAbsensi((s) => s.sekarang);
  const pilihLantai = useAbsensi((s) => s.pilihLantai);
  const jumlah = useMemo(
    () =>
      LANTAI.map((l) => ({
        hadir: jumlahHadir(orangDiLantai[l.indeks], catatan, sekarang),
        aktif: jumlahHadir(agenDiLantai[l.indeks], catatan, sekarang),
      })),
    [catatan, sekarang],
  );

  return (
    <>
    <nav aria-label="Pilih lantai" className="panel-lift" data-tutup="kiri">
      <div className="kepala-direktori" aria-hidden>
        <span className="hitung">Karyawan</span>
        <span className="hitung hitung-ai">AI</span>
      </div>
      {[...LANTAI].reverse().map((l) => {
        const { hadir, aktif } = jumlah[l.indeks];
        return (
          <button
            key={l.kode}
            type="button"
            aria-current={l.indeks === lantai ? "true" : undefined}
            aria-label={`Lantai ${l.kode}, ${l.nama}${l.meja ? `, ${hadir} dari ${l.meja} karyawan di kantor` : ""}${l.dok ? `, ${aktif} dari ${l.dok} agen AI aktif` : ""}`}
            onClick={() => pilihLantai(l.indeks)}
          >
            <span className="tombol-lift">{l.kode}</span>
            <span className="direktori">
              <span className="truncate">{l.nama}</span>
              {l.meja + l.dok > 0 && (
                <span className="flex shrink-0 gap-1.5">
                  <span className="hitung">{l.meja > 0 && `${hadir}/${l.meja}`}</span>
                  <span className="hitung hitung-ai">
                    {aktif}/{l.dok}
                  </span>
                </span>
              )}
            </span>
          </button>
        );
      })}
    </nav>
    {(lantai === 0 || lantai === 7) && <div className="batas-lantai kertas"><b>{lantai === 0 ? "B1 · ujung bawah" : "7 · ujung atas"}</b><span>{lantai === 0 ? "Hanya ↑ ke L1" : "Hanya ↓ ke L6"}</span></div>}
    </>
  );
}
