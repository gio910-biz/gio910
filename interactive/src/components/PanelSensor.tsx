import { useRef, useState } from "react";
import { Download, Radio, Upload, Wifi, WifiOff } from "lucide-react";
import { LANTAI } from "../data";
import { labelLantai } from "../data/iot";
import { useIoT } from "../lib/iot";
import { jam } from "../lib/waktu";

export function PanelSensor() {
  const sensor = useIoT((s) => s.sensor);
  const { fokusRuang, heartbeat, impor, laporkan } = useIoT.getState();
  const log = useIoT((s) => s.log);
  const [lantai, setLantai] = useState(-1);
  const [cari, setCari] = useState("");
  const [offline, setOffline] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const isi = sensor.filter((s) => (lantai < 0 || s.lantai === lantai) && (!offline || !s.online) && `${s.id} ${s.nama}`.toLowerCase().includes(cari.toLowerCase()));
  const online = sensor.filter((s) => s.online).length;
  const unduh = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(useIoT.getState().log, null, 2)], { type: "application/json" }));
    const a = document.createElement("a"); a.href = url; a.download = "log-sensor.json"; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  return <div className="iot-view"><div className="iot-heading"><div><h3>Sensor ruangan</h3><p>{online}/{sensor.length} online · {LANTAI.reduce((n, f) => n + f.ruang.length, 0)} ruangan</p></div><Radio size={22} /></div>
    <div className="iot-filters"><button type="button" aria-pressed={!offline} onClick={() => setOffline(false)}>Semua</button><button type="button" aria-pressed={offline} onClick={() => setOffline(true)}>Offline ({sensor.filter((s) => !s.online).length})</button></div>
    <div className="iot-form-row"><label>Lantai<select value={lantai} onChange={(e) => setLantai(+e.target.value)}><option value={-1}>Semua lantai</option>{LANTAI.map((f) => <option key={f.indeks} value={f.indeks}>{f.kode} · {f.nama}</option>)}</select></label><label>Cari<input value={cari} onChange={(e) => setCari(e.target.value)} placeholder="ID / ruang" /></label></div>
    <div className="iot-list">{isi.map((s) => <div key={s.id} className="iot-row"><button type="button" className="iot-row-main" onClick={() => fokusRuang(s.lantai, s.ruang)}><span className={`iot-sensor ${s.online ? "on" : "off"}`}>{s.online ? <Wifi size={16} /> : <WifiOff size={16} />}</span><span><b>{s.nama}</b><small>{labelLantai(s.lantai)} · {s.id} · {jam(s.terakhir)}</small></span></button><button type="button" className="iot-secondary" onClick={() => heartbeat(s.id, !s.online)}>{s.online ? "Putus" : "Uji"}</button></div>)}</div>
    <div className="iot-actions"><button type="button" className="iot-secondary" onClick={() => file.current?.click()}><Upload size={15} /> Impor log</button><button type="button" className="iot-secondary" onClick={unduh}><Download size={15} /> Unduh log ({log.length})</button></div>
    <input ref={file} className="hidden" type="file" accept="application/json,.json" onChange={async (e) => { const f = e.target.files?.[0]; if (!f) return; try { impor(JSON.parse(await f.text())); } catch { laporkan("File tidak valid. Gunakan JSON satu peristiwa atau array peristiwa."); } e.target.value = ""; }} />
    <details className="iot-format"><summary>Format data sensor</summary><p>Gunakan array JSON: id, at (menit WIB), jenis, pesan, sensor, dan field kartu/slot/sku. Jenis: kartu.tap, parkir.masuk, parkir.keluar, stok.jual, stok.restock, stok.paket, stok.ambil, sensor.heartbeat.</p><p>Jembatan portal: peristiwa <b>gio-iot-event</b> dengan detail yang sama.</p></details>
  </div>;
}
