import { Shell, useRute } from "./components/shell";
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

export default function App() {
  const rute = useRute();
  return <Shell rute={rute}><Halaman rute={rute} /></Shell>;
}
