// =============================================================================
// PT GIO910 — UNIVERSAL SCREENING, IC DECISION-MAKING, MITIGATION &
// VENDOR/DEAL SELECTION ENGINE (v8.7.0)
// Connected natively to 160 Holding Asset Categories + Asset Screenings + 7 PTs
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

function resolveAuthority(ticketIdr: number, domain: string): string {
  if (domain === "bisnis_baru_ma" || domain === "evaluasi_divestasi_exit" || ticketIdr > 500000000) {
    return "G8 — Pemilik / Direksi / RUPS + Kuorum Hybrid/Full DAO (> Rp 500 Juta atau Aksi Korporasi)";
  }
  if (ticketIdr > 100000000) {
    return "Investment Committee (Min 3 Suara: CFO + Head + Pemilik) + Pre-Mortem Wajib (Rp 100–500 Juta)";
  }
  if (ticketIdr > 25000000) {
    return "G7 — VP / CFO + Decision Memo Tertulis (Rp 25–100 Juta)";
  }
  if (ticketIdr > 5000000) {
    return "G6 — Head of Division + Four-Eyes & Min 3 Pembanding RFQ (Rp 5–25 Juta)";
  }
  return "G5 — Manager Operasional (Maker-Checker, <= Rp 5 Juta)";
}

function evaluateDecision(input: Record<string, unknown>) {
  const domain = String(input.domain || "aset_investasi_publik");
  const ticketIdr = Math.max(0, Math.round(Number(input.ticket_size_idr || 0)));
  const expectedReturn = Number(input.expected_return_pct || 0);
  const maxDownside = Math.max(0.1, Number(input.max_downside_pct || 10));

  // 6 universal weighted dimensions (0-100)
  const sFundamental = Math.max(0, Math.min(100, Number(input.score_fundamental ?? 75))); // 25%
  const sValuation   = Math.max(0, Math.min(100, Number(input.score_valuation ?? 75)));   // 20%
  const sLiquidity   = Math.max(0, Math.min(100, Number(input.score_liquidity ?? 75)));   // 15%
  const sCompliance  = Math.max(0, Math.min(100, Number(input.score_compliance ?? 80)));  // 15%
  const sExecution   = Math.max(0, Math.min(100, Number(input.score_execution ?? 75)));   // 15%
  const sSynergy     = Math.max(0, Math.min(100, Number(input.score_synergy ?? 75)));     // 10%

  const weightedScore = Number((
    sFundamental * 0.25 +
    sValuation * 0.20 +
    sLiquidity * 0.15 +
    sCompliance * 0.15 +
    sExecution * 0.15 +
    sSynergy * 0.10
  ).toFixed(2));

  // Hard Knockout Gates (Zero-Tolerance)
  const knockoutReasons: string[] = [];
  if (input.ko_illegal_or_unlicensed) knockoutReasons.push("VETO HUKUM: Aset/mitra/vendor tidak memiliki izin sah, melanggar regulasi, atau masuk daftar BLACKLIST.");
  if (input.ko_conflict_or_fraud) knockoutReasons.push("VETO INTEGRITAS: Terdeteksi benturan kepentingan (COI), indikasi suap/mark-up, atau temuan SLIK/fraud berat.");
  if (input.ko_negative_unit_econ) knockoutReasons.push("VETO EKONOMI: Unit economics / margin negatif tanpa jalur BEP atau rasio payback tidak masuk akal.");
  if (input.ko_breaches_ips_cap) knockoutReasons.push("VETO IPS/KAS: Melampaui batas konsentrasi max_weight_pct IPS atau menggerus kas darurat holding < 6 bulan.");
  if (input.ko_no_audit_or_custody) knockoutReasons.push("VETO KUSTODIAN/DD: Tidak ada bukti kepemilikan/appraisal/GRN/3-Way Match atau menolak audit.");

  const knockoutPassed = knockoutReasons.length === 0;
  const rewardToRisk = Number((expectedReturn / maxDownside).toFixed(2));
  const authority = resolveAuthority(ticketIdr, domain);

  let verdict = "DEFER_WATCHLIST";
  let verdictLabel = "TUNDA / WATCHLIST — Data belum cukup kuat";
  if (!knockoutPassed) {
    verdict = "HARD_VETO_REJECT";
    verdictLabel = "TOLAK MUTLAK (HARD VETO) — Gagal Knockout Gate, dilarang diproses!";
  } else if (weightedScore >= 85 && rewardToRisk >= 1.2) {
    verdict = "APPROVE_FAST_TRACK";
    verdictLabel = "LAYAK DISETUJUI (STRONG PASS) — Lanjut eksekusi dengan mitigasi standar";
  } else if (weightedScore >= 75) {
    verdict = "APPROVE_WITH_MITIGATION";
    verdictLabel = "SETUJU BERSYARAT — Wajib lengkapi mitigasi wajib & pencairan bertahap (tranche)";
  } else if (weightedScore >= 62) {
    verdict = "CONDITIONAL_IC_REVIEW";
    verdictLabel = "PERLU REVIEW KOMITE (WATCHLIST) — Perbaiki valuasi/jaminan sebelum diajukan ulang";
  } else {
    verdict = "REJECT_LOW_SCORE";
    verdictLabel = "TOLAK — Skor fundamental/kelayakan di bawah ambang minimum (< 62)";
  }

  const autoMitigations: string[] = [];
  if (ticketIdr > 50000000) autoMitigations.push("Terapkan pencairan bertahap (Tranche 30% / 30% / 40%) berbasis verifikasi milestone fisik/dokumen.");
  if (sLiquidity < 70) autoMitigations.push("Likuiditas rendah: wajib diskon valuasi (margin of safety >= 25%) + klausul exit/buyback tertulis.");
  if (sCompliance < 85) autoMitigations.push("Lengkapi seluruh dokumen legal/pajak/BPOM/Halal/NDA sebelum dana Rp 1 pun dicairkan.");
  if (maxDownside >= 20) autoMitigations.push("Risiko drawdown tinggi (>= 20%): pasang hard stop-loss & batasi ukuran posisi maksimal 5% ekuitas holding.");
  if (domain === "pemilihan_vendor") autoMitigations.push("Wajib PKS SLA + 3-Way Matching (PO-GRN-Invoice) + siapkan vendor cadangan 30% (Dual-Sourcing).");
  if (!autoMitigations.length) autoMitigations.push("Jalankan monitoring KPI bulanan, Four-Eyes approval, dan evaluasi ulang setiap kuartal.");

  const defaultKillSwitch = domain === "pemilihan_vendor"
    ? "Blokir PO & pindah ke vendor cadangan jika OTIF < 85% 2 bulan berturut atau gagal QC mutu."
    : domain === "capex_lokasi_aset"
    ? "Relokasi aset/keluar sewa jika transaksi < 60% BEP selama 3 bulan berturut."
    : `Aktifkan stop-loss / review darurat IC jika realisasi meleset > ${Math.min(25, Math.max(10, Math.round(maxDownside)))}% atau rugi kas 2 kuartal berturut.`;

  return {
    weighted_score: weightedScore,
    knockout_passed: knockoutPassed,
    knockout_reasons: knockoutReasons,
    reward_to_risk_ratio: rewardToRisk,
    recommended_verdict: verdict,
    verdict_label: verdictLabel,
    required_authority: authority,
    auto_mitigations: autoMitigations,
    default_kill_switch: defaultKillSwitch,
  };
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders(req) });
  const url = new URL(req.url);
  const path = url.pathname.replace(/^\/?(functions\/v1\/)?gio910-decision-engine\/?/, "/").replace(/\/+/g, "/");

  try {
    // 1. HEALTH
    if (req.method === "GET" && (path === "/health" || path === "/")) {
      const [fw, memos, mit, ks, hac, ascr] = await Promise.all([
        db.from("dec_screening_frameworks").select("id", { count: "exact", head: true }),
        db.from("dec_decision_memos").select("id", { count: "exact", head: true }),
        db.from("dec_mitigation_playbooks").select("id", { count: "exact", head: true }),
        db.from("dec_kill_switches").select("id", { count: "exact", head: true }),
        db.from("holding_asset_categories").select("code", { count: "exact", head: true }),
        db.from("asset_screenings").select("id", { count: "exact", head: true }),
      ]);
      return jsonResp(req, 200, {
        ok: true,
        service: "gio910-decision-engine",
        version: "8.7.0-universal-screening-ic-mitigation",
        counts: {
          screening_frameworks: fw.count || 0,
          decision_memos: memos.count || 0,
          mitigation_playbooks: mit.count || 0,
          kill_switches: ks.count || 0,
          holding_asset_categories: hac.count || 0,
          asset_screenings: ascr.count || 0,
        },
      });
    }

    // 2. FULL OVERVIEW (160 ASSETS + 8 RUBRICS + 10 MITIGATION PLAYBOOKS + 8 KILL-SWITCHES + MEMOS + DD)
    if (req.method === "GET" && path === "/overview") {
      const [fwRes, memosRes, mitRes, ksRes, hacRes, asRes, ddRes, policyRes] = await Promise.all([
        db.from("dec_screening_frameworks").select("*").order("framework_code"),
        db.from("dec_decision_memos").select("*").order("created_at", { ascending: false }).limit(50),
        db.from("dec_mitigation_playbooks").select("*").order("playbook_code"),
        db.from("dec_kill_switches").select("*").order("switch_code"),
        db.from("holding_asset_categories").select("code, symbol, name, asset_group, sub_group, asset_class, risk_tier, entity_code, ips_tier, is_blacklisted, blacklist_reason, max_weight_pct, hurdle_rate_pct, liquidity_bucket, valuation_method, ic_required_always").order("code"),
        db.from("asset_screenings").select("asset_code, total_score, negative_screen_passed, verdict, thesis_summary, key_risks, reviewed_at").order("asset_code"),
        db.from("deal_dd_items").select("id, workstream, item_title, is_mandatory, status").order("workstream").limit(40),
        db.from("configurations").select("value").eq("key", "HOLDING_DECISION_MITIGATION_POLICY_V870").maybeSingle(),
      ]);

      const scrMap = new Map<string, Record<string, unknown>>();
      for (const s of (asRes.data || [])) {
        scrMap.set(String(s.asset_code), s as Record<string, unknown>);
      }

      const assetsMerged = (hacRes.data || []).map((a: Record<string, unknown>) => {
        const sc = scrMap.get(String(a.code)) || {};
        return {
          ...a,
          total_score: sc.total_score ?? null,
          verdict: sc.verdict || (a.is_blacklisted ? "BLACKLISTED" : "UNSCREENED"),
          negative_screen_passed: sc.negative_screen_passed ?? !a.is_blacklisted,
          thesis_summary: sc.thesis_summary || null,
          key_risks: sc.key_risks || null,
        };
      });

      const verdictCounts: Record<string, number> = {};
      for (const a of assetsMerged) {
        const v = String(a.verdict || "UNKNOWN");
        verdictCounts[v] = (verdictCounts[v] || 0) + 1;
      }

      const ksRows = ksRes.data || [];
      return jsonResp(req, 200, {
        ok: true,
        policy: policyRes.data?.value || { version: "8.7.0" },
        summary: {
          assets_total: assetsMerged.length,
          verdict_counts: verdictCounts,
          frameworks_count: (fwRes.data || []).length,
          memos_count: (memosRes.data || []).length,
          mitigation_playbooks_count: (mitRes.data || []).length,
          kill_switches_total: ksRows.length,
          kill_switches_warning_or_red: ksRows.filter((k: Record<string, unknown>) => k.current_state !== "normal_green").length,
          dd_items_count: (ddRes.data || []).length,
        },
        frameworks: fwRes.data || [],
        decision_memos: memosRes.data || [],
        mitigation_playbooks: mitRes.data || [],
        kill_switches: ksRows,
        assets_universe: assetsMerged,
        dd_checklist: ddRes.data || [],
      });
    }

    // 3. UNIVERSAL SCREENING & DECISION EVALUATOR (PUBLIC INTERACTIVE SIMULATOR)
    if (req.method === "POST" && path === "/evaluate") {
      const b = await req.json();
      return jsonResp(req, 200, { ok: true, evaluation: evaluateDecision(b) });
    }

    // 4. HEAD-TO-HEAD VENDOR / DEAL / LOCATION BEAUTY CONTEST (UP TO 3 CANDIDATES)
    if (req.method === "POST" && path === "/compare-vendors") {
      const b = await req.json();
      const rawCandidates = Array.isArray(b.candidates) ? b.candidates : [];
      if (rawCandidates.length < 2) {
        return jsonResp(req, 400, { ok: false, error: "Minimal 2 kandidat pembanding wajib diisi (ideal 3 penawaran RFQ)." });
      }
      const validPrices = rawCandidates.map((c: Record<string, unknown>) => Number(c.price_idr || 0)).filter((p: number) => p > 0);
      const sortedPrices = [...validPrices].sort((x, y) => x - y);
      const medianPrice = sortedPrices.length ? sortedPrices[Math.floor(sortedPrices.length / 2)] : 0;
      const minPrice = sortedPrices.length ? sortedPrices[0] : 0;

      const ranked = rawCandidates.map((c: Record<string, unknown>, idx: number) => {
        const name = String(c.name || `Kandidat ${idx + 1}`).trim();
        const price = Math.max(0, Number(c.price_idr || 0));
        const quality = Math.max(0, Math.min(100, Number(c.quality_score ?? 75)));
        const otif = Math.max(0, Math.min(100, Number(c.otif_score ?? 75)));
        const legal = Math.max(0, Math.min(100, Number(c.legal_score ?? 80)));
        const fin = Math.max(0, Math.min(100, Number(c.financial_score ?? 75)));
        const hasCoi = Boolean(c.conflict_of_interest);
        const noLegal = Boolean(c.missing_legal_docs);

        // Price competitiveness score (lowest valid price = 100, scaled fairly)
        const priceScore = price > 0 && minPrice > 0 ? Math.min(100, Math.round((minPrice / price) * 100)) : 50;
        const warnings: string[] = [];
        let disqualified = false;

        if (hasCoi) {
          disqualified = true;
          warnings.push("DISKUALIFIKASI: Benturan kepentingan / indikasi suap!");
        }
        if (noLegal || legal < 60) {
          disqualified = true;
          warnings.push("DISKUALIFIKASI: Legalitas/NPWP/Halal tidak memenuhi ambang minimum (< 60)!");
        }
        if (medianPrice > 0 && price > 0 && price < medianPrice * 0.70) {
          warnings.push("WASPADA PREDATORY/ABNORMALLY LOW BID: Harga > 30% di bawah median pasar — wajib uji lab sampel & jaminan pelaksanaan!");
        }

        const totalScore = disqualified
          ? 0
          : Number((quality * 0.30 + otif * 0.25 + priceScore * 0.20 + legal * 0.15 + fin * 0.10).toFixed(2));

        return {
          name,
          price_idr: price,
          price_score: priceScore,
          quality_score: quality,
          otif_score: otif,
          legal_score: legal,
          financial_score: fin,
          disqualified,
          warnings,
          total_score: totalScore,
        };
      }).sort((a: { total_score: number }, b: { total_score: number }) => b.total_score - a.total_score);

      const winner = ranked.find((r: { disqualified: boolean; total_score: number }) => !r.disqualified && r.total_score >= 70) || null;
      const backup = ranked.filter((r: { disqualified: boolean; total_score: number }) => !r.disqualified && r.total_score >= 65)[1] || null;

      return jsonResp(req, 200, {
        ok: true,
        median_price_idr: medianPrice,
        ranked_candidates: ranked,
        recommended_primary: winner ? winner.name : "TIDAK ADA YANG LOLOS — Ulangi proses RFQ!",
        recommended_backup_dual_source: backup ? backup.name : "Belum ada cadangan layak — wajib cari vendor cadangan (30% alokasi).",
        audit_note: winner
          ? `Pemenang objektif: ${winner.name} (skor ${winner.total_score}/100). Terapkan 3-Way Matching & alokasi 70/30 bila bahan kritikal.`
          : "Seluruh kandidat gugur atau di bawah skor 70. Dilarang menerbitkan PO.",
      });
    }

    // 5. ADMIN: SAVE PERMANENT DECISION MEMO (WITH KNOCKOUT GUARD)
    if (req.method === "POST" && path === "/admin/memo") {
      const auth = await verifyAdminSession(req);
      if (!auth.ok) return jsonResp(req, 401, auth);
      const b = await req.json();
      const subject = String(b.subject_name || "").trim();
      if (!subject) return jsonResp(req, 400, { ok: false, error: "Nama aset / bisnis / vendor / proyek wajib diisi." });

      const ev = evaluateDecision(b);
      const code = String(b.memo_code || "").trim() || `IC-${new Date().getFullYear()}-${Date.now().toString().slice(-5)}`;
      const finalStatus = !ev.knockout_passed ? "vetoed_rejected" : "under_ic_review";

      const { data, error } = await db.from("dec_decision_memos").upsert({
        memo_code: code,
        domain: String(b.domain || "aset_investasi_publik"),
        framework_code: String(b.framework_code || "SCR-ASSET-PUB"),
        entity_code: String(b.entity_code || "ENT-HOLD"),
        subject_name: subject,
        ticket_size_idr: Math.max(0, Math.round(Number(b.ticket_size_idr || 0))),
        expected_return_pct: Number(b.expected_return_pct || 0),
        max_downside_pct: Number(b.max_downside_pct || 10),
        weighted_score: ev.weighted_score,
        knockout_passed: ev.knockout_passed,
        knockout_reasons: ev.knockout_reasons,
        recommended_verdict: ev.recommended_verdict,
        required_authority: ev.required_authority,
        thesis_summary: String(b.thesis_summary || "Tesis investasi / bisnis berdasarkan skrining objektif.").slice(0, 1000),
        premortem_failure_modes: String(b.premortem_failure_modes || "Skenario kegagalan utama telah dipetakan sebelum pencairan.").slice(0, 1000),
        mandatory_mitigations: String(b.mandatory_mitigations || ev.auto_mitigations.join(" | ")).slice(0, 1200),
        exit_kill_switch_rule: String(b.exit_kill_switch_rule || ev.default_kill_switch).slice(0, 600),
        final_status: finalStatus,
        decided_by: auth.user!.full_name || auth.user!.email,
      }, { onConflict: "memo_code" }).select("*").single();

      if (error) return jsonResp(req, 500, { ok: false, error: error.message });
      return jsonResp(req, 200, { ok: true, memo: data, evaluation: ev });
    }

    // 6. ADMIN: UPDATE DECISION MEMO OR KILL-SWITCH STATUS
    if (req.method === "POST" && path === "/admin/status-update") {
      const auth = await verifyAdminSession(req);
      if (!auth.ok) return jsonResp(req, 401, auth);
      const b = await req.json();
      const target = String(b.target || "");
      const code = String(b.code || "").trim();
      const status = String(b.status || "").trim();
      if (!code || !status) return jsonResp(req, 400, { ok: false, error: "Kode dan status wajib diisi." });

      if (target === "memo") {
        const { data, error } = await db.from("dec_decision_memos").update({
          final_status: status,
          decided_by: auth.user!.full_name || auth.user!.email,
        }).eq("memo_code", code).select("*").single();
        if (error) return jsonResp(req, 500, { ok: false, error: error.message });
        return jsonResp(req, 200, { ok: true, updated: data });
      }
      if (target === "killswitch") {
        const { data, error } = await db.from("dec_kill_switches").update({
          current_state: status,
          updated_at: new Date().toISOString(),
        }).eq("switch_code", code).select("*").single();
        if (error) return jsonResp(req, 500, { ok: false, error: error.message });
        return jsonResp(req, 200, { ok: true, updated: data });
      }
      return jsonResp(req, 400, { ok: false, error: "Target tidak dikenal." });
    }

    return jsonResp(req, 404, { ok: false, error: "Endpoint tidak ditemukan: " + path });
  } catch (err) {
    return jsonResp(req, 500, { ok: false, error: err instanceof Error ? err.message : String(err) });
  }
});
