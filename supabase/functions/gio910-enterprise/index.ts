// =============================================================================
// PT GIO910 — UNIFIED 8-PILLAR ENTERPRISE OPERATIONS ENGINE (v8.6.0)
// Covers all 8 operational blind-spots across all 7 PTs in ONE cohesive API:
//   1. Cashflow 13-Week, RKAP & Unit Economics BEP + Live Real-DB Telemetry
//   2. 3-Way Procurement Matching, FEFO Inventory & Subsidiary Ops (PROP/AGRI/KOLEK)
//   3. Contract Lifecycle Management (CLM), PKWT/PKWTT, IP/NDA & H-90 Expiry Radar
//   4. Daily HR Ops, Onboarding 30-60-90, K3 & Anonymous Whistleblowing Channel
//   5. Intercompany / Transfer Pricing (PPN/PPh23/PSAK65) & Physical Audit Schedule
//   6. Enterprise Risk Management (ERM), Corporate Insurance, BCP & Succession
//   7. AI Governance (Cost Caps, Live PII/Secret Redactor) & Security Hygiene
//   8. Growth Engine (B2B CRM Pipeline, CAC/LTV & Affiliate/Retention Metrics)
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

function getAdminClient() {
  return db;
}

async function verifyAdminSession(req: Request, sb: ReturnType<typeof createClient>) {
  const token =
    req.headers.get("x-session-token") ||
    (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "").trim();
  if (!token) return { ok: false, error: "Autentikasi SSO Pemilik/Manajemen diperlukan." };

  const { data: sess } = await sb
    .from("sessions")
    .select("user_id, expires_at")
    .eq("token", token)
    .maybeSingle();

  if (!sess || (sess.expires_at && new Date(sess.expires_at).getTime() < Date.now())) {
    return { ok: false, error: "Sesi SSO tidak valid atau kedaluwarsa. Silakan login ulang." };
  }

  const { data: usr } = await sb
    .from("users")
    .select("id, full_name, email, role")
    .eq("id", sess.user_id)
    .maybeSingle();

  if (!usr || !["Pemilik", "Manajemen", "Admin", "Superadmin"].includes(String(usr.role || ""))) {
    return { ok: false, error: "Akses ditolak: hanya Pemilik / Manajemen yang diizinkan." };
  }
  return { ok: true, user: usr };
}

// Live AI Governance PII & Secret Scanner / Redactor
function scanAndRedactPii(rawText: string) {
  const findings: Array<{ type: string; severity: string; count: number; sample: string }> = [];
  let redacted = String(rawText || "");
  let penalty = 0;

  const patterns: Array<{ type: string; severity: string; weight: number; re: RegExp; mask: string }> = [
    { type: "API Key / Secret Token (GCP/OpenAI/GitHub)", severity: "CRITICAL", weight: 40, re: /\b(AIza[0-9A-Za-z\-_]{25,}|sk-[0-9A-Za-z]{20,}|ghp_[0-9A-Za-z]{25,}|eyJ[0-9A-Za-z_\-]{20,}\.[0-9A-Za-z_\-]{20,})\b/g, mask: "[REDACTED_SECRET_KEY]" },
    { type: "NIK / KTP Indonesia (16 digit)", severity: "HIGH", weight: 25, re: /\b[1-9][0-9]{15}\b/g, mask: "[REDACTED_NIK_KTP]" },
    { type: "NPWP (15-16 digit berformat)", severity: "HIGH", weight: 20, re: /\b\d{2}\.\d{3}\.\d{3}\.\d-\d{3}\.\d{3}\b/g, mask: "[REDACTED_NPWP]" },
    { type: "Alamat Email Pribadi/Korporasi", severity: "MEDIUM", weight: 10, re: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g, mask: "[REDACTED_EMAIL]" },
    { type: "Nomor Telepon / WhatsApp Indonesia", severity: "MEDIUM", weight: 10, re: /\b(?:\+62|62|0)8[1-9][0-9\- ]{7,12}\b/g, mask: "[REDACTED_PHONE]" },
    { type: "Nomor Rekening / Kartu (10-15 digit)", severity: "HIGH", weight: 18, re: /\b(?:rek(?:ening)?|acc(?:ount)?|bca|mandiri|bri|bni)[\s:.\-#]*([0-9][0-9\- ]{8,16})\b/gi, mask: "[REDACTED_BANK_ACCOUNT]" },
  ];

  for (const p of patterns) {
    const matches = redacted.match(p.re);
    if (matches && matches.length > 0) {
      findings.push({
        type: p.type,
        severity: p.severity,
        count: matches.length,
        sample: matches[0].slice(0, 6) + "***",
      });
      penalty += p.weight;
      redacted = redacted.replace(p.re, p.mask);
    }
  }

  const safetyScore = Math.max(0, 100 - penalty);
  return {
    safe_for_external_ai: findings.length === 0,
    safety_score: safetyScore,
    grade: findings.length === 0
      ? "Aman (Bebas PII & Kredensial)"
      : safetyScore >= 60
      ? "Waspada (Gunakan Teks Ter-Redaksi)"
      : "BERBAHAYA — Jangan kirim mentah ke LLM Eksternal!",
    findings,
    redacted_text: redacted,
  };
}

function daysUntil(dateStr: string | null): number | null {
  if (!dateStr) return null;
  const d = new Date(dateStr + "T00:00:00Z");
  if (Number.isNaN(d.getTime())) return null;
  return Math.ceil((d.getTime() - Date.now()) / 86400000);
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders(req) });
  }

  const url = new URL(req.url);
  const path = url.pathname.replace(/^\/?(functions\/v1\/)?gio910-enterprise\/?/, "/").replace(/\/+/g, "/");
  const sb = getAdminClient();

  try {
    // 1. HEALTH CHECK
    if (req.method === "GET" && (path === "/health" || path === "/")) {
      const [rkap, ue, sub, clm, ic, erm, aig, crm] = await Promise.all([
        sb.from("ent_cashflow_rkap").select("id", { count: "exact", head: true }),
        sb.from("ent_unit_economics").select("id", { count: "exact", head: true }),
        sb.from("ent_subsidiary_ops").select("id", { count: "exact", head: true }),
        sb.from("ent_contracts_clm").select("id", { count: "exact", head: true }),
        sb.from("ent_intercompany_tp").select("id", { count: "exact", head: true }),
        sb.from("ent_erm_insurance_bcp").select("id", { count: "exact", head: true }),
        sb.from("ent_ai_governance_ops").select("id", { count: "exact", head: true }),
        sb.from("ent_growth_crm").select("id", { count: "exact", head: true }),
      ]);
      return jsonResp(req, 200, {
        ok: true,
        service: "gio910-enterprise",
        version: "8.6.0-8pillar-full-suite",
        pillars_active: 8,
        counts: {
          cashflow_rkap: rkap.count || 0,
          unit_economics: ue.count || 0,
          subsidiary_ops: sub.count || 0,
          contracts_clm: clm.count || 0,
          intercompany_tp: ic.count || 0,
          erm_insurance_bcp: erm.count || 0,
          ai_governance_ops: aig.count || 0,
          growth_crm: crm.count || 0,
        },
      });
    }

    // 2. FULL 8-PILLAR OVERVIEW + LIVE REAL-DB TELEMETRY
    if (req.method === "GET" && path === "/overview") {
      const [
        rkapRes, ueRes, procRes, fefoRes, subRes, clmRes, hrOpsRes, wbRes, icRes, audRes, ermRes, aigRes, crmRes,
        ordersCnt, posCnt, empContractsCnt, usersCnt, propUnitsCnt, affCnt, negPayrollRes, policyRes,
      ] = await Promise.all([
        sb.from("ent_cashflow_rkap").select("*").order("entity_code"),
        sb.from("ent_unit_economics").select("*").order("model_code"),
        sb.from("ent_procurement_3way").select("*").order("created_at", { ascending: false }).limit(40),
        sb.from("ent_inventory_fefo").select("*").order("expiry_date", { ascending: true }).limit(40),
        sb.from("ent_subsidiary_ops").select("*").order("entity_code"),
        sb.from("ent_contracts_clm").select("*").order("contract_code"),
        sb.from("ent_hr_daily_ops").select("*").order("created_at", { ascending: false }).limit(40),
        sb.from("ent_whistleblowing_k3").select("id, ticket_code, channel_type, entity_code, category, severity, status, routed_to, created_at").order("created_at", { ascending: false }).limit(30),
        sb.from("ent_intercompany_tp").select("*").order("agreement_code"),
        sb.from("ent_physical_audit_schedule").select("*").order("audit_code"),
        sb.from("ent_erm_insurance_bcp").select("*").order("item_code"),
        sb.from("ent_ai_governance_ops").select("*").order("control_code"),
        sb.from("ent_growth_crm").select("*").order("updated_at", { ascending: false }).limit(40),
        sb.from("store_orders").select("id", { count: "exact", head: true }),
        sb.from("pos_sales").select("id", { count: "exact", head: true }),
        sb.from("employee_contracts").select("id", { count: "exact", head: true }),
        sb.from("users").select("id", { count: "exact", head: true }),
        sb.from("property_units").select("id", { count: "exact", head: true }),
        sb.from("affiliate_partners").select("id", { count: "exact", head: true }),
        sb.from("hr_payroll").select("id, take_home_pay").lt("take_home_pay", 0),
        sb.from("configurations").select("value").eq("key", "ENTERPRISE_8PILLAR_SUITE_POLICY").maybeSingle(),
      ]);

      const contracts = (clmRes.data || []).map((c: Record<string, unknown>) => {
        const dLeft = daysUntil((c.end_date as string) || null);
        return {
          ...c,
          days_to_expiry: dLeft,
          expiry_alert: dLeft === null ? "belum_bertanggal" : dLeft <= 30 ? "H-30 KRITIS" : dLeft <= 60 ? "H-60 WASPADA" : dLeft <= 90 ? "H-90 PERINGATAN" : "AMAN",
        };
      });

      const ermRows = (ermRes.data || []).map((e: Record<string, unknown>) => {
        const score = Number(e.likelihood_1_5 || 1) * Number(e.impact_1_5 || 1);
        return {
          ...e,
          risk_score: score,
          risk_level: score >= 15 ? "CRITICAL" : score >= 10 ? "HIGH" : score >= 6 ? "MEDIUM" : "LOW",
        };
      });

      const rkapRows = rkapRes.data || [];
      const totalBudgetRev = rkapRows.reduce((s: number, r: Record<string, unknown>) => s + Number(r.budget_revenue_idr || 0), 0);
      const totalActualRev = rkapRows.reduce((s: number, r: Record<string, unknown>) => s + Number(r.actual_revenue_idr || 0), 0);
      const totalBudgetOpex = rkapRows.reduce((s: number, r: Record<string, unknown>) => s + Number(r.budget_opex_idr || 0), 0);

      const fefoRows = (fefoRes.data || []).map((f: Record<string, unknown>) => {
        const dLeft = daysUntil((f.expiry_date as string) || null);
        return {
          ...f,
          days_to_expiry: dLeft,
          fefo_flag: dLeft === null ? "no_expiry" : dLeft <= 0 ? "EXPIRED" : dLeft <= 30 ? "EXPIRING_30D" : dLeft <= 90 ? "MONITOR_90D" : "SAFE",
        };
      });

      return jsonResp(req, 200, {
        ok: true,
        policy: policyRes.data?.value || { version: "8.6.0", title: "PT GIO910 Unified 8-Pillar Operational Suite" },
        live_telemetry: {
          total_users_sdm: usersCnt.count || 0,
          employee_contracts_uploaded: empContractsCnt.count || 0,
          real_store_orders: ordersCnt.count || 0,
          real_pos_sales: posCnt.count || 0,
          real_property_units: propUnitsCnt.count || 0,
          real_affiliate_partners: affCnt.count || 0,
          negative_payroll_anomalies: (negPayrollRes.data || []).length,
          total_rkap_budget_rev_idr: totalBudgetRev,
          total_rkap_actual_rev_idr: totalActualRev,
          total_rkap_budget_opex_idr: totalBudgetOpex,
          min_holding_rev_for_susu_idr: 6539500000,
        },
        summary: {
          rkap_entities: rkapRows.length,
          unit_econ_models: (ueRes.data || []).length,
          procurement_3way_count: (procRes.data || []).length,
          fefo_batches_count: fefoRows.length,
          subsidiary_ops_count: (subRes.data || []).length,
          contracts_count: contracts.length,
          hr_ops_count: (hrOpsRes.data || []).length,
          whistleblowing_count: (wbRes.data || []).length,
          intercompany_count: (icRes.data || []).length,
          physical_audits_count: (audRes.data || []).length,
          erm_items_count: ermRows.length,
          erm_critical_count: ermRows.filter((x) => x.risk_score >= 15).length,
          ai_controls_count: (aigRes.data || []).length,
          security_hygiene_open: (aigRes.data || []).filter((x: Record<string, unknown>) => x.status === "action_needed").length,
          crm_deals_count: (crmRes.data || []).length,
          crm_pipeline_mrr_idr: (crmRes.data || []).reduce((s: number, d: Record<string, unknown>) => s + Number(d.estimated_mrr_idr || 0), 0),
        },
        cashflow_rkap: rkapRows,
        unit_economics: ueRes.data || [],
        procurement_3way: procRes.data || [],
        inventory_fefo: fefoRows,
        subsidiary_ops: subRes.data || [],
        contracts_clm: contracts,
        hr_daily_ops: hrOpsRes.data || [],
        whistleblowing_k3: wbRes.data || [],
        intercompany_tp: icRes.data || [],
        physical_audit_schedule: audRes.data || [],
        erm_insurance_bcp: ermRows,
        ai_governance_ops: aigRes.data || [],
        growth_crm: crmRes.data || [],
      });
    }

    // 3. INTERACTIVE UNIT ECONOMICS BEP & CAC/LTV CALCULATOR (PUBLIC READ-ONLY TOOL)
    if (req.method === "POST" && path === "/calc/bep-growth") {
      const b = await req.json();
      const price = Math.max(1, Number(b.selling_price_idr || 125000));
      const cogs = Math.max(0, Number(b.cogs_variable_idr || 68000));
      const fixedCost = Math.max(0, Number(b.fixed_cost_monthly_idr || 28500000));
      const cac = Math.max(0, Number(b.cac_idr || 28000));
      const repeatOrders = Math.max(1, Number(b.repeat_orders_per_customer || 6));

      const contribMargin = price - cogs;
      const grossMarginPct = Number(((contribMargin / price) * 100).toFixed(2));
      const bepUnits = contribMargin > 0 ? Math.ceil(fixedCost / contribMargin) : null;
      const bepRevenue = bepUnits !== null ? bepUnits * price : null;
      const ltvGross = Math.max(0, contribMargin * repeatOrders);
      const ltvToCac = cac > 0 ? Number((ltvGross / cac).toFixed(2)) : null;
      const paybackOrders = contribMargin > 0 && cac > 0 ? Number((cac / contribMargin).toFixed(2)) : 0;

      return jsonResp(req, 200, {
        ok: true,
        contribution_margin_idr: contribMargin,
        gross_margin_pct: grossMarginPct,
        bep_units_monthly: bepUnits,
        bep_revenue_monthly_idr: bepRevenue,
        ltv_gross_margin_idr: ltvGross,
        ltv_to_cac_ratio: ltvToCac,
        cac_payback_orders: paybackOrders,
        health_verdict: contribMargin <= 0
          ? "MERAH — Harga jual lebih kecil/sama dengan HPP! Rugi di setiap transaksi."
          : ltvToCac !== null && ltvToCac < 3
          ? "KUNING — Rasio LTV/CAC < 3x; tekan biaya akuisisi (CAC) atau naikkan repeat order."
          : "HIJAU — Unit economics sehat (Margin positif & LTV/CAC >= 3x), siap diskalakan!",
      });
    }

    // 4. LIVE AI GOVERNANCE PII & SECRET SCANNER / REDACTOR
    if (req.method === "POST" && path === "/tools/pii-scan") {
      const b = await req.json();
      const text = String(b.text || "");
      return jsonResp(req, 200, { ok: true, ...scanAndRedactPii(text) });
    }

    // 5. ANONYMOUS WHISTLEBLOWING & K3 INCIDENT INTAKE (ZERO REPORTER PII STORED)
    if (req.method === "POST" && path === "/whistleblowing/submit") {
      const b = await req.json();
      const summary = String(b.incident_summary || "").trim();
      if (summary.length < 15) {
        return jsonResp(req, 400, { ok: false, error: "Uraian laporan minimal 15 karakter agar dapat ditindaklanjuti." });
      }
      const randBytes = new Uint8Array(4);
      crypto.getRandomValues(randBytes);
      const hex = Array.from(randBytes).map((x) => x.toString(16).padStart(2, "0")).join("").toUpperCase();
      const channelType = b.channel_type === "k3_safety" ? "k3_safety" : "whistleblowing_anon";
      const ticketCode = `${channelType === "k3_safety" ? "K3" : "WBS"}-${new Date().getFullYear()}-${hex}`;

      const { data, error } = await sb
        .from("ent_whistleblowing_k3")
        .insert({
          ticket_code: ticketCode,
          channel_type: channelType,
          entity_code: String(b.entity_code || "ENT-HOLD"),
          category: String(b.category || "integritas_fraud"),
          severity: ["low", "medium", "high", "critical"].includes(String(b.severity)) ? String(b.severity) : "high",
          incident_summary: summary.slice(0, 2000),
          evidence_hint: String(b.evidence_hint || "").slice(0, 500) || null,
          status: "received",
          routed_to: channelType === "k3_safety" ? "Tim K3 & Kepala Operasional" : "Komite Etik & Pemilik (Anonim Terenkripsi)",
        })
        .select("ticket_code, channel_type, entity_code, category, severity, status, routed_to, created_at")
        .single();

      if (error) return jsonResp(req, 500, { ok: false, error: error.message });
      return jsonResp(req, 200, {
        ok: true,
        ticket: data,
        privacy_guarantee: "Identitas pelapor (nama, email, IP, sesi) TIDAK disimpan di database. Simpan kode tiket untuk pemantauan.",
      });
    }

    // 6. ADMIN: 3-WAY PROCUREMENT MATCHING (PR -> PO -> GRN -> INVOICE)
    if (req.method === "POST" && path === "/admin/procurement") {
      const auth = await verifyAdminSession(req, sb);
      if (!auth.ok) return jsonResp(req, 401, auth);
      const b = await req.json();
      const vendor = String(b.vendor_name || "").trim();
      const item = String(b.item_summary || "").trim();
      if (!vendor || !item) return jsonResp(req, 400, { ok: false, error: "Nama vendor dan deskripsi barang wajib diisi." });

      const poAmt = Math.max(0, Math.round(Number(b.po_amount_idr || 0)));
      const invAmt = Math.max(0, Math.round(Number(b.invoice_amount_idr || 0)));
      const poQty = Math.max(0.01, Number(b.po_qty_ordered || 1));
      const grnQty = Math.max(0, Number(b.grn_qty_received || 0));
      const grnNum = String(b.grn_number || "").trim() || null;
      const invNum = String(b.invoice_number || "").trim() || null;
      const variance = invAmt > 0 ? invAmt - poAmt : 0;

      let matchStatus = "pending_grn";
      if (!grnNum || grnQty <= 0) matchStatus = "blocked_missing_grn";
      else if (grnQty < poQty) matchStatus = "discrepancy_qty_short";
      else if (invNum && variance !== 0) matchStatus = "discrepancy_price_mismatch";
      else if (invNum && variance === 0 && grnQty >= poQty) matchStatus = "matched_ready_to_pay";
      else matchStatus = "grn_verified_awaiting_invoice";

      const doaGrade = poAmt > 100000000 ? "G8 (Pemilik/Direksi + DAO)" : poAmt > 25000000 ? "G7 (VP/CFO)" : poAmt > 5000000 ? "G6 (Head + Four-Eyes)" : "G5 (Manager)";
      const prNum = String(b.pr_number || "").trim() || `PR-${String(b.entity_code || "ENT-GERAI").replace("ENT-", "")}-${Date.now().toString().slice(-6)}`;

      const { data, error } = await sb
        .from("ent_procurement_3way")
        .upsert({
          pr_number: prNum,
          entity_code: String(b.entity_code || "ENT-GERAI"),
          vendor_name: vendor,
          item_summary: item,
          po_amount_idr: poAmt,
          po_qty_ordered: poQty,
          grn_number: grnNum,
          grn_qty_received: grnQty,
          invoice_number: invNum,
          invoice_amount_idr: invAmt,
          variance_idr: variance,
          match_status: matchStatus,
          doa_approver_grade: doaGrade,
          created_by: auth.user!.full_name || auth.user!.email,
        }, { onConflict: "pr_number" })
        .select("*")
        .single();

      if (error) return jsonResp(req, 500, { ok: false, error: error.message });
      return jsonResp(req, 200, { ok: true, procurement: data });
    }

    // 7. ADMIN: CLM CONTRACT VAULT (PKWT/PKWTT, VENDOR, NDA/HKI, SEWA, DISPUTE)
    if (req.method === "POST" && path === "/admin/contract") {
      const auth = await verifyAdminSession(req, sb);
      if (!auth.ok) return jsonResp(req, 401, auth);
      const b = await req.json();
      const title = String(b.title || "").trim();
      const counterparty = String(b.counterparty_name || "").trim();
      if (!title || !counterparty) return jsonResp(req, 400, { ok: false, error: "Judul kontrak dan pihak lawan wajib diisi." });

      const code = String(b.contract_code || "").trim() || `CLM-${Date.now().toString().slice(-6)}`;
      const { data, error } = await sb
        .from("ent_contracts_clm")
        .upsert({
          contract_code: code,
          entity_code: String(b.entity_code || "ENT-HOLD"),
          contract_type: String(b.contract_type || "vendor_pks"),
          counterparty_name: counterparty,
          title,
          contract_value_idr: Math.max(0, Math.round(Number(b.contract_value_idr || 0))),
          start_date: b.start_date || null,
          end_date: b.end_date || null,
          auto_renew: Boolean(b.auto_renew),
          nda_signed: Boolean(b.nda_signed),
          ip_assignment_signed: Boolean(b.ip_assignment_signed),
          dispute_status: String(b.dispute_status || "none"),
          status: String(b.status || "active"),
          owner_grade: String(b.owner_grade || "G6"),
          notes: String(b.notes || "").slice(0, 1000) || null,
          updated_at: new Date().toISOString(),
        }, { onConflict: "contract_code" })
        .select("*")
        .single();

      if (error) return jsonResp(req, 500, { ok: false, error: error.message });
      return jsonResp(req, 200, { ok: true, contract: data });
    }

    // 8. ADMIN: INTERCOMPANY / TRANSFER PRICING BILLING (AUTO PPN 11%, PPh 23 2%, PSAK 65)
    if (req.method === "POST" && path === "/admin/intercompany") {
      const auth = await verifyAdminSession(req, sb);
      if (!auth.ok) return jsonResp(req, 401, auth);
      const b = await req.json();
      const code = String(b.agreement_code || "").trim() || `IC-${Date.now().toString().slice(-5)}`;
      const fee = Math.max(0, Math.round(Number(b.monthly_fee_idr || 0)));
      const isRoyalty = String(b.service_or_loan_type || "").toLowerCase().includes("royalt") || String(b.service_or_loan_type || "").toLowerCase().includes("lisensi");
      const isLoan = String(b.service_or_loan_type || "").toLowerCase().includes("pinjam") || String(b.service_or_loan_type || "").toLowerCase().includes("loan");
      const ppn = isLoan ? 0 : Math.round(fee * 0.11);
      const pph23 = Math.round(fee * (isRoyalty || isLoan ? 0.15 : 0.02));

      const { data, error } = await sb
        .from("ent_intercompany_tp")
        .upsert({
          agreement_code: code,
          provider_entity: String(b.provider_entity || "ENT-SSKAI"),
          recipient_entity: String(b.recipient_entity || "ENT-GERAI"),
          service_or_loan_type: String(b.service_or_loan_type || "Jasa Shared Services"),
          pricing_method: String(b.pricing_method || "Cost-Plus 8% (Arm's-Length)"),
          monthly_fee_idr: fee,
          ppn_11_idr: ppn,
          pph23_2_idr: pph23,
          psak65_elimination_required: true,
          contract_status: String(b.contract_status || "active_arms_length"),
          notes: String(b.notes || "").slice(0, 1000) || null,
          updated_at: new Date().toISOString(),
        }, { onConflict: "agreement_code" })
        .select("*")
        .single();

      if (error) return jsonResp(req, 500, { ok: false, error: error.message });
      return jsonResp(req, 200, { ok: true, intercompany: data });
    }

    // 9. ADMIN: SUBSIDIARY OPS (ENT-PROP / ENT-AGRI / ENT-KOLEK) OR FEFO BATCH (ENT-GERAI)
    if (req.method === "POST" && path === "/admin/subsidiary-ops") {
      const auth = await verifyAdminSession(req, sb);
      if (!auth.ok) return jsonResp(req, 401, auth);
      const b = await req.json();

      if (b.mode === "fefo") {
        const batchCode = String(b.batch_code || "").trim() || `FEFO-${Date.now().toString().slice(-6)}`;
        const { data, error } = await sb
          .from("ent_inventory_fefo")
          .upsert({
            batch_code: batchCode,
            entity_code: String(b.entity_code || "ENT-GERAI"),
            sku_name: String(b.sku_name || "Produk Olahan").trim(),
            warehouse_location: String(b.warehouse_location || "Gudang Utama").trim(),
            qty_on_hand: Math.max(0, Math.round(Number(b.qty_on_hand || 0))),
            unit_cogs_idr: Math.max(0, Math.round(Number(b.unit_cogs_idr || 0))),
            expiry_date: b.expiry_date || null,
            last_opname_at: new Date().toISOString().slice(0, 10),
            shrinkage_qty: Math.max(0, Math.round(Number(b.shrinkage_qty || 0))),
            status: "active",
            updated_at: new Date().toISOString(),
          }, { onConflict: "batch_code" })
          .select("*")
          .single();
        if (error) return jsonResp(req, 500, { ok: false, error: error.message });
        return jsonResp(req, 200, { ok: true, fefo_batch: data });
      }

      const assetCode = String(b.asset_code || "").trim() || `SUB-${Date.now().toString().slice(-6)}`;
      const { data, error } = await sb
        .from("ent_subsidiary_ops")
        .upsert({
          asset_code: assetCode,
          entity_code: String(b.entity_code || "ENT-PROP"),
          asset_category: String(b.asset_category || "Aset Produktif"),
          asset_name: String(b.asset_name || "Unit Baru").trim(),
          location_or_custodian: String(b.location_or_custodian || "TBD").trim(),
          operational_stage: String(b.operational_stage || "active"),
          book_or_insured_value_idr: Math.max(0, Math.round(Number(b.book_or_insured_value_idr || 0))),
          monthly_yield_target_idr: Math.max(0, Math.round(Number(b.monthly_yield_target_idr || 0))),
          compliance_and_cert: String(b.compliance_and_cert || "").slice(0, 500) || null,
          next_milestone: String(b.next_milestone || "").slice(0, 500) || null,
          updated_at: new Date().toISOString(),
        }, { onConflict: "asset_code" })
        .select("*")
        .single();
      if (error) return jsonResp(req, 500, { ok: false, error: error.message });
      return jsonResp(req, 200, { ok: true, subsidiary_asset: data });
    }

    // 10. ADMIN: GROWTH CRM B2B PIPELINE
    if (req.method === "POST" && path === "/admin/crm") {
      const auth = await verifyAdminSession(req, sb);
      if (!auth.ok) return jsonResp(req, 401, auth);
      const b = await req.json();
      const prospect = String(b.prospect_name || "").trim();
      if (!prospect) return jsonResp(req, 400, { ok: false, error: "Nama prospek/klien B2B wajib diisi." });

      const dealCode = String(b.deal_code || "").trim() || `CRM-${Date.now().toString().slice(-6)}`;
      const { data, error } = await sb
        .from("ent_growth_crm")
        .upsert({
          deal_code: dealCode,
          entity_code: String(b.entity_code || "ENT-GERAI"),
          channel: String(b.channel || "b2b_corporate"),
          prospect_name: prospect,
          stage: String(b.stage || "qualified"),
          estimated_mrr_idr: Math.max(0, Math.round(Number(b.estimated_mrr_idr || 0))),
          estimated_cac_idr: Math.max(0, Math.round(Number(b.estimated_cac_idr || 0))),
          owner_name: String(b.owner_name || auth.user!.full_name || "Commercial Lead"),
          next_step: String(b.next_step || "").slice(0, 500) || null,
          updated_at: new Date().toISOString(),
        }, { onConflict: "deal_code" })
        .select("*")
        .single();

      if (error) return jsonResp(req, 500, { ok: false, error: error.message });
      return jsonResp(req, 200, { ok: true, deal: data });
    }

    // 11. ADMIN: UPDATE STATUS (ERM/INSURANCE/BCP, AI GOVERNANCE, AUDIT, HR OPS, OR RKAP)
    if (req.method === "POST" && path === "/admin/status-update") {
      const auth = await verifyAdminSession(req, sb);
      if (!auth.ok) return jsonResp(req, 401, auth);
      const b = await req.json();
      const target = String(b.target || "");
      const code = String(b.code || "").trim();
      const status = String(b.status || "").trim();
      if (!code || !status) return jsonResp(req, 400, { ok: false, error: "Kode & status wajib diisi." });

      const tableMap: Record<string, { table: string; col: string }> = {
        erm: { table: "ent_erm_insurance_bcp", col: "item_code" },
        ai_gov: { table: "ent_ai_governance_ops", col: "control_code" },
        audit: { table: "ent_physical_audit_schedule", col: "audit_code" },
        hr_ops: { table: "ent_hr_daily_ops", col: "record_code" },
      };
      const cfg = tableMap[target];
      if (!cfg) return jsonResp(req, 400, { ok: false, error: "Target modul tidak dikenal." });

      const patch: Record<string, unknown> = { status };
      if (target !== "hr_ops") patch.updated_at = new Date().toISOString();
      if (target === "audit" && status === "completed") patch.last_checked_at = new Date().toISOString().slice(0, 10);

      const { data, error } = await sb.from(cfg.table).update(patch).eq(cfg.col, code).select("*").single();
      if (error) return jsonResp(req, 500, { ok: false, error: error.message });
      return jsonResp(req, 200, { ok: true, updated: data });
    }

    return jsonResp(req, 404, { ok: false, error: "Endpoint tidak ditemukan: " + path });
  } catch (err) {
    return jsonResp(req, 500, { ok: false, error: err instanceof Error ? err.message : String(err) });
  }
});
