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

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const path = norm(req.url, "gio-mesin-12");
  try {
    return json({}, 403);
  } catch (e) {
    return json({ ok: false, error: String(e) }, 500);
  }
});
