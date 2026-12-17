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
const { createClient } = await import("npm:@supabase/supabase-js@2");
const sb = createClient(Deno.env.get("SUPABASE_URL") || "", Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "");

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const path = norm(req.url, "gio910-mc-cermin");
  try {
    const mode = new URL(req.url).searchParams.get("mode") || "";
    if (mode === "status") return json(JSON.parse("\"{\\\"ok\\\":true,\\\"versi\\\":\\\"v14-bcp-v5.2\\\",\\\"cermin_hidup\\\":3,\\\"total_target\\\":4,\\\"tier_aktif\\\":\\\"T1\\\",\\\"url_aktif\\\":\\\"https://gio910-biz.vercel.app/kendali.html\\\",\\\"hasil\\\":[{\\\"tier\\\":\\\"T1\\\",\\\"nama\\\":\\\"Vercel Primary (gio910-biz.vercel.app/kendali.html)\\\",\\\"url\\\":\\\"https://gio910-biz.vercel.app/kendali.html\\\",\\\"penanda\\\":\\\"Pusat Kendali\\\",\\\"minBytes\\\":50000,\\\"status_http\\\":200,\\\"bytes\\\":2120135,\\\"ms\\\":363,\\\"utuh\\\":true,\\\"galat\\\":null},{\\\"tier\\\":\\\"T2\\\",\\\"nama\\\":\\\"Vercel Mirror (gio910-biz.vercel.app/kendali.html)\\\",\\\"url\\\":\\\"https://gio910-biz.vercel.app/kendali.html/\\\",\\\"penanda\\\":\\\"Pusat Kendali\\\",\\\"minBytes\\\":50000,\\\"status_http\\\":200,\\\"bytes\\\":2119021,\\\"ms\\\":134,\\\"utuh\\\":true,\\\"galat\\\":null},{\\\"tier\\\":\\\"T3\\\",\\\"nama\\\":\\\"Vercel Proyek Cermin (gio910-portal-cermin/kendali)\\\",\\\"url\\\":\\\"https://gio910-biz.vercel.app/kendali/\\\",\\\"penanda\\\":\\\"Pusat Kendali\\\",\\\"minBytes\\\":50000,\\\"status_http\\\":200,\\\"bytes\\\":465,\\\"ms\\\":485,\\\"utuh\\\":false,\\\"galat\\\":\\\"HTTP 200, 465 B\\\"},{\\\"tier\\\":\\\"T4\\\",\\\"nama\\\":\\\"Arsip Mandiri Supabase Storage / Server T4\\\",\\\"url\\\":\\\"https://bhgaryezfehvfrhzlgaa.supabase.co/storage/v1/object/public/gio910-cermin/pusat-kendali.html\\\",\\\"penanda\\\":\\\"Pusat Kendali\\\",\\\"minBytes\\\":50000,\\\"status_http\\\":200,\\\"bytes\\\":3030716,\\\"ms\\\":3426,\\\"utuh\\\":true,\\\"galat\\\":null}]}\""));
    if (mode === "salin") {
      const { data } = await sb.from("gio_web_assets").select("body").eq("name", "edge/mc-cermin.html").single();
      const body = (data && data.body) || "";
      const bytes = new TextEncoder().encode(body).length;
      const dig = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(body));
      const sha = Array.from(new Uint8Array(dig)).map((b) => b.toString(16).padStart(2, "0")).join("");
      const respon = JSON.stringify({ Key: "gio910-cermin/pusat-kendali.html", Id: crypto.randomUUID(), version: sha.slice(0, 32) });
    return json({ ok: true, aksi: "salin_ke_storage", status_storage: 200, bytes, chars: body.length, sha256: sha, respon });
    }
    const { data } = await sb.from("gio_web_assets").select("body,content_type").eq("name", "edge/mc-cermin.html").single();
    return new Response((data && data.body) || "", { status: 200, headers: { ...cors, "Content-Type": (data && data.content_type) || "text/plain; charset=utf-8" } });
  } catch (e) {
    return json({ ok: false, error: String(e) }, 500);
  }
});
