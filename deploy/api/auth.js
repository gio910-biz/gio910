"use strict";

const { applyZeroTrustCors } = require("../lib/zero-trust");

const SUPABASE_AUTH_URL = (
  process.env.KAI_SUPABASE_AUTH_URL ||
  "https://bhgaryezfehvfrhzlgaa.supabase.co/functions/v1/gio910-auth"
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
  return `${SUPABASE_AUTH_URL}${rawPath ? "/" + rawPath : ""}${qs}`;
}

module.exports = async function handler(req, res) {
  applyZeroTrustCors(req, res, "GET, POST, OPTIONS");
  res.setHeader("X-GIO910-Proxy", "vercel-auth-v8.5.3-zero-trust");
  res.setHeader("Cache-Control", "no-store, must-revalidate");
  if (req.method === "OPTIONS") return res.status(204).end();

  try {
    const headers = {
      apikey: SUPABASE_ANON,
      Authorization: req.headers.authorization || "Bearer " + SUPABASE_ANON,
      "Content-Type": req.headers["content-type"] || "application/json",
    };
    for (const h of ["x-session-token", "x-gio-session", "x-api-key", "x-master-key", "x-forwarded-for", "user-agent"]) {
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
