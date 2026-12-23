import { useMemo, useState } from "react";
import { Check, Copy, Download, ShieldCheck, X } from "lucide-react";
import { AGEN, ANGGOTA_ID, LANTAI, ORANG, orangDiLantai } from "../data";
import { KANTOR_DATA, avatarSvg, profilKerjaDariId, tierDariId } from "../data/ekosistem";
import { DOKUMEN } from "./data";
import { diMeja, namaStatus, statusDari, useAbsensi } from "../lib/absensi";
import { useIoT } from "../lib/iot";
import { useKerja } from "../lib/kerja";
import { sha256Hex, useSesi } from "../lib/sesi";
import { jam } from "../lib/waktu";
import { pergi, unduh, useLocal } from "./shell";

export const MODUL_17 = [
  ["tugas", "1 · Papan Tugas"],
  ["absen", "2 · Absensi"],
  ["kom", "3 · Komunikasi"],
  ["surat", "4 · Surat-menyurat"],
  ["laporan", "5 · Laporan"],
  ["proyek", "6 · Proyek"],
  ["rapat", "7 · Rapat"],
  ["cuti", "8 · Cuti & Izin"],
  ["tiket", "9 · Helpdesk"],
  ["tamu", "10 · Buku Tamu"],
  ["pengumuman", "11 · Pengumuman"],
  ["kalender", "12 · Kalender"],
  ["arsip", "13 · Arsip (97)"],
  ["polling", "14 · Polling"],
  ["shift", "15 · Shift & Lembur"],
  ["ttd", "16 · Tanda Tangan"],
  ["log", "17 · Log Audit"],
] as const;

export type KodeModul17 = (typeof MODUL_17)[number][0];

export function SesiKantor17({ tutup, dalamHalaman = false }: { tutup?: () => void; dalamHalaman?: boolean }) {
  const sesi = useSesi((s) => s.sesi);
  const logAudit = useSesi((s) => s.logAudit);
  const { bukaModal, catatAudit } = useSesi.getState();

  const dipilih = useAbsensi((s) => s.dipilih);
  const lantai = useAbsensi((s) => s.lantai);
  const catatan = useAbsensi((s) => s.catatan);
  const sekarang = useAbsensi((s) => s.sekarang);
  const { ajukanCuti, batalkanCuti, pilih } = useAbsensi.getState();

  const iot = useIoT();
  const kerja = useKerja();

  const [uidSim, setUidSim] = useState(() => sesi?.id ?? dipilih ?? "OWN1");
  const aktifId = sesi?.id ?? uidSim;
  const profil = useMemo(() => profilKerjaDariId(aktifId), [aktifId]);

  const [mod, setMod] = useState<KodeModul17>("tugas");
  const [centangTugas, setCentangTugas] = useLocal<Record<string, boolean>>("gio-k17-tugas", {});
  const [kanal, setKanal] = useState("umum");
  const [chats, setChats] = useLocal<Record<string, [string, string, number][]>>("gio-k17-chats", KANTOR_DATA.chats);
  const [teksPesan, setTeksPesan] = useState("");

  const [surat, setSurat] = useLocal<string[][]>("gio-k17-surat", KANTOR_DATA.letters);
  const [fSurat, setFSurat] = useState({ jenis: "Masuk", pengirim: "", perihal: "", unit: "KEU" });

  const [proyek, setProyek] = useLocal<[string, string, string, string, number][]>("gio-k17-proyek", KANTOR_DATA.projects);
  const [fProyek, setFProyek] = useState({ nama: "", unit: "HOLD", status: "Berjalan" });

  const [rapat, setRapat] = useLocal<[string, string, number, number, string, string[]][]>("gio-k17-rapat", KANTOR_DATA.meets);
  const [fRapat, setFRapat] = useState({ judul: "", unit: "CEO", mulai: "10:30", selesai: "11:30", ruang: "Ruang Rapat" });

  const [daftarCuti, setDaftarCuti] = useLocal("gio-k17-cuti", KANTOR_DATA.cuti);
  const [fCuti, setFCuti] = useState({ jenis: "Cuti tahunan", hari: 1, alasan: "" });

  const [tiket, setTiket] = useLocal<string[][]>("gio-k17-tiket", KANTOR_DATA.tiket);
  const [fTiket, setFTiket] = useState({ kat: "AC", masalah: "", ruang: "Ruang Rapat", prio: "Sedang" });

  const [fTamu, setFTamu] = useState({ nama: "", instansi: "", tujuan: "F2R6" });
  const [jenisLap, setJenisLap] = useState<"harian" | "mingguan" | "audit">("harian");
  const [cariArsip, setCariArsip] = useState("");

  const [polls, setPolls] = useLocal("gio-k17-poll", KANTOR_DATA.poll);
  const [sudahVote, setSudahVote] = useLocal<Record<string, boolean>>("gio-k17-voted", {});

  const [dokTtd, setDokTtd] = useState("Persetujuan Risalah Rapat & Rekonsiliasi Harian Kantor Pusat GIO910");
  const [daftarTtd, setDaftarTtd] = useLocal<{ id: string; dok: string; penanda: string; jabatan: string; hash: string; waktu: string }[]>("gio-k17-ttd", []);

  const tugasSelesai = profil.tugas.filter((_, idx) => centangTugas[`${profil.id}_${idx}`]).length;
  const persenTugas = profil.tugas.length ? Math.round((tugasSelesai / profil.tugas.length) * 100) : 0;

  const anggotaLantai = useMemo(
    () => (orangDiLantai[lantai].length ? orangDiLantai[lantai] : ORANG).map((o) => ({ o, c: catatan[o.id], st: statusDari(catatan[o.id], sekarang) })),
    [lantai, catatan, sekarang],
  );
  const hadirCount = anggotaLantai.filter((x) => diMeja(x.st)).length;
  const telatCount = anggotaLantai.filter((x) => x.st === "terlambat").length;
  const luarCount = anggotaLantai.filter((x) => x.st === "luar").length;
  const belumCount = anggotaLantai.filter((x) => x.st === "belum").length;
  const catSaya = catatan[profil.id];

  const isiLaporanOtomatis = useMemo(() => {
    const totalHadir = ORANG.filter((o) => diMeja(statusDari(catatan[o.id], sekarang))).length;
    const totalAI = AGEN.filter((a) => diMeja(statusDari(catatan[a.id], sekarang))).length;
    return [
      `LAPORAN ${jenisLap.toUpperCase()} KANTOR PUSAT — PT GIO910 HOLDING INVESTASI`,
      `Waktu cetak : ${jam(sekarang)} WIB · Penanggung jawab: ${profil.nama} (${profil.jabatan})`,
      `${"=".repeat(68)}`,
      `1. KEHADIRAN DENAH B1–LT.7`,
      `   - Karyawan hadir di meja (WFO) : ${totalHadir} / ${ORANG.length} posisi`,
      `   - Agen AI aktif di dok         : ${totalAI} / ${AGEN.length} agen`,
      `   - Lantai aktif (${LANTAI[lantai].kode})         : ${hadirCount} hadir, ${telatCount} terlambat, ${luarCount} luar kantor, ${belumCount} belum absen`,
      ``,
      `2. PROGRES TUGAS JABATAN (${profil.id})`,
      ...profil.tugas.map((t, idx) => `   - [${centangTugas[`${profil.id}_${idx}`] ? "SELESAI" : "PROSES "}] ${t[0]}`),
      ``,
      `3. SURAT, PROYEK & FASILITAS`,
      `   - Agenda surat tercatat : ${surat.length} surat`,
      `   - Proyek aktif          : ${proyek.length} proyek`,
      `   - Tiket helpdesk        : ${tiket.filter((t) => t[6] !== "Selesai").length} terbuka dari ${tiket.length}`,
      `   - Tamu aktif RFID       : ${iot.kartu.filter((k) => k.jenis === "tamu" && k.aktif).length} tamu`,
      ``,
      `Disahkan secara elektronik oleh:`,
      `${profil.nama} — ${profil.jabatan} (${profil.unit})`,
    ].join("\n");
  }, [jenisLap, sekarang, profil, catatan, lantai, hadirCount, telatCount, luarCount, belumCount, centangTugas, surat, proyek, tiket, iot.kartu]);

  const arsipTersaring = useMemo(() => {
    const q = cariArsip.trim().toLowerCase();
    return KANTOR_DATA.arsip.filter((a) => !q || a.join(" ").toLowerCase().includes(q));
  }, [cariArsip]);

  const konten = (
    <div className={dalamHalaman ? "" : "k17-box"}>
      <header className="k17-head">
        <div className="portal-flex" style={{ flexWrap: "wrap" }}>
          <img src={avatarSvg(profil.id)} alt="" style={{ width: 36, height: 36, borderRadius: 9 }} />
          <div>
            <h3>Sesi Kantor Interaktif · 17 Modul Operasional</h3>
            <p>
              Aktif sebagai <b>{profil.nama}</b> ({profil.id} · {profil.jabatan} · {tierDariId(profil.id)}) · Pukul {jam(sekarang)} WIB
            </p>
          </div>
        </div>
        <div className="portal-actions">
          {!sesi && (
            <select
              className="portal-select"
              style={{ width: 210 }}
              value={uidSim}
              onChange={(e) => setUidSim(e.target.value)}
              aria-label="Simulasikan jabatan"
            >
              {ORANG.map((o) => <option key={o.id} value={o.id}>{o.id} · {o.nama} ({o.jabatan})</option>)}
            </select>
          )}
          <button type="button" className="portal-btn primary" onClick={() => bukaModal({ mode: sesi ? "absen-masuk" : "masuk", targetId: profil.id })}>
            <ShieldCheck size={14} /> {sesi ? "Absen Biometrik" : "Login Biometrik"}
          </button>
          {tutup && (
            <button type="button" className="portal-btn" onClick={tutup} aria-label="Tutup sesi kantor">
              <X size={15} /> Tutup
            </button>
          )}
        </div>
      </header>

      <nav className="k17-tabs" aria-label="17 Modul Kantor">
        {MODUL_17.map(([k, label]) => {
          const diizinkan = profil.akses.includes(k);
          return (
            <button
              key={k}
              type="button"
              disabled={!diizinkan}
              aria-current={mod === k || undefined}
              onClick={() => {
                setMod(k);
                catatAudit(`Membuka modul ${label}`, "Sistem Kerja", `${profil.nama} (${profil.id})`);
              }}
            >
              {label}
            </button>
          );
        })}
      </nav>

      <div className="k17-body">
        {mod === "tugas" && (
          <div>
            <div className="portal-grid k3">
              <div className="portal-kpi"><span>Tugas tetap jabatan</span><b>{profil.tugas.length}</b><small>{profil.jabatan}</small></div>
              <div className="portal-kpi"><span>Selesai hari ini</span><b>{tugasSelesai} / {profil.tugas.length}</b><small>{persenTugas}% tercapai</small></div>
              <div className="portal-kpi"><span>Tugas lintas ruang</span><b>{kerja.tugas.length}</b><small>Tersinkron Pusat Kerja</small></div>
            </div>
            <div className="portal-mt" style={{ display: "grid", gap: 8 }}>
              {profil.tugas.map((t, idx) => {
                const key = `${profil.id}_${idx}`;
                const ok = !!centangTugas[key];
                return (
                  <button
                    key={key}
                    type="button"
                    className={`k17-task ${ok ? "done" : ""}`}
                    onClick={() => {
                      setCentangTugas({ ...centangTugas, [key]: !ok });
                      catatAudit(`${!ok ? "Menyelesaikan" : "Membuka kembali"} tugas: ${t[0].slice(0, 48)}`, "Tugas", `${profil.nama} (${profil.id})`);
                    }}
                  >
                    <span className="k17-check">{ok ? "✓" : ""}</span>
                    <div>
                      <b>{t[0]}</b>
                      <small>{t[1]} · Bukti: {t[2]}{t[3] ? ` · Kontrol: ${t[3]}` : ""}</small>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {mod === "absen" && (
          <div>
            <div className="portal-grid k4">
              <div className="portal-kpi"><span>Hadir di Lantai {LANTAI[lantai].kode}</span><b>{hadirCount} / {anggotaLantai.length}</b><small>Tampil duduk di Denah 3D</small></div>
              <div className="portal-kpi"><span>Terlambat (&gt;08:15)</span><b>{telatCount}</b><small>Alas meja jingga</small></div>
              <div className="portal-kpi"><span>Luar Kantor / WFH</span><b>{luarCount}</b><small>Terpantau GPS</small></div>
              <div className="portal-kpi"><span>Jam {profil.id}</span><b>{catSaya?.masuk != null ? jam(catSaya.masuk) : "—"}{catSaya?.keluar != null ? ` → ${jam(catSaya.keluar)}` : ""}</b><small>{namaStatus(statusDari(catSaya, sekarang))}</small></div>
            </div>
            <div className="portal-actions portal-mt">
              <button type="button" className="portal-btn primary" onClick={() => bukaModal({ mode: "absen-masuk", targetId: profil.id })}>
                🛡️ Absen Masuk Biometrik ({profil.id})
              </button>
              <button type="button" className="portal-btn ok" onClick={() => bukaModal({ mode: "absen-keluar", targetId: profil.id })}>
                🛡️ Absen Pulang Biometrik ({profil.id})
              </button>
              <button type="button" className="portal-btn" onClick={() => { pilih(profil.id); tutup?.(); }}>
                Lihat Meja di Denah 3D →
              </button>
            </div>
            <div className="portal-table-wrap portal-scroll portal-mt" style={{ maxHeight: 320 }}>
              <table className="portal-table">
                <thead><tr><th>ID</th><th>Nama</th><th>Jabatan</th><th>Masuk</th><th>Keluar</th><th>Status Denah</th><th>Lokasi / Metode</th></tr></thead>
                <tbody>
                  {anggotaLantai.map(({ o, c, st }) => (
                    <tr key={o.id} style={{ cursor: "pointer" }} onClick={() => { pilih(o.id); tutup?.(); }}>
                      <td className="portal-mono">{o.id}</td>
                      <td className="name">{o.nama}</td>
                      <td>{o.jabatan}</td>
                      <td>{c?.masuk != null ? jam(c.masuk) : "—"}</td>
                      <td>{c?.keluar != null ? jam(c.keluar) : "—"}</td>
                      <td><span className={`portal-badge ${st === "hadir" ? "ok" : st === "terlambat" || st === "luar" ? "warn" : ""}`}>{namaStatus(st)}</span></td>
                      <td>{c?.bio?.lokasiLabel ?? c?.luar ?? (diMeja(st) ? `Meja ${o.ruang}` : "—")}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {mod === "kom" && (
          <div className="portal-grid k3">
            <div className="portal-card" style={{ marginBottom: 0 }}>
              <h2>Kanal SSO</h2>
              <div className="portal-quick portal-mt">
                {KANTOR_DATA.kanal.map(([k, lbl]) => (
                  <button key={k} type="button" className={kanal === k ? "aktif" : ""} onClick={() => setKanal(k)}>
                    <span>{lbl}</span>
                    <b>{(chats[k] ?? []).length}</b>
                  </button>
                ))}
              </div>
            </div>
            <div className="portal-card" style={{ gridColumn: "span 2", marginBottom: 0 }}>
              <h2>Percakapan {KANTOR_DATA.kanal.find((x) => x[0] === kanal)?.[1]}</h2>
              <div className="portal-scroll portal-mt" style={{ maxHeight: 260 }}>
                {(chats[kanal] ?? []).map(([pengirim, isi, menit], idx) => (
                  <div key={`${idx}-${menit}`} className="portal-stat-row">
                    <span><b style={{ color: "#7dd3fc" }}>{ANGGOTA_ID[pengirim]?.nama ?? pengirim}</b>: {isi}</span>
                    <span className="portal-mono">{jam(menit)}</span>
                  </div>
                ))}
              </div>
              <form
                className="portal-flex portal-mt"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!teksPesan.trim()) return;
                  const baris: [string, string, number] = [profil.id, teksPesan.trim(), Math.floor(sekarang)];
                  setChats({ ...chats, [kanal]: [...(chats[kanal] ?? []), baris] });
                  setTeksPesan("");
                  catatAudit(`Mengirim pesan di #${kanal}`, "Komunikasi");
                }}
              >
                <input className="portal-input" value={teksPesan} onChange={(e) => setTeksPesan(e.target.value)} placeholder="Tulis pesan kanal internal…" />
                <button type="submit" className="portal-btn primary">Kirim</button>
              </form>
            </div>
          </div>
        )}

        {mod === "surat" && (
          <div className="portal-grid k2">
            <div className="portal-card" style={{ marginBottom: 0 }}>
              <h2>Registrasi Surat Baru</h2>
              <div className="portal-form portal-mt">
                <div className="portal-form-row">
                  <select className="portal-select" value={fSurat.jenis} onChange={(e) => setFSurat({ ...fSurat, jenis: e.target.value })}>
                    <option>Masuk</option><option>Keluar</option><option>Memo Direksi</option>
                  </select>
                  <input className="portal-input" value={fSurat.unit} onChange={(e) => setFSurat({ ...fSurat, unit: e.target.value })} placeholder="Disposisi unit (mis. KEU / LEGAL)" />
                </div>
                <input className="portal-input" value={fSurat.pengirim} onChange={(e) => setFSurat({ ...fSurat, pengirim: e.target.value })} placeholder="Pengirim / Tujuan…" />
                <input className="portal-input" value={fSurat.perihal} onChange={(e) => setFSurat({ ...fSurat, perihal: e.target.value })} placeholder="Perihal surat…" />
                <button
                  type="button"
                  className="portal-btn primary"
                  onClick={() => {
                    if (!fSurat.pengirim.trim() || !fSurat.perihal.trim()) return;
                    const no = `SRT/2026/${String(surat.length + 1).padStart(3, "0")}`;
                    setSurat([[no, fSurat.jenis, fSurat.pengirim, fSurat.perihal, fSurat.unit, "Disposisi"], ...surat]);
                    setFSurat({ ...fSurat, pengirim: "", perihal: "" });
                    catatAudit(`Mencatat surat ${no}: ${fSurat.perihal}`, "Surat");
                  }}
                >
                  Catat Nomor Otomatis
                </button>
              </div>
            </div>
            <div className="portal-card" style={{ marginBottom: 0 }}>
              <h2>Agenda Surat ({surat.length})</h2>
              <div className="portal-table-wrap portal-scroll portal-mt" style={{ maxHeight: 280 }}>
                <table className="portal-table">
                  <thead><tr><th>Nomor</th><th>Jenis</th><th>Pihak</th><th>Perihal</th><th>Status</th></tr></thead>
                  <tbody>
                    {surat.map((s, i) => (
                      <tr key={i}>
                        <td className="portal-mono">{s[0]}</td>
                        <td>{s[1]}</td>
                        <td>{s[2]}</td>
                        <td className="name">{s[3]}</td>
                        <td><span className="portal-badge info">{s[5] ?? s[4]}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {mod === "laporan" && (
          <div>
            <div className="portal-actions">
              {(["harian", "mingguan", "audit"] as const).map((j) => (
                <button key={j} type="button" className={`portal-btn ${jenisLap === j ? "primary" : ""}`} onClick={() => setJenisLap(j)}>
                  Laporan {j}
                </button>
              ))}
              <button type="button" className="portal-btn" onClick={() => navigator.clipboard?.writeText(isiLaporanOtomatis)}><Copy size={13} /> Salin</button>
              <button type="button" className="portal-btn ok" onClick={() => unduh(`Laporan_${jenisLap}_${profil.id}.txt`, isiLaporanOtomatis)}><Download size={13} /> Unduh .txt</button>
            </div>
            <pre className="portal-pre portal-mt">{isiLaporanOtomatis}</pre>
          </div>
        )}

        {mod === "proyek" && (
          <div className="portal-grid k2">
            <div className="portal-card" style={{ marginBottom: 0 }}>
              <h2>Tambah Proyek Lintas Unit</h2>
              <div className="portal-form portal-mt">
                <input className="portal-input" value={fProyek.nama} onChange={(e) => setFProyek({ ...fProyek, nama: e.target.value })} placeholder="Nama proyek…" />
                <div className="portal-form-row">
                  <input className="portal-input" value={fProyek.unit} onChange={(e) => setFProyek({ ...fProyek, unit: e.target.value })} placeholder="Unit…" />
                  <select className="portal-select" value={fProyek.status} onChange={(e) => setFProyek({ ...fProyek, status: e.target.value })}>
                    <option>Rencana</option><option>Berjalan</option><option>Review</option><option>Selesai</option>
                  </select>
                </div>
                <button
                  type="button"
                  className="portal-btn primary"
                  onClick={() => {
                    if (!fProyek.nama.trim()) return;
                    setProyek([[`PRJ-${proyek.length + 1}`, fProyek.nama, fProyek.unit, fProyek.status, 35], ...proyek]);
                    setFProyek({ ...fProyek, nama: "" });
                  }}
                >
                  Simpan Proyek
                </button>
              </div>
            </div>
            <div className="portal-card" style={{ marginBottom: 0 }}>
              <h2>Daftar Proyek ({proyek.length})</h2>
              <div className="portal-scroll portal-mt" style={{ maxHeight: 280 }}>
                {proyek.map((p, idx) => (
                  <div key={p[0]} className="portal-deal">
                    <div className="portal-flex portal-between">
                      <span><b>{p[0]} · {p[1]}</b><small style={{ display: "block" }}>{p[2]}</small></span>
                      <button
                        type="button"
                        className="portal-btn"
                        onClick={() => {
                          const next = Math.min(100, Number(p[4] || 0) + 20);
                          setProyek(proyek.map((x, i) => (i === idx ? [x[0], x[1], x[2], next >= 100 ? "Selesai" : x[3], next] : x)));
                        }}
                      >
                        {p[3]} · {p[4]}% (+20%)
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {mod === "rapat" && (
          <div className="portal-grid k2">
            <div className="portal-card" style={{ marginBottom: 0 }}>
              <h2>Jadwalkan Rapat Ruang Denah</h2>
              <div className="portal-form portal-mt">
                <input className="portal-input" value={fRapat.judul} onChange={(e) => setFRapat({ ...fRapat, judul: e.target.value })} placeholder="Agenda rapat…" />
                <div className="portal-form-row">
                  <input className="portal-input" type="time" value={fRapat.mulai} onChange={(e) => setFRapat({ ...fRapat, mulai: e.target.value })} />
                  <input className="portal-input" type="time" value={fRapat.selesai} onChange={(e) => setFRapat({ ...fRapat, selesai: e.target.value })} />
                </div>
                <input className="portal-input" value={fRapat.ruang} onChange={(e) => setFRapat({ ...fRapat, ruang: e.target.value })} placeholder="Ruang rapat…" />
                <button
                  type="button"
                  className="portal-btn primary"
                  onClick={() => {
                    if (!fRapat.judul.trim()) return;
                    const keMenit = (s: string) => { const [h, m] = s.split(":").map(Number); return h * 60 + m; };
                    setRapat([...rapat, [fRapat.judul, fRapat.unit, keMenit(fRapat.mulai), keMenit(fRapat.selesai), "rapat", [profil.id]]]);
                    setFRapat({ ...fRapat, judul: "" });
                  }}
                >
                  Tambah Agenda
                </button>
              </div>
            </div>
            <div className="portal-card" style={{ marginBottom: 0 }}>
              <h2>Agenda Hari Ini</h2>
              <div className="portal-scroll portal-mt" style={{ maxHeight: 280 }}>
                {rapat.map((r, i) => {
                  const berlangsung = sekarang >= r[2] && sekarang <= r[3];
                  return (
                    <div key={i} className="portal-stat-row">
                      <span>
                        <b>{r[0]}</b>
                        <small style={{ display: "block" }}>{jam(r[2])}–{jam(r[3])} WIB · {r[1]} · {r[5].length} peserta</small>
                      </span>
                      <span className={`portal-badge ${berlangsung ? "ok" : "info"}`}>{berlangsung ? "Sedang berlangsung" : "Terjadwal"}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {mod === "cuti" && (
          <div className="portal-grid k2">
            <div className="portal-card" style={{ marginBottom: 0 }}>
              <h2>Pengajuan Cuti / Izin / Dinas Luar</h2>
              <p className="portal-muted" style={{ fontSize: 11.5 }}>Saat disetujui, status meja personel di Denah 3D langsung berubah otomatis.</p>
              <div className="portal-form portal-mt">
                <div className="portal-form-row">
                  <select className="portal-select" value={fCuti.jenis} onChange={(e) => setFCuti({ ...fCuti, jenis: e.target.value })}>
                    <option>Cuti tahunan</option><option>Sakit</option><option>Izin khusus</option><option>Dinas luar</option>
                  </select>
                  <input className="portal-input" type="number" min={1} value={fCuti.hari} onChange={(e) => setFCuti({ ...fCuti, hari: +e.target.value })} />
                </div>
                <input className="portal-input" value={fCuti.alasan} onChange={(e) => setFCuti({ ...fCuti, alasan: e.target.value })} placeholder="Alasan / tujuan dinas…" />
                <button
                  type="button"
                  className="portal-btn primary"
                  onClick={() => {
                    const baru = {
                      id: `CT-${daftarCuti.length + 1}`,
                      uid: profil.id,
                      nama: profil.nama,
                      jenis: `${fCuti.jenis}${fCuti.alasan ? ` (${fCuti.alasan})` : ""}`,
                      tgl: "2026-12-22",
                      hari: fCuti.hari,
                      status: "Menunggu Persetujuan",
                    };
                    setDaftarCuti([baru, ...daftarCuti]);
                    setFCuti({ ...fCuti, alasan: "" });
                  }}
                >
                  Ajukan Permohonan
                </button>
              </div>
            </div>
            <div className="portal-card" style={{ marginBottom: 0 }}>
              <h2>Daftar Permohonan &amp; Sinkron Denah</h2>
              <div className="portal-scroll portal-mt" style={{ maxHeight: 280 }}>
                {daftarCuti.map((c) => (
                  <div key={c.id} className="portal-deal">
                    <div className="portal-flex portal-between">
                      <span><b>{c.nama} ({c.uid})</b><small style={{ display: "block" }}>{c.jenis} · {c.hari} hari</small></span>
                      <span className={`portal-badge ${c.status.startsWith("Disetujui") ? "ok" : "warn"}`}>{c.status}</span>
                    </div>
                    <div className="portal-actions" style={{ marginTop: 6 }}>
                      <button
                        type="button"
                        className="portal-btn ok"
                        onClick={() => {
                          ajukanCuti(c.uid, c.jenis);
                          setDaftarCuti(daftarCuti.map((x) => (x.id === c.id ? { ...x, status: `Disetujui & Sinkron Denah` } : x)));
                          catatAudit(`Menyetujui ${c.jenis} untuk ${c.uid} (sinkron Denah 3D)`, "Cuti");
                        }}
                      >
                        <Check size={13} /> Setujui &amp; Sinkron ke Denah
                      </button>
                      <button
                        type="button"
                        className="portal-btn ghost"
                        onClick={() => {
                          batalkanCuti(c.uid);
                          setDaftarCuti(daftarCuti.map((x) => (x.id === c.id ? { ...x, status: "Dibatalkan" } : x)));
                        }}
                      >
                        Batalkan
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {mod === "tiket" && (
          <div className="portal-grid k2">
            <div className="portal-card" style={{ marginBottom: 0 }}>
              <h2>Buat Tiket Helpdesk Gedung</h2>
              <div className="portal-form portal-mt">
                <div className="portal-form-row">
                  <select className="portal-select" value={fTiket.kat} onChange={(e) => setFTiket({ ...fTiket, kat: e.target.value })}>
                    <option>AC</option><option>Listrik</option><option>IT</option><option>Kebersihan</option><option>Keamanan</option>
                  </select>
                  <select className="portal-select" value={fTiket.prio} onChange={(e) => setFTiket({ ...fTiket, prio: e.target.value })}>
                    <option>Rendah</option><option>Sedang</option><option>Tinggi</option>
                  </select>
                </div>
                <input className="portal-input" value={fTiket.ruang} onChange={(e) => setFTiket({ ...fTiket, ruang: e.target.value })} placeholder="Lokasi ruang…" />
                <input className="portal-input" value={fTiket.masalah} onChange={(e) => setFTiket({ ...fTiket, masalah: e.target.value })} placeholder="Uraian kendala…" />
                <button
                  type="button"
                  className="portal-btn primary"
                  onClick={() => {
                    if (!fTiket.masalah.trim()) return;
                    setTiket([[`HD-0${45 + tiket.length}`, fTiket.kat, fTiket.masalah, fTiket.ruang, fTiket.prio, "Teknisi gedung", "Baru"], ...tiket]);
                    setFTiket({ ...fTiket, masalah: "" });
                  }}
                >
                  Kirim Tiket
                </button>
              </div>
            </div>
            <div className="portal-card" style={{ marginBottom: 0 }}>
              <h2>Antrean Helpdesk ({tiket.length})</h2>
              <div className="portal-scroll portal-mt" style={{ maxHeight: 280 }}>
                {tiket.map((t, idx) => (
                  <div key={t[0]} className="portal-stat-row">
                    <span><b>{t[0]} · {t[2]}</b><small style={{ display: "block" }}>{t[1]} · {t[3]} · {t[5]}</small></span>
                    <button
                      type="button"
                      className="portal-btn"
                      onClick={() => setTiket(tiket.map((x, i) => (i === idx ? [x[0], x[1], x[2], x[3], x[4], x[5], x[6] === "Selesai" ? "Proses" : "Selesai"] : x)))}
                    >
                      {t[6]}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {mod === "tamu" && (
          <div className="portal-grid k2">
            <div className="portal-card" style={{ marginBottom: 0 }}>
              <h2>Registrasi Kartu Tamu RFID (Terhubung Denah 3D)</h2>
              <div className="portal-form portal-mt">
                <input className="portal-input" value={fTamu.nama} onChange={(e) => setFTamu({ ...fTamu, nama: e.target.value })} placeholder="Nama tamu…" />
                <input className="portal-input" value={fTamu.instansi} onChange={(e) => setFTamu({ ...fTamu, instansi: e.target.value })} placeholder="Instansi / perusahaan…" />
                <select className="portal-select" value={fTamu.tujuan} onChange={(e) => setFTamu({ ...fTamu, tujuan: e.target.value })}>
                  <option value="F2R6">Lt.2 · Ruang Rapat</option>
                  <option value="F2R9">Lt.3 · Legal &amp; Corsec</option>
                  <option value="F5R10">Lt.4 · Ruang Rapat Direktur</option>
                  <option value="G1R1">Lt.1 · Gerai GIO910</option>
                  <option value="G5S1">Lt.6 · Kamar Hotel 1</option>
                </select>
                <button
                  type="button"
                  className="portal-btn primary"
                  onClick={() => {
                    const idBaru = iot.tamuMasuk(fTamu.nama, fTamu.instansi, fTamu.tujuan);
                    if (idBaru) {
                      setFTamu({ ...fTamu, nama: "", instansi: "" });
                      catatAudit(`Menerbitkan kartu tamu ${idBaru} (${fTamu.nama})`, "Buku Tamu");
                    }
                  }}
                >
                  Terbitkan Kartu &amp; Lacak di Denah
                </button>
              </div>
            </div>
            <div className="portal-card" style={{ marginBottom: 0 }}>
              <h2>Tamu Terdeteksi Reader IoT</h2>
              <div className="portal-scroll portal-mt" style={{ maxHeight: 280 }}>
                {iot.kartu.filter((k) => k.jenis === "tamu").map((k) => (
                  <div key={k.id} className="portal-stat-row">
                    <span><b>{k.id} · {k.nama}</b><small style={{ display: "block" }}>{k.instansi} · Tujuan {k.tuan}</small></span>
                    <button type="button" className="portal-btn" onClick={() => { iot.fokusKartu(k.id); tutup?.(); }}>
                      {k.aktif ? "Lacak di 3D" : "Keluar"}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {mod === "pengumuman" && (
          <div>
            <div className="portal-actions">
              <button type="button" className="portal-btn primary" onClick={() => kerja.buka("pengumuman", { jenis: "ruang", lantai, ruang: LANTAI[lantai].ruang[0].kunci })}>
                + Buat Pengumuman Ruang / Lantai / Gedung
              </button>
            </div>
            <div className="portal-mt" style={{ display: "grid", gap: 8 }}>
              {KANTOR_DATA.peng.map((p, i) => (
                <div key={i} className="portal-card" style={{ marginBottom: 0 }}>
                  <span className="portal-badge info">{p.tgl} · Resmi Holding</span>
                  <h2 style={{ marginTop: 6 }}>{p.judul}</h2>
                  <p className="portal-muted" style={{ marginTop: 4 }}>{p.isi}</p>
                </div>
              ))}
              {kerja.pengumuman.map((p) => (
                <div key={p.id} className="portal-card" style={{ marginBottom: 0 }}>
                  <span className="portal-badge ok">{p.prioritas} · Denah 3D</span>
                  <h2 style={{ marginTop: 6 }}>{p.judul}</h2>
                  <p className="portal-muted" style={{ marginTop: 4 }}>{p.isi}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {mod === "kalender" && (
          <div className="portal-card-grid">
            {[
              ["Setiap Tgl 1–5", "Tutup Buku Bulanan PSAK 65/71 & Rekonsiliasi Akun 3101", "CFO & AG-14"],
              ["Setiap Rabu Pertama", "Komite Investasi (IC) & Lelang Terjadwal Gerai", "CEO, IC & AG-19"],
              ["Setiap Tgl 10 & 15", "Setor & Lapor PPh / PPN sesuai Parameter 1-Pintu", "Tax & AG-26"],
              ["Setiap Jumat 16:00", "Evaluasi SLA 30 Agen AI, Sensor IoT & Restock Gerai", "COO & AG-18"],
              [" Setiap Tgl 25", "Cut-off Absensi Biometrik & Persetujuan Payroll 5101", "HRD & AG-22"],
              ["Triwulanan", "Audit Internal SKAI, Uji Failover BCP & Risalah Dewan", "SKAI & Komite Audit"],
            ].map(([tgl, ket, pic]) => (
              <div key={tgl} className="portal-mini-card">
                <span className="portal-badge info">{tgl}</span>
                <h3 className="portal-mt">{ket}</h3>
                <p>PIC: {pic}</p>
              </div>
            ))}
          </div>
        )}

        {mod === "arsip" && (
          <div>
            <div className="portal-toolbar">
              <input className="portal-input" style={{ maxWidth: 340 }} value={cariArsip} onChange={(e) => setCariArsip(e.target.value)} placeholder="Cari dari 97 arsip resmi (AR-001, GOV, REG, TAX, FIN)…" />
              <button type="button" className="portal-btn primary" onClick={() => { tutup?.(); pergi("dokumen"); }}>
                Buka 33 Template D-00..D-32 ({DOKUMEN.length}) →
              </button>
            </div>
            <div className="portal-table-wrap portal-scroll" style={{ maxHeight: 330 }}>
              <table className="portal-table">
                <thead><tr><th>Kode</th><th>Judul / Keluarga Dokumen</th><th>Kategori</th><th>Pemilik</th><th>Tanggal</th><th>Klasifikasi</th></tr></thead>
                <tbody>
                  {arsipTersaring.map((a) => (
                    <tr key={a[0]}>
                      <td className="portal-mono">{a[0]}</td>
                      <td className="name">{a[1]}</td>
                      <td>{a[2]}</td>
                      <td>{a[3]}</td>
                      <td>{a[4]}</td>
                      <td><span className={`portal-badge ${a[5].includes("Sangat") ? "danger" : a[5].includes("Rahasia") ? "warn" : "info"}`}>{a[5]}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {mod === "polling" && (
          <div className="portal-grid k2">
            {polls.map((pl, pIdx) => {
              const total = pl.opts.reduce((n, o) => n + o[1], 0) || 1;
              return (
                <div key={pIdx} className="portal-card" style={{ marginBottom: 0 }}>
                  <h2>{pl.q}</h2>
                  <div className="portal-mt" style={{ display: "grid", gap: 8 }}>
                    {pl.opts.map(([opsi, suara], oIdx) => (
                      <button
                        key={opsi}
                        type="button"
                        className="portal-mini-card"
                        onClick={() => {
                          const kunci = `${profil.id}_${pIdx}`;
                          if (sudahVote[kunci]) return;
                          setSudahVote({ ...sudahVote, [kunci]: true });
                          setPolls(polls.map((item, i) => i === pIdx ? { ...item, opts: item.opts.map((o, j) => j === oIdx ? [o[0], o[1] + 1] : o) } : item));
                        }}
                      >
                        <div className="portal-flex portal-between"><span>{opsi}</span><b>{suara} suara ({Math.round((suara / total) * 100)}%)</b></div>
                        <div className="portal-progress" style={{ marginTop: 6 }}><i style={{ width: `${(suara / total) * 100}%` }} /></div>
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {mod === "shift" && (
          <div className="portal-grid k2">
            <div className="portal-card" style={{ marginBottom: 0 }}>
              <h2>Jadwal Shift Operasional 24/7 (Basement B1 &amp; Lobi)</h2>
              <div className="portal-table-wrap portal-mt">
                <table className="portal-table">
                  <thead><tr><th>Shift</th><th>Jam</th><th>Personel Bertugas</th></tr></thead>
                  <tbody>
                    {KANTOR_DATA.shift.map((s) => (
                      <tr key={s[0]}><td className="name">{s[0]}</td><td className="portal-mono">{s[1]}</td><td>{s[2]}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            <div className="portal-card" style={{ marginBottom: 0 }}>
              <h2>Perhitungan Jam Kerja &amp; Lembur ({profil.id})</h2>
              <div className="portal-stat-row portal-mt"><span>Jam kantor resmi</span><b>07:15 – 17:30 WIB</b></div>
              <div className="portal-stat-row"><span>Jam masuk tercatat</span><b>{catSaya?.masuk != null ? jam(catSaya.masuk) : "Belum absen"}</b></div>
              <div className="portal-stat-row"><span>Jam keluar tercatat</span><b>{catSaya?.keluar != null ? jam(catSaya.keluar) : "Masih aktif"}</b></div>
              <div className="portal-stat-row">
                <span>Estimasi lembur (&gt;17:30)</span>
                <b>{catSaya?.keluar && catSaya.keluar > 1050 ? `${((catSaya.keluar - 1050) / 60).toFixed(1)} jam` : "0 jam"}</b>
              </div>
            </div>
          </div>
        )}

        {mod === "ttd" && (
          <div className="portal-grid k2">
            <div className="portal-card" style={{ marginBottom: 0 }}>
              <h2>Tanda Tangan Elektronik SHA-256</h2>
              <textarea className="portal-textarea portal-mt" value={dokTtd} onChange={(e) => setDokTtd(e.target.value)} />
              <button
                type="button"
                className="portal-btn primary portal-mt"
                onClick={async () => {
                  if (!dokTtd.trim()) return;
                  const hash = await sha256Hex(`${profil.id}|${profil.jabatan}|${dokTtd.trim()}`);
                  setDaftarTtd([
                    { id: `SIG-${daftarTtd.length + 1}`, dok: dokTtd.trim(), penanda: profil.nama, jabatan: profil.jabatan, hash, waktu: `${jam(sekarang)} WIB` },
                    ...daftarTtd,
                  ]);
                  catatAudit(`Menandatangani dokumen SHA-256 (${hash.slice(0, 10)}…)`, "Tanda Tangan");
                }}
              >
                Bubuhkan Tanda Tangan Jabatan
              </button>
            </div>
            <div className="portal-card" style={{ marginBottom: 0 }}>
              <h2>Register Tanda Tangan</h2>
              <div className="portal-scroll portal-mt" style={{ maxHeight: 280 }}>
                {daftarTtd.map((s) => (
                  <div key={s.id} className="portal-deal">
                    <b>{s.dok}</b>
                    <small style={{ display: "block", color: "var(--p-muted)" }}>{s.penanda} · {s.jabatan} · {s.waktu}</small>
                    <code style={{ fontSize: 10, color: "#6ee7b7", wordBreak: "break-all" }}>SHA-256: {s.hash}</code>
                  </div>
                ))}
                {KANTOR_DATA.ttd.map((t, i) => (
                  <div key={i} className="portal-stat-row">
                    <span><b>{t[0]}</b> · {t[1]}</span>
                    <span className="portal-badge ok">{t[2]}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {mod === "log" && (
          <div className="portal-table-wrap portal-scroll" style={{ maxHeight: 360 }}>
            <table className="portal-table">
              <thead><tr><th>Jam WIB</th><th>Pelaku</th><th>Modul</th><th>Aktivitas Tercatat</th></tr></thead>
              <tbody>
                {logAudit.map((l) => (
                  <tr key={l.id}>
                    <td className="portal-mono">{l.jam}</td>
                    <td className="name">{l.pelaku}</td>
                    <td><span className="portal-badge info">{l.modul}</span></td>
                    <td>{l.aksi}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );

  if (dalamHalaman) return konten;

  return (
    <div className="portal-modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && tutup?.()}>
      <section className="portal-modal" style={{ width: "min(1120px, 96vw)", padding: 0 }} role="dialog" aria-modal="true" aria-label="Sesi Kantor Interaktif 17 Modul">
        {konten}
      </section>
    </div>
  );
}
