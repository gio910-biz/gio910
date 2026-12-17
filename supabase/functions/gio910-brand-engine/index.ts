// =============================================================================
// PT GIO910 — 7-LAYER BRAND ARCHITECTURE, OWNER/MANAGEMENT BRANDING,
// PRODUCT BRANDING & BRAND AMBASSADOR / KOL GOVERNANCE ENGINE (v8.8.0)
// =============================================================================

import { createClient } from "npm:@supabase/supabase-js@2";

const SUPA_URL = Deno.env.get("SUPABASE_URL") || "https://dttclgkjfiwcovvqrckw.supabase.co";
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
const db = createClient(SUPA_URL, SERVICE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });

const ALLOWED_ORIGINS = new Set([
  "https://gio910.biz.id",
  "https://www.gio910.biz.id",
  "https://gerai.gio910.biz.id",
  "https://gio910.vercel.app",
  "https://gio910-jv38.vercel.app",
  "https://gio910gerai.vercel.app",
]);

function corsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get("origin") || "";
  const allow = ALLOWED_ORIGINS.has(origin) ? origin : "https://gio910.biz.id";
  return {
    "Access-Control-Allow-Origin": allow,
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Session-Token",
    "Vary": "Origin",
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  };
}

function jsonResp(req: Request, status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status, headers: corsHeaders(req) });
}

async function verifyAdminSession(req: Request) {
  const token =
    req.headers.get("x-session-token") ||
    (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "").trim();
  if (!token) return { ok: false, error: "Autentikasi SSO Pemilik/Manajemen diperlukan." };

  const { data: sess } = await db.from("sessions").select("user_id, expires_at").eq("token", token).maybeSingle();
  if (!sess || (sess.expires_at && new Date(sess.expires_at).getTime() < Date.now())) {
    return { ok: false, error: "Sesi SSO tidak valid atau kedaluwarsa. Silakan login ulang." };
  }
  const { data: usr } = await db.from("users").select("id, full_name, email, role").eq("id", sess.user_id).maybeSingle();
  if (!usr || !["Pemilik", "Manajemen", "Admin", "Superadmin"].includes(String(usr.role || ""))) {
    return { ok: false, error: "Akses ditolak: hanya Pemilik / Manajemen yang diizinkan." };
  }
  return { ok: true, user: usr };
}

// 1. Objective Brand Ambassador / KOL Screener + Morality Clause Generator
function screenAmbassador(b: Record<string, unknown>) {
  const name = String(b.ambassador_name || "Kandidat BA/KOL").trim();
  const followers = Math.max(0, Number(b.followers_count || 0));
  const engRate = Math.max(0, Number(b.engagement_rate_pct || 0));
  const feeIdr = Math.max(0, Math.round(Number(b.fee_contract_idr || 0)));

  const sAuth = Math.max(0, Math.min(100, Number(b.score_authenticity ?? 80))); // 25%
  const sAlign = Math.max(0, Math.min(100, Number(b.score_value_alignment ?? 80))); // 25%
  const sEng = Math.max(0, Math.min(100, Number(b.score_engagement_quality ?? 75))); // 20%
  const sTrack = Math.max(0, Math.min(100, Number(b.score_clean_track_record ?? 85))); // 20%
  const sCost = Math.max(0, Math.min(100, Number(b.score_cost_efficiency ?? 75))); // 10%

  const koReasons: string[] = [];
  if (b.ko_scandal_illegal) koReasons.push("VETO MORALITAS: Riwayat skandal hukum, narkoba, judi online, pinjol ilegal, atau penipuan investasi.");
  if (b.ko_hate_sara_pol) koReasons.push("VETO REPUTASI: Riwayat ujaran kebencian, SARA, provokasi politik praktis, atau penghinaan publik.");
  if (b.ko_fake_followers) koReasons.push("VETO AUTENTISITAS: Indikasi fake followers / bot engagement > 30%.");
  if (b.ko_refuses_morality_clause) koReasons.push("VETO KONTRAK: Menolak Morality Clause, hak take-down <= 24 jam, atau kepatuhan BPOM/OJK.");

  const knockoutPassed = koReasons.length === 0;
  const score = knockoutPassed
    ? Number((sAuth * 0.25 + sAlign * 0.25 + sEng * 0.20 + sTrack * 0.20 + sCost * 0.10).toFixed(2))
    : 0;

  const estRealReach = Math.round(followers * (Math.min(25, Math.max(0.5, engRate)) / 100) * 3.5);
  const cpmIdr = estRealReach > 0 && feeIdr > 0 ? Math.round((feeIdr / estRealReach) * 1000) : 0;

  let verdict = "REJECT";
  let verdictLabel = "TOLAK — Tidak memenuhi standar reputasi/ROI PT GIO910";
  if (!knockoutPassed) {
    verdict = "HARD_VETO_BLACKLIST";
    verdictLabel = "TOLAK MUTLAK (HARD VETO) — Risiko reputasi ekstrem bagi 7 PT!";
  } else if (score >= 85) {
    verdict = "APPROVE_FLAGSHIP_BA";
    verdictLabel = "LAYAK JADI BRAND AMBASSADOR / KOL UTAMA — Wajib PKS + Morality Clause + Link Pelacakan";
  } else if (score >= 75) {
    verdict = "PILOT_TRIAL_CAMPAIGN";
    verdictLabel = "UJI COBA 1 KAMPANYE (PILOT) — Evaluasi ROAS & sentimen sebelum kontrak panjang";
  } else {
    verdict = "DEFER_OR_DECLINE";
    verdictLabel = "TUNDA / CARI KANDIDAT LAIN — Skor kecocokan atau efisiensi biaya masih rendah (< 75)";
  }

  const moralityClause = `KLAUSUL MORALITAS & PERLINDUNGAN MEREK (${name}): Pihak Kedua wajib menjaga perilaku publik bebas dari pelanggaran hukum, narkoba, promosi judi/investasi ilegal, SARA, serta klaim menyesatkan (BPOM/OJK/EPI). Apabila terjadi insiden reputasi berat, PT berhak membekukan materi iklan dalam 2 jam, menuntut penurunan konten (take-down) dalam 24 jam, dan memutus kontrak seketika dengan pengembalian prorata fee yang belum berjalan tanpa penalti bagi PT.`;

  return {
    ambassador_name: name,
    screening_score: score,
    knockout_passed: knockoutPassed,
    knockout_reasons: koReasons,
    estimated_real_reach: estRealReach,
    estimated_cpm_idr: cpmIdr,
    verdict,
    verdict_label: verdictLabel,
    morality_clause_draft: moralityClause,
  };
}

// 2. Live 7-Layer Brand Voice, Owner Firewall & Regulatory Copy Auditor
function auditBrandCopy(layer: string, text: string) {
  const txt = String(text || "");
  const findings: Array<{ matched: string; rule: string; suggestion: string }> = [];
  let score = 100;

  const checks: Array<{ re: RegExp; penalty: number; rule: string; suggestion: string; layers?: string[] }> = [
    { re: /\b(pamer|sultan|crazy rich|supercar|miliarder santai|duit gak habis|flexing)\b/gi, penalty: 25, rule: "Owner/Corporate Firewall — Dilarang flexing/pamer kekayaan (merusak kewibawaan holding & rawan sentimen negatif)", suggestion: "Ganti dengan narasi disiplin kerja, tata kelola sistem & dampak bagi mitra/karyawan." },
    { re: /\b(pasti untung|dijamin cuan|anti rugi|profit tetap|return pasti)\b/gi, penalty: 30, rule: "OJK & Firewall Holding — Dilarang keras menawarkan/menjanjikan imbal hasil pasti ke publik", suggestion: "Gunakan edukasi manajemen risiko & disclaimer objektif tanpa ajakan investasi publik." },
    { re: /\b(menyembuhkan|mengobati|anti[- ]?kanker|dijamin sembuh|obat ajaib)\b/gi, penalty: 30, rule: "BPOM Product Branding Guard — Dilarang klaim medis pada produk pangan/kopi olahan", suggestion: "Tonjolkan asal bahan (petani Gayo), proses higienis, izin BPOM/PIRT & Halal." },
    { re: /\b(ai ganti semua karyawan|pecat karyawan pakai ai|tanpa butuh manusia)\b/gi, penalty: 25, rule: "Nilai Inti PT GIO910 & Employer Brand — Karyawan adalah ujung tombak; AI adalah penguat produktivitas, bukan pengganti keadilan SDM", suggestion: "Tekankan sinergi AI + karyawan berintegritas dengan struktur upah layak (SUSU)." },
    { re: /\b(pilpres|partai|buzzer|kafir|ras tertentu|bodoh sekali|nyinyir|haters)\b/gi, penalty: 25, rule: "Reputational Firewall — Dilarang masuk politik praktis, SARA, atau bahasa emosional/reaktif", suggestion: "Jaga nada tenang, netral, berbasis fakta & profesional." },
    { re: /\b(terbaik sedunia|no\.?\s*1 di indonesia|100% sempurna|tanpa efek samping)\b/gi, penalty: 15, rule: "Etika Pariwara Indonesia — Hindari klaim superlatif mutlak tanpa bukti audit independen", suggestion: "Sebutkan bukti spesifik yang terverifikasi (mis. uji kadar air, rating pembeli asli)." },
  ];

  for (const c of checks) {
    const m = txt.match(c.re);
    if (m && m.length > 0) {
      score -= c.penalty;
      findings.push({ matched: m[0], rule: c.rule, suggestion: c.suggestion });
    }
  }
  score = Math.max(0, score);
  return {
    brand_layer: layer,
    brand_safety_score: score,
    verdict: score >= 90
      ? "AMAN TAYANG — Selaras dengan Arsitektur Merek & Firewall PT GIO910"
      : score >= 70
      ? "REVISI DULU — Ada nada/klaim yang berpotensi melemahkan reputasi"
      : "BLOKIR — Melanggar Owner Firewall / Nilai Inti / Regulasi BPOM-OJK!",
    findings,
  };
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders(req) });
  const url = new URL(req.url);
  const path = url.pathname.replace(/^\/?(functions\/v1\/)?gio910-brand-engine\/?/, "/").replace(/\/+/g, "/");

  try {
    if (req.method === "GET" && (path === "/health" || path === "/")) {
      const [arch, lead, prod, ba, pb] = await Promise.all([
        db.from("brand_architecture_7pt").select("id", { count: "exact", head: true }),
        db.from("brand_leadership_profiles").select("id", { count: "exact", head: true }),
        db.from("brand_product_identities").select("id", { count: "exact", head: true }),
        db.from("brand_ambassadors_kol").select("id", { count: "exact", head: true }),
        db.from("brand_reputation_playbooks").select("id", { count: "exact", head: true }),
      ]);
      return jsonResp(req, 200, {
        ok: true,
        service: "gio910-brand-engine",
        version: "8.8.0-7layer-brand-governance",
        counts: {
          brand_architecture_7pt: arch.count || 0,
          leadership_profiles: lead.count || 0,
          product_identities: prod.count || 0,
          ambassadors_kol: ba.count || 0,
          reputation_playbooks: pb.count || 0,
        },
      });
    }

    if (req.method === "GET" && path === "/overview") {
      const [archRes, leadRes, prodRes, baRes, pbRes, polRes] = await Promise.all([
        db.from("brand_architecture_7pt").select("*").order("entity_code"),
        db.from("brand_leadership_profiles").select("*").order("profile_code"),
        db.from("brand_product_identities").select("*").order("product_brand_code"),
        db.from("brand_ambassadors_kol").select("*").order("updated_at", { ascending: false }).limit(40),
        db.from("brand_reputation_playbooks").select("*").order("playbook_code"),
        db.from("configurations").select("value").eq("key", "BRAND_GOVERNANCE_ARCHITECTURE_V880").maybeSingle(),
      ]);

      const bas = baRes.data || [];
      return jsonResp(req, 200, {
        ok: true,
        policy: polRes.data?.value || { version: "8.8.0" },
        summary: {
          entities_branded: (archRes.data || []).length,
          leadership_profiles_count: (leadRes.data || []).length,
          product_brands_count: (prodRes.data || []).length,
          ambassadors_total: bas.length,
          ambassadors_active: bas.filter((x: Record<string, unknown>) => x.status === "active").length,
          playbooks_count: (pbRes.data || []).length,
        },
        brand_architecture_7pt: archRes.data || [],
        leadership_profiles: leadRes.data || [],
        product_identities: prodRes.data || [],
        ambassadors_kol: bas,
        reputation_playbooks: pbRes.data || [],
      });
    }

    if (req.method === "POST" && path === "/screen-ambassador") {
      const b = await req.json();
      return jsonResp(req, 200, { ok: true, screening: screenAmbassador(b) });
    }

    if (req.method === "POST" && path === "/audit-brand-copy") {
      const b = await req.json();
      return jsonResp(req, 200, { ok: true, audit: auditBrandCopy(String(b.brand_layer || "owner_founder"), String(b.text || "")) });
    }

    if (req.method === "POST" && path === "/admin/ambassador") {
      const auth = await verifyAdminSession(req);
      if (!auth.ok) return jsonResp(req, 401, auth);
      const b = await req.json();
      const name = String(b.ambassador_name || "").trim();
      if (!name) return jsonResp(req, 400, { ok: false, error: "Nama Brand Ambassador / KOL wajib diisi." });

      const scr = screenAmbassador(b);
      const code = String(b.ba_code || "").trim() || `BA-${Date.now().toString().slice(-5)}`;
      const status = !scr.knockout_passed ? "vetoed_blacklisted" : String(b.status || (scr.screening_score >= 75 ? "approved_pending_contract" : "deferred"));

      const { data, error } = await db.from("brand_ambassadors_kol").upsert({
        ba_code: code,
        entity_code: String(b.entity_code || "ENT-GERAI"),
        tier: String(b.tier || "micro_kol"),
        ambassador_name: name,
        primary_platform: String(b.primary_platform || "Instagram / TikTok"),
        followers_count: Math.max(0, Math.round(Number(b.followers_count || 0))),
        engagement_rate_pct: Number(b.engagement_rate_pct || 0),
        screening_score: scr.screening_score,
        knockout_passed: scr.knockout_passed,
        fee_contract_idr: Math.max(0, Math.round(Number(b.fee_contract_idr || 0))),
        attributed_revenue_idr: Math.max(0, Math.round(Number(b.attributed_revenue_idr || 0))),
        morality_clause_signed: Boolean(b.morality_clause_signed),
        exclusivity_category: String(b.exclusivity_category || "Kopi & Produk Olahan").slice(0, 200),
        contract_end_date: b.contract_end_date || null,
        status,
        notes: String(b.notes || scr.verdict_label).slice(0, 800),
        updated_at: new Date().toISOString(),
      }, { onConflict: "ba_code" }).select("*").single();

      if (error) return jsonResp(req, 500, { ok: false, error: error.message });
      return jsonResp(req, 200, { ok: true, ambassador: data, screening: scr });
    }

    if (req.method === "POST" && path === "/admin/product-brand") {
      const auth = await verifyAdminSession(req);
      if (!auth.ok) return jsonResp(req, 401, auth);
      const b = await req.json();
      const pName = String(b.product_name || "").trim();
      if (!pName) return jsonResp(req, 400, { ok: false, error: "Nama produk wajib diisi." });
      const code = String(b.product_brand_code || "").trim() || `PRD-${Date.now().toString().slice(-5)}`;
      const { data, error } = await db.from("brand_product_identities").upsert({
        product_brand_code: code,
        entity_code: String(b.entity_code || "ENT-GERAI"),
        product_name: pName,
        target_persona: String(b.target_persona || "Segmen Utama").trim(),
        core_promise: String(b.core_promise || "").trim(),
        hero_proof_points: String(b.hero_proof_points || "").trim(),
        packaging_and_ux_spec: String(b.packaging_and_ux_spec || "").trim(),
        mandatory_label_compliance: String(b.mandatory_label_compliance || "BPOM/PIRT, Halal, FEFO, Alamat PT").trim(),
        forbidden_claims: String(b.forbidden_claims || "Bebas klaim medis & janji pasti").trim(),
        status: "active",
        updated_at: new Date().toISOString(),
      }, { onConflict: "product_brand_code" }).select("*").single();
      if (error) return jsonResp(req, 500, { ok: false, error: error.message });
      return jsonResp(req, 200, { ok: true, product_brand: data });
    }

    if (req.method === "POST" && path === "/admin/ba-killswitch") {
      const auth = await verifyAdminSession(req);
      if (!auth.ok) return jsonResp(req, 401, auth);
      const b = await req.json();
      const code = String(b.ba_code || "").trim();
      const status = String(b.status || "frozen_scandal_killswitch");
      if (!code) return jsonResp(req, 400, { ok: false, error: "Kode BA wajib diisi." });
      const { data, error } = await db.from("brand_ambassadors_kol").update({
        status,
        updated_at: new Date().toISOString(),
      }).eq("ba_code", code).select("*").single();
      if (error) return jsonResp(req, 500, { ok: false, error: error.message });
      return jsonResp(req, 200, { ok: true, updated: data });
    }

    return jsonResp(req, 404, { ok: false, error: "Endpoint tidak ditemukan: " + path });
  } catch (err) {
    return jsonResp(req, 500, { ok: false, error: err instanceof Error ? err.message : String(err) });
  }
});
