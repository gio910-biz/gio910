// =============================================================================
// GIO910 Autopilot Delegation Engine: SOP Hidup, DoA/RACI, KPI & Rotasi/PIP
// Edge Function: gio910-autopilot v1.0.0 (Supabase dttclgkjfiwcovvqrckw)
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
    "X-GIO910-Autopilot": "v1.0.0-delegation",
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
    const fullPath = url.pathname.replace(/^\/functions\/v1/, "").replace(/^\/gio910-autopilot/, "").replace(/\/+$/, "") || "/";
    const method = req.method.toUpperCase();

    // 1. GET /health
    if (method === "GET" && (fullPath === "/health" || fullPath === "/")) {
      const [{ count: sCnt }, { count: dCnt }, { count: kCnt }, { count: cCnt }] = await Promise.all([
        db.from("ops_sops").select("id", { count: "exact", head: true }).eq("status", "active"),
        db.from("ops_doa_raci").select("id", { count: "exact", head: true }),
        db.from("ops_kpi_definitions").select("id", { count: "exact", head: true }),
        db.from("hr_performance_cases").select("id", { count: "exact", head: true }),
      ]);
      return jsonRes(req, {
        ok: true,
        service: "gio910-autopilot",
        version: "1.0.0-delegation",
        active_sops: sCnt || 0,
        doa_rules: dCnt || 0,
        kpi_definitions: kCnt || 0,
        performance_cases: cCnt || 0,
      });
    }

    // 2. GET /overview — Complete Autopilot Delegation Console Data + Exception Radar
    if (method === "GET" && fullPath === "/overview") {
      const [sopsRes, doaRes, kpiRes, casesRes, divRes, polRes, payNegRes, lowRevRes] = await Promise.all([
        db.from("ops_sops").select("*").order("sop_code"),
        db.from("ops_doa_raci").select("*").order("domain_code"),
        db.from("ops_kpi_definitions").select("*").order("division_code").order("kpi_code"),
        db.from("hr_performance_cases").select("*").order("updated_at", { ascending: false }).limit(100),
        db.from("recruitment_divisions").select("code, name, entity_code, cluster, quota_remaining, status, salary_band").eq("status", "open").gt("quota_remaining", 0).order("code"),
        db.from("configurations").select("value").eq("key", "AUTOPILOT_DELEGATION_POLICY").maybeSingle(),
        db.from("hr_payroll").select("id", { count: "exact", head: true }).lt("take_home_pay", 0),
        db.from("store_product_reviews").select("id", { count: "exact", head: true }).lte("rating", 3).is("seller_reply", null),
      ]);

      const sops = sopsRes.data || [];
      const doa = doaRes.data || [];
      const kpis = kpiRes.data || [];
      const cases = casesRes.data || [];
      const openDivs = divRes.data || [];

      const activeCases = cases.filter((c: Record<string, unknown>) => !["resolved_passed", "graceful_offboarding"].includes(String(c.stage)));
      const redCases = activeCases.filter((c: Record<string, unknown>) => c.traffic_light === "red").length;
      const negPayroll = payNegRes.count || 0;
      const unrepliedLowRev = lowRevRes.count || 0;

      const exceptions: Array<{ severity: string; domain: string; title: string; owner_grade: string; action: string }> = [];
      if (negPayroll > 0) {
        exceptions.push({
          severity: "red",
          domain: "Finance / Payroll (S3)",
          title: `${negPayroll} record anomali THP negatif ditemukan di hr_payroll`,
          owner_grade: "G5 (Head S3) & G6 (Audit)",
          action: "Jalankan SOP-FIN-01 & SOP-AUDIT-01 untuk rekonsiliasi & koreksi data payroll.",
        });
      }
      if (unrepliedLowRev > 0) {
        exceptions.push({
          severity: "yellow",
          domain: "PT Gerai (GERAI)",
          title: `${unrepliedLowRev} ulasan bintang 1–3 belum mendapat Balasan Resmi PT Gerai`,
          owner_grade: "G4 (Kepala Gerai)",
          action: "Jalankan SOP-GERAI-02 (SLA ≤ 6 jam).",
        });
      }
      if (redCases > 0) {
        exceptions.push({
          severity: "red",
          domain: "People & HR (S6)",
          title: `${redCases} kasus kinerja status MERAH memerlukan review Rotasi / PIP`,
          owner_grade: "G5 (Head S6)",
          action: "Jalankan SOP-HR-01: Diagnosa 4 Akar Masalah → Rotasi (/karir.html) atau PIP 30/60/90.",
        });
      }
      if (exceptions.length === 0) {
        exceptions.push({
          severity: "green",
          domain: "Seluruh 7 Entitas",
          title: "Radar Hijau — Tidak ada eskalasi kritis yang memerlukan intervensi Pemilik hari ini",
          owner_grade: "Autopilot (G4–G6)",
          action: "Pemilik cukup memantau digest mingguan.",
        });
      }

      return jsonRes(req, {
        ok: true,
        policy: polRes.data?.value || null,
        exception_radar: {
          red_count: exceptions.filter((e) => e.severity === "red").length,
          yellow_count: exceptions.filter((e) => e.severity === "yellow").length,
          active_sops: sops.filter((s: Record<string, unknown>) => s.status === "active").length,
          doa_domains: doa.length,
          kpi_count: kpis.length,
          active_perf_cases: activeCases.length,
          open_rotation_divisions_count: openDivs.length,
          items: exceptions,
        },
        sops,
        doa_raci: doa,
        kpis,
        performance_cases: cases,
        open_rotation_divisions: openDivs,
      });
    }

    // 3. POST /diagnose — Interactive 4-Root-Cause Diagnostic for Ineffective Employee
    if (method === "POST" && fullPath === "/diagnose") {
      const body = await req.json().catch(() => ({}));
      const kpiScore = Math.max(0, Math.min(100, Number(body.kpi_score_pct ?? 58)));
      const sopClear = Boolean(body.sop_clarity_ok ?? true);
      const aiToolReady = Boolean(body.tool_ai_ready ?? true);
      const integrityOk = Boolean(body.integrity_ok ?? true);
      const attitudeOk = Boolean(body.attitude_ok ?? true);
      const skillFitScore = Math.max(0, Math.min(100, Number(body.skill_fit_score ?? 48)));
      const currentDiv = String(body.current_division || "GERAI").toUpperCase();
      const strongTrait = String(body.observed_strength || "analitik").toLowerCase(); // analitik | operasional | keuangan | teknologi | komersial

      const { data: openDivs } = await db
        .from("recruitment_divisions")
        .select("code, name, entity_code, cluster, quota_remaining, salary_band")
        .eq("status", "open")
        .gt("quota_remaining", 0)
        .neq("code", currentDiv)
        .order("code");

      let rootCause = "skill_gap";
      let trafficLight = kpiScore >= 80 ? "green" : kpiScore >= 65 ? "yellow" : "red";
      let recommendedStage = "pip_30";
      let headline = "";
      let explanation = "";
      let karirRetest = false;
      let actionSteps: string[] = [];
      let pipTemplates: string[] = [];

      if (!integrityOk) {
        rootCause = "will_integrity";
        trafficLight = "red";
        recommendedStage = "graceful_offboarding";
        headline = "Akar Masalah #4: Pelanggaran Integritas / Etika (Zero Tolerance)";
        explanation = "Masalah bukan pada kemampuan atau divisi, melainkan integritas/kepatuhan. Wajib langsung melalui jalur audit independen (DOA-09) & sanksi tegas/pemisahan sesuai UU.";
        actionSteps = [
          "Bekukan akses sistem sensitif & eskalasi langsung ke Head Audit (G6) dan HR/Legal (G5).",
          "Dokumentasikan bukti objektif & Berita Acara Pemeriksaan (BAP).",
          "Terapkan sanksi SP3 / pemutusan hubungan kerja sesuai ketentuan hukum tanpa kompromi.",
        ];
      } else if (!sopClear || !aiToolReady) {
        rootCause = "system_sop";
        trafficLight = "yellow";
        recommendedStage = "diagnosed";
        headline = "Akar Masalah #1: Sistem, SOP, atau Alat Kerja Belum Jelas (Bukan Salah Pegawai!)";
        explanation = "Jangan menghukum atau merotasi pegawai sebelum SOP checklist, batas wewenang DoA, dan alat bantu AI tersedia dengan jelas.";
        actionSteps = [
          "Perbaiki/lengkapi SOP checklist langkah-per-langkah di Tab Autopilot ini terlebih dahulu (maks 7 hari).",
          "Pastikan akses alat AI Copilot & training penggunaan sistem sudah diberikan penuh oleh G4/G5.",
          "Evaluasi ulang KPI 30 hari setelah sistem diperbaiki sebelum membuka kasus PIP.",
        ];
      } else if (attitudeOk && skillFitScore < 60 && kpiScore < 70) {
        rootCause = "wrong_seat";
        trafficLight = "yellow";
        recommendedStage = "rotation_assessment";
        karirRetest = true;
        headline = "Akar Masalah #3: Right Person, Wrong Seat — Kandidat Ideal untuk Rotasi Internal!";
        explanation = "Pegawai berintegritas dan mau belajar, tetapi bakat utamanya tidak selaras dengan tuntutan teknis divisi saat ini. Alih-alih langsung PHK, arahkan ke Uji Penempatan Objektif & 6 Lab di /karir.html untuk menemukan kursi divisi yang tepat.";
        actionSteps = [
          "Arahkan pegawai mengikuti Ujian Kompetensi Objektif + Lab Simulasi di /karir.html (mode rotasi internal).",
          "Cocokkan hasil objektif dengan daftar divisi berkuota terbuka di bawah.",
          "Jika lulus: jalankan Rotasi/Mutasi Uji Coba 60–90 hari (penyesuaian Grade SUSU transparan).",
          "Jika gagal pada kursi baru setelah pembinaan → lanjut PIP terukur atau Graceful Offboarding.",
        ];
        pipTemplates = [
          "Menyelesaikan Asesmen Objektif 2-Tahap & Lab Simulasi /karir.html dalam 14 hari",
          "Mencapai skor kecocokan ≥ 75 pada divisi tujuan yang memiliki kuota terbuka",
          "Lulus masa percobaan rotasi 60 hari dengan capaian KPI divisi baru ≥ 80%",
        ];
      } else if (!attitudeOk) {
        rootCause = "will_integrity";
        trafficLight = "red";
        recommendedStage = "pip_30";
        headline = "Akar Masalah #4: Masalah Kedisiplinan / Komitmen (Will Gap) — Wajib PIP Ketat 30 Hari";
        explanation = "SOP jelas dan kemampuan memadai, namun eksekusi & disiplin konsisten rendah. Berikan peringatan tertulis + PIP 30 hari dengan 3 target terukur yang tidak bisa ditawar.";
        actionSteps = [
          "Terbitkan Coaching tertulis & buka PIP Tahap 1 (30 Hari) bersama atasan langsung (G4/G5) & HR (S6).",
          "Lakukan check-in mingguan terdokumentasi terhadap 3 target SMART.",
          "Jika 30 hari tidak menunjukkan perbaikan nyata → lanjut evaluasi akhir / Graceful Offboarding patuh UU.",
        ];
        pipTemplates = [
          "Kehadiran & ketepatan laporan harian 100% sesuai jadwal SOP selama 30 hari",
          "Menaikkan skor KPI utama divisi dari " + kpiScore + "% menjadi minimal 75% di Hari ke-30",
          "Nol pelanggaran SLA / eskalasi keterlambatan berulang",
        ];
      } else {
        rootCause = "skill_gap";
        trafficLight = kpiScore < 65 ? "red" : "yellow";
        recommendedStage = "pip_30";
        headline = "Akar Masalah #2: Kesenjangan Keterampilan (Skill Gap) — Coaching & PIP 30–60–90 Hari";
        explanation = "Pegawai berada di divisi yang tepat dan berintegritas, tetapi membutuhkan peningkatan keterampilan teknis/AI tertentu untuk mencapai standar KPI.";
        actionSteps = [
          "Tetapkan 3 target KPI SMART + sesi mentoring mingguan oleh Senior/Lead (G3/G4).",
          "Berikan pelatihan spesifik (AI Workflow, Akuntansi/PSAK, IPS, atau POS Ops) selama 30 hari pertama.",
          "Review objektif Hari ke-30, ke-60, & ke-90: Lulus → kembali jalur SUSU normal; Gagal → pertimbangkan rotasi atau Graceful Offboarding.",
        ];
        pipTemplates = [
          "Menyelesaikan modul pelatihan teknis & praktik SOP dengan skor evaluasi ≥ 80 di Hari ke-30",
          "Mencapai minimal 75% target KPI leading harian/mingguan di Hari ke-60",
          "Mencapai konsistensi KPI ≥ 85% tanpa supervisi ketat di Hari ke-90",
        ];
      }

      // Match open rotation divisions by observed strength
      const traitMap: Record<string, string[]> = {
        analitik: ["D1", "D2", "D3", "D4", "D5", "S2", "S10"],
        keuangan: ["S3", "D1", "D11", "S4"],
        operasional: ["GERAI", "S4", "S12", "D8", "D9"],
        teknologi: ["S7", "S10", "D5", "D6"],
        komersial: ["S11", "S8", "GERAI", "D6", "D12"],
      };
      const preferredCodes = traitMap[strongTrait] || [];
      const rotationMatches = (openDivs || [])
        .sort((a: Record<string, unknown>, b: Record<string, unknown>) => {
          const ah = preferredCodes.includes(String(a.code)) ? 1 : 0;
          const bh = preferredCodes.includes(String(b.code)) ? 1 : 0;
          return bh - ah;
        })
        .slice(0, 4);

      return jsonRes(req, {
        ok: true,
        diagnosis: {
          root_cause: rootCause,
          traffic_light: trafficLight,
          recommended_stage: recommendedStage,
          karir_retest_required: karirRetest,
          headline,
          explanation,
          action_steps: actionSteps,
          pip_target_templates: pipTemplates,
          rotation_matches: rotationMatches,
        },
      });
    }

    // 4. POST /admin/sop — Create or Update Living SOP (Pemilik / Manajemen SSO)
    if (method === "POST" && fullPath === "/admin/sop") {
      const session = await resolveSession(req);
      if (!session || !session.isAdmin) {
        return jsonRes(req, { ok: false, error: "Hanya Pemilik / Manajemen SSO yang dapat menambah/mengubah SOP." }, 403);
      }
      const b = await req.json().catch(() => ({}));
      const sopCode = String(b.sop_code || "").trim().toUpperCase();
      const title = String(b.title || "").trim();
      const divisionCode = String(b.division_code || "GERAI").trim().toUpperCase();
      if (!sopCode || title.length < 5) {
        return jsonRes(req, { ok: false, error: "sop_code dan judul SOP (min 5 karakter) wajib diisi." }, 400);
      }

      const rawSteps = Array.isArray(b.checklist_steps)
        ? b.checklist_steps
        : String(b.checklist_text || "").split("\n").map((line: string) => line.trim()).filter(Boolean).map((step: string) => ({
            step,
            actor: String(b.owner_grade || "G2"),
            sla_mins: 60,
          }));

      const { data, error } = await db
        .from("ops_sops")
        .upsert({
          sop_code: sopCode,
          division_code: divisionCode,
          entity_code: String(b.entity_code || "ENT-HOLD"),
          title,
          version: String(b.version || "v1.0"),
          frequency: ["harian", "mingguan", "bulanan", "insidental"].includes(String(b.frequency)) ? String(b.frequency) : "harian",
          owner_grade: String(b.owner_grade || "G4"),
          ai_copilot_role: String(b.ai_copilot_role || "AI membantu verifikasi checklist & pemantauan SLA."),
          checklist_steps: rawSteps,
          escalation_trigger: String(b.escalation_trigger || "Eskalasi otomatis ke atasan langsung bila melewati batas SLA."),
          status: "active",
          last_reviewed_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        }, { onConflict: "sop_code" })
        .select("*")
        .single();

      if (error) return jsonRes(req, { ok: false, error: error.message }, 500);
      return jsonRes(req, { ok: true, sop: data, updated_by: session.user.name });
    }

    // 5. POST /admin/case — Create Performance / Rotation / PIP Case (Pemilik / Manajemen SSO)
    if (method === "POST" && fullPath === "/admin/case") {
      const session = await resolveSession(req);
      if (!session || !session.isAdmin) {
        return jsonRes(req, { ok: false, error: "Hanya Pemilik / Manajemen SSO yang dapat mencatat kasus Evaluasi/Rotasi/PIP." }, 403);
      }
      const b = await req.json().catch(() => ({}));
      const empName = String(b.employee_name || "").trim();
      const empCode = String(b.employee_code || "").trim().toUpperCase();
      if (empName.length < 2 || !empCode) {
        return jsonRes(req, { ok: false, error: "Kode SDM dan Nama Pegawai wajib diisi." }, 400);
      }
      const caseNo = "PERF-" + new Date().toISOString().slice(0, 10).replace(/-/g, "") + "-" + Math.random().toString(36).slice(2, 6).toUpperCase();
      const kpiScore = Math.max(0, Math.min(100, Number(b.kpi_score_pct ?? 55)));
      const targets = Array.isArray(b.pip_targets)
        ? b.pip_targets
        : String(b.pip_targets_text || "").split("\n").map((s: string) => s.trim()).filter(Boolean);

      const { data, error } = await db
        .from("hr_performance_cases")
        .insert({
          case_no: caseNo,
          employee_code: empCode,
          employee_name: empName,
          current_division: String(b.current_division || "GERAI").toUpperCase(),
          current_grade: String(b.current_grade || "G2").toUpperCase(),
          period_label: String(b.period_label || new Date().toISOString().slice(0, 7)),
          kpi_score_pct: kpiScore,
          traffic_light: kpiScore >= 80 ? "green" : kpiScore >= 65 ? "yellow" : "red",
          root_cause: String(b.root_cause || "pending"),
          stage: String(b.stage || "diagnosed"),
          recommended_division: b.recommended_division ? String(b.recommended_division).toUpperCase() : null,
          karir_retest_required: Boolean(b.karir_retest_required),
          pip_targets: targets,
          mentor_grade: String(b.mentor_grade || "G4"),
          owner_notes: String(b.owner_notes || "").trim() || null,
          created_by: `${session.user.name} (${session.role})`,
        })
        .select("*")
        .single();

      if (error) return jsonRes(req, { ok: false, error: error.message }, 500);
      return jsonRes(req, { ok: true, perf_case: data });
    }

    // 6. POST /admin/case/advance — Advance Stage & Append Check-in Note
    if (method === "POST" && fullPath === "/admin/case/advance") {
      const session = await resolveSession(req);
      if (!session || !session.isAdmin) {
        return jsonRes(req, { ok: false, error: "Hanya Pemilik / Manajemen SSO yang dapat memperbarui status kasus PIP/Rotasi." }, 403);
      }
      const b = await req.json().catch(() => ({}));
      const id = String(b.id || "").trim();
      const stage = String(b.stage || "").trim();
      const note = String(b.note || "").trim();
      if (!id || !stage) return jsonRes(req, { ok: false, error: "id dan stage wajib diisi." }, 400);

      const { data: existing } = await db.from("hr_performance_cases").select("checkins").eq("id", id).maybeSingle();
      const prevCheckins = Array.isArray(existing?.checkins) ? existing.checkins : [];
      const nextCheckins = note
        ? [...prevCheckins, { at: new Date().toISOString(), by: session.user.name, stage, note }]
        : prevCheckins;

      const patch: Record<string, unknown> = {
        stage,
        checkins: nextCheckins,
        updated_at: new Date().toISOString(),
      };
      if (stage === "resolved_passed") patch.traffic_light = "green";

      const { data, error } = await db.from("hr_performance_cases").update(patch).eq("id", id).select("*").single();
      if (error) return jsonRes(req, { ok: false, error: error.message }, 500);
      return jsonRes(req, { ok: true, perf_case: data });
    }

    return jsonRes(req, { ok: false, error: `Endpoint ${method} ${fullPath} tidak ditemukan.` }, 404);
  } catch (err) {
    console.error("gio910-autopilot error:", err);
    return jsonRes(req, { ok: false, error: err instanceof Error ? err.message : String(err) }, 500);
  }
});
