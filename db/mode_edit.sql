-- MODE EDIT — sistem edit visual untuk situs GIO910 (milik user, PIN-protected)
-- Jalankan dengan: psql "$POSTGRES_URL" -v ON_ERROR_STOP=1 -f mode_edit.sql
begin;

-- 1. Tabel override teks/gambar per halaman
create table if not exists site_overrides (
  id bigint generated always as identity primary key,
  route text not null default '',
  el_key text not null,
  o_type text not null default 'text',      -- text | img
  o_value text not null default '',
  orig_text text not null default '',
  updated_at timestamptz not null default now(),
  unique (route, el_key)
);
alter table site_overrides enable row level security;
drop policy if exists so_pub on site_overrides;
create policy so_pub on site_overrides for select using (true);

-- 2. Tabel menu navigasi (diedit lewat Mode Edit; fallback nav.json bila kosong)
create table if not exists nav_items (
  id bigint generated always as identity primary key,
  grp text not null,
  grp_title text not null default 'Menu',
  grp_sort int not null default 0,
  label text not null,
  href text not null default '',
  descr text not null default '',
  external boolean not null default false,
  item_sort int not null default 0,
  visible boolean not null default true,
  updated_at timestamptz not null default now()
);
alter table nav_items enable row level security;
drop policy if exists ni_pub on nav_items;
create policy ni_pub on nav_items for select using (true);

-- 3. Konfigurasi tema + hash PIN Mode Edit (PIN awal: 9100)
insert into configurations(key, value, description, category) values
  ('theme_primary', to_jsonb('#0284c7'::text), 'Warna utama tema — Mode Edit', 'tema'),
  ('theme_accent',  to_jsonb('#f59e0b'::text), 'Warna aksen tema — Mode Edit',  'tema'),
on conflict (key) do nothing;

-- hash PIN disimpan terpisah & TIDAK publik
create table if not exists editor_secrets (key text primary key, val text not null);
alter table editor_secrets enable row level security;  -- tanpa policy = tak terbaca anon
insert into editor_secrets(key, val) values ('pin_hash', encode(sha256('9100'::bytea),'hex'))
on conflict (key) do nothing;
delete from configurations where key = 'editor_pin_hash';

-- 4. Fungsi bantuan: cek PIN
create or replace function editor_check_pin(p_pin text) returns boolean
language plpgsql stable as $$
declare v text;
begin
  select val into v from editor_secrets where key = 'pin_hash';
  return v is not null and v = encode(sha256(coalesce(p_pin,'')::bytea),'hex');
end $$;

-- 5. Simpan override teks/gambar (bulk upsert)
create or replace function editor_save_overrides(p_pin text, p_rows jsonb) returns jsonb
language plpgsql security definer as $$
declare r jsonb; n int := 0;
begin
  if not editor_check_pin(p_pin) then
    return jsonb_build_object('ok', false, 'error', 'PIN salah');
  end if;
  if p_rows is null or jsonb_typeof(p_rows) <> 'array' then
    return jsonb_build_object('ok', false, 'error', 'rows harus array');
  end if;
  for r in select value from jsonb_array_elements(p_rows) loop
    if r->>'el_key' is null or r->>'el_key' = '' then continue; end if;
    insert into site_overrides(route, el_key, o_type, o_value, orig_text)
    values (coalesce(r->>'route',''), r->>'el_key',
            case when r->>'o_type' = 'img' then 'img' else 'text' end,
            coalesce(r->>'o_value',''), coalesce(r->>'orig_text',''))
    on conflict (route, el_key)
    do update set o_type = excluded.o_type, o_value = excluded.o_value,
                  orig_text = excluded.orig_text, updated_at = now();
    n := n + 1;
  end loop;
  return jsonb_build_object('ok', true, 'saved', n);
end $$;

-- 6. Hapus satu override (kembalikan ke tampilan asli)
create or replace function editor_delete_override(p_pin text, p_route text, p_key text) returns jsonb
language plpgsql security definer as $$
begin
  if not editor_check_pin(p_pin) then
    return jsonb_build_object('ok', false, 'error', 'PIN salah');
  end if;
  delete from site_overrides where route = p_route and el_key = p_key;
  return jsonb_build_object('ok', true);
end $$;

-- 7. Simpan tema (hanya warna hex valid)
create or replace function editor_save_theme(p_pin text, p_rows jsonb) returns jsonb
language plpgsql security definer as $$
declare r jsonb; k text; v text;
begin
  if not editor_check_pin(p_pin) then
    return jsonb_build_object('ok', false, 'error', 'PIN salah');
  end if;
  if p_rows is null or jsonb_typeof(p_rows) <> 'array' then
    return jsonb_build_object('ok', false, 'error', 'rows harus array');
  end if;
  for r in select value from jsonb_array_elements(p_rows) loop
    k := r->>'key'; v := r->>'value';
    if k in ('theme_primary','theme_accent') and v ~ '^#[0-9a-fA-F]{6}$' then
      insert into configurations(key, value) values (k, to_jsonb(v))
      on conflict (key) do update set value = excluded.value;
    end if;
  end loop;
  return jsonb_build_object('ok', true);
end $$;

-- 8. Kelola menu navigasi: upsert | delete | reorder | reset
create or replace function editor_nav(p_pin text, p_op text, p_payload jsonb) returns jsonb
language plpgsql security definer as $$
declare r jsonb; new_id bigint;
begin
  if not editor_check_pin(p_pin) then
    return jsonb_build_object('ok', false, 'error', 'PIN salah');
  end if;
  if p_op = 'upsert' then
    if p_payload->>'id' is null or p_payload->>'id' = '' then
      insert into nav_items(grp, grp_title, grp_sort, label, href, descr, external, item_sort, visible)
      values (coalesce(p_payload->>'grp','publik'),
              coalesce(p_payload->>'grp_title','Menu Lain'),
              coalesce((p_payload->>'grp_sort')::int, 9),
              coalesce(p_payload->>'label','Menu Baru'),
              coalesce(p_payload->>'href','#'),
              coalesce(p_payload->>'descr',''),
              coalesce((p_payload->>'external')::boolean, false),
              coalesce((p_payload->>'item_sort')::int, 99),
              true)
      returning id into new_id;
      return jsonb_build_object('ok', true, 'id', new_id);
    else
      update nav_items set
        label = coalesce(p_payload->>'label', label),
        href = coalesce(p_payload->>'href', href),
        descr = coalesce(p_payload->>'descr', descr),
        grp_title = coalesce(p_payload->>'grp_title', grp_title),
        visible = coalesce((p_payload->>'visible')::boolean, visible),
        updated_at = now()
      where id = (p_payload->>'id')::bigint;
      return jsonb_build_object('ok', true);
    end if;
  elsif p_op = 'delete' then
    delete from nav_items where id = (p_payload->>'id')::bigint;
    return jsonb_build_object('ok', true);
  elsif p_op = 'reorder' then
    if p_payload is null or jsonb_typeof(p_payload) <> 'array' then
      return jsonb_build_object('ok', false, 'error', 'payload harus array');
    end if;
    for r in select value from jsonb_array_elements(p_payload) loop
      update nav_items set item_sort = (r->>'item_sort')::int, updated_at = now()
      where id = (r->>'id')::bigint;
    end loop;
    return jsonb_build_object('ok', true);
  elsif p_op = 'reset' then
    delete from nav_items;   -- kembali memakai nav.json bawaan
    return jsonb_build_object('ok', true);
  end if;
  return jsonb_build_object('ok', false, 'error', 'operasi tidak dikenal');
end $$;

grant execute on function editor_check_pin(text) to anon, authenticated;
grant execute on function editor_save_overrides(text, jsonb) to anon, authenticated;
grant execute on function editor_delete_override(text, text, text) to anon, authenticated;
grant execute on function editor_save_theme(text, jsonb) to anon, authenticated;
grant execute on function editor_nav(text, text, jsonb) to anon, authenticated;

notify pgrst, 'reload schema';
commit;
