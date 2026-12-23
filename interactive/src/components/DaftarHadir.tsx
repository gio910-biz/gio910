import { useEffect, useMemo, useRef, useState } from "react";
import { Search, X } from "lucide-react";
import { AGEN, ANGGOTA_ID, LANTAI, ORANG, agenDiLantai, orangDiLantai, ruangDari, type Anggota } from "../data";
import { AGEN_LENGKAP_ID, avatarSvg } from "../data/ekosistem";
import { WARNA_STATUS, diMeja, jumlahHadir, namaStatus, statusDari, useAbsensi, type Status } from "../lib/absensi";
import { jam } from "../lib/waktu";
import { cn } from "../utils/cn";

type Tab = "karyawan" | "luar" | "tidak" | "agen";
const URUTAN: Record<"karyawan" | "agen", Status[]> = {
  karyawan: ["hadir", "terlambat", "belum", "izin", "luar", "pulang"],
  agen: ["hadir", "belum", "pulang"],
};
const SINGKAT: Record<Status, string> = { hadir: "Hadir", terlambat: "Terlambat", belum: "Belum", izin: "Izin", luar: "Luar", pulang: "Pulang" };
const BERISI = LANTAI.filter((l) => l.meja + l.dok > 0);

interface Isi {
  o: Anggota;
  status: Status;
}

export function DaftarHadir({ saatRuang, saatPilih }: { saatRuang: (kunci: string) => void; saatPilih: () => void }) {
  const lantai = useAbsensi((s) => s.lantai);
  const catatan = useAbsensi((s) => s.catatan);
  const sekarang = useAbsensi((s) => s.sekarang);
  const dipilih = useAbsensi((s) => s.dipilih);
  const sumber = useAbsensi((s) => s.sumber);
  const tampilNama = useAbsensi((s) => s.tampilNama);
  const { pilih, pilihLantai, sorot, kosongkan, muatContoh } = useAbsensi.getState();
  const [tabPilihan, setTab] = useState<Tab>("karyawan");
  const [saring, setSaring] = useState<Status | null>(null);
  const [cari, setCari] = useState("");
  const gulir = useRef<HTMLDivElement>(null);
  const kata = cari.trim().toLowerCase();

  // tanpa kata kunci: lantai ini untuk WFO/AI, seluruh gedung untuk Luar Kantor; dengan kata kunci: seluruh gedung
  const dasar = useMemo(() => {
    const cocok = (o: Anggota) => `${o.nama} ${o.jabatan} ${o.id} ${ruangDari(o.lantai, o.ruang)?.nama}`.toLowerCase().includes(kata);
    const sdm = (kata ? ORANG.filter(cocok) : orangDiLantai[lantai]);
    const semuaLuar = ORANG.filter((o) => statusDari(catatan[o.id], sekarang) === "luar" && (!kata || cocok(o)));
    const tidakMasuk = sdm.filter((o) => {
      const st = statusDari(catatan[o.id], sekarang);
      return st === "belum" || st === "izin" || st === "pulang";
    });
    const ai = kata ? AGEN.filter(cocok) : agenDiLantai[lantai];
    return { karyawan: sdm, luar: semuaLuar, tidak: tidakMasuk, agen: ai };
  }, [lantai, kata, catatan, sekarang]);

  const tab: Tab =
    tabPilihan === "agen" && !dasar.agen.length && dasar.karyawan.length
      ? "karyawan"
      : tabPilihan === "karyawan" && !dasar.karyawan.length && dasar.agen.length
        ? "agen"
        : tabPilihan;

  const { jumlah, kelompok } = useMemo(() => {
    const jumlah = { hadir: 0, terlambat: 0, belum: 0, izin: 0, luar: 0, pulang: 0 } as Record<Status, number>;
    const m = new Map<string, { lantai: number; ruang: string; total: number; hadir: number; isi: Isi[] }>();
    for (const o of dasar[tab]) {
      const status = statusDari(catatan[o.id], sekarang);
      jumlah[status]++;
      const kunci = `${o.lantai}|${o.ruang}`;
      const k = m.get(kunci) ?? { lantai: o.lantai, ruang: o.ruang, total: 0, hadir: 0, isi: [] };
      m.set(kunci, k);
      k.total++;
      if (diMeja(status)) k.hadir++;
      if (!saring || status === saring) k.isi.push({ o, status });
    }
    return { jumlah, kelompok: [...m].filter(([, k]) => k.isi.length) };
  }, [dasar, tab, saring, catatan, sekarang]);

  useEffect(() => setSaring(null), [lantai, tab]);

  useEffect(() => {
    if (dipilih) setTab(ANGGOTA_ID[dipilih]?.agen ? "agen" : "karyawan");
  }, [dipilih]);

  useEffect(() => {
    const w = gulir.current;
    if (!w) return;
    const el = dipilih ? w.querySelector<HTMLElement>(`[data-id="${dipilih}"]`) : null;
    if (!el) {
      w.scrollTop = 0;
      return;
    }
    if (w.scrollHeight <= w.clientHeight + 4) return;
    const a = el.offsetTop - 40;
    const b = el.offsetTop + el.offsetHeight - w.clientHeight + 12;
    if (w.scrollTop > a || w.scrollTop < b) w.scrollTo({ top: el.offsetTop - w.clientHeight / 2, behavior: "smooth" });
  }, [dipilih, lantai, tab, kata]);

  const hadirLantai = useMemo(
    () => orangDiLantai[lantai].filter((o) => diMeja(statusDari(catatan[o.id], sekarang))),
    [lantai, catatan, sekarang],
  );

  const kosong = !dasar.karyawan.length && !dasar.agen.length && tab !== "luar";

  return (
    <section aria-label="Daftar kehadiran" className="daftar kertas">
      <div className="grid grid-cols-4 border-b border-garis text-[11.5px]" role="tablist" aria-label="Kategori kehadiran">
        {([
          ["karyawan", "Lantai", `${jumlahHadir(dasar.karyawan, catatan, sekarang)}/${dasar.karyawan.length}`],
          ["luar", "Luar", String(dasar.luar.length)],
          ["tidak", "Absen/Izin", String(dasar.tidak.length)],
          ["agen", "AI", `${jumlahHadir(dasar.agen, catatan, sekarang)}/${dasar.agen.length}`],
        ] as const).map(([t, lbl, n]) => (
          <button
            key={t}
            type="button"
            role="tab"
            aria-selected={tab === t}
            onClick={() => setTab(t)}
            className={cn(
              "flex h-10 flex-col items-center justify-center border-b-2 leading-tight",
              tab === t ? "border-cetak font-semibold text-tinta" : "border-transparent text-tinta-2 hover:text-tinta",
            )}
          >
            <span>{lbl}</span>
            <b className="text-[10.5px] font-medium tabular-nums">{n}</b>
          </button>
        ))}
      </div>

      {/* Deretan avatar hadir seperti di portal #kantor */}
      {hadirLantai.length > 0 && tab === "karyawan" && (
        <div className="flex items-center gap-1 overflow-x-auto border-b border-garis px-3 py-1.5" title="Personel yang hadir di lantai ini">
          {hadirLantai.slice(0, 14).map((o) => (
            <button
              key={o.id}
              type="button"
              onClick={() => { pilih(o.id); saatPilih(); }}
              title={`${o.nama} (${o.jabatan})`}
              className={cn("shrink-0 rounded-full p-0.5", dipilih === o.id && "ring-2 ring-cetak")}
            >
              <img src={avatarSvg(o.id)} alt={o.nama} className="h-6 w-6 rounded-full" />
            </button>
          ))}
          {hadirLantai.length > 14 && <span className="px-1 text-[11px] text-tinta-2">+{hadirLantai.length - 14}</span>}
        </div>
      )}

      <div className="px-3.5 pt-2.5 pb-2">
        <label className="kotak-cari">
          <Search size={15} aria-hidden />
          <input value={cari} onChange={(e) => setCari(e.target.value)} placeholder="Cari di semua lantai" aria-label="Cari jabatan, ruang, atau ID di semua lantai" />
          {cari && (
            <button type="button" aria-label="Hapus pencarian" onClick={() => setCari("")}>
              <X size={15} aria-hidden />
            </button>
          )}
        </label>
        {!kosong && (tab === "karyawan" || tab === "agen") && (
          <div className={cn("mt-2 grid gap-1.5", tab === "agen" ? "grid-cols-3" : "grid-cols-[1fr_1.2fr_1fr]")} role="group" aria-label="Saring menurut status">
            {URUTAN[tab].map((s) => (
              <button key={s} type="button" className="saring" aria-pressed={saring === s} title={namaStatus(s, tab === "agen")} onClick={() => setSaring(saring === s ? null : s)}>
                <i className="petak" style={{ background: WARNA_STATUS[s] }} />
                {tab === "agen" && s !== "belum" ? namaStatus(s, true) : SINGKAT[s]}
                <b>{jumlah[s]}</b>
              </button>
            ))}
          </div>
        )}
      </div>

      <div ref={gulir} className="gulir" onPointerLeave={() => sorot(null)}>
        {kelompok.map(([kunci, k]) => (
          <div key={kunci}>
            <button type="button" className="kepala-ruang" disabled={k.lantai !== lantai} onClick={() => saatRuang(k.ruang)} title={k.lantai === lantai ? "Dekati ruang ini di denah" : undefined}>
              <span className="truncate">
                {ruangDari(k.lantai, k.ruang)?.nama}
                {(kata || tab === "luar") && <span className="font-normal">, Lt.{LANTAI[k.lantai].kode}</span>}
              </span>
              <span className="shrink-0 font-normal tabular-nums">
                {k.hadir}/{k.total}
              </span>
            </button>
            <ul>
              {k.isi.map(({ o, status }) => {
                const c = catatan[o.id];
                const ag = o.agen ? AGEN_LENGKAP_ID[o.id] : undefined;
                return (
                  <li key={o.id}>
                    <button
                      type="button"
                      data-id={o.id}
                      className="baris"
                      aria-current={dipilih === o.id || undefined}
                      onClick={() => {
                        pilih(o.id);
                        saatPilih();
                      }}
                      onPointerEnter={(e) => e.pointerType === "mouse" && sorot(o.lantai === lantai ? o.id : null)}
                    >
                      <i className="petak" style={{ background: WARNA_STATUS[status] }} />
                      <span className="min-w-0 flex-1">
                        <span className="nama-baris block truncate">{tampilNama || o.agen ? o.nama : o.jabatan}</span>
                        {o.agen ? (
                          <span className="jabatan-baris block truncate">{o.id} · {ag?.ot ?? "Agen AI"} · SLA {ag?.sla ?? "Harian"}</span>
                        ) : (
                          tampilNama && <span className="jabatan-baris block truncate">{c?.luar && status === "luar" ? c.luar : o.jabatan}</span>
                        )}
                      </span>
                      <span className={cn("shrink-0 text-[12.5px] tabular-nums", status === "terlambat" ? "text-telat" : "text-tinta-2")}>
                        {status === "pulang"
                          ? `${o.agen ? "Berhenti" : "Pulang"} ${jam(c!.keluar!)}`
                          : c?.masuk != null && status !== "belum"
                            ? jam(c.masuk)
                            : namaStatus(status, o.agen)}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}

        {kosong && !kata && (
          <div className="p-4">
            <p className="text-[14px] leading-relaxed text-tinta">
              Lantai ini tidak punya meja karyawan atau dok agen AI. Absensi ada di lantai {BERISI.map((l) => l.kode).join(", ").replace(/, (\S+)$/, ", dan $1")}.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {BERISI.map((l) => (
                <button key={l.kode} type="button" className="tombol-kertas" onClick={() => pilihLantai(l.indeks)}>
                  Lantai {l.kode}
                </button>
              ))}
            </div>
          </div>
        )}
        {!kelompok.length && (kata || !kosong) && (
          <p className="px-4 py-6 text-[13.5px] leading-relaxed text-tinta-2">
            {tab === "luar" && !kata
              ? "Saat ini tidak ada personel yang absen di luar kantor (WFH / Dinas)."
              : kosong
                ? <>Tidak ada yang cocok dengan “{cari}” di gedung ini.</>
                : <>Tidak ada anggota pada kategori ini untuk jam {jam(sekarang)}.</>}{" "}
            {(cari || saring) && (
              <button
                type="button"
                className="font-semibold text-cetak underline underline-offset-2"
                onClick={() => {
                  setCari("");
                  setSaring(null);
                }}
              >
                Tampilkan semua
              </button>
            )}
          </p>
        )}
      </div>

      {sumber !== "portal" && (
        <div className="flex shrink-0 items-center justify-between gap-3 border-t border-garis px-4 py-2 text-[12.5px] text-tinta-2">
          <span>{sumber === "contoh" ? "Kehadiran: data contoh" : "Mulai dari kosong"}</span>
          <button type="button" className="font-semibold text-cetak hover:underline" onClick={sumber === "contoh" ? kosongkan : muatContoh}>
            {sumber === "contoh" ? "Kosongkan" : "Muat contoh"}
          </button>
        </div>
      )}
    </section>
  );
}
