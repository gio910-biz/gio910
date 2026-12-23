/**
 * Denah 3D. Kelas ini hanya membaca store absensi: setiap perubahan catatan atau jam
 * dihitung ulang lewat statusDari(), lalu mengubah alas meja, lampu, layar, dan sosok.
 */
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { LANTAI, ruangDari, type Lantai } from "../data";
import { useIoT } from "../lib/iot";
import { LapisanIoT } from "./iot";
import { WARNA_STATUS, diMeja, statusDari, useAbsensi, type Keadaan, type Status } from "../lib/absensi";
import {
  UKURAN_ALAS,
  bahanAlas,
  bahanBayangan,
  bahanLembut,
  bahanMaket,
  seragamBaru,
  teksturLayar,
  teksturPendar,
} from "./bahan";
import { BOHLAM, LAYAR, bentukBenda, bentukOrang, bentukRobot } from "./bentuk";
import { Cahaya } from "./cahaya";
import { cetakNama, gambarLantai, papanDari, ruasDinding, type Papan } from "./gambar";
import { Jalur, titikKursi, type Titik } from "./jalur";
import { tataLantai, type Benda, type Meja, type Tata, type Tipe } from "./tata";

const TINGGI_DINDING = 0.92;
const TINGGI_DUDUK = 0.5;
const SKALA_ORANG = 1.14;
const AZIMUT = 0.64;
const POLAR = 0.84;
const FOV = 24;

const KEMEJA = ["#f3f1e8", "#d3e0e8", "#e6d3b0", "#9fb6c6", "#bccdb6", "#8aa0b2", "#dcbba4", "#64798b", "#cbc3da", "#e9e3d3"];
const KULIT = ["#c98f62", "#b87d52", "#d7a177", "#aa7049", "#e0b08a"];
const RAMBUT = ["#2b2420", "#3a2f28", "#1f1c1b", "#4a3a30"];
const KERUDUNG = ["#a9c0b2", "#cbaaa0", "#8fa6bd", "#dccca9", "#7d8f86", "#b9a5c4", "#5c7079"];

interface Sosok {
  mode: "tiada" | "datang" | "duduk" | "pergi";
  t: number;
  lama: number;
  tunda: number;
  rute: Titik[];
  kum: number[];
  lift: number;
  tampil: number;
  x: number;
  y: number;
  z: number;
  r: number;
  fase: number;
  kerudung: boolean;
}

interface Kursi {
  id: string;
  meja: Meja;
  titik: Titik;
  status: Status;
  isi: number;
  lampu: number;
  kartu: number;
  sosok: Sosok;
  /** sel peta lampu yang diterangi meja ini */
  sel: Int32Array;
  bobot: Float32Array;
}

interface Label {
  el: HTMLElement;
  p: THREE.Vector3;
  utama: number;
  lebar: number;
  ringkas: number;
  tinggi: number;
  keadaan: "penuh" | "ringkas" | "sembunyi";
}

/** Jendela gerbang: posisi layar (piksel kanvas) tiap sosok di lantai aktif. */
interface LabelAbsen {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Bingkai {
  kiri: number;
  kanan: number;
  atas: number;
  bawah: number;
}

interface Terbang {
  t: number;
  lama: number;
  dari: { sasaran: THREE.Vector3; s: THREE.Spherical };
  ke: { sasaran: THREE.Vector3; s: THREE.Spherical };
}

const V = new THREE.Vector3();
const V2 = new THREE.Vector3();
const M = new THREE.Matrix4();
const M2 = new THREE.Matrix4();
const Q = new THREE.Quaternion();
const E = new THREE.Euler();
const S = new THREE.Vector3();
const K = new THREE.Color();
const NOL = new THREE.Matrix4().makeScale(0, 0, 0);

const halus = (t: number) => t * t * (3 - 2 * t);
const redam = (a: number, b: number, laju: number, dt: number) => a + (b - a) * (1 - Math.exp(-laju * dt));
const sudut = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

function cincinTumpul(w: number, d: number, tebal: number, r: number) {
  const garis = (s: THREE.Path, a: number, b: number, q: number) => {
    s.moveTo(-a + q, -b);
    s.lineTo(a - q, -b);
    s.absarc(a - q, -b + q, q, -Math.PI / 2, 0, false);
    s.lineTo(a, b - q);
    s.absarc(a - q, b - q, q, 0, Math.PI / 2, false);
    s.lineTo(-a + q, b);
    s.absarc(-a + q, b - q, q, Math.PI / 2, Math.PI, false);
    s.lineTo(-a, -b + q);
    s.absarc(-a + q, -b + q, q, Math.PI, Math.PI * 1.5, false);
  };
  const luar = new THREE.Shape();
  garis(luar, w / 2, d / 2, r);
  const lubang = new THREE.Path();
  garis(lubang, w / 2 - tebal, d / 2 - tebal, Math.max(0.01, r - tebal));
  luar.holes.push(lubang);
  return new THREE.ShapeGeometry(luar, 8).rotateX(-Math.PI / 2);
}

export class Denah {
  /** dipanggil setiap lantai selesai dibangun (null saat sedang berganti) */
  saatBangun: (lantai: number | null) => void = () => {};
  /** 0 siang, 1 malam; untuk warna teks di atas adegan */
  saatGelap: (gelap: boolean) => void = () => {};

  private renderer: THREE.WebGLRenderer;
  private adegan = new THREE.Scene();
  private kamera = new THREE.PerspectiveCamera(FOV, 1, 4, 800);
  private kontrol: OrbitControls;
  private cahaya: Cahaya;
  private seragam = seragamBaru();
  private pudar = { value: 0.8 };
  private bahan: {
    hidup: THREE.MeshStandardMaterial;
    pucat: THREE.MeshStandardMaterial;
    bayang: THREE.MeshDepthMaterial;
    alas: THREE.MeshStandardMaterial;
    orang: THREE.MeshStandardMaterial;
    robot: THREE.MeshStandardMaterial;
    mata: THREE.MeshBasicMaterial;
    layar: THREE.MeshBasicMaterial;
    bohlam: THREE.MeshBasicMaterial;
    pendar: THREE.MeshBasicMaterial;
    kartu: THREE.MeshStandardMaterial;
    nama: THREE.MeshBasicMaterial;
    cincin: THREE.MeshBasicMaterial;
    cincinSorot: THREE.MeshBasicMaterial;
  };
  private bentuk = new Map<Tipe, THREE.BufferGeometry>();
  private orangGeo = bentukOrang();
  private robotGeo = bentukRobot();

  private F!: Lantai;
  private P!: Papan;
  private tata!: Tata;
  private jalur!: Jalur;
  private grup: THREE.Group | null = null;
  private buangan: { dispose(): void }[] = [];
  private kursi: Kursi[] = [];
  private indeks = new Map<string, number>();
  private mesh: Record<
    "alas" | "layar" | "bohlam" | "pendar" | "kartu" | "badan" | "kepala" | "rambut" | "kerudung",
    THREE.InstancedMesh
  > | null = null;
  private robot: { badan: THREE.InstancedMesh; mata: THREE.InstancedMesh } | null = null;
  private pintuLift: { kiri: THREE.Mesh; kanan: THREE.Mesh; buka: number; x: number; z: number }[] = [];
  private sentuh: THREE.InstancedMesh | null = null;
  private peta: { data: Uint8Array; jumlah: Float32Array; tekstur: THREE.DataTexture } | null = null;
  private cincinPilih: THREE.Mesh;
  private cincinSorot: THREE.Mesh;
  private riak: { mesh: THREE.Mesh; bahan: THREE.MeshBasicMaterial; t: number }[] = [];
  private iot: LapisanIoT | null = null;

  private label = new Map<string, Label>();
  private bingkai: Bingkai = { kiri: 0, kanan: 0, atas: 0, bawah: 0 };
  private terbang: Terbang | null = null;
  private dariAtas = false;
  private lantaiTuju = -1;
  private naik = 0;
  private naikKe = 1;
  private menit: number;
  private waktu = 0;
  private terakhir = performance.now();
  private bayangKotor = true;
  private lampuKotor = true;
  private diamKotor = true;
  private rata = 16;
  private bingkaiKe = 0;
  private lebar = 1;
  private tinggi = 1;
  private penunjuk = { x: 0, y: 0, ada: false, baru: false, bx: 0, by: 0, bt: 0 };
  private sinar = new THREE.Raycaster();
  private raf = 0;
  private lepas: (() => void)[] = [];
  private mati = false;

  constructor(
    private wadah: HTMLElement,
    private tenang: boolean,
  ) {
    const r = (this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" }));
    const kecil = Math.min(window.innerWidth, window.innerHeight) < 600;
    r.setPixelRatio(Math.min(window.devicePixelRatio, kecil ? 1.75 : 2));
    r.toneMapping = THREE.NeutralToneMapping;
    r.toneMappingExposure = 0.92;
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFShadowMap;
    r.shadowMap.autoUpdate = false;
    r.setClearColor(0x000000, 0);
    r.domElement.classList.add("kai-floor");
    wadah.appendChild(r.domElement);

    this.cahaya = new Cahaya(kecil ? 2048 : 3072);
    this.adegan.add(this.cahaya.matahari, this.cahaya.matahari.target, this.cahaya.langit);
    const pm = new THREE.PMREMGenerator(r);
    this.adegan.environment = pm.fromScene(new RoomEnvironment(), 0.035).texture;
    pm.dispose();

    const s = this.seragam;
    const pendar = teksturPendar();
    const layar = teksturLayar();
    this.bahan = {
      hidup: bahanMaket(s, { value: 0 }),
      pucat: bahanMaket(s, this.pudar),
      bayang: bahanBayangan(s),
      alas: bahanAlas(s),
      orang: bahanLembut(s, { roughness: 0.7 }),
      robot: bahanLembut(s, { vertexColors: true, roughness: 0.55 }),
      mata: new THREE.MeshBasicMaterial(),
      layar: new THREE.MeshBasicMaterial({ map: layar }),
      bohlam: new THREE.MeshBasicMaterial(),
      pendar: new THREE.MeshBasicMaterial({
        map: pendar,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
      kartu: bahanLembut(s, { side: THREE.DoubleSide }),
      nama: new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, color: "#3d6459" }),
      cincin: new THREE.MeshBasicMaterial({ color: "#12352c", transparent: true, depthWrite: false }),
      cincinSorot: new THREE.MeshBasicMaterial({ color: "#12352c", transparent: true, opacity: 0.4, depthWrite: false }),
    };

    const garis = cincinTumpul(1.66, 1.9, 0.085, 0.3);
    this.cincinPilih = new THREE.Mesh(garis, this.bahan.cincin);
    this.cincinSorot = new THREE.Mesh(garis, this.bahan.cincinSorot);
    this.cincinPilih.visible = this.cincinSorot.visible = false;
    this.cincinPilih.renderOrder = this.cincinSorot.renderOrder = 4;
    this.adegan.add(this.cincinPilih, this.cincinSorot);
    const lingkar = new THREE.RingGeometry(0.93, 1, 72).rotateX(-Math.PI / 2);
    for (let i = 0; i < 8; i++) {
      const b = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, opacity: 0 });
      const m = new THREE.Mesh(lingkar, b);
      m.visible = false;
      m.renderOrder = 5;
      this.adegan.add(m);
      this.riak.push({ mesh: m, bahan: b, t: 1 });
    }

    const k = (this.kontrol = new OrbitControls(this.kamera, r.domElement));
    k.enableDamping = !tenang;
    k.dampingFactor = 0.07;
    k.rotateSpeed = 0.55;
    k.zoomSpeed = 0.9;
    k.screenSpacePanning = false;
    k.zoomToCursor = true;
    k.minDistance = 14;
    k.minPolarAngle = 0.02;
    k.maxPolarAngle = 1.3;
    k.addEventListener("start", () => {
      this.terbang = null;
      this.dariAtas = false;
    });
    r.domElement.tabIndex = 0;
    r.domElement.setAttribute("role", "img");
    k.listenToKeyEvents(r.domElement);

    this.pasangPenunjuk();
    const ro = new ResizeObserver(() => this.ukur());
    ro.observe(wadah);
    this.lepas.push(() => ro.disconnect());
    this.ukur();

    const awal = useAbsensi.getState();
    this.menit = awal.sekarang;
    this.cahaya.atur(this.menit);
    this.lepas.push(useAbsensi.subscribe((kini, lalu) => this.sinkron(kini, lalu)));
    this.lantaiTuju = awal.lantai;

    // nama ruang digambar di kanvas, jadi hurufnya harus sudah siap
    const huruf = Promise.all([
      document.fonts.load("600 40px 'Archivo Variable'"),
      document.fonts.load("750 40px 'Archivo Variable'"),
    ]).catch(() => undefined);
    void Promise.race([huruf, new Promise((ok) => window.setTimeout(ok, 1500))]).then(() => {
      if (this.mati) return;
      this.bangun(this.lantaiTuju);
      this.semua(0);
      if (awal.dipilih) window.setTimeout(() => !this.mati && this.hampiri(awal.dipilih!, 2.4), tenang ? 0 : 900);
      this.terakhir = performance.now();
      this.raf = requestAnimationFrame(this.putaran);
    });
  }

  /* ---------------------------------------------------------------- */
  /* Membangun lantai                                                  */

  private geo(t: Tipe) {
    let g = this.bentuk.get(t);
    if (!g) this.bentuk.set(t, (g = bentukBenda(t)));
    return g;
  }

  private bongkar() {
    if (!this.grup) return;
    this.adegan.remove(this.grup);
    this.buangan.forEach((b) => b.dispose());
    this.buangan = [];
    this.grup = null;
    this.mesh = null;
    this.robot = null;
    this.sentuh = null;
    this.pintuLift = [];
    this.iot?.buang();
    this.iot = null;
  }

  private bangun(i: number) {
    this.bongkar();
    const F = (this.F = LANTAI[i]);
    const tata = (this.tata = tataLantai(F));
    const P = (this.P = papanDari(F));
    this.jalur = new Jalur(F, tata);
    const g = (this.grup = new THREE.Group());
    const pakai = <T extends { dispose(): void }>(b: T) => {
      this.buangan.push(b);
      return b;
    };
    // lantai tanpa meja SDM tetap diberi warna tipis supaya tidak terasa kosong
    this.pudar.value = F.meja ? 0.8 : 0.3;
    const cx = P.x + P.w / 2;
    const cz = P.z + P.d / 2;
    this.seragam.uAsal.value.set(tata.lift[0]?.x ?? cx, tata.lift[0]?.z ?? cz);
    this.seragam.uRentang.value = P.w * 0.72;

    /* papan kayu lapis */
    const siluet = new THREE.Shape();
    const [x0, z0, x1, z1, rr] = [P.x, P.z, P.x + P.w, P.z + P.d, 1.1];
    siluet.moveTo(x0 + rr, -z0);
    siluet.lineTo(x1 - rr, -z0);
    siluet.quadraticCurveTo(x1, -z0, x1, -z0 - rr);
    siluet.lineTo(x1, -z1 + rr);
    siluet.quadraticCurveTo(x1, -z1, x1 - rr, -z1);
    siluet.lineTo(x0 + rr, -z1);
    siluet.quadraticCurveTo(x0, -z1, x0, -z1 + rr);
    siluet.lineTo(x0, -z0 - rr);
    siluet.quadraticCurveTo(x0, -z0, x0 + rr, -z0);
    let y = 0;
    const lapis: [number, string][] = [[0.16, "#ead9b6"], [0.12, "#bf9a6b"], [0.16, "#e3cda4"], [0.12, "#b58f61"], [0.18, "#dcc598"]];
    for (const [tebal, warna] of lapis) {
      const e = pakai(new THREE.ExtrudeGeometry(siluet, { depth: tebal, bevelEnabled: false, curveSegments: 10 }));
      e.rotateX(-Math.PI / 2).translate(0, y - tebal, 0);
      const m = new THREE.Mesh(e, pakai(
          // didorong ke belakang supaya tidak berebut kedalaman dengan permukaan denah di atasnya
          new THREE.MeshStandardMaterial({ color: warna, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 16 }),
        ));
      // hanya lapis terbawah yang melempar bayangan; lapis atas akan membayangi lantainya sendiri
      m.castShadow = y < -0.5;
      m.receiveShadow = true;
      g.add(m);
      y -= tebal;
    }

    /* permukaan denah */
    const res = Math.min(this.renderer.capabilities.maxTextureSize, window.innerWidth < 700 ? 2600 : 4096) / P.w;
    const muka = pakai(new THREE.ShapeGeometry(siluet, 10));
    const pos = muka.attributes.position;
    const uv = muka.attributes.uv;
    for (let q = 0; q < pos.count; q++) uv.setXY(q, (pos.getX(q) - P.x) / P.w, 1 - (-pos.getY(q) - P.z) / P.d);
    muka.rotateX(-Math.PI / 2);
    const lantai = new THREE.Mesh(
      muka,
      pakai(bahanLembut(this.seragam, { map: pakai(gambarLantai(F, tata, res)), roughness: 0.88 })),
    );
    lantai.position.y = 0.006;
    lantai.receiveShadow = true;
    g.add(lantai);

    const cetak = cetakNama(F);
    this.bahan.nama.map?.dispose();
    this.bahan.nama.map = pakai(cetak.tekstur);
    this.bahan.nama.needsUpdate = true;
    const nama = new THREE.Mesh(pakai(cetak.geo), this.bahan.nama);
    nama.position.y = 0.022;
    nama.renderOrder = 2;
    g.add(nama);

    /* meja pamer di bawah maket */
    const meja = new THREE.Mesh(pakai(new THREE.PlaneGeometry(500, 500).rotateX(-Math.PI / 2)), pakai(new THREE.ShadowMaterial({ opacity: 0.2, color: "#24332f", depthWrite: false })));
    meja.position.set(cx, y - 0.02, cz);
    meja.receiveShadow = true;
    g.add(meja);
    const kabur = document.createElement("canvas");
    kabur.width = 512;
    kabur.height = 256;
    const k2 = kabur.getContext("2d")!;
    k2.shadowColor = "rgba(24,38,34,.6)";
    k2.shadowBlur = 34;
    k2.shadowOffsetX = 1000;
    k2.fillRect(-1000 + 62, 62, 512 - 124, 256 - 124);
    const tapak = new THREE.Mesh(
      pakai(new THREE.PlaneGeometry((P.w * 512) / 388, (P.d * 256) / 132).rotateX(-Math.PI / 2)),
      pakai(new THREE.MeshBasicMaterial({ map: pakai(new THREE.CanvasTexture(kabur)), transparent: true, depthWrite: false, opacity: 0.75 })),
    );
    tapak.position.set(cx, y - 0.01, cz);
    g.add(tapak);

    /* dinding: badan putih dengan garis potong gelap, seperti denah yang diangkat */
    const ruas = F.ruang.flatMap((r) => ruasDinding(r));
    const din = pakai(this.bentukDinding());
    const dinding = new THREE.InstancedMesh(din, this.bahan.hidup, ruas.length);
    ruas.forEach(([x, z, w, d], q) => {
      M.makeScale(w, TINGGI_DINDING, d).setPosition(x + w / 2, 0, z + d / 2);
      dinding.setMatrixAt(q, M);
    });
    this.siapkan(dinding);
    g.add(dinding);

    /* perabot, satu InstancedMesh per jenis */
    const benda: Benda[] = [...tata.benda];
    for (const m of tata.meja) {
      const t = titikKursi(m);
      benda.push({ t: m.direksi ? "mejaDireksi" : "meja", x: m.x, z: m.z, r: m.r, sx: 1, sz: 1, hidup: true });
      benda.push({ t: "kursi", x: t.x, z: t.z, r: m.r, sx: m.direksi ? 1.15 : 1, sz: 1, hidup: true });
    }
    const kelompok = new Map<string, Benda[]>();
    for (const b of benda) {
      const kunci = `${b.t}|${b.hidup || b.t === "lift" ? 1 : 0}`;
      (kelompok.get(kunci) ?? kelompok.set(kunci, []).get(kunci)!).push(b);
    }
    for (const [kunci, isi] of kelompok) {
      const [t, hidup] = kunci.split("|") as [Tipe, string];
      const m = new THREE.InstancedMesh(this.geo(t), hidup === "1" ? this.bahan.hidup : this.bahan.pucat, isi.length);
      isi.forEach((b, q) => {
        M.compose(V.set(b.x, 0, b.z), Q.setFromEuler(E.set(0, b.r, 0)), S.set(b.sx, 1, b.sz));
        m.setMatrixAt(q, M);
        if (t === "mobil") m.setColorAt(q, K.set(["#e9ebe6", "#8fa9b8", "#c9785c", "#4f6b66", "#d9c08a"][q % 5]));
      });
      this.siapkan(m);
      if (t === "karpet") m.castShadow = false;
      g.add(m);
    }

    /* pintu lift */
    const daun = pakai(this.warnaTunggal(new THREE.BoxGeometry(0.66, 1.42, 0.05), "#cdd8d2"));
    this.pintuLift = tata.lift.map((l) => {
      const kiri = new THREE.Mesh(daun, this.bahan.robot);
      const kanan = new THREE.Mesh(daun, this.bahan.robot);
      kiri.castShadow = kanan.castShadow = true;
      g.add(kiri, kanan);
      return { kiri, kanan, buka: 0, x: l.x, z: l.z - 0.12 };
    });

    this.isiKursi(g, pakai);
    this.isiRobot(g);
    this.iot = new LapisanIoT(g, F, this.jalur, this.geo("mobil"));
    this.cahaya.bingkai(P);
    this.adegan.add(g);

    this.naik = this.tenang ? 1 : 0;
    this.naikKe = 1;
    this.bayangKotor = this.lampuKotor = this.diamKotor = true;
    this.tandai();
    this.kontrol.maxDistance = Math.max(this.jarakMuat(AZIMUT, POLAR), this.jarakMuat(0, 0.03)) * 1.25;
    this.jelaskan();
    this.saatBangun(i);
  }

  private bentukDinding() {
    const badan = this.warnaTunggal(new THREE.BoxGeometry(1, 0.955, 1).translate(0, 0.4775, 0), "#f4f2e9");
    const tutup = this.warnaTunggal(new THREE.BoxGeometry(1, 0.045, 1).translate(0, 0.9775, 0), "#3e6056");
    const n = badan.attributes.position.count;
    const g = new THREE.BufferGeometry();
    for (const a of ["position", "normal", "color"]) {
      const arr = new Float32Array(n * 6);
      arr.set(badan.attributes[a].array as Float32Array, 0);
      arr.set(tutup.attributes[a].array as Float32Array, n * 3);
      g.setAttribute(a, new THREE.BufferAttribute(arr, 3));
    }
    return g;
  }

  private warnaTunggal(g: THREE.BufferGeometry, hex: string) {
    const q = g.toNonIndexed();
    q.deleteAttribute("uv");
    K.set(hex);
    const a = new Float32Array(q.attributes.position.count * 3);
    for (let i = 0; i < a.length; i += 3) a.set([K.r, K.g, K.b], i);
    q.setAttribute("color", new THREE.BufferAttribute(a, 3));
    return q;
  }

  private siapkan(m: THREE.InstancedMesh) {
    m.castShadow = true;
    m.receiveShadow = true;
    m.customDepthMaterial = this.bahan.bayang;
    this.buangan.push(m);
  }

  private isiKursi(g: THREE.Group, pakai: <T extends { dispose(): void }>(b: T) => T) {
    // meja karyawan dan dok agen AI satu daftar: status, klik, label, dan fokus kameranya sejalur
    const tempat = [...this.tata.meja, ...this.tata.dok];
    const { F, P } = this;
    const s = useAbsensi.getState();
    const n = tempat.length;
    this.indeks.clear();

    /* peta lampu: 4 titik per meter, cahaya tidak menembus dinding ruang */
    const RP = 4;
    const w = Math.ceil(P.w * RP);
    const h = Math.ceil(P.d * RP);
    const data = new Uint8Array(w * h);
    const tekstur = pakai(new THREE.DataTexture(data, w, h, THREE.RedFormat));
    tekstur.magFilter = tekstur.minFilter = THREE.LinearFilter;
    tekstur.needsUpdate = true;
    this.peta = { data, jumlah: new Float32Array(w * h), tekstur };
    this.seragam.uPeta.value = tekstur;
    this.seragam.uPetaKotak.value.set(P.x, P.z, w / RP, h / RP);

    this.kursi = tempat.map((m, i) => {
      this.indeks.set(m.id, i);
      const titik = m.agen ? { x: m.x, z: m.z } : titikKursi(m);
      const acak = this.acak(m.id);
      const R = ruangDari(F.indeks, m.ruang)!;
      const px = m.x + Math.sin(m.r) * 0.25;
      const pz = m.z + Math.cos(m.r) * 0.25;
      const jari = m.agen ? -1 : m.direksi ? 3.1 : 2.3; // dok tidak punya lampu meja
      const sel: number[] = [];
      const bobot: number[] = [];
      for (let b = Math.floor((pz - jari - P.z) * RP); b <= (pz + jari - P.z) * RP; b++)
        for (let a = Math.floor((px - jari - P.x) * RP); a <= (px + jari - P.x) * RP; a++) {
          const x = P.x + (a + 0.5) / RP;
          const z = P.z + (b + 0.5) / RP;
          if (x < R.x - 0.1 || x > R.x + R.w + 0.1 || z < R.y - 0.1 || z > R.y + R.d + 0.1) continue;
          const d = Math.hypot(x - px, z - pz) / jari;
          if (d >= 1) continue;
          sel.push(b * w + a);
          bobot.push((1 - d * d) ** 2 * 165);
        }
      const status = statusDari(s.catatan[m.id], s.sekarang);
      const ada = diMeja(status);
      const duduk = ada && !m.agen;
      return {
        id: m.id,
        meja: m,
        titik,
        status,
        isi: 1,
        lampu: ada ? 1 : 0,
        kartu: status === "izin" || status === "luar" ? 1 : 0,
        sel: Int32Array.from(sel),
        bobot: Float32Array.from(bobot),
        sosok: {
          mode: duduk ? "duduk" : "tiada",
          t: 1,
          lama: 1,
          tunda: 0,
          rute: [],
          kum: [],
          lift: 0,
          tampil: duduk ? 1 : 0,
          x: titik.x,
          y: TINGGI_DUDUK,
          z: titik.z,
          r: m.r,
          fase: acak() * 20,
          kerudung: acak() < 0.36,
        },
      };
    });
    if (!n) return;

    const buat = (geo: THREE.BufferGeometry, bahan: THREE.Material, bayang = false) => {
      const m = new THREE.InstancedMesh(geo, bahan, n);
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      m.frustumCulled = false;
      m.castShadow = bayang;
      m.receiveShadow = bayang;
      this.buangan.push(m);
      g.add(m);
      return m;
    };
    const o = this.orangGeo;
    const alasGeo = pakai(new THREE.PlaneGeometry(UKURAN_ALAS.w + 0.08, UKURAN_ALAS.d + 0.08).rotateX(-Math.PI / 2));
    const lama = new Float32Array(n * 3);
    const baru = new Float32Array(n * 3);
    const isi = new Float32Array(n).fill(1);
    this.kursi.forEach((k, i) => {
      K.set(WARNA_STATUS[k.status]).toArray(baru, i * 3);
      K.toArray(lama, i * 3);
    });
    alasGeo.setAttribute("aLama", new THREE.InstancedBufferAttribute(lama, 3));
    alasGeo.setAttribute("aBaru", new THREE.InstancedBufferAttribute(baru, 3));
    alasGeo.setAttribute("aIsi", new THREE.InstancedBufferAttribute(isi, 1));

    const tenda = pakai(new THREE.BufferGeometry());
    tenda.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(
        [-0.19, 0, 0.1, 0.19, 0, 0.1, 0.19, 0.24, 0, -0.19, 0, 0.1, 0.19, 0.24, 0, -0.19, 0.24, 0, 0.19, 0, -0.1, -0.19, 0, -0.1, -0.19, 0.24, 0, 0.19, 0, -0.1, -0.19, 0.24, 0, 0.19, 0.24, 0],
        3,
      ),
    );
    tenda.computeVertexNormals();

    this.mesh = {
      alas: buat(alasGeo, this.bahan.alas),
      layar: buat(pakai(new THREE.PlaneGeometry(LAYAR.w, LAYAR.h)), this.bahan.layar),
      bohlam: buat(pakai(new THREE.SphereGeometry(0.05, 12, 8)), this.bahan.bohlam),
      pendar: buat(pakai(new THREE.PlaneGeometry(1.25, 1.25).rotateX(-Math.PI / 2)), this.bahan.pendar),
      kartu: buat(tenda, this.bahan.kartu, true),
      badan: buat(o.badan, this.bahan.orang, true),
      kepala: buat(o.kepala, this.bahan.orang, true),
      rambut: buat(o.rambut, this.bahan.orang, true),
      kerudung: buat(o.kerudung, this.bahan.orang, true),
    };
    this.mesh.alas.receiveShadow = true;
    this.mesh.alas.renderOrder = 1;
    this.mesh.pendar.renderOrder = 6;

    this.kursi.forEach((k, i) => {
      const a = this.acak(k.id + "x");
      const pilih = (d: string[]) => d[Math.floor(a() * d.length)];
      this.mesh!.badan.setColorAt(i, K.set(pilih(KEMEJA)));
      this.mesh!.kepala.setColorAt(i, K.set(pilih(KULIT)));
      this.mesh!.rambut.setColorAt(i, K.set(pilih(RAMBUT)));
      this.mesh!.kerudung.setColorAt(i, K.set(pilih(KERUDUNG)));
      this.mesh!.kartu.setColorAt(i, K.set(WARNA_STATUS[k.status]));
      const [sx, sz] = this.skalaAlas(k);
      M.compose(this.tengahAlas(k, V), Q.setFromEuler(E.set(0, k.meja.r, 0)), S.set(sx, 1, sz));
      this.mesh!.alas.setMatrixAt(i, M);
    });

    // kotak sentuh tak terlihat, lebih besar dari mejanya supaya mudah diklik
    const sentuh = (this.sentuh = new THREE.InstancedMesh(
      pakai(new THREE.BoxGeometry(1.5, 1.5, 1.75).translate(0, 0.75, 0)),
      this.bahan.mata,
      n,
    ));
    sentuh.visible = false;
    this.kursi.forEach((k, i) => {
      const [sx, sz] = this.skalaAlas(k);
      M.compose(this.tengahAlas(k, V), Q.setFromEuler(E.set(0, k.meja.r, 0)), S.set(sx, k.meja.agen ? 0.85 : 1, sz));
      sentuh.setMatrixAt(i, M);
    });
    sentuh.computeBoundingSphere();
    this.buangan.push(sentuh);
    g.add(sentuh);
  }

  private isiRobot(g: THREE.Group) {
    const n = this.tata.dok.length;
    if (!n) return;
    const badan = new THREE.InstancedMesh(this.robotGeo.badan, this.bahan.robot, n);
    const mata = new THREE.InstancedMesh(this.robotGeo.mata, this.bahan.mata, n);
    badan.castShadow = true;
    badan.frustumCulled = mata.frustumCulled = false;
    K.set("#ffffff");
    for (let i = 0; i < n; i++) {
      badan.setColorAt(i, K);
      mata.setColorAt(i, K);
    }
    this.buangan.push(badan, mata);
    g.add(badan, mata);
    this.robot = { badan, mata };
  }

  private acak(t: string) {
    let h = 2166136261;
    for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619);
    return () => {
      h = Math.imul(h ^ (h >>> 15), 2246822507);
      h = Math.imul(h ^ (h >>> 13), 3266489909);
      return ((h ^= h >>> 16) >>> 0) / 4294967296;
    };
  }

  private tengahAlas(k: Kursi, ke: THREE.Vector3, y = 0.014) {
    const j = k.meja.agen ? -0.22 : k.meja.direksi ? 0.46 : 0.38;
    return ke.set(k.meja.x + Math.sin(k.meja.r) * j, y, k.meja.z + Math.cos(k.meja.r) * j);
  }

  private skalaAlas(k: Kursi): [number, number] {
    if (k.meja.agen) return [0.64, 0.92];
    return k.meja.direksi ? [1.32, 1.32] : [1, 1];
  }

  /** ringkasan denah untuk pembaca layar */
  private jelaskan() {
    const { F } = this;
    const hadir = this.kursi.filter((q) => !q.meja.agen && diMeja(q.status)).length;
    const aktif = this.kursi.filter((q) => q.meja.agen && diMeja(q.status)).length;
    this.renderer.domElement.setAttribute(
      "aria-label",
      `Denah 3D lantai ${F.kode}, ${F.nama}. ${F.meja ? `${hadir} dari ${F.meja} karyawan di meja. ` : ""}${F.dok ? `${aktif} dari ${F.dok} agen AI aktif. ` : ""}Seret untuk memutar.`,
    );
  }

  /* ---------------------------------------------------------------- */
  /* Absen → denah                                                     */

  private sinkron(s: Keadaan, lalu: Keadaan) {
    if (this.mati) return;
    if (s.lantai !== this.lantaiTuju) {
      this.lantaiTuju = s.lantai;
      this.terbang = null;
      this.saatBangun(null);
      if (this.tenang || !this.grup) {
        if (this.grup) this.bangun(s.lantai);
        this.setelahPindah(s);
      } else this.naikKe = 0; // maket merata menjadi denah, lantai baru dibangun di putaran()
      return;
    }
    if (!this.grup || this.naikKe === 0) return;

    const olehPengguna = s.peristiwa && s.peristiwa !== lalu.peristiwa ? s.peristiwa.id : null;
    if (s.catatan !== lalu.catatan || s.sekarang !== lalu.sekarang) {
      const berubah: number[] = [];
      this.kursi.forEach((k, i) => {
        if (statusDari(s.catatan[k.id], s.sekarang) !== k.status) berubah.push(i);
      });
      // satu dua orang: berjalan dari lift. Geser waktu jauh: langsung muncul di tempat.
      const berjalan = !this.tenang && Math.abs(s.sekarang - lalu.sekarang) <= 2 && berubah.length <= 14;
      for (const i of berubah) this.terapkan(i, statusDari(s.catatan[this.kursi[i].id], s.sekarang), berjalan);
      if (berubah.length) this.jelaskan();
    }
    if (olehPengguna) {
      const i = this.indeks.get(olehPengguna);
      if (i !== undefined) this.beriak(this.kursi[i]);
      this.hampiri(olehPengguna, 1.5);
    } else if (s.dipilih && s.dipilih !== lalu.dipilih) this.hampiri(s.dipilih, 1.5);
    if (s.dipilih !== lalu.dipilih || s.disorot !== lalu.disorot) this.tandai();
  }

  private terapkan(i: number, status: Status, berjalan: boolean) {
    const k = this.kursi[i];
    const m = this.mesh!;
    const lama = m.alas.geometry.attributes.aLama as THREE.InstancedBufferAttribute;
    const baru = m.alas.geometry.attributes.aBaru as THREE.InstancedBufferAttribute;
    lama.setXYZ(i, baru.getX(i), baru.getY(i), baru.getZ(i));
    K.set(WARNA_STATUS[status]);
    baru.setXYZ(i, K.r, K.g, K.b);
    lama.needsUpdate = baru.needsUpdate = true;
    k.isi = this.tenang ? 1 : 0;
    if (status === "izin" || status === "luar") {
      m.kartu.setColorAt(i, K);
      m.kartu.instanceColor!.needsUpdate = true;
    }
    k.status = status;
    this.lampuKotor = this.diamKotor = true;
    if (k.meja.agen) return; // robot tidak berjalan; ia bangun atau tidur di doknya, lihat gerakRobot()

    const s = k.sosok;
    const ada = diMeja(status);
    if (ada && (s.mode === "tiada" || s.mode === "pergi")) {
      const r = berjalan ? this.jalur.ke(k.meja) : null;
      if (r) this.berangkat(s, r.lift, r.rute, "datang");
      else Object.assign(s, { mode: "duduk", t: 1, x: k.titik.x, y: TINGGI_DUDUK, z: k.titik.z, r: k.meja.r });
    } else if (!ada && s.mode === "duduk") {
      const r = berjalan ? this.jalur.ke(k.meja) : null;
      if (r) this.berangkat(s, r.lift, [...r.rute].reverse(), "pergi");
      else s.mode = "tiada";
    } else if (!ada && s.mode === "datang") {
      // belum sampai meja: berbalik ke lift
      s.mode = "pergi";
      s.rute.reverse();
      const p = s.kum[s.kum.length - 1];
      s.kum = s.kum.map((q) => p - q).reverse();
      s.t = 1 - s.t;
    }
  }

  private berangkat(s: Sosok, lift: number, rute: Titik[], mode: "datang" | "pergi") {
    const l = this.pintuLift[lift];
    const dalam = { x: l.x, z: l.z - 0.95 };
    s.rute = mode === "datang" ? [dalam, ...rute] : [...rute, dalam];
    s.kum = [0];
    for (let q = 1; q < s.rute.length; q++)
      s.kum.push(s.kum[q - 1] + Math.hypot(s.rute[q].x - s.rute[q - 1].x, s.rute[q].z - s.rute[q - 1].z));
    s.lama = Math.min(8.5, Math.max(2.4, s.kum[s.kum.length - 1] / 5.2));
    s.lift = lift;
    s.mode = mode;
    s.t = 0;
    s.tunda = 0.35;
    if (mode === "datang") {
      s.x = dalam.x;
      s.z = dalam.z;
      s.y = 0;
      s.r = Math.PI;
      s.tampil = 1;
    }
  }

  private beriak(k: Kursi) {
    if (this.tenang) return;
    const r = this.riak.find((q) => q.t >= 1) ?? this.riak[0];
    this.tengahAlas(k, r.mesh.position, 0.05);
    r.bahan.color.set(k.status === "belum" ? "#6f8580" : WARNA_STATUS[k.status]);
    r.t = 0;
    r.mesh.visible = true;
  }

  private tandai() {
    const { dipilih, disorot } = useAbsensi.getState();
    const letak = (m: THREE.Mesh, id: string | null) => {
      const i = id ? this.indeks.get(id) : undefined;
      m.visible = i !== undefined;
      if (i === undefined) return;
      const k = this.kursi[i];
      this.tengahAlas(k, m.position, 0.03);
      m.rotation.y = k.meja.r;
      const [sx, sz] = (m.userData.skala = this.skalaAlas(k));
      m.scale.set(sx, 1, sz);
    };
    letak(this.cincinPilih, dipilih);
    letak(this.cincinSorot, disorot && disorot !== dipilih ? disorot : null);
  }

  /* ---------------------------------------------------------------- */
  /* Kamera                                                            */

  aturBingkai(b: Bingkai) {
    this.bingkai = b;
    this.ukur();
  }

  private ukur() {
    this.lebar = Math.max(1, this.wadah.clientWidth);
    this.tinggi = Math.max(1, this.wadah.clientHeight);
    this.renderer.setSize(this.lebar, this.tinggi, false);
    this.proyeksi(this.kamera);
  }

  /** geser titik pusat pandang ke tengah area yang tidak tertutup panel */
  private proyeksi(k: THREE.PerspectiveCamera) {
    const b = this.bingkai;
    k.aspect = this.lebar / this.tinggi;
    k.setViewOffset(this.lebar, this.tinggi, (b.kanan - b.kiri) / 2, (b.bawah - b.atas) / 2, this.lebar, this.tinggi);
    k.updateProjectionMatrix();
  }

  private jarakLebar(meter: number) {
    const b = this.bingkai;
    const bebas = Math.max(0.3, (this.lebar - b.kiri - b.kanan) / this.lebar);
    return meter / (2 * Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * this.kamera.aspect * bebas);
  }

  /** jarak terdekat yang memuat seluruh papan di area bebas */
  private jarakMuat(azimut: number, polar: number) {
    const { P } = this;
    const b = this.bingkai;
    const k = new THREE.PerspectiveCamera(FOV, 1, 2, 2000);
    this.proyeksi(k);
    const c = new THREE.Vector3(P.x + P.w / 2, 0, P.z + P.d / 2);
    let a = 20;
    let z = 500;
    for (let i = 0; i < 18; i++) {
      const d = (a + z) / 2;
      k.position.setFromSphericalCoords(d, polar, azimut).add(c);
      k.lookAt(c);
      k.updateMatrixWorld();
      const pas = [0, 1, 2, 3].every((q) => {
        V.set(P.x + (q & 1) * P.w, 0, P.z + (q >> 1) * P.d).project(k);
        const x = (V.x * 0.5 + 0.5) * this.lebar;
        const y = (0.5 - V.y * 0.5) * this.tinggi;
        return x > b.kiri + 14 && x < this.lebar - b.kanan - 14 && y > b.atas + 14 && y < this.tinggi - b.bawah - 14;
      });
      if (pas) z = d;
      else a = d;
    }
    return z;
  }

  /** sudut pandang yang membuat papan tampil paling besar di area bebas */
  private azimutTerbaik() {
    let pilih = AZIMUT;
    let dekat = Infinity;
    for (let a = AZIMUT; a < 1.16; a += 0.1) {
      const d = this.jarakMuat(a, POLAR);
      if (d < dekat) {
        dekat = d;
        pilih = a;
      }
    }
    return { azimut: pilih, jarak: dekat };
  }

  private terbangKe(sasaran: THREE.Vector3, jarak: number, polar: number, azimut: number, lama: number) {
    const s = new THREE.Spherical().setFromVector3(V.subVectors(this.kamera.position, this.kontrol.target));
    const ke = new THREE.Spherical(jarak, polar, s.theta + sudut(azimut - s.theta));
    if (this.tenang || lama <= 0) {
      this.kontrol.target.copy(sasaran);
      this.kamera.position.setFromSpherical(ke).add(sasaran);
      this.kontrol.update();
      this.terbang = null;
      return;
    }
    this.terbang = { t: 0, lama, dari: { sasaran: this.kontrol.target.clone(), s }, ke: { sasaran: sasaran.clone(), s: ke } };
  }

  semua(lama = 1.6) {
    if (!this.P) return;
    this.dariAtas = false;
    const { azimut, jarak } = this.azimutTerbaik();
    this.terbangKe(V2.set(this.P.x + this.P.w / 2, 0, this.P.z + this.P.d / 2), jarak, POLAR, azimut, lama);
  }

  atas() {
    if (!this.P) return;
    if (this.dariAtas) {
      this.dariAtas = false;
      this.terbangKe(this.kontrol.target, this.kamera.position.distanceTo(this.kontrol.target), POLAR, AZIMUT, 1.4);
      return;
    }
    this.terbangKe(V2.set(this.P.x + this.P.w / 2, 0, this.P.z + this.P.d / 2), this.jarakMuat(0, 0.03), 0.03, 0, 1.6);
    this.dariAtas = true;
  }

  zoom(faktor: number) {
    const s = new THREE.Spherical().setFromVector3(V.subVectors(this.kamera.position, this.kontrol.target));
    const jarak = Math.min(this.kontrol.maxDistance, Math.max(this.kontrol.minDistance, (this.terbang?.ke.s.radius ?? s.radius) * faktor));
    this.terbangKe(this.kontrol.target.clone(), jarak, s.phi, s.theta, 0.45);
  }

  fokusRuang(kunci: string) {
    const r = ruangDari(this.F.indeks, kunci);
    if (!r) return;
    this.dariAtas = false;
    this.terbangKe(V2.set(r.x + r.w / 2, 0, r.y + r.d / 2), this.jarakLebar(Math.max(13, r.w * 1.18 + r.d * 0.6)), POLAR, AZIMUT, 1.5);
  }

  /** dekati meja; bila sudah terlihat jelas, kamera dibiarkan di tempatnya */
  private hampiri(id: string, lama: number) {
    const i = this.indeks.get(id);
    if (i === undefined) return;
    const k = this.kursi[i];
    const b = this.bingkai;
    const dekat = this.jarakLebar(this.lebar < 700 ? 13 : 23);
    V.set(k.meja.x, 0.6, k.meja.z).project(this.kamera);
    const x = (V.x * 0.5 + 0.5) * this.lebar;
    const y = (0.5 - V.y * 0.5) * this.tinggi;
    const jarak = this.kamera.position.distanceTo(this.kontrol.target);
    const terlihat =
      x > b.kiri + 90 && x < this.lebar - b.kanan - 90 && y > b.atas + 110 && y < this.tinggi - b.bawah - 70;
    if (terlihat && jarak < dekat * 1.45 && !this.terbang) return;
    const s = new THREE.Spherical().setFromVector3(V.subVectors(this.kamera.position, this.kontrol.target));
    const datar = s.phi < 0.3;
    this.dariAtas = false;
    // sasaran digeser sedikit ke pintu supaya orang yang datang ikut terlihat; robot tidak berjalan
    const R = ruangDari(this.F.indeks, k.meja.ruang)!;
    const geser = k.meja.agen ? 0 : 0.28;
    V2.set(THREE.MathUtils.lerp(k.meja.x, R.px, geser), 0, THREE.MathUtils.lerp(k.meja.z, R.py, geser));
    this.terbangKe(V2, Math.min(jarak, dekat), datar ? POLAR : THREE.MathUtils.clamp(s.phi, 0.55, 1), datar || jarak > dekat * 1.6 ? AZIMUT : s.theta, lama);
  }

  private setelahPindah(s: Keadaan) {
    this.menit = s.sekarang;
    this.cahaya.atur(this.menit);
    this.semua(0);
    if (s.dipilih) this.hampiri(s.dipilih, 1.8);
  }

  /* ---------------------------------------------------------------- */
  /* Penunjuk                                                          */

  private pasangPenunjuk() {
    const el = this.renderer.domElement;
    const p = this.penunjuk;
    const pasang = <T extends keyof HTMLElementEventMap>(j: T, f: (e: HTMLElementEventMap[T]) => void) => {
      el.addEventListener(j, f);
      this.lepas.push(() => el.removeEventListener(j, f));
    };
    const catat = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      p.x = ((e.clientX - r.left) / r.width) * 2 - 1;
      p.y = 1 - ((e.clientY - r.top) / r.height) * 2;
    };
    pasang("pointermove", (e) => {
      if (e.pointerType === "touch" || e.buttons) return;
      catat(e);
      p.ada = p.baru = true;
    });
    pasang("pointerleave", () => {
      p.ada = p.baru = false;
      useAbsensi.getState().sorot(null);
    });
    pasang("pointerdown", (e) => {
      p.bx = e.clientX;
      p.by = e.clientY;
      p.bt = e.timeStamp;
    });
    pasang("pointerup", (e) => {
      if (Math.hypot(e.clientX - p.bx, e.clientY - p.by) > 6 || e.timeStamp - p.bt > 600 || e.button !== 0) return;
      catat(e);
      const id = this.tembak();
      if (id?.startsWith("T-") || id?.startsWith("K-")) useIoT.getState().fokusKartu(id);
      else if (id) useAbsensi.getState().pilih(id);
      else this.pilihRuang();
    });

    // Klik pada sosok di denah: pilih anggota + tandai peta absensi lawas (kai_absen_map).
    let tekanX = 0;
    let tekanY = 0;
    let tekanT = 0;
    const catatTekan = (e: PointerEvent) => {
      tekanX = e.clientX;
      tekanY = e.clientY;
      tekanT = e.timeStamp;
    };
    document.addEventListener("pointerdown", catatTekan, true);
    this.lepas.push(() => document.removeEventListener("pointerdown", catatTekan, true));
    const gerbang = (e: MouseEvent) => {
      const t = e.target as HTMLElement | null;
      if (t?.closest?.(".kiri,.samping,.kamera,.bilah-waktu,.portal-topbar,.portal-sidebar,.kerja-overlay,.portal-modal,.portal-cmd,.portal-modal-backdrop")) return;
      if (Math.hypot(e.clientX - tekanX, e.clientY - tekanY) > 6 || e.timeStamp - tekanT > 600) return;
      const L = (window as unknown as { __kaiAbsenLabels?: LabelAbsen[] }).__kaiAbsenLabels;
      if (!L || !L.length) return;
      const r = this.renderer.domElement.getBoundingClientRect();
      const cx = e.clientX - r.left;
      const cy = e.clientY - r.top;
      let best: LabelAbsen | null = null;
      let bd = 36;
      for (const x of L) {
        const d = Math.hypot(cx - (x.x + x.w / 2), cy - (x.y + x.h / 2));
        if (d < bd) {
          bd = d;
          best = x;
        }
      }
      if (!best) return;
      e.stopPropagation();
      useAbsensi.getState().pilih(best.id);
      try {
        const m = JSON.parse(localStorage.getItem("kai_absen_map") || "{}") as Record<string, string>;
        m[best.id] = m[best.id] === "hadir" ? "pulang" : "hadir";
        localStorage.setItem("kai_absen_map", JSON.stringify(m));
      } catch {
        /* mode privat: cukup di memori */
      }
    };
    document.addEventListener("click", gerbang, true);
    this.lepas.push(() => document.removeEventListener("click", gerbang, true));
  }

  fokusTitik(x: number, z: number) {
    this.terbangKe(V2.set(x, 0, z), this.jarakLebar(22), POLAR, AZIMUT, 1.3);
  }

  private pilihRuang() {
    this.sinar.setFromCamera(new THREE.Vector2(this.penunjuk.x, this.penunjuk.y), this.kamera);
    const p = this.sinar.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), new THREE.Vector3());
    if (!p) return;
    const r = this.F.ruang.find((r) => p.x >= r.x && p.x <= r.x + r.w && p.z >= r.y && p.z <= r.y + r.d);
    if (r) useIoT.getState().fokusRuang(this.F.indeks, r.kunci);
  }

  private tembak(): string | null {
    if (this.naik < 0.9) return null;
    this.sinar.setFromCamera(new THREE.Vector2(this.penunjuk.x, this.penunjuk.y), this.kamera);
    const kartu = this.iot?.tembak(this.sinar);
    if (kartu) return kartu;
    if (!this.sentuh) return null;
    const kena = this.sinar.intersectObject(this.sentuh, false)[0];
    return kena?.instanceId === undefined ? null : this.kursi[kena.instanceId].id;
  }

  /* ---------------------------------------------------------------- */
  /* Label HTML                                                        */

  titikMeja(id: string): [number, number, number] | null {
    const i = this.indeks.get(id);
    if (i === undefined) return null;
    const k = this.kursi[i];
    return [k.titik.x, k.meja.agen ? 1.5 : 1.95, k.titik.z];
  }

  pasangLabel(kunci: string, el: HTMLElement, p: [number, number, number], utama = 0): () => void {
    el.dataset.keadaan = "ringkas";
    const ringkas = el.offsetWidth;
    el.dataset.keadaan = "sembunyi";
    const l: Label = { el, p: new THREE.Vector3(...p), utama, lebar: el.offsetWidth, ringkas, tinggi: el.offsetHeight, keadaan: "sembunyi" };
    this.label.set(kunci, l);
    const ro = new ResizeObserver(() => {
      if (l.keadaan === "ringkas") l.ringkas = el.offsetWidth;
      else l.lebar = el.offsetWidth;
      l.tinggi = el.offsetHeight;
    });
    ro.observe(el);
    return () => {
      ro.disconnect();
      if (this.label.get(kunci) === l) this.label.delete(kunci);
    };
  }

  private letakLabel() {
    const atur = this.bingkaiKe % 6 === 0;
    const pakai: [number, number, number, number][] = [];
    const urut = atur ? [...this.label.values()].sort((a, b) => b.utama - a.utama) : this.label.values();
    const { kiri, kanan } = this.bingkai;
    if (atur) {
      // dari jauh, label orang cukup satu baris supaya jumlah per ruang tetap terbaca
      const jauh = this.kamera.position.distanceTo(this.kontrol.target) > this.jarakLebar(46);
      this.wadah.parentElement?.toggleAttribute("data-jauh", jauh);
    }
    for (const l of urut) {
      V.copy(l.p).project(this.kamera);
      let x = (V.x * 0.5 + 0.5) * this.lebar;
      const y = (0.5 - V.y * 0.5) * this.tinggi;
      const luar = V.z > 1 || x < kiri - 20 || x > this.lebar - kanan + 20 || y - l.tinggi < this.bingkai.atas || y > this.tinggi + 10;
      const w = l.keadaan === "ringkas" ? l.ringkas : l.lebar;
      // label ruang tidak masuk ke bawah panel
      if (l.utama < 10) x = Math.min(this.lebar - kanan - w / 2 - 10, Math.max(kiri + w / 2 + 10, x));
      l.el.style.transform = `translate3d(${Math.round(x - w / 2)}px, ${Math.round(y - l.tinggi)}px, 0)`;
      if (!atur) continue;
      const muat = (w: number) => {
        const k: [number, number, number, number] = [x - w / 2 - 4, y - l.tinggi - 3, x + w / 2 + 4, y + 3];
        return pakai.some((p) => k[0] < p[2] && k[2] > p[0] && k[1] < p[3] && k[3] > p[1]) ? null : k;
      };
      let ke: Label["keadaan"] = "sembunyi";
      if (!luar && this.naik > 0.5) {
        const penuh = muat(l.lebar);
        const kecil = penuh ? null : muat(l.ringkas);
        if (penuh || l.utama >= 10) ke = "penuh";
        else if (kecil) ke = "ringkas";
        const kotak = penuh ?? kecil;
        if (kotak) pakai.push(kotak);
      }
      if (ke !== l.keadaan) {
        l.keadaan = ke;
        l.el.dataset.keadaan = ke;
      }
    }
  }

  /* ---------------------------------------------------------------- */
  /* Putaran gambar                                                    */

  private tumbuh(x: number, z: number) {
    const a = this.seragam.uAsal.value;
    const tunda = Math.min(1, Math.hypot(x - a.x, z - a.y) / this.seragam.uRentang.value) * 0.62;
    const t = Math.min(1, Math.max(0, (this.naik - tunda) / 0.38));
    return 1 - (1 - t) ** 3;
  }

  private putaran = (kini: number) => {
    if (this.mati) return;
    this.raf = requestAnimationFrame(this.putaran);
    const jeda = Math.max(0.001, (kini - this.terakhir) / 1000);
    this.terakhir = kini;
    const dt = Math.min(0.06, jeda);
    this.waktu += dt;
    this.bingkaiKe++;
    this.sesuaikanMutu(jeda);

    /* maket naik, atau merata sebelum berganti lantai */
    if (this.naik !== this.naikKe) {
      const laju = this.naikKe ? dt / 1.9 : -dt / 0.42;
      this.naik = Math.min(1, Math.max(0, this.naik + laju));
      this.bayangKotor = this.diamKotor = true;
      if (this.naikKe === 0 && this.naik === 0) {
        this.bangun(this.lantaiTuju);
        this.setelahPindah(useAbsensi.getState());
      }
    }
    this.seragam.uNaik.value = this.naik;

    /* cahaya mengejar jam */
    const tuju = useAbsensi.getState().sekarang;
    if (Math.abs(tuju - this.menit) > 0.02) {
      this.menit = this.tenang ? tuju : redam(this.menit, tuju, 3.2, dt);
      this.cahaya.atur(this.menit);
      this.bayangKotor = true;
      this.terapkanLatar();
    } else if (this.bingkaiKe === 1) this.terapkanLatar();

    this.gerakKamera(dt);
    this.gerakKursi(dt);
    this.gerakRobot();
    this.iot?.update(dt);
    this.gerakLift(dt);
    this.gerakTanda(dt);

    if (this.penunjuk.baru && this.bingkaiKe % 3 === 0) {
      this.penunjuk.baru = false;
      const id = this.tembak();
      this.renderer.domElement.style.cursor = id ? "pointer" : "grab";
      useAbsensi.getState().sorot(id);
    }

    if (this.bayangKotor) {
      this.renderer.shadowMap.needsUpdate = true;
      this.bayangKotor = false;
    }
    this.letakLabel();
    if (this.bingkaiKe <= 6 || this.bingkaiKe % 6 === 0) this.jendelaAbsen();
    this.renderer.render(this.adegan, this.kamera);
  };

  /** Jendela gerbang: proyeksi layar seluruh sosok lantai aktif (dipakai QA klik absen). */
  private jendelaAbsen() {
    const W = window as unknown as { __kaiAbsenLabels?: LabelAbsen[]; __kaiAbsenI?: number };
    if (this.mati || !this.kursi.length) {
      W.__kaiAbsenLabels = [];
      return;
    }
    const arr: LabelAbsen[] = [];
    for (const k of this.kursi) {
      V.set(k.titik.x, 2.1, k.titik.z).project(this.kamera);
      if (V.z > 1) continue;
      const sx = (V.x * 0.5 + 0.5) * this.lebar;
      const sy = (0.5 - V.y * 0.5) * this.tinggi;
      if (sx < 24 || sx > this.lebar - 24 || sy < 24 || sy > this.tinggi - 24) continue;
      arr.push({ id: k.id, x: sx - 10, y: sy - 6, w: 20, h: 12 });
    }
    W.__kaiAbsenLabels = arr;
    W.__kaiAbsenI = 1;
  }

  /** turunkan ketajaman bila perangkat kewalahan */
  private sesuaikanMutu(jeda: number) {
    if (jeda > 0.5) return;
    this.rata = this.rata * 0.95 + jeda * 1000 * 0.05;
    const r = this.renderer.getPixelRatio();
    if (this.bingkaiKe > 90 && this.bingkaiKe % 60 === 0 && this.rata > 27 && r > 1) {
      this.renderer.setPixelRatio(Math.max(1, r - 0.35));
      this.renderer.setSize(this.lebar, this.tinggi, false);
    }
  }

  private terapkanLatar() {
    const c = this.cahaya;
    const s = this.wadah.style;
    s.setProperty("--latar-a", `#${c.latarA.getHexString()}`);
    s.setProperty("--latar-b", `#${c.latarB.getHexString()}`);
    this.adegan.environmentIntensity = 0.34 - c.gelap * 0.2;
    this.seragam.uLampu.value.set("#ffbe6e").multiplyScalar(c.lampu * 1.15);
    this.bahan.pendar.color.set("#ffce8a").multiplyScalar(0.16 + c.gelap * 0.5);
    this.bahan.nama.color.set("#3d6459").lerp(K.set("#a9c4d6"), c.gelap);
    this.bahan.cincin.color.set("#12352c").lerp(K.set("#fff3d6"), c.gelap);
    this.bahan.cincinSorot.color.copy(this.bahan.cincin.color);
    this.saatGelap(c.gelap > 0.45);
  }

  private gerakKamera(dt: number) {
    const f = this.terbang;
    if (f) {
      f.t = Math.min(1, f.t + dt / f.lama);
      const e = f.t < 0.5 ? 4 * f.t ** 3 : 1 - (-2 * f.t + 2) ** 3 / 2;
      const n = (a: number, b: number) => a + (b - a) * e;
      this.kontrol.target.lerpVectors(f.dari.sasaran, f.ke.sasaran, e);
      const r = Math.exp(n(Math.log(f.dari.s.radius), Math.log(f.ke.s.radius)));
      this.kamera.position.setFromSphericalCoords(r, n(f.dari.s.phi, f.ke.s.phi), n(f.dari.s.theta, f.ke.s.theta)).add(this.kontrol.target);
      if (f.t >= 1) this.terbang = null;
    }
    this.kontrol.update();
    // sasaran tidak boleh lepas dari papan
    const { P } = this;
    const t = this.kontrol.target;
    V.set(THREE.MathUtils.clamp(t.x, P.x, P.x + P.w), 0, THREE.MathUtils.clamp(t.z, P.z, P.z + P.d)).sub(t);
    if (V.lengthSq() > 1e-6) {
      t.add(V);
      this.kamera.position.add(V);
    }
  }

  private gerakKursi(dt: number) {
    const m = this.mesh;
    if (!m) return;
    const isi = m.alas.geometry.attributes.aIsi as THREE.InstancedBufferAttribute;
    let bergerak = false;

    this.kursi.forEach((k, i) => {
      if (k.isi < 1) {
        k.isi = Math.min(1, k.isi + dt / 1.1);
        isi.setX(i, 1 - (1 - k.isi) ** 2.4);
        isi.needsUpdate = true;
      }
      const nyala = diMeja(k.status) ? 1 : 0;
      const kartu = k.status === "izin" || k.status === "luar" ? 1 : 0;
      if (k.lampu !== nyala) {
        k.lampu = this.tenang ? nyala : redam(k.lampu, nyala, 3.4, dt);
        if (Math.abs(k.lampu - nyala) < 0.004) k.lampu = nyala;
        this.lampuKotor = this.diamKotor = true;
        if (k.meja.agen) this.bayangKotor = true;
      }
      if (k.kartu !== kartu) {
        k.kartu = this.tenang ? kartu : redam(k.kartu, kartu, 6, dt);
        if (Math.abs(k.kartu - kartu) < 0.01) k.kartu = kartu;
        this.diamKotor = this.bayangKotor = true;
      }
      if (this.gerakSosok(k, i, dt)) bergerak = true;
    });

    if (this.diamKotor) {
      this.diamKotor = false;
      this.kursi.forEach((k, i) => {
        if (k.meja.agen) {
          for (const q of [m.layar, m.bohlam, m.pendar, m.kartu]) q.setMatrixAt(i, NOL);
          return;
        }
        const j = this.tumbuh(k.meja.x, k.meja.z);
        Q.setFromEuler(E.set(0, k.meja.r, 0));
        M.compose(V.set(k.meja.x, 0, k.meja.z), Q, S.setScalar(Math.max(0.001, j)));
        m.layar.setMatrixAt(i, M2.makeTranslation(LAYAR.x, LAYAR.y, LAYAR.z).premultiply(M));
        m.layar.setColorAt(i, K.setRGB(0.03, 0.045, 0.045).lerp(this.warnaLayar, k.lampu));
        m.bohlam.setMatrixAt(i, M2.makeTranslation(BOHLAM.x, BOHLAM.y, BOHLAM.z).premultiply(M));
        m.bohlam.setColorAt(i, K.setRGB(0.2, 0.22, 0.2).lerp(this.warnaBohlam, k.lampu));
        const p = Math.max(0.001, k.lampu);
        m.pendar.setMatrixAt(i, M2.makeScale(p, 1, p).setPosition(BOHLAM.x + 0.1, 0.77, BOHLAM.z + 0.14).premultiply(M));
        const q = Math.max(0.001, k.kartu);
        m.kartu.setMatrixAt(i, M2.makeScale(q, q, q).setPosition(0, 0.75, 0.24).premultiply(M));
      });
      for (const q of [m.layar, m.bohlam, m.pendar, m.kartu]) q.instanceMatrix.needsUpdate = true;
      for (const q of [m.layar, m.bohlam]) if (q.instanceColor) q.instanceColor.needsUpdate = true;
    }
    if (this.lampuKotor) this.lukisLampu();
    for (const q of [m.badan, m.kepala, m.rambut, m.kerudung]) q.instanceMatrix.needsUpdate = true;
    if (bergerak) this.bayangKotor = true;
  }

  private warnaLayar = new THREE.Color("#ffffff");
  private warnaBohlam = new THREE.Color("#ffe7ad");

  private lukisLampu() {
    this.lampuKotor = false;
    const p = this.peta;
    if (!p) return;
    const { jumlah } = p;
    jumlah.fill(0);
    for (const k of this.kursi) {
      if (k.lampu <= 0) continue;
      for (let q = 0; q < k.sel.length; q++) jumlah[k.sel[q]] += k.bobot[q] * k.lampu;
    }
    for (let q = 0; q < jumlah.length; q++) p.data[q] = Math.min(255, jumlah[q]);
    p.tekstur.needsUpdate = true;
  }

  /** true bila sosoknya berpindah sehingga bayangan perlu digambar ulang */
  private gerakSosok(k: Kursi, i: number, dt: number): boolean {
    const m = this.mesh!;
    const lokasi = useIoT.getState().kartu.find((q) => q.id === `K-${k.id}`)?.lokasi;
    if (lokasi && (lokasi.lantai !== this.F.indeks || lokasi.ruang !== k.meja.ruang)) {
      m.badan.setMatrixAt(i, NOL); m.kepala.setMatrixAt(i, NOL); m.rambut.setMatrixAt(i, NOL); m.kerudung.setMatrixAt(i, NOL);
      return false;
    }
    const s = k.sosok;
    let pindah = false;
    let goyang = 0;
    let napas = 1;
    let toleh = 0;

    if (s.mode === "datang" || s.mode === "pergi") {
      pindah = true;
      if (s.tunda > 0) {
        s.tunda -= dt;
        if (s.mode === "pergi") s.y = redam(s.y, 0, 9, dt);
      } else {
        s.t = Math.min(1, s.t + dt / s.lama);
        const total = s.kum[s.kum.length - 1];
        const d = (s.t + (halus(s.t) - s.t) * 0.55) * total;
        let q = 1;
        while (q < s.kum.length - 1 && s.kum[q] < d) q++;
        const a = s.rute[q - 1];
        const b = s.rute[q];
        const f = Math.min(1, Math.max(0, (d - s.kum[q - 1]) / Math.max(1e-4, s.kum[q] - s.kum[q - 1])));
        s.x = a.x + (b.x - a.x) * f;
        s.z = a.z + (b.z - a.z) * f;
        const arah = Math.atan2(-(b.x - a.x), -(b.z - a.z));
        s.r += sudut(arah - s.r) * (1 - Math.exp(-dt * 9));
        const langkah = d * 2.5;
        const redup = Math.min(1, (total - d) * 1.5, d * 1.5);
        s.y = Math.abs(Math.sin(langkah)) * 0.09 * redup;
        goyang = Math.sin(langkah) * 0.075 * redup;
        if (s.t >= 1) {
          if (s.mode === "datang") {
            s.mode = "duduk";
            s.t = 0;
          } else {
            s.mode = "tiada";
            s.tampil = 0;
          }
        }
      }
    } else if (s.mode === "duduk") {
      if (s.t < 1) {
        pindah = true;
        s.t = Math.min(1, s.t + dt / 0.6);
        s.y = TINGGI_DUDUK * halus(s.t) + Math.sin(s.t * Math.PI) * 0.1;
        s.r += sudut(k.meja.r - s.r) * (1 - Math.exp(-dt * 8));
        if (s.t >= 1) s.r = k.meja.r;
      }
      if (s.tampil < 1) {
        s.tampil = this.tenang ? 1 : Math.min(1, s.tampil + dt / 0.55);
        pindah = true;
      }
      if (!this.tenang) {
        const w = this.waktu + s.fase;
        napas = 1 + Math.sin(w * 1.7) * 0.012;
        toleh = Math.sin(w * 0.43) * 0.3 * Math.max(0, Math.sin(w * 0.17));
        goyang = Math.sin(w * 0.8) * 0.012;
      }
    } else if (s.tampil > 0) {
      s.tampil = this.tenang ? 0 : Math.max(0, s.tampil - dt / 0.4);
      pindah = true;
    }

    const besar = halus(s.tampil) * SKALA_ORANG * (this.naik < 1 ? this.tumbuh(s.x, s.z) : 1);
    if (besar <= 0.001) {
      m.badan.setMatrixAt(i, NOL);
      m.kepala.setMatrixAt(i, NOL);
      m.rambut.setMatrixAt(i, NOL);
      m.kerudung.setMatrixAt(i, NOL);
      return pindah;
    }
    V.set(s.x, s.y, s.z);
    M.compose(V, Q.setFromEuler(E.set(0, s.r, goyang, "YXZ")), S.set(besar, besar * napas, besar));
    m.badan.setMatrixAt(i, M);
    M.compose(V, Q.setFromEuler(E.set(0, s.r + toleh, goyang, "YXZ")), S.set(besar, besar * napas, besar));
    m.kepala.setMatrixAt(i, M);
    m.rambut.setMatrixAt(i, s.kerudung ? NOL : M);
    m.kerudung.setMatrixAt(i, s.kerudung ? M : NOL);
    return pindah;
  }

  private warnaMata = new THREE.Color("#7ff5cf");

  /** Agen aktif melayang di atas dok dengan mata menyala; yang tidak aktif duduk tertidur. */
  private gerakRobot() {
    const r = this.robot;
    if (!r) return;
    const awal = this.tata.meja.length;
    this.tata.dok.forEach((d, i) => {
      const daya = this.kursi[awal + i].lampu;
      const w = this.tenang ? i : this.waktu + i * 1.7;
      const j = Math.max(0.001, this.tumbuh(d.x, d.z));
      const mata = daya < 0.5 ? 0.18 : !this.tenang && w % 4.3 < 0.13 ? 0.12 : 1;
      M.compose(
        V.set(d.x, -0.05 + daya * (0.2 + Math.sin(w * 1.4) * 0.04), d.z),
        Q.setFromEuler(E.set(-0.2 * (1 - daya), d.r + Math.sin(w * 0.5) * 0.4 * daya, 0, "YXZ")),
        S.setScalar(j),
      );
      r.badan.setMatrixAt(i, M);
      r.badan.setColorAt(i, K.setScalar(0.6 + 0.4 * daya));
      r.mata.setMatrixAt(i, M.multiply(M2.makeScale(1, mata, 1).setPosition(0, 0.725 * (1 - mata), 0)));
      r.mata.setColorAt(i, K.set("#4b605b").lerp(this.warnaMata, daya));
    });
    for (const m of [r.badan, r.mata]) m.instanceMatrix.needsUpdate = m.instanceColor!.needsUpdate = true;
  }

  private gerakLift(dt: number) {
    this.pintuLift.forEach((l, i) => {
      const lewat = this.kursi.some(({ sosok: s }) => (s.mode === "datang" || s.mode === "pergi") && s.lift === i && Math.hypot(s.x - l.x, s.z - l.z) < 2.3);
      const ke = lewat ? 1 : 0;
      if (Math.abs(l.buka - ke) > 0.002) {
        l.buka = redam(l.buka, ke, 6.5, dt);
        this.bayangKotor = true;
      }
      const j = Math.max(0.001, this.tumbuh(l.x, l.z));
      l.kiri.scale.y = l.kanan.scale.y = j;
      l.kiri.position.set(l.x - 0.33 - l.buka * 0.52, 0.71 * j, l.z);
      l.kanan.position.set(l.x + 0.33 + l.buka * 0.52, 0.71 * j, l.z);
    });
  }

  private gerakTanda(dt: number) {
    const p = this.cincinPilih;
    if (p.visible) {
      const d = this.tenang ? 0 : Math.sin(this.waktu * 2.6) * 0.5 + 0.5;
      const [sx, sz] = p.userData.skala as [number, number];
      p.scale.set(sx * (1 + d * 0.045), 1, sz * (1 + d * 0.045));
      this.bahan.cincin.opacity = (0.95 - d * 0.35) * halus(Math.max(0, (this.naik - 0.6) / 0.4));
    }
    for (const r of this.riak) {
      if (r.t >= 1) continue;
      r.t = Math.min(1, r.t + dt / 1.5);
      const e = 1 - (1 - r.t) ** 3;
      r.mesh.scale.setScalar(0.7 + e * 3.4);
      r.bahan.opacity = (1 - r.t) ** 1.6 * 0.85;
      if (r.t >= 1) r.mesh.visible = false;
    }
  }

  buang() {
    this.mati = true;
    cancelAnimationFrame(this.raf);
    this.lepas.forEach((f) => f());
    this.kontrol.dispose();
    this.bongkar();
    this.bentuk.forEach((g) => g.dispose());
    Object.values(this.orangGeo).forEach((g) => g.dispose());
    Object.values(this.robotGeo).forEach((g) => g.dispose());
    Object.values(this.bahan).forEach((b) => b.dispose());
    this.adegan.environment?.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.renderer.domElement.remove();
  }
}
