-- ============================================================
-- SISTEM EBOOK & BUKU CETAK — keamanan & lisensi ketat
-- Semua tabel: RLS aktif, akses hanya service_role (fungsi edge).
-- Kunci disimpan sebagai SHA-256 (hex) — tidak pernah plaintext.
-- ============================================================

create table if not exists gio_store_products (
  id uuid primary key,
  sku text not null unique,
  kind text,
  name text not null,
  price numeric not null default 0,
  images jsonb not null default '[]'::jsonb,
  caption text,
  variant integer default 1,
  category text,
  description text,
  product_type text,
  fulfillment_mode text,
  stock_quantity integer,
  specifications jsonb,
  affiliate_commission_pct numeric,
  affiliate_cookie_days integer,
  affiliate_merchant_name text,
  allow_payroll_credit boolean default false,
  employee_discount_pct numeric,
  pos integer not null default 0,
  created_at timestamptz not null default now()
);

-- kunci akses Gerai (64 hex) — hanya hash
create table if not exists gio_store_access (
  key_hash text primary key,
  status text not null default 'active',
  created_at timestamptz not null default now(),
  last_seen timestamptz
);

-- anggota pustaka buku (kunci member-buku) — hanya hash
create table if not exists gio_buku_members (
  key_hash text primary key,
  member_code text not null unique,
  seal text not null,
  status text not null default 'active',
  created_at timestamptz not null default now(),
  last_seen timestamptz
);

-- pesanan (satuan sistem untuk gerai + member-buku)
create table if not exists gio_store_orders (
  id uuid primary key default gen_random_uuid(),
  number text not null unique,
  access_hash text not null references gio_store_access(key_hash),
  book_hash text references gio_buku_members(key_hash),
  member_code text,
  state text not null default 'requested'
    check (state in ('requested','quoted','reported','paid','production','member','shipped','claimed','expired','cancelled','revoked')),
  items jsonb not null default '[]'::jsonb,
  sku text,
  amount numeric not null default 0,
  shipping numeric not null default 0,
  total numeric,
  details text,
  deadline timestamptz,
  reason text,
  instructions text,
  eta text,
  tracking text,
  license text,              -- seri PHY
  pin_hash text,             -- sha256 PIN gosok10 digit
  buyer_name text,
  contact text,
  address text,
  ref text,
  bottle text,
  odate text,
  people text,
  kind text,
  zoom boolean default false,
  dropship boolean default false,
  label26 boolean default false,
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  history jsonb not null default '[]'::jsonb
);
create index if not exists gio_store_orders_access on gio_store_orders(access_hash);
create index if not exists gio_store_orders_book on gio_store_orders(book_hash);

-- bab e-book (C01..C35)
create table if not exists gio_buku_chapters (
  id text primary key check (id ~ '^C[0-9]{2}$'),
  title text not null default '',
  content text not null default '',
  seal text not null default '',
  updated_at timestamptz not null default now()
);

-- skrip bonus (F01..F20)
create table if not exists gio_buku_scripts (
  id text primary key check (id ~ '^F[0-9]{2}$'),
  name text not null default '',
  path text not null default '',
  code text not null default '',
  seal text not null default '',
  updated_at timestamptz not null default now()
);

-- lisensi/hak unduh (file) + pro
create table if not exists gio_store_rights (
  id text primary key,
  access_hash text not null references gio_store_access(key_hash),
  sku text,
  title text not null,
  state text not null default 'active' check (state in ('active','blocked','expired')),
  expires timestamptz,
  channel text not null default 'store',
  filename text,
  file_bytes text,           -- base64 berkas
  file_digest text,          -- sha256 hex
  created_at timestamptz not null default now()
);
create index if not exists gio_store_rights_access on gio_store_rights(access_hash);

-- kode aktivasi Pro (pair)
create table if not exists gio_pair_codes (
  code text primary key,
  access_hash text not null references gio_store_access(key_hash),
  created_at timestamptz not null default now(),
  used_at timestamptz,
  used_by text
);

-- voucher redeem
create table if not exists gio_store_vouchers (
  code_hash text primary key,
  label text,
  uses integer not null default 1,
  used_by text[],
  created_at timestamptz not null default now()
);

-- proteksi replay nonce (hak-13)
create table if not exists gio_hak_nonces (
  nonce text primary key,
  seen_at timestamptz not null default now()
);
create index if not exists gio_hak_nonces_seen on gio_hak_nonces(seen_at);

-- rate limit (per bucket)
create table if not exists gio_rate_limits (
  bucket text primary key,
  n integer not null default 0,
  window_start timestamptz not null default now()
);

-- tiket baca sekali pakai (buku-v9)
create table if not exists gio_buku_tickets (
  jti text primary key,
  key_hash text not null,
  order_id uuid not null,
  item text not null,
  expires_at timestamptz not null,
  used_at timestamptz
);

-- affiliate gerai
create table if not exists gio_store_affiliates (
  access_hash text primary key references gio_store_access(key_hash),
  affiliate_code text not null unique,
  name text,
  email text,
  phone text,
  clicks integer not null default 0,
  outs jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

-- ============================================================
-- RLS: tolak semua dari klien publik — hanya service_role.
-- ============================================================
do $$
declare t text;
begin
  for t in select unnest(array['gio_store_products','gio_store_access','gio_buku_members',
    'gio_store_orders','gio_buku_chapters','gio_buku_scripts','gio_store_rights',
    'gio_pair_codes','gio_store_vouchers','gio_hak_nonces','gio_rate_limits',
    'gio_buku_tickets','gio_store_affiliates']) loop
    execute format('alter table public.%I enable row level security', t);
    execute format('alter table public.%I force row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
  end loop;
end $$;

-- ============================================================
-- SEED
-- ============================================================
-- katalog (diisi terpisah: seed-products.sql)

-- bab contoh: struktur lengkap, naskah menyusul dari materi pengguna
insert into gio_buku_chapters (id, title, content, seal)
select 'C' || lpad(g::text, 2, '0'),
       'Bab ' || lpad(g::text, 2, '0'),
       '<p>Naskah Bab ' || lpad(g::text, 2, '0') || ' belum dimuat. Letakkan teks lengkap di tabel <code>gio_buku_chapters</code> (kolom <code>content</code>, HTML) — atau kirim naskah melalui folder materi agar saya muat sekaligus.</p>',
       'GIO910-LIS-' || upper(substr(md5('seal-chapter-' || g::text), 1, 4)) || '-' || upper(substr(md5('seal2-' || g::text), 1, 4))
from generate_series(1, 35) g
on conflict (id) do nothing;

--20 skrip pendamping
insert into gio_buku_scripts (id, name, path, code, seal)
select 'F' || lpad(g::text, 2, '0'),
       'Skrip F' || lpad(g::text, 2, '0'),
       'skrip/F' || lpad(g::text, 2, '0') || '.sh',
       '# Skrip F' || lpad(g::text, 2, '0') || ' — GIO910 Bonus-GIO910\n# Isi skrip menyusul dari materi Anda.\necho "Skrip F' || lpad(g::text, 2, '0') || ' belum dimuat"\n',
       'GIO910-LIS-' || upper(substr(md5('seal-script-' || g::text), 1, 4)) || '-' || upper(substr(md5('seal2s-' || g::text), 1, 4))
from generate_series(1, 20) g
on conflict (id) do nothing;
