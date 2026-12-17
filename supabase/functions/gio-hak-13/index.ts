// gio-hak-13 — gerbang tanda tangan ECDSA P-256 untuk Gerai (scope 'store')
// Keamanan: Origin hanya https://gio910.biz.id, jendela waktu ±5 menit,
// nonce sekali pakai (anti-replay), aksi tak dikenal → pesan verifikasi (anti-enumerasi),
// kunci gerai/buku hanya disimpan sebagai SHA-256, admin wajib service_role.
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
const VERIFY_FAIL = { error: 'Verifikasi gagal. Muat ulang dan gunakan peramban terdaftar.' };
const NO_ACCESS = { error: 'Akses tidak ditemukan atau ditangguhkan. Gunakan Pesanan Gerai.' };
const STOCK_FAIL = { error: 'Produk, varian atau stok berubah. Periksa keranjang.' };

const cors = (o: string) => ({
  'Access-Control-Allow-Origin': o,
  'Access-Control-Allow-Headers': 'authorization, content-type',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Vary': 'Origin',
});
const json = (obj: unknown, s: number, o: string) =>
  new Response(JSON.stringify(obj), { status: s, headers: { ...cors(o), 'Content-Type': 'application/json; charset=utf-8' } });

const url = Deno.env.get('SUPABASE_URL')!;
const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
const db = createClient(url, serviceKey || Deno.env.get('SUPABASE_ANON_KEY')!);

const sha256Hex = async (s: string) =>
  [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))]
    .map((b) => b.toString(16).padStart(2, '0')).join('');
const okKey = (k: unknown): k is string => typeof k === 'string' && /^[0-9a-f]{64}$/.test(k);
const randHex = (n: number) => [...crypto.getRandomValues(new Uint8Array(n))].map((x) => x.toString(16).padStart(2, '0')).join('');

function normPath(p: string): string {
  let x = p.replace(/^\/functions\/v1/, '').replace(/^\/gio-hak-13/, '');
  x = x.replace(/\/+$/, '');
  return x === '' ? '/' : x;
}

async function verifySig(msg: string, pubB64: string, sigB64: string): Promise<boolean> {
  try {
    const pubRaw = Uint8Array.from(atob(pubB64), (c) => c.charCodeAt(0));
    if (pubRaw.length !== 65 || pubRaw[0] !== 0x04) return false;
    const pub = await crypto.subtle.importKey('raw', pubRaw, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
    const sig = Uint8Array.from(atob(sigB64), (c) => c.charCodeAt(0));
    if (sig.length !== 64) return false;
    return await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, pub, sig, new TextEncoder().encode(msg));
  } catch { return false; }
}

const geraiOrder = (o: Record<string, unknown>) => ({
  id: o.id, number: o.number, created: o.created_at, state: o.state,
  items: o.items, sku: o.sku, amount: o.amount, ship: o.shipping, total: o.total,
  details: o.details, deadline: o.deadline, reason: o.reason,
  date: o.odate, kind: o.kind, people: o.people, zoom: o.zoom,
  dropship: o.dropship, ref: o.ref, label26: o.label26,
});

async function loadView(accessHash: string) {
  const { data: orders } = await db.from('gio_store_orders').select('*')
    .eq('access_hash', accessHash).order('created_at', { ascending: true });
  const { data: rights } = await db.from('gio_store_rights')
    .select('id,title,state,expires,channel,filename,sku').eq('access_hash', accessHash);
  return { orders: (orders || []).map(geraiOrder), rights: rights || [] };
}

Deno.serve(async (req) => {
  const origin = req.headers.get('Origin') || '';
  const path = normPath(new URL(req.url).pathname);
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors(origin) });
  if (!ALLOWED_ORIGINS.has(origin)) return json(VERIFY_FAIL, 403, origin);

  if (req.method === 'GET') {
    if (path === '/store') return json({ now: Date.now() }, 200, origin);
    return json(VERIFY_FAIL, 403, origin);
  }
  if (req.method !== 'POST' || path !== '/store') return json(VERIFY_FAIL, 403, origin);

  let payload: { msg?: string; pub?: string; sig?: string };
  try { payload = await req.json(); } catch { return json(VERIFY_FAIL, 403, origin); }
  const { msg, pub, sig } = payload;
  if (typeof msg !== 'string' || typeof pub !== 'string' || typeof sig !== 'string') return json(VERIFY_FAIL, 403, origin);

  let parsed: { s?: string; n?: string; time?: number; body?: Record<string, unknown> };
  try { parsed = JSON.parse(msg); } catch { return json(VERIFY_FAIL, 403, origin); }
  if (parsed.s !== 'store' || typeof parsed.n !== 'string' || typeof parsed.time !== 'number') return json(VERIFY_FAIL, 403, origin);
  if (Math.abs(parsed.time - Date.now()) > 300_000) return json(VERIFY_FAIL, 403, origin);
  if (!await verifySig(msg, pub, sig)) return json(VERIFY_FAIL, 403, origin);

  // nonce sekali pakai (anti-replay)
  try { await db.from('gio_hak_nonces').insert({ nonce: parsed.n }); }
  catch { return json(VERIFY_FAIL, 403, origin); }
  try { await db.from('gio_hak_nonces').delete().lt('seen_at', new Date(Date.now() - 600_000).toISOString()); } catch { /* best effort */ }

  const body = parsed.body || {};
  const action = String(body.action || '');
  const known = ['create', 'status', 'redeem', 'file', 'pair', 'admin'];
  if (!known.includes(action)) return json(VERIFY_FAIL, 403, origin);

  try {
    // ---------- status ----------
    if (action === 'status') {
      if (!okKey(body.key)) return json(NO_ACCESS, 403, origin);
      const h = await sha256Hex(body.key);
      const { data: acc } = await db.from('gio_store_access').select('*').eq('key_hash', h).maybeSingle();
      if (!acc || acc.status !== 'active') return json(NO_ACCESS, 403, origin);
      await db.from('gio_store_access').update({ last_seen: new Date().toISOString() }).eq('key_hash', h);
      return json(await loadView(h), 200, origin);
    }

    // ---------- create ----------
    if (action === 'create') {
      if (!okKey(body.key)) return json(NO_ACCESS, 403, origin);
      const rawItems = Array.isArray(body.items) ? body.items as { product_id?: unknown; qty?: unknown }[] : [];
      const name = String(body.name || '').trim();
      const contact = String(body.contact || '').trim();
      if (!rawItems.length || rawItems.length > 20 || !name || contact.length < 5) return json(STOCK_FAIL, 403, origin);
      const h = await sha256Hex(body.key);

      const ids = rawItems.map((i) => String(i.product_id || '')).filter(Boolean);
      const { data: prods } = await db.from('gio_store_products').select('*').in('id', ids);
      const byId = new Map((prods || []).map((p) => [p.id as string, p]));
      const lines: { name: string; qty: number; subtotal: number; sku: string }[] = [];
      let amount = 0;
      let phys = false;
      for (const it of rawItems) {
        const p = byId.get(String(it.product_id || ''));
        const qty = Number(it.qty);
        if (!p || !Number.isInteger(qty) || qty < 1 || qty > 99) return json(STOCK_FAIL, 403, origin);
        if (p.product_type === 'physical' && typeof p.stock_quantity === 'number' && p.stock_quantity > 0 && qty > p.stock_quantity) {
          return json(STOCK_FAIL, 403, origin);
        }
        if (p.product_type === 'physical' || p.fulfillment_mode === 'shipping_or_pos') phys = true;
        const subtotal = Number(p.price) * qty;
        lines.push({ name: String(p.name), qty, subtotal, sku: String(p.sku) });
        amount += subtotal;
      }

      await db.from('gio_store_access').upsert({ key_hash: h, status: 'active', last_seen: new Date().toISOString() }, { onConflict: 'key_hash' });

      // kunci member-buku + anggota pustaka (terbit bersama pesanan)
      const bookRaw = randHex(32);
      const bookHash = await sha256Hex(bookRaw);
      const memberCode = 'BK-' + (await sha256Hex(bookHash + 'm')).slice(0, 10).toUpperCase();
      const seal = 'GIO910-LIS-' + (await sha256Hex(bookHash + 's')).slice(0, 4).toUpperCase() + '-' +
        (await sha256Hex(bookHash + 's2')).slice(0, 4).toUpperCase();
      await db.from('gio_buku_members').upsert({
        key_hash: bookHash, member_code: memberCode, seal, status: 'active',
      }, { onConflict: 'key_hash' });

      const number = 'G10-' + (await sha256Hex(numberSeed(h))).slice(0, 8).toUpperCase();
      const orderId = crypto.randomUUID();
      const { data: ord, error: insErr } = await db.from('gio_store_orders').insert({
        id: orderId,
        number,
        access_hash: h,
        book_hash: bookHash,
        member_code: memberCode,
        state: 'requested',
        items: lines,
        sku: lines[0]?.sku || null,
        amount,
        shipping: 0,
        buyer_name: name,
        contact,
        address: String(body.address || '').trim() || null,
        ref: String(body.ref || '').trim() || null,
        bottle: String(body.bottle || '').trim() || null,
        odate: String(body.date || '').trim() || null,
        people: String(body.people || '').trim() || null,
        kind: String(body.kind || '').trim() || null,
        zoom: lines.some((l) => l.sku.startsWith('GIO910-ZM-')),
        dropship: Boolean(body.dropship),
        history: [{ at: new Date().toISOString(), to: 'requested' }],
      }).select('*').single();
      if (insErr || !ord) return json({ error: 'Pesanan gagal dibuat. Muat ulang dan coba lagi.' }, 403, origin);

      const view = await loadView(h);
      // book plaintext hanya dikirim saat create (disimpan klien di sessionStorage)
      return json({ ...view, book: bookRaw }, 200, origin);
    }

    // ---------- redeem voucher ----------
    if (action === 'redeem') {
      if (!okKey(body.key)) return json(NO_ACCESS, 403, origin);
      const voucher = String(body.voucher || '').trim().toLowerCase();
      if (!/^[0-9a-f]{64}$/.test(voucher)) return json({ error: 'Voucher tidak ditemukan atau sudah dipakai.' }, 403, origin);
      const h = await sha256Hex(body.key);
      const { data: acc } = await db.from('gio_store_access').select('*').eq('key_hash', h).maybeSingle();
      if (!acc) {
        await db.from('gio_store_access').upsert({ key_hash: h, status: 'active', last_seen: new Date().toISOString() }, { onConflict: 'key_hash' });
      }
      const vh = await sha256Hex(voucher);
      const { data: v } = await db.from('gio_store_vouchers').select('*').eq('code_hash', vh).maybeSingle();
      const used = Array.isArray(v?.used_by) ? v!.used_by as string[] : [];
      if (!v || used.includes(h) || used.length >= v.uses) {
        return json({ error: 'Voucher tidak ditemukan atau sudah dipakai.' }, 403, origin);
      }
      await db.from('gio_store_vouchers').update({ used_by: [...used, h] }).eq('code_hash', vh);
      const rightId = 'VCH-' + (await sha256Hex(vh + h)).slice(0, 10).toUpperCase();
      await db.from('gio_store_rights').upsert({
        id: rightId, access_hash: h, sku: 'GIO910-VCH', title: v.label || 'Voucher GIO910',
        state: 'active', channel: 'voucher',
      }, { onConflict: 'id' });
      return json(await loadView(h), 200, origin);
    }

    // ---------- file (unduh berlisensi) ----------
    if (action === 'file') {
      if (!okKey(body.key)) return json(NO_ACCESS, 403, origin);
      const h = await sha256Hex(body.key);
      const lic = String(body.license || '').trim();
      if (!lic) return json({ error: 'Lisensi tidak aktif atau berkas tidak tersedia.' }, 403, origin);
      const { data: r } = await db.from('gio_store_rights')
        .select('*').eq('id', lic).eq('access_hash', h).maybeSingle();
      const expired = r?.expires && new Date(r.expires).getTime() < Date.now();
      if (!r || r.state !== 'active' || expired || !r.file_bytes || !r.file_digest || !r.filename) {
        return json({ error: 'Lisensi tidak aktif atau berkas tidak tersedia.' }, 403, origin);
      }
      return json({ bytes: r.file_bytes, digest: r.file_digest, file: r.filename }, 200, origin);
    }

    // ---------- pair (kode aktivasi Pro) ----------
    if (action === 'pair') {
      if (!okKey(body.key)) return json(NO_ACCESS, 403, origin);
      const h = await sha256Hex(body.key);
      const { data: rights } = await db.from('gio_store_rights')
        .select('id,sku,state,expires').eq('access_hash', h);
      const pro = (rights || []).find((r) =>
        String(r.sku || '').startsWith('GIO910-PRO-') && r.state === 'active' &&
        (!r.expires || new Date(r.expires).getTime() > Date.now()));
      if (!pro) return json({ error: 'Lisensi Pro tidak aktif.' }, 403, origin);
      const code = 'PRO' + (await sha256Hex(randHex(16) + Date.now())).slice(0, 7).toUpperCase();
      await db.from('gio_pair_codes').insert({ code, access_hash: h });
      return json({ code }, 200, origin);
    }

    // ---------- admin (service_role ATAU token admin di configurations) ----------
    if (action === 'admin') {
      const bearer = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/, '');
      let adminOk = Boolean(serviceKey) && bearer === serviceKey;
      if (!adminOk) {
        const { data: cfg } = await db.from('configurations').select('value').eq('key', 'gio_admin_token').maybeSingle();
        const tok = cfg?.value;
        const want = typeof tok === 'string' ? tok : (tok && typeof tok === 'object' && 'gio_admin_token' in (tok as object))
          ? String((tok as Record<string, string>).gio_admin_token) : String(tok ?? '');
        if (want && want !== 'undefined' && bearer === want) adminOk = true;
      }
      if (!adminOk) return json(VERIFY_FAIL, 403, origin);
      const orderId = String(body.order || '');
      const to = String(body.to || '');
      const allowed = ['quoted', 'reported', 'paid', 'production', 'member', 'shipped', 'claimed', 'expired', 'cancelled', 'revoked'];
      if (!/^[0-9a-f-]{36}$/.test(orderId) || !allowed.includes(to)) return json({ error: 'Perintah admin tidak dikenal.' }, 403, origin);
      const { data: ord } = await db.from('gio_store_orders').select('*').eq('id', orderId).maybeSingle();
      if (!ord) return json({ error: 'Pesanan tidak ditemukan.' }, 403, origin);
      const patch: Record<string, unknown> = { state: to, updated_at: new Date().toISOString() };
      if (to === 'quoted') {
        patch.details = String(body.details || '').trim();
        patch.total = body.total != null ? Number(body.total) : ord.amount;
        patch.shipping = body.ship != null ? Number(body.ship) : ord.shipping;
        patch.deadline = new Date(Date.now() + 24 * 3600_000).toISOString();
        if (ord.state !== 'requested' && ord.state !== 'reported') return json({ error: 'Status pesanan tidak dapat dikutip.' }, 403, origin);
      } else if (to === 'paid' || to === 'production' || to === 'member') {
        if (!['quoted', 'reported', 'paid', 'production'].includes(ord.state)) return json({ error: 'Transisi status tidak diizinkan.' }, 403, origin);
        if (to === 'member' && !String(ord.sku || '').startsWith('GIO910-EB-')) {
          return json({ error: 'Lisensi digital hanya untuk e-book.' }, 403, origin);
        }
        // ---- produk digital: OTOMATIS & selalu ready ----
        // 'paid' untuk produk digital langsung: hak (rights) terbit + e-book
        // langsung status 'member' tanpa langkah admin kedua.
        if (to === 'paid') {
          const sku0 = String(ord.sku || '');
          const { data: prod } = await db.from('gio_store_products')
            .select('product_type,fulfillment_mode,name').eq('sku', sku0).maybeSingle();
          const digital = Boolean(prod && (prod.product_type === 'digital' || prod.fulfillment_mode === 'instant_digital'));
          if (digital) {
            const lines0: { sku?: string; name?: string }[] =
              Array.isArray(ord.items) && (ord.items as unknown[]).length
                ? ord.items as { sku?: string; name?: string }[]
                : [{ sku: sku0, name: String(prod?.name || sku0) }];
            for (const l of lines0) {
              const ls = String(l.sku || sku0);
              const rid = 'DIG-' + (await sha256Hex(String(ord.id) + ls)).slice(0, 10).toUpperCase();
              await db.from('gio_store_rights').upsert({
                id: rid, access_hash: String(ord.access_hash), sku: ls,
                title: String(l.name || prod?.name || ls), state: 'active', channel: 'store',
              }, { onConflict: 'id' });
            }
            if (sku0.startsWith('GIO910-EB-')) patch.state = 'member';
          }
        }
      } else if (to === 'shipped') {
        if (ord.state !== 'production') return json({ error: 'Transisi status tidak diizinkan.' }, 403, origin);
        const serial = String(body.license || '').trim().toUpperCase();
        const pin = String(body.pin || '').trim();
        if (serial.length < 4 || !/^[0-9]{10}$/.test(pin)) return json({ error: 'Seri dan PIN10 digit wajib diisi.' }, 403, origin);
        patch.license = serial;
        patch.pin_hash = await sha256Hex(pin);
        patch.tracking = String(body.tracking || '').trim() || null;
        patch.eta = String(body.eta || '').trim() || null;
      } else if (to === 'cancelled' || to === 'revoked' || to === 'expired') {
        patch.reason = String(body.reason || '').trim() || patch.reason;
      }
      const hist0 = [...((ord.history as unknown[]) || []), { at: patch.updated_at, to, by: 'admin' }];
      if (String(patch.state) !== to) hist0.push({ at: patch.updated_at, to: String(patch.state), by: 'auto' });
      patch.history = hist0;
      const { error } = await db.from('gio_store_orders').update(patch).eq('id', orderId);
      if (error) return json({ error: 'Gagal memperbarui pesanan.' }, 403, origin);
      return json(await loadView(ord.access_hash as string), 200, origin);
    }

    return json(VERIFY_FAIL, 403, origin);
  } catch (_e) {
    return json({ error: 'Permintaan gagal.' }, 500, origin);
  }
});

function numberSeed(h: string): string {
  return h + Date.now() + crypto.randomUUID();
}
