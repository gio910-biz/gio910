import * as THREE from "three";
import { ruangDari, type Lantai } from "../data";
import { useIoT, ruteParkir } from "../lib/iot";
import type { Jalur, Titik } from "./jalur";

const V = new THREE.Vector3();
const Q = new THREE.Quaternion();
const S = new THREE.Vector3();
const M = new THREE.Matrix4();
const C = new THREE.Color();
const NOL = new THREE.Matrix4().makeScale(0, 0, 0);

/** Lapisan operasional: data sensor, parkir, jalur kartu, dan penanda ruang. */
export class LapisanIoT {
  private grup = new THREE.Group();
  private parkir: THREE.InstancedMesh | null = null;
  private alas: THREE.InstancedMesh | null = null;
  private mobil = new THREE.Mesh();
  private rute: THREE.Line | null = null;
  private sorot: THREE.Mesh | null = null;
  private marker: THREE.Group[] = [];
  private gerak: { id: string; slot: string; keluar: boolean; mulai: number; rute: [number, number][] } | null = null;
  private gerakId = "";
  private markerCone: THREE.BufferGeometry | null = null;
  private markerRing: THREE.BufferGeometry | null = null;
  private markerMat = new Map<string, THREE.Material>();
  private lepas: () => void;
  private bahan: THREE.Material[] = [];
  private geo: THREE.BufferGeometry[] = [];
  private carGeo: THREE.BufferGeometry;
  private waktu = 0;
  private sensorMesh: THREE.InstancedMesh | null = null;

  constructor(grup: THREE.Group, private F: Lantai, private jalur: Jalur, carGeo: THREE.BufferGeometry) {
    this.carGeo = carGeo;
    this.markerCone = this.geometry(new THREE.ConeGeometry(0.23, 0.65, 12));
    this.markerRing = this.geometry(new THREE.RingGeometry(0.42, 0.51, 24).rotateX(-Math.PI / 2));
    for (const w of ["#3f93c9", "#dba14f"]) this.markerMat.set(w, this.material(new THREE.MeshStandardMaterial({ color: w, roughness: 0.55 })));
    grup.add(this.grup);
    this.buat();
    this.lepas = useIoT.subscribe(() => this.sinkron());
    this.sinkron();
  }

  private material(m: THREE.Material) { this.bahan.push(m); return m; }
  private geometry(g: THREE.BufferGeometry) { this.geo.push(g); return g; }

  private buat() {
    const s = useIoT.getState();
    const sensor = s.sensor.filter((q) => q.lantai === this.F.indeks && q.jenis === "ruang");
    const m = new THREE.InstancedMesh(
      this.geometry(new THREE.SphereGeometry(0.13, 8, 6)),
      this.material(new THREE.MeshBasicMaterial({ color: "#ffffff" })),
      sensor.length,
    );
    sensor.forEach((q, i) => {
      M.makeTranslation(q.x, 0.16, q.z);
      m.setMatrixAt(i, M);
      m.setColorAt(i, C.set(q.online ? "#1b674c" : "#d96a45"));
    });
    this.sensorMesh = m;
    m.userData.sensor = sensor;
    m.frustumCulled = false;
    this.grup.add(m);

    if (this.F.indeks === 0) {
      const n = s.parkir.length;
      this.alas = new THREE.InstancedMesh(
        this.geometry(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)),
        this.material(new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.3, depthWrite: false })), n,
      );
      this.parkir = new THREE.InstancedMesh(this.carGeo, this.material(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 })), n);
      this.parkir.castShadow = true;
      this.parkir.receiveShadow = true;
      this.parkir.frustumCulled = false;
      this.parkir.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      this.grup.add(this.alas, this.parkir);
      this.mobil = new THREE.Mesh(this.carGeo, this.material(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 })));
      this.mobil.visible = false;
      this.mobil.castShadow = true;
      this.grup.add(this.mobil);
    }
  }

  private sinkron() {
    const s = useIoT.getState();
    if (this.sensorMesh) (this.sensorMesh.userData.sensor as typeof s.sensor).forEach((q, i) => {
      const aktual = s.sensor.find((v) => v.id === q.id);
      this.sensorMesh!.setColorAt(i, C.set(aktual?.online ? "#1b674c" : "#d96a45"));
    });
    if (this.sensorMesh?.instanceColor) this.sensorMesh.instanceColor.needsUpdate = true;
    if (this.alas && this.parkir) {
      s.parkir.forEach((p, i) => {
        M.compose(V.set(p.x, 0.038, p.z), Q.identity(), S.set(p.w - 0.1, 1, p.d - 0.1));
        this.alas!.setMatrixAt(i, M);
        const fokus = s.fokus?.jenis === "parkir" && s.fokus.id === p.id;
        this.alas!.setColorAt(i, C.set(fokus ? "#ffd58c" : p.plat ? "#35a574" : "#f3f8ef"));
        M.compose(V.set(p.x, 0.04, p.z), Q.setFromAxisAngle(V.set(0, 1, 0), p.w > p.d ? Math.PI / 2 : 0), S.setScalar(1));
        this.parkir!.setMatrixAt(i, p.plat ? M : NOL);
        this.parkir!.setColorAt(i, C.set(["#ffffff", "#92aeb8", "#d58f72", "#657e74"][i % 4]));
      });
      this.alas.instanceMatrix.needsUpdate = this.parkir.instanceMatrix.needsUpdate = true;
      this.alas.instanceColor!.needsUpdate = this.parkir.instanceColor!.needsUpdate = true;
    }
    const e = s.log[0];
    if (e && !e.id.startsWith("seed-") && e.id !== this.gerakId && e.slot && e.jenis.startsWith("parkir.")) {
      const slot = s.parkir.find((q) => q.id === e.slot);
      if (slot) { this.gerakId = e.id; this.gerak = { id: e.id, slot: slot.id, keluar: e.jenis === "parkir.keluar", mulai: performance.now(), rute: ruteParkir(slot, e.jenis === "parkir.keluar") }; }
    }
    this.marker.forEach((m) => this.grup.remove(m));
    this.marker = [];
    for (const k of s.kartu) {
      if (!k.aktif || !k.lokasi || k.lokasi.lantai !== this.F.indeks) continue;
      const r = ruangDari(k.lokasi.lantai, k.lokasi.ruang);
      if (!r) continue;
      const g = new THREE.Group();
      const warna = k.jenis === "tamu" ? "#3f93c9" : "#dba14f";
      const pin = new THREE.Mesh(this.markerCone!, this.markerMat.get(warna)!);
      pin.rotation.z = Math.PI;
      pin.position.y = 1.55;
      const ring = new THREE.Mesh(this.markerRing!, this.markerMat.get(warna)!);
      ring.position.y = 0.06;
      g.add(pin, ring);
      g.position.set(r.x + r.w / 2, 0, r.y + r.d / 2);
      g.userData.kartu = k.id;
      this.marker.push(g);
      this.grup.add(g);
    }
    this.gambarRute();
  }

  private gambarRute() {
    if (this.rute) { this.grup.remove(this.rute); this.rute.geometry.dispose(); (this.rute.material as THREE.Material).dispose(); this.rute = null; }
    if (this.sorot) { this.grup.remove(this.sorot); this.sorot.geometry.dispose(); (this.sorot.material as THREE.Material).dispose(); this.sorot = null; }
    const f = useIoT.getState().fokus;
    if (!f || f.lantai !== this.F.indeks) return;
    const r = f.ruang ? ruangDari(f.lantai, f.ruang) : null;
    if (r && (f.jenis === "ruang" || f.jenis === "stok")) {
      const g = new THREE.EdgesGeometry(new THREE.BoxGeometry(r.w - 0.05, 0.03, r.d - 0.05));
      this.sorot = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: "#dca14a" })) as unknown as THREE.Mesh;
      this.sorot.position.set(r.x + r.w / 2, 0.08, r.y + r.d / 2);
      this.grup.add(this.sorot);
    }
    if (f.jenis !== "kartu") return;
    const k = useIoT.getState().kartu.find((q) => q.id === f.id);
    if (!k?.lokasi || k.lokasi.lantai !== this.F.indeks) return;
    const asal = ruangDari(this.F.indeks, k.lokasi.ruang);
    const tujuan = ruangDari(this.F.indeks, k.tujuan);
    if (!asal) return;
    let t: Titik | null = null;
    if (tujuan && tujuan.kunci !== asal.kunci) t = { x: tujuan.px, z: tujuan.py };
    else if (k.tujuanLantai !== this.F.indeks) {
      const lift = this.F.ruang.filter((q) => q.jenis === "lift").sort((a, b) => Math.hypot(a.px - asal.px, a.py - asal.py) - Math.hypot(b.px - asal.px, b.py - asal.py))[0];
      if (lift) t = { x: lift.px, z: lift.py };
    }
    if (!t) return;
    const rute = this.jalur.antara({ x: asal.px, z: asal.py }, t);
    if (!rute) return;
    const pts = rute.map((p) => new THREE.Vector3(p.x, 0.09, p.z));
    this.rute = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineDashedMaterial({ color: k.jenis === "tamu" ? "#2b83ba" : "#d18b2f", dashSize: 0.5, gapSize: 0.3, depthWrite: false, transparent: true }));
    this.rute.computeLineDistances();
    this.grup.add(this.rute);
  }

  update(dt: number) {
    this.waktu += dt;
    const g = this.gerak;
    if (g) {
      const t = Math.min(1, (performance.now() - g.mulai) / 7000);
      const seg = g.rute;
      const panjang = seg.slice(1).map((p, i) => Math.hypot(p[0] - seg[i][0], p[1] - seg[i][1]));
      const total = panjang.reduce((a, b) => a + b, 0);
      let d = t * total;
      let i = 0;
      while (i < panjang.length - 1 && d > panjang[i]) d -= panjang[i++];
      const a = seg[i]; const b = seg[i + 1];
      const f = d / Math.max(0.001, panjang[i]);
      this.mobil.visible = t < 1;
      this.mobil.position.set(a[0] + (b[0] - a[0]) * f, 0.08, a[1] + (b[1] - a[1]) * f);
      this.mobil.rotation.y = Math.atan2(-(b[0] - a[0]), -(b[1] - a[1]));
      if (t >= 1) { this.gerak = null; this.sinkron(); }
      if (this.parkir) {
        const i = useIoT.getState().parkir.findIndex((p) => p.id === g.slot);
        if (i >= 0 && !g.keluar && t < 1) { this.parkir.setMatrixAt(i, NOL); this.parkir.instanceMatrix.needsUpdate = true; }
      }
    }
    for (const m of this.marker) m.children[0].position.y = 1.55 + Math.sin(performance.now() * 0.002 + m.position.x) * 0.07;
    if (this.rute && this.rute.material instanceof THREE.LineDashedMaterial) this.rute.material.opacity = 0.65 + Math.sin(this.waktu * 2) * 0.25;
  }

  tembak(sinar: THREE.Raycaster): string | null {
    for (const g of this.marker) {
      if (sinar.intersectObject(g, true).length) return g.userData.kartu;
    }
    return null;
  }

  buang() {
    this.lepas();
    this.grup.removeFromParent();
    this.bahan.forEach((m) => m.dispose());
    this.geo.forEach((g) => g.dispose());
    if (this.rute) { this.rute.geometry.dispose(); (this.rute.material as THREE.Material).dispose(); }
    if (this.sorot) { this.sorot.geometry.dispose(); (this.sorot.material as THREE.Material).dispose(); }
  }
}
