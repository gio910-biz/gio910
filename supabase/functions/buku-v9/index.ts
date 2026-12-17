// buku-v9 — Pustaka Anggota (ebook & bonus buku cetak)
// Keamanan: gate Origin, kunci hanya sebagai hash, tiket baca sekali pakai
// (TTL 60 detik), watermark lisensi, rate-limit PIN klaim.
// Kontrak halaman member-buku.html:
//   POST {action,key,order,value,...more}
//   status → {member, orders[]} | 409/400
//   ticket → {ticket};  read → {content|code, license, name?, path?}
//   report/cancel/claim → status shape
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const ALLOWED_ORIGINS = new Set([
  'https://gio910.biz.id',
  'https://www.gio910.biz.id',
  'https://gio910-jv38.vercel.app',
  'https://gio910.vercel.app',
  'https://gio910gerai.vercel.app',
  'https://slam691410.github.io',
  'https://gio910-biz.vercel.app',
]);
const cors = (o: string) => ({
  'Access-Control-Allow-Origin': o,
  'Access-Control-Allow-Headers': 'authorization, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Vary': 'Origin',
});
const json = (obj: unknown, s: number, o: string) =>
  new Response(JSON.stringify(obj), { status: s, headers: { ...cors(o), 'Content-Type': 'application/json; charset=utf-8' } });
const DENY = { error: 'Metode tidak sesuai.' };
const BAD = { error: 'Periksa kode dan isian.' };
const NOSEAT = { error: 'Periksa status pesanan dan coba lagi.' };

const url = Deno.env.get('SUPABASE_URL')!;
const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || Deno.env.get('SUPABASE_ANON_KEY')!;
const db = createClient(url, key);

const sha256Hex = async (s: string) =>
  [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))]
    .map((b) => b.toString(16).padStart(2, '0')).join('');

async function hit(bucket: string, max: number, sec: number): Promise<boolean> {
  const now = new Date();
  const { data } = await db.from('gio_rate_limits').select('n,window_start').eq('bucket', bucket).maybeSingle();
  if (!data || (now.getTime() - new Date(data.window_start).getTime()) > sec * 1000) {
    await db.from('gio_rate_limits').upsert({ bucket, n: 1, window_start: now.toISOString() }, { onConflict: 'bucket' });
    return true;
  }
  if (data.n >= max) return false;
  await db.from('gio_rate_limits').update({ n: data.n + 1 }).eq('bucket', bucket);
  return true;
}

const orderShape = (o: Record<string, unknown>) => ({
  id: o.id, sku: o.sku, state: o.state, amount: o.amount, shipping: o.shipping,
  eta: o.eta, tracking: o.tracking, license: o.license, instructions: o.instructions,
});

async function statusShape(keyHash: string) {
  const { data: mem } = await db.from('gio_buku_members').select('member_code,status').eq('key_hash', keyHash).maybeSingle();
  if (!mem || mem.status !== 'active') return null;
  const { data: orders } = await db.from('gio_store_orders')
    .select('*').eq('book_hash', keyHash).order('created_at', { ascending: true });
  await db.from('gio_buku_members').update({ last_seen: new Date().toISOString() }).eq('key_hash', keyHash);
  return { member: mem.member_code, orders: (orders || []).map(orderShape) };
}

Deno.serve(async (req) => {
  const origin = req.headers.get('Origin') || '';
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors(origin) });
  if (!ALLOWED_ORIGINS.has(origin) || req.method !== 'POST') return json(DENY, 403, origin);

  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return json(BAD, 400, origin); }

  const action = String(b.action || '');
  const keyRaw = typeof b.key === 'string' ? b.key.trim().toLowerCase() : '';
  if (!/^[0-9a-f]{64}$/.test(keyRaw)) return json(BAD, 400, origin);
  if (!['status', 'ticket', 'read', 'report', 'cancel', 'claim'].includes(action)) return json(BAD, 400, origin);
  const keyHash = await sha256Hex(keyRaw);
  const orderId = typeof b.order === 'string' ? b.order : '';
  const value = typeof b.value === 'string' ? b.value : '';
  const uuidRe = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

  try {
    if (action === 'status') {
      const d = await statusShape(keyHash);
      if (!d) return json(NOSEAT, 409, origin);
      return json(d, 200, origin);
    }

    // aksi berbasis pesanan — anggota & pesanan harus terhubung
    if (!uuidRe.test(orderId)) return json(BAD, 400, origin);
    const { data: ord } = await db.from('gio_store_orders').select('*').eq('id', orderId).eq('book_hash', keyHash).maybeSingle();
    if (!ord) return json(NOSEAT, 409, origin);

    if (action === 'ticket') {
      const item = value.trim().toUpperCase();
      if (!/^[CF][0-9]{2}$/.test(item)) return json(BAD, 400, origin);
      const isChapter = item[0] === 'C';
      if (isChapter && ord.state !== 'member') return json(NOSEAT, 409, origin);
      if (!isChapter && !['member', 'claimed'].includes(String(ord.state))) return json(NOSEAT, 409, origin);
      if (!await hit('bkt:' + keyHash, 20, 60)) return json({ error: 'Terlalu banyak permintaan. Coba lagi nanti.' }, 429, origin);
      const jti = crypto.randomUUID();
      await db.from('gio_buku_tickets').insert({
        jti, key_hash: keyHash, order_id: orderId, item,
        expires_at: new Date(Date.now() + 60_000).toISOString(),
      });
      return json({ ticket: jti }, 200, origin);
    }

    if (action === 'read') {
      const jti = value.trim();
      if (!uuidRe.test(jti)) return json(BAD, 400, origin);
      const { data: t } = await db.from('gio_buku_tickets')
        .select('*').eq('jti', jti).eq('key_hash', keyHash).eq('order_id', orderId).maybeSingle();
      if (!t || t.used_at || new Date(t.expires_at).getTime() < Date.now()) return json(NOSEAT, 409, origin);
      // tiket sekali pakai — klaim atomik
      const { data: claimed } = await db.from('gio_buku_tickets')
        .update({ used_at: new Date().toISOString() }).eq('jti', jti).is('used_at', null).select('jti');
      if (!claimed?.length) return json(NOSEAT, 409, origin);
      const { data: mem } = await db.from('gio_buku_members').select('seal').eq('key_hash', keyHash).maybeSingle();
      const seal = mem?.seal || 'GIO910-LIS';
      if (t.item[0] === 'C') {
        const { data: ch } = await db.from('gio_buku_chapters').select('content').eq('id', t.item).maybeSingle();
        if (!ch) return json(NOSEAT, 409, origin);
        return json({ content: ch.content, license: seal }, 200, origin);
      }
      const { data: sc } = await db.from('gio_buku_scripts').select('name,path,code').eq('id', t.item).maybeSingle();
      if (!sc) return json(NOSEAT, 409, origin);
      return json({ name: sc.name, path: sc.path, code: sc.code, license: seal }, 200, origin);
    }

    if (action === 'report') {
      if (ord.state !== 'quoted' || value.trim().length < 4) return json(BAD, 400, origin);
      await db.from('gio_store_orders').update({
        state: 'reported', note: value.trim(), updated_at: new Date().toISOString(),
        history: [...((ord.history as unknown[]) || []), { at: new Date().toISOString(), to: 'reported' }],
      }).eq('id', orderId);
      const d = await statusShape(keyHash);
      return json(d, 200, origin);
    }

    if (action === 'cancel') {
      if (!['requested', 'quoted'].includes(String(ord.state))) return json(NOSEAT, 409, origin);
      await db.from('gio_store_orders').update({
        state: 'cancelled', updated_at: new Date().toISOString(),
        history: [...((ord.history as unknown[]) || []), { at: new Date().toISOString(), to: 'cancelled' }],
      }).eq('id', orderId);
      const d = await statusShape(keyHash);
      return json(d, 200, origin);
    }

    // claim: PIN gosok10 digit + seri pada stiker — rate-limit ketat
    if (!await hit('bkc:' + orderId, 5, 900)) {
      return json({ error: 'Terlalu banyak percobaan. Tunggu beberapa menit.' }, 429, origin);
    }
    const serial = String((b as { serial?: unknown }).serial || '').trim().toUpperCase();
    const pin = value.trim();
    if (ord.state !== 'shipped' || !/^[0-9]{10}$/.test(pin) || serial.length < 4) return json(BAD, 400, origin);
    const pinOk = ord.pin_hash && (await sha256Hex(pin)) === ord.pin_hash;
    const serialOk = ord.license && serial === String(ord.license).toUpperCase();
    if (!pinOk || !serialOk) return json({ error: 'Seri atau PIN tidak sesuai. Periksa stiker dan kertas gosok.' }, 403, origin);
    await db.from('gio_store_orders').update({
      state: 'claimed', updated_at: new Date().toISOString(),
      history: [...((ord.history as unknown[]) || []), { at: new Date().toISOString(), to: 'claimed' }],
    }).eq('id', orderId);
    const d = await statusShape(keyHash);
    return json(d, 200, origin);
  } catch (_e) {
    return json({ error: 'Permintaan gagal.' }, 500, origin);
  }
});
