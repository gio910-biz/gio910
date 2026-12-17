// gio-edit — Mode Edit situs GIO910 (PIN-protected)
// GET  ?page=/index.html  → daftar override (publik, dipakai applier halaman)
// GET                      → daftar halaman yang punya override
// POST {pin, op:'set'|'clear', page, selector, html} → simpan/hapus (PIN wajib)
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
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Vary': 'Origin',
});
const json = (obj: unknown, s: number, o: string) =>
  new Response(JSON.stringify(obj), { status: s, headers: { ...cors(o), 'Content-Type': 'application/json; charset=utf-8' } });

const url = Deno.env.get('SUPABASE_URL')!;
const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || Deno.env.get('SUPABASE_ANON_KEY')!;
const db = createClient(url, key);

const sha256Hex = async (s: string) =>
  [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))]
    .map((b) => b.toString(16).padStart(2, '0')).join('');

const normPage = (p: string) => {
  let x = (p || '').split('?')[0].split('#')[0].trim();
  if (x === '' || x === '/') x = '/index.html';
  if (!x.startsWith('/')) x = '/' + x;
  if (x.endsWith('/')) x = x.slice(0, -1) + (x === '/' ? '' : '');
  return x;
};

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

Deno.serve(async (req) => {
  const origin = req.headers.get('Origin') || '';
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors(origin) });
  if (!ALLOWED_ORIGINS.has(origin)) return json({ error: 'Origin tidak diizinkan.' }, 403, origin);

  try {
    if (req.method === 'GET') {
      const page = new URL(req.url).searchParams.get('page');
      if (page) {
        const { data } = await db.from('gio_edit_overrides')
          .select('selector,html,updated_at').eq('page', normPage(page)).order('selector');
        return json({ overrides: data || [] }, 200, origin);
      }
      const { data } = await db.from('gio_edit_overrides').select('page').order('page');
      const pages = [...new Set((data || []).map((r) => r.page))];
      return json({ pages }, 200, origin);
    }

    if (req.method !== 'POST') return json({ error: 'Metode tidak sesuai.' }, 405, origin);
    const b = await req.json().catch(() => ({}));
    const pin = String(b.pin || '');
    const op = String(b.op || 'set');
    const page = normPage(String(b.page || ''));
    const selector = String(b.selector || '').trim().slice(0, 300);
    const html = String(b.html ?? '');

    if (!/^[0-9-]{4,12}$/.test(pin)) return json({ error: 'PIN tidak sesuai.' }, 403, origin);
    const { data: cfg } = await db.from('configurations').select('value').eq('key', 'gio_edit_pin').maybeSingle();
    const want = typeof cfg?.value === 'string' ? cfg.value : '';
    const pinOk = Boolean(want) && (await sha256Hex(pin)) === want;
    if (!pinOk) {
      // brute-force terbatas:5 percobaan salah per5 menit
      const ip = (req.headers.get('x-forwarded-for') || 'na').split(',')[0].trim();
      if (!await hit('gioedit-pin:' + ip, 5, 300)) {
        return json({ error: 'Terlalu banyak percobaan. Tunggu beberapa menit.' }, 429, origin);
      }
      return json({ error: 'PIN tidak sesuai.' }, 403, origin);
    }
    // PIN benar — operasi sah tidak dibatasi

    if (op === 'ping') {
      return json({ ok: true, op: 'ping' }, 200, origin);
    }
    if (!['set', 'clear'].includes(op)) return json({ error: 'Operasi tidak dikenal.' }, 400, origin);

    if (op === 'clear') {
      if (!page || !selector) return json({ error: 'Halaman dan selector wajib diisi.' }, 400, origin);
      await db.from('gio_edit_overrides').delete().eq('page', page).eq('selector', selector);
      return json({ ok: true, op: 'clear' }, 200, origin);
    }

    if (!page || !selector || selector.length < 1 || html.length > 100_000) {
      return json({ error: 'Halaman, selector, dan isi wajib diisi.' }, 400, origin);
    }
    await db.from('gio_edit_overrides').upsert({
      page, selector, html, updated_at: new Date().toISOString(),
    }, { onConflict: 'page,selector' });
    return json({ ok: true, op: 'set', page, selector }, 200, origin);
  } catch (_e) {
    return json({ error: 'Permintaan gagal.' }, 500, origin);
  }
});
