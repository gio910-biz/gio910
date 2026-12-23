"use strict";

const { applyZeroTrustCors } = require("../lib/zero-trust");

const SUPABASE_HUB_URL = (
  process.env.KAI_SUPABASE_HUB_URL ||
  "https://bhgaryezfehvfrhzlgaa.supabase.co/functions/v1/gio910-hub"
).replace(/\/+$/, "");

const SUPABASE_COMMERCE_URL = (
  process.env.KAI_SUPABASE_COMMERCE_URL ||
  "https://bhgaryezfehvfrhzlgaa.supabase.co/functions/v1/gio910-commerce-ops"
).replace(/\/+$/, "");

const SUPABASE_CAREER_URL = (
  process.env.KAI_SUPABASE_CAREER_URL ||
  "https://bhgaryezfehvfrhzlgaa.supabase.co/functions/v1/gio910-career"
).replace(/\/+$/, "");

const SUPABASE_GERAI_TRUST_URL = (
  process.env.KAI_SUPABASE_GERAI_TRUST_URL ||
  "https://bhgaryezfehvfrhzlgaa.supabase.co/functions/v1/gio910-gerai-trust"
).replace(/\/+$/, "");

const SUPABASE_SUSU_URL = (
  process.env.KAI_SUPABASE_SUSU_URL ||
  "https://bhgaryezfehvfrhzlgaa.supabase.co/functions/v1/gio910-susu"
).replace(/\/+$/, "");

const SUPABASE_AUTOPILOT_URL = (
  process.env.KAI_SUPABASE_AUTOPILOT_URL ||
  "https://bhgaryezfehvfrhzlgaa.supabase.co/functions/v1/gio910-autopilot"
).replace(/\/+$/, "");

const SUPABASE_GOVERNANCE_URL = (
  process.env.KAI_SUPABASE_GOVERNANCE_URL ||
  "https://bhgaryezfehvfrhzlgaa.supabase.co/functions/v1/gio910-governance"
).replace(/\/+$/, "");

const SUPABASE_ENTERPRISE_URL = (
  process.env.KAI_SUPABASE_ENTERPRISE_URL ||
  "https://bhgaryezfehvfrhzlgaa.supabase.co/functions/v1/gio910-enterprise"
).replace(/\/+$/, "");

const SUPABASE_CORP_URL = (
  process.env.KAI_SUPABASE_CORP_URL ||
  "https://bhgaryezfehvfrhzlgaa.supabase.co/functions/v1/gio910-corp-functions"
).replace(/\/+$/, "");

const SUPABASE_DECISION_URL = (
  process.env.KAI_SUPABASE_DECISION_URL ||
  "https://bhgaryezfehvfrhzlgaa.supabase.co/functions/v1/gio910-decision-engine"
).replace(/\/+$/, "");

const SUPABASE_BRAND_URL = (
  process.env.KAI_SUPABASE_BRAND_URL ||
  "https://bhgaryezfehvfrhzlgaa.supabase.co/functions/v1/gio910-brand-engine"
).replace(/\/+$/, "");
const SUPABASE_ANON =
  process.env.KAI_SUPABASE_ANON_KEY ||
  "sb_publishable_tcATbDiXr-ZwsrxXRpd4tw_jZC9omdj";

function buildUpstreamUrl(req) {
  const q = req.query || {};
  const scope = String(q.scope || "hub").trim().toLowerCase();
  const rawPath = String(q.path || "").replace(/^\/+/, "");
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(q)) {
    if (k !== "path" && k !== "scope" && v !== undefined && v !== null) params.set(k, String(v));
  }
  const qs = params.toString() ? "?" + params.toString() : "";

  if (scope === "commerce") {
    return `${SUPABASE_COMMERCE_URL}${rawPath ? "/" + rawPath : ""}${qs}`;
  }
  if (scope === "career") {
    return `${SUPABASE_CAREER_URL}${rawPath ? "/" + rawPath : ""}${qs}`;
  }
  if (scope === "gerai-trust") {
    return `${SUPABASE_GERAI_TRUST_URL}${rawPath ? "/" + rawPath : ""}${qs}`;
  }
  if (scope === "susu") {
    return `${SUPABASE_SUSU_URL}${rawPath ? "/" + rawPath : ""}${qs}`;
  }
  if (scope === "autopilot") {
    return `${SUPABASE_AUTOPILOT_URL}${rawPath ? "/" + rawPath : ""}${qs}`;
  }
  if (scope === "governance") {
    return `${SUPABASE_GOVERNANCE_URL}${rawPath ? "/" + rawPath : ""}${qs}`;
  }
  if (scope === "enterprise") {
    return `${SUPABASE_ENTERPRISE_URL}${rawPath ? "/" + rawPath : ""}${qs}`;
  }
  if (scope === "corp") {
    return `${SUPABASE_CORP_URL}${rawPath ? "/" + rawPath : ""}${qs}`;
  }
  if (scope === "decision") {
    return `${SUPABASE_DECISION_URL}${rawPath ? "/" + rawPath : ""}${qs}`;
  }
  if (scope === "brand") {
    return `${SUPABASE_BRAND_URL}${rawPath ? "/" + rawPath : ""}${qs}`;
  }
  const prefix = ["store", "params"].includes(scope) ? `/${scope}` : "";
  const suffix = rawPath ? `/${rawPath}` : "";
  return `${SUPABASE_HUB_URL}${prefix}${suffix}${qs}`;
}

module.exports = async function handler(req, res) {
  applyZeroTrustCors(req, res, "GET, POST, PUT, PATCH, DELETE, OPTIONS");
  res.setHeader("X-GIO910-Proxy", "vercel-hub-v8.5.3-zero-trust");
  res.setHeader("Cache-Control", "no-store, must-revalidate");
  if (req.method === "OPTIONS") return res.status(204).end();

  // —— Analisa GIO910: modul lokal (bukan proxy) ——
  const qAnalisa = req.query || {};
  if (qAnalisa.scope === "analisa") {
    const modul = String(qAnalisa.modul || "");
    const PETA = {
      market: () => import("../lib/analisa/market.mjs"),
      company: () => import("../lib/analisa/company.mjs"),
      flow: () => import("../lib/analisa/flow.mjs"),
      income: () => import("../lib/analisa/income.mjs"),
      intel: () => import("../lib/analisa/intel.mjs"),
      kelas: () => import("../lib/analisa/kelas.mjs"),
    };
    if (!PETA[modul]) return res.status(404).json({ error: "modul analisa tak dikenal" });
    try {
      const mod = await PETA[modul]();
      return await mod.default(req, res);
    } catch (err) {
      return res.status(503).json({ error: err && err.message ? err.message : String(err) });
    }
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
