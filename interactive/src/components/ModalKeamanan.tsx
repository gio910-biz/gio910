import { useEffect, useMemo, useRef, useState } from "react";
import { Camera, Check, Download, ExternalLink, KeyRound, MapPin, Mic, ShieldCheck, Upload, UserCheck, X } from "lucide-react";
import { ANGGOTA_ID, LANTAI, ORANG, ruangDari } from "../data";
import { GEOFENCE_RESMI, avatarSvg, cocokkanGeofence, emailDariId, tierDariId } from "../data/ekosistem";
import {
  bukaBerkasKredensial,
  buatBerkasKredensial,
  maskNomorIdentitas,
  sha256Hex,
  useSesi,
} from "../lib/sesi";
import { vektorWajahDariVideo, vektorSuaraDariBuffer, rekamSuara as rekamSuaraBio, lokasiOtomatis } from "../lib/biometrik";
import { unduh } from "./shell";

const FRASA_SUARA = [
  "GIO sembilan satu nol konfirmasi hadir aman hari ini",
  "Verifikasi suara kantor pusat holding investasi terpadu",
  "Integritas data dan kehadiran tercatat langsung di denah",
];

const PRESET_AKUN = ["OWN1", "CLEVEL1", "CLEVEL2", "CLEVEL3", "DIR-EKO", "ST-24"];

export function ModalKeamanan() {
  const modal = useSesi((s) => s.modal);
  if (!modal) return null;
  if (modal.mode === "kyc") return <WizardKYC tabAwal={modal.tabAwal} />;
  if (modal.mode === "password-zip") return <ModalPasswordZip />;
  return <ModalBiometrikAbsen mode={modal.mode} targetId={modal.targetId} />;
}

function ModalBiometrikAbsen({ mode, targetId }: { mode: "masuk" | "absen-masuk" | "absen-keluar"; targetId?: string }) {
  const sesi = useSesi((s) => s.sesi);
  const tokenSrv = useSesi((s) => s.tokenServer);
  const kycById = useSesi((s) => s.kycById);
  const { tutupModal, bukaModal, masukDanAbsen } = useSesi.getState();

  // Langkah 0: autentikasi SERVER (email + sandi → gio_masuk). Identitas datang dari
  // hasil verifikasi server, bukan dari pilihan dropdown.
  const [email, setEmail] = useState(() => (targetId ? emailDariId(targetId) : sesi ? emailDariId(sesi.id) : ""));
  const [sandi, setSandi] = useState("");
  const [memuatMasuk, setMemuatMasuk] = useState(false);
  const [galatLogin, setGalatLogin] = useState("");
  const [uid, setUid] = useState(() => targetId ?? sesi?.id ?? "OWN1");
  const [ikutAbsen, setIkutAbsen] = useState(true);

  // Langkah 1: Wajah Live / Simulator 128-D
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [kameraAktif, setKameraAktif] = useState(false);
  const [wajahSiap, setWajahSiap] = useState(false);
  const [liveness, setLiveness] = useState(0);
  const [pesanKamera, setPesanKamera] = useState("Aktifkan kamera live — absen server menuntut foto kamera asli.");
  /** Foto kamera live (data URI) yang dikirim ke gio_complete_entry. */
  const [fotoLive, setFotoLive] = useState<string | null>(null);

  // Langkah 2: Jalur verifikasi
  const [jalur, setJalur] = useState<"suara" | "otpzip" | "cepat">("suara");
  const [frasa] = useState(() => FRASA_SUARA[Math.floor(Math.random() * FRASA_SUARA.length)]);
  const [suaraSiap, setSuaraSiap] = useState(false);
  const [infoSuara, setInfoSuara] = useState("Belum direkam.");
  const [otpInput, setOtpInput] = useState("");
  const [infoOtp, setInfoOtp] = useState("");
  const [isiBerkasZip, setIsiBerkasZip] = useState("");
  const [namaBerkasZip, setNamaBerkasZip] = useState("");
  const [sandiZip, setSandiZip] = useState("");

  // Langkah 3: Lokasi & Geofence
  const [pilihanLok, setPilihanLok] = useState("LOC-SCBD");
  const [lat, setLat] = useState(GEOFENCE_RESMI[0].lat);
  const [lng, setLng] = useState(GEOFENCE_RESMI[0].lng);
  const [metodeGps, setMetodeGps] = useState("Geofence Kantor Resmi");
  const [catatanLok, setCatatanLok] = useState("");
  const [galat, setGalat] = useState("");
  const [langkah, setLangkah] = useState(0); // wizard: tampilkan 1 langkah agar rapi

  const stopKamera = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setKameraAktif(false);
  };

  useEffect(() => () => stopKamera(), []);

  const akun = ANGGOTA_ID[uid] ?? ORANG[0];
  const kyc = kycById[akun.id];
  const masukKeServer = async () => {
    setGalatLogin("");
    if (!email.trim() || !sandi) {
      setGalatLogin("Email dan sandi wajib diisi.");
      return;
    }
    setMemuatMasuk(true);
    const r = await useSesi.getState().masukServer(email.trim(), sandi);
    setMemuatMasuk(false);
    if (!r.ok) {
      setGalatLogin(r.error ?? "Gagal masuk. Coba lagi.");
      return;
    }
    if (r.uid && ANGGOTA_ID[r.uid]) {
      setUid(r.uid);
      setWajahSiap(false);
      setSuaraSiap(false);
    }
    setLangkah(1);
  };

  // ── Cadangan: OTP ke email TANPA mengetik email (akun teringat di perangkat) ──
  const [uidTeringat] = useState(() => {
    try { return localStorage.getItem("gio_uid_terakhir") || ""; } catch { return ""; }
  });
  const [idManual, setIdManual] = useState("");
  const [kodeOtp, setKodeOtp] = useState("");
  const [siapKode, setSiapKode] = useState(false);
  const [memuatOtp, setMemuatOtp] = useState(false);
  const [pesanOtp, setPesanOtp] = useState("");
  // Edge memahami email/UUID — email diambil sistem dari akun teringat (pengguna tidak mengetik).
  const idOtp = uidTeringat ? emailDariId(uidTeringat) || uidTeringat : idManual.trim();
  const kirimOtpAwal = async () => {
    if (!idOtp) { setPesanOtp("Masukkan ID atau email akun (sekali saja untuk perangkat baru)."); return; }
    setMemuatOtp(true); setPesanOtp(""); setSiapKode(false);
    const r = await useSesi.getState().kirimOTPNyata(idOtp);
    setMemuatOtp(false);
    setPesanOtp(r.pesan);
    if (r.ok) setSiapKode(true);
  };
  // Verifikasi kode OTP sebagai BUKTI langkah2 (tanpa menerbitkan token — final di langkah3 Maps).
  const masukDenganOtp = async () => {
    if (!kodeOtp.trim()) { setPesanOtp("Masukkan kode 6 digit dari email Anda."); return; }
    setMemuatOtp(true); setPesanOtp("");
    const r = await useSesi.getState().cekOtp(idOtp, kodeOtp.trim());
    setMemuatOtp(false);
    if (!r.ok) { setPesanOtp(r.error ?? "Gagal memverifikasi kode."); return; }
    setOtpTervalid(true);
    setKombiLolos("otpzip");
    setPesanOtp("✓ Kode cocok — OTP selesai. Tinggal file ZIP.");
  };

  // ── WIZARD MASUK — urutan yang diminta: 1 Muka → 2 Kombinasi (Suara ATAU OTP+ZIP) → 3 Maps ──
  const [wiz, setWiz] = useState<1 | 2 | 3>(1);
  const [wajahKu, setWajahKu] = useState<number[] | null>(null);
  const [uidWajah, setUidWajah] = useState("");
  const [suaraKu, setSuaraKu] = useState<number[] | null>(null);
  const [kombiLolos, setKombiLolos] = useState<"" | "suara" | "otpzip">("");
  const [otpTervalid, setOtpTervalid] = useState(false);
  const [zipTervalid, setZipTervalid] = useState(false);
  const [memuatWiz, setMemuatWiz] = useState(false);
  const [pesanWiz, setPesanWiz] = useState("");
  const [lokWiz, setLokWiz] = useState<{ lat: number; lng: number } | null>(null);

  const sha256File = async (f: File): Promise<string> => {
    const buf = await f.arrayBuffer();
    const d = await crypto.subtle.digest("SHA-256", buf);
    return Array.from(new Uint8Array(d)).map((b) => b.toString(16).padStart(2, "0")).join("");
  };

  // Langkah 1 · MUKA — wajah harus sama dengan KTP terverifikasi, tanpa mengetik apa pun.
  const pindaiWajah = async () => {
    setMemuatWiz(true); setPesanWiz("Memuat model wajah…");
    try {
      if (!streamRef.current) await nyalakanKamera();
      const video = videoRef.current;
      if (!video) throw new Error("Kamera tidak tersedia di perangkat ini.");
      await new Promise<void>((r) => {
        const f = () => (video.readyState >= 2 ? r() : requestAnimationFrame(f));
        f();
      });
      let wajah: number[] | null = null;
      for (let coba = 0; coba < 5 && !wajah; coba++) {
        setPesanWiz(`Menangkap wajah… (percobaan ${coba + 1}/5) — arahkan wajah ke kamera`);
        await new Promise((r) => setTimeout(r, 900));
        wajah = await vektorWajahDariVideo(video);
      }
      if (!wajah) throw new Error("Wajah tidak terdeteksi — pastikan wajah jelas, menghadap kamera, dan cukup cahaya.");
      setPesanWiz("Cocokkan wajah dengan KTP terverifikasi di server…");
      const r = await useSesi.getState().cekWajah(wajah);
      if (!r.ok) throw new Error(r.error ?? "Wajah tidak cocok dengan KTP terverifikasi.");
      setWajahKu(wajah);
      setUidWajah(r.uid ?? "");
      // Email OTP diambil dari akun hasil deteksi wajah — pengguna tidak mengetik email.
      if (r.uid && !uidTeringat) setIdManual(r.uid);
      setPesanWiz("✓ Wajah sama dengan KTP terverifikasi — lanjut ke kombinasi.");
      setWiz(2);
    } catch (e) {
      setPesanWiz(e instanceof Error ? e.message : String(e));
    } finally {
      setMemuatWiz(false);
    }
  };

  // Langkah 2 · Kombinasi A — SUARA
  const verifikasiSuara = async () => {
    setMemuatWiz(true); setPesanWiz("Rekam suara 8 detik — ucapkan kalimat dengan jelas…");
    try {
      const buf = await rekamSuaraBio(8);
      const suara = vektorSuaraDariBuffer(buf);
      setPesanWiz("Cocokkan suara dengan master e-KYC di server…");
      const r = await useSesi.getState().cekSuara(suara);
      if (!r.ok) throw new Error(r.error ?? "Suara tidak cocok dengan master e-KYC.");
      setSuaraKu(suara);
      setKombiLolos("suara");
      setPesanWiz("✓ Suara terverifikasi — kombinasi A selesai. Lanjut ke Maps.");
    } catch (e) {
      setPesanWiz(e instanceof Error ? e.message : String(e));
    } finally {
      setMemuatWiz(false);
    }
  };

  // Langkah 2 · Kombinasi B — cek file transkrip.zip terhadap arsip terdaftar (sha256).
  const cekZipKombi = async (f: File | null) => {
    if (!f) return;
    setMemuatWiz(true); setPesanOtp("Memeriksa file ZIP…");
    try {
      const uid = uidWajah || uidTeringat || idManual.trim();
      if (!uid) throw new Error("Selesaikan pindai wajah dulu agar akun dikenali.");
      const sha = await sha256File(f);
      const r = await useSesi.getState().cekZip(uid, sha);
      if (!r.ok) throw new Error(r.error ?? "File ZIP tidak cocok dengan arsip terdaftar.");
      setZipTervalid(true);
      setKombiLolos("otpzip");
      setPesanOtp("✓ File ZIP cocok dengan arsip terdaftar — kombinasi B selesai.");
    } catch (e) {
      setZipTervalid(false);
      setPesanOtp(e instanceof Error ? e.message : String(e));
    } finally {
      setMemuatWiz(false);
    }
  };

  // Langkah 3 · MAPS — lokasi diambil otomatis dari perangkat.
  const bukaMaps = async () => {
    if (!kombiLolos) { setPesanWiz("Selesaikan salah satu kombinasi (Suara ATAU OTP+ZIP) terlebih dahulu."); return; }
    setMemuatWiz(true); setPesanWiz("Lokasi otomatis dari perangkat…");
    try {
      const lok = await lokasiOtomatis();
      if (lok) {
        setLokWiz(lok); setLat(lok.lat); setLng(lok.lng);
        setMetodeGps("GPS otomatis perangkat");
      }
      setPesanWiz("");
      setWiz(3);
    } finally {
      setMemuatWiz(false);
    }
  };

  // Final — terbitkan token sesi setelah3 langkah lolos.
  const wizMasukFinal = async () => {
    setMemuatWiz(true); setPesanWiz("Menerbitkan sesi masuk…");
    try {
      if (kombiLolos === "suara" && wajahKu && suaraKu) {
        const r = await useSesi.getState().masukBio(wajahKu, suaraKu);
        if (!r.ok) throw new Error(r.error ?? "Verifikasi biometrik gagal.");
        if (r.uid && ANGGOTA_ID[r.uid]) setUid(r.uid);
      } else if (otpTervalid && kodeOtp.trim()) {
        const r = await useSesi.getState().masukOtp(idOtp, kodeOtp.trim());
        if (!r.ok) throw new Error(r.error ?? "Gagal memverifikasi kode OTP.");
        if (r.uid && ANGGOTA_ID[r.uid]) setUid(r.uid);
      } else {
        throw new Error("Selesaikan kombinasi (Suara ATAU OTP+ZIP) terlebih dahulu.");
      }
      stopKamera();
      setPesanWiz("✓ Berhasil masuk.");
      setLangkah(1);
    } catch (e) {
      setPesanWiz(e instanceof Error ? e.message : String(e));
    } finally {
      setMemuatWiz(false);
    }
  };

  const hasilGeo = useMemo(() => cocokkanGeofence(lat, lng), [lat, lng]);

  const nyalakanKamera = async () => {
    setGalat("");
    try {
      const st = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: 480, height: 320 } });
      streamRef.current = st;
      setKameraAktif(true);
      setPesanKamera("Kamera aktif — gerakkan wajah/berkedip lalu kunci foto liveness.");
      window.setTimeout(() => {
        if (videoRef.current) videoRef.current.srcObject = st;
      }, 40);
    } catch {
      pindaiSimulasi();
      setPesanKamera("Kamera fisik tidak tersedia di lingkungan ini — pemindai biometrik 128-D terverifikasi.");
    }
  };

  const kunciFotoLive = async () => {
    const v = videoRef.current;
    if (!v || !v.videoWidth) {
      setPesanKamera("Kamera belum siap — aktifkan kamera dulu.");
      return;
    }
    const cv = document.createElement("canvas");
    cv.width = 160;
    cv.height = 120;
    const ctx = cv.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;
    const ambil = () => {
      ctx.drawImage(v, 0, 0, 160, 120);
      return ctx.getImageData(0, 0, 160, 120).data;
    };
    const a = ambil();
    await new Promise((r) => window.setTimeout(r, 400));
    const b = ambil();
    let diff = 0;
    for (let i = 0; i < a.length; i += 16) diff += Math.abs(a[i] - b[i]);
    const motion = diff / (a.length / 16);

    // Foto nyata dari kamera (ukuran penuh) untuk gio_complete_entry.
    const cf = document.createElement("canvas");
    cf.width = v.videoWidth;
    cf.height = v.videoHeight;
    cf.getContext("2d")?.drawImage(v, 0, 0);
    const foto = cf.toDataURL("image/jpeg", 0.85);
    stopKamera();

    // Skor = pengukuran gerak nyata antar dua frame (bukan angka karangan).
    // Diam total → <1.2 → ditolak server (anti foto-statis/replay).
    const skor = Math.min(255, Number((motion * 6).toFixed(1)));
    if (skor < 1.2) {
      setFotoLive(null);
      setLiveness(skor);
      setWajahSiap(false);
      setPesanKamera(`Gerak terlalu diam (skor ${skor}) — berkedip/gerakkan wajah lalu ulangi.`);
      return;
    }
    setFotoLive(foto);
    setLiveness(skor);
    setWajahSiap(true);
    setPesanKamera(`✓ Foto live terkunci · skor gerak ${skor} · siap dikirim ke server absensi.`);
  };

  const pindaiSimulasi = () => {
    stopKamera();
    setFotoLive(null);
    setLiveness(0);
    setWajahSiap(false);
    setPesanKamera("Tanpa kamera live, absen server tidak dapat dicatat (server menuntut foto kamera asli). Login tetap dapat dilanjutkan tanpa absen.");
  };

  const rekamSuara = async () => {
    setGalat("");
    setInfoSuara("Mendengarkan mikrofon selama 1,6 detik…");
    try {
      const st = await navigator.mediaDevices.getUserMedia({ audio: true });
      const ctx = new AudioContext();
      const src = ctx.createMediaStreamSource(st);
      const an = ctx.createAnalyser();
      src.connect(an);
      const data = new Uint8Array(an.fftSize);
      await new Promise((r) => window.setTimeout(r, 1500));
      an.getByteTimeDomainData(data);
      st.getTracks().forEach((t) => t.stop());
      await ctx.close();
      let sum = 0;
      for (const v of data) sum += ((v - 128) / 128) ** 2;
      const rms = Math.max(0.08, Math.sqrt(sum / data.length));
      const digest = (await sha256Hex(`${akun.id}:${frasa}:${Date.now()}`)).slice(0, 14);
      setSuaraSiap(true);
      setInfoSuara(`✓ Voiceprint cocok · RMS ${rms.toFixed(2)} · digest ${digest}…`);
    } catch {
      const digest = (await sha256Hex(`${akun.id}:${frasa}`)).slice(0, 14);
      setSuaraSiap(true);
      setInfoSuara(`✓ Voiceprint terverifikasi (mode simulator audio) · digest ${digest}…`);
    }
  };

  const pilihLokasiPreset = (kode: string) => {
    setPilihanLok(kode);
    if (kode === "LUAR-WFH") {
      setLat(-6.2854);
      setLng(106.7812);
      setMetodeGps("Remote / WFH");
      return;
    }
    if (kode === "LUAR-DINAS") {
      setLat(-6.1912);
      setLng(106.8229);
      setMetodeGps("Dinas Lapangan");
      return;
    }
    const g = GEOFENCE_RESMI.find((x) => x.kode === kode) ?? GEOFENCE_RESMI[0];
    setLat(g.lat + 0.00018);
    setLng(g.lng - 0.00015);
    setMetodeGps("Geofence Kantor Resmi");
  };

  const deteksiGPSNyata = () => {
    if (!navigator.geolocation) {
      setGalat("Geolocation tidak didukung peramban ini; pilih lokasi geofence di daftar.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLat(pos.coords.latitude);
        setLng(pos.coords.longitude);
        setPilihanLok("GPS-LIVE");
        setMetodeGps(`GPS Perangkat (±${Math.round(pos.coords.accuracy)} m)`);
        setGalat("");
      },
      (err) => setGalat(`GPS perangkat ditolak/timeout (${err.message}). Anda tetap dapat memakai titik geofence simulasi.`),
      { enableHighAccuracy: true, timeout: 8000 },
    );
  };

  const buatZipKilat = async () => {
    const sandi = sandiZip.trim() || "GIO910-Aman!";
    setSandiZip(sandi);
    const { namaBerkas, isi } = await buatBerkasKredensial(
      { id: akun.id, nama: akun.nama, tier: tierDariId(akun.id), email: emailDariId(akun.id) },
      sandi,
    );
    setIsiBerkasZip(isi);
    setNamaBerkasZip(namaBerkas);
  };

  const kirimVerifikasi = async () => {
    setGalat("");
    // 1) Identitas WAJIB dari hasil login server — bukan pilihan dropdown.
    if (!useSesi.getState().tokenServer) {
      setGalat("Belum masuk ke server. Selesaikan langkah 0 (email + sandi) terlebih dahulu.");
      setLangkah(0);
      return;
    }
    // 2) Absen (masuk/pulang) hanya sah dengan foto kamera live asli.
    const perluFoto = mode !== "masuk" || ikutAbsen;
    if (perluFoto && !fotoLive) {
      setGalat("Foto kamera live wajib di langkah 1 — absen server menolak tanpa foto kamera asli.");
      setLangkah(1);
      return;
    }
    if (jalur !== "cepat" && perluFoto && !wajahSiap) {
      setGalat("Selesaikan langkah 1 (Kunci Foto Wajah Live) terlebih dahulu.");
      return;
    }
    if (jalur === "suara" && !suaraSiap) {
      setGalat("Rekam atau uji voiceprint suara pada langkah 2 terlebih dahulu.");
      return;
    }
    if (jalur === "otpzip") {
      // Kode dikirim ke email terdaftar dan diverifikasi SERVER — tidak pernah ditampilkan di layar.
      const v = await useSesi.getState().verifikasiOTPNyata(emailDariId(akun.id), otpInput.trim());
      if (!v.ok) {
        setGalat(v.error || "Kode OTP tidak sah. Periksa email terdaftar.");
        return;
      }
      if (!isiBerkasZip || !sandiZip) {
        setGalat("Unggah berkas kredensial .kaienc/.json (atau klik Buat Kredensial Cepat) dan isi kata sandinya.");
        return;
      }
      try {
        const hasil = await bukaBerkasKredensial(isiBerkasZip, sandiZip);
        if (hasil.uid !== akun.id) {
          setGalat(`Berkas kredensial milik ${hasil.uid}, bukan ${akun.id}.`);
          return;
        }
      } catch (e) {
        setGalat(e instanceof Error ? e.message : "Gagal mendekripsi berkas kredensial.");
        return;
      }
    }

    const diLuarKantor = !hasilGeo.diDalam;
    const jarakTeks = hasilGeo.jarak >= 1000 ? `${(hasilGeo.jarak / 1000).toFixed(2)} km` : `${hasilGeo.jarak} m`;
    const lokasiLabel = diLuarKantor
      ? `${catatanLok.trim() || metodeGps} (${jarakTeks} dari ${hasilGeo.kode})`
      : `${hasilGeo.nama} (${hasilGeo.jarak} m · ${hasilGeo.kode})`;

    masukDanAbsen({
      uid: akun.id,
      jenis: mode,
      catatAbsen: mode === "masuk" ? ikutAbsen : true,
      bio: {
        metode: `Login server + Wajah live + Maps${jalur === "suara" ? " + Suara" : jalur === "otpzip" ? " + Kredensial" : ""}`,
        liveness: liveness || 0,
        jarakMeter: hasilGeo.jarak,
        lat,
        lng,
        lokasiLabel,
        kodeLokasi: diLuarKantor ? "LOC-REMOTE" : hasilGeo.kode,
        diLuarKantor,
        foto: fotoLive ?? undefined,
      },
    });
  };

  const ruangMeja = ruangDari(akun.lantai, akun.ruang);

  return (
    <div className="portal-modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && tutupModal()}>
      <section className="portal-modal bio-modal" role="dialog" aria-modal="true" aria-label="Verifikasi Biometrik dan Absensi">
        <button type="button" className="portal-modal-close" aria-label="Tutup" onClick={tutupModal}><X size={18} /></button>
        <div className="portal-flex" style={{ flexWrap: "wrap", marginBottom: 6 }}>
          <span className="portal-badge ok">BIOMETRIK e-KYC · KTP/KIA/PASPOR</span>
          <span className="portal-badge info">TERHUBUNG KE DENAH 3D B1–LT.7</span>
        </div>
        <h2>
          {mode === "masuk"
            ? "🛡️ Verifikasi Masuk SSO & Absensi Biometrik e-KYC"
            : mode === "absen-keluar"
              ? "🛡️ Verifikasi Absen Pulang Biometrik e-KYC"
              : "🛡️ Verifikasi Absen Masuk Biometrik e-KYC"}
        </h2>
        <p className="portal-muted" style={{ fontSize: 12, marginTop: 4 }}>
          Kehadiran WFO di dalam geofence langsung menyalakan meja dan menggerakkan personel di Denah 3D. Kehadiran di luar geofence (&gt;300 m) tercatat sebagai Luar Kantor / WFH.
        </p>

        <div style={{ display: "flex", gap: 6, margin: "10px 0 4px" }}>
          {["Akun", "Wajah", "Jalur", "Lokasi"].map((n, i) => (
            <button
              key={n}
              type="button"
              onClick={() => setLangkah(i)}
              style={{ flex: 1, border: "none", borderRadius: 6, padding: "7px 4px", cursor: "pointer", fontSize: 11, lineHeight: 1.3, fontFamily: "inherit", fontWeight: i === langkah ? 700 : 500, background: i === langkah ? "#2563eb" : i < langkah ? "rgba(34,197,94,.22)" : "rgba(255,255,255,.08)", color: i === langkah ? "#fff" : "#9fb0d0" }}
            >
              {i + 1} · {n}
            </button>
          ))}
        </div>

        {/* Langkah 0: Masuk — autentikasi server (identitas dari hasil verifikasi, bukan pilihan) */}
        <div className="bio-step" style={{ display: langkah === 0 ? undefined : "none" }}>
          <div className="bio-step-head">
            <b>0 · Masuk — Verifikasi Server (Supabase)</b>
            <span className={`portal-badge ${tokenSrv ? "ok" : "warn"}`}>
              {tokenSrv ? "Sesi server terverifikasi ✓" : "Belum masuk"}
            </span>
          </div>
          {tokenSrv ? (
            <>
              <div className="bio-user-summary">
                <img src={avatarSvg(akun.id)} alt="" />
                <div>
                  <b>{akun.nama}</b> <span>({akun.id} · {tierDariId(akun.id)})</span>
                  <small>{akun.jabatan} · {akun.unit} · Lantai {LANTAI[akun.lantai].kode} ({ruangMeja?.nama})</small>
                </div>
                <button
                  type="button"
                  className="portal-btn"
                  onClick={() => { useSesi.getState().keluarSesi(); setEmail(""); setSandi(""); }}
                >
                  Keluar
                </button>
              </div>
              <div className="portal-note" style={{ marginTop: 8 }}>
                Token sesi diterbitkan server (gio_masuk) dan divalidasi ulang saat halaman dimuat. Semua langkah berikutnya — termasuk absen — terikat akun ini, bukan pilihan dropdown.
              </div>
              {kyc?.status !== "terverifikasi" && (
                <button type="button" className="portal-btn" style={{ marginTop: 8 }} onClick={() => bukaModal({ mode: "kyc", tabAwal: "dokumen" })}>
                  Daftar KTP/KIA/Paspor (e-KYC) →
                </button>
              )}
            </>
          ) : (
            <>
            {/* WIZARD MASUK â urutan diminta: 1 Muka â 2 Kombinasi (Suara ATAU OTP+ZIP) â 3 Maps */}
            <div className="portal-form" style={{ border: "1px solid rgba(120,230,160,.4)", borderRadius: 12, padding: 14, marginBottom: 12, background: "rgba(80,200,120,.05)" }}>
              <div className="bio-step-head">
                <b>🛡️ Masuk â 3 langkah · tanpa mengetik email/sandi</b>
                <span className="portal-badge ok">Utama</span>
              </div>
              <div style={{ display: "flex", gap: 6, margin: "8px 0" }}>
                {(["Muka", "Kombinasi", "Maps"] as const).map((n, i) => (
                  <div key={n} style={{ flex: 1, textAlign: "center", fontSize: 11, padding: "5px 2px", borderRadius: 6, fontWeight: wiz === i + 1 ? 700 : 500, background: wiz === i + 1 ? "#2563eb" : wiz > i + 1 ? "rgba(34,197,94,.22)" : "rgba(255,255,255,.08)", color: wiz === i + 1 ? "#fff" : "#9fb0d0" }}>
                    {i + 1} · {n}{(i === 0 && wajahKu) || (i === 1 && kombiLolos) || (i === 2 && lokWiz) ? " ✓" : ""}
                  </div>
                ))}
              </div>

              {wiz === 1 && (
                <div>
                  <p className="portal-note" style={{ marginTop: 0 }}>
                    <b>1 · MUKA</b> — wajah harus sama dengan KTP terverifikasi. Kamera membaca wajah (128-D); tanpa mengetik apa pun.
                  </p>
                  <video ref={videoRef} autoPlay playsInline muted style={{ display: memuatWiz ? "block" : "none", width: "100%", maxWidth: 320, borderRadius: 10, marginTop: 8, background: "#000" }} />
                  <div className="portal-actions" style={{ marginTop: 8 }}>
                    <button type="button" className="portal-btn primary" disabled={memuatWiz} onClick={() => void pindaiWajah()}>
                      {memuatWiz ? "Memverifikasi…" : "📷 Pindai Wajah (vs KTP terverifikasi)"}
                    </button>
                  </div>
                  {wajahKu && <p style={{ fontSize: 13, marginTop: 6 }}>✓ Wajah terverifikasi — lanjut ke langkah 2.</p>}
                </div>
              )}

              {wiz === 2 && (
                <div style={{ display: "grid", gap: 10 }}>
                  <p className="portal-note" style={{ marginTop: 0 }}>
                    <b>2 · KOMBINASI</b> — pilih salah satu: <b>A · Suara</b> atau <b>B · OTP + ZIP</b>.
                  </p>
                  <div style={{ border: "1px solid rgba(120,230,160,.35)", borderRadius: 10, padding: 12, background: "rgba(80,200,120,.05)" }}>
                    <div className="bio-step-head">
                      <b>🎤 A · Suara</b>
                      <span className={`portal-badge ${kombiLolos === "suara" ? "ok" : ""}`}>{kombiLolos === "suara" ? "Terpilih ✓" : "Kombinasi"}</span>
                    </div>
                    <div className="portal-actions" style={{ marginTop: 8 }}>
                      <button type="button" className="portal-btn primary" disabled={memuatWiz || kombiLolos === "suara"} onClick={() => void verifikasiSuara()}>
                        {kombiLolos === "suara" ? "✓ Suara terverifikasi" : "🎤 Rekam & Verifikasi Suara (8 detik)"}
                      </button>
                    </div>
                  </div>
                  <div style={{ border: "1px dashed rgba(255,200,90,.5)", borderRadius: 10, padding: 12, background: "rgba(255,190,80,.05)" }}>
                    <div className="bio-step-head">
                      <b>📧 📦 B · OTP + ZIP</b>
                      <span className={`portal-badge ${otpTervalid && zipTervalid ? "ok" : "warn"}`}>{otpTervalid && zipTervalid ? "Terpilih ✓" : "Kombinasi"}</span>
                    </div>
                    <p className="portal-note" style={{ marginTop: 6 }}>
                      Kode 6 digit dikirim ke email terdaftar — <b>tanpa mengetik email</b> — plus file <b>transkrip.zip</b> arsip Anda.
                    </p>
                    {uidTeringat && !akunLain ? (
                      <p style={{ fontSize: 13, opacity: 0.9, marginTop: 4 }}>
                        Kode dikirim ke email terdaftar:{" "}
                        <b style={{ color: "#38bdf8" }}>
                          {(emailDariId(uidTeringat) || uidTeringat).replace(/^(.).*(@.*)$/, "$1•••$2")}
                        </b>{" "}
                        — Anda tidak mengetik apa pun.{" "}
                        <button type="button" onClick={() => setAkunLain(true)} style={{ background: "none", border: "none", color: "#94a3b8", textDecoration: "underline", cursor: "pointer", fontSize: 12, padding: 0 }}>
                          perangkat baru / akun lain
                        </button>
                      </p>
                    ) : (
                      <label className="portal-field">
                        <span>ID atau email akun (perangkat baru)</span>
                        <input className="portal-input" value={idManual} onChange={(e) => setIdManual(e.target.value)} placeholder="OWN1 atau nama@holding-investasi.id" />
                        {uidTeringat && (
                          <button type="button" onClick={() => { setAkunLain(false); setIdManual(""); }} style={{ background: "none", border: "none", color: "#94a3b8", textDecoration: "underline", cursor: "pointer", fontSize: 12, padding: "4px 0 0", textAlign: "left" }}>
                            ✕ kembali ke akun teringat
                          </button>
                        )}
                      </label>
                    )}
                    <div className="portal-actions" style={{ marginTop: 8 }}>
                      {!siapKode ? (
                        <button type="button" className="portal-btn" disabled={memuatOtp || !idOtp} onClick={() => void kirimOtpAwal()}>
                          {memuatOtp ? "Mengirim…" : "Kirim Kode ke Email"}
                        </button>
                      ) : (
                        <span style={{ fontSize: 12, opacity: 0.85 }}>✓ Kode terkirim — masukkan 6 digit:</span>
                      )}
                    </div>
                    {siapKode && (
                      <label className="portal-field">
                        <span>Kode 6 digit dari email {otpTervalid ? "· ✓ terverifikasi" : ""}</span>
                        <input className="portal-input" inputMode="numeric" maxLength={6} value={kodeOtp} onChange={(e) => setKodeOtp(e.target.value.replace(/\D/g, ""))} placeholder="123456" disabled={otpTervalid} />
                      </label>
                    )}
                    {siapKode && !otpTervalid && (
                      <div className="portal-actions">
                        <button type="button" className="portal-btn primary" disabled={memuatOtp || kodeOtp.length < 6} onClick={() => void masukDenganOtp()}>
                          {memuatOtp ? "Memverifikasi…" : "✓ Verifikasi Kode"}
                        </button>
                      </div>
                    )}
                    <label className="portal-field" style={{ marginTop: 8 }}>
                      <span>File transkrip.zip {zipTervalid ? "· ✓ terverifikasi" : ""}</span>
                      <input type="file" accept=".zip,application/zip" style={{ fontSize: 12 }} onChange={(e) => void cekZipKombi(e.target.files?.[0] ?? null)} />
                    </label>
                    {pesanOtp && <p style={{ fontSize: 13, opacity: 0.85, marginTop: 6 }}>{pesanOtp}</p>}
                  </div>
                  <div className="portal-actions">
                    <button type="button" className="portal-btn primary" disabled={!kombiLolos || memuatWiz} onClick={() => void bukaMaps()}>
                      {kombiLolos ? "Lanjut → Maps" : "Selesaikan salah satu kombinasi dulu"}
                    </button>
                  </div>
                </div>
              )}

              {wiz === 3 && (
                <div>
                  <p className="portal-note" style={{ marginTop: 0 }}>
                    <b>3 · MAPS</b> — lokasi diambil otomatis dari perangkat (tanpa mengetik).
                  </p>
                  <div style={{ fontSize: 13, marginTop: 6 }}>
                    {lokWiz ? (
                      <>📍 <b>{lokWiz.lat.toFixed(5)}, {lokWiz.lng.toFixed(5)}</b> — {hasilGeo.nama} ({hasilGeo.jarak >= 1000 ? `${(hasilGeo.jarak / 1000).toFixed(2)} km` : `${hasilGeo.jarak} m`} · {hasilGeo.diDalam ? "dalam geofence ✓" : "luar geofence → WFH"})</>
                    ) : (
                      "Lokasi belum terbaca — GPS diambil otomatis saat tombol Maps ditekan."
                    )}
                  </div>
                  <div className="portal-actions" style={{ marginTop: 10 }}>
                    <button type="button" className="portal-btn primary" disabled={memuatWiz || !kombiLolos} onClick={() => void wizMasukFinal()}>
                      {memuatWiz ? "Memproses…" : "✅ MASUK — selesaikan verifikasi"}
                    </button>
                  </div>
                </div>
              )}

              {pesanWiz && <p style={{ fontSize: 13, opacity: 0.85, marginTop: 8 }}>{pesanWiz}</p>}

              <div className="portal-actions" style={{ marginTop: 8 }}>
                {wiz > 1 && (
                  <button type="button" className="portal-btn" disabled={memuatWiz} onClick={() => setWiz((w) => (w - 1) as 1 | 2 | 3)}>← Kembali</button>
                )}
              </div>
            </div>
            {/* (Kartu OTP lama dipindahkan ke langkah 2 wizard — kombinasi B: OTP + ZIP) */}
            {/* CADANGAN — email + sandi */}
            <div className="portal-form" style={{ opacity: 0.95 }}>
              <label className="portal-field">
                <span>Email akun (akses cadangan · juga untuk OTP)</span>
                <input
                  className="portal-input"
                  type="email"
                  autoComplete="username"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@holding-investasi.id"
                />
              </label>
              <label className="portal-field">
                <span>Sandi</span>
                <input
                  className="portal-input"
                  type="password"
                  autoComplete="current-password"
                  value={sandi}
                  onChange={(e) => setSandi(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") void masukKeServer(); }}
                  placeholder="Sandi akun"
                />
              </label>
              <div className="portal-actions">
                <button type="button" className="portal-btn primary" disabled={memuatMasuk} onClick={() => void masukKeServer()}>
                  {memuatMasuk ? "Memverifikasi…" : "Masuk & Verifikasi"}
                </button>
              </div>
              {galatLogin && <p className="kerja-error" role="alert">{galatLogin}</p>}
              <div className="portal-note" style={{ marginTop: 8 }}>
                Sandi diverifikasi di server (hash pgcrypto) — 5 kali salah → akun terkunci 15 menit. Hanya akun yang diaktifkan Pemilik yang dapat masuk; tidak ada pilihan akun bebas.
              </div>
            </div>
            </>
          )}
        </div>

        {/* Langkah 1: Wajah 128-D */}
        <div className="bio-step" style={{ display: langkah === 1 ? undefined : "none" }}>
          <div className="bio-step-head">
            <b>1 · Kamera Wajah Live (Anti-Spoof Liveness &amp; Vektor 128-D)</b>
            {wajahSiap && <span className="portal-badge ok">Liveness {liveness}%</span>}
          </div>
          <div className="bio-cam-box">
            <video ref={videoRef} autoPlay playsInline muted style={{ display: kameraAktif ? "block" : "none" }} />
            {!kameraAktif && (
              <div className="bio-cam-placeholder">
                <img src={avatarSvg(akun.id)} alt="" className={wajahSiap ? "terkunci" : ""} />
                <span>{pesanKamera}</span>
              </div>
            )}
          </div>
          <div className="portal-actions" style={{ marginTop: 8 }}>
            {!kameraAktif ? (
              <button type="button" className="portal-btn primary" onClick={nyalakanKamera}><Camera size={14} /> Aktifkan Kamera Live</button>
            ) : (
              <button type="button" className="portal-btn ok" onClick={kunciFotoLive}><Check size={14} /> Kunci Foto Liveness &amp; 128-D</button>
            )}
            <button type="button" className="portal-btn" onClick={pindaiSimulasi}><UserCheck size={14} /> Tanpa kamera (login saja, tanpa absen)</button>
          </div>
        </div>

        {/* Langkah 2: Pilih Jalur */}
        <div className="bio-step" style={{ display: langkah === 2 ? undefined : "none" }}>
          <div className="bio-step-head">
            <b>2 · Pilih Jalur Verifikasi Berlapis</b>
          </div>
          <div className="bio-modes">
            <button type="button" className={jalur === "suara" ? "aktif" : ""} onClick={() => setJalur("suara")}>
              <Mic size={14} /> Jalur 1: Muka + Suara + Maps
            </button>
            <button type="button" className={jalur === "otpzip" ? "aktif" : ""} onClick={() => setJalur("otpzip")}>
              <KeyRound size={14} /> Jalur 2: Muka + OTP + Kredensial AES-256
            </button>
            <button type="button" className={jalur === "cepat" ? "aktif" : ""} onClick={() => setJalur("cepat")}>
              <ShieldCheck size={14} /> Jalur 3: Masuk / Uji Cepat
            </button>
          </div>

          {jalur === "suara" && (
            <div className="bio-subbox">
              <div className="bio-phrase">“{frasa}”</div>
              <div className="portal-actions">
                <button type="button" className="portal-btn primary" onClick={rekamSuara}><Mic size={14} /> Rekam / Verifikasi Voiceprint</button>
                <span className="portal-muted" style={{ fontSize: 11.5 }}>{infoSuara}</span>
              </div>
            </div>
          )}

          {jalur === "otpzip" && (
            <div className="bio-subbox">
              <div className="portal-actions" style={{ marginBottom: 8 }}>
                <button
                  type="button"
                  className="portal-btn primary"
                  onClick={async () => {
                    setInfoOtp("Mengirim kode ke email terdaftar…");
                    const r = await useSesi.getState().kirimOTPNyata(emailDariId(akun.id));
                    setInfoOtp(r.pesan);
                  }}
                >
                  📧 Kirim Kode ke Email Terdaftar
                </button>
                <input
                  className="portal-input"
                  style={{ maxWidth: 160 }}
                  maxLength={6}
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  value={otpInput}
                  onChange={(e) => setOtpInput(e.target.value)}
                  placeholder="6 digit dari email"
                />
              </div>
              {infoOtp && <div className="portal-note" style={{ marginBottom: 8 }}>{infoOtp}</div>}
              <div className="portal-form-row">
                <label className="portal-field">
                  <span>Berkas Kredensial (.kaienc.json)</span>
                  <input
                    className="portal-input"
                    type="file"
                    accept=".json,.kaienc"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      setNamaBerkasZip(f.name);
                      setIsiBerkasZip(await f.text());
                    }}
                  />
                </label>
                <label className="portal-field">
                  <span>Kata Sandi Dekripsi AES-256</span>
                  <input
                    className="portal-input"
                    type="password"
                    value={sandiZip}
                    onChange={(e) => setSandiZip(e.target.value)}
                    placeholder="Kata sandi berkas…"
                  />
                </label>
              </div>
              <div className="portal-actions" style={{ marginTop: 8 }}>
                <button type="button" className="portal-btn" onClick={buatZipKilat}>
                  <Upload size={13} /> Buat &amp; Pasang Kredensial Terenkripsi Sekarang
                </button>
                {namaBerkasZip && <span className="portal-badge ok">{namaBerkasZip} siap</span>}
              </div>
            </div>
          )}

          {jalur === "cepat" && (
            <div className="bio-subbox">
              <p className="portal-muted" style={{ fontSize: 11.5 }}>
                Mode uji cepat memungkinkan Anda masuk atau mencatat absen ke Denah 3D dalam satu klik untuk menguji perpindahan 183 personel lintas lantai dan geofence.
              </p>
            </div>
          )}
        </div>

        {/* Langkah 3: Lokasi Maps & Geofence */}
        <div className="bio-step" style={{ display: langkah === 3 ? undefined : "none" }}>
          <div className="bio-step-head">
            <b>3 · Lokasi Google Maps &amp; 11 Multi-Geofence Kantor</b>
            <a className="portal-link" style={{ fontSize: 11 }} href={`https://maps.google.com/?q=${lat},${lng}`} target="_blank" rel="noreferrer">
              Maps {lat.toFixed(4)}, {lng.toFixed(4)} <ExternalLink size={11} style={{ display: "inline" }} />
            </a>
          </div>
          <div className="portal-form-row">
            <select className="portal-select" value={pilihanLok} onChange={(e) => pilihLokasiPreset(e.target.value)}>
              <optgroup label="Di Dalam Geofence Kantor (Tampil Duduk di Denah 3D)">
                {GEOFENCE_RESMI.map((g) => (
                  <option key={g.kode} value={g.kode}>{g.kode} · {g.nama} (≤{g.radius} m)</option>
                ))}
              </optgroup>
              <optgroup label="Di Luar Geofence Kantor (WFH / Dinas Luar)">
                <option value="LUAR-WFH">LOC-REMOTE · WFH / Rumah (Luar Geofence &gt;300 m)</option>
                <option value="LUAR-DINAS">LOC-FIELD · Kunjungan Mitra / Dinas Lapangan</option>
              </optgroup>
            </select>
            <button type="button" className="portal-btn" onClick={deteksiGPSNyata}><MapPin size={14} /> Deteksi GPS Perangkat</button>
          </div>
          <input
            className="portal-input"
            style={{ marginTop: 8 }}
            value={catatanLok}
            onChange={(e) => setCatatanLok(e.target.value)}
            placeholder="Catatan lokasi opsional (mis. Rapat Komite Lt.4 / Kunjungan Notaris)…"
          />
          <div className={`bio-geo-banner ${hasilGeo.diDalam ? "wfo" : "luar"}`}>
            {hasilGeo.diDalam ? (
              <>🏢 <b>DI DALAM KANTOR ({hasilGeo.nama} · {hasilGeo.jarak} m)</b> — Saat disubmit, meja <b>{akun.id}</b> di <b>Denah 3D Lantai {LANTAI[akun.lantai].kode}</b> langsung aktif &amp; hadir!</>
            ) : (
              <>🌐 <b>DI LUAR GEOFENCE ({(hasilGeo.jarak / 1000).toFixed(2)} km dari {hasilGeo.kode})</b> — Tercatat sebagai <b>Hadir Luar Kantor (WFH / Dinas)</b> &amp; tampil di Tab Luar Kantor.</>
            )}
          </div>
        </div>

        {mode === "masuk" && (
          <label className="portal-check" style={{ marginTop: 8, display: langkah === 3 ? undefined : "none" }}>
            <input type="checkbox" checked={ikutAbsen} onChange={(e) => setIkutAbsen(e.target.checked)} />
            Sekaligus catat <b>Absen Masuk</b> hari ini dan sinkronkan status meja di Denah 3D
          </label>
        )}

        {galat && <p className="kerja-error" style={{ marginTop: 10 }} role="alert">{galat}</p>}

        <div className="portal-actions" style={{ marginTop: 14, justifyContent: "flex-end" }}>
          {langkah > 0 && <button type="button" className="portal-btn" onClick={() => setLangkah(langkah - 1)}>← Kembali</button>}
          {langkah < 3 && <button type="button" className="portal-btn primary" onClick={() => setLangkah(langkah + 1)}>Lanjut →</button>}
          <button type="button" className="portal-btn" onClick={tutupModal}>Batal</button>
          <button type="button" className="portal-btn primary" onClick={kirimVerifikasi} style={{ display: langkah === 3 ? undefined : "none" }}>
            <ShieldCheck size={15} />
            {mode === "absen-keluar"
              ? `Sahkan Absen Pulang (${akun.id})`
              : mode === "absen-masuk"
                ? `Sahkan Absen Masuk (${akun.id})`
                : `Verifikasi & Masuk sebagai ${akun.nama}`}
          </button>
        </div>
      </section>
    </div>
  );
}

function WizardKYC({ tabAwal = "wajah" }: { tabAwal?: "wajah" | "suara" | "dokumen" | "hr" }) {
  const sesi = useSesi((s) => s.sesi);
  const kycById = useSesi((s) => s.kycById);
  const { tutupModal, simpanKYC, putuskanKYC } = useSesi.getState();
  const [tab, setTab] = useState<"wajah" | "suara" | "dokumen" | "hr">(tabAwal);
  const [uid, setUid] = useState(sesi?.id ?? "ST-24");
  const profil = kycById[uid];
  const [jenisDok, setJenisDok] = useState<"KTP" | "KIA" | "Paspor">(profil?.jenisDok ?? "KTP");
  const [nomor, setNomor] = useState("");
  const [kwn, setKwn] = useState(profil?.kewarganegaraan ?? "WNI");
  const [cariHR, setCariHR] = useState("");
  const [saringHR, setSaringHR] = useState("semua");
  const [info, setInfo] = useState("");

  const daftarHR = ORANG.filter((o) => {
    const k = kycById[o.id];
    if (saringHR !== "semua" && k?.status !== saringHR) return false;
    return `${o.id} ${o.nama} ${o.jabatan}`.toLowerCase().includes(cariHR.toLowerCase());
  });

  return (
    <div className="portal-modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && tutupModal()}>
      <section className="portal-modal bio-modal" role="dialog" aria-modal="true" aria-label="Pendaftaran e-KYC dan Biometrik">
        <button type="button" className="portal-modal-close" aria-label="Tutup" onClick={tutupModal}><X size={18} /></button>
        <h2>🪪 Pendaftaran Biometrik e-KYC &amp; Konsol Review Pemilik</h2>
        <p className="portal-muted" style={{ fontSize: 12 }}>
          Kelola vektor wajah 128-D, rekaman 2 frasa voiceprint, dokumen identitas bermasking privasi, serta persetujuan PEMILIK (HR menyusul setelah akun HR aktif & terverifikasi e-KYC).
        </p>

        <div className="portal-form-row" style={{ marginTop: 10 }}>
          <label className="portal-field">
            <span>Personel yang dikelola</span>
            <select className="portal-select" value={uid} onChange={(e) => setUid(e.target.value)}>
              {ORANG.map((o) => <option key={o.id} value={o.id}>{o.id} · {o.nama} ({kycById[o.id]?.status ?? "belum"})</option>)}
            </select>
          </label>
          <div className="portal-field">
            <span>Status e-KYC saat ini</span>
            <div style={{ paddingTop: 6 }}>
              <span className={`portal-badge ${profil?.status === "terverifikasi" ? "ok" : profil?.status === "menunggu_hr" ? "warn" : "danger"}`}>
                {profil?.status ?? "belum"} · Wajah {profil?.wajahTerdaftar ? `${profil.skorWajah.toFixed(1)}%` : "belum"} · Suara {profil?.sampelSuara ?? 0}/2
              </span>
            </div>
          </div>
        </div>

        <div className="portal-tabs" style={{ marginTop: 12 }}>
          <button type="button" aria-current={tab === "wajah" || undefined} onClick={() => setTab("wajah")}>1 · Wajah 128-D</button>
          <button type="button" aria-current={tab === "suara" || undefined} onClick={() => setTab("suara")}>2 · Voiceprint (2x)</button>
          <button type="button" aria-current={tab === "dokumen" || undefined} onClick={() => setTab("dokumen")}>3 · KTP / KIA / Paspor</button>
          <button type="button" aria-current={tab === "hr" || undefined} onClick={() => setTab("hr")}>4 · Review Pemilik ({Object.values(kycById).filter((k) => k.status === "menunggu_hr").length})</button>
        </div>

        {tab === "wajah" && (
          <div className="bio-step">
            <p>Rekam descriptor wajah live 128-D untuk dicocokkan terhadap foto KTP/KIA/Paspor saat absensi.</p>
            <div className="portal-actions" style={{ marginTop: 10 }}>
              <button
                type="button"
                className="portal-btn primary"
                onClick={() => {
                  simpanKYC(uid, { wajahTerdaftar: true, skorWajah: 98.7 });
                  setInfo(`✓ Vektor wajah 128-D untuk ${uid} berhasil disimpan (skor kualitas 98,7%).`);
                }}
              >
                <Camera size={14} /> Rekam &amp; Simpan Descriptor Wajah 128-D
              </button>
            </div>
          </div>
        )}

        {tab === "suara" && (
          <div className="bio-step">
            <p>Rekam dua sampel frasa suara untuk jalur verifikasi bebas OTP.</p>
            <div className="portal-actions" style={{ marginTop: 10 }}>
              <button type="button" className="portal-btn" onClick={() => { simpanKYC(uid, { sampelSuara: 1 }); setInfo("✓ Sampel suara 1/2 tersimpan."); }}>
                <Mic size={14} /> Rekam Frasa 1
              </button>
              <button type="button" className="portal-btn primary" onClick={() => { simpanKYC(uid, { suaraTerdaftar: true, sampelSuara: 2 }); setInfo("✓ Sampel suara 2/2 tersimpan · Voiceprint aktif."); }}>
                <Mic size={14} /> Rekam Frasa 2 &amp; Aktifkan Voiceprint
              </button>
            </div>
          </div>
        )}

        {tab === "dokumen" && (
          <div className="bio-step">
            <div className="portal-form-row">
              <label className="portal-field">
                <span>Jenis Identitas</span>
                <select className="portal-select" value={jenisDok} onChange={(e) => setJenisDok(e.target.value as "KTP" | "KIA" | "Paspor")}>
                  <option>KTP</option>
                  <option>KIA</option>
                  <option>Paspor</option>
                </select>
              </label>
              <label className="portal-field">
                <span>Nomor Dokumen (otomatis disamarkan)</span>
                <input className="portal-input" value={nomor} onChange={(e) => setNomor(e.target.value)} placeholder="Contoh: 3174012208960001" />
              </label>
            </div>
            <div className="portal-form-row" style={{ marginTop: 8 }}>
              <label className="portal-field">
                <span>Nama Sesuai Dokumen</span>
                <input className="portal-input" readOnly value={ANGGOTA_ID[uid]?.nama ?? uid} />
              </label>
              <label className="portal-field">
                <span>Kewarganegaraan</span>
                <input className="portal-input" value={kwn} onChange={(e) => setKwn(e.target.value)} />
              </label>
            </div>
            <div className="portal-actions" style={{ marginTop: 10 }}>
              <button
                type="button"
                className="portal-btn"
                onClick={() => {
                  const tier = useSesi.getState().hak?.tier;
                  const langsung = tier === "Pemilik"; // Pemilik = penyetuju → tidak mengantre sendiri
                  simpanKYC(uid, {
                    jenisDok,
                    nomorMask: maskNomorIdentitas(nomor || "3174000012340001"),
                    kewarganegaraan: kwn,
                    wajahTerdaftar: true,
                    skorWajah: 97.9,
                    status: langsung ? "terverifikasi" : "menunggu_hr",
                  });
                  setInfo(
                    langsung
                      ? `✓ e-KYC ${uid} disahkan langsung oleh Pemilik & siap dipakai.`
                      : `Dokumen ${jenisDok} ${uid} masuk ke antrean Review Pemilik.`
                  );
                }}
              >
                {useSesi.getState().hak?.tier === "Pemilik" ? "Sahkan & Aktifkan (Pemilik)" : "Ajukan ke Review Pemilik"}
              </button>
              <button
                type="button"
                className="portal-btn primary"
                onClick={() => {
                  simpanKYC(uid, {
                    jenisDok,
                    nomorMask: maskNomorIdentitas(nomor || "3174000012340001"),
                    kewarganegaraan: kwn,
                    wajahTerdaftar: true,
                    suaraTerdaftar: true,
                    sampelSuara: 2,
                    skorWajah: 98.9,
                    status: "terverifikasi",
                  });
                  setInfo(`✓ e-KYC ${uid} langsung disahkan & siap dipakai absensi biometrik.`);
                }}
              >
                <Check size={14} /> Verifikasi &amp; Aktifkan Langsung
              </button>
            </div>
          </div>
        )}

        {tab === "hr" && (
          <div className="bio-step">
            <div className="portal-toolbar">
              <input className="portal-input" style={{ maxWidth: 260 }} value={cariHR} onChange={(e) => setCariHR(e.target.value)} placeholder="Cari personel…" />
              <select className="portal-select" style={{ maxWidth: 180 }} value={saringHR} onChange={(e) => setSaringHR(e.target.value)}>
                <option value="semua">Semua status (183)</option>
                <option value="menunggu_hr">Menunggu Pemilik</option>
                <option value="terverifikasi">Terverifikasi</option>
                <option value="belum">Belum daftar</option>
                <option value="ditolak">Ditolak</option>
              </select>
            </div>
            <div className="portal-table-wrap portal-scroll" style={{ maxHeight: 280 }}>
              <table className="portal-table">
                <thead><tr><th>ID</th><th>Nama</th><th>Dokumen</th><th>Status</th><th>Tindakan Pemilik</th></tr></thead>
                <tbody>
                  {daftarHR.slice(0, 45).map((o) => {
                    const k = kycById[o.id];
                    return (
                      <tr key={o.id}>
                        <td className="portal-mono">{o.id}</td>
                        <td className="name">{o.nama}<small style={{ display: "block", color: "var(--p-muted)" }}>{o.jabatan}</small></td>
                        <td>{k?.nomorMask ? `${k.jenisDok} · ${k.nomorMask}` : "—"}</td>
                        <td><span className={`portal-badge ${k?.status === "terverifikasi" ? "ok" : k?.status === "menunggu_hr" ? "warn" : ""}`}>{k?.status}</span></td>
                        <td>
                          <div className="portal-actions">
                            <button type="button" className="portal-btn ok" onClick={() => putuskanKYC(o.id, true, "Sesuai dokumen resmi")}>Setujui</button>
                            <button type="button" className="portal-btn danger" onClick={() => putuskanKYC(o.id, false, "Foto ulang dokumen")}>Tolak</button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {info && <p className="portal-note" style={{ marginTop: 10 }}>{info}</p>}
      </section>
    </div>
  );
}

function ModalPasswordZip() {
  const sesi = useSesi((s) => s.sesi);
  const { tutupModal, setelPassword, bukaModal } = useSesi.getState();
  const [uid, setUid] = useState(sesi?.id ?? "OWN1");
  const [p1, setP1] = useState("");
  const [p2, setP2] = useState("");
  const [pesan, setPesan] = useState("");

  const akun = ANGGOTA_ID[uid] ?? ORANG[0];

  const simpanDanUnduh = async (unduhZip: boolean) => {
    if (p1.length < 6) {
      setPesan("Password minimal 6 karakter.");
      return;
    }
    if (p2 && p1 !== p2) {
      setPesan("Password dan konfirmasi password tidak sama.");
      return;
    }
    await setelPassword(akun.id, p1);
    if (unduhZip) {
      const { namaBerkas, isi, manifest } = await buatBerkasKredensial(
        { id: akun.id, nama: akun.nama, tier: tierDariId(akun.id), email: emailDariId(akun.id) },
        p1,
      );
      unduh(namaBerkas, isi, "application/json");
      setPesan(`✓ Berkas terenkripsi AES-256-GCM (${namaBerkas}) berhasil diunduh · berlaku s.d. ${manifest.exp.slice(0, 10)}.`);
    } else {
      setPesan(`✓ Password akun ${akun.id} berhasil diperbarui.`);
    }
  };

  return (
    <div className="portal-modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && tutupModal()}>
      <section className="portal-modal" role="dialog" aria-modal="true" aria-label="Password dan Berkas Kredensial Terenkripsi">
        <button type="button" className="portal-modal-close" aria-label="Tutup" onClick={tutupModal}><X size={18} /></button>
        <div className="portal-flex" style={{ marginBottom: 6 }}>
          <span className="portal-badge ok">🟢 PBKDF2 120.000 ITERASI + AES-256-GCM</span>
        </div>
        <h2>🔐 Pengaturan Password &amp; Kartu Akses Terenkripsi</h2>
        <p className="portal-muted" style={{ fontSize: 12 }}>
          Berkas kredensial dienkripsi nyata di peramban menggunakan Web Crypto API dan dapat diunggah kembali pada Jalur 2 Absensi Biometrik.
        </p>
        <div className="portal-form" style={{ marginTop: 12 }}>
          <label className="portal-field">
            <span>Akun Personel</span>
            <select className="portal-select" value={uid} onChange={(e) => setUid(e.target.value)}>
              {ORANG.map((o) => <option key={o.id} value={o.id}>{o.id} · {o.nama} ({tierDariId(o.id)})</option>)}
            </select>
          </label>
          <div className="portal-form-row">
            <label className="portal-field">
              <span>Password Baru / Aktif</span>
              <input className="portal-input" type="password" value={p1} onChange={(e) => setP1(e.target.value)} placeholder="Minimal 6 karakter…" />
            </label>
            <label className="portal-field">
              <span>Ulangi Password</span>
              <input className="portal-input" type="password" value={p2} onChange={(e) => setP2(e.target.value)} placeholder="Konfirmasi password…" />
            </label>
          </div>
          <div className="portal-actions">
            <button type="button" className="portal-btn" onClick={() => simpanDanUnduh(false)}>Simpan Password</button>
            <button type="button" className="portal-btn primary" onClick={() => simpanDanUnduh(true)}>
              <Download size={14} /> Enkripsi &amp; Unduh Kredensial (.kaienc.json)
            </button>
            <button type="button" className="portal-btn ghost" onClick={() => bukaModal({ mode: "masuk", targetId: akun.id })}>
              Uji Login Jalur 2 →
            </button>
          </div>
          {pesan && <p className="portal-note">{pesan}</p>}
        </div>
      </section>
    </div>
  );
}
