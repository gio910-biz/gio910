// MODE EDIT — port dari ekosistem lama (app/src/components/ModeEdit.jsx, RCOS v9.2.0).
// Ubah teks, gambar, warna, dan menu langsung dari halaman (PIN-protected).
// Semua perubahan tersimpan ke Supabase (site_overrides / nav_items / configurations)
// lewat RPC editor_* — bukan localStorage.
import { useEffect, useMemo, useRef, useState } from "react";
import { db } from "../lib/db";

const SEL = "h1,h2,h3,h4,h5,p,span,strong,em,button,a,li,td,th,label,blockquote,figcaption,div";
const EXCLUDE = "code,pre,kbd,samp";

type Baris = { route: string; el_key: string; o_type: "text" | "img"; o_value: string; orig_text: string };
type NavDb = {
  id: number;
  grp: string;
  grp_title: string;
  grp_sort: number;
  label: string;
  href: string;
  descr?: string;
  visible: boolean;
  item_sort: number;
};

function routeKey() {
  const r = (location.hash || "").replace(/^#/, "").split("?")[0];
  return r || "kantor";
}

/** Path stabil elemen relatif terhadap <body> (untuk kunci override). */
function elPath(el: Element): string {
  const parts: string[] = [];
  let node: Element | null = el;
  while (node && node !== document.body && parts.length < 12) {
    let s = node.tagName.toLowerCase();
    if (node.id) {
      parts.unshift(`${s}#${node.id}`);
      break;
    }
    const p = node.parentElement;
    if (p) {
      const same = Array.from(p.children).filter((c) => c.tagName === node!.tagName);
      if (same.length > 1) s += `:nth(${same.indexOf(node)})`;
    }
    parts.unshift(s);
    node = p;
  }
  return parts.join(">");
}

function findByPath(path: string): HTMLElement | null {
  if (!path) return null;
  let node: Element | null = document.body;
  for (const seg of path.split(">")) {
    if (!node) return null;
    const m = seg.match(/^([a-z0-9]+)(?:#([\w-]+))?(?::nth\((\d+)\))?$/i);
    if (!m) return null;
    let cand = Array.from(node.children || []).filter((c) => c.tagName.toLowerCase() === m[1]);
    if (m[2]) cand = cand.filter((c) => c.id === m[2]);
    if (m[3] != null) cand = [cand[+m[3]]];
    node = cand[0] || null;
  }
  return (node as HTMLElement) || null;
}

function targets(): HTMLElement[] {
  return Array.from(document.querySelectorAll<HTMLElement>(SEL)).filter((el) => {
    if (el.children.length > 0) return false;
    if (!el.textContent!.trim()) return false;
    if (el.closest("[data-me]")) return false;
    if (el.closest(".font-mono") || el.closest(".tabular-nums") || el.closest("[data-tanpa-edit]")) return false;
    if (el.matches(EXCLUDE)) return false;
    if (el.closest("nav a") || el.closest("nav button")) return false; // link menu diedit lewat panel Menu
    return true;
  });
}

function toast(msg: string, kind: "ok" | "err" = "ok") {
  const box = document.createElement("div");
  box.textContent = msg;
  box.setAttribute("data-me", "");
  box.style.cssText = `position:fixed;left:50%;bottom:84px;transform:translateX(-50%);z-index:9999;
    padding:10px 18px;border-radius:999px;font-size:13px;font-weight:600;color:#fff;
    background:${kind === "ok" ? "#059669" : "#dc2626"};box-shadow:0 8px 24px rgba(0,0,0,.35)`;
  document.body.appendChild(box);
  setTimeout(() => box.remove(), 2600);
}

export default function ModeEdit() {
  const [phase, setPhase] = useState<"off" | "pin" | "on">("off");
  const [pin, setPin] = useState("");
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState<Map<string, Baris>>(new Map());
  const pendingRef = useRef<Map<string, Baris>>(new Map());
  const setPendingMap = (fn: (m: Map<string, Baris>) => Map<string, Baris>) => {
    const next = fn(pendingRef.current);
    pendingRef.current = next;
    setPending(new Map(next));
  };
  const [panel, setPanel] = useState<null | "tema" | "menu">(null);
  const [theme, setTheme] = useState({ primary: "#0284c7", accent: "#f59e0b" });
  const [navRows, setNavRows] = useState<NavDb[]>([]);
  const appliedRef = useRef<Map<string, { o_type: string; o_value: string; orig_text?: string }>>(new Map());
  const pinRef = useRef("");

  /* ---------- BOOT: terapkan tema + override yang tersimpan (untuk semua pengunjung) ---------- */
  useEffect(() => {
    let hidup = true;
    db.from("configurations")
      .select("key,value")
      .limit(500)
      .then(({ data }) => {
        if (!hidup || !data) return;
        const m: Record<string, string> = {};
        data.forEach((r: any) => (m[r.key] = r.value));
        const p = typeof m.theme_primary === "string" ? m.theme_primary : null;
        const a = typeof m.theme_accent === "string" ? m.theme_accent : null;
        if (p) {
          document.documentElement.style.setProperty("--me-primary", p);
          document.documentElement.style.setProperty("--p-accent", p);
        }
        if (a) {
          document.documentElement.style.setProperty("--me-accent", a);
          document.documentElement.style.setProperty("--p-amber", a);
        }
        if (p || a) setTheme({ primary: p || "#0284c7", accent: a || "#f59e0b" });
      });
    db.from("site_overrides")
      .select("*")
      .limit(2000)
      .then(({ data }) => {
        if (!hidup || !data || !data.length) return;
        const r = routeKey();
        appliedRef.current = new Map(
          data.filter((o: any) => o.route === r).map((o: any) => [o.el_key, o]),
        );
        const jalan = () => {
          appliedRef.current.forEach((o, k) => {
            const el = findByPath(k);
            if (!el) return;
            if (o.o_type === "img") {
              if (el.tagName === "IMG") (el as HTMLImageElement).src = o.o_value;
              return;
            }
            if (el.textContent!.trim() === String(o.orig_text || "").trim()) el.textContent = o.o_value;
          });
        };
        setTimeout(jalan, 1200); // setelah render
        setTimeout(jalan, 4500); // jaga-jaga render ulang
      });
    return () => {
      hidup = false;
    };
  }, []);

  /* ---------- contentEditable ---------- */
  const enableEdit = () => {
    targets().forEach((el) => {
      if (el.isContentEditable) return;
      const p = elPath(el);
      const ov = appliedRef.current.get(p);
      el.dataset.meOrig = ov && ov.o_type === "text" ? ov.orig_text || "" : el.textContent || "";
      el.dataset.mePath = p;
      el.contentEditable = "true";
      el.spellcheck = false;
      el.classList.add("me-editable");
      el.onblur = () => {
        const cur = el.textContent || "";
        const orig = el.dataset.meOrig || "";
        const key = `${routeKey()}|${el.dataset.mePath}`;
        setPendingMap((prev) => {
          const next = new Map(prev);
          if (cur === orig) next.delete(key);
          else
            next.set(key, {
              route: routeKey(),
              el_key: el.dataset.mePath || "",
              o_type: "text",
              o_value: cur,
              orig_text: orig,
            });
          return next;
        });
      };
    });
  };
  const disableEdit = () => {
    document.querySelectorAll<HTMLElement>(".me-editable").forEach((el) => {
      el.contentEditable = "false";
      el.classList.remove("me-editable");
      el.onblur = null;
    });
  };

  useEffect(() => {
    if (phase !== "on") return;
    const t1 = setTimeout(enableEdit, 300);
    const onHash = () => setTimeout(enableEdit, 900);
    window.addEventListener("hashchange", onHash);
    return () => {
      clearTimeout(t1);
      window.removeEventListener("hashchange", onHash);
      disableEdit();
    };
  }, [phase]);

  /* ---------- Gambar: klik saat mode edit → ganti URL ---------- */
  useEffect(() => {
    if (phase !== "on") return;
    const onClick = (e: MouseEvent) => {
      const t = e.target as HTMLElement;
      const img = t.closest("img");
      if (!img || img.closest("[data-me]")) return;
      e.preventDefault();
      const url = prompt("Tempel URL gambar baru:", (img as HTMLImageElement).src);
      if (!url) return;
      const p = elPath(img);
      setPendingMap((prev) => {
        const next = new Map(prev);
        next.set(`${routeKey()}|${p}`, {
          route: routeKey(),
          el_key: p,
          o_type: "img",
          o_value: url,
          orig_text: img.getAttribute("src") || "",
        });
        return next;
      });
      (img as HTMLImageElement).src = url;
      toast("Gambar diganti — jangan lupa Simpan");
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [phase]);

  /* ---------- Aksi (RPC ke Supabase — PIN diverifikasi server-side) ---------- */
  const masuk = async () => {
    setBusy(true);
    const res = await db.rpc("editor_save_overrides", { p_pin: pin, p_rows: [] });
    setBusy(false);
    if (res && res.ok) {
      pinRef.current = pin;
      sessionStorage.setItem("me_pin", pin);
      setPin("");
      setPhase("on");
      pendingRef.current = new Map();
      setPending(new Map());
      toast("Mode Edit aktif — ketuk teks untuk mengubah");
    } else {
      toast((res && res.error) || "PIN salah", "err");
    }
  };

  const simpan = async () => {
    if (!pendingRef.current.size) {
      toast("Belum ada perubahan", "err");
      return;
    }
    setBusy(true);
    const rows = Array.from(pendingRef.current.values());
    const res = await db.rpc("editor_save_overrides", { p_pin: pinRef.current, p_rows: rows });
    setBusy(false);
    if (res && res.ok) {
      toast(`Tersimpan ${res.saved ?? rows.length} perubahan ✓`);
      setTimeout(() => location.reload(), 700);
    } else toast((res && res.error) || "Gagal menyimpan", "err");
  };

  const simpanTema = async () => {
    if (pendingRef.current.size) {
      toast("Simpan teks dulu sebelum ganti tema", "err");
      return;
    }
    setBusy(true);
    const res = await db.rpc("editor_save_theme", {
      p_pin: pinRef.current,
      p_rows: [
        { key: "theme_primary", value: theme.primary },
        { key: "theme_accent", value: theme.accent },
      ],
    });
    setBusy(false);
    if (res && res.ok) {
      toast("Tema disimpan ✓");
      setTimeout(() => location.reload(), 600);
    } else toast((res && res.error) || "Gagal", "err");
  };

  const navOp = async (op: string, payload: Record<string, unknown>, andReload = true) => {
    if (pendingRef.current.size) {
      toast("Simpan teks dulu", "err");
      return;
    }
    setBusy(true);
    const res = await db.rpc("editor_nav", { p_pin: pinRef.current, p_op: op, p_payload: payload });
    setBusy(false);
    if (res && res.ok) {
      if (andReload) {
        toast("Menu diperbarui ✓");
        setTimeout(() => location.reload(), 500);
      } else muatNav();
    } else toast((res && res.error) || "Gagal", "err");
  };

  const muatNav = async () => {
    const { data } = await db.from("nav_items")
      .select("*")
      .order("grp_sort")
      .limit(300);
    setNavRows((data as NavDb[]) || []);
  };
  useEffect(() => {
    if (phase === "on" && panel === "menu") muatNav();
  }, [phase, panel]);

  const urutPerGrp = (grp: string) => navRows.filter((r) => r.grp === grp).sort((a, b) => a.item_sort - b.item_sort);
  const daftarGrp = useMemo(() => {
    const seen: { grp: string; title: string; sort: number }[] = [];
    navRows
      .slice()
      .sort((a, b) => a.grp_sort - b.grp_sort)
      .forEach((r) => {
        if (!seen.find((g) => g.grp === r.grp)) seen.push({ grp: r.grp, title: r.grp_title, sort: r.grp_sort });
      });
    return seen;
  }, [navRows]);

  const pindah = (row: NavDb, arah: number) => {
    const se = urutPerGrp(row.grp);
    const i = se.findIndex((x) => x.id === row.id);
    const j = i + arah;
    if (j < 0 || j >= se.length) return;
    const order = se.map((x, k) => ({ id: x.id, item_sort: k === i ? j : k === j ? i : k }));
    navOp("reorder", order, false);
  };

  const keluar = () => {
    if (pendingRef.current.size && !confirm(`${pendingRef.current.size} perubahan belum disimpan. Keluar tanpa menyimpan?`)) return;
    disableEdit();
    setPhase("off");
    pendingRef.current = new Map();
    setPending(new Map());
    setPanel(null);
  };

  /* ---------- UI ---------- */
  if (phase === "off") {
    return (
      <button data-me className="me-fab" title="Ubah isi situs tanpa koding" onClick={() => setPhase("pin")}>
        ✎ Mode Edit
      </button>
    );
  }

  if (phase === "pin") {
    return (
      <div data-me className="me-modal">
        <div className="me-card">
          <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 4 }}>✎ Mode Edit</div>
          <div style={{ fontSize: 12, color: "var(--p-muted)", marginBottom: 10 }}>
            Masukkan PIN editor untuk mengubah isi situs.
          </div>
          <input
            autoFocus
            type="password"
            inputMode="numeric"
            value={pin}
            onChange={(e) => setPin(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && pin && masuk()}
            placeholder="PIN editor"
            className="me-input"
          />
          <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
            <button className="me-btn me-btn-ghost" onClick={() => { setPhase("off"); setPin(""); }}>
              Batal
            </button>
            <button className="me-btn me-btn-primary" disabled={busy || !pin} onClick={masuk}>
              {busy ? "Memeriksa…" : "Masuk"}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <div data-me className="me-bar">
        <span className="me-badge">✎ Edit aktif</span>
        <button className="me-btn me-btn-primary" disabled={busy} onClick={simpan}>
          💾 Simpan{pending.size ? ` (${pending.size})` : ""}
        </button>
        <button className={`me-btn ${panel === "tema" ? "me-btn-on" : ""}`} onClick={() => setPanel(panel === "tema" ? null : "tema")}>
          🎨 Tema
        </button>
        <button className={`me-btn ${panel === "menu" ? "me-btn-on" : ""}`} onClick={() => setPanel(panel === "menu" ? null : "menu")}>
          📋 Menu
        </button>
        <button className="me-btn me-btn-ghost" onClick={keluar}>
          ✕ Selesai
        </button>
      </div>

      {panel === "tema" && (
        <div data-me className="me-panel">
          <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 8 }}>🎨 Warna Tema</div>
          <label style={{ fontSize: 12, color: "var(--p-muted)" }}>
            Warna utama
            <div style={{ display: "flex", gap: 8, marginTop: 4, alignItems: "center" }}>
              <input type="color" value={theme.primary} onChange={(e) => setTheme({ ...theme, primary: e.target.value })} className="me-color" />
              <input value={theme.primary} onChange={(e) => setTheme({ ...theme, primary: e.target.value })} className="me-input" style={{ width: 110 }} />
            </div>
          </label>
          <label style={{ fontSize: 12, color: "var(--p-muted)", marginTop: 10, display: "block" }}>
            Warna aksen
            <div style={{ display: "flex", gap: 8, marginTop: 4, alignItems: "center" }}>
              <input type="color" value={theme.accent} onChange={(e) => setTheme({ ...theme, accent: e.target.value })} className="me-color" />
              <input value={theme.accent} onChange={(e) => setTheme({ ...theme, accent: e.target.value })} className="me-input" style={{ width: 110 }} />
            </div>
          </label>
          <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
            <button className="me-btn me-btn-ghost" onClick={() => setPanel(null)}>
              Tutup
            </button>
            <button className="me-btn me-btn-primary" disabled={busy} onClick={simpanTema}>
              Simpan Tema
            </button>
          </div>
        </div>
      )}

      {panel === "menu" && (
        <div data-me className="me-panel me-panel-wide">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
            <div style={{ fontWeight: 700, fontSize: 14 }}>📋 Menu Navigasi</div>
            <button
              className="me-btn me-btn-ghost"
              style={{ padding: "3px 8px", fontSize: 11 }}
              onClick={() => {
                if (confirm("Kembalikan menu ke bawaan awal?")) navOp("reset", {});
              }}
            >
              Reset
            </button>
          </div>
          <div style={{ maxHeight: "46vh", overflow: "auto", display: "grid", gap: 12 }}>
            {daftarGrp.map((g) => (
              <div key={g.grp}>
                <div style={{ fontSize: 11, textTransform: "uppercase", color: "var(--p-muted)", marginBottom: 4 }}>
                  {g.title}
                  <button
                    className="me-link"
                    style={{ marginLeft: 8 }}
                    onClick={() =>
                      navOp("upsert", { grp: g.grp, grp_title: g.title, grp_sort: g.sort, label: "Menu Baru", href: "#", item_sort: 99 })
                    }
                  >
                    + tambah
                  </button>
                </div>
                {urutPerGrp(g.grp).map((r, idx) => (
                  <div key={r.id} className="me-navrow">
                    <input
                      className="me-input"
                      style={{ flex: 2 }}
                      value={r.label}
                      onChange={(e) => setNavRows(navRows.map((x) => (x.id === r.id ? { ...x, label: e.target.value } : x)))}
                      onBlur={() => r.label !== "" && navOp("upsert", { id: r.id, label: r.label }, false)}
                    />
                    <input
                      className="me-input"
                      style={{ flex: 3 }}
                      value={r.href}
                      onChange={(e) => setNavRows(navRows.map((x) => (x.id === r.id ? { ...x, href: e.target.value } : x)))}
                      onBlur={() => r.href !== "" && navOp("upsert", { id: r.id, href: r.href }, false)}
                    />
                    <button className="me-btn me-btn-mini" title="Naik" disabled={idx === 0} onClick={() => pindah(r, -1)}>
                      ↑
                    </button>
                    <button className="me-btn me-btn-mini" title="Turun" onClick={() => pindah(r, 1)}>
                      ↓
                    </button>
                    <button
                      className="me-btn me-btn-mini"
                      title="Sembunyikan/tampilkan"
                      onClick={() => navOp("upsert", { id: r.id, visible: !r.visible }, false)}
                    >
                      {r.visible ? "👁" : "🚫"}
                    </button>
                    <button
                      className="me-btn me-btn-mini me-danger"
                      title="Hapus"
                      onClick={() => {
                        if (confirm(`Hapus menu "${r.label}"?`)) navOp("delete", { id: r.id }, false);
                      }}
                    >
                      🗑
                    </button>
                  </div>
                ))}
              </div>
            ))}
            {!navRows.length && <div style={{ fontSize: 12, color: "var(--p-muted)" }}>Memuat…</div>}
          </div>
          <div style={{ fontSize: 11, color: "var(--p-muted)", marginTop: 8 }}>
            Ubah langsung tersimpan. Kosongkan kolom lalu tekan Tab untuk membatalkan perubahan teks.
          </div>
          <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
            <button className="me-btn me-btn-ghost" onClick={() => setPanel(null)}>
              Tutup
            </button>
            <button
              className="me-btn me-btn-primary"
              onClick={() => {
                setPanel(null);
                toast("Selesai — perubahan menu aktif");
              }}
            >
              Selesai
            </button>
          </div>
        </div>
      )}
    </>
  );
}
