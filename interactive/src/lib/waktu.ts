/** Semua waktu di aplikasi ini = menit sejak 00:00 WIB. */

export const JAM_MASUK = 435; // 07:15
export const BATAS_TEPAT = 495; // 08:15 — setelah ini tercatat terlambat
export const JAM_PULANG = 1050; // 17:30

/** Rentang geser waktu pada bilah bawah. */
export const HARI_MULAI = 360; // 06:00
export const HARI_SELESAI = 1140; // 19:00

export function jam(menit: number): string {
  const t = Math.max(0, Math.floor(menit)) % 1440;
  return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
}

const formatJam = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Jakarta",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

export function menitWIB(saat = new Date()): number {
  const [j, m] = formatJam.format(saat).split(":").map(Number);
  return j * 60 + m;
}

export function tanggalWIB(saat = new Date()): string {
  return saat.toLocaleDateString("sv-SE", { timeZone: "Asia/Jakarta" });
}
