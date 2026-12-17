// gio-lelang — lelang online Gerai GIO910 (mis. Hot Wheels Limited Edition)
// Jadwal operasional: setiap Rabu pertama bulan (lihat ends_at tiap lelang).
// Kontrak: POST {action:'list'} | POST {action:'bid', id, name, contact, amount}
// Status diturunkan dari waktu: scheduled → live → closed (pemenang dihitung otomatis).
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
const BAD = { error: 'Periksa isian lelang.' };
const NOPE = { error: 'Lelang tidak tersedia.' };

const url = Deno.env.get('SUPABASE_URL')!;
const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || Deno.env.get('SUPABASE_ANON_KEY')!;
const db = createClient(url, key);

const mask = (s: string) => {
  const t = String(s || '').trim();
  return t ? t[0] + '***' + t.slice(-2) : '***';
};

async function hit(bucket: string, max: number, sec: number): Promise<boolean> {
  const now = new Date();
  const { data } = await db.from('gio_rate_limits').select('n,window_start').eq('bucket', bucket).maybeSingle();
  if (!data || (now.getTime() - new Date(data.window_start).getTime()) > sec * 1000) {
    await db.from('gio_rate_limits').upsert({ bucket, n: 1, window_start: now.toISOString() }, { onConflict: 'bucket' });
    return true;
  }
  if (Number(data.n) >= max) return false;
  await db.from('gio_rate_limits').upsert({ bucket, n: Number(data.n) + 1, window_start: data.window_start }, { onConflict: 'bucket' });
  return true;
}

// turunkan status + kunci pemenang bila sudah lewat waktu
async function derive(a: Record<string, unknown>) {
  const now = Date.now();
  const starts = Date.parse(String(a.starts_at));
  const ends = Date.parse(String(a.ends_at));
  let status = String(a.status || 'scheduled');
  if (status !== 'cancelled' && status !== 'closed') {
    status = now < starts ? 'scheduled' : now < ends ? 'live' : 'closed';
    if (status === 'closed' && !a.winner_amount) {
      const { data: top } = await db.from('gio_lelang_bids')
        .select('amount,name,contact').eq('lelang_id', String(a.id))
        .order('amount', { ascending: false }).order('created_at', { ascending: true }).limit(1).maybeSingle();
      const reserve = a.reserve_price != null ? Number(a.reserve_price) : 0;
      if (top && Number(top.amount) >= reserve) {
        await db.from('gio_lelang').update({
          status: 'closed', winner_name: top.name, winner_contact: top.contact,
          winner_amount: Number(top.amount), updated_at: new Date().toISOString(),
        }).eq('id', String(a.id));
        a.winner_name = top.name; a.winner_amount = Number(top.amount);
      } else {
        await db.from('gio_lelang').update({ status: 'closed', updated_at: new Date().toISOString() }).eq('id', String(a.id));
      }
    } else if (status !== String(a.status)) {
      await db.from('gio_lelang').update({ status, updated_at: new Date().toISOString() }).eq('id', String(a.id));
    }
  }
  return status;
}

async function publicView(a: Record<string, unknown>, withWinner: boolean) {
  const status = await derive(a);
  const { data: bids } = await db.from('gio_lelang_bids')
    .select('amount,name,created_at').eq('lelang_id', String(a.id))
    .order('amount', { ascending: false }).order('created_at', { ascending: true });
  const list = bids || [];
  const top = list[0] || null;
  return {
    id: a.id, title: a.title, description: a.description, image: a.image, sku: a.sku,
    start_price: Number(a.start_price), min_increment: Number(a.min_increment),
    starts_at: a.starts_at, ends_at: a.ends_at, status,
    bid_count: list.length,
    top_amount: top ? Number(top.amount) : null,
    top_name: top ? mask(String(top.name)) : null,
    next_min: Math.max(Number(a.start_price), (top ? Number(top.amount) : Number(a.start_price) - Number(a.min_increment)) + Number(a.min_increment)),
    history: status === 'live' ? list.slice(0, 10).map(b => ({ amount: Number(b.amount), name: mask(String(b.name)) })) : [],
    winner: (status === 'closed' && withWinner && a.winner_amount)
      ? { name: mask(String(a.winner_name || '')), amount: Number(a.winner_amount) } : null,
    schedule_note: 'Lelang berlangsung setiap Rabu pertama bulan · WIB',
  };
}

Deno.serve(async (req) => {
  const origin = req.headers.get('Origin') || '';
  if (!ALLOWED_ORIGINS.has(origin)) return json({ error: 'Origin tidak diizinkan.' }, 403, origin || ALLOWED_ORIGINS.values().next().value!);
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(origin) });
  if (req.method !== 'POST') return json({ error: 'Metode tidak sesuai.' }, 405, origin);

  const ip = (req.headers.get('x-forwarded-for') || 'unknown').split(',')[0].trim();
  let body: Record<string, unknown> = {};
  try { body = await req.json(); } catch { return json(BAD, 400, origin); }
  const action = String(body.action || '');

  try {
    if (action === 'list') {
      const { data: rows, error } = await db.from('gio_lelang').select('*').order('starts_at', { ascending: false });
      if (error) return json(NOPE, 403, origin);
      const out = [];
      for (const a of rows || []) out.push(await publicView(a, true));
      return json({ auctions: out }, 200, origin);
    }

    if (action === 'bid') {
      if (!(await hit(`lelang:${ip}`, 5, 60))) return json({ error: 'Terlalu banyak percobaan. Coba sebentar lagi.' }, 429, origin);
      const id = String(body.id || '');
      const name = String(body.name || '').trim();
      const contact = String(body.contact || '').trim();
      const amount = Math.floor(Number(body.amount));
      if (!id || name.length < 2 || !/^[0-9+\-\s]{8,20}$/.test(contact) || !Number.isFinite(amount)) return json(BAD, 400, origin);
      const { data: a } = await db.from('gio_lelang').select('*').eq('id', id).maybeSingle();
      if (!a) return json(NOPE, 403, origin);
      const status = await derive(a);
      if (status !== 'live') return json({ error: 'Lelang belum dibuka atau sudah ditutup.' }, 403, origin);
      const { data: top } = await db.from('gio_lelang_bids')
        .select('amount').eq('lelang_id', id)
        .order('amount', { ascending: false }).order('created_at', { ascending: true }).limit(1).maybeSingle();
      const min = Math.max(Number(a.start_price), (top ? Number(top.amount) : Number(a.start_price) - Number(a.min_increment)) + Number(a.min_increment));
      if (amount < min) return json({ error: 'Tawaran minimum Rp' + min.toLocaleString('id-ID') + '.' }, 403, origin);
      const { error: ins } = await db.from('gio_lelang_bids').insert({ lelang_id: id, name, contact, amount });
      if (ins) return json({ error: 'Tawaran gagal dicatat. Coba lagi.' }, 403, origin);
      return json(await publicView(a, false), 200, origin);
    }

    return json(NOPE, 403, origin);
  } catch (_e) {
    return json({ error: 'Permintaan gagal.' }, 500, origin);
  }
});
