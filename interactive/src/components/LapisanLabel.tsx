import { useLayoutEffect, useMemo, useRef, type ReactNode } from "react";
import { Bot } from "lucide-react";
import { ANGGOTA_ID, LANTAI, agenDiRuang, orangDiRuang } from "../data";
import { WARNA_STATUS, jumlahHadir, namaStatus, statusDari, useAbsensi } from "../lib/absensi";
import { jam } from "../lib/waktu";
import { useIoT } from "../lib/iot";
import { ruangDari } from "../data";
import type { Denah } from "../scene/Denah";

/** Menempelkan elemen HTML ke titik di dalam adegan; posisinya diatur Denah tiap bingkai. */
function Tempel({ denah, kunci, titik, utama, className, children }: { denah: Denah; kunci: string; titik: [number, number, number]; utama: number; className: string; children: ReactNode }) {
  const el = useRef<HTMLDivElement>(null);
  const [x, y, z] = titik;
  useLayoutEffect(() => denah.pasangLabel(kunci, el.current!, [x, y, z], utama), [denah, kunci, x, y, z, utama]);
  return (
    <div ref={el} className={`label-adegan ${className}`} data-keadaan="sembunyi">
      {children}
    </div>
  );
}

export function LapisanLabel({ denah, lantai, absensi = true }: { denah: Denah; lantai: number; absensi?: boolean }) {
  const catatan = useAbsensi((s) => s.catatan);
  const sekarang = useAbsensi((s) => s.sekarang);
  const dipilih = useAbsensi((s) => s.dipilih);
  const disorot = useAbsensi((s) => s.disorot);
  const fokus = useIoT((s) => s.fokus);
  const kartu = useIoT((s) => s.kartu);
  const tampilNama = useAbsensi((s) => s.tampilNama);
  const ruang = useMemo(
    () =>
      LANTAI[lantai].ruang
        .map((r) => ({ r, orang: orangDiRuang(lantai, r.kunci), agen: agenDiRuang(lantai, r.kunci) }))
        .filter((q) => q.orang.length + q.agen.length > 0),
    [lantai],
  );

  const anggota = absensi ? [dipilih, disorot !== dipilih ? disorot : null].filter((id): id is string => !!id && ANGGOTA_ID[id]?.lantai === lantai) : [];

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {ruang.map(({ r, orang, agen }) => {
        const hadir = jumlahHadir(orang, catatan, sekarang);
        return (
          <Tempel key={r.kunci} denah={denah} kunci={r.kunci} titik={[r.x + r.w / 2, 1.25, r.y - 0.05]} utama={Math.min(9, orang.length / 3)} className="label-ruang">
            <button type="button" tabIndex={-1} onClick={() => useIoT.getState().fokusRuang(lantai, r.kunci)}>
              <span className="nama">{r.nama}</span>
              {orang.length > 0 && (
                <b>
                  {hadir}/{orang.length}
                </b>
              )}
              {agen.length > 0 && (
                <span className="ai">
                  <Bot size={14} aria-label="Agen AI" />
                  {jumlahHadir(agen, catatan, sekarang)}/{agen.length}
                </span>
              )}
              {orang.length > 0 && <i style={{ transform: `scaleX(${hadir / orang.length})` }} />}
            </button>
          </Tempel>
        );
      })}
      {(fokus?.jenis === "ruang" || fokus?.jenis === "stok") && fokus.lantai === lantai && ruangDari(lantai, fokus.ruang ?? fokus.id) && <Tempel denah={denah} kunci="iot-ruang" titik={[fokus.x, 1.6, fokus.z]} utama={18} className="label-orang"><div><span className="jabatan">{ruangDari(lantai, fokus.ruang ?? fokus.id)?.nama}</span><span className="keadaan">Sensor pintu · IoT</span></div></Tempel>}
      {fokus?.jenis === "kartu" && fokus.lantai === lantai && (() => { const k = kartu.find((q) => q.id === fokus.id); return k && <Tempel denah={denah} kunci="iot-kartu" titik={[fokus.x, 2.1, fokus.z]} utama={19} className="label-orang"><div><span className="jabatan">{k.id} · {k.nama}</span><span className="keadaan">{k.lokasi ? ruangDari(k.lokasi.lantai, k.lokasi.ruang)?.nama : "Belum terdeteksi"}</span>{k.lokasi && (k.lokasi.lantai !== k.tujuanLantai || k.lokasi.ruang !== k.tujuan) && <span className="jabatan-kecil">Menuju: {k.tujuanLantai === 0 ? "B1" : `L${k.tujuanLantai}`} · {ruangDari(k.tujuanLantai, k.tujuan)?.nama}</span>}</div></Tempel>; })()}
      {anggota.map((id) => {
        const titik = denah.titikMeja(id);
        if (!titik) return null;
        const c = catatan[id];
        const { jabatan, nama, agen } = ANGGOTA_ID[id];
        const status = statusDari(c, sekarang);
        const waktu = status === "pulang" ? c?.keluar : status === "belum" || status === "izin" ? null : c?.masuk;
        return (
          <Tempel key={id} denah={denah} kunci={`orang-${id}`} titik={titik} utama={id === dipilih ? 20 : 12} className={id === dipilih ? "label-orang" : "label-orang label-sorot"}>
            <div>
              <span className="jabatan">{tampilNama || agen ? nama : jabatan}</span>
              {tampilNama && !agen && <span className="jabatan-kecil">{jabatan}</span>}
              <span key={status} className="status-ganti keadaan">
                <i className="petak" style={{ background: WARNA_STATUS[status] }} />
                {namaStatus(status, agen)}
                {waktu != null && <span className="tabular-nums">{jam(waktu)}</span>}
              </span>
            </div>
          </Tempel>
        );
      })}
    </div>
  );
}
