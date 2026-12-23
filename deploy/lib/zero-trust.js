"use strict";

/**
 * GIO910 Zero-Trust Security Helper (RCOS v8.5.3 Hardened)
 * Shared across all 12 Vercel serverless functions in github/api/
 * (kept outside github/api/ to stay within Vercel Hobby 12-function cap).
 */

const ALLOWED_ORIGINS = new Set([
  "",
  "https://www.",
  "https://gio910-jv38.vercel.app",
  "https://gio910.vercel.app",
  "https://gio910gerai.vercel.app",
  "https://gio910-biz.vercel.app",
  "https://gio910.biz.id",
  "https://slam691410.github.io",
]);

const UUID_V4_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const BLOCKED_ASSET_NAMES = new Set([
  "build-opsi.sh",
  "dao-hybrid-sync.ts",
  "dao-panduan.md",
  "readme-md",
  "seo-artikel.md",
  "vercel-opsi2-panduan.md",
  "app-js-v46-patches-d.json",
  "app-js-v45-patches-c.json",
  "app-js-v44-patches-b.json",
  "app-js-v44-patches-a.json",
]);

const ALLOWED_WEB_ASSET_EXT_RE = /\.(html|js|css|svg|xml|webmanifest|sol)$/i;

function resolveAllowedOrigin(req) {
  const origin = String((req && req.headers && req.headers.origin) || "").trim();
  if (origin && ALLOWED_ORIGINS.has(origin)) {
    return origin;
  }
  return "";
}

function applyZeroTrustCors(req, res, methods = "GET, POST, OPTIONS") {
  const allowOrigin = resolveAllowedOrigin(req);
  res.setHeader("Access-Control-Allow-Origin", allowOrigin);
  res.setHeader("Vary", "Origin");
  res.setHeader(
    "Access-Control-Allow-Headers",
    "authorization, apikey, content-type, x-session-token, x-gio-session, x-rcos-token, x-api-key, x-master-key"
  );
  res.setHeader("Access-Control-Allow-Methods", methods);
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  return allowOrigin;
}

function isAllowedWebAsset(rawName) {
  const name = String(rawName || "").trim();
  if (!name || name.length > 160) return false;
  if (name.includes("..") || name.includes("/") || name.includes("\\") || name.includes("\0")) {
    return false;
  }
  const lower = name.toLowerCase();
  if (BLOCKED_ASSET_NAMES.has(lower)) return false;
  if (
    lower.startsWith("rollback-safety-") ||
    lower.startsWith("attendance-sync-before-") ||
    lower.includes(".secret") ||
    lower.includes(".env") ||
    lower.endsWith(".sh") ||
    lower.endsWith(".ts") ||
    lower.endsWith(".md") ||
    lower.endsWith(".json")
  ) {
    return false;
  }
  return ALLOWED_WEB_ASSET_EXT_RE.test(name);
}

function extractSessionToken(req) {
  const h = (req && req.headers) || {};
  const direct = String(
    h["x-session-token"] || h["x-gio-session"] || h["x-rcos-token"] || ""
  ).trim();
  if (UUID_V4_RE.test(direct)) return direct;

  const auth = String(h.authorization || "").trim();
  if (auth.toLowerCase().startsWith("bearer ")) {
    const candidate = auth.slice(7).trim();
    if (UUID_V4_RE.test(candidate)) return candidate;
  }
  return "";
}

function hasValidMasterOrCronKey(req) {
  const h = (req && req.headers) || {};
  const expectedMaster = String(process.env.KAI_MASTER_KEY || "").trim();
  const providedMaster = String(h["x-master-key"] || "").trim();
  if (expectedMaster && providedMaster && providedMaster === expectedMaster) {
    return true;
  }
  const expectedCron = String(process.env.RCOS_CRON_SECRET || "").trim();
  const providedCron = String(h["x-rcos-cron-secret"] || "").trim();
  if (expectedCron && providedCron && providedCron === expectedCron) {
    return true;
  }
  return false;
}

function hasSessionOrElevatedAuth(req) {
  return Boolean(extractSessionToken(req) || hasValidMasterOrCronKey(req));
}

module.exports = {
  ALLOWED_ORIGINS,
  UUID_V4_RE,
  BLOCKED_ASSET_NAMES,
  resolveAllowedOrigin,
  applyZeroTrustCors,
  isAllowedWebAsset,
  extractSessionToken,
  hasValidMasterOrCronKey,
  hasSessionOrElevatedAuth,
};
