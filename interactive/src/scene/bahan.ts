/** Bahan maket. Semua permukaan membaca satu "peta lampu" supaya lampu meja benar-benar menerangi ruang. */
import * as THREE from "three";

export interface Seragam {
  /** maket tumbuh dari denah datar: 0 rata, 1 berdiri penuh */
  uNaik: { value: number };
  uAsal: { value: THREE.Vector2 };
  uRentang: { value: number };
  /** peta lampu: terang per titik lantai */
  uPeta: { value: THREE.Texture | null };
  uPetaKotak: { value: THREE.Vector4 };
  uLampu: { value: THREE.Color };
}

export function seragamBaru(): Seragam {
  return {
    uNaik: { value: 0 },
    uAsal: { value: new THREE.Vector2() },
    uRentang: { value: 60 },
    uPeta: { value: null },
    uPetaKotak: { value: new THREE.Vector4(0, 0, 1, 1) },
    uLampu: { value: new THREE.Color(0, 0, 0) },
  };
}

type Shader = Parameters<THREE.Material["onBeforeCompile"]>[0];

const GLSL_NAIK = /* glsl */ `
uniform float uNaik; uniform vec2 uAsal; uniform float uRentang;
float tinggiNaik(vec2 p) {
  float tunda = clamp(distance(p, uAsal) / uRentang, 0.0, 1.0) * 0.62;
  float t = clamp((uNaik - tunda) / 0.38, 0.0, 1.0);
  return 1.0 - pow(1.0 - t, 3.0);
}`;

function pasangNaik(sh: Shader, s: Seragam) {
  sh.uniforms.uNaik = s.uNaik;
  sh.uniforms.uAsal = s.uAsal;
  sh.uniforms.uRentang = s.uRentang;
  sh.vertexShader = sh.vertexShader
    .replace("#include <common>", `#include <common>\n${GLSL_NAIK}`)
    .replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>
      #ifdef USE_INSTANCING
        transformed.y *= max(0.0015, tinggiNaik(instanceMatrix[3].xz));
      #endif`,
    );
}

function pasangLampu(sh: Shader, s: Seragam) {
  sh.uniforms.uPeta = s.uPeta;
  sh.uniforms.uPetaKotak = s.uPetaKotak;
  sh.uniforms.uLampu = s.uLampu;
  sh.vertexShader = sh.vertexShader
    .replace("#include <common>", "#include <common>\nvarying vec3 vDunia;")
    .replace(
      "#include <project_vertex>",
      `#include <project_vertex>
      {
        vec4 w = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          w = instanceMatrix * w;
        #endif
        vDunia = (modelMatrix * w).xyz;
      }`,
    );
  sh.fragmentShader = sh.fragmentShader
    .replace(
      "#include <common>",
      `#include <common>
      varying vec3 vDunia; uniform sampler2D uPeta; uniform vec4 uPetaKotak; uniform vec3 uLampu;`,
    )
    .replace(
      "#include <emissivemap_fragment>",
      `#include <emissivemap_fragment>
      {
        float l = texture2D(uPeta, (vDunia.xz - uPetaKotak.xy) / uPetaKotak.zw).r;
        float atas = 0.5 + 0.5 * inverseTransformDirection(normal, viewMatrix).y;
        float tinggi = 1.0 - 0.75 * smoothstep(0.9, 2.2, vDunia.y);
        totalEmissiveRadiance += diffuseColor.rgb * uLampu * l * tinggi * (0.35 + 0.65 * atas);
      }`,
    );
}

/** Perabot dan dinding. `pudar` 1 = karton putih, 0 = warna penuh. */
export function bahanMaket(s: Seragam, pudar: { value: number }) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82 });
  m.onBeforeCompile = (sh) => {
    pasangNaik(sh, s);
    pasangLampu(sh, s);
    sh.uniforms.uPudar = pudar;
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform float uPudar;")
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        float terang = dot(diffuseColor.rgb, vec3(0.3, 0.55, 0.15));
        diffuseColor.rgb = mix(diffuseColor.rgb,
          mix(vec3(0.5, 0.52, 0.48), vec3(0.87, 0.87, 0.82), smoothstep(0.0, 0.5, terang)), uPudar);`,
      );
  };
  return m;
}

export function bahanBayangan(s: Seragam) {
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  m.onBeforeCompile = (sh) => pasangNaik(sh, s);
  return m;
}

/** Benda yang bergerak sendiri (orang, robot) atau lantai: tanpa efek naik. */
export function bahanLembut(s: Seragam, opsi: THREE.MeshStandardMaterialParameters = {}) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.85, ...opsi });
  m.onBeforeCompile = (sh) => pasangLampu(sh, s);
  return m;
}

/**
 * Alas status di bawah tiap meja. Warna baru merembes dari tengah seperti tinta,
 * jadi perubahan absen terlihat sebagai gerak, bukan sekadar berganti warna.
 */
export const UKURAN_ALAS = { w: 1.38, d: 1.62 };

export function bahanAlas(s: Seragam) {
  const m = new THREE.MeshStandardMaterial({
    roughness: 0.95,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  m.onBeforeCompile = (sh) => {
    pasangLampu(sh, s);
    sh.uniforms.uNaik = s.uNaik;
    sh.vertexShader = sh.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
        attribute vec3 aLama; attribute vec3 aBaru; attribute float aIsi;
        varying vec3 vLama; varying vec3 vBaru; varying float vIsi; varying vec2 vP;`,
      )
      .replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n vLama = aLama; vBaru = aBaru; vIsi = aIsi; vP = position.xz;",
      );
    sh.fragmentShader = sh.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        varying vec3 vLama; varying vec3 vBaru; varying float vIsi; varying vec2 vP; uniform float uNaik;
        float kotakTumpul(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        float d = kotakTumpul(vP, vec2(${(UKURAN_ALAS.w / 2).toFixed(3)}, ${(UKURAN_ALAS.d / 2).toFixed(3)}), 0.17);
        float aa = max(fwidth(d), 0.004);
        float dalam = 1.0 - smoothstep(-aa, aa, d);
        float garis = 1.0 - smoothstep(0.012, 0.012 + aa * 1.4, abs(d + 0.03));
        float rembes = 1.0 - smoothstep(vIsi * 1.3 - 0.16, vIsi * 1.3, length(vP));
        vec3 tinta = mix(vLama, vBaru, rembes);
        diffuseColor.rgb = mix(tinta, tinta * 0.62, garis);
        diffuseColor.a = dalam * smoothstep(0.35, 0.9, uNaik) * mix(0.9, 1.0, garis);
        if (diffuseColor.a < 0.01) discard;`,
      );
  };
  return m;
}

/** Tekstur bulatan cahaya lembut untuk bohlam dan riak. */
export function teksturPendar(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const x = c.getContext("2d")!;
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.18, "rgba(255,255,255,.55)");
  g.addColorStop(0.5, "rgba(255,255,255,.14)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

/** Tampilan layar komputer yang sedang dipakai. */
export function teksturLayar(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 224;
  c.height = 128;
  const x = c.getContext("2d")!;
  x.fillStyle = "#f4faf8";
  x.fillRect(0, 0, 224, 128);
  x.fillStyle = "#2f7d68";
  x.fillRect(0, 0, 224, 15);
  x.fillStyle = "#cfe1da";
  x.fillRect(0, 15, 48, 113);
  x.fillStyle = "#9fbdb2";
  for (let i = 0; i < 5; i++) x.fillRect(10, 28 + i * 18, 28, 6);
  const warna = ["#35a574", "#cfdcd6", "#cfdcd6", "#e0852f", "#cfdcd6"];
  for (let i = 0; i < 5; i++) {
    x.fillStyle = warna[i];
    x.fillRect(62, 28 + i * 18, 10, 9);
    x.fillStyle = "#b9cbc4";
    x.fillRect(80, 30 + i * 18, 122 - ((i * 37) % 60), 6);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
