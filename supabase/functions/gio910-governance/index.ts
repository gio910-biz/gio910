// =============================================================================
// GIO910 External Governance, Corporate Secretariat (Tata Naskah Dinas),
// Audit-Ready Compliance Calendar, Government Relations, PR & ESG
// Edge Function: gio910-governance v1.0.0 (Supabase dttclgkjfiwcovvqrckw)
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

const ENTITY_DIRECTORY: Record<string, { name: string; tagline: string; web: string }> = {
  "ENT-HOLD": { name: "PT GIO910 HOLDING INVESTASI (Perseroan Terbatas Tertutup)", tagline: "Holding Investasi Induk · Tata Kelola & Alokasi Modal (PSAK 65)", web: "https://gio910.biz.id" },
  "ENT-GERAI": { name: "PT GERAI INOVASI OLAHAN (GIO910)", tagline: "Omnichannel Retail, Smart Vending Machine, POS & PUDO Dropbox", web: "https://gio910.biz.id/gerai.html" },
  "ENT-SSKAI": { name: "PT SENTRA SISTEM & KANTOR AI GIO910", tagline: "Shared Services, Teknologi Zero-Trust, AI Ops, Keuangan & SDM", web: "https://gio910.biz.id/rcos.html" },
  "ENT-DIGIP": { name: "PT DIGITAL & KEKAYAAN INTELEKTUAL GIO910", tagline: "Bisnis Digital, Lisensi HKI, Domain & Copy Hub", web: "https://gio910.biz.id/copy-hub.html" },
  "ENT-PROP": { name: "PT PROPERTI & ASET TERKELOLA GIO910", tagline: "Pengelolaan Properti, Lahan & Fasilitas Produktif", web: "https://gio910.biz.id" },
  "ENT-AGRI": { name: "PT AGRIKULTUR & SUMBER DAYA BERKELANJUTAN GIO910", tagline: "Agrikultur, Rantai Pasok Pangan & Pengelolaan Lahan Lestari", web: "https://gio910.biz.id" },
  "ENT-KOLEK": { name: "PT KOLEKSI & KUSTODIAN ASET ALTERNATIF GIO910", tagline: "Kurasi, Kustodian & Manajemen Aset Koleksi Bernilai Tinggi", web: "https://gio910.biz.id" },
};

const ROMAN_MONTHS = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];
const ID_MONTHS = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];

const DICTION_GUARDRAILS: Array<{ pattern: RegExp; risk: string; suggestion: string; penalty: number }> = [
  { pattern: /\b(gak|nggak|ngga|ga)\b/i, risk: "Bahasa tidak baku (informal)", suggestion: "Ganti dengan kata baku 'tidak'", penalty: 12 },
  { pattern: /\b(yg|dgn|utk|bgt|krn|dlm|sdh|blm|tgl)\b/i, risk: "Singkatan tidak baku dalam surat resmi", suggestion: "Tulis lengkap: 'yang', 'dengan', 'untuk', 'karena', 'dalam', 'sudah', 'belum', 'tanggal'", penalty: 12 },
  { pattern: /(dijamin\s+pasti|pasti\s+untung|pasti\s+100%|tanpa\s+risiko)/i, risk: "Janji absolut berisiko hukum/regulasi (OJK/Perdata)", suggestion: "Gunakan frasa objektif: 'berdasarkan proyeksi terukur dan kebijakan manajemen risiko IPS'", penalty: 25 },
  { pattern: /(selamanya|tanpa\s+batas\s+waktu|seumur\s+hidup)/i, risk: "Klausul jangka waktu terbuka berisiko hukum", suggestion: "Tetapkan jangka waktu definitif (mis. '12 bulan dan dapat diperpanjang tertulis')", penalty: 18 },
  { pattern: /(bukan\s+salah\s+kami|hoaks\s+murahan|jangan\s+lebay|salah\s+sendiri)/i, risk: "Nada defensif/konfrontatif berisiko krisis PR", suggestion: "Gunakan nada tenang, empatik, berbasis fakta & solusi terukur", penalty: 22 },
  { pattern: /(tolong\s+segera|urusin|biar\s+cepat|minta\s+tolong\s+banget)/i, risk: "Diksi kurang profesional untuk instansi/mitra eksternal", suggestion: "Gunakan: 'kami mohon perkenan Bapak/Ibu untuk menindaklanjuti sesuai prosedur dan jadwal yang berlaku'", penalty: 15 },
  { pattern: /(kira-kira|kurang\s+lebih|asal\s+jadi)/i, risk: "Diksi tidak presisi untuk dokumen keuangan/audit", suggestion: "Gunakan angka terverifikasi atau 'estimasi sementara berbasis data per tanggal ...'", penalty: 15 },
];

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
    "X-GIO910-Governance": "v1.0.0-corsec-esg",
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

function auditCorporateDiction(text: string) {
  let score = 100;
  const findings: Array<{ matched: string; risk: string; suggestion: string }> = [];
  for (const rule of DICTION_GUARDRAILS) {
    const m = text.match(rule.pattern);
    if (m) {
      score -= rule.penalty;
      findings.push({ matched: m[0], risk: rule.risk, suggestion: rule.suggestion });
    }
  }
  if (text.trim().length < 20) {
    score -= 10;
    findings.push({ matched: "(Konteks terlalu singkat)", risk: "Isi surat belum menjelaskan konteks spesifik", suggestion: "Uraikan maksud, nomor rujukan/periode, dan tindak lanjut yang diharapkan" });
  }
  score = Math.max(0, Math.min(100, score));
  return {
    score,
    grade: score >= 90 ? "Sangat Profesional (Siap Kirim Eksternal)" : score >= 75 ? "Baik (Perlu Penyempurnaan Minor)" : "Berisiko — Wajib Revisi Diksi Sebelum Kirim",
    findings,
  };
}

function renderFormalDocument(params: {
  template: Record<string, unknown>;
  entityCode: string;
  docNumber: string;
  recipientOrg: string;
  recipientAttention: string;
  subject: string;
  attachment: string;
  contextSummary: string;
  signatoryName: string;
  signatoryTitle: string;
}) {
  const ent = ENTITY_DIRECTORY[params.entityCode] || ENTITY_DIRECTORY["ENT-HOLD"];
  const now = new Date();
  const dateId = `${now.getUTCDate()} ${ID_MONTHS[now.getUTCMonth()]} ${now.getUTCFullYear()}`;
  const letterhead = [
    "================================================================================",
    ent.name,
    ent.tagline,
    `Portal Resmi: ${ent.web} · Sekretariat Perusahaan (Corporate Secretary)`,
    "================================================================================",
    `Jakarta, ${dateId}`,
    "",
  ].join("\n");

  const body = String(params.template.body_template || "")
    .replaceAll("{{doc_number}}", params.docNumber)
    .replaceAll("{{attachment}}", params.attachment || "1 (satu) berkas")
    .replaceAll("{{classification}}", String(params.template.classification || "Eksternal Resmi"))
    .replaceAll("{{subject}}", params.subject)
    .replaceAll("{{recipient_org}}", params.recipientOrg)
    .replaceAll("{{recipient_attention}}", params.recipientAttention || "Pimpinan / Divisi Terkait")
    .replaceAll("{{context_summary}}", params.contextSummary)
    .replaceAll("{{entity_name}}", ent.name)
    .replaceAll("{{signatory_name}}", params.signatoryName)
    .replaceAll("{{signatory_title}}", params.signatoryTitle)
    .replaceAll("{{date_id}}", dateId);

  return letterhead + body;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders(req) });

  try {
    const url = new URL(req.url);
    const fullPath = url.pathname.replace(/^\/functions\/v1/, "").replace(/^\/gio910-governance/, "").replace(/\/+$/, "") || "/";
    const method = req.method.toUpperCase();

    // 1. GET /health
    if (method === "GET" && (fullPath === "/health" || fullPath === "/")) {
      const [{ count: tCnt }, { count: rCnt }, { count: cCnt }, { count: eCnt }] = await Promise.all([
        db.from("corsec_document_templates").select("id", { count: "exact", head: true }),
        db.from("corsec_document_registry").select("id", { count: "exact", head: true }),
        db.from("gov_compliance_calendar").select("id", { count: "exact", head: true }),
        db.from("external_stakeholder_esg").select("id", { count: "exact", head: true }),
      ]);
      return jsonRes(req, {
        ok: true,
        service: "gio910-governance",
        version: "1.0.0-corsec-esg",
        templates: tCnt || 0,
        registered_documents: rCnt || 0,
        compliance_items: cCnt || 0,
        esg_programs: eCnt || 0,
      });
    }

    // 2. GET /overview
    if (method === "GET" && fullPath === "/overview") {
      const [tplRes, regRes, cmpRes, esgRes, polRes] = await Promise.all([
        db.from("corsec_document_templates").select("*").order("template_code"),
        db.from("corsec_document_registry").select("id, doc_number, entity_code, template_code, classification, recipient_org, subject, status, signatory_name, diction_audit_score, created_at").order("created_at", { ascending: false }).limit(50),
        db.from("gov_compliance_calendar").select("*").order("pillar").order("item_code"),
        db.from("external_stakeholder_esg").select("*").order("pillar").order("program_code"),
        db.from("configurations").select("value").eq("key", "EXTERNAL_GOVERNANCE_CORSEC_ESG_POLICY").maybeSingle(),
      ]);

      const compliance = cmpRes.data || [];
      const compliantCnt = compliance.filter((c: Record<string, unknown>) => c.status === "compliant").length;
      const actionNeededCnt = compliance.filter((c: Record<string, unknown>) => c.status === "action_needed").length;
      const inProgCnt = compliance.filter((c: Record<string, unknown>) => c.status === "in_progress").length;

      return jsonRes(req, {
        ok: true,
        policy: polRes.data?.value || null,
        entities: ENTITY_DIRECTORY,
        summary: {
          templates_count: (tplRes.data || []).length,
          registered_docs_count: (regRes.data || []).length,
          compliance_total: compliance.length,
          compliance_compliant: compliantCnt,
          compliance_action_needed: actionNeededCnt,
          compliance_in_progress: inProgCnt,
          esg_programs_count: (esgRes.data || []).length,
        },
        templates: tplRes.data || [],
        document_registry: regRes.data || [],
        compliance_calendar: compliance,
        stakeholder_esg: esgRes.data || [],
      });
    }

    // 3. POST /draft-document — Live Letter Generator + Corporate/Legal Diction Audit
    if (method === "POST" && fullPath === "/draft-document") {
      const b = await req.json().catch(() => ({}));
      const tplCode = String(b.template_code || "TPL-EXT-01").toUpperCase();
      const entityCode = String(b.entity_code || "ENT-HOLD").toUpperCase();
      const recipientOrg = String(b.recipient_org || "PT Bank Mitra / Kantor Akuntan Publik").trim();
      const recipientAttention = String(b.recipient_attention || "Direksi / Kepala Divisi Korporasi").trim();
      const subject = String(b.subject || "Penyampaian Dokumen & Laporan Keuangan Terkini").trim();
      const attachment = String(b.attachment || "1 (satu) berkas").trim();
      const contextSummary = String(b.context_summary || "koordinasi penyampaian dokumen resmi dan laporan keuangan kuartal berjalan").trim();
      const signatoryName = String(b.signatory_name || "Slamet Sugiono").trim();
      const signatoryTitle = String(b.signatory_title || "Direktur Utama").trim();

      const { data: tpl } = await db.from("corsec_document_templates").select("*").eq("template_code", tplCode).maybeSingle();
      if (!tpl) return jsonRes(req, { ok: false, error: "Template tidak ditemukan: " + tplCode }, 404);

      const now = new Date();
      const monthRoman = ROMAN_MONTHS[now.getUTCMonth()];
      const year = now.getUTCFullYear();
      const { count } = await db
        .from("corsec_document_registry")
        .select("id", { count: "exact", head: true })
        .eq("entity_code", entityCode);
      const nextSeq = String((count || 0) + 1).padStart(3, "0");
      const previewDocNo = `${nextSeq}/${tpl.doc_prefix}/${entityCode}/${monthRoman}/${year}`;

      const dictionAudit = auditCorporateDiction(`${subject}\n${contextSummary}\n${recipientOrg}`);
      const renderedText = renderFormalDocument({
        template: tpl,
        entityCode,
        docNumber: previewDocNo,
        recipientOrg,
        recipientAttention,
        subject,
        attachment,
        contextSummary,
        signatoryName,
        signatoryTitle,
      });

      return jsonRes(req, {
        ok: true,
        preview_doc_number: previewDocNo,
        template: {
          template_code: tpl.template_code,
          title: tpl.title,
          classification: tpl.classification,
          tone_and_diction_rules: tpl.tone_and_diction_rules,
        },
        diction_audit: dictionAudit,
        rendered_document: renderedText,
      });
    }

    // 4. POST /admin/register-document — Officially Number & Archive Document (Pemilik / Manajemen SSO)
    if (method === "POST" && fullPath === "/admin/register-document") {
      const session = await resolveSession(req);
      if (!session || !session.isAdmin) {
        return jsonRes(req, { ok: false, error: "Hanya Pemilik / Manajemen SSO yang dapat menerbitkan & mendaftarkan Nomor Surat resmi." }, 403);
      }
      const b = await req.json().catch(() => ({}));
      const tplCode = String(b.template_code || "TPL-EXT-01").toUpperCase();
      const entityCode = String(b.entity_code || "ENT-HOLD").toUpperCase();
      const recipientOrg = String(b.recipient_org || "").trim();
      const recipientAttention = String(b.recipient_attention || "Pimpinan / Divisi Terkait").trim();
      const subject = String(b.subject || "").trim();
      const attachment = String(b.attachment || "1 (satu) berkas").trim();
      const contextSummary = String(b.context_summary || "").trim();
      const signatoryName = String(b.signatory_name || session.user.name).trim();
      const signatoryTitle = String(b.signatory_title || session.role).trim();

      if (recipientOrg.length < 2 || subject.length < 5) {
        return jsonRes(req, { ok: false, error: "Instansi penerima dan perihal surat wajib diisi." }, 400);
      }

      const { data: tpl } = await db.from("corsec_document_templates").select("*").eq("template_code", tplCode).maybeSingle();
      if (!tpl) return jsonRes(req, { ok: false, error: "Template tidak ditemukan." }, 404);

      const dictionAudit = auditCorporateDiction(`${subject}\n${contextSummary}\n${recipientOrg}`);
      if (dictionAudit.score < 70) {
        return jsonRes(req, {
          ok: false,
          error: `Skor audit diksi terlalu rendah (${dictionAudit.score}/100). Perbaiki kata tidak baku/berisiko hukum sebelum mendaftarkan surat resmi.`,
          diction_audit: dictionAudit,
        }, 400);
      }

      const now = new Date();
      const monthRoman = ROMAN_MONTHS[now.getUTCMonth()];
      const year = now.getUTCFullYear();
      const { count } = await db
        .from("corsec_document_registry")
        .select("id", { count: "exact", head: true })
        .eq("entity_code", entityCode);
      const nextSeq = String((count || 0) + 1).padStart(3, "0");
      const docNumber = `${nextSeq}/${tpl.doc_prefix}/${entityCode}/${monthRoman}/${year}`;

      const renderedBody = renderFormalDocument({
        template: tpl,
        entityCode,
        docNumber,
        recipientOrg,
        recipientAttention,
        subject,
        attachment,
        contextSummary,
        signatoryName,
        signatoryTitle,
      });

      const { data, error } = await db
        .from("corsec_document_registry")
        .insert({
          doc_number: docNumber,
          entity_code: entityCode,
          template_code: tplCode,
          classification: String(tpl.classification || "Eksternal Resmi"),
          recipient_org: recipientOrg,
          recipient_attention: recipientAttention,
          subject,
          rendered_body: renderedBody,
          status: "reviewed",
          signatory_name: signatoryName,
          signatory_grade: String(tpl.signatory_grade || "G7"),
          diction_audit_score: dictionAudit.score,
          created_by: `${session.user.name} (${session.role})`,
        })
        .select("*")
        .single();

      if (error) return jsonRes(req, { ok: false, error: error.message }, 500);
      return jsonRes(req, { ok: true, document: data, diction_audit: dictionAudit });
    }

    // 5. POST /admin/compliance/update — Update Compliance Status (Pemilik / Manajemen SSO)
    if (method === "POST" && fullPath === "/admin/compliance/update") {
      const session = await resolveSession(req);
      if (!session || !session.isAdmin) {
        return jsonRes(req, { ok: false, error: "Hanya Pemilik / Manajemen SSO yang dapat memperbarui status kepatuhan." }, 403);
      }
      const b = await req.json().catch(() => ({}));
      const itemCode = String(b.item_code || "").trim().toUpperCase();
      const status = String(b.status || "").trim();
      if (!itemCode || !["compliant", "in_progress", "action_needed", "scheduled"].includes(status)) {
        return jsonRes(req, { ok: false, error: "item_code dan status valid wajib." }, 400);
      }

      const { data, error } = await db
        .from("gov_compliance_calendar")
        .update({
          status,
          last_verified_at: status === "compliant" ? new Date().toISOString() : undefined,
          updated_at: new Date().toISOString(),
        })
        .eq("item_code", itemCode)
        .select("*")
        .single();

      if (error) return jsonRes(req, { ok: false, error: error.message }, 500);
      return jsonRes(req, { ok: true, item: data, updated_by: session.user.name });
    }

    // 6. POST /admin/esg — Create / Update GovRel, PR or ESG Program
    if (method === "POST" && fullPath === "/admin/esg") {
      const session = await resolveSession(req);
      if (!session || !session.isAdmin) {
        return jsonRes(req, { ok: false, error: "Hanya Pemilik / Manajemen SSO yang dapat mengelola program GovRel/PR/ESG." }, 403);
      }
      const b = await req.json().catch(() => ({}));
      const code = String(b.program_code || "").trim().toUpperCase();
      const title = String(b.title || "").trim();
      if (!code || title.length < 5) {
        return jsonRes(req, { ok: false, error: "program_code dan judul program wajib diisi." }, 400);
      }
      const { data, error } = await db
        .from("external_stakeholder_esg")
        .upsert({
          program_code: code,
          pillar: ["pemerintah", "masyarakat_pr", "lingkungan", "umkm_rantai_pasok", "krisis_komunikasi"].includes(String(b.pillar)) ? String(b.pillar) : "masyarakat_pr",
          entity_code: String(b.entity_code || "ENT-HOLD"),
          title,
          target_stakeholder: String(b.target_stakeholder || "Masyarakat & Mitra"),
          measurable_kpi: String(b.measurable_kpi || "Terukur & dilaporkan berkala"),
          current_status: ["active", "planned", "review_needed", "completed"].includes(String(b.current_status)) ? String(b.current_status) : "active",
          owner_grade: String(b.owner_grade || "G5"),
          next_action: String(b.next_action || "Koordinasi pelaksanaan lintas divisi"),
          updated_at: new Date().toISOString(),
        }, { onConflict: "program_code" })
        .select("*")
        .single();

      if (error) return jsonRes(req, { ok: false, error: error.message }, 500);
      return jsonRes(req, { ok: true, program: data });
    }

    return jsonRes(req, { ok: false, error: `Endpoint ${method} ${fullPath} tidak ditemukan.` }, 404);
  } catch (err) {
    console.error("gio910-governance error:", err);
    return jsonRes(req, { ok: false, error: err instanceof Error ? err.message : String(err) }, 500);
  }
});
