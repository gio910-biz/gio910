/** Rute jalan kaki dari lift ke meja: Dijkstra di atas petak lantai. */
import type { Lantai } from "../data";
import { JARAK_KURSI, jejakPutar, type Meja, type Tata, type Tipe } from "./tata";

export interface Titik {
  x: number;
  z: number;
}

const S = 0.35;
const TERTUTUP = -1;
const PINTU = 30000;
const TIDAK_MENGHALANGI = new Set<Tipe>(["kursi", "kursiTamu", "karpet", "bangku", "sekat", "partisi"]);

export function titikKursi(m: Meja): Titik {
  const j = m.direksi ? JARAK_KURSI.direksi : JARAK_KURSI.staf;
  return { x: m.x + Math.sin(m.r) * j, z: m.z + Math.cos(m.r) * j };
}

export class Jalur {
  private nx: number;
  private nz: number;
  private ox: number;
  private oz: number;
  /** -1 tertutup, 0 koridor, 1..n ruang, PINTU bukaan pintu */
  private wilayah: Int16Array;
  private pohon: { asal: Titik; sebelum: Int32Array; jarak: Float64Array }[];

  constructor(F: Lantai, tata: Tata) {
    const { x0, y0, x1, y1 } = F.batas;
    this.ox = x0 - 0.5;
    this.oz = y0 - 0.5;
    this.nx = Math.ceil((x1 - x0 + 1) / S);
    this.nz = Math.ceil((y1 - y0 + 1) / S);
    const W = (this.wilayah = new Int16Array(this.nx * this.nz).fill(TERTUTUP));

    const isi = (ax: number, az: number, bx: number, bz: number, nilai: number) => {
      const i0 = Math.max(0, Math.ceil((ax - this.ox) / S - 0.5));
      const i1 = Math.min(this.nx - 1, Math.floor((bx - this.ox) / S - 0.5));
      const j0 = Math.max(0, Math.ceil((az - this.oz) / S - 0.5));
      const j1 = Math.min(this.nz - 1, Math.floor((bz - this.oz) / S - 0.5));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) W[j * this.nx + i] = nilai;
    };

    for (const [x, y, w, d] of F.koridor) isi(x, y, x + w, y + d, 0);
    F.ruang.forEach((r, i) => isi(r.x + 0.1, r.y + 0.1, r.x + r.w - 0.1, r.y + r.d - 0.1, i + 1));
    for (const b of tata.benda) {
      if (TIDAK_MENGHALANGI.has(b.t)) continue;
      const [w, d] = jejakPutar(b);
      isi(b.x - w / 2 - 0.06, b.z - d / 2 - 0.06, b.x + w / 2 + 0.06, b.z + d / 2 + 0.06, TERTUTUP);
    }
    for (const m of tata.meja) {
      const w = m.direksi ? 2 : 1.45;
      const d = m.direksi ? 0.95 : 0.7;
      const c = Math.abs(Math.cos(m.r));
      const s = Math.abs(Math.sin(m.r));
      const lw = w * c + d * s;
      const ld = w * s + d * c;
      isi(m.x - lw / 2, m.z - ld / 2, m.x + lw / 2, m.z + ld / 2, TERTUTUP);
    }
    for (const r of F.ruang) isi(r.px - 0.55, r.py - 0.55, r.px + 0.55, r.py + 0.55, PINTU);

    this.pohon = tata.lift.map((asal) => this.telusuri(asal));
  }

  private petak(p: Titik) {
    const i = Math.min(this.nx - 1, Math.max(0, Math.floor((p.x - this.ox) / S)));
    const j = Math.min(this.nz - 1, Math.max(0, Math.floor((p.z - this.oz) / S)));
    return j * this.nx + i;
  }

  private titik(k: number): Titik {
    return {
      x: this.ox + ((k % this.nx) + 0.5) * S,
      z: this.oz + (Math.floor(k / this.nx) + 0.5) * S,
    };
  }

  private tembus(a: number, b: number) {
    const p = this.wilayah[a];
    const q = this.wilayah[b];
    return p >= 0 && q >= 0 && (p === q || p === PINTU || q === PINTU);
  }

  /** petak bebas terdekat, untuk titik yang kebetulan jatuh di tepi benda */
  private bebas(k: number) {
    if (this.wilayah[k] >= 0) return k;
    for (let r = 1; r < 5; r++)
      for (let dj = -r; dj <= r; dj++)
        for (let di = -r; di <= r; di++) {
          const q = k + dj * this.nx + di;
          if (this.wilayah[q] >= 0) return q;
        }
    return k;
  }

  private telusuri(asal: Titik) {
    const { nx } = this;
    const n = this.wilayah.length;
    const sebelum = new Int32Array(n).fill(-1);
    const jarak = new Float64Array(n).fill(Infinity);
    const mulai = this.bebas(this.petak(asal));
    jarak[mulai] = 0;
    // tumpukan biner sederhana
    const kunci: number[] = [0];
    const isi: number[] = [mulai];
    const tukar = (a: number, b: number) => {
      [kunci[a], kunci[b]] = [kunci[b], kunci[a]];
      [isi[a], isi[b]] = [isi[b], isi[a]];
    };
    while (isi.length) {
      const j0 = kunci[0];
      const k = isi[0];
      tukar(0, isi.length - 1);
      kunci.pop();
      isi.pop();
      for (let i = 0; ; ) {
        let m = i;
        for (const c of [2 * i + 1, 2 * i + 2]) if (c < isi.length && kunci[c] < kunci[m]) m = c;
        if (m === i) break;
        tukar(i, m);
        i = m;
      }
      if (j0 > jarak[k]) continue;
      for (let dj = -1; dj <= 1; dj++)
        for (let di = -1; di <= 1; di++) {
          if (!di && !dj) continue;
          const q = k + dj * nx + di;
          if (q < 0 || q >= n || !this.tembus(k, q)) continue;
          if (di && dj && !(this.tembus(k, k + di) && this.tembus(k, k + dj * nx))) continue;
          // sedikit enggan menempel dinding supaya rutenya lewat tengah gang
          const sempit =
            this.wilayah[q - 1] < 0 || this.wilayah[q + 1] < 0 || this.wilayah[q - nx] < 0 || this.wilayah[q + nx] < 0;
          const baru = j0 + (di && dj ? 1.414 : 1) * (sempit ? 1.7 : 1);
          if (baru < jarak[q] - 1e-4) {
            jarak[q] = baru;
            sebelum[q] = k;
            let i = isi.push(q) - 1;
            kunci.push(baru);
            while (i > 0) {
              const u = (i - 1) >> 1;
              if (kunci[u] <= kunci[i]) break;
              tukar(i, u);
              i = u;
            }
          }
        }
    }
    return { asal, sebelum, jarak };
  }

  /** Rute antar reader ruangan. Dipakai pelacakan kartu, bukan sekadar lift ke meja. */
  antara(asal: Titik, tujuan: Titik): Titik[] | null {
    const p = this.telusuri(asal);
    let k = this.bebas(this.petak(tujuan));
    if (!Number.isFinite(p.jarak[k])) return null;
    const r: Titik[] = [];
    for (; k >= 0; k = p.sebelum[k]) r.push(this.titik(k));
    r.reverse();
    if (r.length < 2) return [asal, tujuan];
    r[0] = asal;
    r[r.length - 1] = tujuan;
    const halus: Titik[] = [r[0]];
    let i = 0;
    while (i < r.length - 1) {
      let j = Math.min(r.length - 1, i + 50);
      while (j > i + 1 && !this.lurus(r[i], r[j])) j--;
      halus.push(r[j]);
      i = j;
    }
    return halus;
  }

  private lurus(a: Titik, b: Titik) {
    const p = Math.hypot(b.x - a.x, b.z - a.z);
    const n = Math.ceil(p / (S * 0.45));
    let k = this.petak(a);
    for (let i = 1; i <= n; i++) {
      const q = this.petak({ x: a.x + ((b.x - a.x) * i) / n, z: a.z + ((b.z - a.z) * i) / n });
      if (q === k) continue;
      const di = Math.abs((q % this.nx) - (k % this.nx));
      const dj = Math.abs(Math.floor(q / this.nx) - Math.floor(k / this.nx));
      if (!this.tembus(k, q)) return false;
      if (di && dj && !(this.wilayah[k + ((q % this.nx) - (k % this.nx))] >= 0)) return false;
      k = q;
    }
    return true;
  }

  /** Rute dari lift terdekat ke kursi. Null bila tidak terjangkau. */
  ke(m: Meja): { lift: number; rute: Titik[] } | null {
    const kursi = titikKursi(m);
    const tujuan = this.bebas(this.petak(kursi));
    let lift = -1;
    this.pohon.forEach((p, i) => {
      if (Number.isFinite(p.jarak[tujuan]) && (lift < 0 || p.jarak[tujuan] < this.pohon[lift].jarak[tujuan]))
        lift = i;
    });
    if (lift < 0) return null;
    const { asal, sebelum } = this.pohon[lift];
    const petak: Titik[] = [];
    for (let k = tujuan; k >= 0; k = sebelum[k]) petak.push(this.titik(k));
    petak.reverse();

    // tarik lurus sejauh masih terlihat, lalu haluskan sudutnya
    let tali: Titik[] = [asal];
    let i = 0;
    while (i < petak.length - 1) {
      let j = Math.min(petak.length - 1, i + 60);
      while (j > i + 1 && !this.lurus(petak[i], petak[j])) j--;
      tali.push(petak[j]);
      i = j;
    }
    tali.push(kursi);
    for (let ulang = 0; ulang < 2; ulang++) {
      const halus: Titik[] = [tali[0]];
      for (let q = 0; q < tali.length - 1; q++) {
        const a = tali[q];
        const b = tali[q + 1];
        const p = Math.hypot(b.x - a.x, b.z - a.z);
        const t = Math.min(0.25, 0.6 / Math.max(p, 0.01));
        if (q > 0) halus.push({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t });
        if (q < tali.length - 2) halus.push({ x: b.x - (b.x - a.x) * t, z: b.z - (b.z - a.z) * t });
      }
      halus.push(tali[tali.length - 1]);
      tali = halus;
    }
    return { lift, rute: tali };
  }
}
