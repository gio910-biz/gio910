import { useEffect, useState } from "react";
import { Page, pergi } from "./shell";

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
          <a className="portal-btn" href={f} target="_blank" rel="noreferrer" style={{ textDecoration: "none" }}>
            Tab baru ↗
          </a>
        </>
      }
    >
      <iframe
        key={f}
        src={f}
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
