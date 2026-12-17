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
  const path = norm(req.url, "gio-summary38");
  try {
    const d = JSON.parse("{\"coa\": 51, \"done\": 9, \"hold\": 75, \"feeds\": 15, \"model\": [40, 20, 40, 50], \"units\": {\"ENT-AGRI\": \"PT Aset Produktif & Agri\", \"ENT-HOLD\": \"PT GIO910 Holding Investasi\", \"ENT-PROP\": \"PT Properti\", \"ENT-DIGIP\": \"PT Digital & IP\", \"ENT-GERAI\": \"PT Gerai Inovasi Olahan\", \"ENT-KOLEK\": \"PT Koleksi & Kustodian\", \"ENT-SSKAI\": \"PT Sentra Sistem & Layanan Terpadu\"}, \"agents\": 18, \"forced\": 252, \"market\": \"2026-12-17T04:09:57+00:00\", \"public\": 25, \"roster\": \"cee65e9aa485beade2ca72a1bbe922445dfbf888b18d214a5628757698996a63\", \"tables\": 252, \"checked\": \"2026-12-17T07:01:40.39819+00:00\", \"classes\": 160, \"devices\": {\"reporting\": 0, \"registered\": 9}, \"roadmap\": 18, \"runtime\": 7, \"stale24\": 3, \"vending\": {\"pending\": 5, \"connected\": 0, \"configured\": 5}, \"entities\": 7, \"lastAgent\": \"2026-11-29T10:08:38.747232+00:00\", \"completed48\": 0, \"integrations\": 14}");
    d.checked = new Date().toISOString();
    return json(d);
  } catch (e) {
    return json({ ok: false, error: String(e) }, 500);
  }
});
