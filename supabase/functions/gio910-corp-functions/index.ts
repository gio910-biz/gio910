// =============================================================================
// PT GIO910 — COMPLETE CORPORATE FUNCTIONS ENGINE (v8.6.1)
// Covers: R&D (Stage-Gate 0-4), Marketing (ROAS & Anti-Overclaim Brand Safety),
// Legal (DJKI IP, Somasi, Litigation & Corporate Actions), CX/SLA/NPS,
// Investor Relations (Board Pack & VDR), Vendor Scorecard & Corporate Academy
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

// Live Marketing Ad-Claim & Regulatory Compliance Auditor (BPOM, OJK, UU Perlindungan Konsumen)
function auditMarketingCopy(copyText: string) {
  const findings: Array<{ matched: string; regulation: string; suggestion: string }> = [];
  let score = 100;
  const rules: Array<{ re: RegExp; penalty: number; regulation: string; suggestion: string }> = [
    { re: /\b(menyembuhkan|mengobati|anti[- ]?kanker|obat segala penyakit|dijamin sembuh)\b/gi, penalty: 30, regulation: "BPOM — Dilarang klaim medis/penyembuhan pada produk pangan/olahan", suggestion: "Gunakan klaim nutrisi terukur sesuai izin BPOM/PIRT (mis. 'sumber antioksidan alami')." },
    { re: /\b(pasti untung|dijamin profit|tanpa risiko|cuan 100%|kaya mendadak)\b/gi, penalty: 30, regulation: "OJK & UU Perlindungan Konsumen — Dilarang janji imbal hasil pasti/menyesatkan", suggestion: "Jelaskan potensi manfaat disertai profil risiko & asumsi transparan." },
    { re: /\b(terbaik di dunia|nomor 1 di indonesia|100% tanpa efek samping|paling murah se-indonesia)\b/gi, penalty: 15, regulation: "Etika Pariwara Indonesia (EPI) — Klaim superlatif wajib punya bukti survei independen", suggestion: "Ganti dengan bukti spesifik yang bisa diverifikasi (mis. 'biji kopi Gayo panen terpilih')." },
    { re: /\b(buruan transfer sekarang|diskon palsu|stok tinggal 1 padahal banyak)\b/gi, penalty: 15, regulation: "UU Perlindungan Konsumen No. 8/1999 — Dilarang kelangkaan fiktif/tekanan menyesatkan", suggestion: "Tampilkan stok dan harga promo secara jujur sesuai data inventori." },
  ];
  const txt = String(copyText || "");
  for (const r of rules) {
    const m = txt.match(r.re);
    if (m && m.length > 0) {
      score -= r.penalty;
      findings.push({ matched: m[0], regulation: r.regulation, suggestion: r.suggestion });
    }
  }
  score = Math.max(0, score);
  return {
    ad_claim_score: score,
    verdict: score >= 90 ? "LOLOS — Aman Tayang (Patuh BPOM/OJK/EPI)" : score >= 70 ? "REVISI — Perbaiki klaim superlatif sebelum iklan tayang" : "BLOKIR — Klaim melanggar regulasi BPOM/OJK/UU Konsumen!",
    findings,
  };
}

function daysUntil(dateStr: string | null): number | null {
  if (!dateStr) return null;
  const d = new Date(dateStr + "T00:00:00Z");
  if (Number.isNaN(d.getTime())) return null;
  return Math.ceil((d.getTime() - Date.now()) / 86400000);
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders(req) });
  const url = new URL(req.url);
  const path = url.pathname.replace(/^\/?(functions\/v1\/)?gio910-corp-functions\/?/, "/").replace(/\/+/g, "/");

  try {
    if (req.method === "GET" && (path === "/health" || path === "/")) {
      const [rnd, mkt, leg, cx, ir, vnd, lms] = await Promise.all([
        db.from("corp_rnd_projects").select("id", { count: "exact", head: true }),
        db.from("corp_marketing_campaigns").select("id", { count: "exact", head: true }),
        db.from("corp_legal_matters").select("id", { count: "exact", head: true }),
        db.from("corp_cx_sla_tickets").select("id", { count: "exact", head: true }),
        db.from("corp_ir_board_pack").select("id", { count: "exact", head: true }),
        db.from("corp_vendor_scorecard").select("id", { count: "exact", head: true }),
        db.from("corp_academy_lms").select("id", { count: "exact", head: true }),
      ]);
      return jsonResp(req, 200, {
        ok: true,
        service: "gio910-corp-functions",
        version: "8.6.1-rnd-mkt-legal-cx-ir-vendor-lms",
        counts: {
          rnd_projects: rnd.count || 0,
          marketing_campaigns: mkt.count || 0,
          legal_matters: leg.count || 0,
          cx_tickets: cx.count || 0,
          ir_board_pack: ir.count || 0,
          vendor_scorecard: vnd.count || 0,
          academy_courses: lms.count || 0,
        },
      });
    }

    if (req.method === "GET" && path === "/overview") {
      const [rndRes, mktRes, legRes, cxRes, irRes, vndRes, lmsRes, policyRes] = await Promise.all([
        db.from("corp_rnd_projects").select("*").order("project_code"),
        db.from("corp_marketing_campaigns").select("*").order("campaign_code"),
        db.from("corp_legal_matters").select("*").order("matter_code"),
        db.from("corp_cx_sla_tickets").select("*").order("created_at", { ascending: false }).limit(40),
        db.from("corp_ir_board_pack").select("*").order("item_code"),
        db.from("corp_vendor_scorecard").select("*").order("weighted_total", { ascending: false }),
        db.from("corp_academy_lms").select("*").order("course_code"),
        db.from("configurations").select("value").eq("key", "CORP_FULL_FUNCTIONS_V861_POLICY").maybeSingle(),
      ]);

      const rnd = rndRes.data || [];
      const mkt = mktRes.data || [];
      const leg = (legRes.data || []).map((m: Record<string, unknown>) => ({
        ...m,
        days_to_deadline: daysUntil((m.deadline_date as string) || null),
      }));
      const cx = cxRes.data || [];
      const npsRated = cx.filter((x: Record<string, unknown>) => x.nps_score_0_10 !== null && x.nps_score_0_10 !== undefined);
      const avgNps = npsRated.length ? Number((npsRated.reduce((s: number, x: Record<string, unknown>) => s + Number(x.nps_score_0_10 || 0), 0) / npsRated.length).toFixed(1)) : null;

      return jsonResp(req, 200, {
        ok: true,
        policy: policyRes.data?.value || { version: "8.6.1" },
        summary: {
          rnd_count: rnd.length,
          rnd_budget_cap_idr: rnd.reduce((s: number, x: Record<string, unknown>) => s + Number(x.budget_cap_idr || 0), 0),
          marketing_count: mkt.length,
          marketing_budget_idr: mkt.reduce((s: number, x: Record<string, unknown>) => s + Number(x.budget_idr || 0), 0),
          legal_count: leg.length,
          legal_action_needed: leg.filter((x) => x.status === "action_needed").length,
          cx_open_count: cx.filter((x: Record<string, unknown>) => x.status !== "closed").length,
          cx_avg_nps: avgNps,
          ir_items_count: (irRes.data || []).length,
          vendor_count: (vndRes.data || []).length,
          lms_courses_count: (lmsRes.data || []).length,
        },
        rnd_projects: rnd,
        marketing_campaigns: mkt,
        legal_matters: leg,
        cx_tickets: cx,
        ir_board_pack: irRes.data || [],
        vendor_scorecard: vndRes.data || [],
        academy_lms: lmsRes.data || [],
      });
    }

    // Live Marketing ROAS Simulator + Ad-Claim Compliance Checker (Public read-only tool)
    if (req.method === "POST" && path === "/tools/marketing-audit") {
      const b = await req.json();
      const spend = Math.max(1, Number(b.ad_spend_idr || 10000000));
      const clicks = Math.max(1, Number(b.clicks || 4000));
      const convRatePct = Math.max(0.1, Number(b.conversion_rate_pct || 3.5));
      const aov = Math.max(1000, Number(b.aov_idr || 125000));
      const grossMarginPct = Math.max(1, Math.min(100, Number(b.gross_margin_pct || 45)));

      const orders = Math.round(clicks * (convRatePct / 100));
      const rev = orders * aov;
      const roas = Number((rev / spend).toFixed(2));
      const cpa = orders > 0 ? Math.round(spend / orders) : null;
      const grossProfit = Math.round(rev * (grossMarginPct / 100));
      const netContributionAfterAds = grossProfit - spend;
      const breakEvenRoas = Number((100 / grossMarginPct).toFixed(2));
      const claimAudit = auditMarketingCopy(String(b.ad_copy || ""));

      return jsonResp(req, 200, {
        ok: true,
        estimated_orders: orders,
        estimated_revenue_idr: rev,
        roas,
        break_even_roas: breakEvenRoas,
        cpa_idr: cpa,
        net_contribution_after_ads_idr: netContributionAfterAds,
        roas_verdict: netContributionAfterAds > 0
          ? `PROFIT — ROAS ${roas}x melampaui BEP ROAS ${breakEvenRoas}x (+Rp ${netContributionAfterAds.toLocaleString("id-ID")})`
          : `BONCOS — ROAS ${roas}x di bawah BEP ROAS ${breakEvenRoas}x! Naikkan konversi/AOV atau turunkan CPC.`,
        claim_audit: claimAudit,
      });
    }

    // ADMIN: R&D Project Upsert
    if (req.method === "POST" && path === "/admin/rnd") {
      const auth = await verifyAdminSession(req);
      if (!auth.ok) return jsonResp(req, 401, auth);
      const b = await req.json();
      const title = String(b.title || "").trim();
      if (!title) return jsonResp(req, 400, { ok: false, error: "Judul proyek R&D wajib diisi." });
      const code = String(b.project_code || "").trim() || `RND-${Date.now().toString().slice(-5)}`;
      const { data, error } = await db.from("corp_rnd_projects").upsert({
        project_code: code,
        entity_code: String(b.entity_code || "ENT-GERAI"),
        category: String(b.category || "formulasi_fb"),
        title,
        stage_gate: String(b.stage_gate || "gate_1_feasibility"),
        budget_cap_idr: Math.max(0, Math.round(Number(b.budget_cap_idr || 0))),
        spent_idr: Math.max(0, Math.round(Number(b.spent_idr || 0))),
        target_margin_pct: Number(b.target_margin_pct || 45),
        qa_and_regulatory_gate: String(b.qa_and_regulatory_gate || "").slice(0, 500) || null,
        ip_protection_plan: String(b.ip_protection_plan || "").slice(0, 500) || null,
        lead_grade: String(b.lead_grade || "G6"),
        status: String(b.status || "active"),
        updated_at: new Date().toISOString(),
      }, { onConflict: "project_code" }).select("*").single();
      if (error) return jsonResp(req, 500, { ok: false, error: error.message });
      return jsonResp(req, 200, { ok: true, project: data });
    }

    // ADMIN: Marketing Campaign Upsert (with automatic Ad-Claim Compliance Guard)
    if (req.method === "POST" && path === "/admin/marketing") {
      const auth = await verifyAdminSession(req);
      if (!auth.ok) return jsonResp(req, 401, auth);
      const b = await req.json();
      const title = String(b.title || "").trim();
      if (!title) return jsonResp(req, 400, { ok: false, error: "Judul kampanye wajib diisi." });
      const audit = auditMarketingCopy(`${title} ${b.brand_key_message || ""}`);
      if (audit.ad_claim_score < 70) {
        return jsonResp(req, 422, { ok: false, error: "Kampanye ditolak guard regulasi (skor klaim < 70). Perbaiki copywriting terlebih dahulu.", claim_audit: audit });
      }
      const code = String(b.campaign_code || "").trim() || `MKT-${Date.now().toString().slice(-5)}`;
      const { data, error } = await db.from("corp_marketing_campaigns").upsert({
        campaign_code: code,
        entity_code: String(b.entity_code || "ENT-GERAI"),
        channel: String(b.channel || "offline_vending_pudo"),
        title,
        target_audience: String(b.target_audience || "Segmen Umum").trim(),
        budget_idr: Math.max(0, Math.round(Number(b.budget_idr || 0))),
        actual_spend_idr: Math.max(0, Math.round(Number(b.actual_spend_idr || 0))),
        attributed_revenue_idr: Math.max(0, Math.round(Number(b.attributed_revenue_idr || 0))),
        target_roas: Number(b.target_roas || 4.0),
        ad_claim_score: audit.ad_claim_score,
        brand_key_message: String(b.brand_key_message || "").slice(0, 600) || null,
        status: String(b.status || "planned"),
        updated_at: new Date().toISOString(),
      }, { onConflict: "campaign_code" }).select("*").single();
      if (error) return jsonResp(req, 500, { ok: false, error: error.message });
      return jsonResp(req, 200, { ok: true, campaign: data, claim_audit: audit });
    }

    // ADMIN: Legal Matter Upsert (DJKI IP, Somasi, Corporate Action, Litigation)
    if (req.method === "POST" && path === "/admin/legal") {
      const auth = await verifyAdminSession(req);
      if (!auth.ok) return jsonResp(req, 401, auth);
      const b = await req.json();
      const title = String(b.title || "").trim();
      if (!title) return jsonResp(req, 400, { ok: false, error: "Judul perkara/aksi hukum wajib diisi." });
      const code = String(b.matter_code || "").trim() || `LEG-${Date.now().toString().slice(-5)}`;
      const { data, error } = await db.from("corp_legal_matters").upsert({
        matter_code: code,
        entity_code: String(b.entity_code || "ENT-HOLD"),
        matter_type: String(b.matter_type || "corporate_action"),
        title,
        counterparty_or_authority: String(b.counterparty_or_authority || "Internal / Regulator").trim(),
        legal_exposure_idr: Math.max(0, Math.round(Number(b.legal_exposure_idr || 0))),
        deadline_date: b.deadline_date || null,
        counsel_assigned: String(b.counsel_assigned || "Corporate Legal").trim(),
        risk_level: String(b.risk_level || "medium"),
        next_legal_action: String(b.next_legal_action || "").slice(0, 600) || null,
        status: String(b.status || "open"),
        updated_at: new Date().toISOString(),
      }, { onConflict: "matter_code" }).select("*").single();
      if (error) return jsonResp(req, 500, { ok: false, error: error.message });
      return jsonResp(req, 200, { ok: true, matter: data });
    }

    // ADMIN: CX Ticket & NPS Log
    if (req.method === "POST" && path === "/admin/cx") {
      const auth = await verifyAdminSession(req);
      if (!auth.ok) return jsonResp(req, 401, auth);
      const b = await req.json();
      const summary = String(b.customer_summary || "").trim();
      if (!summary) return jsonResp(req, 400, { ok: false, error: "Ringkasan keluhan/masukan pelanggan wajib diisi." });
      const code = String(b.ticket_code || "").trim() || `CX-${Date.now().toString().slice(-6)}`;
      const { data, error } = await db.from("corp_cx_sla_tickets").upsert({
        ticket_code: code,
        entity_code: String(b.entity_code || "ENT-GERAI"),
        channel: String(b.channel || "whatsapp_official"),
        issue_category: String(b.issue_category || "kualitas_produk"),
        customer_summary: summary.slice(0, 1000),
        sla_hours: Math.max(1, Math.round(Number(b.sla_hours || 24))),
        resolution_action: String(b.resolution_action || "").slice(0, 600) || null,
        nps_score_0_10: b.nps_score_0_10 !== undefined && b.nps_score_0_10 !== "" ? Math.max(0, Math.min(10, Math.round(Number(b.nps_score_0_10)))) : null,
        fed_back_to_rnd: Boolean(b.fed_back_to_rnd),
        status: String(b.status || "open"),
      }, { onConflict: "ticket_code" }).select("*").single();
      if (error) return jsonResp(req, 500, { ok: false, error: error.message });
      return jsonResp(req, 200, { ok: true, ticket: data });
    }

    // ADMIN: Objective Vendor Scorecard (Quality 35% + OTIF 30% + Price 20% + Compliance 15%)
    if (req.method === "POST" && path === "/admin/vendor") {
      const auth = await verifyAdminSession(req);
      if (!auth.ok) return jsonResp(req, 401, auth);
      const b = await req.json();
      const vName = String(b.vendor_name || "").trim();
      if (!vName) return jsonResp(req, 400, { ok: false, error: "Nama vendor wajib diisi." });
      const q = Math.max(0, Math.min(100, Math.round(Number(b.quality_score_100 || 80))));
      const o = Math.max(0, Math.min(100, Math.round(Number(b.otif_score_100 || 80))));
      const p = Math.max(0, Math.min(100, Math.round(Number(b.price_score_100 || 80))));
      const c = Math.max(0, Math.min(100, Math.round(Number(b.compliance_score_100 || 80))));
      const weighted = Number((q * 0.35 + o * 0.30 + p * 0.20 + c * 0.15).toFixed(2));
      const grade = c < 60 ? "BLACKLIST (Gagal Legal/Etika)" : weighted >= 85 ? "A (Utama)" : weighted >= 70 ? "B (Disetujui)" : weighted >= 55 ? "C (Evaluasi/Ganti)" : "BLACKLIST";
      const code = String(b.vendor_code || "").trim() || `VND-${Date.now().toString().slice(-5)}`;

      const { data, error } = await db.from("corp_vendor_scorecard").upsert({
        vendor_code: code,
        entity_code: String(b.entity_code || "ENT-GERAI"),
        vendor_name: vName,
        supply_category: String(b.supply_category || "Bahan Baku").trim(),
        quality_score_100: q,
        otif_score_100: o,
        price_score_100: p,
        compliance_score_100: c,
        weighted_total: weighted,
        vendor_grade: grade,
        has_backup_vendor: Boolean(b.has_backup_vendor),
        notes: String(b.notes || "").slice(0, 600) || null,
        updated_at: new Date().toISOString(),
      }, { onConflict: "vendor_code" }).select("*").single();
      if (error) return jsonResp(req, 500, { ok: false, error: error.message });
      return jsonResp(req, 200, { ok: true, vendor: data });
    }

    // ADMIN: Quick Status Update for IR, Legal, R&D, or Academy
    if (req.method === "POST" && path === "/admin/status-update") {
      const auth = await verifyAdminSession(req);
      if (!auth.ok) return jsonResp(req, 401, auth);
      const b = await req.json();
      const map: Record<string, { table: string; col: string }> = {
        rnd: { table: "corp_rnd_projects", col: "project_code" },
        legal: { table: "corp_legal_matters", col: "matter_code" },
        ir: { table: "corp_ir_board_pack", col: "item_code" },
        lms: { table: "corp_academy_lms", col: "course_code" },
      };
      const cfg = map[String(b.target || "")];
      if (!cfg) return jsonResp(req, 400, { ok: false, error: "Target tidak valid." });
      const { data, error } = await db.from(cfg.table).update({ status: String(b.status || "active"), updated_at: new Date().toISOString() }).eq(cfg.col, String(b.code || "")).select("*").single();
      if (error) return jsonResp(req, 500, { ok: false, error: error.message });
      return jsonResp(req, 200, { ok: true, updated: data });
    }

    return jsonResp(req, 404, { ok: false, error: "Endpoint tidak ditemukan: " + path });
  } catch (err) {
    return jsonResp(req, 500, { ok: false, error: err instanceof Error ? err.message : String(err) });
  }
});
