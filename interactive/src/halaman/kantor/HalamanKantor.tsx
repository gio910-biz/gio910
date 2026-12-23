import { useEffect, useMemo, useRef, useState } from "react";
import { BriefcaseBusiness, IdCard, KeyRound, LayoutGrid, LogOut, Map as IkonDenah, Maximize, Minus, Plus, Radio, ShieldCheck } from "lucide-react";
import { BilahWaktu } from "../../components/BilahWaktu";
import { DaftarHadir } from "../../components/DaftarHadir";
import { KartuAbsen } from "../../components/KartuAbsen";
import { LapisanLabel } from "../../components/LapisanLabel";
import { PanelLift } from "../../components/PanelLift";
import { OperasiIoT } from "../../components/OperasiIoT";
import { AksiAnggota } from "../../components/AksiAnggota";
import { FormKerja } from "../../components/FormKerja";
import { PanelRuang } from "../../components/PanelRuang";
import { PusatKerja, StatusKerja } from "../../components/PusatKerja";
import { SesiKantor17 } from "../../components/SesiKantor17";
import { useIoT } from "../../lib/iot";
import { AGEN, ORANG } from "../../data";
import { jumlahHadir, useAbsensi } from "../../lib/absensi";
import { dengarkanPortal } from "../../lib/portal";
import { useSesi } from "../../lib/sesi";
import { Denah } from "../../scene/Denah";
import { Pasar } from "../pasar/Pasar";

function Judul({ buka17 }: { buka17: () => void }) {
  const tampilNama = useAbsensi((s) => s.tampilNama);
  const gantiNama = useAbsensi((s) => s.gantiNama);
  const catatan = useAbsensi((s) => s.catatan);
  const sekarang = useAbsensi((s) => s.sekarang);
  const sesi = useSesi((s) => s.sesi);
  const { bukaModal, keluarSesi } = useSesi.getState();

  const [karyawan, agen] = useMemo(
    () => [jumlahHadir(ORANG, catatan, sekarang), jumlahHadir(AGEN, catatan, sekarang)],
    [catatan, sekarang],
  );
  return (
    <header className="judul kertas" data-tutup="atas">
      <div className="flex items-center justify-between gap-2">
        <h1>Denah kantor</h1>
        <button
          type="button"
          className="rounded bg-mesin px-2 py-0.5 text-[11px] font-semibold text-[#ffd58c] hover:bg-mesin-2"
          onClick={buka17}
          title="Buka Sesi Kantor Interaktif · 17 Modul"
        >
          17 Modul
        </button>
      </div>
      <dl>
        <div>
          <dt>Karyawan di kantor</dt>
          <dd>
            {karyawan} dari {ORANG.length}
          </dd>
        </div>
        <div>
          <dt>Agen AI aktif</dt>
          <dd>
            {agen} dari {AGEN.length}
          </dd>
        </div>
      </dl>

      <div className="mt-2 border-t border-garis pt-2">
        {sesi ? (
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <img src={sesi.avatar} alt="" className="h-7 w-7 shrink-0 rounded-md" />
              <div className="min-w-0 flex-1 leading-tight">
                <div className="truncate text-[12px] font-semibold">{sesi.nama}</div>
                <div className="truncate text-[10.5px] text-tinta-2">{sesi.id} · {sesi.tier}</div>
              </div>
              <button type="button" onClick={keluarSesi} title="Keluar sesi" className="rounded p-1 text-telat hover:bg-black/5">
                <LogOut size={14} />
              </button>
            </div>
            <div className="flex gap-1">
              <button
                type="button"
                className="flex-1 rounded bg-cetak px-2 py-1 text-[11px] font-semibold text-white hover:opacity-95"
                onClick={() => bukaModal({ mode: "absen-masuk", targetId: sesi.id })}
              >
                🛡️ Absen Biometrik
              </button>
              <button
                type="button"
                className="rounded border border-garis bg-white px-2 py-1 text-[11px] font-semibold"
                onClick={() => bukaModal({ mode: "password-zip" })}
                title="Password & Kredensial Terenkripsi"
              >
                <KeyRound size={12} />
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-1">
            <button
              type="button"
              className="flex w-full items-center justify-center gap-1.5 rounded bg-cetak px-2.5 py-1.5 text-[11.5px] font-semibold text-white hover:opacity-95"
              onClick={() => bukaModal({ mode: "masuk" })}
            >
              <ShieldCheck size={14} /> Masuk &amp; Absen Biometrik
            </button>
            <div className="flex justify-between text-[11px] font-semibold text-cetak">
              <button type="button" className="hover:underline" onClick={() => bukaModal({ mode: "kyc" })}>🪪 Daftar e-KYC</button>
              <button type="button" className="hover:underline" onClick={() => bukaModal({ mode: "password-zip" })}>🔐 Sandi &amp; ZIP</button>
            </div>
          </div>
        )}
      </div>

      <button type="button" className="tombol-nama" aria-pressed={tampilNama} onClick={() => gantiNama(!tampilNama)}>
        Nama: {tampilNama ? "tampil" : "disembunyikan"}
      </button>
    </header>
  );
}

export function HalamanKantor() {
  const adegan = useRef<HTMLDivElement>(null);
  const kanvas = useRef<HTMLDivElement>(null);
  const samping = useRef<HTMLElement>(null);
  const [denah, setDenah] = useState<Denah | null>(null);
  const [siap, setSiap] = useState<number | null>(null);
  const [gelap, setGelap] = useState(false);
  const [gagal, setGagal] = useState(false);
  const [panel, setPanel] = useState<"absen" | "iot" | "kerja">("absen");
  const [buka17, setBuka17] = useState(false);
  const fokus = useIoT((s) => s.fokus);
  const dipilih = useAbsensi((s) => s.dipilih);

  useEffect(() => dengarkanPortal(), []);
  useEffect(() => {
    if (dipilih && panel !== "absen") setPanel("absen");
  }, [dipilih]);
  useEffect(() => {
    if (fokus && denah && siap === fokus.lantai) denah.fokusTitik(fokus.x, fokus.z);
  }, [fokus, denah, siap]);

  useEffect(() => {
    const tenang = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let d: Denah;
    try {
      d = new Denah(kanvas.current!, tenang);
    } catch {
      setGagal(true);
      return;
    }
    d.saatBangun = setSiap;
    d.saatGelap = setGelap;

    const ukur = () => {
      if (!adegan.current) return;
      const a = adegan.current.getBoundingClientRect();
      const b = { kiri: 0, kanan: 0, atas: 0, bawah: 0 };
      const ponsel = a.width < 768;
      document.querySelectorAll<HTMLElement>("[data-tutup]").forEach((el) => {
        if (el.dataset.tutup === "atas" && !ponsel) return;
        const r = el.getBoundingClientRect();
        if (r.bottom <= a.top + 1 || r.top >= a.bottom - 1 || !r.width) return;
        const melintang = r.width > a.width * 0.6;
        const sisi = melintang ? (r.top > a.top + a.height / 2 ? "bawah" : "atas") : el.dataset.tutup;
        if (sisi === "kiri") b.kiri = Math.max(b.kiri, r.right - a.left);
        if (sisi === "kanan") b.kanan = Math.max(b.kanan, a.right - r.left);
        if (sisi === "atas") b.atas = Math.max(b.atas, r.bottom - a.top);
        if (sisi === "bawah") b.bawah = Math.max(b.bawah, a.bottom - r.top);
      });
      d.aturBingkai(b);
    };
    ukur();
    const ro = new ResizeObserver(ukur);
    ro.observe(document.documentElement);
    setDenah(d);

    const mulai = window.setTimeout(() => {
      const s = useAbsensi.getState();
      if (!tenang && s.mode === "simulasi") s.putar(true);
    }, 5200);
    const batal = useAbsensi.subscribe((s, lalu) => {
      if (s.berjalan !== lalu.berjalan || s.sekarang !== lalu.sekarang) window.clearTimeout(mulai);
    });
    return () => {
      window.clearTimeout(mulai);
      batal();
      ro.disconnect();
      setDenah(null);
      d.buang();
    };
  }, []);

  return (
    <div className="aplikasi" data-gelap={gelap || undefined}>
      <main ref={adegan} className="adegan">
        <div ref={kanvas} className="absolute inset-0" />
        {gagal && (
          <p className="absolute inset-x-0 top-1/3 mx-auto max-w-sm px-6 text-center text-[15px] leading-relaxed">
            Denah 3D butuh WebGL, dan peramban ini tidak menyediakannya. Absen lewat kartu dan daftar tetap berfungsi.
          </p>
        )}
        {denah && siap !== null && <LapisanLabel denah={denah} lantai={siap} absensi={panel === "absen"} />}
        <div className="kiri">
          <>
          <Pasar />
          <Judul buka17={() => setBuka17(true)} />
        </>
          <PanelLift />
        </div>
        <div className="kamera kertas" role="group" aria-label="Kamera">
          <button type="button" aria-label="Perkecil" onClick={() => denah?.zoom(1.35)}>
            <Minus size={17} aria-hidden />
          </button>
          <button type="button" aria-label="Perbesar" onClick={() => denah?.zoom(0.74)}>
            <Plus size={17} aria-hidden />
          </button>
          <button type="button" onClick={() => denah?.semua()}>
            <Maximize size={15} aria-hidden /> <span>Seluruh lantai</span>
          </button>
          <button type="button" onClick={() => denah?.atas()}>
            <IkonDenah size={15} aria-hidden /> <span>Dari atas</span>
          </button>
          <button type="button" onClick={() => setBuka17(true)} title="Buka 17 Modul Sistem Kerja Kantor">
            <LayoutGrid size={15} aria-hidden /> <span>17 Modul</span>
          </button>
        </div>
        <PanelRuang bukaPusat={() => setPanel("kerja")} />
      </main>
      <BilahWaktu />
      <aside ref={samping} className="samping" data-tutup="kanan">
        <nav className="mode-panel kertas" aria-label="Panel utama">
          <button type="button" aria-current={panel === "absen" || undefined} onClick={() => setPanel("absen")}><IdCard size={15} /> Absensi</button>
          <button type="button" aria-current={panel === "iot" || undefined} onClick={() => setPanel("iot")}><Radio size={15} /> IoT</button>
          <button type="button" aria-current={panel === "kerja" || undefined} onClick={() => setPanel("kerja")}><BriefcaseBusiness size={15} /> Kerja</button>
        </nav>
        <div hidden={panel !== "absen"} className="absen-panel">
          <KartuAbsen />
          <AksiAnggota />
          <DaftarHadir
            saatRuang={(k) => useIoT.getState().fokusRuang(useAbsensi.getState().lantai, k)}
            saatPilih={() => { if (window.matchMedia("(max-width: 767px)").matches) samping.current?.scrollIntoView({ block: "start" }); }}
          />
        </div>
        {panel === "iot" && <OperasiIoT />}
        {panel === "kerja" && <PusatKerja />}
      </aside>
      <FormKerja />
      <StatusKerja />
      {buka17 && <SesiKantor17 tutup={() => setBuka17(false)} />}
    </div>
  );
}
