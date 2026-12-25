/* Biometrik nyata: wajah128-D (face-api) + vektor timbre suara16-D.
 * Metode suara WAJIB identik dengan saat enroll master (band log16 · DFT langkah8 · frama2048/hop1024). */
/* face-api dimuat sebagai modul statis runtime (/model/face-api.esm.js, self-contained)
   — TIDAK di-bundle supaya build tetap ringan; hanya diunduh saat fitur biometrik dipakai. */
type FaceAPI = typeof import("@vladmandic/face-api");
let faceapi: FaceAPI | null = null;
let modelSiap = false;

async function muatLibFaceAPI(): Promise<FaceAPI> {
  if (!faceapi) {
    const modul = "/model/face-api.esm.js"; // dimuat runtime, di luar bundle
    faceapi = (await import(/* @vite-ignore */ modul)) as FaceAPI;
  }
  return faceapi;
}

export async function muatModelWajah(): Promise<void> {
  if (modelSiap) return;
  try {
    const api = await muatLibFaceAPI();
    await api.nets.tinyFaceDetector.loadFromUri("/model");
    await api.nets.faceLandmark68Net.loadFromUri("/model");
    await api.nets.faceRecognitionNet.loadFromUri("/model");
  } catch {
    throw new Error("Gagal memuat model wajah — tutup tab/aplikasi lain untuk bebaskan memori, lalu coba lagi.");
  }
  modelSiap = true;
}

/** Tangkap descriptor wajah terbaik dari frame video (skor deteksi tertinggi). */
export async function vektorWajahDariVideo(video: HTMLVideoElement): Promise<number[] | null> {
  await muatModelWajah();
  const api = await muatLibFaceAPI();
  const det = await api
    .detectAllFaces(video, new api.TinyFaceDetectorOptions({ inputSize: 160, scoreThreshold: 0.4 }))
    .withFaceLandmarks()
    .withFaceDescriptors();
  if (!det.length) return null;
  det.sort((a, b) => b.detection.score - a.detection.score);
  return Array.from(det[0].descriptor);
}

/** Vektor timbre16-D dari AudioBuffer — algoritma identik dengan enroll master. */
export function vektorSuaraDariBuffer(buf: AudioBuffer): number[] {
  const ch = buf.getChannelData(0);
  const N = 2048, HOP = 1024, BAND = 16, STEP = 8;
  const nCount = N / STEP; //256 langkah
  // Tabel cos/sin per-k (lazily) — nilai IDENTIK dengan hitungan inline,
  // tapi menghilangkan puluhan juta panggilan Math.cos/sin dari main thread
  // (penyebab freeze/force-close di HP).
  const tabelK = new Map<number, { c: Float64Array; s: Float64Array }>();
  const tabel = (k: number) => {
    let t = tabelK.get(k);
    if (!t) {
      const c = new Float64Array(nCount);
      const s2 = new Float64Array(nCount);
      for (let ni = 0; ni < nCount; ni++) {
        const w = (2 * Math.PI * k * (ni * STEP)) / N;
        c[ni] = Math.cos(w);
        s2[ni] = Math.sin(w);
      }
      t = { c, s: s2 };
      tabelK.set(k, t);
    }
    return t;
  };
  const acc = new Array(BAND).fill(0);
  let frama = 0;
  for (let off = 0; off + N <= ch.length; off += HOP) {
    const seg = ch.subarray(off, off + N);
    let rms = 0;
    for (let i = 0; i < N; i++) rms += seg[i] * seg[i];
    rms = Math.sqrt(rms / N);
    if (rms < 0.005) continue;
    for (let b = 0; b < BAND; b++) {
      const f0 = 80 * Math.pow(10000 / 80, b / BAND);
      const f1 = 80 * Math.pow(10000 / 80, (b + 1) / BAND);
      const k0 = Math.max(1, Math.round((f0 * N) / buf.sampleRate));
      const k1 = Math.min(N / 2, Math.round((f1 * N) / buf.sampleRate));
      let e = 0, cnt = 0;
      for (let k = k0; k < k1; k++) {
        const t = tabel(k);
        let re = 0, im = 0;
        for (let ni = 0; ni < nCount; ni++) {
          re += seg[ni * STEP] * t.c[ni] * STEP;
          im -= seg[ni * STEP] * t.s[ni] * STEP;
        }
        e += Math.sqrt(re * re + im * im);
        cnt++;
      }
      acc[b] += Math.log10(1 + (cnt ? e / cnt : 0));
    }
    frama++;
  }
  if (!frama) return new Array(BAND).fill(0);
  return acc.map((v) => Math.round((v / frama) * 1e4) / 1e4);
}

/** Rekam suara dari mikrofon detik → AudioBuffer ter-decode. */
export async function rekamSuara(detik = 8): Promise<AudioBuffer> {
  const st = await navigator.mediaDevices.getUserMedia({ audio: true });
  try {
    const rec = new MediaRecorder(st);
    const potongan: BlobPart[] = [];
    rec.ondataavailable = (e) => potongan.push(e.data);
    rec.start();
    await new Promise((r) => setTimeout(r, detik * 1000));
    const blob: Blob = await new Promise((resolve) => {
      rec.onstop = () => resolve(new Blob(potongan, { type: rec.mimeType || "audio/webm" }));
      rec.stop();
    });
    const ab = await blob.arrayBuffer();
    const ac = new AudioContext();
    try {
      return await ac.decodeAudioData(ab);
    } finally {
      void ac.close();
    }
  } finally {
    st.getTracks().forEach((t) => t.stop());
  }
}

/** Lokasi otomatis dari perangkat (gagal = null, tidak memblokir). */
export async function lokasiOtomatis(): Promise<{ lat: number; lng: number } | null> {
  if (!("geolocation" in navigator)) return null;
  return new Promise((resolve) => {
    const t = setTimeout(() => resolve(null), 8000);
    navigator.geolocation.getCurrentPosition(
      (p) => { clearTimeout(t); resolve({ lat: p.coords.latitude, lng: p.coords.longitude }); },
      () => { clearTimeout(t); resolve(null); },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 60000 }
    );
  });
}
