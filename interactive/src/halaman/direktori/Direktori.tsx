// DIREKTORI HALAMAN — port dari ekosistem lama (app/src/pages/Direktori.jsx).
// Ringkasan seluruh halaman portal per kelompok. Menu dibaca dari nav_items
// di Supabase (sumber yang sama dipakai sidebar & Mode Edit); fallback ke NAV statis.
import { useEffect, useState } from "react";
import { db } from "../../lib/db";
import { bukaHref, Card, NAV, Page, RUTE, type ItemNav } from "../../components/shell";

type GrpDb = { title: string; items: ItemNav[] };

export default function Direktori() {
  const [grup, setGrup] = useState<GrpDb[] | null>(null);

  useEffect(() => {
    db.from("nav_items")
      .select("grp,grp_title,grp_sort,label,href,descr,visible,item_sort")
      .order("grp_sort")
      .limit(300)
      .then(({ data }) => {
        const rows = ((data as any[]) || []).filter((r) => r.visible !== false);
        if (!rows.length) return;
        const urut = rows.slice().sort((a, b) => a.grp_sort - b.grp_sort || a.item_sort - b.item_sort);
        const out: GrpDb[] = [];
        urut.forEach((r) => {
          let g = out.find((x) => x.title === r.grp_title);
          if (!g) {
            g = { title: r.grp_title, items: [] };
            out.push(g);
          }
          g.items.push({ label: r.label, href: r.href, judul: r.descr || "" });
        });
        setGrup(out);
      });
  }, []);

  const cadangan: GrpDb[] = NAV.map(([judul, items]) => ({
    title: judul,
    items: items.map(([id, label]) => ({ label, href: id, judul: RUTE[id]?.judul || "" })),
  }));

  const daftar = grup && grup.length ? grup : cadangan;

  return (
    <Page
      title="Direktori Halaman"
      sub="Ringkasan seluruh halaman portal — kantor, aset, organisasi, pekerjaan, dan layanan. Sumber menu: nav_items (database grup), sama dengan sidebar dan Mode Edit."
    >
      <div className="portal-grid k2">
        {daftar.map((g) => (
          <Card key={g.title}>
            <h2 className="portal-judul-kartu">{g.title}</h2>
            <div style={{ display: "grid", gap: 6 }}>
              {g.items.map((it) => (
                <button
                  key={it.label + it.href}
                  type="button"
                  onClick={() => bukaHref(it.href)}
                  style={{
                    textAlign: "left",
                    border: "1px solid var(--p-line)",
                    background: "var(--p-bg)",
                    color: "var(--p-text)",
                    borderRadius: 9,
                    padding: "8px 10px",
                    cursor: "pointer",
                  }}
                >
                  <div style={{ fontSize: 12.5, fontWeight: 650 }}>{it.label}</div>
                  {it.judul && (
                    <div style={{ fontSize: 10.5, color: "var(--p-muted)", marginTop: 2 }}>{it.judul}</div>
                  )}
                </button>
              ))}
            </div>
          </Card>
        ))}
      </div>
    </Page>
  );
}
