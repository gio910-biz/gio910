import { useMemo } from "react";
import { Pause, Play } from "lucide-react";
import { ORANG, orangDiLantai } from "../data";
import { diMeja, statusDari, useAbsensi } from "../lib/absensi";
import { BATAS_TEPAT, HARI_MULAI, HARI_SELESAI, JAM_MASUK, JAM_PULANG, jam } from "../lib/waktu";
import { cn } from "../utils/cn";

const RENTANG = HARI_SELESAI - HARI_MULAI;
const persen = (t: number) => ((Math.min(HARI_SELESAI, Math.max(HARI_MULAI, t)) - HARI_MULAI) / RENTANG) * 100;

/** Penggeser jam. Bidang di belakangnya adalah jumlah orang di kantor sepanjang hari. */
export function BilahWaktu() {
  const sekarang = useAbsensi((s) => s.sekarang);
  const berjalan = useAbsensi((s) => s.berjalan);
  const langsung = useAbsensi((s) => s.mode === "langsung");
  const lantai = useAbsensi((s) => s.lantai);
  const catatan = useAbsensi((s) => s.catatan);
  const { aturJam, putar, ikutiWIB } = useAbsensi.getState();

  const kurva = useMemo(() => {
    const orang = orangDiLantai[lantai].length ? orangDiLantai[lantai] : ORANG;
    let d = "M0 40";
    for (let t = HARI_MULAI; t <= HARI_SELESAI; t += 6) {
      const n = orang.filter((o) => diMeja(statusDari(catatan[o.id], t))).length;
      d += `L${t - HARI_MULAI} ${(40 - (n / orang.length) * 36).toFixed(2)}`;
    }
    return `${d}L${RENTANG} 40Z`;
  }, [lantai, catatan]);

  const jalan = berjalan && !langsung;
  return (
    <div className="kertas bilah-waktu" data-tutup="bawah">
      <button type="button" className="tombol-putar" onClick={() => putar(!jalan)} aria-label={jalan ? "Jeda jam" : "Jalankan jam"}>
        {jalan ? <Pause size={17} fill="currentColor" strokeWidth={0} aria-hidden /> : <Play size={17} fill="currentColor" strokeWidth={0} aria-hidden />}
      </button>
      <div className="relative min-w-0 flex-1">
        <div className="lintasan">
          <svg viewBox={`0 0 ${RENTANG} 40`} preserveAspectRatio="none" aria-hidden>
            <path d={kurva} />
            <rect x={(persen(sekarang) / 100) * RENTANG} width={RENTANG} height="40" className="belum-lewat" />
          </svg>
          {[JAM_MASUK, BATAS_TEPAT, JAM_PULANG].map((t) => (
            <i key={t} className="garis-jam" style={{ left: `${persen(t)}%` }} />
          ))}
          <input
            type="range"
            min={HARI_MULAI}
            max={HARI_SELESAI}
            value={Math.min(HARI_SELESAI, Math.max(HARI_MULAI, Math.round(sekarang)))}
            onChange={(e) => aturJam(Number(e.target.value))}
            aria-label="Geser jam"
            aria-valuetext={jam(sekarang)}
          />
          <output className="penanda-jam" style={{ left: `${persen(sekarang)}%` }} aria-hidden>
            {jam(sekarang)}
          </output>
        </div>
        <div className="keterangan-jam" aria-hidden>
          <span style={{ left: `${persen(JAM_MASUK)}%` }} className="kiri">
            {jam(JAM_MASUK)} masuk
          </span>
          <span style={{ left: `${persen(BATAS_TEPAT)}%` }} className="kanan">
            {jam(BATAS_TEPAT)} batas<span className="kata-tepat"> tepat waktu</span>
          </span>
          <span style={{ left: `${persen(JAM_PULANG)}%` }}>{jam(JAM_PULANG)} pulang</span>
        </div>
      </div>
      <button type="button" className={cn("tombol-kertas shrink-0", langsung && "aktif")} aria-pressed={langsung} onClick={() => (langsung ? putar(false) : ikutiWIB())}>
        <span className="kata-ikuti">Ikuti jam </span>WIB
      </button>
    </div>
  );
}
