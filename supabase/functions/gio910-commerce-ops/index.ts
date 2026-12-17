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
  const path = norm(req.url, "gio910-commerce-ops");
  try {
    const info = JSON.parse("{\"ok\": true, \"service\": \"gio910-commerce-ops\", \"version\": \"8.4.0-multi-outlet-pos-rbac\", \"endpoints\": [\"POST /shipping/rates\", \"POST /notifications/dispatch\", \"GET /notifications/logs\", \"POST /commercial-cutoff\", \"GET /pos/bootstrap\", \"POST /pos/shifts/open\", \"POST /pos/shifts/close\", \"POST /pos/transactions\", \"POST /pos/transactions/void\", \"POST /inventory/transfer\", \"GET|POST /periods\", \"GET|POST /entities/ops\", \"GET /geofences\"]}");
    if (path === "/") return json(info);
    const sess = req.headers.get("x-session-token") || req.headers.get("x-gio-session") || "";
    if (!sess) return json({ ok: false, error: "Login SSO diperlukan." }, 401);
    return json({ ok: false, error: "Route gio910-commerce-ops tidak dikenal: " + path.replace(/^\//, "") }, 404);
  } catch (e) {
    return json({ ok: false, error: String(e) }, 500);
  }
});
