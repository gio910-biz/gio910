import { Shell, useRute } from "./components/shell";
import { useSesi } from "./lib/sesi";
import { keputusanRute, ruteGerbangTampil } from "./lib/hak";
import { HalamanKantor } from "./halaman/kantor/HalamanKantor";
import { Ringkas } from "./halaman/ringkas/Ringkas";
import Absen from "./halaman/absen/Absen";
import Direktori from "./halaman/direktori/Direktori";
import { Organisasi } from "./halaman/organisasi/Organisasi";
import { Struktur } from "./halaman/struktur/Struktur";
import { KatalogAset } from "./halaman/aset/Aset";
import { Dokumen } from "./halaman/dokumen/Dokumen";
import { Alur } from "./halaman/alur/Alur";
import { Tugas } from "./halaman/tugas/Tugas";
import { Vendor } from "./halaman/vendor/Vendor";
import { Unduh } from "./halaman/unduh/Unduh";
import { Investasi } from "./halaman/investasi/Investasi";
import { RCOS } from "./halaman/rcos/RCOS";
import { Gerai, POS } from "./halaman/geraipos/GeraiPos";
import { Parameter } from "./halaman/parameter/Parameter";
import { Karir } from "./halaman/karir/Karir";
import { Ekosistem } from "./halaman/ekosistem/Ekosistem";
import { CopyHub } from "./halaman/copyhub/CopyHub";
import { Analisa } from "./halaman/analisa/Analisa";
import { DAO } from "./halaman/dao/DAO";
import { Info, Layar, Lokal, Edit, SEO } from "./halaman/lainnya/Lainnya";
import { Kendali } from "./halaman/kendali/Kendali";
import { HalamanAsli, Tampilan } from "./components/Asli";
import { Vending } from "./halaman/vending/Vending";
import { Bagan183 } from "./halaman/bagan183/Bagan183";

function Halaman({ rute }: { rute: string }) {
  switch (rute) {
    case "kantor": return <HalamanKantor />;
    case "peta": return <Tampilan file="go/index.html" />;
    case "asli": return <HalamanAsli />;
    case "tampil": return <Tampilan />;
    case "ringkas": return <Ringkas />;
    case "org": return <Organisasi />;
    case "inv": return <Struktur />;
    case "aset": return <KatalogAset />;
    case "dokumen": return <Dokumen />;
    case "alur": return <Alur />;
    case "tugas": return <Tugas />;
    case "vendor": return <Vendor />;
    case "unduh": return <Unduh />;
    case "absen": return <Absen />;
    case "direktori": return <Direktori />;
    case "investasi": return <Investasi />;
    case "rcos": return <RCOS />;
    case "kendali": return <Kendali />;
    case "gerai": return <Gerai />;
    case "pos": return <POS />;
    case "parameter": return <Parameter />;
    case "karir": return <Karir />;
    case "ekosistem": return <Ekosistem />;
    case "copy-hub": return <CopyHub />;
    case "analisa": return <Analisa />;
    case "dao": return <DAO />;
    case "info": return <Info />;
    case "layar": return <Layar />;
    case "lokal": return <Lokal />;
    case "edit": return <Edit />;
    case "seo": return <SEO />;
    case "vending": return <Vending />;
    case "lelang": return <Tampilan file="lelang.html" />;
    case "bagan-183": return <Bagan183 />;
    case "dao-hybrid": return <DAO />;
    case "peta-layanan": return <Tampilan file="go/index.html" />;
    default: return <Ringkas />;
  }
}

/** Layar kunci: tertutup default — hanya terbuka bila sesi + hak (tier & job desk) mencakup. */
function LayarKunci({ rute }: { rute: string }) {
  const hak = useSesi((s) => s.hak);
  const login = useSesi((s) => !!s.tokenServer);
  const u = keputusanRute(rute, hak, login);
  if (!u) return null;
  const memeriksaSesi = login && !hak;
  return (
    <main className="portal-page">
      <div className="portal-wrap" style={{ maxWidth: 620, textAlign: "center", padding: "72px 20px" }}>
        <div style={{ fontSize: 46 }}>{u.tombolMasuk ? "🔒" : "⛔"}</div>
        <h1 style={{ marginTop: 10 }}>{memeriksaSesi ? "Memeriksa sesi…" : u.judul}</h1>
        <p style={{ opacity: 0.78, lineHeight: 1.65 }}>
          {memeriksaSesi ? "Menyegarkan hak akses dari server." : u.pesan}
        </p>
        {u.tombolMasuk && !memeriksaSesi && (
          <button
            type="button"
            onClick={() => useSesi.getState().bukaModal({ mode: "masuk" })}
            style={{
              marginTop: 18, padding: "11px 26px", borderRadius: 10,
              border: "1px solid rgba(255,255,255,.28)", background: "rgba(255,255,255,.09)",
              color: "inherit", cursor: "pointer", fontSize: 15.5, fontWeight: 600,
            }}
          >
            Masuk dengan akun
          </button>
        )}
        {hak && !u.tombolMasuk && !memeriksaSesi && (
          <p style={{ marginTop: 16, fontSize: 13, opacity: 0.62 }}>
            Sesi Anda: {hak.jabatan || "-"} · {hak.unit || "-"} · tier {hak.tier || "-"}
          </p>
        )}
      </div>
    </main>
  );
}

/** Layar wajib e-KYC: tier pengendali (Pemilik/Direktur/Manajemen) harus terverifikasi dulu.
 *  Penyetuju sementara = Pemilik (Konsol Review e-KYC) — HR belum berakses, jadi tidak ada antrean HR. */
function LayarWajibKYC() {
  const hak = useSesi((s) => s.hak);
  const uid = useSesi((s) => s.uidLogin);
  const kyc = useSesi((s) => (uid ? s.kycById[uid] : undefined));
  const status = kyc?.status ?? "belum";
  const gayaTombol = {
    marginTop: 14, padding: "11px 26px", borderRadius: 10,
    border: "1px solid rgba(255,255,255,.28)", background: "rgba(255,255,255,.09)",
    color: "inherit", cursor: "pointer", fontSize: 15.5, fontWeight: 600, marginLeft: 10,
  } as const;
  return (
    <main className="portal-page">
      <div className="portal-wrap" style={{ maxWidth: 640, textAlign: "center", padding: "72px 20px" }}>
        <div style={{ fontSize: 46 }}>🪪</div>
        <h1 style={{ marginTop: 10 }}>e-KYC wajib untuk akses ini</h1>
        <p style={{ opacity: 0.78, lineHeight: 1.65 }}>
          {status === "belum" &&
            "Akun tier pengendali harus terverifikasi e-KYC (wajah, suara, & dokumen identitas) sebelum membuka halaman internal. Daftarkan sekarang — butuh beberapa menit."}
          {status === "menunggu_hr" &&
            "Dokumen Anda sudah masuk dan menunggu persetujuan PEMILIK. Pemilik menyetujui lewat Konsol Review e-KYC — tidak ada antrean HR (akun HR belum berakses)."}
          {status === "ditolak" &&
            "Dokumen e-KYC Anda ditolak. Periksa kembali data & dokumen, lalu ajukan ulang."}
        </p>
        <p style={{ fontSize: 13, opacity: 0.62, marginTop: 4 }}>
          Sesi Anda: {hak?.jabatan || "-"} · {hak?.unit || "-"} · tier {hak?.tier || "-"} · status e-KYC: <b>{status}</b>
        </p>
        <div>
          <button
            type="button"
            onClick={() => useSesi.getState().bukaModal({ mode: "kyc" })}
            style={{ ...gayaTombol, background: "rgba(80,200,120,.16)", border: "1px solid rgba(120,230,160,.5)" }}
          >
            {status === "menunggu_hr" ? "Buka e-KYC & pantau status" : status === "ditolak" ? "Perbaiki & ajukan ulang" : "Daftar e-KYC sekarang"}
          </button>
          <button
            type="button"
            onClick={() => void useSesi.getState().keluarServer()}
            style={gayaTombol}
          >
            Keluar
          </button>
        </div>
      </div>
    </main>
  );
}

export default function App() {
  const rute = useRute();
  const hak = useSesi((s) => s.hak);
  const login = useSesi((s) => !!s.tokenServer);
  // iframe "tampil=file" memakai gerbang rute asal file (edit.html → tier dst.)
  const ruteGerbang =
    rute === "tampil" ? ruteGerbangTampil(location.hash) : rute;
  const terkunci = keputusanRute(ruteGerbang, hak, login) !== null;
  // Rute publik = bisa dibuka tanpa login sama sekali → tidak kena gate e-KYC.
  const publik = keputusanRute(ruteGerbang, null, false) === null;
  const uid = useSesi((s) => s.uidLogin);
  const kycStatus = useSesi((s) => (uid ? s.kycById[uid]?.status : undefined)) ?? "belum";
  const tierTinggi = ["Pemilik", "Direktur", "Manajemen"].includes(hak?.tier ?? "");
  const memeriksaSesi = login && !hak;
  const wajibKYC =
    !publik && login && !!hak && !memeriksaSesi && tierTinggi && kycStatus !== "terverifikasi";
  return (
    <Shell rute={rute}>
      {terkunci ? <LayarKunci rute={ruteGerbang} /> : wajibKYC ? <LayarWajibKYC /> : <Halaman rute={rute} />}
    </Shell>
  );
}
