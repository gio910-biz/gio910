"use strict";

const { applyZeroTrustCors, hasSessionOrElevatedAuth } = require("../lib/zero-trust");

const SUPABASE_INVEST_URL = (
  process.env.KAI_SUPABASE_INVEST_URL ||
  "https://bhgaryezfehvfrhzlgaa.supabase.co/functions/v1/gio910-investment"
).replace(/\/+$/, "");

const SUPABASE_ANON =
  process.env.KAI_SUPABASE_ANON_KEY ||
  "sb_publishable_tcATbDiXr-ZwsrxXRpd4tw_jZC9omdj";

function buildUpstreamUrl(req) {
  const q = req.query || {};
  const rawPath = String(q.path || "").replace(/^\/+/, "");
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(q)) {
    if (k !== "path" && v !== undefined && v !== null) params.set(k, String(v));
  }
  const qs = params.toString() ? "?" + params.toString() : "";
  return `${SUPABASE_INVEST_URL}${rawPath ? "/" + rawPath : ""}${qs}`;
}

module.exports = async function handler(req, res) {
  applyZeroTrustCors(req, res, "GET, POST, PUT, PATCH, DELETE, OPTIONS");
  res.setHeader("X-GIO910-Proxy", "vercel-invest-v8.5.3-zero-trust");
  res.setHeader("Cache-Control", "no-store, must-revalidate");
  if (req.method === "OPTIONS") return res.status(204).end();

  const rawPath = String((req.query && req.query.path) || "").replace(/^\/+/, "").toLowerCase();
  const isPublicInvestPath =
    rawPath === "health" || rawPath.startsWith("public/") || rawPath === "public";
  if (!isPublicInvestPath && !hasSessionOrElevatedAuth(req)) {
    return res.status(401).json({
      ok: false,
      error: "Akses ditolak: Investment OS Holding memerlukan sesi SSO terverifikasi.",
      invest_workspace_auth: "required",
    });
  }

  try {
    const headers = {
      apikey: SUPABASE_ANON,
      Authorization: req.headers.authorization || "Bearer " + SUPABASE_ANON,
      "Content-Type": req.headers["content-type"] || "application/json",
    };
    for (const h of ["x-session-token", "x-gio-session", "x-api-key", "x-master-key"]) {
      if (req.headers[h]) headers[h] = String(req.headers[h]);
    }

    const upstream = await fetch(buildUpstreamUrl(req), {
      method: req.method,
      headers,
      body:
        req.method !== "GET" && req.method !== "HEAD" && req.body !== undefined
          ? typeof req.body === "string"
            ? req.body
            : JSON.stringify(req.body)
          : undefined,
    });

    const ct = upstream.headers.get("content-type") || "application/json; charset=utf-8";
    const text = await upstream.text();
    res.setHeader("Content-Type", ct);
    return res.status(upstream.status).send(text);
  } catch (err) {
    return res.status(502).json({ ok: false, error: err && err.message ? err.message : String(err) });
  }
};
