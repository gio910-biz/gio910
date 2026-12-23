/** Cahaya mengikuti jam kantor: pagi hangat, siang netral, sore keemasan, malam lampu meja. */
import * as THREE from "three";
import type { Papan } from "./gambar";

interface Kunci {
  t: number;
  matahari: string;
  daya: number;
  langit: string;
  tanah: string;
  sekitar: number;
  latarA: string;
  latarB: string;
  /** kekuatan lampu meja */
  lampu: number;
}

const HARI: Kunci[] = [
  { t: 360, matahari: "#ffc6a0", daya: 1.2, langit: "#c3d2e6", tanah: "#a99c8d", sekitar: 1.25, latarA: "#c9ced6", latarB: "#a5afbd", lampu: 0.95 },
  { t: 420, matahari: "#ffd6ae", daya: 2.0, langit: "#d3e0ea", tanah: "#c4b69f", sekitar: 1.45, latarA: "#dbe0dd", latarB: "#bac8c8", lampu: 0.62 },
  { t: 510, matahari: "#ffeacb", daya: 2.45, langit: "#dfeaee", tanah: "#cfc3ad", sekitar: 1.55, latarA: "#e2e8e1", latarB: "#c1d0cb", lampu: 0.42 },
  { t: 720, matahari: "#fff8ec", daya: 2.6, langit: "#e4eef2", tanah: "#d2c8b4", sekitar: 1.65, latarA: "#e6ebe5", latarB: "#c8d5d0", lampu: 0.32 },
  { t: 930, matahari: "#ffe6bd", daya: 2.4, langit: "#dce6ec", tanah: "#cdbea5", sekitar: 1.5, latarA: "#e5e5da", latarB: "#c8cdc2", lampu: 0.42 },
  { t: 1040, matahari: "#ffbd84", daya: 1.95, langit: "#c9cfe0", tanah: "#b79f8b", sekitar: 1.2, latarA: "#dccfc2", latarB: "#b3abab", lampu: 0.8 },
  { t: 1085, matahari: "#e59b86", daya: 0.95, langit: "#93a3c8", tanah: "#7f7684", sekitar: 0.9, latarA: "#8b8c9f", latarB: "#5a6680", lampu: 1.25 },
  { t: 1120, matahari: "#8fa9dc", daya: 0.55, langit: "#6d86b8", tanah: "#4d5468", sekitar: 0.72, latarA: "#4a5b75", latarB: "#2b3a52", lampu: 1.6 },
];
const MALAM: Kunci = { ...HARI[HARI.length - 1], t: 1140 };

const a = new THREE.Color();
const b = new THREE.Color();
const v = new THREE.Vector3();
const campur = (p: string, q: string, f: number, ke: THREE.Color) => ke.copy(a.set(p)).lerp(b.set(q), f);

export class Cahaya {
  readonly matahari = new THREE.DirectionalLight(0xffffff, 2);
  readonly langit = new THREE.HemisphereLight(0xffffff, 0xffffff, 1);
  readonly latarA = new THREE.Color();
  readonly latarB = new THREE.Color();
  lampu = 0;
  /** 0 siang, 1 malam */
  gelap = 0;
  private arah = new THREE.Vector3();
  private papan: Papan = { x: 0, z: 0, w: 80, d: 40 };

  constructor(petaBayangan: number) {
    const m = this.matahari;
    m.castShadow = true;
    m.shadow.mapSize.set(petaBayangan, petaBayangan);
    m.shadow.radius = petaBayangan > 2048 ? 5 : 3;
    m.shadow.bias = -0.0004;
    m.shadow.normalBias = 0.045;
  }

  bingkai(p: Papan) {
    this.papan = p;
    this.matahari.target.position.set(p.x + p.w / 2, 0, p.z + p.d / 2);
    this.matahari.target.updateMatrixWorld();
    this.letak();
  }

  /** kamera bayangan dipaskan ke papan dari arah matahari saat ini, tidak ada sudut yang terlewat */
  private letak() {
    const { matahari: m, papan: p } = this;
    m.position.copy(m.target.position).addScaledVector(this.arah, 100);
    m.updateMatrixWorld();
    const s = m.shadow.camera;
    s.position.copy(m.position);
    s.lookAt(m.target.position);
    s.updateMatrixWorld();
    let kx = 0;
    let ky = 0;
    for (const x of [p.x - 1, p.x + p.w + 1])
      for (const z of [p.z - 1, p.z + p.d + 1])
        for (const y of [-0.8, 1.7]) {
          v.set(x, y, z).applyMatrix4(s.matrixWorldInverse);
          kx = Math.max(kx, Math.abs(v.x));
          ky = Math.max(ky, Math.abs(v.y));
        }
    s.left = -kx;
    s.right = kx;
    s.top = ky;
    s.bottom = -ky;
    s.near = 30;
    s.far = 170;
    s.updateProjectionMatrix();
  }

  atur(menit: number) {
    const t = menit < 300 || menit > 1120 ? 1121 : Math.max(360, menit);
    let i = HARI.findIndex((k) => k.t > t);
    const q = i < 0 ? MALAM : HARI[i];
    if (i < 0) i = HARI.length;
    const p = HARI[Math.max(0, i - 1)];
    const f = q.t === p.t ? 0 : Math.min(1, Math.max(0, (t - p.t) / (q.t - p.t)));
    const n = (x: number, y: number) => x + (y - x) * f;

    campur(p.matahari, q.matahari, f, this.matahari.color);
    this.matahari.intensity = n(p.daya, q.daya);
    campur(p.langit, q.langit, f, this.langit.color);
    campur(p.tanah, q.tanah, f, this.langit.groundColor);
    this.langit.intensity = n(p.sekitar, q.sekitar);
    campur(p.latarA, q.latarA, f, this.latarA);
    campur(p.latarB, q.latarB, f, this.latarB);
    this.lampu = n(p.lampu, q.lampu);
    this.gelap = THREE.MathUtils.smoothstep(t, 1050, 1110);

    // timur di kanan (+x); lintasan condong ke utara supaya bayangan jatuh ke arah pengamat
    const th = Math.PI * Math.min(1, Math.max(0, (t - 330) / 780));
    this.arah.set(Math.cos(th) * 0.85, 0.5 + Math.sin(th) * 0.75, -0.42 - Math.sin(th) * 0.2);
    if (t > 1085) this.arah.lerp(new THREE.Vector3(-0.4, 1, -0.5), (Math.min(t, 1120) - 1085) / 35);
    this.arah.normalize();
    this.letak();
  }
}
