// =============================================================================
// GIO910 PT Gerai Trust Telemetry, Verified Reviews & Smart Recommendation Engine
// Edge Function: gio910-gerai-trust v1.0.0 (Supabase dttclgkjfiwcovvqrckw)
//
// Zero-Trust & 100% Honest Data Architecture:
//   - Computes REAL live metrics per SKU directly from store_orders & store_product_reviews
//     (total_sold, repeat_order_count, repeat_order_rate_pct, delivery_success_pct,
//      return_defect_rate_pct, avg_rating, verified_buyer_count, photo_review_count)
//   - Multi-signal Personalized Recommendation Engine:
//       1) External referrer / Google / UTM search keywords (?q=, ?utm_term=, referrer)
//       2) Shopper's in-store search history & viewed products (store_shopper_events)
//       3) Active cart category & co-purchase affinity (co_bought_skus + real order co-occurrence)
//       4) Live stock availability + trust & SLA score
//     Always explains clearly WHY each product is recommended!
//   - Verified Buyer Reviews with optional photo URLs, 1-3★ filter support,
//     auto-verification against store_orders (order_no), and official HR/Admin Seller Replies.
// =============================================================================

import { createClient } from "npm:@supabase/supabase-js@2";

const SUPA_URL = Deno.env.get("SUPABASE_URL") || "https://dttclgkjfiwcovvqrckw.supabase.co";
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
const db = createClient(SUPA_URL, SERVICE_KEY, { auth: { persistSession: false } });

const ALLOWED_ORIGINS = new Set([
  "https://gio910.biz.id",
  "https://www.gio910.biz.id",
  "https://gio910-jv38.vercel.app",
  "https://gio910.vercel.app",
  "https://gio910gerai.vercel.app",
  "https://slam691410.github.io",
]);

function corsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get("origin") || "";
  const allowOrigin = ALLOWED_ORIGINS.has(origin) ? origin : "https://gio910.biz.id";
  return {
    "Access-Control-Allow-Origin": allowOrigin,
    "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type,Authorization,apikey,X-Session-Token,X-Gio-Session,X-RCOS-Token",
    "Vary": "Origin",
    "Cache-Control": "no-store, must-revalidate",
    "Content-Type": "application/json; charset=utf-8",
    "X-GIO910-Gerai-Trust": "v1.0.0-trust-recs",
    "X-Content-Type-Options": "nosniff",
  };
}

function jsonRes(req: Request, data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), { status, headers: corsHeaders(req) });
}

async function resolveSession(req: Request) {
  const auth = req.headers.get("authorization") || "";
  const rawTok = (
    req.headers.get("x-session-token") ||
    req.headers.get("x-gio-session") ||
    req.headers.get("x-rcos-token") ||
    (auth.toLowerCase().startsWith("bearer ") ? auth.slice(7) : "")
  ).trim();
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(rawTok)) return null;
  const { data: sess } = await db
    .from("sessions")
    .select("id, user_id, token, status, expires_at")
    .eq("token", rawTok)
    .eq("status", "active")
    .gt("expires_at", new Date().toISOString())
    .maybeSingle();
  if (!sess) return null;
  const { data: user } = await db
    .from("users")
    .select("id, email, name, role, is_active")
    .eq("id", sess.user_id)
    .maybeSingle();
  if (!user || !user.is_active) return null;
  const role = String(user.role || "Staf");
  return { user, role, isAdmin: role === "Pemilik" || role === "Manajemen" };
}

interface ProductRow {
  id: string;
  sku: string;
  name: string;
  description: string | null;
  category: string | null;
  product_type: string;
  price: number | string;
  stock_quantity: number;
  unit: string | null;
  specifications: Record<string, unknown> | null;
  trust_profile: Record<string, unknown> | null;
  service_sla_hours: number | null;
  fulfillment_mode: string;
  employee_discount_pct: number | string;
  allow_payroll_credit: boolean;
  affiliate_commission_pct: number | string;
  affiliate_merchant_name: string | null;
}

interface OrderRow {
  id: string;
  order_no: string;
  buyer_email: string | null;
  buyer_phone: string | null;
  payment_status: string;
  fulfillment_status: string;
  items: Array<{ product_id?: string; sku?: string; qty?: number }>;
  created_at: string;
}

interface ReviewRow {
  id: string;
  product_id: string;
  sku: string | null;
  reviewer_name: string;
  is_verified_buyer: boolean;
  is_repeat_purchase: boolean;
  rating: number;
  title: string | null;
  comment: string;
  photo_urls: string[] | null;
  seller_reply: string | null;
  seller_replied_by: string | null;
  seller_replied_at: string | null;
  helpful_count: number;
  created_at: string;
}

function buildTrustByProduct(products: ProductRow[], orders: OrderRow[], reviews: ReviewRow[]) {
  const byId = new Map<string, ReturnType<typeof emptyMetric>>();
  const bySkuToId = new Map<string, string>();
  const buyerPurchaseCounts = new Map<string, Map<string, number>>(); // product_id -> (buyerKey -> count)
  const coOccurrence = new Map<string, Map<string, number>>(); // sku -> (otherSku -> count)

  function emptyMetric(p: ProductRow) {
    const tp = (p.trust_profile && typeof p.trust_profile === "object") ? p.trust_profile : {};
    const stock = Number(p.stock_quantity || 0);
    const isUnlimited = p.product_type === "digital" || p.product_type === "affiliate_partner" || stock >= 9000;
    const stockBadge = isUnlimited
      ? { status: "instant", label: p.product_type === "digital" ? "Aktivasi Instan 24/7" : "Tersedia di Mitra" }
      : stock <= 0
      ? { status: "out", label: "Stok Habis" }
      : stock <= 15
      ? { status: "low", label: `Stok Menipis (${stock} ${p.unit || "unit"})` }
      : { status: "ok", label: `Stok Live: ${stock} ${p.unit || "unit"}` };

    return {
      product_id: p.id,
      sku: p.sku,
      stock_quantity: stock,
      stock_badge: stockBadge,
      total_orders_count: 0,
      total_units_sold: 0,
      delivered_orders_count: 0,
      returned_or_cancelled_count: 0,
      delivery_success_pct: null as number | null,
      return_defect_rate_pct: null as number | null,
      repeat_buyers_count: 0,
      repeat_order_count: 0,
      repeat_order_rate_pct: null as number | null,
      avg_rating: null as number | null,
      review_count: 0,
      verified_review_count: 0,
      photo_review_count: 0,
      low_rating_count: 0,
      low_rating_replied_count: 0,
      star_breakdown: { "5": 0, "4": 0, "3": 0, "2": 0, "1": 0 } as Record<string, number>,
      sla_dispatch_hours: Number(tp.sla_dispatch_hours || p.service_sla_hours || 6),
      warranty_summary: String(tp.warranty_summary || "Garansi Resmi PT Gerai GIO910"),
      return_policy: String(tp.return_policy || "Retur 7 hari untuk produk cacat/tidak sesuai"),
      expiry_or_version: String(tp.expiry_or_version || "Batch / Versi Terbaru 2026"),
      honest_price_note: String(tp.honest_price_note || "Harga jujur & transparan tanpa diskon palsu"),
      visual_theme: (tp.visual_theme && typeof tp.visual_theme === "object")
        ? tp.visual_theme
        : { accent: "#38bdf8", bg1: "#0f1f3d", bg2: "#0a1222", icon: "🛍️", tag: p.category || "PT Gerai" },
      co_bought_skus: Array.isArray(tp.co_bought_skus) ? (tp.co_bought_skus as string[]) : [],
      has_live_transactions: false,
    };
  }

  for (const p of products) {
    byId.set(p.id, emptyMetric(p));
    if (p.sku) bySkuToId.set(p.sku, p.id);
  }

  // Aggregate real store_orders
  for (const o of orders) {
    if (o.payment_status === "failed" || o.payment_status === "expired") continue;
    const buyerKey = (o.buyer_email || o.buyer_phone || o.order_no || "").toLowerCase().trim();
    const items = Array.isArray(o.items) ? o.items : [];
    const orderSkus: string[] = [];

    for (const it of items) {
      const pid = it.product_id || (it.sku ? bySkuToId.get(it.sku) : undefined);
      if (!pid) continue;
      const m = byId.get(pid);
      if (!m) continue;

      const qty = Math.max(1, Number(it.qty || 1));
      m.total_orders_count += 1;
      m.total_units_sold += qty;
      m.has_live_transactions = true;

      const fs = String(o.fulfillment_status || "").toLowerCase();
      if (["delivered", "completed", "picked_up", "fulfilled"].includes(fs)) {
        m.delivered_orders_count += 1;
      } else if (["returned", "refunded", "cancelled", "rts", "failed_delivery"].includes(fs)) {
        m.returned_or_cancelled_count += 1;
      }

      if (buyerKey) {
        if (!buyerPurchaseCounts.has(pid)) buyerPurchaseCounts.set(pid, new Map());
        const bmap = buyerPurchaseCounts.get(pid)!;
        bmap.set(buyerKey, (bmap.get(buyerKey) || 0) + 1);
      }
      if (m.sku) orderSkus.push(m.sku);
    }

    // Track real co-purchases across orders
    const uniqSkus = [...new Set(orderSkus)];
    for (let i = 0; i < uniqSkus.length; i++) {
      for (let j = 0; j < uniqSkus.length; j++) {
        if (i === j) continue;
        if (!coOccurrence.has(uniqSkus[i])) coOccurrence.set(uniqSkus[i], new Map());
        const cmap = coOccurrence.get(uniqSkus[i])!;
        cmap.set(uniqSkus[j], (cmap.get(uniqSkus[j]) || 0) + 1);
      }
    }
  }

  // Compute percentages from real order aggregates
  for (const [pid, m] of byId.entries()) {
    const finalized = m.delivered_orders_count + m.returned_or_cancelled_count;
    if (finalized > 0) {
      m.delivery_success_pct = Number(((m.delivered_orders_count / finalized) * 100).toFixed(1));
      m.return_defect_rate_pct = Number(((m.returned_or_cancelled_count / finalized) * 100).toFixed(1));
    }
    const bmap = buyerPurchaseCounts.get(pid);
    if (bmap && bmap.size > 0) {
      let repBuyers = 0;
      let repOrders = 0;
      for (const cnt of bmap.values()) {
        if (cnt >= 2) {
          repBuyers += 1;
          repOrders += (cnt - 1);
        }
      }
      m.repeat_buyers_count = repBuyers;
      m.repeat_order_count = repOrders;
      m.repeat_order_rate_pct = Number(((repBuyers / bmap.size) * 100).toFixed(1));
    }
    // Prepend live co-purchased SKUs before curated defaults
    const liveCo = coOccurrence.get(m.sku);
    if (liveCo && liveCo.size > 0) {
      const sortedLive = [...liveCo.entries()].sort((a, b) => b[1] - a[1]).map(([sku]) => sku);
      m.co_bought_skus = [...new Set([...sortedLive, ...m.co_bought_skus])].slice(0, 4);
    }
  }

  // Aggregate real store_product_reviews
  const ratingSums = new Map<string, number>();
  for (const r of reviews) {
    const m = byId.get(r.product_id);
    if (!m) continue;
    const star = Math.max(1, Math.min(5, Number(r.rating || 5)));
    m.review_count += 1;
    if (r.is_verified_buyer) m.verified_review_count += 1;
    if (Array.isArray(r.photo_urls) && r.photo_urls.length > 0) m.photo_review_count += 1;
    if (star <= 3) {
      m.low_rating_count += 1;
      if (r.seller_reply) m.low_rating_replied_count += 1;
    }
    m.star_breakdown[String(star)] = (m.star_breakdown[String(star)] || 0) + 1;
    ratingSums.set(r.product_id, (ratingSums.get(r.product_id) || 0) + star);
  }
  for (const [pid, sum] of ratingSums.entries()) {
    const m = byId.get(pid);
    if (m && m.review_count > 0) {
      m.avg_rating = Number((sum / m.review_count).toFixed(1));
    }
  }

  return byId;
}

function buildRecommendations(
  products: ProductRow[],
  trustMap: Map<string, ReturnType<typeof Object>>,
  signals: {
    searchTerms: string[];
    viewedIds: string[];
    cartIds: string[];
    externalQuery: string;
    refSource: string;
  }
) {
  const viewedSet = new Set(signals.viewedIds);
  const cartSet = new Set(signals.cartIds);
  const preferredTypes = new Set<string>();
  const preferredCats = new Set<string>();
  const coTargetSkus = new Set<string>();

  for (const pid of [...signals.cartIds, ...signals.viewedIds]) {
    const p = products.find((x) => x.id === pid);
    if (!p) continue;
    preferredTypes.add(p.product_type);
    if (p.category) preferredCats.add(p.category.toLowerCase());
    const tm = trustMap.get(pid) as Record<string, unknown> | undefined;
    const co = Array.isArray(tm?.co_bought_skus) ? (tm!.co_bought_skus as string[]) : [];
    co.forEach((s) => coTargetSkus.add(s));
  }

  const allKeywords = [
    ...signals.searchTerms,
    ...(signals.externalQuery ? signals.externalQuery.split(/[\s,+_-]+/) : []),
  ]
    .map((k) => k.trim().toLowerCase())
    .filter((k) => k.length >= 2);

  const scored = products.map((p) => {
    const tm = trustMap.get(p.id) as Record<string, unknown>;
    const hay = `${p.name} ${p.description || ""} ${p.category || ""} ${p.sku} ${JSON.stringify(p.specifications || {})}`.toLowerCase();
    let score = 10;
    const reasons: string[] = [];

    // 1. External Google / UTM search match
    if (signals.externalQuery) {
      const extWords = signals.externalQuery.toLowerCase().split(/[\s,+_-]+/).filter((w) => w.length >= 2);
      const extHit = extWords.find((w) => hay.includes(w));
      if (extHit) {
        score += 45;
        reasons.push(
          signals.refSource && signals.refSource !== "direct"
            ? `Cocok dengan pencarian "${extHit}" dari ${signals.refSource}`
            : `Cocok dengan pencarian "${extHit}"`
        );
      }
    }

    // 2. Recent in-store search keywords
    for (const kw of allKeywords) {
      if (hay.includes(kw)) {
        score += 32;
        if (!reasons.some((r) => r.includes(kw))) reasons.push(`Sesuai pencarian Anda: "${kw}"`);
        break;
      }
    }

    // 3. Co-bought with cart / viewed items
    if (coTargetSkus.has(p.sku) && !cartSet.has(p.id)) {
      score += 30;
      reasons.push(cartSet.size > 0 ? "Sering dibeli bersamaan dengan isi keranjang Anda" : "Pelengkap populer dari produk yang Anda lihat");
    }

    // 4. Category / type affinity
    if (preferredTypes.has(p.product_type) && !viewedSet.has(p.id)) {
      score += 18;
      reasons.push(`Sesuai minat kategori ${p.category || p.product_type}`);
    } else if (viewedSet.has(p.id) && !cartSet.has(p.id)) {
      score += 14;
      reasons.push("Baru saja Anda lihat");
    }

    // 5. Trust & availability boost
    const stock = Number(p.stock_quantity || 0);
    if (stock <= 0) score -= 50;
    else score += 8;

    const avgRating = Number(tm?.avg_rating || 0);
    const repeatRate = Number(tm?.repeat_order_rate_pct || 0);
    const slaHrs = Number(tm?.sla_dispatch_hours || 24);
    if (avgRating >= 4.5) score += 12;
    if (repeatRate >= 20) {
      score += 12;
      reasons.push(`Repeat order tinggi (${repeatRate}%)`);
    }
    if (slaHrs <= 4) score += 6;

    if (reasons.length === 0) {
      reasons.push(
        slaHrs <= 1
          ? "Aktivasi instan & garansi transparan PT Gerai"
          : `Stok live tersedia · Proses cepat ≤ ${slaHrs} jam`
      );
    }

    return {
      product_id: p.id,
      sku: p.sku,
      score,
      primary_reason: reasons[0],
      reasons: reasons.slice(0, 2),
    };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, 6);
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders(req) });

  try {
    const url = new URL(req.url);
    const fullPath = url.pathname.replace(/^\/functions\/v1/, "").replace(/^\/gio910-gerai-trust/, "").replace(/\/+$/, "") || "/";
    const method = req.method.toUpperCase();

    // -------------------------------------------------------------------------
    // 1. GET /health
    // -------------------------------------------------------------------------
    if (method === "GET" && (fullPath === "/health" || fullPath === "/")) {
      const [{ count: pCnt }, { count: rCnt }, { count: eCnt }] = await Promise.all([
        db.from("products").select("id", { count: "exact", head: true }).eq("is_active", true),
        db.from("store_product_reviews").select("id", { count: "exact", head: true }).eq("status", "published"),
        db.from("store_shopper_events").select("id", { count: "exact", head: true }),
      ]);
      return jsonRes(req, {
        ok: true,
        service: "gio910-gerai-trust",
        version: "1.0.0-trust-recs",
        active_products: pCnt || 0,
        published_reviews: rCnt || 0,
        tracked_shopper_events: eCnt || 0,
        features: [
          "live_stock_and_sla_transparency",
          "real_order_delivery_and_repeat_metrics",
          "verified_buyer_photo_reviews_and_seller_replies",
          "multi_signal_personalized_recommendations",
          "honest_landed_cost_breakdown",
        ],
      });
    }

    // -------------------------------------------------------------------------
    // 2. GET /catalog-intel — Live Trust Telemetry + Personalized Recommendations
    // -------------------------------------------------------------------------
    if (method === "GET" && fullPath === "/catalog-intel") {
      const visitorKey = (url.searchParams.get("visitor") || "").trim().slice(0, 80);
      const qParam = (url.searchParams.get("q") || url.searchParams.get("utm_term") || "").trim().slice(0, 120);
      const refSource = (url.searchParams.get("ref_source") || "direct").trim().slice(0, 60);
      const cartIdsParam = (url.searchParams.get("cart") || "").split(",").map((s) => s.trim()).filter(Boolean);
      const viewedClientParam = (url.searchParams.get("viewed") || "").split(",").map((s) => s.trim()).filter(Boolean);
      const searchesClientParam = (url.searchParams.get("searches") || "").split("|").map((s) => s.trim()).filter(Boolean);

      const [prodRes, ordRes, revRes, evRes] = await Promise.all([
        db.from("products").select("*").eq("is_active", true).order("sku"),
        db.from("store_orders").select("id, order_no, buyer_email, buyer_phone, payment_status, fulfillment_status, items, created_at").limit(1000),
        db.from("store_product_reviews").select("*").eq("status", "published").order("created_at", { ascending: false }).limit(500),
        visitorKey
          ? db.from("store_shopper_events").select("*").eq("visitor_key", visitorKey).order("created_at", { ascending: false }).limit(30)
          : Promise.resolve({ data: [] }),
      ]);

      const products = (prodRes.data || []) as ProductRow[];
      const orders = (ordRes.data || []) as OrderRow[];
      const reviews = (revRes.data || []) as ReviewRow[];
      const events = (evRes.data || []) as Array<{ event_type: string; product_id: string | null; search_query: string | null }>;

      const trustMap = buildTrustByProduct(products, orders, reviews);

      const serverViewed = events.filter((e) => e.event_type === "view" && e.product_id).map((e) => e.product_id as string);
      const serverSearches = events.filter((e) => e.event_type === "search" && e.search_query).map((e) => e.search_query as string);

      const recommendations = buildRecommendations(products, trustMap, {
        searchTerms: [...new Set([...searchesClientParam, ...serverSearches])],
        viewedIds: [...new Set([...viewedClientParam, ...serverViewed])],
        cartIds: cartIdsParam,
        externalQuery: qParam,
        refSource,
      });

      const trustObj: Record<string, unknown> = {};
      for (const [pid, val] of trustMap.entries()) trustObj[pid] = val;

      // Aggregate store-wide trust summary
      const paidOrders = orders.filter((o) => !["failed", "expired"].includes(String(o.payment_status)));
      const deliveredAll = paidOrders.filter((o) => ["delivered", "completed", "picked_up", "fulfilled"].includes(String(o.fulfillment_status).toLowerCase())).length;
      const returnedAll = paidOrders.filter((o) => ["returned", "refunded", "cancelled", "rts"].includes(String(o.fulfillment_status).toLowerCase())).length;
      const finAll = deliveredAll + returnedAll;

      return jsonRes(req, {
        ok: true,
        store_trust_summary: {
          total_paid_orders: paidOrders.length,
          delivery_success_pct: finAll > 0 ? Number(((deliveredAll / finAll) * 100).toFixed(1)) : null,
          return_defect_rate_pct: finAll > 0 ? Number(((returnedAll / finAll) * 100).toFixed(1)) : null,
          total_published_reviews: reviews.length,
          verified_reviews: reviews.filter((r) => r.is_verified_buyer).length,
          avg_rating: reviews.length > 0 ? Number((reviews.reduce((a, r) => a + r.rating, 0) / reviews.length).toFixed(1)) : null,
          sla_guarantee: "Proses & serah kurir ≤ 4–6 jam (fisik) · Aktivasi instan < 1 menit (digital)",
          return_guarantee: "Garansi Retur 7–14 Hari + PUDO Dropbox Rp 0 (Anti-RTS)",
        },
        trust_by_product: trustObj,
        recommendations,
        active_signals: {
          external_query: qParam || null,
          ref_source: refSource,
          searches_count: searchesClientParam.length + serverSearches.length,
          viewed_count: viewedClientParam.length + serverViewed.length,
          cart_count: cartIdsParam.length,
        },
      });
    }

    // -------------------------------------------------------------------------
    // 3. POST /events — Log anonymous shopper intent (view / search / cart)
    // -------------------------------------------------------------------------
    if (method === "POST" && fullPath === "/events") {
      const body = await req.json().catch(() => ({}));
      const visitorKey = String(body.visitor_key || "").trim().slice(0, 80);
      const eventType = String(body.event_type || "").trim();
      if (!visitorKey || !["view", "search", "cart", "purchase"].includes(eventType)) {
        return jsonRes(req, { ok: false, error: "visitor_key dan event_type valid wajib." }, 400);
      }

      await db.from("store_shopper_events").insert({
        visitor_key: visitorKey,
        event_type: eventType,
        product_id: body.product_id || null,
        sku: body.sku ? String(body.sku).slice(0, 60) : null,
        category: body.category ? String(body.category).slice(0, 80) : null,
        product_type: body.product_type ? String(body.product_type).slice(0, 40) : null,
        search_query: body.search_query ? String(body.search_query).slice(0, 120) : null,
        referrer_source: body.referrer_source ? String(body.referrer_source).slice(0, 60) : null,
      });

      return jsonRes(req, { ok: true });
    }

    // -------------------------------------------------------------------------
    // 4. GET /product/:id — Full Product Transparency Dossier + Reviews + Co-Bought
    // -------------------------------------------------------------------------
    if (method === "GET" && fullPath.startsWith("/product/")) {
      const pid = decodeURIComponent(fullPath.slice("/product/".length)).trim();
      if (!pid) return jsonRes(req, { ok: false, error: "Product ID wajib." }, 400);

      const [allProdRes, ordRes, revRes] = await Promise.all([
        db.from("products").select("*").eq("is_active", true),
        db.from("store_orders").select("id, order_no, buyer_email, buyer_phone, payment_status, fulfillment_status, items, created_at").limit(1000),
        db.from("store_product_reviews").select("*").eq("status", "published").order("created_at", { ascending: false }).limit(500),
      ]);

      const products = (allProdRes.data || []) as ProductRow[];
      const product = products.find((p) => p.id === pid || p.sku === pid);
      if (!product) return jsonRes(req, { ok: false, error: "Produk tidak ditemukan." }, 404);

      const trustMap = buildTrustByProduct(products, (ordRes.data || []) as OrderRow[], (revRes.data || []) as ReviewRow[]);
      const trust = trustMap.get(product.id)!;
      const productReviews = ((revRes.data || []) as ReviewRow[])
        .filter((r) => r.product_id === product.id)
        .map((r) => ({
          id: r.id,
          reviewer_name: r.reviewer_name,
          is_verified_buyer: r.is_verified_buyer,
          is_repeat_purchase: r.is_repeat_purchase,
          rating: r.rating,
          title: r.title,
          comment: r.comment,
          photo_urls: Array.isArray(r.photo_urls) ? r.photo_urls : [],
          seller_reply: r.seller_reply,
          seller_replied_by: r.seller_replied_by,
          seller_replied_at: r.seller_replied_at,
          helpful_count: r.helpful_count,
          created_at: r.created_at,
        }));

      const coBoughtProducts = trust.co_bought_skus
        .map((sku) => products.find((p) => p.sku === sku))
        .filter(Boolean)
        .map((p) => ({
          id: p!.id,
          sku: p!.sku,
          name: p!.name,
          price: p!.price,
          product_type: p!.product_type,
          stock_quantity: p!.stock_quantity,
          trust: trustMap.get(p!.id),
        }));

      return jsonRes(req, {
        ok: true,
        product,
        trust,
        reviews: productReviews,
        co_bought: coBoughtProducts,
      });
    }

    // -------------------------------------------------------------------------
    // 5. POST /reviews — Submit Real Customer Review (Auto-Verify against store_orders!)
    // -------------------------------------------------------------------------
    if (method === "POST" && fullPath === "/reviews") {
      const body = await req.json().catch(() => ({}));
      const productId = String(body.product_id || "").trim();
      const reviewerName = String(body.reviewer_name || "").trim().slice(0, 80);
      const reviewerEmail = String(body.reviewer_email || "").trim().toLowerCase().slice(0, 120);
      const orderNo = String(body.order_no || "").trim().toUpperCase().slice(0, 60);
      const rating = Math.max(1, Math.min(5, Math.round(Number(body.rating || 5))));
      const title = String(body.title || "").trim().slice(0, 120);
      const comment = String(body.comment || "").trim().slice(0, 1200);
      const rawPhotos = Array.isArray(body.photo_urls) ? body.photo_urls : (body.photo_url ? [body.photo_url] : []);
      const photoUrls = rawPhotos
        .map((u: unknown) => String(u || "").trim())
        .filter((u: string) => /^https:\/\/.{8,300}$/i.test(u))
        .slice(0, 4);

      if (!productId || reviewerName.length < 2 || comment.length < 8) {
        return jsonRes(req, { ok: false, error: "Produk, nama pengulas (min 2 huruf), dan isi ulasan (min 8 huruf) wajib diisi." }, 400);
      }

      const { data: prod } = await db.from("products").select("id, sku").eq("id", productId).maybeSingle();
      if (!prod) return jsonRes(req, { ok: false, error: "Produk tidak ditemukan." }, 404);

      let isVerified = false;
      let isRepeat = false;
      if (orderNo) {
        const { data: ord } = await db
          .from("store_orders")
          .select("id, order_no, buyer_email, items, payment_status")
          .eq("order_no", orderNo)
          .maybeSingle();
        if (ord && ord.payment_status === "paid") {
          const items = Array.isArray(ord.items) ? ord.items : [];
          const hasItem = items.some((it: Record<string, unknown>) => it.product_id === prod.id || it.sku === prod.sku);
          if (hasItem) {
            isVerified = true;
            if (ord.buyer_email) {
              const { count } = await db
                .from("store_orders")
                .select("id", { count: "exact", head: true })
                .ilike("buyer_email", ord.buyer_email)
                .eq("payment_status", "paid");
              if ((count || 0) >= 2) isRepeat = true;
            }
          }
        }
      }

      const { data: inserted, error } = await db
        .from("store_product_reviews")
        .insert({
          product_id: prod.id,
          sku: prod.sku,
          order_no: orderNo || null,
          reviewer_name: reviewerName,
          reviewer_email: reviewerEmail || null,
          is_verified_buyer: isVerified,
          is_repeat_purchase: isRepeat,
          rating,
          title: title || null,
          comment,
          photo_urls: photoUrls,
        })
        .select("id, reviewer_name, is_verified_buyer, is_repeat_purchase, rating, title, comment, photo_urls, created_at")
        .single();

      if (error || !inserted) {
        return jsonRes(req, { ok: false, error: "Gagal menyimpan ulasan: " + (error?.message || "unknown") }, 500);
      }

      return jsonRes(req, {
        ok: true,
        review: inserted,
        message: isVerified
          ? "Terima kasih! Ulasan Anda diterbitkan dengan lencana ✅ Verified Buyer."
          : "Terima kasih! Ulasan Anda berhasil diterbitkan.",
      });
    }

    // -------------------------------------------------------------------------
    // 6. POST /reviews/reply — Official Seller Reply (Admin/HR SSO Only)
    // -------------------------------------------------------------------------
    if (method === "POST" && fullPath === "/reviews/reply") {
      const session = await resolveSession(req);
      if (!session || !session.isAdmin) {
        return jsonRes(req, { ok: false, error: "Hanya Pemilik / Manajemen terautentikasi SSO yang dapat membalas ulasan resmi." }, 403);
      }
      const body = await req.json().catch(() => ({}));
      const reviewId = String(body.review_id || "").trim();
      const reply = String(body.seller_reply || "").trim().slice(0, 1000);
      if (!reviewId || reply.length < 4) {
        return jsonRes(req, { ok: false, error: "review_id dan isi balasan wajib diisi." }, 400);
      }

      const { data: updated, error } = await db
        .from("store_product_reviews")
        .update({
          seller_reply: reply,
          seller_replied_by: `${session.user.name} (${session.role} · PT Gerai)`,
          seller_replied_at: new Date().toISOString(),
        })
        .eq("id", reviewId)
        .select("id, seller_reply, seller_replied_by, seller_replied_at")
        .single();

      if (error) return jsonRes(req, { ok: false, error: error.message }, 500);
      return jsonRes(req, { ok: true, review: updated });
    }

    return jsonRes(req, { ok: false, error: `Endpoint ${method} ${fullPath} tidak ditemukan.` }, 404);
  } catch (err) {
    console.error("gio910-gerai-trust error:", err);
    return jsonRes(req, { ok: false, error: err instanceof Error ? err.message : String(err) }, 500);
  }
});
