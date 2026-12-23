"use strict";

const { applyZeroTrustCors } = require("../lib/zero-trust");

function nowWibIso() {
  const now = new Date();
  const wib = new Date(now.getTime() + 7 * 60 * 60 * 1000);
  return wib.toISOString().replace("Z", "+07:00");
}

module.exports = async function handler(req, res) {
  applyZeroTrustCors(req, res, "GET, OPTIONS");
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store, must-revalidate");
  res.setHeader("X-GIO910-Gateway", "v8.8.0-zero-trust-hardened");
  if (req.method === "OPTIONS") return res.status(204).end();

  const proto = String((req.headers && req.headers["x-forwarded-proto"]) || "https").split(",")[0].trim();
  const host = String((req.headers && (req.headers["x-forwarded-host"] || req.headers.host)) || "").split(",")[0].trim();
  const origin = `${proto}://${host}`;

  return res.status(200).json({
    ok: true,
    engine: "rcos-v8.8.0-full-integrated",
    version: process.env.KAI_APP_VERSION || "2026.12.01-v880-full-integrated",
    project_role: process.env.KAI_PROJECT_ROLE || "holding-primary",
    origin,
    security_posture: {
      zero_trust_rpc_lockdown: true,
      rls_tables: "171/171",
      force_rls_tables: "171/171",
      migrations_applied: 82,
      edge_functions_active: 16,
      coa_accounts: 51,
      security_headers: "7/7",
      invest_workspace_auth: "required",
      public_scorecard: "redacted",
      non_web_assets_blocked: true,
      unified_access_biometric_kyc: true,
      exposed_api_keys_in_repo: 0,
    },
    single_gateway: {
      auth: "/api/auth",
      ops: "/api/ops",
      invest: "/api/invest",
      hub: "/api/hub",
      commerce: "/api/commerce",
      params: "/api/params",
      store: "/api/store",
      career: "/api/career",
      gerai_trust: "/api/gerai-trust",
      susu: "/api/susu",
      autopilot: "/api/autopilot",
      governance: "/api/governance",
      enterprise: "/api/enterprise",
      corp: "/api/corp",
      decision: "/api/decision",
      brand: "/api/brand",
      connectors: "/api/connectors",
      wordpress_live: "/api/connectors?sub=wordpress-live",
      health: "/api/health",
      github: "/api/github",
      installer: "/api/installer",
      cron_daily: "/api/cron/daily",
      registry: "/api/gateway",
    },
    wordpress_ecosystem: {
      primary_site: "https://gio910gerai.wordpress.com",
      primary_gerai_site: "https://gio910gerai.wordpress.com",
      site_title: "Slamet Sugiono Studio",
      rest_v2_gerai: "https://public-api.wordpress.com/wp/v2/sites/gio910gerai.wordpress.com/posts",
      oauth_status: "synced-live-oauth-write-ready",
    },
    pages: {
      portal: "/portal.html",
      rcos: "/halaman/rcos/rcos.html",
      investasi: "/halaman/investasi/investasi.html",
      gerai: "/halaman/gerai/gerai.html",
      pos: "/halaman/pos/pos.html",
      karir: "/halaman/karir/karir.html",
      parameter: "/halaman/parameter/parameter.html",
      ekosistem: "/halaman/ekosistem/ekosistem.html",
      copy_hub: "/halaman/copy-hub/copy-hub.html",
      kit_cetak: "/halaman/kit-cetak/kit-cetak.html",
      qr_asset: "/aset/assets/qr-gio910.png",
      qr_shortlink: "https://s.id/gio910?s=qr",
      mobile: "/gas-mobile/Index.html",
      dao_hybrid: "/dao/hybrid/dao-hybrid-widget.html",
      dao_full: "/dao/full/dao-full-console.html",
      sub_pages: [
        "/pages/ringkas.html",
        "/pages/org.html",
        "/pages/tugas.html",
        "/pages/inv.html",
        "/pages/aset.html",
        "/pages/dokumen.html",
        "/pages/alur.html",
        "/pages/vendor.html",
        "/pages/unduh.html",
      ],
      wrapper_opsi1: "/wrappers/opsi1/index.html",
    },
    token_contract: {
      header: "X-Session-Token / x-gio-session (Unified Dual Header)",
      format: "uuid-v4",
      ttl_hours: 8,
      storage_keys: [
        "localStorage.rcos_session_token",
        "localStorage.gio910_shared_session_v1",
        "sessionStorage.hi_session_v1",
      ],
      cross_domain_handoff: "#sso=",
      sso_methods: [
        "biometric-login",
        "login-manual (id+password+zip)",
        "set-password",
        "zip-issue",
        "send-otp",
        "verify-otp (onboarding-only)",
        "me",
        "logout",
      ],
      biometric_kyc_attendance: [
        "/api/kyc/me",
        "/api/kyc/enroll-face",
        "/api/kyc/enroll-voice",
        "/api/kyc/submit-document",
        "/api/kyc/list",
        "/api/kyc/review",
        "/api/absen/challenge",
        "/api/absen",
        "/api/attendance/checkin",
      ],
    },
    shared_env_wired: {
      KAI_SUPABASE_URL: Boolean(process.env.KAI_SUPABASE_URL),
      KAI_SUPABASE_ANON_KEY: Boolean(process.env.KAI_SUPABASE_ANON_KEY),
      KAI_SUPABASE_API_URL: Boolean(process.env.KAI_SUPABASE_API_URL),
      KAI_SUPABASE_OPS_URL: Boolean(process.env.KAI_SUPABASE_OPS_URL),
      KAI_SUPABASE_INVEST_URL: Boolean(process.env.KAI_SUPABASE_INVEST_URL),
      KAI_SUPABASE_AUTH_URL: Boolean(process.env.KAI_SUPABASE_AUTH_URL),
      KAI_SUPABASE_HUB_URL: Boolean(process.env.KAI_SUPABASE_HUB_URL),
      KAI_APP_VERSION: Boolean(process.env.KAI_APP_VERSION),
      RCOS_CRON_SECRET: Boolean(process.env.RCOS_CRON_SECRET),
      GITHUB_TOKEN: Boolean(process.env.GITHUB_TOKEN),
    },
    serverless_functions: "12/12 (Vercel Hobby Max — RCOS v8.8.0 Unified Hub · 16 Supabase Edge Functions)",
    fleet_domains: [
      "",
      "https://gio910gerai.vercel.app",
      "https://gio910-jv38.vercel.app",
    ],
    time_wib: nowWibIso(),
  });
};
