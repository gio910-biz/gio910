const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-session-token, x-gio-session, x-api-key, x-backup-key, x-mc-key, x-master-key",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
};
function json(o: unknown, s = 200, ct = "application/json; charset=utf-8"): Response {
  return new Response(typeof o === "string" ? o : JSON.stringify(o), { status: s, headers: { ...cors, "Content-Type": ct } });
}
function norm(url: string, slug: string): string {
  let p = new URL(url).pathname;
  p = p.replace(/^\/functions\/v1/, "").replace(new RegExp("^/" + slug), "");
  p = p.replace(/\/+$/, "");
  return p === "" ? "/" : p;
}
function wibNow(): string {
  const w = new Date(Date.now() + 7 * 3600 * 1000);
  return w.toISOString().slice(0, 10) + "T" + w.toISOString().slice(11, 23) + "+07:00";
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const path = norm(req.url, "gio910-ops");
  try {
    const info = JSON.parse("{\"ok\": true, \"service\": \"gio910-ops\", \"version\": \"2026.11.29-v60-rcos-ultra\", \"engine\": \"rcos-v6.0-ultra\", \"time_wib\": \"2026-12-17T13:47:04.023+07:00\", \"fleet_domains\": [\"https://gio910-jv38.vercel.app\", \"https://gio910.vercel.app\", \"https://gio910gerai.vercel.app\", \"https://gio910.biz.id\"], \"capabilities\": [\"command-center\", \"executive-scorecard-v6\", \"public-scorecard-telemetry\", \"consolidated-statements-7pt\", \"gl-csv-export\", \"bulk-validated-importer-dryrun\", \"ar-aging-buckets\", \"ar-collection-batch\", \"ar-aging-csv-export\", \"pos-z-report\", \"pos-inventory-health\", \"pos-stock-adjust\", \"pos-atomic-sale-with-cogs\", \"gerai-public-catalog\", \"gerai-multi-checkout\", \"integrations-hub\", \"fleet-security-header-probe\", \"export-live-json-snapshot\", \"webhook-vercel-hmac-sha1\", \"webhook-figma-passcode\", \"webhook-payment-hmac-sha256\", \"roadmap\", \"multi-entity-gl-42coa\", \"period-close\", \"bank-reconcile\", \"coretax-export\", \"p2p-bast-3way\", \"property-900-billing\", \"collection-sp\", \"hr-clockout-shifts-ot-leave\", \"hr-onboarding-batch\", \"payroll-gl-csv\", \"dms-signed-storage-4buckets-rls\", \"copyhub-hmac-tokens-hashed\", \"notifications-dispatch\", \"cron-daily\"], \"integrations_ready\": {\"resend_email\": true, \"whatsapp_webhook\": false, \"copyhub_hmac\": true, \"payment_webhook_hmac\": true, \"vercel_live_webhook\": true, \"figma_webhook_ready\": true}}");
    info.time_wib = wibNow();
    if (path === "/" || path === "/health") return json(info);
    if (path.startsWith("/webhooks/")) return json({ ok: false, error: "Autentikasi dibutuhkan (X-Session-Token atau X-Master-Key)." }, 401);
    return json({ ok: false, error: "Route gio910-ops tidak dikenal: " + path.replace(/^\//, "") }, 404);
  } catch (e) {
    return json({ ok: false, error: String(e) }, 500);
  }
});
