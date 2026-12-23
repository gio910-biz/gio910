import { useEffect, useState } from "react";
import { Page, pergi } from "./shell";

/**
 * Setelah restrukturisasi repo, semua halaman pindah ke /halaman/<lokasi>/.
 * Resolver ini mencegah iframe "halaman tidak ditemukan" (404) — semua
 * nama file lama dipetakan ke lokasi baru yang benar-benar ada di disk.
 */
const PETA_TAMPILAN: Record<string, string> = {
  "go/index.html": "halaman/go/index.html",
  "ekosistem.html": "halaman/ekosistem/ekosistem.html",
  "organisasi.html": "halaman/organisasi/organisasi.html",
  "rcos.html": "halaman/rcos/rcos.html",
  "investasi.html": "halaman/investasi/investasi.html",
  "gerai.html": "halaman/gerai/gerai.html",
  "pos.html": "halaman/pos/pos.html",
  "kendali.html": "halaman/kendali/kendali.html",
  "pusat-kendali.html": "halaman/pusat-kendali/pusat-kendali.html",
  "parameter.html": "halaman/parameter/parameter.html",
  "karir.html": "halaman/karir/karir.html",
  "lokal.html": "halaman/lokal/lokal.html",
  "lokasi-gio910.html": "halaman/lokasi-gio910/lokasi-gio910.html",
  "analisa.html": "halaman/analisa/analisa.html",
  "analisa-pro.html": "halaman/analisa-pro/analisa-pro.html",
  "info.html": "halaman/info/info.html",
  "copy-hub.html": "halaman/copy-hub/copy-hub.html",
  "copy-hub-v46.html": "halaman/copy-hub-v46/copy-hub-v46.html",
  "dao-full-console.html": "halaman/dao/full/dao-full-console.html",
  "dao-hybrid-widget.html": "halaman/dao/hybrid/dao-hybrid-widget.html",
  "dao-ipfs-dapp.html": "halaman/dao-ipfs-dapp/dao-ipfs-dapp.html",
  "seo-widget.html": "halaman/seo-widget/seo-widget.html",
  "edit.html": "halaman/edit/edit.html",
  "layar.html": "halaman/layar/layar.html",
  "blog/index.html": "halaman/blog/index.html",
  "seo/widget-ig-freename-kontak.html": "halaman/seo/widget-ig-freename-kontak.html",
  "pages-unduh.html": "halaman/pages-unduh/pages-unduh.html",
  "kit-cetak.html": "halaman/kit-cetak/kit-cetak.html",
  "kit-cetak-layanan.html": "halaman/kit-cetak-layanan/kit-cetak-layanan.html",
  "member-buku.html": "halaman/member-buku/member-buku.html",
  "Preview-Ebook.html": "halaman/preview-ebook/Preview-Ebook.html",
  "zoom.html": "halaman/zoom/zoom.html",
  "iklan.html": "halaman/iklan/iklan.html",
  "lelang.html": "halaman/lelang/lelang.html",
  "vending.html": "halaman/vending/vending.html",
  "Menu-Kasir-GIO910.html": "halaman/menu-kasir-gio910/Menu-Kasir-GIO910.html",
  "Gerai-GIO910.html": "halaman/gerai-gio910/Gerai-GIO910.html",
  "login.html": "halaman/login/login.html",
};

/** Nama file lama → path ABSOLUT baru (entry & file root tetap di root). */
export function pathTampilan(file: string): string {
  const p = PETA_TAMPILAN[file];
  if (p) return "/" + p;
  if (file.startsWith("halaman/") || file.startsWith("aset/") || file.startsWith("berkas/")) return "/" + file;
  return "/" + file;
}

/** Seluruh halaman asli portal sebelumnya — kini dibuka di dalam portal ini. */
interface Hal {
  nama: string;
  file: string;
}
interface Blok {
  judul: string;
  isi: Hal[];
}

const BLOK: Blok[] = [
  {
    judul: "Ekosistem & Operasi",
    isi: [
      { nama: "Peta Ekosistem", file: "go/index.html" },
      { nama: "Pusat Ekosistem", file: "ekosistem.html" },
      { nama: "Organisasi 183", file: "organisasi.html" },
      { nama: "RCOS Center", file: "rcos.html" },
      { nama: "Investasi", file: "investasi.html" },
      { nama: "Ekosistem Gerai", file: "gerai.html" },
      { nama: "Multi-POS", file: "pos.html" },
      { nama: "Pusat Kendali", file: "kendali.html" },
      { nama: "Kendali Pusat", file: "pusat-kendali.html" },
      { nama: "Pusat Parameter", file: "parameter.html" },
      { nama: "Karir & Rekrutmen", file: "karir.html" },
      { nama: "Di Sekitar Anda", file: "lokal.html" },
      { nama: "Lokasi GIO910", file: "lokasi-gio910.html" },
    ],
  },
  {
    judul: "Alat & Layanan",
    isi: [
      { nama: "Analisa Pribadi", file: "analisa.html" },
      { nama: "Analisa Pro", file: "analisa-pro.html" },
      { nama: "Info & Privasi", file: "info.html" },
      { nama: "Copy Hub", file: "copy-hub.html" },
      { nama: "Copy Hub v46", file: "copy-hub-v46.html" },
      { nama: "Konsol DAO", file: "dao-full-console.html" },
      { nama: "DAO Hybrid", file: "dao-hybrid-widget.html" },
      { nama: "DAO IPFS", file: "dao-ipfs-dapp.html" },
      { nama: "Widget SEO", file: "seo-widget.html" },
      { nama: "Mode Edit", file: "edit.html" },
      { nama: "Pemutar Layar", file: "layar.html" },
      { nama: "Blog", file: "blog/index.html" },
      { nama: "Widget Kontak SEO", file: "seo/widget-ig-freename-kontak.html" },
    ],
  },
  {
    judul: "Unduh & Media",
    isi: [
      { nama: "Unduh Aplikasi", file: "pages-unduh.html" },
      { nama: "Kit Cetak", file: "kit-cetak.html" },
      { nama: "Kit Cetak Layanan", file: "kit-cetak-layanan.html" },
      { nama: "Member Buku", file: "member-buku.html" },
      { nama: "Preview Ebook", file: "Preview-Ebook.html" },
      { nama: "Zoom", file: "zoom.html" },
    ],
  },
  {
    judul: "Dagang & Promosi",
    isi: [
      { nama: "Iklan", file: "iklan.html" },
      { nama: "Lelang", file: "lelang.html" },
      { nama: "Vending", file: "vending.html" },
      { nama: "Menu Kasir", file: "Menu-Kasir-GIO910.html" },
      { nama: "Gerai GIO910", file: "Gerai-GIO910.html" },
    ],
  },
  {
    judul: "Akun",
    isi: [{ nama: "Masuk & Login", file: "login.html" }],
  },
];

const NAMA: Record<string, string> = {};
for (const b of BLOK) for (const h of b.isi) NAMA[h.file] = h.nama;

export function HalamanAsli() {
  return (
    <Page
      title="Halaman Asli"
      sub="Seluruh halaman portal sebelumnya kini terhubung penuh di dalam portal ini — satu situs, semua fitur saling melengkapi."
    >
      <div style={{ display: "grid", gap: 14 }}>
        {BLOK.map((b) => (
          <section key={b.judul} className="portal-card">
            <header>
              <div>
                <h2>{b.judul}</h2>
              </div>
            </header>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(215px, 1fr))", gap: 8 }}>
              {b.isi.map((h) => (
                <button
                  key={h.file}
                  type="button"
                  className="portal-btn"
                  style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 2, textAlign: "left", padding: "9px 12px" }}
                  onClick={() => pergi("tampil=" + encodeURIComponent(h.file))}
                >
                  <b style={{ fontSize: 13 }}>{h.nama}</b>
                  <small style={{ fontSize: 10.5, opacity: 0.7 }}>/{h.file}</small>
                </button>
              ))}
            </div>
          </section>
        ))}
      </div>
      <p className="portal-note" style={{ marginTop: 14 }}>
        Halaman asli berjalan utuh di dalam bingkai portal ini; halaman baru (denah 3D, absensi, IoT, kerja) tetap menjadi
        tampilan utama.
      </p>
    </Page>
  );
}

export function Tampilan({ file }: { file?: string }) {
  const [f, setF] = useState(file ?? "go/index.html");
  useEffect(() => {
    const baca = () => {
      const h = decodeURIComponent(location.hash.replace(/^#/, ""));
      if (h.startsWith("tampil=")) setF(h.slice("tampil=".length));
    };
    baca();
    addEventListener("hashchange", baca);
    return () => removeEventListener("hashchange", baca);
  }, [file]);
  const judul = NAMA[f] ?? f;
  return (
    <Page
      title={judul}
      sub={`Halaman asli · /${f}`}
      actions={
        <>
          <button type="button" className="portal-btn" onClick={() => pergi("asli")}>
            ← Daftar Halaman
          </button>
          <a className="portal-btn" href={pathTampilan(f)} target="_blank" rel="noreferrer" style={{ textDecoration: "none" }}>
            Tab baru ↗
          </a>
        </>
      }
    >
      <iframe
        key={f}
        src={pathTampilan(f)}
        title={judul}
        style={{
          width: "100%",
          height: "calc(100vh - 215px)",
          minHeight: 460,
          border: "1px solid var(--p-line)",
          borderRadius: 8,
          background: "#0b1220",
        }}
      />
      <p className="portal-note" style={{ marginTop: 10 }}>
        Halaman asli berjalan penuh di dalam portal; gunakan tombol di atas untuk membuka tab baru bila perlu.
      </p>
    </Page>
  );
}
