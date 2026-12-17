"use strict";

const crypto = require("crypto");

const SUPABASE_OPS_URL = (
  process.env.KAI_SUPABASE_OPS_URL ||
  "https://bhgaryezfehvfrhzlgaa.supabase.co/functions/v1/gio910-ops"
).replace(/\/+$/, "");

const SUPABASE_ANON =
  process.env.KAI_SUPABASE_ANON_KEY ||
  "sb_publishable_tcATbDiXr-ZwsrxXRpd4tw_jZC9omdj";

function safeEqual(a, b) {
  const ab = Buffer.from(String(a || ""));
  const bb = Buffer.from(String(b || ""));
  if (ab.length === 0 || ab.length !== bb.length) return false;
  return crypto.timingSafeEqual(ab, bb);
}

module.exports = async function handler(req, res) {
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");

  const expected = String(process.env.RCOS_CRON_SECRET || "").trim();
  const authHeader = String((req.headers && req.headers.authorization) || "");
  const bearer = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
  const headerSecret = String((req.headers && req.headers["x-rcos-cron-secret"]) || "").trim();
  const isVercelCron = String((req.headers && req.headers["x-vercel-cron"]) || "") === "1";

  const authorized =
    (expected && (safeEqual(bearer, expected) || safeEqual(headerSecret, expected))) ||
    (isVercelCron && !expected);

  if (!authorized) {
    return res.status(401).json({
      ok: false,
      error: "Unauthorized cron invocation (missing or invalid RCOS_CRON_SECRET).",
    });
  }

  try {
    const upstream = await fetch(`${SUPABASE_OPS_URL}/cron/daily`, {
      method: "POST",
      headers: {
        apikey: SUPABASE_ANON,
        Authorization: "Bearer " + SUPABASE_ANON,
        "Content-Type": "application/json",
        "x-rcos-cron-secret": expected,
      },
      body: JSON.stringify({
        source: "vercel-cron-daily",
        project_role: process.env.KAI_PROJECT_ROLE || "holding-primary",
        triggered_at: new Date().toISOString(),
      }),
    });

    const raw = await upstream.text();
    let data;
    try {
      data = JSON.parse(raw);
    } catch {
      data = { raw };
    }
    return res.status(upstream.ok ? 200 : upstream.status).json({
      ok: upstream.ok,
      upstream_status: upstream.status,
      data,
    });
  } catch (err) {
    return res.status(502).json({
      ok: false,
      error: err && err.message ? err.message : String(err),
    });
  }
};
