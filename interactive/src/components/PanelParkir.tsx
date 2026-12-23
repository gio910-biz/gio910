import { useState } from "react";
import { ArrowDownToLine, ArrowUpFromLine, Car, Search } from "lucide-react";
import { useIoT } from "../lib/iot";
import { jam } from "../lib/waktu";

export function PanelParkir() {
  const parkir = useIoT((s) => s.parkir);
  const fokus = useIoT((s) => s.fokus);
  const log = useIoT((s) => s.log);
  const { parkirMasuk, parkirKeluar, fokusParkir } = useIoT.getState();
  const [saring, setSaring] = useState("semua");
  const [cari, setCari] = useState("");
  const [plat, setPlat] = useState("");
  const [pemilik, setPemilik] = useState("");
  const [slot, setSlot] = useState("");
  const [form, setForm] = useState(false);
  const terisi = parkir.filter((p) => p.plat).length;
  const kosong = parkir.filter((p) => !p.plat);
  const isi = parkir.filter((p) => (saring === "semua" || (saring === "terisi" ? p.plat : !p.plat)) && `${p.id} ${p.plat ?? ""} ${p.pemilik ?? ""}`.toLowerCase().includes(cari.toLowerCase()));

  return (
    <div className="iot-view">
      <div className="iot-heading"><div><h3>Parkir B1</h3><p>ANPR + loop sensor · {terisi} terisi, {kosong.length} kosong</p></div><Car size={22} /></div>
      <div className="iot-progress"><i style={{ width: `${terisi / parkir.length * 100}%` }} /></div>
      <div className="iot-filters">
        {[["semua", "Semua"], ["terisi", "Terisi"], ["kosong", "Kosong"]].map(([k, n]) => <button key={k} type="button" aria-pressed={saring === k} onClick={() => setSaring(k)}>{n}</button>)}
      </div>
      <label className="iot-search"><Search size={15} /><input value={cari} onChange={(e) => setCari(e.target.value)} placeholder="Plat, pemilik, atau slot" aria-label="Cari parkir" /></label>
      <button type="button" className="iot-primary" onClick={() => setForm(!form)}><ArrowDownToLine size={16} /> Deteksi kendaraan masuk</button>
      {form && <form className="iot-form" onSubmit={(e) => { e.preventDefault(); if (parkirMasuk(plat, pemilik, slot || undefined)) { setPlat(""); setPemilik(""); setForm(false); } }}>
        <label>Nomor plat<input value={plat} onChange={(e) => setPlat(e.target.value)} placeholder="B 1234 ABC" required /></label>
        <label>Pemilik / tamu<input value={pemilik} onChange={(e) => setPemilik(e.target.value)} placeholder="Opsional" /></label>
        <label>Slot<select value={slot} onChange={(e) => setSlot(e.target.value)}><option value="">Slot kosong pertama</option>{kosong.map((p) => <option key={p.id}>{p.id}</option>)}</select></label>
        <button type="submit" className="iot-primary">Catat masuk</button>
      </form>}
      <div className="iot-list">
        {isi.map((p) => <div key={p.id} className={`iot-row ${fokus?.id === p.id ? "dipilih" : ""}`}>
          <button type="button" className="iot-row-main" onClick={() => fokusParkir(p.id)}>
            <span className={`iot-slot ${p.plat ? "terisi" : ""}`}>{p.id}</span>
            <span><b>{p.plat ?? "Kosong"}</b><small>{p.pemilik ?? "Loop sensor siap"}</small></span>
            <span className="iot-time">{p.masuk !== null ? jam(p.masuk) : "—"}</span>
          </button>
          {p.plat && <button type="button" className="iot-icon" title={`Keluarkan ${p.plat}`} onClick={() => parkirKeluar(p.id)}><ArrowUpFromLine size={16} /></button>}
        </div>)}
        {!isi.length && <p className="iot-empty">Tidak ada slot yang cocok.</p>}
      </div>
      <div className="iot-log"><h4>Riwayat gerbang masuk / keluar</h4>{log.filter((e) => e.jenis.startsWith("parkir.")).slice(0, 8).map((e) => <button type="button" key={e.id} onClick={() => e.slot && fokusParkir(e.slot)}><span>{jam(e.at)}</span><span>{e.pesan}<small>{e.sensor} · {e.slot}</small></span></button>)}</div>
    </div>
  );
}
