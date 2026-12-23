/** Gambar denah di permukaan papan maket: warna lantai, bayangan lembut, busur pintu, nama ruang. */
import * as THREE from "three";
import type { JenisRuang, Lantai, Ruang } from "../data";
import { jejakPutar, type Tata } from "./tata";

export interface Papan {
  x: number;
  z: number;
  w: number;
  d: number;
}

/** Papan alas dengan tepi, lebih lebar di selatan untuk judul dan skala. */
export function papanDari(F: Lantai): Papan {
  const { x0, y0, x1, y1 } = F.batas;
  return { x: x0 - 1.5, z: y0 - 1.5, w: x1 - x0 + 3, d: y1 - y0 + 5 };
}

export const TEBAL_DINDING = 0.1;
export const LEBAR_PINTU = 1.1;

/** Ruas dinding di luar tepi ruang; dua ruang bersebelahan membentuk satu dinding utuh. */
export function ruasDinding(r: Ruang): [number, number, number, number][] {
  const t = TEBAL_DINDING;
  const utara = Math.abs(r.py - r.y) < Math.abs(r.py - r.y - r.d);
  const kiri = r.px - LEBAR_PINTU / 2;
  const kanan = r.px + LEBAR_PINTU / 2;
  const x0 = r.x - t;
  const x1 = r.x + r.w + t;
  const penuh = (y: number): [number, number, number, number][] => [[x0, y, x1 - x0, t]];
  const bolong = (y: number): [number, number, number, number][] => [
    [x0, y, kiri - x0, t],
    [kanan, y, x1 - kanan, t],
  ];
  const ruas: [number, number, number, number][] = [
    ...(utara ? bolong(r.y - t) : penuh(r.y - t)),
    ...(utara ? penuh(r.y + r.d) : bolong(r.y + r.d)),
    [x0, r.y, t, r.d],
    [r.x + r.w, r.y, t, r.d],
  ];
  return ruas.filter(([, , w, d]) => w > 0.02 && d > 0.02);
}

const WARNA: Partial<Record<JenisRuang, string>> = {
  toilet: "#dfe8e6",
  pantry: "#e3eae4",
  gudang: "#dddfd7",
  teknis: "#d6dcd9",
  parkir: "#d3d6d0",
  lift: "#d3dcd5",
  tangga: "#d9ddd5",
  lounge: "#e8e6d9",
  rapat: "#e2e8de",
};

export function gambarLantai(F: Lantai, tata: Tata, res: number): THREE.CanvasTexture {
  const P = papanDari(F);
  const c = document.createElement("canvas");
  c.width = Math.round(P.w * res);
  c.height = Math.round(P.d * res);
  const g = c.getContext("2d")!;
  g.scale(c.width / P.w, c.height / P.d);
  g.translate(-P.x, -P.z);

  g.fillStyle = "#ebe7d9";
  g.fillRect(P.x, P.z, P.w, P.d);

  // koridor: ubin biru pucat, seperti denah aslinya
  g.fillStyle = "#c9d8dc";
  for (const [x, y, w, d] of F.koridor) g.fillRect(x - 0.1, y - 0.1, w + 0.2, d + 0.2);
  g.save();
  g.beginPath();
  for (const [x, y, w, d] of F.koridor) g.rect(x, y, w, d);
  g.clip();
  g.strokeStyle = "rgba(255,255,255,.42)";
  g.lineWidth = 0.03;
  g.beginPath();
  for (let x = Math.floor(P.x); x < P.x + P.w; x++) {
    g.moveTo(x, P.z);
    g.lineTo(x, P.z + P.d);
  }
  for (let z = Math.floor(P.z) + 0.4; z < P.z + P.d; z++) {
    g.moveTo(P.x, z);
    g.lineTo(P.x + P.w, z);
  }
  g.stroke();
  g.restore();

  // parkiran basement
  if (F.slot.length) {
    g.fillStyle = "#d3d6d0";
    g.fillRect(44, 2.2, 40, 28.6);
    g.strokeStyle = "rgba(255,255,255,.95)";
    g.lineWidth = 0.09;
    F.slot.forEach(([x, y, w, d], i) => {
      g.strokeRect(x, y, w, d);
      g.fillStyle = "#34574b";
      g.font = "600 0.42px 'Archivo Variable', Arial";
      g.textAlign = "center";
      g.fillText(`P-${String(i + 1).padStart(2, "0")}`, x + w / 2, y + d - 0.3);
    });
  }

  for (const r of F.ruang) {
    const huni = r.jenis === "staf" || r.jenis === "direksi";
    g.fillStyle = huni ? "#dcc7a2" : (WARNA[r.jenis] ?? "#e9ebe2");
    g.fillRect(r.x - 0.1, r.y - 0.1, r.w + 0.2, r.d + 0.2);
    if (huni) {
      // papan kayu, nadanya sedikit berbeda per lembar
      g.save();
      g.beginPath();
      g.rect(r.x, r.y, r.w, r.d);
      g.clip();
      let baris = 0;
      for (let z = r.y; z < r.y + r.d; z += 0.36, baris++) {
        let x = r.x - ((baris * 1.37) % 2.4);
        for (let i = 0; x < r.x + r.w; i++) {
          const w = 2.1 + ((i * 13 + baris * 7) % 5) * 0.22;
          const n = (i * 31 + baris * 17) % 7;
          g.fillStyle = n < 3 ? `rgba(112,84,48,${0.03 + n * 0.016})` : `rgba(255,250,235,${(n - 3) * 0.03})`;
          g.fillRect(x, z, w - 0.02, 0.345);
          x += w;
        }
      }
      g.restore();
    } else if (r.jenis === "toilet" || r.jenis === "pantry") {
      g.strokeStyle = "rgba(120,145,140,.22)";
      g.lineWidth = 0.02;
      g.beginPath();
      for (let x = r.x + 0.5; x < r.x + r.w; x += 0.5) {
        g.moveTo(x, r.y);
        g.lineTo(x, r.y + r.d);
      }
      for (let z = r.y + 0.5; z < r.y + r.d; z += 0.5) {
        g.moveTo(r.x, z);
        g.lineTo(r.x + r.w, z);
      }
      g.stroke();
    }
  }

  // bayangan lembut: hanya bayangannya yang digambar, bentuk aslinya di luar kanvas
  const skala = c.width / P.w;
  const bayang = (kabur: number, warna: string, kotak: () => void) => {
    g.save();
    g.shadowColor = warna;
    g.shadowBlur = kabur * skala;
    g.shadowOffsetX = P.w * 2 * skala;
    g.translate(-P.w * 2, 0);
    g.fillStyle = "#000";
    g.beginPath();
    kotak();
    g.fill();
    g.restore();
  };
  bayang(1.5, "rgba(52,66,58,.34)", () => {
    for (const r of F.ruang) for (const [x, y, w, d] of ruasDinding(r)) g.rect(x, y, w, d);
  });
  bayang(0.34, "rgba(46,54,46,.42)", () => {
    for (const b of tata.benda) {
      if (b.t === "karpet" || b.t === "partisi" || b.t === "sekat") continue;
      const [w, d] = jejakPutar(b);
      g.rect(b.x - (w * 0.92) / 2, b.z - (d * 0.92) / 2, w * 0.92, d * 0.92);
    }
    for (const m of tata.meja) {
      const s = Math.abs(Math.sin(m.r)) > 0.5;
      const w = m.direksi ? 1.9 : 1.36;
      const d = m.direksi ? 0.9 : 0.62;
      g.rect(m.x - (s ? d : w) / 2, m.z - (s ? w : d) / 2, s ? d : w, s ? w : d);
    }
  });

  // pintu: ambang dan busur ayun, notasi baku gambar denah
  for (const r of F.ruang) {
    const utara = Math.abs(r.py - r.y) < Math.abs(r.py - r.y - r.d);
    const l = LEBAR_PINTU;
    g.fillStyle = "#dfe6e2";
    g.fillRect(r.px - l / 2, r.py - 0.14, l, 0.28);
    if (r.jenis === "lift" || r.jenis === "tangga" || r.jenis === "parkir") continue;
    const arah = utara ? 1 : -1;
    g.strokeStyle = "rgba(47,84,74,.42)";
    g.lineWidth = 0.035;
    g.beginPath();
    g.arc(r.px - l / 2, r.py, l, 0, (arah * Math.PI) / 2, arah < 0);
    g.stroke();
    g.lineWidth = 0.06;
    g.beginPath();
    g.moveTo(r.px - l / 2, r.py);
    g.lineTo(r.px - l / 2, r.py + arah * l);
    g.stroke();
  }

  // tanda naik / turun pada ruang lift dan tangga
  for (const r of F.ruang) {
    if (r.jenis !== "lift" && r.jenis !== "tangga") continue;
    const x = r.x + r.w / 2;
    const z = r.y + r.d / 2;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = "700 0.62px 'Archivo Variable', Arial";
    if (F.tanggaNaik) {
      g.fillStyle = "#1b674c";
      g.fillText(`↑ L${F.indeks + 1}`, x - (F.tanggaTurun ? 0.72 : 0), z);
    }
    if (F.tanggaTurun) {
      g.fillStyle = "#b8723a";
      g.fillText(`↓ ${F.indeks === 1 ? "B1" : `L${F.indeks - 1}`}`, x + (F.tanggaNaik ? 0.72 : 0), z);
    }
    g.textBaseline = "alphabetic";
  }

  // jalur masuk / keluar mobil di basement, lengkap dengan tanjakan dan arah panah
  if (F.ruteMobil.length) {
    const jalur = (rute: number[][], warna: string, geser: number, label: string, teks: [number, number]) => {
      // lajur digeser tegak lurus tiap ruas, supaya masuk dan keluar tidak saling menimpa
      const titik = rute.map(([x, z], i) => {
        const a = rute[Math.max(0, i - 1)];
        const b = rute[Math.min(rute.length - 1, i + 1)];
        const dx = b[0] - a[0];
        const dz = b[1] - a[1];
        const panjang = Math.hypot(dx, dz) || 1;
        return [x - (dz / panjang) * geser, z + (dx / panjang) * geser];
      });
      g.save();
      g.strokeStyle = warna;
      g.lineCap = "round";
      g.lineJoin = "round";
      const lintasan = (lebar: number) => {
        g.lineWidth = lebar;
        g.beginPath();
        titik.forEach(([x, z], i) => (i ? g.lineTo(x, z) : g.moveTo(x, z)));
        g.stroke();
      };
      g.globalAlpha = 0.22;
      lintasan(1.25);
      g.globalAlpha = 0.95;
      g.setLineDash([0.55, 0.5]);
      lintasan(0.075);
      g.setLineDash([]);
      for (let i = 1; i < titik.length; i++) {
        const [x0, z0] = titik[i - 1];
        const [x1, z1] = titik[i];
        const panjang = Math.hypot(x1 - x0, z1 - z0);
        const arah = Math.atan2(z1 - z0, x1 - x0);
        for (let d = 3; d < panjang - 1.5; d += 5) {
          g.save();
          g.translate(x0 + ((x1 - x0) * d) / panjang, z0 + ((z1 - z0) * d) / panjang);
          g.rotate(arah);
          g.lineWidth = 0.11;
          g.beginPath();
          g.moveTo(-0.44, -0.44);
          g.lineTo(0.26, 0);
          g.lineTo(-0.44, 0.44);
          g.stroke();
          g.restore();
        }
      }
      // gerbang dengan papan tanda
      g.fillStyle = warna;
      g.globalAlpha = 0.92;
      g.textAlign = "center";
      g.font = "700 0.72px 'Archivo Variable', Arial";
      g.fillText(label, teks[0], teks[1]);
      g.strokeStyle = warna;
      g.lineWidth = 0.13;
      g.beginPath();
      g.moveTo(teks[0] - 1.8, teks[1] + 0.26);
      g.lineTo(teks[0] + 1.8, teks[1] + 0.26);
      g.stroke();
      g.restore();
    };
    jalur(F.ruteMobil[0], "#1b674c", -0.3, "MASUK", [42.6, 34.2]);
    jalur(F.ruteMobil[1], "#b8723a", 0.3, "KELUAR", [50.4, 34.2]);

    // tanjakan di tepi selatan papan
    g.save();
    g.beginPath();
    g.rect(43.7, 32.6, 4.4, 4.6);
    g.clip();
    g.fillStyle = "#d9d3c2";
    g.fillRect(43.7, 32.6, 4.4, 4.6);
    g.strokeStyle = "rgba(27,103,76,.5)";
    g.lineWidth = 0.09;
    for (let k = -4; k < 9; k++) {
      g.beginPath();
      g.moveTo(43.7 + k * 0.8, 37.2);
      g.lineTo(43.7 + k * 0.8 + 4.6, 32.6);
      g.stroke();
    }
    g.restore();
    g.strokeStyle = "#1b674c";
    g.lineWidth = 0.1;
    g.strokeRect(43.7, 32.6, 4.4, 4.6);
  }

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/* ------------------------------------------------------------------ */

const FONT = "'Archivo Variable', Arial, sans-serif";

/** Nama ruang tercetak di lantai, digambar pada satu atlas supaya tetap tajam saat didekati. */
export function cetakNama(F: Lantai): { geo: THREE.BufferGeometry; tekstur: THREE.CanvasTexture } {
  const PX = 104; // piksel per meter
  const W = 2048;
  const H = 2048;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!;
  g.fillStyle = "#fff";
  g.textBaseline = "middle";

  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  let cx = 4;
  let cy = 4;
  let tinggiBaris = 0;

  const cetak = (teks: string, x: number, z: number, maks: number, ukuran: number, tebal = 600) => {
    const huruf = (u: number) => `${tebal} semi-condensed ${u * PX}px ${FONT}`;
    g.font = huruf(ukuran);
    let u = ukuran;
    const lebar = g.measureText(teks).width / PX;
    if (lebar > maks) u = Math.max(0.24, (ukuran * maks) / lebar);
    g.font = huruf(u);
    const w = Math.ceil(g.measureText(teks).width) + 8;
    const h = Math.ceil(u * PX * 1.25);
    if (cx + w > W) {
      cx = 4;
      cy += tinggiBaris + 4;
      tinggiBaris = 0;
    }
    if (cy + h > H) return;
    g.fillText(teks, cx + 4, cy + h / 2);
    tambah(cx, cy, w, h, x, z);
    cx += w + 4;
    tinggiBaris = Math.max(tinggiBaris, h);
  };
  const tambah = (px: number, py: number, w: number, h: number, x: number, z: number) => {
    const n = pos.length / 3;
    const mw = w / PX;
    const mh = h / PX;
    pos.push(x, 0, z - mh / 2, x + mw, 0, z - mh / 2, x, 0, z + mh / 2, x + mw, 0, z + mh / 2);
    uv.push(px / W, 1 - py / H, (px + w) / W, 1 - py / H, px / W, 1 - (py + h) / H, (px + w) / W, 1 - (py + h) / H);
    idx.push(n, n + 2, n + 1, n + 1, n + 2, n + 3);
  };

  for (const r of F.ruang) {
    if (r.jenis === "staf" || r.jenis === "direksi" || r.w < 1.9) continue;
    const utara = Math.abs(r.py - r.y) < Math.abs(r.py - r.y - r.d);
    // di sisi pintu yang lebih lapang, di luar jangkauan busur pintu
    const kiri = r.px - 0.75 - (r.x + 0.3);
    const kanan = r.x + r.w - 0.3 - (r.px + 0.75);
    const pakaiKiri = !utara || kiri >= Math.min(kanan, 1.4);
    const maks = utara ? Math.max(1.2, pakaiKiri ? kiri : kanan) : r.w - 0.6;
    const x = pakaiKiri ? r.x + 0.3 : r.px + 0.75;
    cetak(r.nama, x, utara ? r.y + 0.42 : r.y + r.d - 1.5, maks, r.d < 2.8 ? 0.36 : 0.46);
  }

  // judul lantai dan skala garis di tepi selatan
  const P = papanDari(F);
  const zj = P.z + P.d - 1.7;
  cetak(F.kode === "B1" ? "Basement B1" : `Lantai ${F.kode}`, P.x + 1.5, zj, 20, 1.5, 750);
  const lebarJudul = pos[pos.length - 3] - (P.x + 1.5);
  cetak(F.nama === "Basement" ? "Parkir & fasilitas" : F.nama, P.x + 1.5 + lebarJudul + 0.7, zj + 0.18, 20, 0.86, 500);
  const xs = P.x + P.w - 23.5;
  cetak("0", xs - 0.18, zj + 0.55, 3, 0.62);
  cetak("10", xs + 9.7, zj + 0.55, 3, 0.62);
  cetak("20 m", xs + 19.7, zj + 0.55, 3, 0.62);
  // garis skala memakai blok putih di atlas
  cx = 4;
  cy += tinggiBaris + 6;
  g.fillRect(cx, cy, 24, 24);
  const blok = (x: number, z: number, w: number, d: number) => {
    const n = pos.length / 3;
    pos.push(x, 0, z, x + w, 0, z, x, 0, z + d, x + w, 0, z + d);
    const u = (cx + 12) / W;
    const v = 1 - (cy + 12) / H;
    uv.push(u, v, u, v, u, v, u, v);
    idx.push(n, n + 2, n + 1, n + 1, n + 2, n + 3);
  };
  blok(xs, zj - 0.1, 20, 0.07);
  for (const x of [0, 5, 10, 15, 20]) blok(xs + x - 0.035, zj - 0.1 - (x % 10 ? 0.22 : 0.4), 0.07, x % 10 ? 0.22 : 0.4);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  const tekstur = new THREE.CanvasTexture(c);
  tekstur.anisotropy = 8;
  return { geo, tekstur };
}
