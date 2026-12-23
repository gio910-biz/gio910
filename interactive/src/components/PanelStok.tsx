import { useState } from "react";
import { Package, Plus, ShoppingBag } from "lucide-react";
import { NAMA_KANAL, rupiah, type Kanal } from "../data/iot";
import { useIoT } from "../lib/iot";
import { jam } from "../lib/waktu";

export function PanelStok() {
  const produk = useIoT((s) => s.produk);
  const log = useIoT((s) => s.log);
  const { stok, fokusStok } = useIoT.getState();
  const [kanal, setKanal] = useState<Kanal>("vending");
  const [rendah, setRendah] = useState(false);
  const isi = produk.filter((p) => p.kanal === kanal && (!rendah || p.stok <= p.minimum));
  const jual = log.filter((e) => e.jenis === "stok.jual");
  const omzet = jual.reduce((n, e) => n + (e.harga ?? 0), 0);
  const low = produk.filter((p) => p.kanal !== "dropbox" && p.stok <= p.minimum).length;
  const paket = produk.filter((p) => p.kanal === "dropbox").reduce((n, p) => n + p.stok, 0);

  return (
    <div className="iot-view">
      <div className="iot-heading"><div><h3>Penjualan & stok</h3><p>POS · vending · smart dropbox</p></div><ShoppingBag size={22} /></div>
      <div className="iot-stat-row"><div><small>Penjualan hari ini</small><b>{rupiah(omzet)}</b></div><div><small>Paket di loker</small><b>{paket} paket</b></div></div>
      <div className="iot-chart" aria-label="Penjualan per kanal"><div><span>Vending</span><i style={{ width: `${Math.max(4, jual.filter((e) => e.sensor === "VM-01").reduce((n, e) => n + (e.harga ?? 0), 0) / Math.max(omzet, 1) * 100)}%` }} /></div><div><span>Gerai</span><i style={{ width: `${Math.max(4, jual.filter((e) => e.sensor === "POS-01").reduce((n, e) => n + (e.harga ?? 0), 0) / Math.max(omzet, 1) * 100)}%` }} /></div></div>
      <div className="iot-filters">{(["vending", "gerai", "dropbox"] as const).map((k) => <button key={k} type="button" aria-pressed={kanal === k} onClick={() => { setKanal(k); fokusStok(k === "vending" ? "VM-AQUA" : k === "gerai" ? "GIO910-CAP-001" : "VM-IOT-2"); }}>{NAMA_KANAL[k]}</button>)}</div>
      {kanal !== "dropbox" && <button type="button" className="iot-secondary" aria-pressed={rendah} onClick={() => setRendah(!rendah)}>{rendah ? "Tampilkan semua" : `Stok menipis (${low})`}</button>}
      <div className="iot-list">
        {isi.map((p) => <div key={p.id} className="iot-product"><div><button type="button" className="iot-product-name" onClick={() => fokusStok(p.id)}><b>{p.nama}</b><small>{p.id} · {p.harga ? rupiah(p.harga) : "Harga di mesin"}</small></button><span className={p.stok <= p.minimum && p.kanal !== "dropbox" ? "low" : ""}>{p.stok}/{p.kapasitas}</span></div><div className="iot-stock"><i style={{ width: `${p.stok / p.kapasitas * 100}%`, background: p.stok <= p.minimum && p.kanal !== "dropbox" ? "#d96a45" : undefined }} /></div><div className="iot-product-actions"><button type="button" className="iot-secondary" disabled={p.stok === 0} onClick={() => stok(p.id, 1, p.kanal === "dropbox" ? "ambil" : "jual")}>{p.kanal === "dropbox" ? "Ambil paket" : "Jual 1"}</button><button type="button" className="iot-secondary" disabled={p.stok >= p.kapasitas} onClick={() => stok(p.id, p.kanal === "dropbox" ? 1 : Math.min(10, p.kapasitas - p.stok), p.kanal === "dropbox" ? "paket" : "restock")}><Plus size={13} />{p.kanal === "dropbox" ? "Paket masuk" : "Isi stok"}</button></div></div>)}
        {!isi.length && <p className="iot-empty">Tidak ada stok menipis di kanal ini.</p>}
      </div>
      <div className="iot-log"><h4><Package size={14} /> Riwayat transaksi</h4>{log.filter((e) => e.jenis.startsWith("stok.")).slice(0, 5).map((e) => <div key={e.id}><span>{jam(e.at)}</span><span>{e.pesan}</span></div>)}</div>
    </div>
  );
}
