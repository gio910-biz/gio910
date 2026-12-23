"use strict";

const { applyZeroTrustCors } = require("../lib/zero-trust");

const SUPABASE_URL = (
  process.env.KAI_SUPABASE_URL || "https://bhgaryezfehvfrhzlgaa.supabase.co"
).replace(/\/+$/, "");

const SUPABASE_ANON =
  process.env.KAI_SUPABASE_ANON_KEY ||
  "sb_publishable_tcATbDiXr-ZwsrxXRpd4tw_jZC9omdj";

module.exports = async function handler(req, res) {
  applyZeroTrustCors(req, res, "GET, OPTIONS");
  if (req.method === "OPTIONS") return res.status(204).end();
  try {
    const assetUrl = `${SUPABASE_URL}/rest/v1/gio_web_assets?name=eq.copy-hub-v46.html&select=content_type,body`;
    const r = await fetch(assetUrl, {
      headers: { apikey: SUPABASE_ANON, Authorization: "Bearer " + SUPABASE_ANON },
    });
    const rows = await r.json().catch(() => []);
    if (!r.ok || !Array.isArray(rows) || !rows.length) {
      res.status(502).send("Copy Hub v46 asset belum tersedia di Supabase gio_web_assets.");
      return;
    }
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.setHeader("Cache-Control", "no-store, must-revalidate");
    let html = String(rows[0].body || "");
    // Patch only the known older web bundle; retain every other part of the live page.
    // A changed upstream bundle is never overwritten by this compatibility patch.
    const bundlePattern = /(<script\b[^>]*\bid=["']kai-bundle-web["'][^>]*>)([\s\S]*?)(<\/script\s*>)/i;
    const match = html.match(bundlePattern);
    if (match && require("node:crypto").createHash("sha256").update(match[2]).digest("hex") === "864a0c985a13b06e8b391c97959e97cc5874f436cdee992af4f1edbaac9932fd") {
      const replacementBundle = require("../copyhub-patches/web-bundle.cjs");
      html = html.replace(bundlePattern, (_whole, open, _old, close) => open + replacementBundle + close);
    }
    if (!html.includes("/berkas/kai-access.js")) {
      html = html.replace(
        /(<script[^>]*kai-security-v46\.js[^>]*><\/script>)/i,
        '<script src="/aset/assets/kai-access.js?v=20261201v853"></script>\n    $1'
      );
    }
    if (!html.includes("kai-kyc-v47.js")) {
      html = html.replace(
        /(<script[^>]*kai-security-v46\.js[^>]*><\/script>)/i,
        '$1\n    <script src="/aset/assets/kai-kyc-v47.js?v=20261201v853"></script>'
      );
    }
    res.status(200).send(html);
  } catch (err) {
    res.status(500).send("Kesalahan memuat copy-hub: " + (err && err.message ? err.message : String(err)));
  }
};
