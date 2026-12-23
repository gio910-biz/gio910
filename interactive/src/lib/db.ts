// Klien PostgREST ringan — port dari ekosistem lama (app/src/lib/api.js).
// Dipakai Mode Edit & halaman Absen/Direktori: baca nav_items, site_overrides,
// configurations, org_positions, attendance_logs + RPC editor (PIN).
const REST = "https://bhgaryezfehvfrhzlgaa.supabase.co/rest/v1";
const HEAD: Record<string, string> = {
  apikey:
    "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJoZ2FyeWV6ZmVodmZyaHpsZ2FhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc0NDI2MzgsImV4cCI6MjExMzAxODYzOH0.WEJ8C9KrmDBqsVSyi43vhe4n5adYTiQQdGK8BB9u0-8",
  Authorization:
    "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJoZ2FyeWV6ZmVodmZyaHpsZ2FhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc0NDI2MzgsImV4cCI6MjExMzAxODYzOH0.WEJ8C9KrmDBqsVSyi43vhe4n5adYTiQQdGK8BB9u0-8",
};

type Hasil<T = any> = { data: T | null; error: { message: string } | null };

class Kueri implements PromiseLike<Hasil> {
  private table: string;
  private cols = "*";
  private ord: string | null = null;
  private lim: number | null = null;
  constructor(table: string) {
    this.table = table;
  }
  select(cols = "*") {
    this.cols = cols;
    return this;
  }
  order(col: string) {
    this.ord = col;
    return this;
  }
  limit(n: number) {
    this.lim = n;
    return this;
  }
  private async jalan(method: "GET" | "POST", body?: unknown): Promise<Hasil> {
    try {
      let url = `${REST}/${this.table}?select=${encodeURIComponent(this.cols)}`;
      if (this.ord) url += `&order=${encodeURIComponent(this.ord)}.asc`;
      if (this.lim != null) url += `&limit=${this.lim}`;
      const r = await fetch(url, {
        method,
        headers: { ...HEAD, "Content-Type": "application/json", ...(method === "POST" ? { Prefer: "return=representation" } : {}) },
        body: body ? JSON.stringify(body) : undefined,
      });
      if (!r.ok) {
        const t = await r.text().catch(() => "");
        return { data: null, error: { message: `${r.status} ${t.slice(0, 200)}` } };
      }
      return { data: await r.json(), error: null };
    } catch (e: any) {
      return { data: null, error: { message: e?.message || String(e) } };
    }
  }
  then<R1 = Hasil, R2 = never>(
    onf?: ((v: Hasil) => R1 | PromiseLike<R1>) | null,
    onr?: ((r: any) => R2 | PromiseLike<R2>) | null,
  ): Promise<R1 | R2> {
    return this.jalan("GET").then(onf as any, onr as any);
  }
  insert(row: unknown): Promise<Hasil> {
    return this.jalan("POST", row);
  }
}

export const db = {
  from(table: string) {
    return new Kueri(table);
  },
  /** Panggil fungsi RPC PostgREST (Mode Edit: editor_save_overrides / editor_save_theme / editor_nav). */
  async rpc(fn: string, args: Record<string, unknown> = {}): Promise<{ ok: boolean; error?: string; saved?: number }> {
    try {
      const r = await fetch(`${REST}/rpc/${fn}`, {
        method: "POST",
        headers: { ...HEAD, "Content-Type": "application/json" },
        body: JSON.stringify(args),
      });
      const t = await r.text();
      try {
        return JSON.parse(t);
      } catch {
        return { ok: false, error: `${r.status} ${t.slice(0, 140)}` };
      }
    } catch (e: any) {
      return { ok: false, error: e?.message || String(e) };
    }
  },
  /** GET mentah dengan filter PostgREST (mis. att_date=eq.2026-12-17). */
  async raw(path: string): Promise<Hasil> {
    try {
      const r = await fetch(`${REST}/${path}`, { headers: HEAD });
      if (!r.ok) return { data: null, error: { message: String(r.status) } };
      return { data: await r.json(), error: null };
    } catch (e: any) {
      return { data: null, error: { message: e?.message || String(e) } };
    }
  },
  /** Uji kenyambungan — dipakai lencana LIVE · POSTGRES REALTIME. */
  async ping(): Promise<boolean> {
    try {
      const r = await fetch(`${REST}/configurations?select=key&limit=1`, { headers: HEAD });
      return r.ok;
    } catch {
      return false;
    }
  },
};

export type { Hasil };
