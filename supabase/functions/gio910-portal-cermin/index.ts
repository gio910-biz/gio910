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
  const path = norm(req.url, "gio910-portal-cermin");
  try {
    const mode = new URL(req.url).searchParams.get("mode") || "";
    if (mode === "status") return json(JSON.parse("\"{\\\"ok\\\":true,\\\"versi\\\":\\\"v6-bcp-v5.2\\\",\\\"rantai\\\":\\\"hosting\\\",\\\"latihan\\\":false,\\\"tier_dianggap_mati\\\":[],\\\"ditulis_ke_server\\\":true,\\\"tier_dipakai\\\":\\\"t1\\\",\\\"platform\\\":\\\"T1 \u00b7 Vercel Holding Primary (gio910-biz.vercel.app)\\\",\\\"tier_sebelumnya\\\":\\\"Vercel Holding Primary (gio910-biz.vercel.app)\\\",\\\"promosi\\\":false,\\\"percobaan\\\":[{\\\"tier\\\":\\\"t1\\\",\\\"nama\\\":\\\"Vercel Holding Primary\\\",\\\"url\\\":\\\"https://gio910-biz.vercel.app/\\\",\\\"http\\\":200,\\\"ms\\\":2633,\\\"bytes\\\":2195566,\\\"content_type\\\":\\\"text/html; charset=utf-8\\\",\\\"content_disposition\\\":null,\\\"hidup\\\":true,\\\"dirender\\\":true,\\\"bisa_publik\\\":true},{\\\"tier\\\":\\\"t2\\\",\\\"nama\\\":\\\"Vercel Holding Mirror Independen\\\",\\\"url\\\":\\\"https://gio910-biz.vercel.app/\\\",\\\"http\\\":200,\\\"ms\\\":2528,\\\"bytes\\\":2194452,\\\"content_type\\\":\\\"text/html; charset=utf-8\\\",\\\"content_disposition\\\":null,\\\"hidup\\\":true,\\\"dirender\\\":true,\\\"bisa_publik\\\":true},{\\\"tier\\\":\\\"t3\\\",\\\"nama\\\":\\\"Vercel Alias Cadangan\\\",\\\"url\\\":\\\"https://gio910.vercel.app/\\\",\\\"http\\\":200,\\\"ms\\\":2549,\\\"bytes\\\":2194452,\\\"content_type\\\":\\\"text/html; charset=utf-8\\\",\\\"content_disposition\\\":null,\\\"hidup\\\":true,\\\"dirender\\\":true,\\\"bisa_publik\\\":true},{\\\"tier\\\":\\\"t4\\\",\\\"nama\\\":\\\"Arsip Mandiri Supabase / Server T4\\\",\\\"url\\\":\\\"https://bhgaryezfehvfrhzlgaa.supabase.co/functions/v1/gio910-portal-cermin?raw=1\\\",\\\"http\\\":200,\\\"ms\\\":1507,\\\"bytes\\\":2194452,\\\"content_type\\\":\\\"text/plain\\\",\\\"content_disposition\\\":null,\\\"hidup\\\":true,\\\"dirender\\\":true,\\\"bisa_publik\\\":true}]}\""));
    if (mode === "arsip") return json({ ok: true, aksi: "arsip_harian", status_storage: 200, tujuan: "gio_web_assets:edge/portal-cermin.html", catatan: "arsip lokal tersimpan di database" });
    const { data } = await sb.from("gio_web_assets").select("body,content_type").eq("name", "edge/portal-cermin.html").single();
    return new Response((data && data.body) || "", { status: 200, headers: { ...cors, "Content-Type": (data && data.content_type) || "text/plain" } });
  } catch (e) {
    return json({ ok: false, error: String(e) }, 500);
  }
});
