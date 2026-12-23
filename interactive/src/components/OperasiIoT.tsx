import { useState } from "react";
import { Activity, Car, ChevronRight, IdCard, LayoutDashboard, Package, Radio, ShoppingBag, X } from "lucide-react";
import { LANTAI } from "../data";
import { rupiah } from "../data/iot";
import { useIoT } from "../lib/iot";
import { useAbsensi } from "../lib/absensi";
import { jam } from "../lib/waktu";
import { PanelParkir } from "./PanelParkir";
import { PanelKartu } from "./PanelKartu";
import { PanelStok } from "./PanelStok";
import { PanelSensor } from "./PanelSensor";

const TAB = [["ringkasan", "Ringkasan", LayoutDashboard], ["parkir", "Parkir", Car], ["kartu", "Kartu", IdCard], ["stok", "Stok", ShoppingBag], ["sensor", "Sensor", Radio]] as const;

export function OperasiIoT() {
  const [tab, setTab] = useState<(typeof TAB)[number][0]>("ringkasan");
  const s = useIoT();
  const parkir = s.parkir.filter((p) => p.plat).length;
  const tamu = s.kartu.filter((k) => k.jenis === "tamu" && k.aktif).length;
  const karyawan = s.kartu.filter((k) => k.jenis === "karyawan" && k.lokasi && k.aktif).length;
  const online = s.sensor.filter((q) => q.online).length;
  const rendah = s.produk.filter((p) => p.kanal !== "dropbox" && p.stok <= p.minimum).length;
  const paket = s.produk.filter((p) => p.kanal === "dropbox").reduce((n, p) => n + p.stok, 0);
  const omzet = s.log.filter((e) => e.jenis === "stok.jual").reduce((n, e) => n + (e.harga ?? 0), 0);
  const klikLog = (e: typeof s.log[number]) => {
    if (e.slot) s.fokusParkir(e.slot);
    else if (e.kartu) s.fokusKartu(e.kartu);
    else if (e.sku) s.fokusStok(e.sku);
    else if (e.lantai !== undefined && e.ruang) s.fokusRuang(e.lantai, e.ruang);
  };

  return <section className="operasi kertas" aria-label="Operasi IoT">
    <header className="iot-header"><div><h2>Operasi & IoT</h2><p><i />{s.sumber === "simulasi" ? "Simulasi sensor" : s.sumber === "portal" ? "Data portal diterima" : "Data impor sensor"} · {jam(s.terakhir)}</p></div><Radio size={22} /></header>
    <nav className="iot-tabs" aria-label="Operasi IoT">{TAB.map(([k, n, Ikon]) => <button type="button" key={k} aria-current={tab === k || undefined} onClick={() => { setTab(k); if (k === "parkir") useAbsensi.getState().pilihLantai(0); if (k === "stok") s.fokusStok("VM-AQUA"); }}><Ikon size={15} /><span>{n}</span></button>)}</nav>
    <div className="iot-content">
      {tab === "ringkasan" && <div className="iot-view"><div className="iot-summary"><button type="button" onClick={() => setTab("parkir")}><Car size={19} /><b>{parkir}<small>/{s.parkir.length}</small></b><span>Slot terisi</span></button><button type="button" onClick={() => setTab("kartu")}><IdCard size={19} /><b>{tamu}</b><span>Tamu aktif</span></button><button type="button" onClick={() => setTab("stok")}><ShoppingBag size={19} /><b>{rupiah(omzet)}</b><span>Penjualan</span></button><button type="button" onClick={() => setTab("stok")}><Package size={19} /><b>{paket}<small>/24</small></b><span>Paket dropbox</span></button></div>
        <button type="button" className="iot-status" onClick={() => setTab("sensor")}><Radio size={17} /><span><b>{online}/{s.sensor.length} sensor online</b><small>{LANTAI.reduce((n, f) => n + f.ruang.length, 0)} ruangan · {karyawan} karyawan terdeteksi</small></span><ChevronRight size={17} /></button>
        {rendah > 0 && <button type="button" className="iot-alert" onClick={() => setTab("stok")}><Package size={16} /><span>{rendah} SKU perlu restock</span><ChevronRight size={15} /></button>}
        <div className="iot-log"><h4><Activity size={15} /> Jejak deteksi terbaru</h4>{s.log.slice(0, 8).map((e) => <button type="button" key={e.id} onClick={() => klikLog(e)}><span>{jam(e.at)}</span><span>{e.pesan}<small>{e.sensor}</small></span><ChevronRight size={13} /></button>)}</div>
        <p className="iot-note">Data contoh untuk mencoba alur. Sensor fisik belum terhubung; gunakan Impor log atau jembatan peristiwa portal.</p>
      </div>}
      {tab === "parkir" && <PanelParkir />}
      {tab === "kartu" && <PanelKartu />}
      {tab === "stok" && <PanelStok />}
      {tab === "sensor" && <PanelSensor />}
    </div>
    {s.pesan && <div className="iot-toast" role="status"><span>{s.pesan}</span><button type="button" aria-label="Tutup pesan" onClick={() => s.laporkan("")}><X size={16} /></button></div>}
  </section>;
}
