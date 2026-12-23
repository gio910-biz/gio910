/** Bentuk perabot, sosok, dan bahan maket. Semua benda berpijak di y = 0 dan menghadap +z. */
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Tipe } from "./tata";

const C = {
  kayu: "#efdcb9",
  kayuTua: "#b98a5c",
  putih: "#f3f2ea",
  kapur: "#e2e4da",
  gelap: "#2d3b39",
  kursi: "#5d8582",
  logam: "#b7c2be",
  mustar: "#cfa75f",
  bata: "#c8805e",
  hijau: "#6a9b69",
  hijauMuda: "#8bb37c",
  hijauTua: "#4f7f5a",
  sage: "#a9c0b2",
  biru: "#7d9cb4",
  kasur: "#f5f3ec",
};

type G = THREE.BufferGeometry;

function warnai(g: G, hex: string): G {
  const q = g.index ? g.toNonIndexed() : g;
  q.deleteAttribute("uv");
  const c = new THREE.Color(hex);
  const n = q.attributes.position.count;
  const a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  q.setAttribute("color", new THREE.BufferAttribute(a, 3));
  return q;
}

/** kotak; r > 0 memberi sudut tumpul supaya cahaya jatuh lembut */
function kotak(w: number, h: number, d: number, x: number, y: number, z: number, hex: string, r = 0): G {
  const g = r
    ? new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01))
    : new THREE.BoxGeometry(w, h, d);
  g.translate(x, y, z);
  return warnai(g, hex);
}

function tabung(ra: number, rb: number, h: number, x: number, y: number, z: number, hex: string, seg = 14): G {
  const g = new THREE.CylinderGeometry(ra, rb, h, seg);
  g.translate(x, y, z);
  return warnai(g, hex);
}

function bola(r: number, x: number, y: number, z: number, hex: string, sy = 1, detail = 2): G {
  const g = new THREE.IcosahedronGeometry(r, detail);
  g.scale(1, sy, 1);
  g.translate(x, y, z);
  // normal bola yang halus
  const n = g.attributes.normal;
  const p = g.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < n.count; i++) {
    v.set(p.getX(i) - x, (p.getY(i) - y) / (sy * sy), p.getZ(i) - z).normalize();
    n.setXYZ(i, v.x, v.y, v.z);
  }
  return warnai(g, hex);
}

const gabung = (...b: G[]): G => {
  const g = mergeGeometries(b, false);
  if (!g) throw new Error("Bentuk tidak bisa digabung");
  b.forEach((q) => q.dispose());
  g.computeBoundingSphere();
  return g;
};

function monitor(x: number): G[] {
  return [
    kotak(0.24, 0.02, 0.16, x, 0.755, -0.17, C.gelap),
    kotak(0.05, 0.16, 0.04, x, 0.83, -0.19, C.gelap),
    kotak(0.62, 0.38, 0.035, x, 1.05, -0.18, C.gelap, 0.02),
    kotak(0.4, 0.018, 0.13, x, 0.756, 0.13, C.putih),
  ];
}

function lampu(x: number, z: number): G[] {
  const lengan = new THREE.BoxGeometry(0.022, 0.42, 0.022);
  lengan.rotateZ(-0.16);
  lengan.translate(x + 0.03, 0.95, z);
  const kap = new THREE.CylinderGeometry(0.045, 0.11, 0.1, 14);
  kap.rotateZ(-0.5);
  kap.translate(x + 0.1, 1.17, z + 0.02);
  return [tabung(0.075, 0.08, 0.02, x, 0.755, z, C.gelap), warnai(lengan, C.gelap), warnai(kap, C.gelap)];
}

/** posisi relatif layar dan bohlam terhadap meja, dipakai untuk bagian yang menyala */
export const LAYAR = { x: 0, y: 1.05, z: -0.16, w: 0.56, h: 0.32 };
export const BOHLAM = { x: -0.44, y: 1.12, z: -0.18 };

const kaktus = (s: number, x: number, y: number, z: number) => [
  bola(0.24 * s, x, y, z, C.hijau, 0.95),
  bola(0.19 * s, x + 0.17 * s, y + 0.13 * s, z + 0.06 * s, C.hijauMuda),
  bola(0.18 * s, x - 0.15 * s, y + 0.17 * s, z - 0.05 * s, C.hijauTua),
  bola(0.17 * s, x + 0.02 * s, y + 0.28 * s, z + 0.03 * s, C.hijauMuda),
];

function bentukTangga(naik: boolean, turun: boolean) {
  const b: G[] = [];
  const x = (arah: boolean) => (naik && turun ? (arah ? -0.25 : 0.25) : 0);
  const w = naik && turun ? 0.46 : 0.96;
  for (let i = 0; i < 8; i++) {
    const z = -0.45 + i * 0.11;
    if (naik) {
      const h = 0.065 * (i + 1);
      b.push(kotak(w, h, 0.11, x(true), h / 2, z, i % 2 ? C.kapur : C.putih));
      if (i % 3 === 1) b.push(kotak(w * 0.36, 0.012, 0.055, x(true), h + 0.006, z, C.mustar));
    }
    if (turun) {
      const h = 0.065 * (8 - i);
      b.push(kotak(w, h, 0.11, x(false), h / 2, z, i % 2 ? C.kapur : C.putih));
      if (i % 3 === 1) b.push(kotak(w * 0.36, 0.012, 0.055, x(false), h + 0.006, z, C.biru));
    }
  }
  b.push(kotak(1, 0.52, 0.2, 0, 0.26, 0.43, C.kapur));
  b.push(kotak(1, 0.02, 0.2, 0, 0.53, 0.43, C.mustar));
  return gabung(...b);
}

const RESEP: Record<Tipe, () => G> = {
  meja: () =>
    gabung(
      kotak(1.42, 0.05, 0.68, 0, 0.72, 0, C.kayu, 0.02),
      kotak(0.04, 0.7, 0.58, -0.66, 0.35, 0, C.putih),
      kotak(0.04, 0.7, 0.58, 0.66, 0.35, 0, C.putih),
      kotak(1.3, 0.34, 0.03, 0, 0.5, -0.28, C.putih),
      kotak(0.34, 0.5, 0.48, 0.46, 0.27, 0.02, C.kapur),
      kotak(0.14, 0.02, 0.012, 0.46, 0.42, 0.265, C.logam),
      ...monitor(LAYAR.x),
      ...lampu(-0.54, -0.2),
      tabung(0.036, 0.032, 0.085, 0.42, 0.79, 0.12, C.bata, 10),
      kotak(0.19, 0.025, 0.25, 0.56, 0.758, -0.08, C.biru),
    ),
  mejaDireksi: () =>
    gabung(
      kotak(2, 0.06, 0.95, 0, 0.73, 0, C.kayuTua, 0.025),
      kotak(0.5, 0.68, 0.8, -0.7, 0.35, 0, C.kayuTua, 0.02),
      kotak(0.5, 0.68, 0.8, 0.7, 0.35, 0, C.kayuTua, 0.02),
      kotak(1, 0.5, 0.03, 0, 0.45, -0.36, "#a87a4e"),
      ...monitor(LAYAR.x),
      ...lampu(-0.54, -0.2),
      kotak(0.32, 0.03, 0.42, 0.7, 0.775, -0.08, C.putih),
      kotak(0.26, 0.06, 0.04, 0.68, 0.79, -0.36, C.mustar),
      tabung(0.036, 0.032, 0.085, -0.82, 0.8, 0.12, C.putih, 10),
    ),
  kursi: () =>
    gabung(
      kotak(0.46, 0.08, 0.44, 0, 0.47, 0, C.kursi, 0.035),
      kotak(0.42, 0.44, 0.06, 0, 0.79, 0.22, C.kursi, 0.03),
      tabung(0.028, 0.028, 0.38, 0, 0.25, 0, C.logam, 8),
      tabung(0.05, 0.24, 0.05, 0, 0.045, 0, C.logam, 10),
    ),
  kursiTamu: () =>
    gabung(
      kotak(0.44, 0.06, 0.42, 0, 0.45, 0, C.mustar, 0.028),
      kotak(0.42, 0.36, 0.045, 0, 0.72, 0.2, C.mustar, 0.02),
      kotak(0.03, 0.44, 0.03, -0.18, 0.22, -0.16, C.kayuTua),
      kotak(0.03, 0.44, 0.03, 0.18, 0.22, -0.16, C.kayuTua),
      kotak(0.03, 0.44, 0.03, -0.18, 0.22, 0.17, C.kayuTua),
      kotak(0.03, 0.44, 0.03, 0.18, 0.22, 0.17, C.kayuTua),
    ),
  mejaRapat: () =>
    gabung(
      kotak(1, 0.055, 1, 0, 0.72, 0, C.kayu),
      kotak(0.5, 0.68, 0.36, 0, 0.35, 0, C.putih),
      kotak(0.62, 0.02, 0.12, 0, 0.757, 0, C.sage),
    ),
  sofa: () =>
    gabung(
      kotak(1.9, 0.26, 0.82, 0, 0.23, 0, C.bata, 0.08),
      kotak(1.9, 0.46, 0.24, 0, 0.5, -0.3, C.bata, 0.09),
      kotak(0.22, 0.42, 0.8, -0.85, 0.36, 0, C.bata, 0.09),
      kotak(0.22, 0.42, 0.8, 0.85, 0.36, 0, C.bata, 0.09),
      kotak(0.72, 0.14, 0.56, -0.37, 0.42, 0.08, "#d5957a", 0.06),
      kotak(0.72, 0.14, 0.56, 0.37, 0.42, 0.08, "#d5957a", 0.06),
    ),
  mejaKopi: () =>
    gabung(
      tabung(0.42, 0.42, 0.045, 0, 0.38, 0, C.kayu, 28),
      tabung(0.05, 0.2, 0.36, 0, 0.18, 0, C.gelap, 12),
      kotak(0.24, 0.02, 0.17, 0.08, 0.412, 0.05, C.biru),
    ),
  rak: () => {
    const warna = [C.sage, C.bata, C.mustar, C.biru, C.putih, "#94a894", C.kapur];
    const b: G[] = [
      kotak(1.2, 1.3, 0.025, 0, 0.65, -0.165, C.kapur),
      kotak(0.03, 1.3, 0.34, -0.585, 0.65, 0, C.putih),
      kotak(0.03, 1.3, 0.34, 0.585, 0.65, 0, C.putih),
    ];
    for (const y of [0.04, 0.46, 0.88, 1.29]) b.push(kotak(1.18, 0.028, 0.34, 0, y, 0, C.putih));
    [0.06, 0.48, 0.9].forEach((y, baris) => {
      let x = -0.55;
      for (let i = 0; x < 0.42; i++) {
        const w = 0.07 + ((i * 7 + baris * 3) % 4) * 0.022;
        const h = 0.24 + ((i * 5 + baris) % 3) * 0.035;
        if ((i + baris * 2) % 6 !== 4) b.push(kotak(w, h, 0.24, x + w / 2, y + h / 2, 0.02, warna[(i * 3 + baris * 2) % 7]));
        x += w + 0.012;
      }
    });
    return gabung(...b);
  },
  lemari: () =>
    gabung(
      kotak(1, 0.9, 0.43, 0, 0.47, 0, C.kapur, 0.015),
      kotak(0.012, 0.8, 0.01, 0, 0.47, 0.217, C.logam),
      kotak(0.02, 0.14, 0.02, -0.06, 0.52, 0.225, C.gelap),
      kotak(0.02, 0.14, 0.02, 0.06, 0.52, 0.225, C.gelap),
      kotak(0.3, 0.08, 0.22, -0.22, 0.96, 0, C.biru),
      bola(0.09, 0.28, 1.05, 0, C.hijau, 1, 1),
      tabung(0.06, 0.05, 0.1, 0.28, 0.96, 0, C.bata, 10),
    ),
  tanaman: () =>
    gabung(
      tabung(0.17, 0.13, 0.3, 0, 0.15, 0, C.putih, 16),
      tabung(0.02, 0.025, 0.3, 0, 0.42, 0, C.kayuTua, 6),
      ...kaktus(1.15, 0, 0.72, 0),
    ),
  kloset: () =>
    gabung(
      kotak(0.42, 0.4, 0.18, 0, 0.55, -0.26, C.putih, 0.03),
      tabung(0.2, 0.14, 0.38, 0, 0.2, 0.06, C.putih, 16),
      tabung(0.21, 0.21, 0.04, 0, 0.41, 0.06, C.kapur, 16),
    ),
  wastafel: () =>
    gabung(
      kotak(1, 0.78, 0.46, 0, 0.39, 0, C.kapur),
      kotak(1.02, 0.05, 0.5, 0, 0.8, 0, C.putih),
      tabung(0.17, 0.17, 0.02, 0, 0.832, 0.02, C.biru, 18),
      kotak(0.03, 0.16, 0.03, 0, 0.9, -0.18, C.logam),
    ),
  konter: () => gabung(kotak(1, 0.86, 0.56, 0, 0.43, 0, C.sage), kotak(1, 0.06, 0.62, 0, 0.89, 0, C.kayu)),
  kulkas: () =>
    gabung(
      kotak(0.74, 1.45, 0.66, 0, 0.725, 0, C.logam, 0.04),
      kotak(0.7, 0.012, 0.01, 0, 0.98, 0.332, C.gelap),
      kotak(0.03, 0.34, 0.03, -0.28, 0.7, 0.35, C.gelap),
      kotak(0.03, 0.2, 0.03, -0.28, 1.16, 0.35, C.gelap),
    ),
  tangga: () => bentukTangga(true, true),
  tanggaNaik: () => bentukTangga(true, false),
  tanggaTurun: () => bentukTangga(false, true),
  vending: () => gabung(
    kotak(1.1, 1.9, 0.85, 0, 0.95, 0, "#2b6656", 0.04),
    kotak(0.87, 1.28, 0.025, 0, 1.08, 0.44, "#d6e4d8"),
    ...Array.from({length: 12}, (_,i) => kotak(0.15, 0.22, 0.06, -0.3 + (i % 4) * 0.2, 1.52 - Math.floor(i / 4) * 0.32, 0.48, ["#e5ba70", "#e88768", "#8eb8c7", "#a9cc92"][i % 4], 0.02)),
    kotak(0.52, 0.22, 0.03, 0, 0.3, 0.45, C.gelap),
    kotak(0.22, 0.08, 0.035, 0, 0.31, 0.48, "#7ce7bc"),
  ),
  dropbox: () => gabung(
    kotak(1.05, 1.65, 0.8, 0, 0.825, 0, "#dca853", 0.04),
    ...Array.from({length: 9}, (_,i) => kotak(0.28, 0.39, 0.025, -0.33 + (i % 3) * 0.33, 1.35 - Math.floor(i / 3) * 0.48, 0.42, "#f2d89f", 0.012)),
    kotak(0.22, 0.18, 0.04, 0, 0.2, 0.43, C.gelap),
  ),
  lift: () =>
    gabung(
      kotak(2, 1.62, 0.1, 0, 0.81, -0.95, "#3b5b53"),
      kotak(0.1, 1.62, 2, -0.95, 0.81, 0, "#3b5b53"),
      kotak(0.1, 1.62, 2, 0.95, 0.81, 0, "#3b5b53"),
      kotak(0.34, 1.62, 0.1, -0.83, 0.81, 0.95, "#3b5b53"),
      kotak(0.34, 1.62, 0.1, 0.83, 0.81, 0.95, "#3b5b53"),
      kotak(2.06, 0.08, 2.06, 0, 1.64, 0, "#2b443e"),
      kotak(1.34, 0.18, 0.1, 0, 1.52, 0.95, "#3b5b53"),
      kotak(1.8, 0.02, 1.8, 0, 0.02, 0, C.kapur),
    ),
  kasur: () =>
    gabung(
      kotak(1.5, 0.22, 2, 0, 0.17, 0, C.kayuTua, 0.03),
      kotak(1.44, 0.2, 1.94, 0, 0.37, 0, C.kasur, 0.07),
      kotak(1.48, 0.1, 1.25, 0, 0.46, 0.36, C.biru, 0.045),
      kotak(0.58, 0.12, 0.36, -0.35, 0.52, -0.68, "#ffffff", 0.055),
      kotak(0.58, 0.12, 0.36, 0.35, 0.52, -0.68, "#ffffff", 0.055),
      kotak(1.5, 0.75, 0.08, 0, 0.45, -1, C.kayuTua, 0.03),
    ),
  panggung: () => gabung(kotak(1, 0.22, 1, 0, 0.11, 0, C.kayuTua)),
  mobil: () =>
    gabung(
      kotak(1.72, 0.52, 4.1, 0, 0.5, 0, "#ffffff", 0.2),
      kotak(1.5, 0.5, 2.1, 0, 0.93, 0.15, "#4a5a5c", 0.2),
      kotak(1.42, 0.1, 1.7, 0, 1.17, 0.15, "#ffffff", 0.05),
      ...[-1, 1].flatMap((x) =>
        [-1.25, 1.25].map((z) => {
          const g = new THREE.CylinderGeometry(0.32, 0.32, 0.2, 18);
          g.rotateZ(Math.PI / 2);
          g.translate(x * 0.78, 0.32, z);
          return warnai(g, "#2a3230");
        }),
      ),
      kotak(0.3, 0.1, 0.04, -0.6, 0.56, -2.04, "#fff3cf"),
      kotak(0.3, 0.1, 0.04, 0.6, 0.56, -2.04, "#fff3cf"),
    ),
  tv: () =>
    gabung(
      kotak(1.15, 0.72, 0.05, 0, 1.1, 0, C.gelap, 0.02),
      kotak(1.05, 0.62, 0.02, 0, 1.1, 0.035, "#5b7d79"),
      kotak(0.22, 0.12, 0.18, 0, 0.78, 0, C.gelap),
      kotak(0.44, 0.02, 0.16, 0, 0.725, 0, C.gelap),
    ),
  cermin: () =>
    gabung(
      kotak(0.85, 1.25, 0.05, 0, 1.05, 0, C.kayuTua, 0.05),
      kotak(0.72, 1.1, 0.02, 0, 1.05, 0.035, "#dcebe8"),
    ),
  koper: () =>
    gabung(
      kotak(0.58, 0.38, 0.38, 0, 0.2, 0, "#a45f45", 0.06),
      kotak(0.6, 0.04, 0.4, 0, 0.4, 0, C.kayuTua, 0.02),
      kotak(0.06, 0.12, 0.04, 0, 0.46, 0, C.logam),
    ),
  shower: () =>
    gabung(
      kotak(0.85, 0.06, 0.85, 0, 0.03, 0, C.putih),
      kotak(0.04, 1.7, 0.85, -0.4, 0.85, 0, "#c7dfdc"),
      kotak(0.85, 1.7, 0.04, 0, 0.85, -0.4, "#c7dfdc"),
      kotak(0.06, 1.55, 0.06, -0.36, 0.78, -0.36, C.logam),
      tabung(0.11, 0.11, 0.03, -0.36, 1.57, -0.36, C.logam),
    ),
  nakas: () =>
    gabung(
      kotak(0.42, 0.46, 0.38, 0, 0.23, 0, C.kayu, 0.02),
      kotak(0.34, 0.02, 0.01, 0, 0.3, 0.195, C.logam),
      tabung(0.09, 0.06, 0.12, 0, 0.53, 0, "#f8e7bd", 12),
      tabung(0.14, 0.14, 0.025, 0, 0.6, 0, C.kayuTua, 14),
    ),
  mejaRias: () =>
    gabung(
      kotak(1.1, 0.045, 0.5, 0, 0.72, 0, C.kayu),
      kotak(0.04, 0.7, 0.45, -0.5, 0.35, 0, C.putih),
      kotak(0.04, 0.7, 0.45, 0.5, 0.35, 0, C.putih),
      kotak(0.42, 0.5, 0.04, -0.28, 0.97, -0.2, C.kayuTua),
      tabung(0.08, 0.1, 0.16, 0.3, 0.82, 0, C.bata, 10),
    ),
  server: () => {
    const b: G[] = [kotak(0.66, 1.55, 0.95, 0, 0.775, 0, "#33423f", 0.02)];
    for (let i = 0; i < 6; i++) {
      b.push(kotak(0.54, 0.16, 0.02, 0, 0.26 + i * 0.22, 0.48, "#46595a"));
      b.push(kotak(0.05, 0.03, 0.012, -0.18, 0.26 + i * 0.22, 0.495, i % 3 === 1 ? "#ffcf6b" : "#6fe3ae"));
    }
    return gabung(...b);
  },
  papan: () =>
    gabung(
      kotak(1.6, 0.86, 0.05, 0, 1.1, 0, C.gelap, 0.015),
      kotak(1.5, 0.76, 0.02, 0, 1.1, 0.026, "#ffffff"),
      kotak(0.5, 0.03, 0.01, -0.36, 1.32, 0.04, C.sage),
      kotak(0.8, 0.03, 0.01, -0.21, 1.2, 0.04, C.kapur),
      kotak(0.04, 0.7, 0.04, -0.6, 0.35, 0, C.logam),
      kotak(0.04, 0.7, 0.04, 0.6, 0.35, 0, C.logam),
      kotak(0.05, 0.03, 0.4, -0.6, 0.015, 0, C.logam),
      kotak(0.05, 0.03, 0.4, 0.6, 0.015, 0, C.logam),
    ),
  mejaBundar: () =>
    gabung(
      tabung(0.52, 0.52, 0.05, 0, 0.72, 0, C.kayu, 30),
      tabung(0.04, 0.05, 0.68, 0, 0.36, 0, C.logam, 10),
      tabung(0.24, 0.28, 0.03, 0, 0.015, 0, C.logam, 18),
    ),
  etalase: () =>
    gabung(
      kotak(0.9, 0.72, 0.9, 0, 0.36, 0, C.putih, 0.02),
      kotak(0.94, 0.04, 0.94, 0, 0.74, 0, C.kayu),
      kotak(0.24, 0.26, 0.2, -0.22, 0.89, -0.16, C.bata, 0.02),
      kotak(0.2, 0.18, 0.2, 0.2, 0.85, -0.18, C.biru, 0.02),
      tabung(0.09, 0.09, 0.22, 0.18, 0.87, 0.2, C.mustar),
      kotak(0.28, 0.12, 0.2, -0.18, 0.82, 0.2, C.sage, 0.02),
    ),
  dok: () =>
    gabung(
      tabung(0.42, 0.45, 0.07, 0, 0.035, 0, C.gelap, 28),
      tabung(0.35, 0.35, 0.02, 0, 0.078, 0, C.logam, 28),
      kotak(0.34, 0.86, 0.1, 0, 0.43, 0.42, C.putih, 0.03),
      kotak(0.24, 0.16, 0.02, 0, 0.7, 0.36, C.gelap),
    ),
  bangku: () =>
    gabung(
      tabung(0.19, 0.19, 0.05, 0, 0.55, 0, C.mustar, 18),
      tabung(0.025, 0.025, 0.54, 0, 0.27, 0, C.logam, 8),
      tabung(0.17, 0.19, 0.025, 0, 0.012, 0, C.logam, 16),
    ),
  genset: () =>
    gabung(
      kotak(2.4, 1.1, 1.15, 0, 0.6, 0, C.mustar, 0.05),
      ...[0, 1, 2, 3, 4, 5].map((i) => kotak(0.9, 0.04, 0.02, -0.55, 0.38 + i * 0.1, 0.585, C.gelap)),
      kotak(0.6, 0.45, 0.02, 0.6, 0.72, 0.585, C.kapur),
      tabung(0.07, 0.07, 0.4, 0.85, 1.32, -0.2, C.logam),
    ),
  partisi: () => gabung(kotak(1, 0.42, 0.035, 0, 0.94, 0, C.sage)),
  karpet: () => gabung(kotak(1, 0.014, 1, 0, 0.008, 0, "#c7d6cb")),
  sekat: () => gabung(kotak(0.04, 1.15, 1.05, 0, 0.62, 0, C.sage)),
};

export function bentukBenda(t: Tipe): G {
  return RESEP[t]();
}

/* ------------------------------------------------------------------ */
/* Sosok orang: boneka kayu maket, tinggi sekitar 1,1 m, menghadap -z. */

function dariProfil(p: [number, number][], seg = 20): G {
  const g = new THREE.LatheGeometry(
    p.map(([x, y]) => new THREE.Vector2(x, y)),
    seg,
  );
  const q = g.toNonIndexed();
  q.deleteAttribute("uv");
  return q;
}

export function bentukOrang() {
  const badan = dariProfil([
    [0, 0],
    [0.19, 0],
    [0.215, 0.05],
    [0.21, 0.24],
    [0.185, 0.42],
    [0.135, 0.56],
    [0.07, 0.62],
    [0, 0.635],
  ]);
  const kepala = new THREE.SphereGeometry(0.165, 20, 14);
  kepala.deleteAttribute("uv");
  kepala.translate(0, 0.77, 0);

  const rambut = new THREE.SphereGeometry(0.182, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.5);
  rambut.deleteAttribute("uv");
  rambut.rotateX(0.42); // condong ke belakang, dahi terlihat
  rambut.translate(0, 0.785, 0.012);

  // kerudung: menutup kepala, wajah tetap terbuka, jatuh ke bahu
  const tudung = new THREE.SphereGeometry(0.193, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.64);
  tudung.rotateX(0.62);
  tudung.translate(0, 0.775, 0.02);
  const bahu = new THREE.CylinderGeometry(0.12, 0.215, 0.2, 20, 1, true);
  bahu.translate(0, 0.58, 0.004);
  const kerudung = mergeGeometries([tudung, bahu].map((g) => {
    const q = g.toNonIndexed();
    q.deleteAttribute("uv");
    return q;
  }))!;
  return { badan, kepala, rambut, kerudung };
}

/** Agen AI: robot kecil di dok pengisian. */
export function bentukRobot() {
  const badan = gabung(
    kotak(0.4, 0.36, 0.32, 0, 0.32, 0, "#4fb59b", 0.09),
    kotak(0.5, 0.36, 0.38, 0, 0.72, 0, "#f3f4ee", 0.13),
    kotak(0.38, 0.21, 0.03, 0, 0.72, -0.185, "#22312f", 0.012),
    tabung(0.012, 0.012, 0.14, 0, 0.96, 0, C.logam, 6),
    bola(0.036, 0, 1.05, 0, "#ffc861", 1, 1),
    kotak(0.07, 0.22, 0.12, -0.25, 0.34, 0, "#f3f4ee", 0.03),
    kotak(0.07, 0.22, 0.12, 0.25, 0.34, 0, "#f3f4ee", 0.03),
  );
  const mata = mergeGeometries(
    [-0.085, 0.085].map((x) => {
      const g = new THREE.CapsuleGeometry(0.022, 0.035, 3, 8);
      g.deleteAttribute("uv");
      g.translate(x, 0.725, -0.204);
      return g;
    }),
  )!;
  return { badan, mata };
}
