// LOGIN & ABSENSI — port dari ekosistem lama (app/src/pages/Absen.jsx).
// Satu halaman untuk absen masuk/pulang WIB + GPS, daftar posisi resmi dari
// Supabase (org_positions) dengan fallback data lokal, dan rekap kehadiran hari ini.
// Catatan absen dikirim ke attendance_logs (tabel yang sama dengan aplikasi lama).
// Pass-6: avatar di daftar hadir & kartu verifikasi, tombol mode memakai portal-pill-list.
import { useEffect, useState } from "react";
import { db } from "../../lib/db";
import { ORANG } from "../../data";
import { avatarSvg } from "../../data/ekosistem";
import { Badge, Card, Page, pergi } from "../../components/shell";

type Posisi = { id: string; name: string; title: string; floor?: number };
type Hadir = { position_id: string; work_mode: string; check_in_at?: string | null; att_date: string };

const MODE = [
  { v: "WFO", l: "WFO", d: "Kantor" },
  { v: "WFH", l: "WFH", d: "Jarak jauh" },
  { v: "DINAS", l: "DINAS", d: "Tugas luar" },
  { v: "IZIN", l: "IZIN", d: "Izin resmi" },
  { v: "CUTI", l: "CUTI", d: "Cuti" },
];

export default function Absen() {
  const [posisi, setPosisi] = useState<Posisi[]>([]);
  const [hariIni, setHariIni] = useState<Hadir[]>([]);
  const [form, setForm] = useState({ position_id: "", work_mode: "WFO", note: "", geo: "" });
  const [pesan, setPesan] = useState<{ ok?: boolean; text: string } | null>(null);
  const [sibuk, setSibuk] = useState(false);
  const hari = new Date().toISOString().slice(0, 10);

  const muat = async () => {
    const [p, h] = await Promise.all([
      db.from("org_positions").select("id,name,title,floor").order("floor").limit(300),
      db.raw(`attendance_logs?select=position_id,work_mode,check_in_at,att_date&att_date=eq.${hari}&order=check_in_at.asc&limit=300`),
    ]);
    if (p.data && (p.data as Posisi[]).length) setPosisi(p.data as Posisi[]);
    else
      setPosisi(
        ORANG.map((o) => ({ id: o.id, name: o.nama, title: o.jabatan, floor: o.lantai })),
      );
    if (h.data) setHariIni(h.data as Hadir[]);
  };
  useEffect(() => {
    muat();
  }, []);

  const kirim = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.position_id) {
      setPesan({ text: "Pilih peran/posisi terlebih dahulu." });
      return;
    }
    setSibuk(true);
    setPesan(null);
    const { error } = await db.from("attendance_logs").insert({
      user_id: form.position_id.toLowerCase(),
      position_id: form.position_id,
      att_date: hari,
      work_mode: form.work_mode,
      check_in_at: new Date().toISOString(),
      geofence_zone: form.geo ? "Kreo Selatan (browser)" : null,
      note: form.note || null,
    });
    setSibuk(false);
    if (error) setPesan({ text: "Gagal menyimpan: " + error.message });
    else {
      setPesan({ ok: true, text: "Absen tercatat di database. Lihat pembaruan di denah kantor." });
      setForm((f) => ({ ...f, note: "" }));
      muat();
    }
  };

  const deteksiGeo = () => {
    if (!navigator.geolocation) {
      setPesan({ text: "Browser tidak mendukung geolokasi." });
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setForm((f) => ({ ...f, geo: `${pos.coords.latitude.toFixed(5)}, ${pos.coords.longitude.toFixed(5)}` }));
        setPesan({ ok: true, text: "Koordinat terdeteksi." });
      },
      () => setPesan({ text: "Izin lokasi ditolak." }),
    );
  };

  return (
    <Page title="Login & Absensi Karyawan GIO910" sub="Satu halaman untuk mencatat absen masuk/pulang WIB + GPS. Catatan dikirim ke attendance_logs di database grup — tabel yang sama dipakai aplikasi lama.">
      <div className="portal-grid k2">
        <Card>
          <h2 className="portal-judul-kartu">📋 Panel Absensi Harian</h2>
          <form onSubmit={kirim} style={{ display: "grid", gap: 10 }}>
            <label className="portal-field">
              Pilih Peran Struktur ({posisi.length} posisi resmi)
              <select value={form.position_id} onChange={(e) => setForm({ ...form, position_id: e.target.value })}>
                <option value="">— pilih posisi —</option>
                {posisi.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title} · {p.name}
                  </option>
                ))}
              </select>
            </label>
            <div className="portal-pill-list">
              {MODE.map((m) => (
                <button
                  key={m.v}
                  type="button"
                  title={m.d}
                  className={form.work_mode === m.v ? "portal-pill aktif" : "portal-pill"}
                  onClick={() => setForm({ ...form, work_mode: m.v })}
                >
                  {m.l}
                </button>
              ))}
            </div>
            <button type="button" className="portal-btn" onClick={deteksiGeo}>
              📍 Deteksi GPS Browser {form.geo && <b style={{ color: "var(--p-green)" }}>{form.geo}</b>}
            </button>
            <input
              className="portal-field"
              value={form.note}
              onChange={(e) => setForm({ ...form, note: e.target.value })}
              placeholder="Catatan (opsional)"
            />
            <button type="submit" className="portal-btn primary" disabled={sibuk}>
              {sibuk ? "Menyimpan…" : "Absen Masuk Sekarang"}
            </button>
            {pesan && (
              <div style={{ fontSize: 12, color: pesan.ok ? "var(--p-green)" : "var(--p-red)" }}>{pesan.text}</div>
            )}
            <div style={{ fontSize: 10.5, color: "var(--p-muted)", borderTop: "1px solid var(--p-line)", paddingTop: 8 }}>
              Verifikasi tambahan: Foto Wajah · Maps · OTP Email — pratinjau UI, pencocokan suara aktif saat backend aktif.
            </div>
          </form>
        </Card>

        <Card>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 10 }}>
            <h2 className="portal-judul-kartu" style={{ marginBottom: 0 }}>
              Kehadiran Hari Ini
            </h2>
            <span style={{ fontSize: 11, color: "var(--p-muted)" }}>
              {hariIni.length} catatan · {hari}
            </span>
          </div>
          <div style={{ display: "grid", gap: 6, maxHeight: 420, overflow: "auto", paddingRight: 4 }}>
            {posisi.map((p) => {
              const row = hariIni.find((r) => r.position_id === p.id);
              return (
                <div
                  key={p.id}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 8,
                    border: "1px solid var(--p-line)",
                    background: "var(--p-card)",
                    borderRadius: 9,
                    padding: "7px 10px",
                  }}
                >
                  <div style={{ minWidth: 0, display: "flex", alignItems: "center", gap: 8 }}>
                    <img
                      src={avatarSvg(p.id)}
                      alt=""
                      width={30}
                      height={30}
                      style={{ borderRadius: "50%", border: "1px solid var(--p-line)", flex: "none" }}
                    />
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: 12, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {p.name}
                      </div>
                      <div style={{ fontSize: 10, color: "var(--p-muted)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {p.title}
                        {p.floor ? ` · Lt.${p.floor}` : ""}
                      </div>
                    </div>
                  </div>
                  <div style={{ textAlign: "right", flexShrink: 0 }}>
                    {row ? (
                      <>
                        <Badge tone={row.work_mode === "WFO" ? "ok" : "warn"}>{row.work_mode}</Badge>
                        <div style={{ fontSize: 10, color: "var(--p-muted)", fontVariantNumeric: "tabular-nums" }}>
                          {row.check_in_at
                            ? new Date(row.check_in_at).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })
                            : "—"}
                        </div>
                      </>
                    ) : (
                      <span style={{ fontSize: 10, color: "var(--p-muted)" }}>Belum absen</span>
                    )}
                  </div>
                </div>
              );
            })}
            {!posisi.length && <div style={{ fontSize: 12, color: "var(--p-muted)" }}>Memuat posisi…</div>}
          </div>
          <button type="button" onClick={() => pergi("kantor")} style={{ marginTop: 10, background: "none", border: "none", color: "var(--p-accent)", fontSize: 12, cursor: "pointer", padding: 0 }}>
            Lihat Kehadiran di Denah Kantor →
          </button>
        </Card>
      </div>

      <Card>
        <h2 className="portal-judul-kartu">Masuk dengan Kamera Live, Google Maps &amp; OTP Email</h2>
        <p style={{ fontSize: 12, color: "var(--p-muted)", margin: "0 0 10px" }}>
          Mendukung kapasitas penuh SDM grup, ditambah akses freelancer proyek terpisah dan auditor/tamu.
          Opsi offline terbatas untuk akun berizin pemilik.
        </p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
          {["1. Foto Wajah", "2. Maps", "3. OTP Email"].map((x, i) => (
            <span
              key={x}
              style={{
                fontSize: 12,
                border: "1px solid var(--p-line)",
                borderRadius: 8,
                padding: "6px 12px",
                color: "var(--p-text)",
                display: "inline-flex",
                alignItems: "center",
                gap: 7,
              }}
            >
              {i === 0 && (
                <img
                  src={avatarSvg(ORANG[0]?.id ?? "OWN1")}
                  alt=""
                  width={20}
                  height={20}
                  style={{ borderRadius: "50%", border: "1px solid var(--p-accent)" }}
                />
              )}
              {x}
            </span>
          ))}
          <span style={{ fontSize: 12, border: "1px solid var(--p-line)", borderRadius: 8, padding: "6px 12px", color: "var(--p-muted)" }}>
            Login Manual: ID + Password + File .ZIP Terenkripsi
          </span>
        </div>
        <div style={{ display: "flex", gap: 8, marginTop: 10, alignItems: "center" }}>
          <span style={{ fontSize: 11, color: "var(--p-muted)" }}>Contoh avatar terdaftar:</span>
          {ORANG.slice(0, 6).map((o) => (
            <img
              key={o.id}
              src={avatarSvg(o.id)}
              alt={o.nama}
              title={`${o.id} · ${o.nama}`}
              width={26}
              height={26}
              style={{ borderRadius: "50%", border: "1px solid var(--p-line)" }}
            />
          ))}
        </div>
      </Card>
    </Page>
  );
}
