# PANDUAN PAKET GIO910 — Sumber Situs Lengkap
Tanggal paket: 17 Desember 2026 · Sumber: situs live (tampilan identik) + sistem baru ebook/buku cetak

## Isi paket
- **`deploy/`** — rakitan situs yang aktif di Vercel:32 halaman (tampilan persis live), `vercel.json` (94 rewrite + header),12 lambda `api/`, seluruh aset.
- **`supabase/functions/`** —37 fungsi Supabase Edge (termasuk4 fungsi baru sistem buku: `buku-v9`, `gerai-katalog-10`, `gio-hak-13`, `gio-preview15`).
- **`db/`** — `buku.sql` (skema keamanan & lisensi buku), `seed-products.sql` (katalog14 produk), `mode_edit.sql` (tabel editor lama).
- **`PANDUAN.md`** — file ini.

## Cara kerja sistem buku (ringkas)
- Gerai (`gerai.html`) → pesan lewat `gio-hak-13` (tanda tangan ECDSA P-256, anti-replay) → kode Gerai64 hex.
- Kunci **Member Buku** terbit saat pesanan dibuat → `member-buku.html` (35 bab +20 skrip).
- Keamanan: Origin hanya domain situs, kunci disimpan sebagai SHA-256, tiket baca sekali pakai60 detik, watermark lisensi, rate-limit PIN klaim, unduh diverifikasi SHA-256.
- Admin: aksi `admin` pada `gio-hak-13` butuh header `Authorization: Bearer <token>`; token ada di tabel `configurations` key `gio_admin_token`.

## Cara mengedit sendiri

### 1. Halaman / tampilan (HTML)
- Edit file di `deploy/`, lalu deploy:
  ```bash
  npx vercel build --target production --yes
  npx vercel deploy --prod --prebuilt
  ```
- Struktur halaman: `index.html` (beranda), `gerai.html` (toko), `member-buku.html` (pustaka), `kendali.html` (pusat), `pages/*.html` (anak).
- Teks banyak di dalam tag `<script>` sebagai string — cari teksnya dengan Ctrl+F.

### 2. Fungsi backend (TypeScript)
- File: `supabase/functions/<nama>/index.ts`. Deploy satu per satu:
  ```bash
  SUPABASE_ACCESS_TOKEN=<token> npx supabase functions deploy <nama> --no-verify-jwt --yes
  ```
- Empat fungsi buku memakai gate Origin daftar resmi proyek — ubah dengan hati-hati.

### 3. Data (PostgreSQL)
- Tabel penting:
  - `gio_store_products` — katalog (nama, harga, stok)
  - `gio_store_orders` — pesanan + status (`requested → quoted → reported → paid → production/member → shipped → claimed`)
  - `gio_buku_chapters` — isi bab (kolom `content`, HTML)
  - `gio_buku_scripts` — isi skrip (kolom `code`)
  - `gio_store_rights` — lisensi unduh, `gio_store_vouchers` — voucher
- Contoh ubah status pesanan langsung:
  ```sql
  update gio_store_orders set state='member' where id='<uuid>';
  ```

### 4. Konten bab & skrip
- Saat ini bab berisi teks contoh. Ganti dengan naskah asli:
  ```sql
  update gio_buku_chapters set content='<p>Teks bab…</p>', updated_at=now() where id='C01';
  ```

## Akun uji (sudah aktif di database)
- Kunci Member Buku e-book: `55db9abd389fef4112dbe34dfdea40e1ece9dd0535673267d6ac7bc5549b38a9` (status: lisensi digital aktif)
- Kunci Member Buku cetak: `fbc6cfcba9f07a9b11d51b8546b8e5db0e0514056bb192c0a8729ee983b5c72b` (status: bonus buku aktif)
- Buka `member-buku.html` → tempel kunci → Masuk.

## Mode Edit (aktif di situs sekarang)
- Buka **`/edit.html`** → masukkan **PIN: `9100`** (ganti lewat SQL: `configurations.gio_edit_pin` = hash sha256 PIN baru).
- Cara pakai: pilih halaman → **🎯 Pilih Elemen** → klik elemen di pratinjau → ubah isi (HTML) → **Simpan**. Perubahan tampil langsung di halaman situs (tersimpan di tabel `gio_edit_overrides`).
- **Hapus Override** mengembalikan tampilan asli.
- Keamanan: PIN wajib (brute-force dibatasi5 kali/5 menit), tulis hanya lewat fungsi `gio-edit`, halaman hanya membaca override publik.
- Catatan teknis: setiap halaman memuat skrip kecil `assets/gio-edit.js` (tak terlihat, tak mengubah tampilan) — jangan hapus saat menyunting HTML.

## Kanal deploy
- **Vercel**: token & proyek tersimpan di mesin kerja; perintah di atas cukup.
- **Supabase**: `SUPABASE_ACCESS_TOKEN` + `npx supabase functions deploy`.
- **GitHub**: salin isi paket ke repositori Anda untuk riwayat versi & kolaborasi.
