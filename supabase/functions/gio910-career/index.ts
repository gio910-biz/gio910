// =============================================================================
// GIO910 Unified Gated Recruitment & 6-Cluster Lab Engine (gio910-career v3.0.0)
// Deployed on Supabase project dttclgkjfiwcovvqrckw
//
// Complete Zero-Trust Sequential Architecture:
//   Step 1 — Pre-Qualification & Background Screening Gate (MANDATORY):
//            Identity/e-KYC + SLIK OJK Credit Score & DSR + Legal/SKCK/Regulatory +
//            Social Media Digital Reputation + UU PDP Consent.
//            HARD-LOCKS Stage 1, Stage 2, and all 6 Labs until qualified/HR-approved!
//   Step 2 — Blind Multi-Domain Competency Test (33 randomized Qs, 35m timer, 3 Integrity Knockouts):
//            Zero division shopping, zero self-selection. Position & division are ONLY
//            assigned and revealed AFTER passing Step 2!
//   Step 3A — Deep Specialist Exam (10 randomized Qs, 20m timer, critical penalties)
//   Step 3B — Interactive Work-Sample Lab for ALL 6 clusters (100% server-graded):
//             trading_sim | finance_sim | risk_sim | tech_sim | commercial_sim | ops_sim
//   Step 4 — Unified Composite Scorecard & HR Admin Verification Console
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

const CLUSTERS = [
  "investment_trading",
  "finance_tax",
  "risk_audit_legal",
  "tech_data_ai",
  "commercial_gerai",
  "people_ops_ga",
] as const;

const CLUSTER_LABEL: Record<string, string> = {
  investment_trading: "Investasi & Trading",
  finance_tax: "Keuangan, Akuntansi & Pajak",
  risk_audit_legal: "Risiko, Kepatuhan, Audit & Legal",
  tech_data_ai: "Teknologi, Data, Keamanan & AI",
  commercial_gerai: "Komersial, Omnichannel & Gerai",
  people_ops_ga: "Operasional, SDM & General Affairs",
};

const TRACK_META: Record<string, { title: string; subtitle: string; cluster: string }> = {
  trading_sim: {
    title: "Live Candlestick Trading Simulator (Rp 100 Juta Virtual)",
    subtitle: "Eksekusi order pasar saham/FX/komoditas dengan kepatuhan IPS (Stop-Loss ≤ 2%/trade, Max Drawdown ≤ 10%, min 3 trade selesai).",
    cluster: "investment_trading",
  },
  finance_sim: {
    title: "Finance, PSAK 71 ECL, NAV-GL & Tax Audit Workbench",
    subtitle: "Rekonsiliasi selisih NAV vs Buku Besar (GL), perhitungan cadangan kerugian kredit PSAK 71, dan audit PPN/PPh Korporasi.",
    cluster: "finance_tax",
  },
  risk_sim: {
    title: "Risk IPS Breach, AML/APU-PPT & Legal Redline Workbench",
    subtitle: "Audit pelanggaran limit IPS portofolio, triase transaksi mencurigakan (LTKM PPATK), dan mitigasi klausul kontrak berisiko tinggi.",
    cluster: "risk_audit_legal",
  },
  tech_sim: {
    title: "PostgreSQL RLS Security, Log Forensics & AI Pipeline Workbench",
    subtitle: "Audit celah keamanan SQL/RLS & API, forensik insiden log produksi, dan kalkulasi SLA arsitektur agen kuantitatif.",
    cluster: "tech_data_ai",
  },
  commercial_sim: {
    title: "Unit Economics, Affiliate Fraud & Omnichannel Budget Workbench",
    subtitle: "Kalkulasi Contribution Margin / Break-Even ROAS / LTV:CAC, audit kecurangan affiliate 2-arah, dan optimasi budget Rp 100 Juta.",
    cluster: "commercial_gerai",
  },
  ops_sim: {
    title: "3-Way Match Procurement, T+2 Settlement & HR Policy Workbench",
    subtitle: "Audit 3-Way Match (PO vs BAST vs Invoice), resolusi prioritas gagal settlement T+2, dan verifikasi plafon kredit potong gaji SDM.",
    cluster: "people_ops_ga",
  },
};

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
    "X-GIO910-Career": "gio910-career-v3.0.0-gated-unified-6labs",
    "X-Content-Type-Options": "nosniff",
  };
}

function jsonRes(req: Request, data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), { status, headers: corsHeaders(req) });
}

function cryptoShuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  const rand = new Uint32Array(copy.length);
  crypto.getRandomValues(rand);
  for (let i = copy.length - 1; i > 0; i--) {
    const j = rand[i] % (i + 1);
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

function randCode(prefix: string): string {
  const d = new Date(Date.now() + 7 * 3600 * 1000);
  const ym = `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
  return `${prefix}-${ym}-${crypto.randomUUID().replace(/-/g, "").slice(0, 6).toUpperCase()}`;
}

async function sha256Hex(text: string): Promise<string> {
  const data = new TextEncoder().encode(text);
  const buf = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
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
    .select("id, email, name, role, entity_code, is_active")
    .eq("id", sess.user_id)
    .maybeSingle();
  if (!user || !user.is_active) return null;
  const role = String(user.role || "Staf");
  const isOwner = role === "Pemilik";
  const isAdmin = isOwner || role === "Manajemen";
  return { session: sess, user, role, isOwner, isAdmin };
}

async function getPolicy() {
  const { data } = await db
    .from("configurations")
    .select("value")
    .eq("key", "RECRUITMENT_POLICY")
    .maybeSingle();
  const v = (data?.value && typeof data.value === "object") ? (data.value as Record<string, unknown>) : {};
  return {
    version: "3.0.0-gated-unified-6labs",
    pre_screening_required: v.pre_screening_required !== false,
    screening_approval_mode: String(v.screening_approval_mode || "auto_plus_flag_review"), // auto_plus_flag_review | manual_hr_gate_only
    screening_min_score: Number(v.screening_min_score || 75),
    screening_auto_unlock_min_score: Number(v.screening_auto_unlock_min_score || 80),
    screening_max_slik_auto_unlock: Number(v.screening_max_slik_auto_unlock || 1),
    screening_max_dti_auto_unlock: Number(v.screening_max_dti_auto_unlock || 35),
    screening_min_social_profiles: Number(v.screening_min_social_profiles || 2),
    placement_mode: "strict_blind_competency",
    routing_mode: String(v.routing_mode || "auto_route_plus_waitlist"),
    allow_applicant_self_selection: false,
    stage1_per_cluster_count: Number(v.stage1_per_cluster_count || 5),
    stage1_knockout_count: Number(v.stage1_knockout_count || 3),
    stage1_time_limit_min: Number(v.stage1_time_limit_min || 35),
    stage1_pass_score: Number(v.stage1_pass_score || 72),
    stage1_min_overall_score: Number(v.stage1_min_overall_score || 55),
    stage2_question_count: Number(v.stage2_question_count || 10),
    stage2_time_limit_min: Number(v.stage2_time_limit_min || 20),
    stage2_pass_score: Number(v.stage2_pass_score || 75),
    lab_time_limit_sec: Number(v.lab_time_limit_sec || 1500),
    lab_passing_score: Number(v.lab_passing_score || 70),
    trading_sim_min_trades: Number(v.trading_sim_min_trades || 3),
    trading_sim_max_drawdown_pct: Number(v.trading_sim_max_drawdown_pct || 10),
    trading_sim_starting_capital_idr: Number(v.trading_sim_starting_capital_idr || 100000000),
    all_6_labs_enabled: true,
  };
}

// =============================================================================
// STEP 1: PRE-QUALIFICATION & BACKGROUND SCREENING EVALUATOR
// =============================================================================
const SOCIAL_RED_FLAG_KEYWORDS = [
  "slot", "gacor", "judol", "togel", "casino", "maxwin", "zeus88", "betting",
  "pinjol", "gestun", "joki", "carding", "scam", "ponzi", "binary", "hacked",
  "phishing", "jualakun", "akunbodong", "doxing", "bocor", "sara",
];

function cleanHandleOrUrl(raw: unknown): string {
  return String(raw || "").trim().slice(0, 220);
}

function isPlausibleSocialLink(kind: string, val: string): boolean {
  if (!val) return false;
  const v = val.toLowerCase();
  if (kind === "linkedin") return v.includes("linkedin.com/in/") || /^@?[a-z0-9._-]{3,80}$/.test(v);
  if (kind === "github") return v.includes("github.com/") || v.startsWith("https://") || v.startsWith("http://");
  return v.startsWith("https://") || v.startsWith("http://") || /^@?[a-z0-9._-]{3,50}$/.test(v);
}

function evaluatePreScreening(input: Record<string, unknown>, policy: Awaited<ReturnType<typeof getPolicy>>) {
  const redFlags: string[] = [];
  const yellowFlags: string[] = [];

  // 1. Identity & Baseline Qualification (Max 25 pts)
  const fullName = String(input.full_name || "").trim();
  const email = String(input.email || "").trim().toLowerCase();
  const phone = String(input.phone || "").trim();
  const nikRaw = String(input.nik || "").replace(/\D/g, "");
  const birthYear = Number(input.birth_year || 0);
  const currentYear = new Date().getUTCFullYear();
  const age = birthYear > 1900 ? currentYear - birthYear : 0;
  const city = String(input.city || "").trim();
  const educationLevel = String(input.education_level || "").trim();
  const yearsExp = Math.max(0, Math.min(50, Number(input.years_experience || 0)));

  let identityScore = 0;
  if (fullName.length >= 3) identityScore += 5;
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) identityScore += 4;
  if (phone.replace(/\D/g, "").length >= 9) identityScore += 3;
  if (nikRaw.length === 16) {
    identityScore += 6;
  } else {
    redFlags.push("NIK 16 digit tidak valid / tidak lengkap (wajib untuk verifikasi e-KYC & SLIK OJK).");
  }
  if (age >= 18 && age <= 60) {
    identityScore += 4;
  } else if (age < 18) {
    redFlags.push("Usia belum memenuhi batas minimum ketenagakerjaan (≥ 18 tahun).");
  } else {
    yellowFlags.push("Usia di atas 60 tahun — memerlukan persetujuan khusus Manajemen/Komite.");
    identityScore += 2;
  }
  if (["D3", "S1", "S2", "S3"].includes(educationLevel.toUpperCase())) identityScore += 3;
  else if (educationLevel) identityScore += 1;

  // 2. Credit Score & SLIK OJK Collectibility (Max 30 pts)
  const slikCol = Math.max(1, Math.min(5, Number(input.slik_collectibility || 1)));
  const creditScoreEst = Number(input.credit_score_est || 0) || null;
  const dtiPct = Math.max(0, Math.min(100, Number(input.debt_to_income_pct || 0)));
  const hasActiveDefault = Boolean(input.has_active_default);
  const hasBankruptcy = Boolean(input.has_bankruptcy_history);
  const slikProofRef = String(input.slik_proof_ref || "").trim().slice(0, 260);

  let creditScore = 30;
  if (slikCol >= 3) {
    creditScore = 0;
    redFlags.push(`Kolektibilitas SLIK OJK Kol-${slikCol} (Kurang Lancar/Diragukan/Macet) — otomatis gugur standar integritas keuangan PT GIO910.`);
  } else if (slikCol === 2) {
    creditScore -= 14;
    yellowFlags.push("Kolektibilitas SLIK OJK Kol-2 (Dalam Perhatian Khusus) — wajib verifikasi manual & surat keterangan pelunasan oleh HR/Compliance.");
  }
  if (hasActiveDefault) {
    creditScore = 0;
    redFlags.push("Memiliki tunggakan gagal bayar aktif (pinjol/kartu kredit/pembiayaan) — gagal prasyarat finansial.");
  }
  if (hasBankruptcy) {
    creditScore = 0;
    redFlags.push("Memiliki riwayat pailit / PKPU aktif atau tidak terselesaikan.");
  }
  if (dtiPct > 50) {
    creditScore = Math.max(0, creditScore - 18);
    redFlags.push(`Rasio utang terhadap pendapatan (DSR) ${dtiPct}% melebihi batas risiko maksimal 50%.`);
  } else if (dtiPct > policy.screening_max_dti_auto_unlock) {
    creditScore = Math.max(0, creditScore - 8);
    yellowFlags.push(`Rasio utang (DSR) ${dtiPct}% berada di zona perhatian (> ${policy.screening_max_dti_auto_unlock}%) — perlu review HR.`);
  }
  if (creditScoreEst !== null && creditScoreEst > 0 && creditScoreEst < 600 && creditScoreEst > 100) {
    creditScore = Math.max(0, creditScore - 10);
    yellowFlags.push(`Estimasi skor kredit (${creditScoreEst}) di bawah ambang ideal (≥ 650).`);
  }
  if (!slikProofRef) {
    creditScore = Math.max(0, creditScore - 2);
  }

  // 3. Legal, SKCK & Regulatory Compliance (Max 25 pts)
  const hasValidSkck = input.has_valid_skck !== false;
  const hasCriminal = Boolean(input.has_criminal_record);
  const hasFraudAml = Boolean(input.has_fraud_or_aml_history);
  const hasRegSanction = Boolean(input.has_regulator_sanction);
  const hasJudol = Boolean(input.has_online_gambling_history);
  const hasConflict = Boolean(input.has_conflict_of_interest);
  const conflictNotes = String(input.conflict_notes || "").trim().slice(0, 400);
  const isPep = Boolean(input.is_pep);

  let legalScore = 25;
  if (hasCriminal) {
    legalScore = 0;
    redFlags.push("Terdapat catatan tindak pidana / proses hukum pidana — tidak memenuhi kualifikasi.");
  }
  if (hasFraudAml) {
    legalScore = 0;
    redFlags.push("Riwayat pelanggaran fraud, penggelapan, atau APU-PPT/TPPU — diskualifikasi permanen.");
  }
  if (hasRegSanction) {
    legalScore = 0;
    redFlags.push("Tercatat sanksi / daftar hitam regulator (OJK, BI, Bappebti, PPATK, atau bursa).");
  }
  if (hasJudol) {
    legalScore = 0;
    redFlags.push("Riwayat keterlibatan judi online / skema ilegal — kebijakan Zero-Tolerance PT GIO910.");
  }
  if (!hasValidSkck) {
    legalScore = Math.max(0, legalScore - 10);
    yellowFlags.push("Belum memiliki SKCK aktif — wajib melampirkan SKCK valid sebelum penawaran kerja & review HR.");
  }
  if (hasConflict) {
    legalScore = Math.max(0, legalScore - 6);
    yellowFlags.push(`Deklarasi potensi konflik kepentingan${conflictNotes ? ` (${conflictNotes})` : ""} — wajib clearance Compliance.`);
  }
  if (isPep) {
    legalScore = Math.max(0, legalScore - 4);
    yellowFlags.push("Status Politically Exposed Person (PEP) — memerlukan Enhanced Due Diligence (EDD) oleh Compliance.");
  }

  // 4. Social Media Footprint & Digital Reputation (Max 20 pts)
  const linkedinUrl = cleanHandleOrUrl(input.linkedin_url);
  const igHandle = cleanHandleOrUrl(input.instagram_handle);
  const xHandle = cleanHandleOrUrl(input.twitter_handle);
  const tiktokHandle = cleanHandleOrUrl(input.tiktok_handle);
  const githubUrl = cleanHandleOrUrl(input.github_or_portfolio_url);
  const socialCleanDeclared = input.social_media_clean_declared === true;

  const providedProfiles: Array<[string, string]> = [];
  if (linkedinUrl && isPlausibleSocialLink("linkedin", linkedinUrl)) providedProfiles.push(["linkedin", linkedinUrl]);
  if (igHandle && isPlausibleSocialLink("instagram", igHandle)) providedProfiles.push(["instagram", igHandle]);
  if (xHandle && isPlausibleSocialLink("twitter", xHandle)) providedProfiles.push(["twitter", xHandle]);
  if (tiktokHandle && isPlausibleSocialLink("tiktok", tiktokHandle)) providedProfiles.push(["tiktok", tiktokHandle]);
  if (githubUrl && isPlausibleSocialLink("github", githubUrl)) providedProfiles.push(["github", githubUrl]);

  const combinedSocialText = [linkedinUrl, igHandle, xHandle, tiktokHandle, githubUrl, conflictNotes].join(" ").toLowerCase();
  const matchedBadWords = SOCIAL_RED_FLAG_KEYWORDS.filter((kw) => combinedSocialText.includes(kw));

  let socialScore = 0;
  if (!socialCleanDeclared) {
    redFlags.push("Pelamar tidak menyetujui/tidak memenuhi standar kebersihan rekam jejak digital & media sosial.");
  } else if (matchedBadWords.length > 0) {
    redFlags.push(`Terdeteksi indikasi kata kunci terlarang pada profil digital/deklarasi (${matchedBadWords.slice(0, 3).join(", ")}).`);
  } else {
    socialScore += 10; // clean declaration baseline
    if (linkedinUrl && isPlausibleSocialLink("linkedin", linkedinUrl)) socialScore += 5;
    if (providedProfiles.length >= 2) socialScore += 5;
    else if (providedProfiles.length === 1) {
      socialScore += 2;
      yellowFlags.push("Hanya mencantumkan 1 profil media sosial aktif — dianjurkan minimal 2 profil untuk verifikasi OSINT otomatis.");
    } else {
      redFlags.push("Wajib mencantumkan minimal 1 profil media sosial/profesional aktif (LinkedIn/IG/X/GitHub) untuk verifikasi rekam jejak digital.");
    }
  }

  // 5. PDP & Background Check Consent (Mandatory Gate)
  const pdpConsent = input.pdp_consent_accepted === true;
  const bgConsent = input.background_check_consent === true;
  if (!pdpConsent || !bgConsent) {
    redFlags.push("Persetujuan pemeriksaan latar belakang (SLIK OJK, SKCK, Media Sosial) & UU PDP No. 27/2022 wajib disetujui.");
  }

  const totalScore = Math.max(0, Math.min(100, identityScore + creditScore + legalScore + socialScore));

  let screeningStatus: "rejected" | "pending_hr_review" | "auto_qualified" = "pending_hr_review";
  let riskTier: "disqualified" | "high" | "medium" | "low" = "medium";
  let quizUnlocked = false;

  if (redFlags.length > 0 || totalScore < policy.screening_min_score) {
    screeningStatus = "rejected";
    riskTier = "disqualified";
    quizUnlocked = false;
  } else if (policy.screening_approval_mode === "manual_hr_gate_only") {
    screeningStatus = "pending_hr_review";
    riskTier = yellowFlags.length > 0 ? "medium" : "low";
    quizUnlocked = false;
  } else if (
    yellowFlags.length === 0 &&
    totalScore >= policy.screening_auto_unlock_min_score &&
    slikCol <= policy.screening_max_slik_auto_unlock &&
    dtiPct <= policy.screening_max_dti_auto_unlock &&
    providedProfiles.length >= policy.screening_min_social_profiles
  ) {
    screeningStatus = "auto_qualified";
    riskTier = "low";
    quizUnlocked = true;
  } else {
    screeningStatus = "pending_hr_review";
    riskTier = yellowFlags.length >= 2 ? "high" : "medium";
    quizUnlocked = false;
  }

  return {
    fullName,
    email,
    phone,
    nikRaw,
    nikLast4: nikRaw.length >= 4 ? nikRaw.slice(-4) : "",
    birthYear,
    city,
    educationLevel,
    yearsExp,
    linkedinUrl,
    igHandle,
    xHandle,
    tiktokHandle,
    githubUrl,
    slikCol,
    creditScoreEst,
    dtiPct,
    hasActiveDefault,
    hasBankruptcy,
    slikProofRef,
    hasValidSkck,
    hasCriminal,
    hasFraudAml,
    hasRegSanction,
    hasJudol,
    hasConflict,
    conflictNotes,
    isPep,
    socialProfilesCount: providedProfiles.length,
    socialCleanDeclared,
    pdpConsent,
    bgConsent,
    identityScore,
    creditScore,
    legalScore,
    socialScore,
    totalScore,
    riskTier,
    screeningStatus,
    quizUnlocked,
    redFlags,
    yellowFlags,
  };
}

// =============================================================================
// STAGE 1 & 2 MCQ HELPERS
// =============================================================================
interface RawOption {
  id: string;
  label: string;
  is_correct?: boolean;
  is_catastrophic?: boolean;
}

interface RawQuestion {
  id: string;
  stage: number;
  track: string;
  dimension: string | null;
  category: string;
  prompt: string;
  options: RawOption[];
  explanation: string | null;
  points: number;
  difficulty: string;
  is_knockout: boolean;
  critical_penalty: number;
  time_limit_sec: number;
}

function sanitizeQuestionsForExam(questions: RawQuestion[], isBlindStage1: boolean) {
  const optionOrderMap: Record<string, Record<string, string>> = {};
  const letters = ["A", "B", "C", "D", "E"];
  const publicQuestions = questions.map((q, idx) => {
    const shuffledOpts = cryptoShuffle(Array.isArray(q.options) ? q.options : []);
    const mapping: Record<string, string> = {};
    const safeOpts = shuffledOpts.map((o, oi) => {
      const displayId = letters[oi] || String(oi + 1);
      mapping[displayId] = String(o.id);
      return { id: displayId, label: String(o.label || "") };
    });
    optionOrderMap[q.id] = mapping;
    return {
      id: q.id,
      number: idx + 1,
      category: isBlindStage1 ? `Asesmen Kompetensi #${idx + 1}` : q.category,
      prompt: q.prompt,
      points: q.points,
      difficulty: isBlindStage1 ? "terstandar" : q.difficulty,
      options: safeOpts,
    };
  });
  return { publicQuestions, optionOrderMap };
}

function recommendGrade(clusterScore: number, overallScore: number): string {
  if (clusterScore >= 90 && overallScore >= 75) return "Senior / Lead Specialist";
  if (clusterScore >= 80 && overallScore >= 65) return "Associate / Mid-Level";
  if (clusterScore >= 72) return "Junior Specialist";
  return "Belum Memenuhi Standar";
}

function evaluateAntiCheat(
  durationSec: number,
  expectedMinSec: number,
  limitSec: number,
  telemetry: { tab_switches?: number; copy_events?: number; paste_events?: number }
) {
  const tabs = Number(telemetry?.tab_switches || 0);
  const copies = Number(telemetry?.copy_events || 0);
  const pastes = Number(telemetry?.paste_events || 0);
  const flags: string[] = [];
  if (tabs >= 5) flags.push(`high_tab_switching:${tabs}`);
  else if (tabs >= 3) flags.push(`moderate_tab_switching:${tabs}`);
  if (copies >= 2) flags.push(`copy_attempt:${copies}`);
  if (pastes >= 2) flags.push(`paste_attempt:${pastes}`);
  if (durationSec < expectedMinSec) flags.push(`suspiciously_fast:${durationSec}s`);
  if (durationSec > limitSec + 90) flags.push(`overtime_submission:${durationSec}s`);
  const risk_level =
    tabs >= 6 || copies >= 3 || durationSec < Math.floor(expectedMinSec * 0.5)
      ? "HIGH"
      : flags.length > 0
      ? "MEDIUM"
      : "LOW";
  return { duration_sec: durationSec, tab_switches: tabs, copy_events: copies, paste_events: pastes, flags, risk_level };
}

// =============================================================================
// STAGE 3B: ALL 6 INTERACTIVE WORK-SAMPLE LABS (SERVER-SIDE SCENARIOS & GRADING)
// =============================================================================
interface LabFieldDef {
  key: string;
  label: string;
  type: "number" | "select";
  unit?: string;
  placeholder?: string;
  options?: Array<{ value: string; label: string }>;
  weight: number;
  // Server-only answer key (stripped before sending to client!)
  answerNum?: number;
  tolerancePct?: number;
  answerExact?: string;
  criticalPenalty?: number;
  explanation: string;
}

interface LabTaskDef {
  id: string;
  title: string;
  brief: string;
  tableHeaders?: string[];
  tableRows?: string[][];
  fields: LabFieldDef[];
}

interface LabScenarioDef {
  track: string;
  title: string;
  subtitle: string;
  time_limit_sec: number;
  tasks: LabTaskDef[];
}

const LAB_SCENARIOS: Record<string, LabScenarioDef> = {
  finance_sim: {
    track: "finance_sim",
    title: "Lab Praktik Keuangan: Rekonsiliasi NAV-GL, ECL PSAK 71 & Audit Pajak Korporasi",
    subtitle: "Kerjakan 3 lembar kerja akuntansi & pajak nyata PT GIO910 Holding secara presisi. Seluruh kalkulasi dinilai otomatis di server.",
    time_limit_sec: 1500,
    tasks: [
      {
        id: "fin_nav",
        title: "Tugas 1 — Rekonsiliasi NAV Investasi vs General Ledger (GL)",
        brief: "Saldo NAV tercatat di GL per 31 Desember = Rp 10.000.000.000. Ditemukan 3 item rekonsiliasi berikut. Hitung Adjusted NAV yang benar dan tentukan perlakuan akuntansi atas biaya kustodian tercatat ganda.",
        tableHeaders: ["Item Rekonsiliasi", "Nominal (Rp)", "Status di GL Saat Ini"],
        tableRows: [
          ["Kupon SBN FR0096 Accrued (belum dicatat)", "+125.000.000", "Belum masuk GL (Unrecorded Accrued Interest)"],
          ["Kerugian Selisih Kurs USD/IDR Mark-to-Market", "-80.000.000", "Belum direvaluasi di GL (PSAK 10)"],
          ["Biaya Kustodian Bank (tercatat 2x / double entry)", "+15.000.000 (beban berlebih)", "Harus di-reverse (+Rp 15.000.000 ke NAV)"],
        ],
        fields: [
          {
            key: "adjusted_nav_mio",
            label: "Adjusted NAV Akhir (dalam Juta Rupiah, contoh: 10060)",
            type: "number",
            unit: "Juta Rp",
            placeholder: "Contoh: 10060",
            weight: 20,
            answerNum: 10060,
            tolerancePct: 0.2,
            criticalPenalty: 8,
            explanation: "10.000 + 125 (kupon accrued) - 80 (rugi kurs) + 15 (reversal double fee) = Rp 10.060 Juta.",
          },
          {
            key: "reversal_journal",
            label: "Jurnal Koreksi untuk Biaya Kustodian Tercatat Ganda Rp 15 Juta",
            type: "select",
            options: [
              { value: "dr_ap_cr_exp", label: "Dr. Utang Usaha / Kas Rp 15 Jt | Cr. Beban Kustodian Rp 15 Jt" },
              { value: "dr_exp_cr_cash", label: "Dr. Beban Kustodian Rp 15 Jt | Cr. Kas Rp 15 Jt" },
              { value: "dr_nav_cr_eq", label: "Dr. Ekuitas Rp 15 Jt | Cr. Laba Ditahan Rp 15 Jt" },
              { value: "no_entry", label: "Tidak perlu jurnal koreksi, cukup catatan kaki" },
            ],
            weight: 15,
            answerExact: "dr_ap_cr_exp",
            criticalPenalty: 6,
            explanation: "Pembalikan beban tercatat ganda wajib mengkredit Beban Kustodian dan mendebit Utang/Kas.",
          },
        ],
      },
      {
        id: "fin_psak71",
        title: "Tugas 2 — Klasifikasi Stage & Cadangan ECL PSAK 71",
        brief: "Portofolio piutang korporasi Rp 4.000 Juta mengalami tunggakan 45 hari (SICR terdeteksi, belum default). PD 12-bulan = 2%, Lifetime PD = 12%, LGD = 40%. Tentukan Stage PSAK 71 dan nominal cadangan ECL wajib (Juta Rp).",
        tableHeaders: ["Parameter Kredit", "Nilai"],
        tableRows: [
          ["Exposure at Default (EAD)", "Rp 4.000 Juta"],
          ["Status Tunggakan", "45 hari (> 30 hari rebuttable presumption SICR, < 90 hari)"],
          ["12-Month PD / Lifetime PD", "2% / 12%"],
          ["Loss Given Default (LGD)", "40%"],
        ],
        fields: [
          {
            key: "psak71_stage",
            label: "Klasifikasi Stage PSAK 71",
            type: "select",
            options: [
              { value: "stage_1", label: "Stage 1 (12-Month ECL)" },
              { value: "stage_2", label: "Stage 2 (Lifetime ECL — SICR Terdeteksi)" },
              { value: "stage_3", label: "Stage 3 (Credit-Impaired / Default)" },
            ],
            weight: 15,
            answerExact: "stage_2",
            criticalPenalty: 6,
            explanation: "Tunggakan > 30 hari memicu rebuttable presumption SICR → Stage 2 (Lifetime ECL).",
          },
          {
            key: "psak71_ecl_mio",
            label: "Cadangan Kerugian Kredit (ECL) Wajib (dalam Juta Rupiah)",
            type: "number",
            unit: "Juta Rp",
            placeholder: "Contoh: 192",
            weight: 20,
            answerNum: 192,
            tolerancePct: 1,
            criticalPenalty: 8,
            explanation: "Stage 2 memakai Lifetime PD: EAD 4.000 × Lifetime PD 12% × LGD 40% = Rp 192 Juta.",
          },
        ],
      },
      {
        id: "fin_tax",
        title: "Tugas 3 — Audit Pajak Korporasi (PPh 23 & PPh Final Obligasi)",
        brief: "PT GIO910 membayar jasa konsultansi IT ke PT Vendor (ber-NPWP) sebesar Rp 200.000.000 (sebelum PPN), serta menerima kupon obligasi korporasi domestik Rp 100.000.000. Hitung PPh 23 yang wajib dipotong dari PT Vendor dan PPh Final Pasal 4(2) atas kupon obligasi domestik (tarif 10% PP 91/2021).",
        fields: [
          {
            key: "pph23_mio",
            label: "PPh Pasal 23 Wajib Dipotong atas Jasa IT Rp 200 Jt (dalam Juta Rp)",
            type: "number",
            unit: "Juta Rp",
            placeholder: "Contoh: 4",
            weight: 15,
            answerNum: 4,
            tolerancePct: 1,
            criticalPenalty: 5,
            explanation: "Tarif PPh 23 jasa manajemen/teknis/IT untuk wajib pajak ber-NPWP adalah 2% × Rp 200 Jt = Rp 4 Juta.",
          },
          {
            key: "pph_bond_mio",
            label: "PPh Final Pasal 4(2) atas Kupon Obligasi Rp 100 Jt (dalam Juta Rp)",
            type: "number",
            unit: "Juta Rp",
            placeholder: "Contoh: 10",
            weight: 15,
            answerNum: 10,
            tolerancePct: 1,
            criticalPenalty: 5,
            explanation: "Berdasarkan PP 91/2021, tarif PPh Final bunga obligasi wajib pajak dalam negeri adalah 10% × Rp 100 Jt = Rp 10 Juta.",
          },
        ],
      },
    ],
  },

  risk_sim: {
    track: "risk_sim",
    title: "Lab Praktik Risiko & Legal: Audit Pelanggaran IPS, Triase AML/PPATK & Redline Kontrak",
    subtitle: "Identifikasi pelanggaran batas risiko investasi, klasifikasikan transaksi mencurigakan APU-PPT, dan perbaiki klausul kontrak berbahaya.",
    time_limit_sec: 1500,
    tasks: [
      {
        id: "risk_ips",
        title: "Tugas 1 — Audit Pelanggaran Batas IPS Portofolio (Total AUM Rp 50 Miliar)",
        brief: "Aturan IPS GIO910: (1) Aset Digital/Kripto maksimal 5% AUM; (2) Konsentrasi 1 emiten maksimal 10% AUM; (3) Max Drawdown Bulanan maksimal 8%. Audit tabel portofolio di bawah ini.",
        tableHeaders: ["Metrik / Eksposur", "Batas IPS", "Aktual Saat Ini"],
        tableRows: [
          ["Eksposur Aset Digital / Kripto (D5)", "≤ 5,0% (Rp 2,5 M)", "8,0% (Rp 4,0 M)"],
          ["Emiten Terbesar (BBCA)", "≤ 10,0% (Rp 5,0 M)", "9,2% (Rp 4,6 M)"],
          ["Monthly Drawdown Portofolio", "≤ 8,0%", "6,4%"],
        ],
        fields: [
          {
            key: "ips_breach_item",
            label: "Item yang Melanggar Limit IPS Saat Ini",
            type: "select",
            options: [
              { value: "crypto_d5", label: "Eksposur Aset Digital/Kripto D5 (8,0% > limit 5,0%)" },
              { value: "bbca_conc", label: "Konsentrasi Emiten BBCA (9,2%)" },
              { value: "drawdown", label: "Monthly Drawdown (6,4%)" },
              { value: "none", label: "Tidak ada pelanggaran IPS" },
            ],
            weight: 20,
            answerExact: "crypto_d5",
            criticalPenalty: 8,
            explanation: "Kripto di 8,0% (Rp 4,0 M) melampaui limit keras 5,0% (Rp 2,5 M).",
          },
          {
            key: "ips_trim_bio",
            label: "Minimal Nominal Likuidasi/Trim Kripto agar Kembali Patuh IPS (dalam Miliar Rp, contoh: 1.5)",
            type: "number",
            unit: "Miliar Rp",
            placeholder: "Contoh: 1.5",
            weight: 20,
            answerNum: 1.5,
            tolerancePct: 2,
            criticalPenalty: 6,
            explanation: "Aktual Rp 4,0 M - Batas Rp 2,5 M = wajib trim minimal Rp 1,5 Miliar.",
          },
        ],
      },
      {
        id: "risk_aml",
        title: "Tugas 2 — Triase Transaksi Mencurigakan (APU-PPT / PPATK)",
        brief: "Tentukan tindakan kepatuhan yang paling tepat untuk 2 skenario transaksi di bawah ini.",
        tableHeaders: ["Kasus", "Pola Transaksi"],
        tableRows: [
          ["Kasus A", "Akun staf non-eksekutif menerima 6 transfer masuk berurutan @ Rp 98 Juta dalam 4 jam dari 6 rekening tidak dikenal, lalu segera ditarik ke wallet kripto luar negeri."],
          ["Kasus B", "Direktur BUMN (PEP) ingin berinvestasi Rp 5 Miliar dengan sumber dana gaji & dividen sah yang disertai bukti SPT Tahunan & rekening koran 2 tahun."],
        ],
        fields: [
          {
            key: "aml_case_a",
            label: "Tindakan Wajib untuk Kasus A (Indikasi Smurfing/Layering)",
            type: "select",
            options: [
              { value: "str_freeze", label: "Tahan/Bekukan sementara (Freeze), eskalasi Compliance, dan laporkan LTKM/STR ke PPATK (≤ 3 hari kerja)" },
              { value: "tip_off", label: "Hubungi pemilik akun dan beri tahu bahwa ia akan dilaporkan ke PPATK" },
              { value: "approve_fast", label: "Setujui saja karena masing-masing transfer di bawah Rp 100 Juta" },
            ],
            weight: 20,
            answerExact: "str_freeze",
            criticalPenalty: 10,
            explanation: "Pola structuring/smurfing + layering wajib dilaporkan sebagai LTKM ke PPATK dan DILARANG tipping-off!",
          },
          {
            key: "aml_case_b",
            label: "Tindakan Kepatuhan untuk Kasus B (Nasabah PEP)",
            type: "select",
            options: [
              { value: "edd_senior_approval", label: "Terapkan Enhanced Due Diligence (EDD), verifikasi Source of Wealth/Funds, & wajib persetujuan Senior Management" },
              { value: "auto_reject_all_pep", label: "Tolak permanen tanpa analisis karena semua PEP dilarang bertransaksi" },
              { value: "sdd_skip", label: "Gunakan Simplified Due Diligence (SDD) karena pejabat publik" },
            ],
            weight: 20,
            answerExact: "edd_senior_approval",
            criticalPenalty: 6,
            explanation: "Regulasi OJK/PPATK mewajibkan EDD + verifikasi sumber dana + persetujuan Manajemen Senior untuk PEP, bukan SDD.",
          },
        ],
      },
      {
        id: "risk_legal",
        title: "Tugas 3 — Legal Redline Klausul Kontrak Vendor SaaS (UU PDP No. 27/2022)",
        brief: "Vendor SaaS pengelola data KTP & biometrik karyawan mengajukan draf kontrak: 'Vendor dibebaskan dari segala tanggung jawab atas kebocoran data dan berhak menggunakan data pelanggan untuk melatih model AI pihak ketiga tanpa pemberitahuan.'",
        fields: [
          {
            key: "legal_redline",
            label: "Keputusan Redline Legal yang Wajib Dilakukan",
            type: "select",
            options: [
              { value: "reject_add_dpa", label: "TOLAK klausul; wajibkan Data Processing Agreement (DPA), larangan pemanfaatan sekunder/AI, notifikasi breach ≤ 3×24 jam (UU PDP), & liability cap proporsional" },
              { value: "accept_nda_only", label: "Setujui saja asal vendor menandatangani NDA standar 1 halaman" },
              { value: "accept_discount", label: "Setujui jika vendor memberikan diskon langganan 20%" },
            ],
            weight: 20,
            answerExact: "reject_add_dpa",
            criticalPenalty: 10,
            explanation: "Data biometrik & KTP adalah Data Pribadi Spesifik di UU PDP No. 27/2022; klausul tersebut melanggar hukum dan wajib ditolak total.",
          },
        ],
      },
    ],
  },

  tech_sim: {
    track: "tech_sim",
    title: "Lab Praktik Tech, Security & AI: Audit RLS/SQL, Forensik Insiden & SLA Pipeline",
    subtitle: "Temukan celah kritis arsitektur Zero-Trust, diagnosa log produksi, dan hitung kapasitas sistem agen kuantitatif.",
    time_limit_sec: 1500,
    tasks: [
      {
        id: "tech_rls",
        title: "Tugas 1 — Audit Keamanan Supabase PostgreSQL RLS & CORS",
        brief: "Temukan celah paling kritis pada dua konfigurasi produksi berikut:",
        tableHeaders: ["Snippet", "Konfigurasi Produksi yang Ditemukan"],
        tableRows: [
          ["SQL Policy", "CREATE POLICY p_read ON public.employee_payroll FOR SELECT TO anon USING (true);"],
          ["API Gateway", "Access-Control-Allow-Origin: * + Access-Control-Allow-Credentials: true + mengembalikan SUPABASE_SERVICE_ROLE_KEY di payload /config"],
        ],
        fields: [
          {
            key: "rls_fix",
            label: "Perbaikan Paling Tepat untuk Tabel employee_payroll",
            type: "select",
            options: [
              { value: "force_rls_service_hr", label: "DROP policy anon, aktifkan ENABLE + FORCE ROW LEVEL SECURITY, batasi SELECT hanya untuk service_role / HR terautentikasi (auth.uid() match)" },
              { value: "hide_frontend", label: "Biarkan USING (true) tapi sembunyikan tombol tabelnya di HTML" },
              { value: "rename_table", label: "Ganti nama tabel menjadi employee_payroll_v2 agar tidak ditebak" },
            ],
            weight: 25,
            answerExact: "force_rls_service_hr",
            criticalPenalty: 10,
            explanation: "Policy USING(true) untuk role anon membocorkan seluruh data gaji lewat REST API publik; wajib FORCE RLS & prinsip least-privilege.",
          },
          {
            key: "api_fix",
            label: "Tindakan Prioritas #1 untuk Kebocoran Service Role Key di /config",
            type: "select",
            options: [
              { value: "rotate_and_strip", label: "Segera hapus dari response klien, ROTASI service_role_key di Supabase, terapkan strict origin allowlist (non-wildcard), & audit log akses ilegal" },
              { value: "base64_encode", label: "Encode service_role_key dengan Base64 agar tidak terbaca mata manusia" },
              { value: "cache_cdn", label: "Pasang Cache-Control: public agar respons lebih cepat" },
            ],
            weight: 25,
            answerExact: "rotate_and_strip",
            criticalPenalty: 10,
            explanation: "Service Role Key menembus seluruh RLS; jika pernah terekspos ke klien wajib segera dihapus DAN dirotasi + audit log.",
          },
        ],
      },
      {
        id: "tech_forensics",
        title: "Tugas 2 — Forensik Log Produksi & Serangan Auth",
        brief: "Log /api/auth/otp menunjukkan 4.200 request POST/menit dari 380 IP berbeda menargetkan 1.200 email karyawan acak, dengan HTTP 401/429 melonjak dan DB CPU menyentuh 96%.",
        fields: [
          {
            key: "attack_type",
            label: "Klasifikasi Serangan & Mitigasi Berlapis yang Tepat",
            type: "select",
            options: [
              { value: "stuffing_mitigation", label: "Distributed Credential Stuffing / OTP Bombing → terapkan rate-limit per akun + IP/ASN, Turnstile/WebAuthn challenge, lockout adaptif, & uniform response time" },
              { value: "sql_injection", label: "SQL Injection → cukup tambah RAM server database" },
              { value: "normal_traffic", label: "Trafik normal jam kerja → naikkan kuota email SMTP 10x" },
            ],
            weight: 25,
            answerExact: "stuffing_mitigation",
            criticalPenalty: 8,
            explanation: "Pola multi-IP menargetkan ribuan akun adalah distributed credential stuffing / OTP bombing; mitigasi wajib per-account rate limit & challenge.",
          },
        ],
      },
      {
        id: "tech_sla",
        title: "Tugas 3 — Kalkulasi Kapasitas & Idempotency Pipeline Agen Kuantitatif",
        brief: "18 Agen AI masing-masing memproses 200 event/menit. Rata-rata waktu proses 1 worker adalah 150 ms (0,15 detik) per event. Berapa throughput maksimal (event/detik) dari 1 worker, dan minimal berapa worker paralel yang dibutuhkan untuk menangani seluruh 18 agen dengan safety headroom 50% (1,5× beban puncak)?",
        fields: [
          {
            key: "min_workers",
            label: "Jumlah Minimal Worker Paralel (bilangan bulat ke atas, contoh: 14)",
            type: "number",
            unit: "Workers",
            placeholder: "Contoh: 14",
            weight: 25,
            answerNum: 14,
            tolerancePct: 8,
            criticalPenalty: 5,
            explanation: "Total beban = 18 × 200 / 60 = 60 event/detik. Dengan 1,5× headroom = 90 event/detik. 1 worker = 1/0,15 = 6,667 event/detik → 90 / 6,667 = 13,5 → minimal 14 worker.",
          },
        ],
      },
    ],
  },

  commercial_sim: {
    track: "commercial_sim",
    title: "Lab Praktik Komersial & Gerai: Unit Economics, Audit Affiliate & Optimasi Budget",
    subtitle: "Hitung profitabilitas SKU nyata PT Gerai, deteksi kecurangan affiliate 2-arah, dan alokasikan anggaran kampanye secara optimal.",
    time_limit_sec: 1500,
    tasks: [
      {
        id: "com_ue",
        title: "Tugas 1 — Kalkulasi Unit Economics & Break-Even ROAS Produk Gerai",
        brief: "Harga jual produk (Net Revenue) = Rp 200.000. COGS = Rp 90.000. Biaya variabel lain (fee payment + komisi affiliate + subsidi ongkir + packing) = Rp 30.000. Hitung Contribution Margin % (sebelum iklan) dan Break-Even ROAS (rasio).",
        tableHeaders: ["Komponen per Pesanan", "Nilai (Rp)"],
        tableRows: [
          ["Harga Jual Bersih (AOV)", "Rp 200.000"],
          ["Harga Pokok Penjualan (COGS)", "Rp 90.000"],
          ["Biaya Variabel (MDR + Affiliate + Ongkir + Packing)", "Rp 30.000"],
        ],
        fields: [
          {
            key: "cm_pct",
            label: "Contribution Margin Sebelum Iklan (%)",
            type: "number",
            unit: "%",
            placeholder: "Contoh: 40",
            weight: 25,
            answerNum: 40,
            tolerancePct: 1,
            criticalPenalty: 8,
            explanation: "CM = (200.000 - 90.000 - 30.000) / 200.000 = 80.000 / 200.000 = 40%.",
          },
          {
            key: "be_roas",
            label: "Break-Even ROAS (contoh: 2.5)",
            type: "number",
            unit: "×",
            placeholder: "Contoh: 2.5",
            weight: 25,
            answerNum: 2.5,
            tolerancePct: 2,
            criticalPenalty: 8,
            explanation: "Break-Even ROAS = 1 / CM% = 1 / 0,40 = 2,5×. Iklan di bawah ROAS 2,5× pasti rugi tunai.",
          },
        ],
      },
      {
        id: "com_aff",
        title: "Tugas 2 — Audit Kecurangan Affiliate 2-Arah",
        brief: "Partner Affiliate #A88 menghasilkan 420 order bulan ini, tetapi data log menunjukkan: 88% klik terjadi < 3 detik sebelum checkout, 64% akun pembeli berbagi device/IP yang sama dengan partner, dan rasio retur/refund 41%.",
        fields: [
          {
            key: "aff_action",
            label: "Keputusan Audit Affiliate yang Paling Tepat",
            type: "select",
            options: [
              { value: "clawback_suspend", label: "Tahan payout (Hold), lakukan clawback komisi atas order fraud/retur, suspend akun #A88 (cookie stuffing & self-referral), dan perketat aturan atribusi" },
              { value: "give_bonus", label: "Berikan bonus Top Affiliate karena volume order 420 sangat tinggi" },
              { value: "ignore_refund", label: "Bayar penuh komisi karena order sudah tercatat di sistem" },
            ],
            weight: 25,
            answerExact: "clawback_suspend",
            criticalPenalty: 10,
            explanation: "Klik <3 detik + IP/device identik + retur 41% adalah bukti kuat cookie-stuffing & self-referral fraud; wajib hold & clawback.",
          },
        ],
      },
      {
        id: "com_budget",
        title: "Tugas 3 — Alokasi Budget Kampanye Rp 100 Juta (Maksimalisasi Net Profit)",
        brief: "Tersedia 2 kanal untuk produk dengan CM 40%: Kanal X (Paid Search) menghasilkan ROAS 4,0× tetapi kapasitas maksimal budget hanya Rp 60 Juta. Kanal Y (Retargeting CRM/WA) menghasilkan ROAS 5,0× dengan kapasitas maksimal Rp 40 Juta. Jika budget Rp 100 Juta dialokasikan penuh ke Kanal X Rp 60 Jt & Kanal Y Rp 40 Jt, berapa Net Profit (Margin Kotor - Biaya Iklan) dalam Juta Rupiah?",
        fields: [
          {
            key: "campaign_profit_mio",
            label: "Total Net Profit Kampanye (dalam Juta Rupiah, contoh: 76)",
            type: "number",
            unit: "Juta Rp",
            placeholder: "Contoh: 76",
            weight: 25,
            answerNum: 76,
            tolerancePct: 2,
            criticalPenalty: 6,
            explanation: "Omzet X = 60×4 = 240 Jt; Omzet Y = 40×5 = 200 Jt → Total Omzet = 440 Jt. Gross Contribution (40%) = 176 Jt - Budget Iklan 100 Jt = Net Profit Rp 76 Juta.",
          },
        ],
      },
    ],
  },

  ops_sim: {
    track: "ops_sim",
    title: "Lab Praktik Operasional, P2P & SDM: 3-Way Match, Settlement T+2 & Plafon Kredit SDM",
    subtitle: "Audit pencocokan dokumen pengadaan, selesaikan kegagalan settlement T+2, dan terapkan kebijakan plafon kredit potong gaji secara disiplin.",
    time_limit_sec: 1500,
    tasks: [
      {
        id: "ops_p2p",
        title: "Tugas 1 — Audit 3-Way Match Procurement (PO vs BAST vs Invoice)",
        brief: "PO #992: 100 unit perangkat @ Rp 2.000.000 (Total Rp 200 Jt). BAST Gudang mencatat barang diterima lengkap & lolos QC hanya 85 unit (15 unit rusak/dikembalikan). Vendor menagih Invoice penuh Rp 200.000.000.",
        fields: [
          {
            key: "p2p_decision",
            label: "Keputusan Verifikasi Pembayaran",
            type: "select",
            options: [
              { value: "hold_reissue", label: "HOLD pembayaran penuh; terbitkan Debit Note / minta revisi Invoice sesuai BAST aktual (85 unit) sebelum disetujui bayar" },
              { value: "pay_full_trust", label: "Bayar Rp 200 Jt penuh dulu, sisa 15 unit ditagih menyusul via WhatsApp" },
              { value: "approve_po_only", label: "Bayar penuh karena sesuai angka di Purchase Order" },
            ],
            weight: 25,
            answerExact: "hold_reissue",
            criticalPenalty: 10,
            explanation: "Prinsip kontrol 3-Way Match melarang pembayaran melebihi kuantitas yang sah diterima pada BAST.",
          },
          {
            key: "p2p_payable_mio",
            label: "Nilai Tagihan Sah yang Boleh Dibayar Berdasarkan BAST (dalam Juta Rp)",
            type: "number",
            unit: "Juta Rp",
            placeholder: "Contoh: 170",
            weight: 25,
            answerNum: 170,
            tolerancePct: 1,
            criticalPenalty: 6,
            explanation: "85 unit diterima sah × Rp 2.000.000 = Rp 170 Juta.",
          },
        ],
      },
      {
        id: "ops_settlement",
        title: "Tugas 2 — Prioritas Resolusi Gagal Settlement T+2",
        brief: "Pukul 14:15 WIB (cut-off BI-RTGS & KSEI pukul 15:00 WIB), ditemukan selisih instruksi settlement obligasi Rp 15 Miliar akibat kesalahan nomor rekening kustodian di file SWIFT/instruksi manual.",
        fields: [
          {
            key: "settlement_action",
            label: "Langkah Mitigasi Operasional Tercepat & Paling Aman",
            type: "select",
            options: [
              { value: "cancel_amend_dual", label: "Segera instruksikan pembatalan/amendemen resmi via dual-control (maker-checker) ke kustodian & counterparty sebelum cut-off 15:00 WIB + log insiden" },
              { value: "wait_tomorrow", label: "Tunggu sampai esok pagi agar tidak mengganggu jam istirahat" },
              { value: "send_second_wire", label: "Kirim transfer kedua Rp 15 Miliar tanpa membatalkan instruksi pertama" },
            ],
            weight: 25,
            answerExact: "cancel_amend_dual",
            criticalPenalty: 10,
            explanation: "Mengirim transfer kedua tanpa pembatalan menyebabkan risiko double-payment Rp 30 M; wajib cancel/amend dual-control sebelum cut-off.",
          },
        ],
      },
      {
        id: "ops_hr_credit",
        title: "Tugas 3 — Kebijakan Plafon Kredit Potong Gaji SDM (DSR ≤ 30% THP)",
        brief: "Take-Home Pay (THP) karyawan = Rp 10.000.000/bulan. Kebijakan HR menetapkan total seluruh potongan cicilan tidak boleh melebihi 30% THP. Karyawan saat ini sudah memiliki cicilan aktif Rp 1.800.000/bulan dan mengajukan pinjaman baru dengan cicilan Rp 1.500.000/bulan.",
        fields: [
          {
            key: "hr_max_new_installment_k",
            label: "Maksimal Cicilan Baru yang Diperbolehkan agar Tetap Patuh Batas 30% THP (dalam Ribu Rp, contoh: 1200)",
            type: "number",
            unit: "Ribu Rp",
            placeholder: "Contoh: 1200",
            weight: 25,
            answerNum: 1200,
            tolerancePct: 1,
            criticalPenalty: 6,
            explanation: "Batas total cicilan = 30% × Rp 10.000.000 = Rp 3.000.000. Dikurangi cicilan berjalan Rp 1.800.000 = sisa ruang maksimal Rp 1.200.000/bulan (pengajuan Rp 1,5 Jt harus ditolak/diturunkan).",
          },
        ],
      },
    ],
  },
};

function sanitizeLabForClient(scenario: LabScenarioDef) {
  return {
    track: scenario.track,
    title: scenario.title,
    subtitle: scenario.subtitle,
    time_limit_sec: scenario.time_limit_sec,
    tasks: scenario.tasks.map((t) => ({
      id: t.id,
      title: t.title,
      brief: t.brief,
      tableHeaders: t.tableHeaders || null,
      tableRows: t.tableRows || null,
      fields: t.fields.map((f) => ({
        key: f.key,
        label: f.label,
        type: f.type,
        unit: f.unit || null,
        placeholder: f.placeholder || "",
        options: f.options || null,
        weight: f.weight,
      })),
    })),
  };
}

function gradeLabSubmission(scenario: LabScenarioDef, answers: Record<string, unknown>) {
  let rawEarned = 0;
  let totalWeight = 0;
  let totalPenalty = 0;
  let criticalCount = 0;
  const breakdown: Array<{
    task_id: string;
    key: string;
    label: string;
    correct: boolean;
    earned: number;
    weight: number;
    penalty: number;
    explanation: string;
  }> = [];

  for (const task of scenario.tasks) {
    for (const f of task.fields) {
      totalWeight += f.weight;
      const val = answers[f.key];
      let isCorrect = false;
      if (f.type === "number" && typeof f.answerNum === "number") {
        const cleaned = Number(String(val ?? "").replace(/,/g, ".").replace(/[^\d.-]/g, ""));
        const tol = Math.abs(f.answerNum) * ((f.tolerancePct ?? 1) / 100);
        if (Number.isFinite(cleaned) && Math.abs(cleaned - f.answerNum) <= Math.max(tol, 0.01)) {
          isCorrect = true;
        }
      } else if (f.type === "select" && f.answerExact) {
        if (String(val || "").trim() === f.answerExact) {
          isCorrect = true;
        }
      }

      const earned = isCorrect ? f.weight : 0;
      const penalty = !isCorrect && f.criticalPenalty ? f.criticalPenalty : 0;
      if (penalty > 0) {
        totalPenalty += penalty;
        criticalCount += 1;
      }
      rawEarned += earned;
      breakdown.push({
        task_id: task.id,
        key: f.key,
        label: f.label,
        correct: isCorrect,
        earned,
        weight: f.weight,
        penalty,
        explanation: f.explanation,
      });
    }
  }

  const rawPct = totalWeight > 0 ? Math.round((rawEarned / totalWeight) * 100) : 0;
  const finalScore = Math.max(0, Math.min(100, rawPct - totalPenalty));
  return { raw_score: rawPct, penalty_points: totalPenalty, critical_errors: criticalCount, final_score: finalScore, breakdown };
}

function computeCompositeScore(screeningScore: number, stage1Score: number, stage2QuizScore: number, labScore: number): number {
  const s0 = Number(screeningScore || 80);
  const s1 = Number(stage1Score || 0);
  const s2 = Number(stage2QuizScore || 0);
  const s3 = Number(labScore || 0);
  return Number((s0 * 0.15 + s1 * 0.30 + s2 * 0.25 + s3 * 0.30).toFixed(2));
}

// =============================================================================
// MAIN HTTP ROUTER
// =============================================================================
Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders(req) });

  try {
    const url = new URL(req.url);
    const fullPath = url.pathname.replace(/^\/functions\/v1/, "").replace(/^\/gio910-career/, "").replace(/\/+$/, "") || "/";
    const method = req.method.toUpperCase();

    // -------------------------------------------------------------------------
    // 1. GET /health
    // -------------------------------------------------------------------------
    if (method === "GET" && (fullPath === "/health" || fullPath === "/")) {
      const policy = await getPolicy();
      const [{ count: s1Count }, { count: s2Count }, { count: scrCount }] = await Promise.all([
        db.from("recruitment_questions").select("id", { count: "exact", head: true }).eq("stage", 1).eq("is_active", true).eq("bank_version", "v2"),
        db.from("recruitment_questions").select("id", { count: "exact", head: true }).eq("stage", 2).eq("is_active", true).eq("bank_version", "v2"),
        db.from("recruitment_screenings").select("id", { count: "exact", head: true }),
      ]);
      return jsonRes(req, {
        ok: true,
        service: "gio910-career",
        version: "3.0.0-gated-unified-6labs",
        pre_screening_required: policy.pre_screening_required,
        screening_approval_mode: policy.screening_approval_mode,
        placement_mode: policy.placement_mode,
        allow_applicant_self_selection: false,
        server_side_grading_only: true,
        anti_cheat_telemetry: true,
        all_6_labs_enabled: true,
        supported_labs: Object.keys(TRACK_META),
        active_stage1_pool: s1Count || 0,
        active_stage2_pool: s2Count || 0,
        total_screenings: scrCount || 0,
      });
    }

    // -------------------------------------------------------------------------
    // 2. GET /overview — Public gets aggregate stats ONLY (no division shopping);
    //    HR Admin gets full 25-division catalog & management data!
    // -------------------------------------------------------------------------
    if (method === "GET" && (fullPath === "/overview" || fullPath === "/divisions")) {
      const [policy, session, divRes, candCountRes, passedCountRes, scrPendingRes] = await Promise.all([
        getPolicy(),
        resolveSession(req),
        db.from("recruitment_divisions").select("*").order("code"),
        db.from("recruitment_candidates").select("id", { count: "exact", head: true }),
        db.from("recruitment_candidates").select("id", { count: "exact", head: true }).in("final_status", ["ready_for_interview", "interview", "hired"]),
        db.from("recruitment_screenings").select("id", { count: "exact", head: true }).eq("screening_status", "pending_hr_review"),
      ]);
      const allDivs = divRes.data || [];
      const openDivs = allDivs.filter((d) => d.status === "open" && Number(d.quota_remaining || 0) > 0);
      const totalOpenSeats = openDivs.reduce((s, d) => s + Number(d.quota_remaining || 0), 0);
      const isAdmin = Boolean(session?.isAdmin);

      return jsonRes(req, {
        ok: true,
        version: "3.0.0-gated-unified-6labs",
        is_admin: isAdmin,
        user: session ? { name: session.user.name, email: session.user.email, role: session.role } : null,
        policy,
        summary: {
          total_divisions: allDivs.length,
          open_divisions: openDivs.length,
          open_seats_total: totalOpenSeats,
          total_candidates: candCountRes.count || 0,
          passed_interview: passedCountRes.count || 0,
          pending_screenings: scrPendingRes.count || 0,
          labs_supported: 6,
        },
        // SECURITY & PRODUCT DESIGN: Only HR/Management sees internal 25-division quotas & salaries!
        divisions: isAdmin ? allDivs : [],
        tracks_meta: TRACK_META,
      });
    }

    // -------------------------------------------------------------------------
    // 3. POST /screening/submit — MANDATORY STEP 1 PRE-QUALIFICATION GATE
    // -------------------------------------------------------------------------
    if (method === "POST" && fullPath === "/screening/submit") {
      const body = await req.json().catch(() => ({}));
      const policy = await getPolicy();
      const ev = evaluatePreScreening(body, policy);

      if (!ev.fullName || !ev.email) {
        return jsonRes(req, { ok: false, error: "Nama lengkap dan email wajib diisi." }, 400);
      }

      const screeningCode = randCode("SCR");
      const quizUnlockToken = ev.quizUnlocked ? crypto.randomUUID() : null;
      const nikHash = ev.nikRaw ? await sha256Hex(`gio910-nik:${ev.nikRaw}`) : null;

      const { data: inserted, error } = await db
        .from("recruitment_screenings")
        .insert({
          screening_code: screeningCode,
          full_name: ev.fullName,
          email: ev.email,
          phone: ev.phone || null,
          nik_hash: nikHash,
          nik_last4: ev.nikLast4 || null,
          birth_year: ev.birthYear || null,
          city: ev.city || null,
          education_level: ev.educationLevel || null,
          years_experience: ev.yearsExp,
          linkedin_url: ev.linkedinUrl || null,
          instagram_handle: ev.igHandle || null,
          twitter_handle: ev.xHandle || null,
          tiktok_handle: ev.tiktokHandle || null,
          github_or_portfolio_url: ev.githubUrl || null,
          slik_collectibility: ev.slikCol,
          credit_score_est: ev.creditScoreEst,
          debt_to_income_pct: ev.dtiPct,
          has_active_default: ev.hasActiveDefault,
          has_bankruptcy_history: ev.hasBankruptcy,
          slik_proof_ref: ev.slikProofRef || null,
          has_valid_skck: ev.hasValidSkck,
          has_criminal_record: ev.hasCriminal,
          has_fraud_or_aml_history: ev.hasFraudAml,
          has_regulator_sanction: ev.hasRegSanction,
          has_online_gambling_history: ev.hasJudol,
          has_conflict_of_interest: ev.hasConflict,
          conflict_notes: ev.conflictNotes || null,
          is_pep: ev.isPep,
          social_media_profiles_count: ev.socialProfilesCount,
          social_media_clean_declared: ev.socialCleanDeclared,
          social_media_score: ev.socialScore,
          credit_pillar_score: ev.creditScore,
          legal_pillar_score: ev.legalScore,
          identity_pillar_score: ev.identityScore,
          pdp_consent_accepted: ev.pdpConsent,
          background_check_consent: ev.bgConsent,
          screening_score: ev.totalScore,
          risk_tier: ev.riskTier,
          screening_status: ev.screeningStatus,
          quiz_unlocked: ev.quizUnlocked,
          quiz_unlock_token: quizUnlockToken,
          red_flags: ev.redFlags,
          yellow_flags: ev.yellowFlags,
          raw_declaration: {
            submitted_ip_hint: req.headers.get("cf-connecting-ip") || req.headers.get("x-forwarded-for") || "redacted",
            approval_mode_at_submit: policy.screening_approval_mode,
          },
        })
        .select("*")
        .single();

      if (error || !inserted) {
        return jsonRes(req, { ok: false, error: "Gagal menyimpan data pra-kualifikasi: " + (error?.message || "unknown") }, 500);
      }

      const message =
        ev.screeningStatus === "auto_qualified"
          ? "Selamat! Anda lolos Pra-Kualifikasi Awal (Kredit, Hukum & Media Sosial). Akses Asesmen Kompetensi kini TERBUKA. Seluruh data tetap akan diverifikasi ulang oleh tim HR & Compliance sebelum penawaran kerja."
          : ev.screeningStatus === "pending_hr_review"
          ? "Pengajuan Pra-Kualifikasi diterima. Akses kuis saat ini TERKUNCI menunggu verifikasi manual HR/Compliance (cek SLIK OJK, SKCK, dan jejak media sosial). Simpan Kode Screening Anda untuk mengecek status pembukaan kuis."
          : "Maaf, Anda belum memenuhi prasyarat kualifikasi PT GIO910 (riwayat kredit, hukum/kepatuhan, atau rekam jejak digital). Akses kuis tidak dapat dibuka.";

      return jsonRes(req, {
        ok: true,
        screening: {
          screening_code: inserted.screening_code,
          full_name: inserted.full_name,
          email: inserted.email,
          screening_score: inserted.screening_score,
          screening_status: inserted.screening_status,
          risk_tier: inserted.risk_tier,
          quiz_unlocked: inserted.quiz_unlocked,
          quiz_unlock_token: inserted.quiz_unlocked ? inserted.quiz_unlock_token : null,
          pillars: {
            identity: inserted.identity_pillar_score,
            credit: inserted.credit_pillar_score,
            legal: inserted.legal_pillar_score,
            social_media: inserted.social_media_score,
          },
          red_flags: inserted.red_flags,
          yellow_flags: inserted.yellow_flags,
          message,
        },
      });
    }

    // -------------------------------------------------------------------------
    // 4. GET /screening/status?code=SCR-... (or ?email=...)
    // -------------------------------------------------------------------------
    if (method === "GET" && fullPath === "/screening/status") {
      const code = (url.searchParams.get("code") || "").trim().toUpperCase();
      const email = (url.searchParams.get("email") || "").trim().toLowerCase();
      if (!code && !email) return jsonRes(req, { ok: false, error: "Masukkan Kode Screening (SCR-...) atau Email." }, 400);

      let query = db.from("recruitment_screenings").select("*").order("created_at", { ascending: false }).limit(1);
      if (code) query = query.eq("screening_code", code);
      else query = query.ilike("email", email);

      const { data: rows } = await query;
      const scr = rows?.[0];
      if (!scr) return jsonRes(req, { ok: false, error: "Data pra-kualifikasi tidak ditemukan." }, 404);

      const { data: existingCand } = await db
        .from("recruitment_candidates")
        .select("candidate_code, assigned_division_code, assigned_track, stage1_score, stage2_quiz_score, lab_score, final_composite_score, final_status, recommended_grade, integrity_passed")
        .eq("screening_code", scr.screening_code)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      return jsonRes(req, {
        ok: true,
        screening: {
          screening_code: scr.screening_code,
          full_name: scr.full_name,
          email: scr.email,
          screening_score: scr.screening_score,
          screening_status: scr.screening_status,
          risk_tier: scr.risk_tier,
          quiz_unlocked: scr.quiz_unlocked,
          quiz_unlock_token: scr.quiz_unlocked ? scr.quiz_unlock_token : null,
          pillars: {
            identity: scr.identity_pillar_score,
            credit: scr.credit_pillar_score,
            legal: scr.legal_pillar_score,
            social_media: scr.social_media_score,
          },
          red_flags: scr.red_flags || [],
          yellow_flags: scr.yellow_flags || [],
          hr_review_notes: scr.hr_review_notes || null,
          hr_reviewed_at: scr.hr_reviewed_at || null,
        },
        candidate: existingCand || null,
      });
    }

    // -------------------------------------------------------------------------
    // 5. POST /stage1/start — HARD-GATED BY PRE-SCREENING QUALIFICATION!
    // -------------------------------------------------------------------------
    if (method === "POST" && fullPath === "/stage1/start") {
      const body = await req.json().catch(() => ({}));
      const policy = await getPolicy();
      const screeningCode = String(body.screening_code || "").trim().toUpperCase();
      const unlockToken = String(body.quiz_unlock_token || "").trim();

      if (!screeningCode) {
        return jsonRes(req, {
          ok: false,
          code: "SCREENING_REQUIRED",
          error: "Akses kuis TERKUNCI. Anda wajib menyelesaikan & lolos Tahap 1 Pra-Kualifikasi (SLIK/Kredit, Hukum/SKCK & Media Sosial) terlebih dahulu.",
        }, 403);
      }

      const { data: scr } = await db
        .from("recruitment_screenings")
        .select("*")
        .eq("screening_code", screeningCode)
        .maybeSingle();

      if (!scr) {
        return jsonRes(req, { ok: false, code: "SCREENING_NOT_FOUND", error: "Kode Screening tidak ditemukan." }, 404);
      }
      if (!scr.quiz_unlocked || !["auto_qualified", "hr_approved"].includes(String(scr.screening_status))) {
        const isPending = scr.screening_status === "pending_hr_review";
        return jsonRes(req, {
          ok: false,
          code: isPending ? "SCREENING_PENDING_HR" : "SCREENING_REJECTED",
          error: isPending
            ? "Akses kuis masih TERKUNCI menunggu verifikasi manual HR & Compliance atas riwayat kredit, hukum, dan media sosial Anda."
            : "Akses kuis DITOLAK karena pelamar tidak memenuhi standar kualifikasi latar belakang PT GIO910.",
        }, 403);
      }
      if (unlockToken && scr.quiz_unlock_token && unlockToken !== scr.quiz_unlock_token) {
        return jsonRes(req, { ok: false, code: "INVALID_UNLOCK_TOKEN", error: "Token pembuka kuis tidak valid." }, 403);
      }

      // Check if candidate already completed Stage 1 under this screening_code
      const { data: prevCand } = await db
        .from("recruitment_candidates")
        .select("candidate_code, final_status")
        .eq("screening_code", screeningCode)
        .maybeSingle();
      if (prevCand) {
        return jsonRes(req, {
          ok: false,
          code: "ALREADY_ASSESSED",
          candidate_code: prevCand.candidate_code,
          error: `Kode Screening ${screeningCode} sudah menyelesaikan Asesmen Kompetensi (Kode Kandidat: ${prevCand.candidate_code}). Gunakan menu Cek Status / Lanjutkan.`,
        }, 409);
      }

      const { data: allS1, error: qErr } = await db
        .from("recruitment_questions")
        .select("*")
        .eq("stage", 1)
        .eq("is_active", true)
        .eq("bank_version", "v2");

      if (qErr || !allS1 || allS1.length < 20) {
        return jsonRes(req, { ok: false, error: "Bank soal asesmen sedang tidak tersedia." }, 500);
      }

      const selected: RawQuestion[] = [];
      for (const cl of CLUSTERS) {
        const pool = allS1.filter((q) => q.dimension === cl && !q.is_knockout) as RawQuestion[];
        selected.push(...cryptoShuffle(pool).slice(0, policy.stage1_per_cluster_count));
      }
      const koPool = allS1.filter((q) => q.is_knockout || q.dimension === "integrity_knockout") as RawQuestion[];
      selected.push(...cryptoShuffle(koPool).slice(0, policy.stage1_knockout_count));

      const finalOrder = cryptoShuffle(selected);
      const { publicQuestions, optionOrderMap } = sanitizeQuestionsForExam(finalOrder, true);
      const timeLimitSec = policy.stage1_time_limit_min * 60;
      const expiresAt = new Date(Date.now() + (timeLimitSec + 90) * 1000).toISOString();

      const { data: examSess, error: sErr } = await db
        .from("recruitment_exam_sessions")
        .insert({
          stage: 1,
          track: "blind_competency",
          applicant_email: scr.email,
          question_ids: finalOrder.map((q) => q.id),
          option_order: optionOrderMap,
          time_limit_sec: timeLimitSec,
          expires_at: expiresAt,
          metadata: { screening_id: scr.id, screening_code: scr.screening_code },
        })
        .select("session_token, expires_at")
        .single();

      if (sErr || !examSess) {
        return jsonRes(req, { ok: false, error: "Gagal membuat sesi ujian: " + (sErr?.message || "unknown") }, 500);
      }

      return jsonRes(req, {
        ok: true,
        session_token: examSess.session_token,
        screening_code: scr.screening_code,
        applicant: { full_name: scr.full_name, email: scr.email, screening_score: scr.screening_score },
        time_limit_sec: timeLimitSec,
        expires_at: examSess.expires_at,
        question_count: publicQuestions.length,
        questions: publicQuestions,
      });
    }

    // -------------------------------------------------------------------------
    // 6. POST /stage1/submit — BLIND GRADING + AUTO-PLACEMENT (REVEALS POSITION!)
    // -------------------------------------------------------------------------
    if (method === "POST" && fullPath === "/stage1/submit") {
      const body = await req.json().catch(() => ({}));
      const policy = await getPolicy();
      const sessionToken = String(body.session_token || "").trim();
      const answers = (body.answers && typeof body.answers === "object") ? (body.answers as Record<string, string>) : {};
      const telemetry = (body.telemetry && typeof body.telemetry === "object") ? body.telemetry : {};

      if (!sessionToken) return jsonRes(req, { ok: false, error: "session_token wajib dikirim." }, 400);

      const { data: examSess } = await db
        .from("recruitment_exam_sessions")
        .select("*")
        .eq("session_token", sessionToken)
        .eq("stage", 1)
        .maybeSingle();

      if (!examSess) return jsonRes(req, { ok: false, error: "Sesi ujian tidak ditemukan." }, 404);
      if (examSess.submitted_at) return jsonRes(req, { ok: false, error: "Sesi ujian ini sudah pernah disubmit." }, 409);

      const meta = (examSess.metadata && typeof examSess.metadata === "object") ? (examSess.metadata as Record<string, string>) : {};
      const screeningCode = meta.screening_code || String(body.screening_code || "").trim().toUpperCase();
      const { data: scr } = await db
        .from("recruitment_screenings")
        .select("*")
        .eq("screening_code", screeningCode)
        .maybeSingle();

      if (!scr || !scr.quiz_unlocked) {
        return jsonRes(req, { ok: false, code: "SCREENING_LOCKED", error: "Akses ujian tidak terverifikasi pada gerbang Pra-Kualifikasi." }, 403);
      }

      const qIds = Array.isArray(examSess.question_ids) ? (examSess.question_ids as string[]) : [];
      const optMap = (examSess.option_order && typeof examSess.option_order === "object")
        ? (examSess.option_order as Record<string, Record<string, string>>)
        : {};

      const { data: qRows } = await db.from("recruitment_questions").select("*").in("id", qIds);
      const qById = new Map((qRows || []).map((q) => [q.id, q as RawQuestion]));

      const clusterEarned: Record<string, number> = {};
      const clusterMax: Record<string, number> = {};
      for (const cl of CLUSTERS) { clusterEarned[cl] = 0; clusterMax[cl] = 0; }

      let integrityPassedCount = 0;
      let integrityTotalCount = 0;
      let totalCorrect = 0;
      let totalQuestions = 0;
      let totalPointsEarned = 0;
      let totalPointsMax = 0;

      for (const qid of qIds) {
        const q = qById.get(qid);
        if (!q) continue;
        totalQuestions++;
        const chosenDisplay = String(answers[qid] || "").trim().toUpperCase();
        const realOptId = optMap[qid]?.[chosenDisplay] || chosenDisplay;
        const chosenOpt = (q.options || []).find((o) => String(o.id) === String(realOptId));
        const isCorrect = Boolean(chosenOpt?.is_correct);
        const pts = Number(q.points || 10);

        if (q.is_knockout || q.dimension === "integrity_knockout") {
          integrityTotalCount++;
          if (isCorrect) integrityPassedCount++;
        } else {
          const dim = String(q.dimension || "investment_trading");
          clusterMax[dim] = (clusterMax[dim] || 0) + pts;
          totalPointsMax += pts;
          if (isCorrect) {
            clusterEarned[dim] = (clusterEarned[dim] || 0) + pts;
            totalPointsEarned += pts;
            totalCorrect++;
          }
        }
      }

      const integrityPassed = integrityTotalCount > 0 && integrityPassedCount === integrityTotalCount;
      const clusterScores: Record<string, number> = {};
      for (const cl of CLUSTERS) {
        clusterScores[cl] = clusterMax[cl] > 0 ? Math.round((clusterEarned[cl] / clusterMax[cl]) * 100) : 0;
      }
      const overallScore = totalPointsMax > 0 ? Math.round((totalPointsEarned / totalPointsMax) * 100) : 0;

      const durationSec = Math.max(1, Math.round((Date.now() - new Date(examSess.started_at).getTime()) / 1000));
      const antiCheat = evaluateAntiCheat(durationSec, 150, examSess.time_limit_sec, telemetry);

      await db.from("recruitment_exam_sessions").update({
        submitted_at: new Date().toISOString(),
        duration_sec: durationSec,
        telemetry: antiCheat,
        server_score: overallScore,
        status: "graded",
      }).eq("id", examSess.id);

      // Rank clusters purely by objective competency score
      const rankedClusters = [...CLUSTERS]
        .map((cl) => ({ cluster: cl, score: clusterScores[cl] || 0 }))
        .sort((a, b) => b.score - a.score);

      const { data: divisions } = await db.from("recruitment_divisions").select("*").order("min_stage1_score", { ascending: false });
      const allDivs = divisions || [];

      let assignedDiv: Record<string, unknown> | null = null;
      let waitlistDiv: Record<string, unknown> | null = null;
      let winningCluster = rankedClusters[0]?.cluster || "investment_trading";
      let winningScore = rankedClusters[0]?.score || 0;
      let finalStatus = "rejected_stage1";
      let routingNote = "";

      if (!integrityPassed) {
        routingNote = `Diskualifikasi Otomatis — Gerbang Integritas gagal (${integrityPassedCount}/${integrityTotalCount}). Penempatan posisi tidak dapat diberikan.`;
      } else if (overallScore < policy.stage1_min_overall_score) {
        routingNote = `Belum memenuhi standar kompetensi lintas-domain minimum (${overallScore}% < ${policy.stage1_min_overall_score}%).`;
      } else {
        // Find strongest cluster that meets open division threshold
        for (const item of rankedClusters) {
          const clusterDivs = allDivs.filter((d) => d.cluster === item.cluster);
          const openMatch = clusterDivs.find(
            (d) => d.status === "open" && Number(d.quota_remaining || 0) > 0 && item.score >= Number(d.min_stage1_score || 72)
          );
          if (openMatch) {
            assignedDiv = openMatch;
            winningCluster = item.cluster;
            winningScore = item.score;
            // Check if a higher-tier waitlist division in the same cluster also qualified
            const waitMatch = clusterDivs.find(
              (d) => d.status === "waitlist" && item.score >= Number(d.min_stage1_score || 72)
            );
            if (waitMatch) waitlistDiv = waitMatch;
            break;
          } else {
            const waitOnly = clusterDivs.find(
              (d) => d.status === "waitlist" && item.score >= Number(d.min_stage1_score || 72)
            );
            if (waitOnly && !waitlistDiv) waitlistDiv = waitOnly;
          }
        }

        if (assignedDiv) {
          finalStatus = "stage1_passed";
          routingNote = `Penempatan Otomatis Berbasis Kompetensi: Anda memenuhi ambang batas klaster ${CLUSTER_LABEL[winningCluster]} (${winningScore}%) dan ditempatkan pada posisi ${assignedDiv.name} (Entitas ${assignedDiv.entity_code}). Silakan langsung lanjut ke Tahap Pendalaman Spesialis & Lab Praktik.`;
        } else if (waitlistDiv) {
          finalStatus = "waitlisted";
          routingNote = `Kompetensi memenuhi syarat (${winningScore}%), namun seluruh kursi terbuka pada klaster terkuat sedang penuh. Anda masuk daftar tunggu prioritas: ${waitlistDiv.name}.`;
        } else {
          finalStatus = "rejected_stage1";
          routingNote = `Skor klaster tertinggi Anda (${CLUSTER_LABEL[winningCluster]}: ${winningScore}%) belum mencapai ambang batas minimum divisi terbuka (≥ ${policy.stage1_pass_score}%).`;
        }
      }

      const grade = integrityPassed && assignedDiv ? recommendGrade(winningScore, overallScore) : "Belum Memenuhi Standar";
      const candidateCode = randCode("CAND");
      const session = await resolveSession(req);

      const { data: cand, error: cErr } = await db
        .from("recruitment_candidates")
        .insert({
          candidate_code: candidateCode,
          full_name: scr.full_name,
          email: scr.email,
          phone: scr.phone,
          applicant_type: session ? "internal_rotation" : "external",
          screening_id: scr.id,
          screening_code: scr.screening_code,
          screening_status: scr.screening_status,
          screening_score: scr.screening_score,
          stage1_score: winningScore,
          stage1_cluster_scores: clusterScores,
          assigned_division_code: assignedDiv ? String(assignedDiv.code) : null,
          assigned_track: assignedDiv ? String(assignedDiv.stage2_track) : null,
          waitlist_division_code: waitlistDiv ? String(waitlistDiv.code) : null,
          routing_note: routingNote,
          integrity_passed: integrityPassed,
          recommended_grade: grade,
          anti_cheat_flags: { stage1: antiCheat },
          stage1_submitted_at: new Date().toISOString(),
          final_status: finalStatus,
        })
        .select("*")
        .single();

      if (cErr || !cand) {
        return jsonRes(req, { ok: false, error: "Gagal menyimpan hasil kandidat: " + (cErr?.message || "unknown") }, 500);
      }

      return jsonRes(req, {
        ok: true,
        candidate_code: cand.candidate_code,
        screening_code: scr.screening_code,
        passed: finalStatus === "stage1_passed",
        integrity_passed: integrityPassed,
        integrity_score: `${integrityPassedCount}/${integrityTotalCount}`,
        overall_score: overallScore,
        winning_cluster: winningCluster,
        winning_cluster_label: CLUSTER_LABEL[winningCluster] || winningCluster,
        winning_score: winningScore,
        cluster_scores: clusterScores,
        recommended_grade: grade,
        assigned_division: assignedDiv
          ? {
              code: assignedDiv.code,
              name: assignedDiv.name,
              entity_code: assignedDiv.entity_code,
              cluster: assignedDiv.cluster,
              cluster_label: CLUSTER_LABEL[String(assignedDiv.cluster)] || assignedDiv.cluster,
              stage2_track: assignedDiv.stage2_track,
              lab_meta: TRACK_META[String(assignedDiv.stage2_track)] || null,
              salary_band: assignedDiv.salary_band,
              description: assignedDiv.description,
              min_stage2_score: assignedDiv.min_stage2_score,
            }
          : null,
        waitlist_division: waitlistDiv ? { code: waitlistDiv.code, name: waitlistDiv.name } : null,
        routing_note: routingNote,
        final_status: finalStatus,
        anti_cheat: antiCheat,
      });
    }

    // -------------------------------------------------------------------------
    // 7. POST /select-division — PERMANENTLY BLOCKED
    // -------------------------------------------------------------------------
    if (fullPath === "/select-division") {
      return jsonRes(req, {
        ok: false,
        code: "SELF_SELECTION_DISABLED",
        error: "Pemilihan divisi oleh pelamar dinonaktifkan permanen. Penempatan posisi ditentukan 100% dari hasil asesmen kompetensi.",
      }, 403);
    }

    // -------------------------------------------------------------------------
    // 8. POST /stage2/start — SPECIALIST EXAM FOR SERVER-ASSIGNED DIVISION ONLY
    // -------------------------------------------------------------------------
    if (method === "POST" && fullPath === "/stage2/start") {
      const body = await req.json().catch(() => ({}));
      const policy = await getPolicy();
      const candCode = String(body.candidate_code || "").trim().toUpperCase();
      if (!candCode) return jsonRes(req, { ok: false, error: "Kode Kandidat wajib diisi." }, 400);

      const { data: cand } = await db
        .from("recruitment_candidates")
        .select("*")
        .eq("candidate_code", candCode)
        .maybeSingle();

      if (!cand) return jsonRes(req, { ok: false, error: "Kandidat tidak ditemukan." }, 404);
      if (!cand.integrity_passed || !cand.assigned_division_code || !cand.assigned_track) {
        return jsonRes(req, {
          ok: false,
          code: "STAGE1_NOT_PASSED",
          error: "Tahap Spesialis terkunci karena kandidat belum lolos Asesmen Kompetensi & Gerbang Integritas.",
        }, 403);
      }
      if (cand.stage2_submitted_at) {
        return jsonRes(req, {
          ok: false,
          code: "STAGE2_ALREADY_DONE",
          error: "Ujian Spesialis Tahap 3A sudah diselesaikan. Silakan lanjutkan langsung ke Lab Simulasi Praktik Tahap 3B.",
        }, 409);
      }

      const { data: div } = await db
        .from("recruitment_divisions")
        .select("*")
        .eq("code", cand.assigned_division_code)
        .maybeSingle();

      const { data: s2Pool } = await db
        .from("recruitment_questions")
        .select("*")
        .eq("stage", 2)
        .eq("track", cand.assigned_track)
        .eq("is_active", true)
        .eq("bank_version", "v2");

      if (!s2Pool || s2Pool.length === 0) {
        return jsonRes(req, { ok: false, error: `Bank soal spesialis untuk track ${cand.assigned_track} tidak tersedia.` }, 500);
      }

      const picked = cryptoShuffle(s2Pool as RawQuestion[]).slice(0, policy.stage2_question_count);
      const { publicQuestions, optionOrderMap } = sanitizeQuestionsForExam(picked, false);
      const timeLimitSec = policy.stage2_time_limit_min * 60;
      const expiresAt = new Date(Date.now() + (timeLimitSec + 90) * 1000).toISOString();

      const { data: examSess, error: sErr } = await db
        .from("recruitment_exam_sessions")
        .insert({
          stage: 2,
          track: cand.assigned_track,
          candidate_id: cand.id,
          applicant_email: cand.email,
          question_ids: picked.map((q) => q.id),
          option_order: optionOrderMap,
          time_limit_sec: timeLimitSec,
          expires_at: expiresAt,
        })
        .select("session_token, expires_at")
        .single();

      if (sErr || !examSess) {
        return jsonRes(req, { ok: false, error: "Gagal memulai sesi ujian spesialis." }, 500);
      }

      return jsonRes(req, {
        ok: true,
        session_token: examSess.session_token,
        candidate_code: cand.candidate_code,
        assigned_division: div || { code: cand.assigned_division_code, stage2_track: cand.assigned_track },
        track: cand.assigned_track,
        lab_meta: TRACK_META[String(cand.assigned_track)] || null,
        time_limit_sec: timeLimitSec,
        expires_at: examSess.expires_at,
        question_count: publicQuestions.length,
        questions: publicQuestions,
      });
    }

    // -------------------------------------------------------------------------
    // 9. POST /stage2/submit — SERVER-SIDE SPECIALIST GRADING + CRITICAL PENALTY
    // -------------------------------------------------------------------------
    if (method === "POST" && fullPath === "/stage2/submit") {
      const body = await req.json().catch(() => ({}));
      const sessionToken = String(body.session_token || "").trim();
      const answers = (body.answers && typeof body.answers === "object") ? (body.answers as Record<string, string>) : {};
      const telemetry = (body.telemetry && typeof body.telemetry === "object") ? body.telemetry : {};

      if (!sessionToken) return jsonRes(req, { ok: false, error: "session_token wajib dikirim." }, 400);

      const { data: examSess } = await db
        .from("recruitment_exam_sessions")
        .select("*")
        .eq("session_token", sessionToken)
        .eq("stage", 2)
        .maybeSingle();

      if (!examSess) return jsonRes(req, { ok: false, error: "Sesi ujian spesialis tidak ditemukan." }, 404);
      if (examSess.submitted_at) return jsonRes(req, { ok: false, error: "Sesi ini sudah disubmit." }, 409);

      const { data: cand } = await db
        .from("recruitment_candidates")
        .select("*")
        .eq("id", examSess.candidate_id)
        .maybeSingle();
      if (!cand) return jsonRes(req, { ok: false, error: "Kandidat tidak ditemukan." }, 404);

      const qIds = Array.isArray(examSess.question_ids) ? (examSess.question_ids as string[]) : [];
      const optMap = (examSess.option_order && typeof examSess.option_order === "object")
        ? (examSess.option_order as Record<string, Record<string, string>>)
        : {};
      const { data: qRows } = await db.from("recruitment_questions").select("*").in("id", qIds);
      const qById = new Map((qRows || []).map((q) => [q.id, q as RawQuestion]));

      let earned = 0;
      let maxPts = 0;
      let penaltyPts = 0;
      let criticalErrors = 0;
      let correctCount = 0;
      const review: Array<{ category: string; correct: boolean; catastrophic: boolean; explanation: string }> = [];

      for (const qid of qIds) {
        const q = qById.get(qid);
        if (!q) continue;
        const pts = Number(q.points || 10);
        maxPts += pts;
        const chosenDisplay = String(answers[qid] || "").trim().toUpperCase();
        const realOptId = optMap[qid]?.[chosenDisplay] || chosenDisplay;
        const chosenOpt = (q.options || []).find((o) => String(o.id) === String(realOptId));
        const isCorrect = Boolean(chosenOpt?.is_correct);
        const isCatastrophic = Boolean(chosenOpt?.is_catastrophic);

        if (isCorrect) {
          earned += pts;
          correctCount++;
        } else if (isCatastrophic) {
          penaltyPts += Number(q.critical_penalty || 6);
          criticalErrors++;
        }
        review.push({
          category: q.category,
          correct: isCorrect,
          catastrophic: isCatastrophic,
          explanation: q.explanation || "",
        });
      }

      const rawPct = maxPts > 0 ? Math.round((earned / maxPts) * 100) : 0;
      const finalScore = Math.max(0, Math.min(100, rawPct - penaltyPts));
      const durationSec = Math.max(1, Math.round((Date.now() - new Date(examSess.started_at).getTime()) / 1000));
      const antiCheat = evaluateAntiCheat(durationSec, 60, examSess.time_limit_sec, telemetry);

      await db.from("recruitment_exam_sessions").update({
        submitted_at: new Date().toISOString(),
        duration_sec: durationSec,
        telemetry: antiCheat,
        server_score: finalScore,
        status: "graded",
      }).eq("id", examSess.id);

      const prevFlags = (cand.anti_cheat_flags && typeof cand.anti_cheat_flags === "object") ? cand.anti_cheat_flags : {};
      const labUnlocked = finalScore >= 60; // Must achieve baseline specialist understanding before entering Practical Lab
      const nextStatus = labUnlocked ? "stage2_lab_pending" : "rejected_stage2";

      await db.from("recruitment_candidates").update({
        stage2_quiz_score: finalScore,
        stage2_combined_score: finalScore,
        stage2_submitted_at: new Date().toISOString(),
        anti_cheat_flags: { ...prevFlags, stage2: antiCheat },
        final_status: nextStatus,
      }).eq("id", cand.id);

      return jsonRes(req, {
        ok: true,
        candidate_code: cand.candidate_code,
        track: cand.assigned_track,
        lab_meta: TRACK_META[String(cand.assigned_track)] || null,
        raw_score: rawPct,
        penalty_points: penaltyPts,
        critical_errors: criticalErrors,
        stage2_quiz_score: finalScore,
        correct_count: correctCount,
        total_questions: qIds.length,
        lab_unlocked: labUnlocked,
        final_status: nextStatus,
        anti_cheat: antiCheat,
        review,
      });
    }

    // -------------------------------------------------------------------------
    // 10. POST /lab/start — DYNAMIC WORK-SAMPLE LAB FOR ALL 6 CLUSTERS
    // -------------------------------------------------------------------------
    if (method === "POST" && fullPath === "/lab/start") {
      const body = await req.json().catch(() => ({}));
      const session = await resolveSession(req);
      const previewTrack = String(body.preview_track || "").trim();

      // HR Admin Preview Mode for any of the 6 labs
      if (session?.isAdmin && previewTrack && TRACK_META[previewTrack]) {
        if (previewTrack === "trading_sim") {
          return jsonRes(req, {
            ok: true,
            preview_mode: true,
            track: "trading_sim",
            lab_meta: TRACK_META.trading_sim,
            lab_type: "interactive_trading_canvas",
          });
        }
        return jsonRes(req, {
          ok: true,
          preview_mode: true,
          track: previewTrack,
          lab_meta: TRACK_META[previewTrack],
          lab_type: "structured_workbench",
          scenario: sanitizeLabForClient(LAB_SCENARIOS[previewTrack]),
        });
      }

      const candCode = String(body.candidate_code || "").trim().toUpperCase();
      if (!candCode) return jsonRes(req, { ok: false, error: "Kode Kandidat wajib diisi untuk membuka Lab Praktik." }, 400);

      const { data: cand } = await db
        .from("recruitment_candidates")
        .select("*")
        .eq("candidate_code", candCode)
        .maybeSingle();

      if (!cand) return jsonRes(req, { ok: false, error: "Kandidat tidak ditemukan." }, 404);
      if (!cand.integrity_passed || !cand.assigned_track) {
        return jsonRes(req, { ok: false, code: "LAB_LOCKED", error: "Lab Praktik terkunci. Selesaikan Pra-Kualifikasi & Asesmen Kompetensi terlebih dahulu." }, 403);
      }
      if (!cand.stage2_submitted_at || Number(cand.stage2_quiz_score || 0) < 60) {
        return jsonRes(req, {
          ok: false,
          code: "SPECIALIST_REQUIRED",
          error: "Lab Praktik terkunci. Selesaikan Ujian Spesialis (minimal skor 60) sebelum memasuki Lab Praktik.",
        }, 403);
      }
      if (cand.lab_submitted_at) {
        return jsonRes(req, {
          ok: false,
          code: "LAB_ALREADY_SUBMITTED",
          error: "Lab Praktik untuk kandidat ini sudah diselesaikan & dinilai. Lihat hasil lengkap pada Kartu Skor.",
        }, 409);
      }

      const track = String(cand.assigned_track);
      const policy = await getPolicy();
      const timeLimitSec = policy.lab_time_limit_sec;
      const expiresAt = new Date(Date.now() + (timeLimitSec + 120) * 1000).toISOString();

      const { data: labSess, error: lErr } = await db
        .from("recruitment_exam_sessions")
        .insert({
          stage: 3,
          track,
          candidate_id: cand.id,
          applicant_email: cand.email,
          question_ids: [track],
          option_order: {},
          time_limit_sec: timeLimitSec,
          expires_at: expiresAt,
        })
        .select("session_token, expires_at")
        .single();

      if (lErr || !labSess) {
        return jsonRes(req, { ok: false, error: "Gagal membuka sesi Lab Praktik." }, 500);
      }

      if (track === "trading_sim") {
        return jsonRes(req, {
          ok: true,
          session_token: labSess.session_token,
          candidate_code: cand.candidate_code,
          track,
          lab_type: "interactive_trading_canvas",
          lab_meta: TRACK_META.trading_sim,
          time_limit_sec: timeLimitSec,
          expires_at: labSess.expires_at,
        });
      }

      const scenario = LAB_SCENARIOS[track];
      if (!scenario) return jsonRes(req, { ok: false, error: `Skenario lab ${track} belum dikonfigurasi.` }, 500);

      return jsonRes(req, {
        ok: true,
        session_token: labSess.session_token,
        candidate_code: cand.candidate_code,
        track,
        lab_type: "structured_workbench",
        lab_meta: TRACK_META[track],
        time_limit_sec: scenario.time_limit_sec,
        expires_at: labSess.expires_at,
        scenario: sanitizeLabForClient(scenario),
      });
    }

    // -------------------------------------------------------------------------
    // 11. POST /lab/submit — 100% SERVER-SIDE GRADING FOR 5 WORKBENCH LABS
    // -------------------------------------------------------------------------
    if (method === "POST" && fullPath === "/lab/submit") {
      const body = await req.json().catch(() => ({}));
      const sessionToken = String(body.session_token || "").trim();
      const answers = (body.answers && typeof body.answers === "object") ? (body.answers as Record<string, unknown>) : {};
      const telemetry = (body.telemetry && typeof body.telemetry === "object") ? body.telemetry : {};

      if (!sessionToken) return jsonRes(req, { ok: false, error: "session_token lab wajib dikirim." }, 400);

      const { data: labSess } = await db
        .from("recruitment_exam_sessions")
        .select("*")
        .eq("session_token", sessionToken)
        .eq("stage", 3)
        .maybeSingle();

      if (!labSess) return jsonRes(req, { ok: false, error: "Sesi Lab Praktik tidak ditemukan." }, 404);
      if (labSess.submitted_at) return jsonRes(req, { ok: false, error: "Lab Praktik ini sudah disubmit." }, 409);

      const { data: cand } = await db
        .from("recruitment_candidates")
        .select("*")
        .eq("id", labSess.candidate_id)
        .maybeSingle();
      if (!cand) return jsonRes(req, { ok: false, error: "Kandidat tidak ditemukan." }, 404);

      const track = String(labSess.track);
      const scenario = LAB_SCENARIOS[track];
      if (!scenario) return jsonRes(req, { ok: false, error: `Grader untuk track ${track} tidak tersedia.` }, 400);

      const graded = gradeLabSubmission(scenario, answers);
      const durationSec = Math.max(1, Math.round((Date.now() - new Date(labSess.started_at).getTime()) / 1000));
      const antiCheat = evaluateAntiCheat(durationSec, 45, labSess.time_limit_sec, telemetry);

      await db.from("recruitment_exam_sessions").update({
        submitted_at: new Date().toISOString(),
        duration_sec: durationSec,
        telemetry: antiCheat,
        server_score: graded.final_score,
        status: "graded",
      }).eq("id", labSess.id);

      const { data: div } = await db
        .from("recruitment_divisions")
        .select("min_stage2_score")
        .eq("code", cand.assigned_division_code)
        .maybeSingle();

      const policy = await getPolicy();
      const minS2 = Number(div?.min_stage2_score || policy.stage2_pass_score);
      const combinedStage2 = Number(((Number(cand.stage2_quiz_score || 0) * 0.5) + (graded.final_score * 0.5)).toFixed(2));
      const composite = computeCompositeScore(
        Number(cand.screening_score || 80),
        Number(cand.stage1_score || 0),
        Number(cand.stage2_quiz_score || 0),
        graded.final_score
      );
      const passedFinal = combinedStage2 >= minS2 && graded.final_score >= policy.lab_passing_score;
      const finalStatus = passedFinal ? "ready_for_interview" : "stage2_review";
      const prevFlags = (cand.anti_cheat_flags && typeof cand.anti_cheat_flags === "object") ? cand.anti_cheat_flags : {};

      await db.from("recruitment_candidates").update({
        lab_track: track,
        lab_score: graded.final_score,
        lab_result: { ...graded, duration_sec: durationSec },
        lab_submitted_at: new Date().toISOString(),
        stage2_sim_score: graded.final_score,
        stage2_combined_score: combinedStage2,
        final_composite_score: composite,
        anti_cheat_flags: { ...prevFlags, lab: antiCheat },
        final_status: finalStatus,
      }).eq("id", cand.id);

      return jsonRes(req, {
        ok: true,
        candidate_code: cand.candidate_code,
        track,
        lab_score: graded.final_score,
        raw_score: graded.raw_score,
        penalty_points: graded.penalty_points,
        critical_errors: graded.critical_errors,
        stage2_combined_score: combinedStage2,
        final_composite_score: composite,
        passed_final: passedFinal,
        final_status: finalStatus,
        breakdown: graded.breakdown,
        anti_cheat: antiCheat,
      });
    }

    // -------------------------------------------------------------------------
    // 12. POST /trading-sim/submit — SERVER-VALIDATED TRADING SIMULATOR LAB
    // -------------------------------------------------------------------------
    if (method === "POST" && fullPath === "/trading-sim/submit") {
      const body = await req.json().catch(() => ({}));
      const candCode = String(body.candidate_code || "").trim().toUpperCase();
      if (!candCode) {
        return jsonRes(req, { ok: false, code: "CANDIDATE_REQUIRED", error: "Live Trading Simulator hanya untuk kandidat terverifikasi pada klaster Investasi & Trading." }, 403);
      }

      const { data: cand } = await db
        .from("recruitment_candidates")
        .select("*")
        .eq("candidate_code", candCode)
        .maybeSingle();

      if (!cand) return jsonRes(req, { ok: false, error: "Kandidat tidak ditemukan." }, 404);
      if (!cand.integrity_passed || cand.assigned_track !== "trading_sim" || !cand.stage2_submitted_at) {
        return jsonRes(req, {
          ok: false,
          code: "TRADING_LAB_LOCKED",
          error: "Trading Simulator terkunci. Hanya terbuka untuk kandidat klaster Investasi & Trading yang telah lolos Pra-Kualifikasi, Asesmen Kompetensi, dan Ujian Spesialis.",
        }, 403);
      }

      const trades = Array.isArray(body.trades) ? body.trades : [];
      const policy = await getPolicy();
      if (trades.length < policy.trading_sim_min_trades) {
        return jsonRes(req, { ok: false, error: `Minimal ${policy.trading_sim_min_trades} transaksi selesai diperlukan.` }, 400);
      }

      const startingCapital = Number(body.starting_capital_idr || policy.trading_sim_starting_capital_idr);
      const endingEquity = Number(body.ending_equity_idr ?? body.final_equity_idr ?? startingCapital);
      const returnPct = Number(((endingEquity - startingCapital) / startingCapital * 100).toFixed(2));
      const maxDdPct = Number(body.max_drawdown_pct || 0);
      const winCount = trades.filter((t: Record<string, unknown>) => Number(t.pnl_idr || 0) > 0).length;
      const winRatePct = Number(((winCount / trades.length) * 100).toFixed(1));
      const ipsViolations = Number(body.ips_violations || 0);

      // Server-side deterministic Trading Simulator grading
      let simScore = 55;
      simScore += Math.max(-20, Math.min(25, Math.round(returnPct * 3)));
      simScore += Math.round((winRatePct - 45) * 0.25);
      if (maxDdPct <= 5) simScore += 10;
      else if (maxDdPct <= 10) simScore += 5;
      else simScore -= Math.round((maxDdPct - 10) * 3);
      simScore -= ipsViolations * 10;
      simScore = Math.max(0, Math.min(100, simScore));

      const { data: tsess, error: tErr } = await db
        .from("recruitment_trading_sessions")
        .insert({
          candidate_id: cand.id,
          starting_capital_idr: startingCapital,
          ending_equity_idr: endingEquity,
          return_pct: returnPct,
          max_drawdown_pct: maxDdPct,
          win_rate_pct: winRatePct,
          trades_count: trades.length,
          ips_violations: ipsViolations,
          sim_score: simScore,
          status: "completed",
        })
        .select("*")
        .single();

      if (tErr || !tsess) {
        return jsonRes(req, { ok: false, error: "Gagal menyimpan sesi trading simulator: " + (tErr?.message || "unknown") }, 500);
      }

      if (trades.length > 0) {
        await db.from("recruitment_trading_trades").insert(
          trades.slice(0, 100).map((t: Record<string, unknown>) => ({
            session_id: tsess.id,
            candidate_id: cand.id,
            symbol: String(t.symbol || "BBCA"),
            side: String(t.side || "LONG"),
            qty: Number(t.qty || 1),
            entry_price: Number(t.entry_price || 0),
            exit_price: Number(t.exit_price || 0),
            pnl_idr: Number(t.pnl_idr || 0),
            ips_compliant: t.ips_compliant !== false,
            rationale: String(t.rationale || "").slice(0, 300),
          }))
        );
      }

      const { data: div } = await db
        .from("recruitment_divisions")
        .select("min_stage2_score")
        .eq("code", cand.assigned_division_code)
        .maybeSingle();

      const minS2 = Number(div?.min_stage2_score || policy.stage2_pass_score);
      const combinedStage2 = Number(((Number(cand.stage2_quiz_score || 0) * 0.5) + (simScore * 0.5)).toFixed(2));
      const composite = computeCompositeScore(
        Number(cand.screening_score || 80),
        Number(cand.stage1_score || 0),
        Number(cand.stage2_quiz_score || 0),
        simScore
      );
      const passedFinal = combinedStage2 >= minS2 && simScore >= policy.lab_passing_score && maxDdPct <= policy.trading_sim_max_drawdown_pct;
      const finalStatus = passedFinal ? "ready_for_interview" : "stage2_review";

      await db.from("recruitment_candidates").update({
        lab_track: "trading_sim",
        lab_score: simScore,
        lab_result: { return_pct: returnPct, max_drawdown_pct: maxDdPct, win_rate_pct: winRatePct, ips_violations: ipsViolations, trades_count: trades.length },
        lab_submitted_at: new Date().toISOString(),
        stage2_sim_score: simScore,
        stage2_combined_score: combinedStage2,
        final_composite_score: composite,
        final_status: finalStatus,
      }).eq("id", cand.id);

      return jsonRes(req, {
        ok: true,
        candidate_code: cand.candidate_code,
        sim_score: simScore,
        lab_score: simScore,
        return_pct: returnPct,
        max_drawdown_pct: maxDdPct,
        win_rate_pct: winRatePct,
        ips_violations: ipsViolations,
        stage2_combined_score: combinedStage2,
        final_composite_score: composite,
        passed_final: passedFinal,
        final_status: finalStatus,
      });
    }

    // -------------------------------------------------------------------------
    // 13. GET /candidate?code=CAND-... (or SCR-...) — UNIFIED SCORECARD LOOKUP
    // -------------------------------------------------------------------------
    if (method === "GET" && fullPath === "/candidate") {
      const code = (url.searchParams.get("code") || "").trim().toUpperCase();
      if (!code) return jsonRes(req, { ok: false, error: "Masukkan Kode Kandidat (CAND-...) atau Kode Screening (SCR-...)." }, 400);

      let cand = null;
      let scr = null;

      if (code.startsWith("SCR-")) {
        const { data: s } = await db.from("recruitment_screenings").select("*").eq("screening_code", code).maybeSingle();
        scr = s;
        if (s) {
          const { data: c } = await db.from("recruitment_candidates").select("*").eq("screening_code", code).order("created_at", { ascending: false }).limit(1).maybeSingle();
          cand = c;
        }
      } else {
        const { data: c } = await db.from("recruitment_candidates").select("*").eq("candidate_code", code).maybeSingle();
        cand = c;
        if (c?.screening_code) {
          const { data: s } = await db.from("recruitment_screenings").select("*").eq("screening_code", c.screening_code).maybeSingle();
          scr = s;
        }
      }

      if (!cand && !scr) return jsonRes(req, { ok: false, error: "Kode tidak ditemukan." }, 404);

      let assignedDiv = null;
      let tradingSessions: unknown[] = [];
      let trades: unknown[] = [];

      if (cand) {
        if (cand.assigned_division_code) {
          const { data: d } = await db.from("recruitment_divisions").select("*").eq("code", cand.assigned_division_code).maybeSingle();
          assignedDiv = d;
        }
        const [tsRes, trRes] = await Promise.all([
          db.from("recruitment_trading_sessions").select("*").eq("candidate_id", cand.id).order("created_at", { ascending: false }).limit(3),
          db.from("recruitment_trading_trades").select("*").eq("candidate_id", cand.id).order("created_at", { ascending: false }).limit(30),
        ]);
        tradingSessions = tsRes.data || [];
        trades = trRes.data || [];
      }

      return jsonRes(req, {
        ok: true,
        screening: scr
          ? {
              screening_code: scr.screening_code,
              full_name: scr.full_name,
              email: scr.email,
              screening_score: scr.screening_score,
              screening_status: scr.screening_status,
              risk_tier: scr.risk_tier,
              quiz_unlocked: scr.quiz_unlocked,
              quiz_unlock_token: scr.quiz_unlocked ? scr.quiz_unlock_token : null,
              pillars: {
                identity: scr.identity_pillar_score,
                credit: scr.credit_pillar_score,
                legal: scr.legal_pillar_score,
                social_media: scr.social_media_score,
              },
              red_flags: scr.red_flags || [],
              yellow_flags: scr.yellow_flags || [],
              hr_review_notes: scr.hr_review_notes || null,
            }
          : null,
        candidate: cand,
        assigned_division: assignedDiv,
        trading_sessions: tradingSessions,
        trades,
      });
    }

    // =========================================================================
    // HR & MANAGEMENT ADMIN ENDPOINTS (STRICT RBAC: Pemilik / Manajemen ONLY)
    // =========================================================================
    if (fullPath.startsWith("/admin/")) {
      const session = await resolveSession(req);
      if (!session || !session.isAdmin) {
        return jsonRes(req, { ok: false, error: "Akses ditolak. Hanya Pemilik atau Manajemen terautentikasi Biometrik/SSO." }, 403);
      }

      // GET /admin/dashboard
      if (method === "GET" && fullPath === "/admin/dashboard") {
        const [scrRes, candRes, divRes, policy] = await Promise.all([
          db.from("recruitment_screenings").select("*").order("created_at", { ascending: false }).limit(150),
          db.from("recruitment_candidates").select("*").order("created_at", { ascending: false }).limit(150),
          db.from("recruitment_divisions").select("*").order("code"),
          getPolicy(),
        ]);
        return jsonRes(req, {
          ok: true,
          policy,
          screenings: scrRes.data || [],
          candidates: candRes.data || [],
          divisions: divRes.data || [],
        });
      }

      // POST /admin/screening-decision — HR Approve/Reject Pre-Qualification & Unlock Quiz
      if (method === "POST" && fullPath === "/admin/screening-decision") {
        const body = await req.json().catch(() => ({}));
        const screeningId = String(body.screening_id || "").trim();
        const screeningCode = String(body.screening_code || "").trim().toUpperCase();
        const decision = String(body.decision || "").trim(); // hr_approved | rejected | pending_hr_review
        const notes = String(body.notes || "").trim().slice(0, 500);

        if (!["hr_approved", "rejected", "pending_hr_review"].includes(decision)) {
          return jsonRes(req, { ok: false, error: "Decision harus hr_approved, rejected, atau pending_hr_review." }, 400);
        }

        let query = db.from("recruitment_screenings").select("*");
        if (screeningId) query = query.eq("id", screeningId);
        else if (screeningCode) query = query.eq("screening_code", screeningCode);
        else return jsonRes(req, { ok: false, error: "screening_id atau screening_code wajib." }, 400);

        const { data: scr } = await query.maybeSingle();
        if (!scr) return jsonRes(req, { ok: false, error: "Data screening tidak ditemukan." }, 404);

        const unlock = decision === "hr_approved";
        const newToken = unlock ? (scr.quiz_unlock_token || crypto.randomUUID()) : null;

        const { data: updated, error } = await db
          .from("recruitment_screenings")
          .update({
            screening_status: decision,
            quiz_unlocked: unlock,
            quiz_unlock_token: newToken,
            hr_reviewer: `${session.user.name} (${session.role})`,
            hr_review_notes: notes || (unlock ? "Diverifikasi & disetujui HR — Akses Kuis dibuka." : "Ditolak oleh HR/Compliance."),
            hr_reviewed_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          })
          .eq("id", scr.id)
          .select("*")
          .single();

        if (error) return jsonRes(req, { ok: false, error: error.message }, 500);
        return jsonRes(req, { ok: true, screening: updated });
      }

      // POST /admin/policy — Toggle auto_plus_flag_review vs manual_hr_gate_only
      if (method === "POST" && fullPath === "/admin/policy") {
        const body = await req.json().catch(() => ({}));
        const mode = String(body.screening_approval_mode || "").trim();
        if (!["auto_plus_flag_review", "manual_hr_gate_only"].includes(mode)) {
          return jsonRes(req, { ok: false, error: "Mode harus auto_plus_flag_review atau manual_hr_gate_only." }, 400);
        }
        const current = await getPolicy();
        const nextVal = {
          ...current,
          screening_approval_mode: mode,
          updated_by: session.user.email,
          updated_at: new Date().toISOString(),
        };
        const { error } = await db
          .from("configurations")
          .update({ value: nextVal, updated_at: new Date().toISOString() })
          .eq("key", "RECRUITMENT_POLICY");
        if (error) return jsonRes(req, { ok: false, error: error.message }, 500);
        return jsonRes(req, { ok: true, policy: nextVal });
      }

      // POST /admin/decision — Final HR Decision on Candidate
      if (method === "POST" && fullPath === "/admin/decision") {
        const body = await req.json().catch(() => ({}));
        const candidateId = String(body.candidate_id || "").trim();
        const candidateCode = String(body.candidate_code || "").trim().toUpperCase();
        const finalStatus = String(body.final_status || "").trim();
        const hrNotes = String(body.hr_notes || "").trim().slice(0, 500);

        if (!["interview", "hired", "waitlisted", "rejected"].includes(finalStatus)) {
          return jsonRes(req, { ok: false, error: "Status keputusan tidak valid." }, 400);
        }

        let q = db.from("recruitment_candidates").select("*");
        if (candidateId) q = q.eq("id", candidateId);
        else if (candidateCode) q = q.eq("candidate_code", candidateCode);
        else return jsonRes(req, { ok: false, error: "candidate_id atau candidate_code wajib." }, 400);

        const { data: cand } = await q.maybeSingle();
        if (!cand) return jsonRes(req, { ok: false, error: "Kandidat tidak ditemukan." }, 404);

        const wasHired = cand.final_status === "hired";
        if (finalStatus === "hired" && !wasHired && cand.assigned_division_code) {
          const { data: div } = await db.from("recruitment_divisions").select("*").eq("code", cand.assigned_division_code).maybeSingle();
          if (div && Number(div.quota_remaining || 0) > 0) {
            const newFilled = Number(div.quota_filled || 0) + 1;
            const newRem = Math.max(0, Number(div.quota_total || 0) - newFilled);
            await db.from("recruitment_divisions").update({
              quota_filled: newFilled,
              quota_remaining: newRem,
              status: newRem === 0 ? "waitlist" : div.status,
              updated_at: new Date().toISOString(),
            }).eq("code", div.code);
          }
        }

        const { data: updated, error } = await db
          .from("recruitment_candidates")
          .update({
            final_status: finalStatus,
            hr_notes: hrNotes || `Keputusan HR (${session.user.name}): ${finalStatus}`,
          })
          .eq("id", cand.id)
          .select("*")
          .single();

        if (error) return jsonRes(req, { ok: false, error: error.message }, 500);
        return jsonRes(req, { ok: true, candidate: updated });
      }

      // POST /admin/quota — Update internal division quotas & thresholds
      if (method === "POST" && fullPath === "/admin/quota") {
        const body = await req.json().catch(() => ({}));
        const code = String(body.code || "").trim().toUpperCase();
        if (!code) return jsonRes(req, { ok: false, error: "Kode divisi wajib." }, 400);

        const { data: existing } = await db.from("recruitment_divisions").select("*").eq("code", code).maybeSingle();
        if (!existing) return jsonRes(req, { ok: false, error: "Divisi tidak ditemukan." }, 404);

        const qt = body.quota_total !== undefined ? Math.max(0, Number(body.quota_total)) : Number(existing.quota_total);
        const qf = body.quota_filled !== undefined ? Math.max(0, Math.min(qt, Number(body.quota_filled))) : Number(existing.quota_filled);
        const qr = Math.max(0, qt - qf);
        const st = body.status && ["open", "waitlist", "closed"].includes(String(body.status)) ? String(body.status) : (qr > 0 ? "open" : "waitlist");
        const m1 = body.min_stage1_score !== undefined ? Math.max(50, Math.min(95, Number(body.min_stage1_score))) : existing.min_stage1_score;
        const m2 = body.min_stage2_score !== undefined ? Math.max(50, Math.min(95, Number(body.min_stage2_score))) : existing.min_stage2_score;

        const { data: updated, error } = await db
          .from("recruitment_divisions")
          .update({
            quota_total: qt,
            quota_filled: qf,
            quota_remaining: qr,
            status: st,
            min_stage1_score: m1,
            min_stage2_score: m2,
            updated_at: new Date().toISOString(),
          })
          .eq("code", code)
          .select("*")
          .single();

        if (error) return jsonRes(req, { ok: false, error: error.message }, 500);
        return jsonRes(req, { ok: true, division: updated });
      }
    }

    return jsonRes(req, { ok: false, error: `Endpoint ${method} ${fullPath} tidak ditemukan.` }, 404);
  } catch (err) {
    console.error("gio910-career error:", err);
    return jsonRes(req, { ok: false, error: err instanceof Error ? err.message : String(err) }, 500);
  }
});
