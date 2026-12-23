import { useState } from "react";
import { ExternalLink, ShieldCheck, Undo2 } from "lucide-react";
import { ANGGOTA_ID, LANTAI, agenDiRuang, orangDiRuang, ruangDari } from "../data";
import { AGEN_LENGKAP_ID, avatarSvg, tierDariId } from "../data/ekosistem";
import { WARNA_STATUS, diMeja, namaStatus, statusDari, useAbsensi } from "../lib/absensi";
import { useSesi } from "../lib/sesi";
import { BATAS_TEPAT, jam } from "../lib/waktu";
import { cn } from "../utils/cn";

const JENIS_CUTI = ["Cuti tahunan", "Sakit", "Izin khusus", "Dinas luar"];

/** Kartu kertas yang diselipkan ke mesin absen — mendukung absen cepat maupun verifikasi berlapis biometrik e-KYC. */
export function KartuAbsen() {
  const id = useAbsensi((s) => s.dipilih);
  const c = useAbsensi((s) => (s.dipilih ? s.catatan[s.dipilih] : undefined));
  const sekarang = useAbsensi((s) => s.sekarang);
  const portal = useAbsensi((s) => s.sumber === "portal");
  const tampilNama = useAbsensi((s) => s.tampilNama);
  const cap = useAbsensi((s) => (s.peristiwa && s.peristiwa.id === s.dipilih ? s.peristiwa.nomor : 0));
  const bisaUrung = useAbsensi((s) => !!(s.dipilih && s.riwayat[s.dipilih]?.length));
  const adaIsi = useAbsensi((s) => LANTAI[s.lantai].meja + LANTAI[s.lantai].dok > 0);
  const kyc = useSesi((s) => (id ? s.kycById[id] : undefined));
  const { bukaModal } = useSesi.getState();
  const { absenMasuk, absenKeluar, ajukanCuti, batalkanCuti, urungkan } = useAbsensi.getState();
  const [luar, setLuar] = useState(false);
  const [jenis, setJenis] = useState(JENIS_CUTI[0]);
  const [bukaCuti, setBukaCuti] = useState(false);

  const o = id ? ANGGOTA_ID[id] : null;
  const agen = !!o?.agen;
  const infoAgen = id && agen ? AGEN_LENGKAP_ID[id] : undefined;
  const status = statusDari(c, sekarang);
  const ruang = o && ruangDari(o.lantai, o.ruang);
  const rekan = o ? (agen ? agenDiRuang : orangDiRuang)(o.lantai, o.ruang) : [];
  const nomor = rekan.findIndex((q) => q.id === id) + 1;
  const masuk = c?.masuk != null && sekarang >= c.masuk ? c.masuk : null;
  const keluar = masuk != null && c?.keluar != null && sekarang >= c.keluar ? c.keluar : null;
  const telat = !agen && masuk != null && masuk > BATAS_TEPAT;
  const cuti = (status === "izin" || status === "luar") && !!c?.alasan;
  const bisaMasuk = status === "belum" || status === "pulang" || cuti;
  const bisaKeluar = diMeja(status) || status === "luar";

  return (
    <section aria-label="Kartu absen" className="relative shrink-0">
      <div className="bayang-kertas">
        <div key={`${id}-${cap}`} className={cn("kartu", cap ? "kartu-dicap" : "kartu-datang")}>
          {o && ruang ? (
            <>
              <div className="flex items-start gap-2.5 pr-4">
                <img src={avatarSvg(o.id)} alt="" className="h-10 w-10 shrink-0 rounded-lg border border-garis" />
                <div className="min-w-0 flex-1">
                  <h2 className="text-[17px] leading-tight font-semibold text-balance">
                    {tampilNama || agen ? o.nama : `Karyawan ${nomor}`}
                  </h2>
                  <div className="mt-0.5 text-[12.5px] text-tinta-2">
                    {agen ? infoAgen?.ot ?? "Agen AI Holding" : `${o.jabatan} · ${tierDariId(o.id)}`}
                  </div>
                </div>
              </div>
              <p className="mt-1.5 flex justify-between gap-3 text-[12.5px] leading-snug text-tinta-2">
                <span>
                  {ruang.nama}, {agen ? "dok" : "meja"} {nomor}
                </span>
                <span className="shrink-0 font-semibold tabular-nums">{o.id}</span>
              </p>
              {!agen && (
                <div className="mt-1 flex items-center justify-between text-[11px] text-tinta-2">
                  <span>
                    e-KYC: <b className="text-cetak">{kyc?.status === "terverifikasi" ? `${kyc.jenisDok} ${kyc.nomorMask}` : "Belum aktif"}</b>
                  </span>
                  <button type="button" className="font-semibold text-cetak hover:underline" onClick={() => bukaModal({ mode: "kyc" })}>
                    Kelola e-KYC
                  </button>
                </div>
              )}
              {infoAgen && (
                <p className="mt-1.5 rounded bg-kertas-2 px-2 py-1 text-[11px] leading-snug text-tinta-2">
                  <b>SLA {infoAgen.sla}:</b> {infoAgen.misi}
                </p>
              )}
              <dl className="kolom-cap mt-2.5">
                <div>
                  <dt>{agen ? "Aktif" : "Masuk"}</dt>
                  <dd className={cn("cap", telat && "cap-telat", masuk == null && "cap-kosong")}>
                    {masuk != null ? jam(masuk) : "--:--"}
                  </dd>
                </div>
                <div>
                  <dt>{agen ? "Berhenti" : "Keluar"}</dt>
                  <dd className={cn("cap", keluar == null && "cap-kosong")}>{keluar != null ? jam(keluar) : "--:--"}</dd>
                </div>
                {status === "izin" && <span className="cap-izin">{c?.izin}</span>}
              </dl>
              {c?.bio && (
                <div className="mt-2 rounded border border-garis bg-white/70 px-2 py-1 text-[11px] leading-snug text-tinta-2">
                  <div className="font-semibold text-cetak">✓ {c.bio.metode} · Liveness {c.bio.liveness}%</div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate">{c.bio.lokasiLabel}</span>
                    <a
                      href={`https://maps.google.com/?q=${c.bio.lat},${c.bio.lng}`}
                      target="_blank"
                      rel="noreferrer"
                      className="shrink-0 font-semibold text-cetak underline"
                    >
                      Maps <ExternalLink size={10} className="inline" />
                    </a>
                  </div>
                </div>
              )}
              {c?.alasan && status === "luar" && !c?.bio && (
                <div className="mt-2 text-[12.5px] font-medium text-cetak">Catatan: {c.alasan}</div>
              )}
            </>
          ) : (
            <p className="px-3 py-5 text-center text-[13.5px] leading-relaxed text-balance text-tinta-2">
              {adaIsi ? "Klik meja atau robot di denah, atau pilih dari daftar, untuk membuka kartu absen & biometrik." : "Belum ada kartu yang dibuka."}
            </p>
          )}
        </div>
      </div>

      <div className="mesin">
        <div className="flex items-end justify-between gap-3">
          <div>
            <div className="text-[12px] text-mesin-teks">Jam absen</div>
            <div className="jam-mesin" aria-label={`Pukul ${jam(sekarang)}`}>
              {jam(sekarang)}
            </div>
          </div>
          {o && (
            <div className="pb-0.5 text-right">
              <div className="text-[12px] text-mesin-teks">Status di denah</div>
              <div key={status} className="status-ganti mt-0.5 flex items-center justify-end gap-2 text-[16px] font-semibold text-white">
                <i className="petak" style={{ background: WARNA_STATUS[status] }} />
                {namaStatus(status, agen)}
              </div>
            </div>
          )}
        </div>

        {o && portal && (
          <p className="mt-3 text-[13px] leading-snug text-mesin-teks">
            Terhubung ke portal. {agen ? "Agen dijalankan" : "Absen dan cuti diajukan"} di portal; denah mengikuti otomatis.
          </p>
        )}

        {o && !portal && (
          <>
            {!agen && bisaMasuk && (
              <>
                <button
                  type="button"
                  className="tombol-utama mt-2.5 flex items-center justify-center gap-1.5"
                  onClick={() => bukaModal({ mode: "absen-masuk", targetId: o.id })}
                >
                  <ShieldCheck size={16} /> Absen Biometrik (Muka · Suara/ZIP · Maps)
                </button>
                <div className="pilihan mt-2" role="radiogroup" aria-label="Lokasi kerja cepat">
                  {[false, true].map((v) => (
                    <button key={String(v)} type="button" role="radio" aria-checked={luar === v} onClick={() => setLuar(v)}>
                      {v ? "Cepat: Luar kantor" : "Cepat: Di kantor"}
                    </button>
                  ))}
                </div>
                <button type="button" className="tombol-utama tombol-keluar mt-1.5 !h-9 !text-[13.5px]" onClick={() => absenMasuk(o.id, luar ? "Luar kantor" : undefined)}>
                  {status === "pulang" ? "Absen masuk cepat lagi" : "Absen masuk cepat (1-klik)"}
                </button>
              </>
            )}

            {agen && !diMeja(status) && status !== "luar" && (
              <button type="button" className="tombol-utama mt-3" onClick={() => absenMasuk(o.id)}>
                ⚡ Aktifkan &amp; Jalankan Agen
              </button>
            )}
            {bisaKeluar && (
              <div className="mt-2.5 grid gap-1.5">
                {!agen && (
                  <button
                    type="button"
                    className="tombol-utama flex items-center justify-center gap-1.5 !h-10 !text-[14px]"
                    onClick={() => bukaModal({ mode: "absen-keluar", targetId: o.id })}
                  >
                    <ShieldCheck size={15} /> Absen Pulang Biometrik
                  </button>
                )}
                <button type="button" className="tombol-utama tombol-keluar !h-9 !text-[13.5px]" onClick={() => absenKeluar(o.id)}>
                  {agen ? "Hentikan agen" : status === "luar" ? "Selesai dinas luar" : "Absen keluar cepat"}
                </button>
              </div>
            )}

            {!agen && (bisaMasuk || cuti) && (
              <>
                {cuti ? (
                  <button type="button" className="tombol-cuti mt-2" onClick={() => batalkanCuti(o.id)}>
                    Batalkan {c?.alasan?.toLowerCase()}
                  </button>
                ) : bukaCuti ? (
                  <div className="form-cuti mt-2">
                    <label>
                      Jenis
                      <select value={jenis} onChange={(e) => setJenis(e.target.value)} aria-label="Jenis cuti">
                        {JENIS_CUTI.map((j) => (
                          <option key={j}>{j}</option>
                        ))}
                      </select>
                    </label>
                    <div className="flex gap-2">
                      <button type="button" className="tombol-cuti" onClick={() => setBukaCuti(false)}>
                        Batal
                      </button>
                      <button
                        type="button"
                        className="tombol-cuti tombol-cuti-kirim"
                        onClick={() => {
                          ajukanCuti(o.id, jenis);
                          setBukaCuti(false);
                        }}
                      >
                        Ajukan
                      </button>
                    </div>
                  </div>
                ) : (
                  <button type="button" className="tombol-teks tombol-cuti-buka mt-1" onClick={() => setBukaCuti(true)}>
                    Ajukan cuti / dinas luar
                  </button>
                )}
              </>
            )}

            {bisaUrung && (
              <div className="mt-1 flex justify-end">
                <button type="button" className="tombol-teks" onClick={() => urungkan(o.id)}>
                  <Undo2 size={14} aria-hidden /> Urungkan
                </button>
              </div>
            )}
          </>
        )}
      </div>

      <p className="sr-only" role="status">
        {o && cap ? `${o.jabatan}: ${namaStatus(status, agen)}${masuk != null ? `, ${agen ? "aktif" : "masuk"} ${jam(masuk)}` : ""}. Denah sudah diperbarui.` : ""}
      </p>
    </section>
  );
}
