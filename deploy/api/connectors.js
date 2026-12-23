"use strict";

const {
  applyZeroTrustCors,
  isAllowedWebAsset,
  hasSessionOrElevatedAuth,
} = require("../lib/zero-trust");

const SUPABASE_API = (
  process.env.KAI_SUPABASE_API_URL ||
  "https://bhgaryezfehvfrhzlgaa.supabase.co/functions/v1/gio910-api"
).replace(/\/+$/, "");

const SUPABASE_ANON =
  process.env.KAI_SUPABASE_ANON_KEY ||
  "sb_publishable_tcATbDiXr-ZwsrxXRpd4tw_jZC9omdj";

const WP_SITES = [
  {
    id: "gerai",
    domain: "gio910gerai.wordpress.com",
    role: "primary_official_wordpress_site",
    restUrl: "https://public-api.wordpress.com/wp/v2/sites/gio910gerai.wordpress.com/posts?per_page=10",
  },
];

async function probeWordPressSite(site) {
  try {
    const r = await fetch(site.restUrl, { headers: { Accept: "application/json" } });
    if (!r.ok) {
      return { ...site, ok: false, status: r.status, postCount: 0, posts: [] };
    }
    const items = await r.json().catch(() => []);
    const posts = Array.isArray(items)
      ? items.map((p) => ({
          id: p.id,
          date: p.date,
          slug: p.slug,
          link: p.link,
          title: (p.title && p.title.rendered) || "",
        }))
      : [];
    return { ...site, ok: true, status: r.status, postCount: posts.length, posts };
  } catch (err) {
    return {
      ...site,
      ok: false,
      status: 0,
      error: err && err.message ? err.message : String(err),
      postCount: 0,
      posts: [],
    };
  }
}

function buildStackFiles(baseUrl) {
  const schemaSql = [
    "-- GIO910 Core Schema (Supabase Postgres + Realtime + 171/171 FORCE RLS)",
    "-- Jalankan pada Supabase SQL Editor (Project: bhgaryezfehvfrhzlgaa)",
    "CREATE TABLE IF NOT EXISTS public.gio_attendance (",
    "  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),",
    "  emp_id text NOT NULL, nama text NOT NULL, role text,",
    "  work_date date NOT NULL, status text DEFAULT 'Hadir',",
    "  work_mode text DEFAULT 'WFO', location_note text,",
    "  lat double precision, lng double precision, distance_m integer,",
    "  created_at timestamptz DEFAULT now()",
    ");",
    "CREATE TABLE IF NOT EXISTS public.gio_web_assets (",
    "  name text PRIMARY KEY, content_type text NOT NULL, body text NOT NULL,",
    "  updated_at timestamptz DEFAULT now()",
    ");",
    "CREATE TABLE IF NOT EXISTS public.configurations (",
    "  key text PRIMARY KEY, value jsonb NOT NULL, description text,",
    "  category text DEFAULT 'runtime', is_encrypted boolean DEFAULT false,",
    "  updated_at timestamptz DEFAULT now()",
    ");",
    "CREATE TABLE IF NOT EXISTS public.gio_connectors (",
    "  slug text PRIMARY KEY, name text NOT NULL, category text,",
    "  arena_status text DEFAULT 'on', last_synced_at timestamptz, updated_at timestamptz DEFAULT now()",
    ");",
  ].join("\n");

  const edgeTs = [
    "// GIO910 Supabase Edge Function (gio910-api — RCOS v8.8.0)",
    "// Deploy: supabase functions deploy gio910-api --no-verify-jwt",
    'import { createClient } from "npm:@supabase/supabase-js@2";',
    "const cors = {",
    '  "Access-Control-Allow-Origin": "",',
    '  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-session-token, x-gio-session, x-api-key",',
    '  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS"',
    "};",
    "Deno.serve(async (req) => {",
    '  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });',
    '  const supabase = createClient(Deno.env.get("SUPABASE_URL") ?? "", Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "", { auth: { autoRefreshToken: false, persistSession: false } });',
    "  const u = new URL(req.url);",
    '  const path = u.pathname.replace(/^\\/functions\\/v1\\/gio910-api/, "") || "/";',
    '  if (path === "/api/health") {',
    '    const { count: connCount } = await supabase.from("gio_connectors").select("*", { count: "exact", head: true }).eq("arena_status", "on");',
    '    return new Response(JSON.stringify({ success: true, status: "healthy", version: "2026.12.01-v880-full-integrated", connectorsOn: connCount || 13, stack: "supabase+vercel" }), { headers: { ...cors, "Content-Type": "application/json" } });',
    "  }",
    '  return new Response(JSON.stringify({ ok: true, path, runtime: "supabase-edge" }), { headers: { ...cors, "Content-Type": "application/json" } });',
    "});",
  ].join("\n");

  const vercelToml = [
    "[[headers]]",
    'source = "/sw.js"',
    "  [[headers.headers]]",
    '  key = "Service-Worker-Allowed"',
    '  value = "/"',
    "",
    "[[rewrites]]",
    'source = "/api/gateway"',
    'destination = "/api/gateway"',
    "[[rewrites]]",
    'source = "/api/connectors/wordpress-live"',
    'destination = "/api/connectors?sub=wordpress-live"',
    "[[rewrites]]",
    'source = "/api/health"',
    'destination = "/api/connectors?sub=health"',
    "[[rewrites]]",
    'source = "/halaman/copy-hub/copy-hub.html"',
    'destination = "/api/copy-hub"',
  ].join("\n");

  const deployMd = [
    "# Panduan Deploy Resmi GIO910 · RCOS v8.8.0 (Supabase + Vercel + 14 Konektor)",
    "",
    `Portal Live: ${baseUrl}`,
    `Supabase API: ${SUPABASE_API}`,
    "",
    "## 1. Backend Supabase (`bhgaryezfehvfrhzlgaa`)",
    "1. Seluruh 171 tabel publik dilindungi RLS + FORCE ROW LEVEL SECURITY (82 migrasi).",
    "2. 16 Edge Functions aktif: `gio910-api`, `gio910-auth`, `gio910-ops`, `gio910-investment`, `gio910-hub`, `gio910-commerce-ops`, `gio910-unified-entry`, `gio910-career`, `gio910-gerai-trust`, `gio910-susu`, `gio910-autopilot`, `gio910-governance`, `gio910-enterprise`, `gio910-corp-functions`, `gio910-decision-engine`, `gio910-brand-engine`.",
    "3. Simpan secret server di Supabase Edge Secrets (`RESEND_API_KEY`, `WHATSAPP_WEBHOOK_URL`, `BITESHIP_API_KEY`, `GEMINI_API_KEY`).",
    "",
    "## 2. Frontend & Serverless Vercel (`rootDirectory: github`)",
    "1. 12/12 Serverless Functions aktif (auth, ops, invest, hub, gateway, cron-daily, connectors, github, installer, app-js, copy-hub, enhancements).",
    "2. Domain kanonis terverifikasi: `` (`misconfigured: false`).",
    "",
    "## 3. Hub 14 Konektor Terpadu & WordPress REST v2",
    "- **13 Aktif**: Supabase, Vercel, GitHub, Google Drive/Sheets/Docs/Slides/Calendar/Gmail, Figma, Notion, Linear, WordPress OAuth & REST v2 (`gio910gerai.wordpress.com`).",
    "- **1 Nonaktif / Dijeda**: Dropbox (aktifkan dari panel konektor Arena bila diperlukan).",
  ].join("\n");

  return {
    "schema.sql": { type: "text/plain; charset=utf-8", body: schemaSql },
    "gio910-api.ts": { type: "text/plain; charset=utf-8", body: edgeTs },
    "vercel.toml": { type: "text/plain; charset=utf-8", body: vercelToml },
    "DEPLOY_SUPABASE_VERCEL.md": { type: "text/markdown; charset=utf-8", body: deployMd },
  };
}

module.exports = async function handler(req, res) {
  applyZeroTrustCors(req, res, "GET, POST, DELETE, OPTIONS");
  res.setHeader("X-GIO910-Proxy", "vercel-connectors-v8.8.0-zero-trust");

  if (req.method === "OPTIONS") {
    return res.status(204).end();
  }

  try {
    const q = req.query || {};
    const sub = String(q.sub || "").trim().toLowerCase();
    const proto = String((req.headers && req.headers["x-forwarded-proto"]) || "https").split(",")[0].trim();
    const host = String(
      (req.headers && (req.headers["x-forwarded-host"] || req.headers.host)) || ""
    )
      .split(",")[0]
      .trim();
    const baseUrl = `${proto}://${host}`;

    if (sub === "wordpress-live") {
      const results = await Promise.all(WP_SITES.map(probeWordPressSite));
      const anyLive = results.some((r) => r.ok);
      return res.status(200).json({
        ok: anyLive,
        version: "2026.12.01-v880-full-integrated",
        primarySite: "gio910gerai.wordpress.com",
        sites: results,
      });
    }

    if (sub === "asset") {
      const name = String(q.name || "").trim();
      if (!name) return res.status(400).send("Missing asset name");
      if (!isAllowedWebAsset(name)) {
        return res.status(403).json({
          ok: false,
          error: "Akses ditolak: aset non-web/internal diblokir (Zero-Trust).",
          non_web_assets_blocked: true,
        });
      }
      const restBase = SUPABASE_API.replace(/\/functions\/v1\/gio910-api$/, "");
      const restUrl = `${restBase}/rest/v1/gio_web_assets?name=eq.${encodeURIComponent(name)}&select=content_type,body`;
      // A failed upstream request is not proof that the page is missing.
      // Retry one transient failure; never retry access-denied responses.
      let assetRes;
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          assetRes = await fetch(restUrl, {
            headers: { apikey: SUPABASE_ANON, Authorization: "Bearer " + SUPABASE_ANON },
          });
          if (assetRes.ok || (assetRes.status < 500 && assetRes.status !== 429)) break;
        } catch (error) {
          if (attempt === 1) throw error;
        }
      }
      if (!assetRes || !assetRes.ok) return res.status(502).send("Layanan aset sementara tidak tersedia.");
      const rows = await assetRes.json().catch(() => null);
      if (!Array.isArray(rows)) return res.status(502).send("Respons layanan aset tidak valid.");
      if (!rows.length) return res.status(404).send("Asset not found: " + name);
      res.setHeader("Content-Type", rows[0].content_type || "application/javascript; charset=utf-8");
      res.setHeader("Cache-Control", "no-store, must-revalidate");
      return res.status(200).send(rows[0].body);
    }

    if (sub === "stack-status") {
      if (!hasSessionOrElevatedAuth(req)) {
        return res.status(401).json({
          ok: false,
          error: "Akses ditolak: status stack internal memerlukan sesi SSO terverifikasi.",
        });
      }
      const map = buildStackFiles(baseUrl);
      const files = Object.keys(map).map((name) => ({
        name,
        exists: true,
        sizeKb: (Buffer.byteLength(map[name].body, "utf8") / 1024).toFixed(1),
      }));
      return res.status(200).json({ ok: true, stack: "supabase+vercel+connectors", files });
    }

    if (sub === "stack-file") {
      if (!hasSessionOrElevatedAuth(req)) {
        return res.status(401).json({
          ok: false,
          error: "Akses ditolak: berkas stack internal memerlukan sesi SSO terverifikasi.",
        });
      }
      const name = String(q.name || q.file || "").trim();
      const map = buildStackFiles(baseUrl);
      const item = map[name];
      if (!item) return res.status(404).send("Stack file not found: " + name);
      res.setHeader("Content-Type", item.type);
      res.setHeader("Content-Disposition", `attachment; filename="${name}"`);
      return res.status(200).send(item.body);
    }

    const routeMap = {
      "": "/api/connectors",
      connectors: "/api/connectors",
      action: "/api/connectors/action",
      webhook: "/api/connectors/webhook",
      config: "/api/config",
      health: "/api/health",
      "system-status": "/api/system-status",
      workspace: "/api/workspace",
      dao: "/api/dao/proposals",
      "dao-vote": "/api/dao/vote",
      seo: "/api/seo/inquiries",
      "copyhub-schedule": "/api/copyhub/schedule",
      "copyhub-params": "/api/copyhub/params",
      "copyhub-config": "/api/copyhub/config",
      "copyhub-blog": "/api/copyhub/blog",
      absen: "/api/absen",
      "attendance-checkin": "/api/attendance/checkin",
      "absen-challenge": "/api/absen/challenge",
      "auth-set-password": "/api/auth/set-password",
      "auth-zip-issue": "/api/auth/zip-issue",
      "auth-login-manual": "/api/auth/login-manual",
      "auth-me": "/api/auth/me",
      "kyc-me": "/api/kyc/me",
      "kyc-enroll-face": "/api/kyc/enroll-face",
      "kyc-enroll-voice": "/api/kyc/enroll-voice",
      "kyc-submit-document": "/api/kyc/submit-document",
      "kyc-list": "/api/kyc/list",
      "kyc-inspect": "/api/kyc/inspect",
      "kyc-review": "/api/kyc/review",
    };
    const targetPath = routeMap[sub];
    if (!targetPath) {
      return res.status(404).json({ error: "Unknown connector proxy subroute: " + sub });
    }
    const fwdParams = new URLSearchParams();
    for (const [k, v] of Object.entries(q)) {
      if (k !== "sub" && v !== undefined && v !== null) fwdParams.set(k, String(v));
    }
    const qsStr = fwdParams.toString() ? "?" + fwdParams.toString() : "";

    const headers = {
      apikey: SUPABASE_ANON,
      Authorization: "Bearer " + SUPABASE_ANON,
      "Content-Type": "application/json",
    };
    if (req.headers["x-session-token"]) headers["x-session-token"] = String(req.headers["x-session-token"]);
    if (req.headers["x-gio-session"]) headers["x-gio-session"] = String(req.headers["x-gio-session"]);
    if (req.headers["x-api-key"]) headers["x-api-key"] = String(req.headers["x-api-key"]);

    const upstreamRes = await fetch(SUPABASE_API + targetPath + qsStr, {
      method: req.method,
      headers,
      body:
        req.method !== "GET" && req.method !== "HEAD" && req.body !== undefined
          ? typeof req.body === "string"
            ? req.body
            : JSON.stringify(req.body)
          : undefined,
    });

    const rawText = await upstreamRes.text();
    let payload;
    try {
      payload = JSON.parse(rawText);
    } catch {
      payload = { raw: rawText };
    }
    return res.status(upstreamRes.status).json(payload);
  } catch (err) {
    return res.status(500).json({ error: err && err.message ? err.message : String(err) });
  }
};
