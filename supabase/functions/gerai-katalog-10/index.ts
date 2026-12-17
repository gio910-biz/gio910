// gerai-katalog-10 — katalog & affiliate Gerai GIO910
// Gate: Origin hanya https://gio910.biz.id (paritas live).
// Tanpa Origin → 403 {}. POST wajib (GET+Origin → 400 {}).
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
const cors = (origin: string) => ({
  'Access-Control-Allow-Origin': origin,
  'Access-Control-Allow-Headers': 'authorization, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Vary': 'Origin',
});
const json = (o: unknown, s: number, origin: string) =>
  new Response(JSON.stringify(o), { status: s, headers: { ...cors(origin), 'Content-Type': 'application/json; charset=utf-8' } });

const url = Deno.env.get('SUPABASE_URL')!;
const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || Deno.env.get('SUPABASE_ANON_KEY')!;
const db = createClient(url, key);

const okKey = (k: unknown): k is string => typeof k === 'string' && /^[0-9a-f]{64}$/.test(k);
const sha256Hex = async (s: string) =>
  [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))]
    .map((b) => b.toString(16).padStart(2, '0')).join('');

Deno.serve(async (req) => {
  const origin = req.headers.get('Origin') || '';
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors(origin) });
  if (!ALLOWED_ORIGINS.has(origin)) return json({}, 403, origin);
  if (req.method !== 'POST') return json({}, 400, origin);

  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return json({}, 400, origin); }
  const action = String(body.action || '');

  try {
    if (action === 'catalog') {
      const { data } = await db.from('gio_store_products').select('*').order('pos', { ascending: true });
      return json({ products: data || [] }, 200, origin);
    }

    if (action === 'dash') {
      if (!okKey(body.key)) return json({}, 200, origin);
      const h = await sha256Hex(body.key);
      const { data: aff } = await db.from('gio_store_affiliates').select('*').eq('access_hash', h).maybeSingle();
      if (!aff) return json({}, 200, origin);
      const { data: orders } = await db.from('gio_store_orders')
        .select('id,number,state,total,created_at').eq('access_hash', h).order('created_at', { ascending: false });
      return json({
        partner: {
          affiliate_code: aff.affiliate_code, name: aff.name, email: aff.email,
          clicks: aff.clicks, outs: aff.outs,
        },
        orders: orders || [],
      }, 200, origin);
    }

    if (action === 'join') {
      const name = String(body.name || '').trim();
      const email = String(body.email || '').trim();
      const phone = String(body.phone || '').trim();
      if (!okKey(body.key) || name.length < 3 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || phone.length < 8) {
        return json({ error: 'Periksa nama dan email atau coba lagi nanti.' }, 200, origin);
      }
      const h = await sha256Hex(body.key);
      await db.from('gio_store_access').upsert({ key_hash: h, status: 'active', last_seen: new Date().toISOString() }, { onConflict: 'key_hash' });
      const { data: existing } = await db.from('gio_store_affiliates').select('*').eq('access_hash', h).maybeSingle();
      if (existing) return json({ partner: existing }, 200, origin);
      const code = 'AFF-' + (await sha256Hex(h + Date.now())).slice(0, 8).toUpperCase();
      const { data: created, error } = await db.from('gio_store_affiliates').insert({
        access_hash: h, affiliate_code: code, name, email, phone,
      }).select('*').single();
      if (error || !created) return json({ error: 'Periksa nama dan email atau coba lagi nanti.' }, 200, origin);
      return json({ partner: created }, 200, origin);
    }

    if (action === 'in') {
      const ref = String(body.ref || '').trim().toUpperCase();
      if (ref) {
        const { data: aff } = await db.from('gio_store_affiliates').select('access_hash,clicks').eq('affiliate_code', ref).maybeSingle();
        if (aff) await db.from('gio_store_affiliates').update({ clicks: aff.clicks + 1 }).eq('access_hash', aff.access_hash);
      }
      return json({}, 200, origin);
    }

    if (action === 'out') {
      const id = String(body.id || '').trim().toUpperCase();
      const { data: aff } = await db.from('gio_store_affiliates').select('*').or(`affiliate_code.eq.${id},access_hash.eq.${id.toLowerCase()}`).maybeSingle();
      if (!aff) return json({ error: 'Tautan mitra belum tersedia.' }, 200, origin);
      const outs = Array.isArray(aff.outs) ? aff.outs : [];
      const urlOut = outs.find((o: { url?: string }) => typeof o?.url === 'string' && o.url.startsWith('https://'));
      if (!urlOut) return json({ error: 'Tautan mitra belum tersedia.' }, 200, origin);
      return json({ url: urlOut.url }, 200, origin);
    }

    return json({}, 400, origin);
  } catch (_e) {
    return json({}, 500, origin);
  }
});
