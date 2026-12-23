// PASAR & STATUS LIVE — rekonstruksi bar status ekosistem lama:
// lencana "LIVE · POSTGRES REALTIME" / "MODE PUBLIK ZERO-TRUST", jam WIB,
// ticker USD/IDR·BTC·ETH·SOL·Emas·IHSG, dan catatan jujur saat feed belum ada
// ("pasar belum tersambung · menunggu feed harga" — persis seperti aplikasi lama).
import { useEffect, useState } from "react";
import { db } from "../../lib/db";

type Kurs = { usd?: number; btc?: number; eth?: number; sol?: number };

async function ambil<T>(url: string, parse: (j: any) => T): Promise<T | null> {
  try {
    const ctl = new AbortController();
    const to = setTimeout(() => ctl.abort(), 6000);
    const r = await fetch(url, { signal: ctl.signal });
    clearTimeout(to);
    if (!r.ok) return null;
    return parse(await r.json());
  } catch {
    return null;
  }
}

export function Pasar() {
  const [kurs, setKurs] = useState<Kurs | null>(null);
  const [live, setLive] = useState<boolean | null>(null);
  const [jam, setJam] = useState(() => new Date());

  useEffect(() => {
    const t = setInterval(() => setJam(new Date()), 1000);
    let hidup = true;
    db.ping().then((ok) => hidup && setLive(ok));
    (async () => {
      const [cg, fr] = await Promise.all([
        ambil("https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum,solana&vs_currencies=idr", (j) => ({
          btc: j?.bitcoin?.idr,
          eth: j?.ethereum?.idr,
          sol: j?.solana?.idr,
        })),
        ambil("https://api.frankfurter.app/latest?from=USD&to=IDR", (j) => j?.rates?.IDR),
      ]);
      if (!hidup) return;
      setKurs({ ...(cg || {}), usd: fr ?? undefined });
    })();
    return () => {
      hidup = false;
      clearInterval(t);
    };
  }, []);

  const n = (v?: number) => (v == null ? "—" : Math.round(v).toLocaleString("id-ID"));
  const ada = !!kurs && !!(kurs.usd || kurs.btc);
  return (
    <div className="pasar" data-tanpa-edit>
      <span className={`pasar-badge ${live ? "hidup" : live === false ? "mati" : ""}`}>
        {live ? "LIVE · POSTGRES REALTIME" : live === false ? "MODE PUBLIK ZERO-TRUST" : "MEMERIKSA KONEKSI…"}
      </span>
      <span className="pasar-jam">
        {jam.toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" })} ·{" "}
        {jam.toLocaleTimeString("id-ID")} WIB
      </span>
      <div className="pasar-chips">
        {!ada && <i className="pasar-nota">pasar belum tersambung · menunggu feed harga</i>}
        <span>
          <b>USD/IDR</b> {n(kurs?.usd)}
        </span>
        <span>
          <b>BTC</b> {n(kurs?.btc)}
        </span>
        <span>
          <b>ETH</b> {n(kurs?.eth)}
        </span>
        <span>
          <b>SOL</b> {n(kurs?.sol)}
        </span>
        <span>
          <b>Emas/g</b> <i className="pasar-tunggu">menunggu feed</i>
        </span>
        <span>
          <b>IHSG</b> <i className="pasar-tunggu">menunggu feed</i>
        </span>
      </div>
      <span className="pasar-mode">MODE PUBLIK · FORCE RLS</span>
    </div>
  );
}
