// =============================================================================
// GIO910 Struktur & Skala Upah (SUSU), Living Wage Keluarga & Piramida Keuangan
// Edge Function: gio910-susu v1.0.0 (Supabase dttclgkjfiwcovvqrckw)
//
// Prinsip Inti PT GIO910:
//   1) Karyawan adalah ujung tombak penciptaan nilai meski perusahaan memakai AI
//   2) Meritokrasi Jabatan & Tanggung Jawab ditegakkan ketat lewat 8 Grade (G1-G8)
//   3) Selaras 4-Lapisan Piramida Keuangan + Guardrail Ketahanan Kas Holding (<=30% Rev)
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
    "X-GIO910-SUSU": "v1.0.0-living-wage-pyramid",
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

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders(req) });

  try {
    const url = new URL(req.url);
    const fullPath = url.pathname.replace(/^\/functions\/v1/, "").replace(/^\/gio910-susu/, "").replace(/\/+$/, "") || "/";
    const method = req.method.toUpperCase();

    if (method === "GET" && (fullPath === "/health" || fullPath === "/")) {
      const [{ count: gCnt }, { count: bCnt }] = await Promise.all([
        db.from("hr_susu_grades").select("grade_code", { count: "exact", head: true }),
        db.from("hr_living_wage_benchmarks").select("code", { count: "exact", head: true }),
      ]);
      return jsonRes(req, {
        ok: true,
        service: "gio910-susu",
        version: "1.0.0-living-wage-pyramid",
        grades_count: gCnt || 0,
        benchmarks_count: bCnt || 0,
      });
    }

    if (method === "GET" && fullPath === "/overview") {
      const [gradesRes, benchRes, polRes, empRes, payRes] = await Promise.all([
        db.from("hr_susu_grades").select("*").order("grade_order"),
        db.from("hr_living_wage_benchmarks").select("*").order("total_dignified_thp_idr"),
        db.from("configurations").select("value").eq("key", "COMPENSATION_LIVING_WAGE_SUSU_POLICY").maybeSingle(),
        db.from("employee_credit_profiles").select("role_tier, take_home_pay_idr, employment_status, entity_code"),
        db.from("hr_payroll").select("take_home_pay"),
      ]);

      const grades = gradesRes.data || [];
      const benchmarks = benchRes.data || [];
      const emps = empRes.data || [];
      const payrollRows = payRes.data || [];

      const umpRef = Number(benchmarks.find((b: Record<string, unknown>) => b.code === "UMP_LAJANG")?.ump_reference_idr || 5396761);
      const tk0Target = Number(benchmarks.find((b: Record<string, unknown>) => b.code === "TK0")?.total_dignified_thp_idr || 6500000);
      const k1Target = Number(benchmarks.find((b: Record<string, unknown>) => b.code === "K1")?.total_dignified_thp_idr || 9600000);

      const g1Floor = Number(grades.find((g: Record<string, unknown>) => g.grade_code === "G1")?.base_salary_min_idr || 6200000)
        + Number(grades.find((g: Record<string, unknown>) => g.grade_code === "G1")?.position_allowance_idr || 600000);
      const g5Target = Number(grades.find((g: Record<string, unknown>) => g.grade_code === "G5")?.base_salary_min_idr || 18000000)
        + Number(grades.find((g: Record<string, unknown>) => g.grade_code === "G5")?.position_allowance_idr || 5500000);

      let totalCurrentPayroll = 0;
      let targetPhase1FloorPayroll = 0;
      let belowUmpCount = 0;
      let belowTk0Count = 0;
      let belowK1Count = 0;
      const tierSummary: Record<string, { count: number; min: number; max: number; sum: number }> = {};

      for (const e of emps) {
        const tier = String(e.role_tier || "Staf");
        const thp = Number(e.take_home_pay_idr || 0);
        totalCurrentPayroll += thp;

        if (!tierSummary[tier]) tierSummary[tier] = { count: 0, min: thp, max: thp, sum: 0 };
        tierSummary[tier].count += 1;
        tierSummary[tier].sum += thp;
        if (thp < tierSummary[tier].min) tierSummary[tier].min = thp;
        if (thp > tierSummary[tier].max) tierSummary[tier].max = thp;

        if (tier !== "Tamu") {
          if (thp < umpRef) belowUmpCount += 1;
          if (thp < tk0Target) belowTk0Count += 1;
          if (thp < k1Target) belowK1Count += 1;
        }

        // Phase 1 dignified floor simulation preserving hierarchy
        if (tier === "Staf") targetPhase1FloorPayroll += Math.max(thp, g1Floor);
        else if (tier === "Manajemen") targetPhase1FloorPayroll += Math.max(thp, g5Target * 0.72); // G4/G5 transition
        else if (tier === "Auditor") targetPhase1FloorPayroll += Math.max(thp, 12700000); // G3 Senior Auditor floor
        else targetPhase1FloorPayroll += thp;
      }

      const negativePayrollAnomalies = payrollRows.filter((r: Record<string, unknown>) => Number(r.take_home_pay || 0) < 0).length;
      const incrementalPhase1Idr = Math.max(0, Math.round(targetPhase1FloorPayroll - totalCurrentPayroll));
      const requiredMonthlyRevenueFor30Pct = Math.round(targetPhase1FloorPayroll / 0.30);

      return jsonRes(req, {
        ok: true,
        policy: polRes.data?.value || null,
        grades,
        benchmarks,
        live_workforce_audit: {
          total_sdm: emps.length,
          ump_reference_idr: umpRef,
          tk0_living_wage_idr: tk0Target,
          k1_family_living_wage_idr: k1Target,
          below_ump_count: belowUmpCount,
          below_tk0_living_wage_count: belowTk0Count,
          below_k1_family_wage_count: belowK1Count,
          negative_payroll_anomalies: negativePayrollAnomalies,
          current_monthly_payroll_idr: Math.round(totalCurrentPayroll),
          phase1_dignified_payroll_idr: Math.round(targetPhase1FloorPayroll),
          phase1_monthly_delta_idr: incrementalPhase1Idr,
          min_monthly_holding_revenue_for_30pct_guardrail_idr: requiredMonthlyRevenueFor30Pct,
          tier_breakdown: Object.entries(tierSummary).map(([tier, v]) => ({
            role_tier: tier,
            headcount: v.count,
            min_thp_idr: Math.round(v.min),
            avg_thp_idr: v.count > 0 ? Math.round(v.sum / v.count) : 0,
            max_thp_idr: Math.round(v.max),
          })),
        },
      });
    }

    if (method === "POST" && fullPath === "/simulate") {
      const body = await req.json().catch(() => ({}));
      const gradeCode = String(body.grade_code || "G2").toUpperCase();
      const familyStatus = String(body.family_status || "K1").toUpperCase(); // TK0 | K0 | K1 | K2
      const tenureYears = Math.max(0, Math.min(25, Number(body.tenure_years || 2)));
      const competencyScore = Math.max(50, Math.min(100, Number(body.competency_score || 80)));
      const existingDebtIdr = Math.max(0, Number(body.existing_monthly_debt_idr || 0));
      const monthlyHoldingNetProfitIdr = Math.max(0, Number(body.holding_monthly_net_profit_idr || 0));
      const activePoolTotalWeight = Math.max(10, Number(body.total_company_pool_weight || 120));

      const [gRes, bRes] = await Promise.all([
        db.from("hr_susu_grades").select("*").eq("grade_code", gradeCode).maybeSingle(),
        db.from("hr_living_wage_benchmarks").select("*").eq("code", familyStatus).maybeSingle(),
      ]);

      const g = gRes.data;
      if (!g) return jsonRes(req, { ok: false, error: "Grade tidak ditemukan: " + gradeCode }, 404);
      const b = bRes.data || {
        code: familyStatus,
        label: familyStatus,
        household_size: familyStatus === "TK0" ? 1 : familyStatus === "K0" ? 2 : familyStatus === "K1" ? 3 : 4,
        ump_reference_idr: 5855000,
        basic_living_cost_idr: 7350000,
        emergency_and_protection_idr: 1300000,
        investment_growth_target_idr: 950000,
        total_dignified_thp_idr: 9600000,
      };

      // Position inside min-max salary band based on objective competency (70%) & tenure (30%)
      const compRatio = Math.max(0, Math.min(1, (competencyScore - 60) / 40));
      const tenureRatio = Math.max(0, Math.min(1, tenureYears / 8));
      const bandProgress = Math.min(1, compRatio * 0.70 + tenureRatio * 0.30);

      const minSal = Number(g.base_salary_min_idr);
      const maxSal = Number(g.base_salary_max_idr);
      const baseSalary = Math.round((minSal + (maxSal - minSal) * bandProgress) / 50000) * 50000;
      const posAllowance = Number(g.position_allowance_idr || 0);
      const famAllowance =
        familyStatus === "K0" ? Number(g.family_allowance_k0_idr || 0)
        : familyStatus === "K1" ? Number(g.family_allowance_k1_idr || 0)
        : familyStatus === "K2" ? Number(g.family_allowance_k2_idr || 0)
        : 0;
      const geraiSubsidy = Number(g.gerai_living_subsidy_idr || 0);

      const grossCashFixed = baseSalary + posAllowance + famAllowance;
      const empEmergencySave = Math.round(grossCashFixed * (Number(g.emergency_fund_emp_pct || 5) / 100));
      const compEmergencyMatch = Math.round(grossCashFixed * (Number(g.emergency_fund_match_pct || 2.5) / 100));
      const totalEmergencyMonthly = empEmergencySave + compEmergencyMatch;

      // Variable Profit-Sharing / Employee Co-Investment (12% of Realized Net Profit, 0 when profit = 0)
      const profitPoolIdr = Math.round(monthlyHoldingNetProfitIdr * 0.12);
      const gradeWeight = Number(g.profit_sharing_weight || 1);
      const monthlyProfitShareEst = monthlyHoldingNetProfitIdr > 0
        ? Math.round((profitPoolIdr * gradeWeight) / activePoolTotalWeight)
        : 0;

      const totalEffectiveValueMonthly = grossCashFixed + geraiSubsidy + compEmergencyMatch + monthlyProfitShareEst;
      const basicCost = Number(b.basic_living_cost_idr || 6500000);
      const dignifiedTarget = Number(b.total_dignified_thp_idr || 8200000);
      const cashSurplusAfterBasicAndDebt = (grossCashFixed + geraiSubsidy) - basicCost - existingDebtIdr;
      const dsrPct = grossCashFixed > 0 ? Number(((existingDebtIdr / grossCashFixed) * 100).toFixed(1)) : 0;

      const emergencyTargetMonths = familyStatus === "TK0" ? 6 : 12;
      const emergencyTargetIdr = basicCost * emergencyTargetMonths;
      const monthsToFullEmergency = totalEmergencyMonthly > 0
        ? Math.ceil(emergencyTargetIdr / totalEmergencyMonthly)
        : null;

      // 4-Layer Financial Pyramid Health Evaluation
      const layer1Pass = (grossCashFixed + geraiSubsidy) >= basicCost;
      const layer2Pass = dsrPct <= 30 && totalEmergencyMonthly >= Number(b.emergency_and_protection_idr || 900000) * 0.65;
      const layer3Pass = (cashSurplusAfterBasicAndDebt - empEmergencySave + monthlyProfitShareEst) >= Number(b.investment_growth_target_idr || 750000) * 0.7;
      const layer4Pass = competencyScore >= 75;
      const pyramidScore = [layer1Pass, layer2Pass, layer3Pass, layer4Pass].filter(Boolean).length * 25;

      return jsonRes(req, {
        ok: true,
        input: { grade_code: gradeCode, family_status: familyStatus, tenure_years: tenureYears, competency_score: competencyScore, existing_monthly_debt_idr: existingDebtIdr, holding_monthly_net_profit_idr: monthlyHoldingNetProfitIdr },
        grade: g,
        benchmark: b,
        compensation_breakdown: {
          base_salary_idr: baseSalary,
          position_allowance_idr: posAllowance,
          family_allowance_idr: famAllowance,
          gross_cash_fixed_idr: grossCashFixed,
          gerai_living_subsidy_idr: geraiSubsidy,
          employee_emergency_autosave_idr: empEmergencySave,
          company_emergency_match_idr: compEmergencyMatch,
          total_emergency_fund_monthly_idr: totalEmergencyMonthly,
          variable_profit_sharing_coinvest_idr: monthlyProfitShareEst,
          total_effective_monthly_package_idr: totalEffectiveValueMonthly,
        },
        financial_pyramid: {
          pyramid_health_score: pyramidScore,
          vs_ump_ratio_pct: Math.round((grossCashFixed / Number(b.ump_reference_idr || 5855000)) * 100),
          vs_dignified_living_wage_pct: Math.round(((grossCashFixed + geraiSubsidy) / dignifiedTarget) * 100),
          dsr_pct: dsrPct,
          dsr_safe: dsrPct <= 30,
          cash_surplus_after_basic_and_debt_idr: Math.round(cashSurplusAfterBasicAndDebt),
          emergency_target_months: emergencyTargetMonths,
          emergency_target_idr: emergencyTargetIdr,
          estimated_months_to_emergency_target: monthsToFullEmergency,
          layers: [
            { layer: 1, name: "Arus Kas & Biaya Hidup Keluarga", pass: layer1Pass, detail: layer1Pass ? `Surplus Rp ${Math.max(0, Math.round(grossCashFixed + geraiSubsidy - basicCost)).toLocaleString("id-ID")}/bln di atas kebutuhan pokok ${familyStatus}` : `Defisit Rp ${Math.abs(Math.round(grossCashFixed + geraiSubsidy - basicCost)).toLocaleString("id-ID")}/bln — perlu penyesuaian grade/tunjangan` },
            { layer: 2, name: "Dana Darurat & Proteksi (DSR ≤ 30%)", pass: layer2Pass, detail: `Auto-Save + Match Rp ${totalEmergencyMonthly.toLocaleString("id-ID")}/bln · DSR ${dsrPct}% (${dsrPct <= 30 ? "Aman" : "Melebihi Batas 30%"})` },
            { layer: 3, name: "Pertumbuhan Aset & Co-Investment IPS", pass: layer3Pass, detail: monthlyProfitShareEst > 0 ? `Alokasi Co-Invest/Profit-Sharing estimasi Rp ${monthlyProfitShareEst.toLocaleString("id-ID")}/bln (bobot ${gradeWeight}×)` : "Profit-Sharing variabel Rp 0 saat laba holding Rp 0 (aman bagi kas perusahaan); ruang nabung mandiri dari surplus gaji" },
            { layer: 4, name: "Jalur Naik Grade Meritokratis", pass: layer4Pass, detail: `Skor kompetensi ${competencyScore}/100 · posisi pita gaji ${Math.round(bandProgress * 100)}% dalam grade ${gradeCode}` },
          ],
        },
      });
    }

    if (method === "POST" && fullPath === "/admin/grade") {
      const session = await resolveSession(req);
      if (!session || !session.isAdmin) {
        return jsonRes(req, { ok: false, error: "Hanya Pemilik / Manajemen SSO yang dapat mengubah Matriks SUSU." }, 403);
      }
      const body = await req.json().catch(() => ({}));
      const code = String(body.grade_code || "").toUpperCase();
      if (!/^G[1-8]$/.test(code)) return jsonRes(req, { ok: false, error: "grade_code G1–G8 wajib valid." }, 400);

      const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
      const numFields = [
        "base_salary_min_idr", "base_salary_mid_idr", "base_salary_max_idr",
        "position_allowance_idr", "family_allowance_k0_idr", "family_allowance_k1_idr",
        "family_allowance_k2_idr", "gerai_living_subsidy_idr",
        "emergency_fund_match_pct", "profit_sharing_weight",
      ];
      for (const f of numFields) {
        if (body[f] !== undefined && body[f] !== null && !Number.isNaN(Number(body[f]))) {
          patch[f] = Number(body[f]);
        }
      }

      const { data, error } = await db.from("hr_susu_grades").update(patch).eq("grade_code", code).select("*").single();
      if (error) return jsonRes(req, { ok: false, error: error.message }, 500);
      return jsonRes(req, { ok: true, grade: data, updated_by: session.user.name });
    }

    return jsonRes(req, { ok: false, error: `Endpoint ${method} ${fullPath} tidak ditemukan.` }, 404);
  } catch (err) {
    console.error("gio910-susu error:", err);
    return jsonRes(req, { ok: false, error: err instanceof Error ? err.message : String(err) }, 500);
  }
});
