// =============================================================================
// GIO910 Biometric e-KYC Auth Edge Function (gio910-auth v3.1.0 — Gmail SMTP + Supabase Auth OTP)
// Live deployed on Supabase project dttclgkjfiwcovvqrckw
//
// OTP Delivery Cascade (Zero-Trust — OTP is NEVER returned in HTTP response):
//   1. Gmail SMTP TLS (smtp.gmail.com:465) via GMAIL_USER/GMAIL_SENDER + GMAIL_APP_PASSWORD/SMTP_PASS
//   2. Resend API via RESEND_API_KEY (optional fallback)
//   3. Supabase Auth Native Email OTP (/auth/v1/otp) for verified active public.users
// =============================================================================

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") || "https://dttclgkjfiwcovvqrckw.supabase.co";
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
const ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY") || "";

function extractBareEmail(raw: string): string {
  const m = raw.match(/<([^>]+)>/);
  return (m ? m[1] : raw).trim();
}

const GMAIL_RAW = (
  Deno.env.get("GMAIL_USER") ||
  Deno.env.get("GMAIL_SENDER") ||
  Deno.env.get("SMTP_USER") ||
  ""
).trim();
const GMAIL_USER = extractBareEmail(GMAIL_RAW);
const GMAIL_APP_PASSWORD = (
  Deno.env.get("GMAIL_APP_PASSWORD") ||
  Deno.env.get("SMTP_PASS") ||
  ""
).replace(/\s+/g, "").trim();
const SMTP_HOST = (Deno.env.get("SMTP_HOST") || "smtp.gmail.com").trim();
const SMTP_PORT = Number(Deno.env.get("SMTP_PORT") || "465") || 465;
const SMTP_FROM = (
  Deno.env.get("SMTP_FROM") ||
  (GMAIL_RAW.includes("<") ? GMAIL_RAW : GMAIL_USER ? `GIO910 Auth <${GMAIL_USER}>` : "GIO910 Auth <noreply@gio910-biz.vercel.app>")
).trim();

const RESEND_API_KEY = (Deno.env.get("RESEND_API_KEY") || "").trim();
const RESEND_FROM = (Deno.env.get("RESEND_FROM") || "GIO910 Auth <noreply@gio910-biz.vercel.app>").trim();

const ALLOWED_ORIGINS = new Set([
  "https://gio910-biz.vercel.app",
  "https://www.gio910-biz.vercel.app",
  "https://gio910-jv38.vercel.app",
  "https://gio910.vercel.app",
  "https://gio910gerai.vercel.app",
  "https://slam691410.github.io",
]);

function corsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get("origin") || "";
  const allowOrigin = ALLOWED_ORIGINS.has(origin) ? origin : "https://gio910-biz.vercel.app";
  return {
    "Access-Control-Allow-Origin": allowOrigin,
    "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type,Authorization,apikey,X-Session-Token,X-Gio-Session,X-RCOS-Token",
    "Vary": "Origin",
    "X-GIO910-Auth": "gio910-auth-v3.1.0-biometric-ekyc-gmail-smtp",
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
  };
}

function jsonRes(req: Request, data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders(req), "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store, must-revalidate" },
  });
}

async function sbRest(path: string, init: RequestInit = {}) {
  const headers = new Headers(init.headers || {});
  headers.set("apikey", SERVICE_KEY);
  headers.set("Authorization", `Bearer ${SERVICE_KEY}`);
  if (!headers.has("Content-Type") && init.body) headers.set("Content-Type", "application/json");
  const resp = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, { ...init, headers });
  const text = await resp.text();
  let parsed: unknown = null;
  try { parsed = text ? JSON.parse(text) : null; } catch { parsed = text; }
  if (!resp.ok) {
    const msg = (parsed && typeof parsed === "object" && ("message" in parsed || "error" in parsed))
      ? String((parsed as Record<string, unknown>).message || (parsed as Record<string, unknown>).error)
      : `PostgREST HTTP ${resp.status}: ${text.slice(0, 260)}`;
    throw new Error(msg);
  }
  return parsed;
}

function parseMeta(bio: unknown): Record<string, unknown> {
  if (!bio) return {};
  if (typeof bio === "object") return bio as Record<string, unknown>;
  try { return JSON.parse(String(bio)); } catch { return {}; }
}

interface UserRow {
  id: string;
  email: string;
  name: string;
  role: string;
  password_hash: string | null;
  bio: string | null;
  is_active: boolean;
  login_attempts: number | null;
  locked_until: string | null;
  entity_code: string | null;
}

interface KycRow {
  user_id: string;
  doc_type: string | null;
  kyc_status: string | null;
  face_enrolled: boolean | null;
  voice_enrolled: boolean | null;
}

function formatUserProfile(u: UserRow) {
  const meta = parseMeta(u.bio);
  const gasId = String(meta.gas_id || u.id);
  return {
    id: u.id,
    ID: gasId,
    Nama: u.name || u.email,
    name: u.name || u.email,
    Email: u.email,
    email: u.email,
    Tier: u.role || "Staf",
    role: u.role || "Staf",
    Unit: String(meta.unit || ""),
    entitas: String(meta.entitas || u.entity_code || "PT HOLDING"),
    StatusKepegawaian: String(meta.status_kepegawaian || "Karyawan FTE"),
  };
}

async function resolveUser(identifier: string): Promise<UserRow | null> {
  const raw = String(identifier || "").trim();
  if (!raw) return null;
  const lower = raw.toLowerCase();
  const upper = raw.toUpperCase();
  const uuidRe = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  if (lower.includes("@")) {
    const rows = await sbRest(
      `users?select=id,email,name,role,password_hash,bio,is_active,login_attempts,locked_until,entity_code&email=ilike.${encodeURIComponent(lower)}&limit=1`
    ) as UserRow[];
    if (rows && rows.length) return rows[0];
  }
  if (uuidRe.test(raw)) {
    const rows = await sbRest(
      `users?select=id,email,name,role,password_hash,bio,is_active,login_attempts,locked_until,entity_code&id=eq.${encodeURIComponent(raw)}&limit=1`
    ) as UserRow[];
    if (rows && rows.length) return rows[0];
  }
  const rows = await sbRest(
    `users?select=id,email,name,role,password_hash,bio,is_active,login_attempts,locked_until,entity_code&bio=ilike.${encodeURIComponent(`%"gas_id"%${upper}%`)}&limit=10`
  ) as UserRow[];
  for (const r of rows || []) {
    const m = parseMeta(r.bio);
    if (String(m.gas_id || "").toUpperCase() === upper) return r;
  }
  return null;
}

async function getUserKyc(userId: string): Promise<KycRow | null> {
  try {
    const rows = await sbRest(
      `employee_biometric_kyc?select=user_id,doc_type,kyc_status,face_enrolled,voice_enrolled&user_id=eq.${encodeURIComponent(userId)}&limit=1`
    ) as KycRow[];
    return rows && rows.length ? rows[0] : null;
  } catch {
    return null;
  }
}

function hasEnrolledIdDoc(kyc: KycRow | null): boolean {
  if (!kyc) return false;
  if (kyc.doc_type && String(kyc.doc_type).trim().length > 0) return true;
  if (kyc.kyc_status === "verified" || kyc.kyc_status === "pending_review") return true;
  return false;
}

// -----------------------------------------------------------------------------
// Pure Deno Implicit-TLS SMTP Client (smtp.gmail.com:465) — zero external deps
// -----------------------------------------------------------------------------
function toBase64Utf8(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}

async function sendViaGmailSmtp(toEmail: string, subject: string, textBody: string): Promise<{ ok: boolean; error?: string }> {
  if (!GMAIL_USER || !GMAIL_APP_PASSWORD) {
    return { ok: false, error: "GMAIL_APP_PASSWORD belum dikonfigurasi." };
  }
  const enc = new TextEncoder();
  const dec = new TextDecoder();
  let conn: Deno.TlsConn | null = null;
  try {
    conn = await Deno.connectTls({ hostname: SMTP_HOST, port: SMTP_PORT });
    const buf = new Uint8Array(4096);
    let pending = "";

    const readReply = async (): Promise<{ code: number; raw: string }> => {
      while (true) {
        const lines = pending.split("\r\n");
        for (let i = 0; i < lines.length - 1; i++) {
          const line = lines[i];
          if (/^\d{3} /.test(line)) {
            const consumed = lines.slice(0, i + 1).join("\r\n");
            pending = lines.slice(i + 1).join("\r\n");
            return { code: Number(line.slice(0, 3)), raw: consumed };
          }
        }
        const n = await conn!.read(buf);
        if (n === null) throw new Error("Koneksi SMTP terputus.");
        pending += dec.decode(buf.subarray(0, n));
      }
    };

    const writeAll = async (s: string) => {
      const data = enc.encode(s);
      let off = 0;
      while (off < data.length) {
        off += await conn!.write(data.subarray(off));
      }
    };

    const cmd = async (line: string, expectedCodes: number[]) => {
      await writeAll(line + "\r\n");
      const r = await readReply();
      if (!expectedCodes.includes(r.code)) {
        throw new Error(`SMTP ${r.code}: ${r.raw.slice(0, 180)}`);
      }
      return r;
    };

    const greet = await readReply();
    if (greet.code !== 220) throw new Error(`SMTP greeting ${greet.code}`);

    await cmd("EHLO gio910-biz.vercel.app", [250]);
    await cmd("AUTH LOGIN", [334]);
    await cmd(toBase64Utf8(GMAIL_USER), [334]);
    await cmd(toBase64Utf8(GMAIL_APP_PASSWORD), [235]);
    await cmd(`MAIL FROM:<${GMAIL_USER}>`, [250]);
    await cmd(`RCPT TO:<${toEmail}>`, [250, 251]);
    await cmd("DATA", [354]);

    const dateHdr = new Date().toUTCString();
    const safeBody = textBody.replace(/\r?\n/g, "\r\n").replace(/^\./gm, "..");
    const msg = [
      `From: ${SMTP_FROM}`,
      `To: <${toEmail}>`,
      `Subject: =?UTF-8?B?${toBase64Utf8(subject)}?=`,
      `Date: ${dateHdr}`,
      "MIME-Version: 1.0",
      "Content-Type: text/plain; charset=UTF-8",
      "Content-Transfer-Encoding: 8bit",
      "",
      safeBody,
      ".",
      "",
    ].join("\r\n");

    await writeAll(msg);
    const dataRes = await readReply();
    if (dataRes.code !== 250) throw new Error(`SMTP DATA ${dataRes.code}: ${dataRes.raw.slice(0, 180)}`);

    await writeAll("QUIT\r\n").catch(() => {});
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  } finally {
    try { conn?.close(); } catch { /* ignore */ }
  }
}

// -----------------------------------------------------------------------------
// Supabase Auth Native Email OTP Fallback (for verified active public.users ONLY)
// -----------------------------------------------------------------------------
async function ensureSupabaseAuthUser(email: string, name: string): Promise<boolean> {
  if (!SERVICE_KEY) return false;
  try {
    // Check existing auth user by email
    const listRes = await fetch(
      `${SUPABASE_URL}/auth/v1/admin/users?filter=${encodeURIComponent(email)}&per_page=100`,
      { headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` } }
    );
    if (listRes.ok) {
      const data = await listRes.json().catch(() => ({})) as { users?: Array<{ id: string; email?: string; email_confirmed_at?: string | null }> };
      const existing = (data.users || []).find((x) => String(x.email || "").toLowerCase() === email.toLowerCase());
      if (existing) {
        if (!existing.email_confirmed_at) {
          await fetch(`${SUPABASE_URL}/auth/v1/admin/users/${existing.id}`, {
            method: "PUT",
            headers: {
              apikey: SERVICE_KEY,
              Authorization: `Bearer ${SERVICE_KEY}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ email_confirm: true }),
          }).catch(() => {});
        }
        return true;
      }
    }
    // Create confirmed auth user for this already-verified public.users employee
    const createRes = await fetch(`${SUPABASE_URL}/auth/v1/admin/users`, {
      method: "POST",
      headers: {
        apikey: SERVICE_KEY,
        Authorization: `Bearer ${SERVICE_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email,
        email_confirm: true,
        user_metadata: { name, source: "gio910-auth-ekyc" },
      }),
    });
    return createRes.ok;
  } catch {
    return false;
  }
}

async function sendViaSupabaseAuthOtp(email: string, name: string): Promise<{ ok: boolean; error?: string }> {
  const apiKey = ANON_KEY || SERVICE_KEY;
  if (!apiKey) return { ok: false, error: "Supabase Auth key tidak tersedia." };
  await ensureSupabaseAuthUser(email, name);
  try {
    const r = await fetch(`${SUPABASE_URL}/auth/v1/otp`, {
      method: "POST",
      headers: {
        apikey: apiKey,
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email,
        create_user: false,
      }),
    });
    if (r.ok) return { ok: true };
    const txt = await r.text().catch(() => "");
    return { ok: false, error: `Supabase Auth OTP HTTP ${r.status}: ${txt.slice(0, 180)}` };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}

async function verifyViaSupabaseAuthOtp(email: string, token: string): Promise<boolean> {
  const apiKey = ANON_KEY || SERVICE_KEY;
  if (!apiKey || !token) return false;
  for (const verifyType of ["email", "magiclink", "signup"]) {
    try {
      const r = await fetch(`${SUPABASE_URL}/auth/v1/verify`, {
        method: "POST",
        headers: {
          apikey: apiKey,
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email,
          token,
          type: verifyType,
        }),
      });
      if (r.ok) return true;
    } catch { /* try next type */ }
  }
  return false;
}

async function issueSession(req: Request, u: UserRow, authMethod: string, ttlMs = 8 * 3600 * 1000) {
  const token = crypto.randomUUID();
  const refreshToken = crypto.randomUUID();
  const expiresAt = new Date(Date.now() + ttlMs).toISOString();
  await sbRest("sessions", {
    method: "POST",
    body: JSON.stringify({
      user_id: u.id,
      token,
      refresh_token: refreshToken,
      status: "active",
      expires_at: expiresAt,
      ip_address: req.headers.get("x-forwarded-for") || "",
      user_agent: (req.headers.get("user-agent") || "").slice(0, 240),
      device_info: { authMethod, source: "gio910-auth-v3.1.0-biometric-ekyc-gmail-smtp" },
    }),
  });
  await sbRest(`users?id=eq.${encodeURIComponent(u.id)}`, {
    method: "PATCH",
    body: JSON.stringify({ last_login_at: new Date().toISOString(), login_attempts: 0, locked_until: null }),
  });
  return { token, refresh_token: refreshToken, expires_at: expiresAt, user: formatUserProfile(u) };
}

function generateOtp6(): string {
  const arr = new Uint32Array(1);
  crypto.getRandomValues(arr);
  return String(100000 + (arr[0] % 900000));
}

function parseRoute(req: Request): string {
  const url = new URL(req.url);
  let p = url.pathname;
  const idx = p.indexOf("/gio910-auth");
  if (idx >= 0) p = p.slice(idx + "/gio910-auth".length);
  if (!p || p === "/") return "/health";
  return p.endsWith("/") && p.length > 1 ? p.slice(0, -1) : p;
}

async function readJson(req: Request): Promise<Record<string, unknown>> {
  const txt = await req.text();
  if (!txt.trim()) return {};
  return JSON.parse(txt);
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders(req) });
  const route = parseRoute(req);

  try {
    if (route === "/health" && req.method === "GET") {
      const gmailSmtpReady = Boolean(GMAIL_USER && GMAIL_APP_PASSWORD);
      const resendReady = Boolean(RESEND_API_KEY);
      const activeChannel = gmailSmtpReady
        ? "gmail_smtp"
        : resendReady
        ? "resend"
        : "supabase_auth_email";
      return jsonRes(req, {
        ok: true,
        service: "gio910-auth",
        version: "3.1.0-biometric-ekyc-gmail-smtp",
        engine: "rcos-v8.5.3-zero-trust",
        methods: ["biometric-login", "send-otp", "verify-otp (onboarding-only)", "me", "logout"],
        password_login_blocked: true,
        gmail_sender_configured: Boolean(GMAIL_USER),
        gmail_smtp_ready: gmailSmtpReady,
        resend_email_ready: resendReady,
        supabase_auth_email_fallback: true,
        active_otp_channel: activeChannel,
      });
    }

    if (route === "/biometric-login" && req.method === "POST") {
      const rawBody = await req.text();
      // If Jalur 2 (Muka + OTP + ZIP + Maps) supplied an OTP issued via Supabase Auth Native Email,
      // cryptographically verify it against /auth/v1/verify first and bridge a single-use row into otp_codes
      // so gio910-api can verify Face + Maps + ZIP + OTP atomically.
      try {
        const parsedReq = rawBody ? JSON.parse(rawBody) as Record<string, unknown> : {};
        const suppliedOtp = String(parsedReq.otp || parsedReq.otpCode || parsedReq.code || "").trim();
        const identifier = String(parsedReq.id || parsedReq.email || parsedReq.identifier || "").trim();
        if (suppliedOtp && identifier) {
          const u = await resolveUser(identifier);
          if (u && u.is_active) {
            const emailLower = u.email.toLowerCase();
            const nowIso = new Date().toISOString();
            const localRows = await sbRest(
              `otp_codes?select=id&email=eq.${encodeURIComponent(emailLower)}&code=eq.${encodeURIComponent(suppliedOtp)}&status=eq.pending&expires_at=gte.${encodeURIComponent(nowIso)}&limit=1`
            ) as Array<{ id: string }>;
            if (!localRows || !localRows.length) {
              const sbOk = await verifyViaSupabaseAuthOtp(emailLower, suppliedOtp);
              if (sbOk) {
                await sbRest("otp_codes", {
                  method: "POST",
                  body: JSON.stringify({
                    user_id: u.id,
                    email: emailLower,
                    code: suppliedOtp,
                    type: "email",
                    status: "pending",
                    expires_at: new Date(Date.now() + 60 * 1000).toISOString(),
                  }),
                }).catch(() => {});
              }
            }
          }
        }
      } catch { /* let gio910-api enforce full biometric validation */ }

      const fwdHeaders: Record<string, string> = { "Content-Type": "application/json" };
      const sessTok = req.headers.get("x-gio-session") || req.headers.get("x-session-token") || "";
      if (sessTok) fwdHeaders["x-gio-session"] = sessTok;
      const fwdIp = req.headers.get("x-forwarded-for") || "";
      if (fwdIp) fwdHeaders["x-forwarded-for"] = fwdIp;
      const up = await fetch(`${SUPABASE_URL}/functions/v1/gio910-api/api/auth/biometric-login`, {
        method: "POST",
        headers: fwdHeaders,
        body: rawBody || "{}",
      });
      const upText = await up.text();
      let parsed: unknown;
      try { parsed = JSON.parse(upText); } catch { parsed = { ok: up.ok, raw: upText }; }
      return jsonRes(req, parsed, up.status);
    }

    if (route === "/me" && req.method === "GET") {
      const authHdr = req.headers.get("authorization") || "";
      const token = (
        req.headers.get("x-session-token") ||
        req.headers.get("x-gio-session") ||
        req.headers.get("x-rcos-token") ||
        (authHdr.startsWith("Bearer ") ? authHdr.slice(7) : "")
      ).trim();
      if (!token) return jsonRes(req, { ok: false, authenticated: false, error: "Token sesi tidak ada." }, 401);

      const sessions = await sbRest(
        `sessions?select=user_id,status,expires_at&token=eq.${encodeURIComponent(token)}&status=eq.active&limit=1`
      ) as Array<{ user_id: string; status: string; expires_at: string }>;
      if (!sessions || !sessions.length || new Date(sessions[0].expires_at).getTime() <= Date.now()) {
        return jsonRes(req, { ok: false, authenticated: false, error: "Sesi tidak sah atau sudah kedaluwarsa." }, 401);
      }
      const users = await sbRest(
        `users?select=id,email,name,role,password_hash,bio,is_active,login_attempts,locked_until,entity_code&id=eq.${encodeURIComponent(sessions[0].user_id)}&limit=1`
      ) as UserRow[];
      if (!users || !users.length || !users[0].is_active) {
        return jsonRes(req, { ok: false, authenticated: false, error: "Akun tidak aktif." }, 401);
      }
      const kyc = await getUserKyc(users[0].id);
      return jsonRes(req, {
        ok: true,
        authenticated: true,
        expires_at: sessions[0].expires_at,
        user: formatUserProfile(users[0]),
        kyc_enrolled: hasEnrolledIdDoc(kyc),
        kyc_status: kyc?.kyc_status || "unregistered",
      });
    }

    if (route === "/login-password" && req.method === "POST") {
      return jsonRes(req, {
        ok: false,
        code: "BIOMETRIC_EKYC_REQUIRED",
        error: "Login Password/PIN/SSO dinonaktifkan permanen (Kebijakan Zero-Downgrade PT GIO910). Gunakan Verifikasi Biometrik e-KYC: Muka (KTP/KIA/Paspor) + Suara + Maps atau Muka + OTP + ZIP Terenkripsi + Maps.",
        required_endpoint: "/api/auth/biometric-login",
      }, 403);
    }

    if (route === "/send-otp" && req.method === "POST") {
      const b = await readJson(req);
      const identifier = String(b.identifier || b.email || b.id || "").trim();
      if (!identifier) return jsonRes(req, { ok: false, error: "Masukkan Email atau ID akun yang terdaftar." }, 400);

      const u = await resolveUser(identifier);
      if (!u || !u.is_active) {
        return jsonRes(req, { ok: false, error: "Akun tidak ditemukan atau tidak aktif." }, 404);
      }
      const email = u.email.toLowerCase();
      const since = new Date(Date.now() - 15 * 60 * 1000).toISOString();
      const recent = await sbRest(
        `otp_codes?select=id&email=eq.${encodeURIComponent(email)}&created_at=gte.${encodeURIComponent(since)}`
      ) as Array<{ id: string }>;
      if (recent && recent.length >= 6) {
        return jsonRes(req, { ok: false, error: "Terlalu banyak permintaan OTP dalam 15 menit terakhir. Tunggu sebentar." }, 429);
      }

      const code = generateOtp6();
      const expiresAt = new Date(Date.now() + 300 * 1000).toISOString();
      await sbRest("otp_codes", {
        method: "POST",
        body: JSON.stringify({
          user_id: u.id,
          email,
          code,
          type: "email",
          status: "pending",
          expires_at: expiresAt,
        }),
      });

      const otpSubject = "Kode OTP Biometrik e-KYC PT GIO910";
      const otpBody = [
        `Halo ${u.name || "Rekan GIO910"},`,
        "",
        `Kode OTP Verifikasi Biometrik e-KYC PT GIO910 Anda adalah: ${code}`,
        "",
        "Kode ini berlaku selama 5 menit dan hanya dapat digunakan satu kali.",
        "Jangan bagikan kode OTP ini kepada siapa pun, termasuk pihak yang mengaku admin.",
        "",
        "— Sistem Keamanan Zero-Trust PT GIO910 (https://gio910-biz.vercel.app)",
      ].join("\n");

      let delivery = "queued";
      let channelNote = "Antrean Internal";

      // Tier 1: Direct Gmail SMTP (smtp.gmail.com:465 TLS)
      if (GMAIL_USER && GMAIL_APP_PASSWORD) {
        const smtpRes = await sendViaGmailSmtp(email, otpSubject, otpBody);
        if (smtpRes.ok) {
          delivery = "gmail_smtp";
          channelNote = "Terkirim (Gmail SMTP)";
        }
      }

      // Tier 2: Resend API (optional)
      if (delivery === "queued" && RESEND_API_KEY) {
        try {
          const r = await fetch("https://api.resend.com/emails", {
            method: "POST",
            headers: { Authorization: `Bearer ${RESEND_API_KEY}`, "Content-Type": "application/json" },
            body: JSON.stringify({
              from: RESEND_FROM,
              to: [email],
              subject: otpSubject,
              text: otpBody,
            }),
          });
          if (r.ok) {
            delivery = "resend";
            channelNote = "Terkirim (Resend)";
          }
        } catch { /* fall through */ }
      }

      // Tier 3: Supabase Auth Native Email OTP (/auth/v1/otp)
      if (delivery === "queued") {
        const sbRes = await sendViaSupabaseAuthOtp(email, u.name || email);
        if (sbRes.ok) {
          delivery = "supabase_auth_email";
          channelNote = "Terkirim (Supabase Auth Email)";
        }
      }

      await sbRest("notifications_queue", {
        method: "POST",
        body: JSON.stringify({
          kanal: "OTP Biometrik e-KYC",
          penerima: email,
          pesan: `Permintaan OTP e-KYC diterbitkan (berlaku 5 menit, kanal: ${delivery})`,
          status: channelNote,
        }),
      }).catch(() => {});

      const maskedEmail = email.replace(/^(..).+(@.*)$/, "$1***$2");
      const sentToInbox = delivery === "gmail_smtp" || delivery === "resend" || delivery === "supabase_auth_email";
      return jsonRes(req, {
        ok: true,
        delivery,
        maskedEmail,
        expiresInSec: 300,
        message: sentToInbox
          ? `Kode OTP telah dikirim ke Inbox ${maskedEmail} via ${delivery === "gmail_smtp" ? "Gmail SMTP" : delivery === "resend" ? "Resend" : "Supabase Auth Email"} (berlaku 5 menit). Cek folder Inbox / Spam.`
          : `Permintaan OTP tercatat untuk ${maskedEmail}, namun pengiriman email gagal (periksa GMAIL_APP_PASSWORD atau kuota Supabase Auth Email).`,
      });
    }

    if (route === "/verify-otp" && req.method === "POST") {
      const b = await readJson(req);
      const identifier = String(b.identifier || b.email || b.id || "").trim();
      const code = String(b.code || b.otp || "").trim();
      if (!identifier || !code) return jsonRes(req, { ok: false, error: "Email/ID dan kode OTP wajib diisi." }, 400);

      const u = await resolveUser(identifier);
      if (!u || !u.is_active) return jsonRes(req, { ok: false, error: "Kredensial tidak valid." }, 401);

      const kyc = await getUserKyc(u.id);
      if (hasEnrolledIdDoc(kyc)) {
        return jsonRes(req, {
          ok: false,
          code: "BIOMETRIC_EKYC_REQUIRED",
          error: "Akun ini telah terdaftar e-KYC KTP/KIA/Paspor. Login wajib menggunakan Verifikasi Biometrik (Muka + Suara + Maps atau Muka + OTP + ZIP Terenkripsi + Maps).",
          required_endpoint: "/api/auth/biometric-login",
        }, 403);
      }

      const emailLower = u.email.toLowerCase();
      const nowIso = new Date().toISOString();
      const rows = await sbRest(
        `otp_codes?select=id,code,expires_at,status&email=eq.${encodeURIComponent(emailLower)}&code=eq.${encodeURIComponent(code)}&status=eq.pending&expires_at=gte.${encodeURIComponent(nowIso)}&order=created_at.desc&limit=1`
      ) as Array<{ id: string; code: string; expires_at: string; status: string }>;

      let verified = false;
      if (rows && rows.length) {
        verified = true;
        await sbRest(`otp_codes?id=eq.${encodeURIComponent(rows[0].id)}`, {
          method: "PATCH",
          body: JSON.stringify({ status: "used", used_at: nowIso }),
        });
      } else {
        // Fallback verify against Supabase Auth Native Email OTP
        verified = await verifyViaSupabaseAuthOtp(emailLower, code);
      }

      if (!verified) {
        return jsonRes(req, { ok: false, error: "Kode OTP tidak cocok atau sudah kedaluwarsa. Klik Kirim OTP ulang." }, 401);
      }

      const sess = await issueSession(req, u, "onboarding-kyc-otp", 30 * 60 * 1000);
      return jsonRes(req, {
        ok: true,
        authMethod: "onboarding-kyc-otp",
        onboarding_kyc_required: true,
        notice: "Sesi sementara (30 menit) khusus pendaftaran KTP/KIA/Paspor & Biometrik. Setelah KTP diunggah, login berikutnya wajib Biometrik penuh.",
        ...sess,
      });
    }

    if (route === "/logout" && req.method === "POST") {
      const authHdr = req.headers.get("authorization") || "";
      const token = (
        req.headers.get("x-session-token") ||
        req.headers.get("x-gio-session") ||
        req.headers.get("x-rcos-token") ||
        (authHdr.startsWith("Bearer ") ? authHdr.slice(7) : "")
      ).trim();
      if (token) {
        await sbRest(`sessions?token=eq.${encodeURIComponent(token)}`, {
          method: "PATCH",
          body: JSON.stringify({ status: "revoked" }),
        }).catch(() => {});
      }
      return jsonRes(req, { ok: true });
    }

    return jsonRes(req, { ok: false, error: `Route tidak ditemukan: ${req.method} ${route}` }, 404);
  } catch (err) {
    return jsonRes(req, { ok: false, error: err instanceof Error ? err.message : "Internal auth error" }, 500);
  }
});
