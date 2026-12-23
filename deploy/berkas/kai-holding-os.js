(()=>{"use strict";if(window.self!==window.top||window.__KAI_EMBED_PAGE__||window.__KAI_HOLDING_OS_UI_MOUNTED__)return;window.__KAI_HOLDING_OS_UI_MOUNTED__=!0;const a=e=>String(e??"").replace(/[&<>"']/g,o=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[o]),b=e=>"Rp"+Math.round(Number(e||0)).toLocaleString("id-ID"),C=(e,o=2)=>Number(e||0).toLocaleString("id-ID",{maximumFractionDigits:o}),r={tab:"overview",invTab:"gl",asetTab:"portfolio",alurTab:"agents",vendorTab:"connectors",collapsed:!1,feedback:null,assetGroup:"ALL",assetQuery:"",walletAddress:"",walletChainId:null,embedMod:null};function g(){return window.__KAI_HOLDING_OS__}function hasAuth(){try{if(g()&&typeof g().getActiveToken=="function"&&g().getActiveToken())return!0;if(window.KAI_UNIFIED_AUTH&&typeof window.KAI_UNIFIED_AUTH.getToken=="function"&&window.KAI_UNIFIED_AUTH.getToken())return!0}catch{}return!1}function openSsoLogin(){try{if(window.__KAI_SECURITY__&&typeof window.__KAI_SECURITY__.openBiometricEntryModal=="function"){window.__KAI_SECURITY__.openBiometricEntryModal();return}}catch{}try{if(window.KAI_ACCESS_HUB&&typeof window.KAI_ACCESS_HUB.openLogin=="function"){window.KAI_ACCESS_HUB.openLogin();return}}catch{}window.location.hash="login"}function lockCard(title,desc,badge){return`
      <div class="ghos-card" style="border:1px solid rgba(245,158,11,.35);background:linear-gradient(180deg,rgba(15,23,42,.95),rgba(15,23,42,.85))">
        <div class="ghos-card-head">
          <h3>🔒 ${a(title)}</h3>
          <span class="ghos-badge warn">${a(badge||"Biometrik e-KYC · KTP/KIA/Paspor")}</span>
        </div>
        <div style="font-size:12.5px;color:#cbd5e1;line-height:1.65;margin-bottom:12px">${a(desc)}</div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
          <button type="button" class="ghos-btn prim" data-ghos-login="1">🛡️ Masuk Biometrik e-KYC (Muka KTP/KIA/Paspor + Suara / OTP+ZIP + Maps)</button>
          <span style="font-size:11px;color:#94a3b8">Dilindungi 128/128 FORCE RLS Postgres &amp; otorisasi sesi aktif</span>
        </div>
      </div>
    `}function A(){if(typeof window.__KAI_ACTIVE_NAV__=="string"&&window.__KAI_ACTIVE_NAV__)return window.__KAI_ACTIVE_NAV__;const e=document.querySelector('nav[aria-label="Navigasi utama portal"] button[aria-current="page"]');if(e){const t=(e.textContent||"").toLowerCase();if(t.includes("kantor"))return"kantor";if(t.includes("ringkas"))return"ringkas";if(t.includes("organisasi"))return"org";if(t.includes("tugas"))return"tugas";if(t.includes("investasi"))return"inv";if(t.includes("aset")||t.includes("katalog"))return"aset";if(t.includes("dokumen")||t.includes("arsip"))return"dokumen";if(t.includes("alur"))return"alur";if(t.includes("pihak")||t.includes("vendor"))return"vendor";if(t.includes("video")||t.includes("unduh"))return"unduh"}const o=String(window.location.hash||"").replace(/^#/,"").trim();return["kantor","ringkas","org","tugas","inv","aset","dokumen","alur","vendor","unduh"].includes(o)?o:document.getElementById("konten-utama")?"kantor":"standalone"}function N(){const e=document.getElementById("konten-utama");if(!e)return null;const t=A()==="kantor"?document.getElementById("gio-holding-os-slot"):document.getElementById("gio-holding-os-slot-page");let s=document.getElementById("gio-holding-os-mount");s||(s=document.createElement("section"),s.id="gio-holding-os-mount",s.setAttribute("aria-label","GIO910 Holding OS v4.0 Live"));const n=t||e;return s.parentElement!==n&&n.appendChild(s),s.style.display="block",s}function p(e,o){r.feedback={ok:!!e,text:String(o||"")},f()}function x(e,o){return(e&&e.holding&&(e.holding.feeds||e.holding.marketFeeds)||[]).find(s=>s.symbol===o)||null}function B(e){const o=e.overview||{},t=o.holding||{},s=t.nav||{},n=t.accounting3101||{},u=o.sdm||{},d=o.ai||{},i=o.blockchain||{},c=o.integrations||{},h=x(o,"FX:USDIDR")||x(o,"USD_IDR"),m=x(o,"CRYPTO:BTC")||x(o,"BTC_IDR"),l=x(o,"CRYPTO:ETH")||x(o,"ETH_IDR"),v=x(o,"CRYPTO:SOL"),$=x(o,"COMMODITY:XAU")||x(o,"GOLD_GRAM_IDR"),y=x(o,"IDX:IHSG"),w=e.wsStatus==="connected",_=e.subscribedTables||36,L=w?"ghos-live-pill":"ghos-live-pill is-polling",T=w?`REALTIME WS · ${_} TABEL`:e.wsStatus==="connecting"?"MENYAMBUNG REALTIME…":`LIVE POLLING · ${_} TABEL`;if(!hasAuth())return`
      <div class="ghos-ticker">
        <div class="ghos-ticker-left">
          <span class="ghos-live-pill is-polling" title="Mode Publik Zero-Trust — data operasional & SDM terkunci — wajib Muka (KTP/KIA/Paspor) + Suara/OTP+ZIP + Maps">
            <span class="ghos-live-dot"></span>
            <span>🔒 MODE PUBLIK ZERO-TRUST · 128/128 FORCE RLS</span>
          </span>
          <span class="ghos-tick-item">USD/IDR <b>${h?b(h.price_idr):"—"}</b></span>
          <span class="ghos-tick-item">BTC <b>${m?b(m.price_idr):"—"}</b></span>
          <span class="ghos-tick-item">ETH <b>${l?b(l.price_idr):"—"}</b></span>
          <span class="ghos-tick-item">SOL <b>${v?b(v.price_idr):"—"}</b></span>
          <span class="ghos-tick-item">Emas/g <b>${$?b($.price_idr):"—"}</b></span>
          <span class="ghos-tick-item">IHSG <b>${y?C(y.price_idr,2):"—"}</b></span>
        </div>
        <div class="ghos-ticker-right">
          <button type="button" class="ghos-btn prim" data-ghos-login="1">🛡️ Masuk Biometrik</button>
          <button type="button" class="ghos-btn" id="ghos-btn-collapse">${r.collapsed?"Buka Panel ▾":"Ringkas ▴"}</button>
        </div>
      </div>
    `;return`
      <div class="ghos-ticker">
        <div class="ghos-ticker-left">
          <span class="${L}" title="Koneksi ke Supabase Postgres Realtime (${a(e.wsStatus)} · ${_} tabel CDC)">
            <span class="ghos-live-dot"></span>
            <span>${a(T)}${e.wsEventCount?` (${e.wsEventCount})`:""}</span>
          </span>
          <span class="ghos-tick-item">USD/IDR <b>${h?b(h.price_idr):"—"}</b></span>
          <span class="ghos-tick-item">BTC <b>${m?b(m.price_idr):"—"}</b></span>
          <span class="ghos-tick-item">ETH <b>${l?b(l.price_idr):"—"}</b></span>
          <span class="ghos-tick-item">SOL <b>${v?b(v.price_idr):"—"}</b></span>
          <span class="ghos-tick-item">Emas/g <b>${$?b($.price_idr):"—"}</b></span>
          <span class="ghos-tick-item">IHSG <b>${y?C(y.price_idr,2):"—"}</b>${y?` (${Number(y.change_24h_pct||0)>=0?"+":""}${y.change_24h_pct}%)`:""}</span>
          <a href="/halaman/investasi/investasi.html" class="ghos-tick-item" style="background:linear-gradient(135deg,#0284c7,#0d9488);color:#fff;padding:2px 9px;border-radius:999px;font-weight:700;text-decoration:none">📊 Buka Investment OS v8.4 →</a> <span class="ghos-tick-item">NAV 183 Aset <b class="ghos-tick-up">${s.totalMarketValue?b(s.totalMarketValue):"—"}</b> (${s.returnPct!=null?"+"+s.returnPct+"%":"—"})</span>
          <span class="ghos-tick-item">Surplus 3101 <b class="ghos-tick-up">${n.surplus!=null?b(n.surplus):"—"}</b></span>
        </div>
        <div class="ghos-ticker-right">
          <span class="ghos-tick-item">SDM Hadir: <b>${u.presentToday!=null?u.presentToday:0}</b>/${u.totalPersonnel||183} · AI: <b>${d.agentsCount||30}/30</b> · Chain: <b>${(i.networks||[]).length||16}</b> · Konektor: <b>${c.connectorsOn||13}/14</b></span>
          <button type="button" class="ghos-btn" id="ghos-btn-sync-all">${e.loading?"Menyinkronkan…":"⟳ Segarkan Live"}</button>
          <button type="button" class="ghos-btn" id="ghos-btn-collapse">${r.collapsed?"Buka Panel ▾":"Ringkas ▴"}</button>
        </div>
      </div>
    `}function H(e){const o=e.overview||{},t=o.blockchain&&o.blockchain.networks&&o.blockchain.networks.length||16,s=o.integrations&&o.integrations.gateways&&o.integrations.gateways.length||20,n=o.integrations&&o.integrations.connectorsOn||12;return`
      <div class="ghos-tabs" role="tablist">
        ${[{id:"overview",label:"1 · Ikhtisar & Absensi"},{id:"holding",label:"2 · 183 Aset & Portofolio"},{id:"agents",label:"3 · 30 Agent AI"},{id:"web3",label:`4 · Web3 ${t}-Chain & DAO`},{id:"integrations",label:`5 · ${s} Gateway & Webhook`},{id:"ops",label:"6 · CRM, Fasilitas & Reg"},{id:"ledger_conn",label:`7 · Buku Besar 3101 & Konektor ${n}/14`},{id:"modules",label:"8 · Semua Modul & 9 Halaman"}].map(d=>`<button type="button" role="tab" aria-selected="${r.tab===d.id}" class="ghos-tab ${r.tab===d.id?"is-active":""}" data-ghos-tab="${d.id}">${a(d.label)}</button>`).join("")}
        <button type="button" class="ghos-tab" id="ghos-jump-office">↑ Denah 4 Lantai (213 Meja)</button>
      </div>
    `}function E(e){const o=e.overview||{},t=o.holding||{},s=t.nav||{},n=t.accounting3101||{},u=o.sdm||{},d=o.ai||{},i=o.realtimeEvents||[],c=e.attendance.length?e.attendance:u.attendanceList||[],h=e.leaveRequests.length?e.leaveRequests:u.leaveRequests||[],m=g()?g().getActiveToken():"";return`
      <div class="ghos-kpis">
        <div class="ghos-kpi">
          <small>Nilai Pasar Holding (MTM)</small>
          <strong>${s.totalMarketValue?b(s.totalMarketValue):"—"}</strong>
          <span>Basis Biaya: ${s.totalCostBasis?b(s.totalCostBasis):"—"} · PnL +${s.totalUnrealizedPnl?b(s.totalUnrealizedPnl):"—"}</span>
        </div>
        <div class="ghos-kpi">
          <small>Ekuitas / Surplus 3101 (Closed 2026-11)</small>
          <strong>${n.surplus!=null?b(n.surplus):"—"}</strong>
          <span>Pendapatan ${b(n.pendapatan)} · Beban ${b(n.beban)}</span>
        </div>
        <div class="ghos-kpi">
          <small>Kas &amp; Bank (COA 1101) + Pipeline</small>
          <strong>${n.kas1101!=null?b(n.kas1101):"—"}</strong>
          <span>Deal Pipeline: ${s.pipelineValue?b(s.pipelineValue):"—"} (${(t.deals||[]).length} deal)</span>
        </div>
        <div class="ghos-kpi">
          <small>Kehadiran &amp; SDM Terdaftar</small>
          <strong>${u.presentToday||0} Hadir · ${u.approvedLeaveCount||0} Dinas/Cuti</strong>
          <span>Total ${u.totalPersonnel||183} personel payroll · ${d.agentsCount||30} Agent AI 24 jam</span>
        </div>
      </div>

      <div class="ghos-grid-2">
        <div class="ghos-card">
          <div class="ghos-card-head">
            <h3>Absensi Berlapis Anti-Curang &amp; Izin/Cuti SDM</h3>
            <div style="display:flex;gap:6px;flex-wrap:wrap">
              <button type="button" class="ghos-btn ok" id="ghos-att-in" ${m?"":"title='Masuk akun di Portal untuk mencatat absensi ke Postgres'"}>🛡️ Absen Masuk Berlapis</button>
              <button type="button" class="ghos-btn warn" id="ghos-att-out">🛡️ Absen Pulang Berlapis</button>
            </div>
          </div>
          <div class="ghos-form-row" style="margin-bottom:8px">
            <select id="ghos-att-mode" class="ghos-sel" aria-label="Mode lokasi absen">
              <option value="auto">GPS Otomatis</option>
              <option value="wfo">Di Kantor (WFO)</option>
              <option value="remote">Luar Kantor / WFH / Dinas</option>
            </select>
            <input id="ghos-att-note" class="ghos-inp" style="flex:1;min-width:210px" placeholder="Catatan lokasi absen (wajib/isi bila di luar kantor, mis. WFH Depok / Klien)…" />
          </div>
          ${m?"":'<div class="ghos-collapse-note" style="margin-bottom:8px;color:#fbbf24">Anda dalam mode tampilan publik — masuk via OTP/PIN/Kartu di Portal untuk mencatat absensi, cuti, &amp; transaksi.</div>'}
          <div class="ghos-tbl-wrap" style="max-height:240px;margin-bottom:10px">
            <table class="ghos-tbl">
              <thead><tr><th>Nama</th><th>Waktu WIB</th><th>Jenis</th><th>Lokasi, Catatan &amp; Jarak</th><th>Status</th></tr></thead>
              <tbody>
                ${c.slice(0,20).map(l=>{const v=l.distance_m!=null?Number(l.distance_m):null,$=!!(l.outside_office||v!=null&&v>300||/luar kantor|remote|wfh|dinas|lapangan/i.test(String(l.location||""))),y=v!=null?$?`<span class="ghos-badge warn">Luar Kantor · ${v>=1e3?(v/1e3).toFixed(2)+" km":v+" m"}</span>`:`<span class="ghos-badge">Di Kantor · ${v} m</span>`:$?'<span class="ghos-badge warn">Luar Kantor</span>':"",w=l.lat!=null&&l.lng!=null?`${Number(l.lat).toFixed(4)}, ${Number(l.lng).toFixed(4)}`:"";return`
                  <tr>
                    <td><b>${a(l.employee_name)}</b><br><small style="color:#9fb0d0">${a(l.att_date)}</small></td>
                    <td>${a(l.att_time)}</td>
                    <td><span class="ghos-badge ${l.kind==="out"?"warn":""}">${l.kind==="out"?"Pulang":"Masuk"}</span></td>
                    <td>
                      <div>${a(l.location||"-")} ${y}</div>
                      <small style="color:#9fb0d0">${a(l.method||"GPS")}${w?" · "+a(w):""}</small>
                    </td>
                    <td><span class="ghos-badge ${String(l.status||"").toLowerCase().includes("menunggu")?"warn":"info"}">${a(l.status)}</span></td>
                  </tr>`}).join("")||'<tr><td colspan="5" style="color:#9fb0d0">Belum ada catatan absensi hari ini.</td></tr>'}
              </tbody>
            </table>
          </div>
          <div class="ghos-form-row">
            <input id="ghos-leave-reason" class="ghos-inp" style="flex:1;min-width:160px" placeholder="Pengajuan Izin/Dinas (alasan)…" />
            <select id="ghos-leave-type" class="ghos-sel">
              <option value="Dinas Lapangan">Dinas Lapangan</option>
              <option value="Cuti Tahunan">Cuti Tahunan</option>
              <option value="Izin Sakit">Izin Sakit</option>
            </select>
            <button type="button" class="ghos-btn prim" id="ghos-leave-submit">Ajukan Izin/Cuti</button>
          </div>
          ${h.length?`<div style="font-size:11.5px;color:#9fb0d0">Pengajuan Terbaru: ${h.slice(0,3).map(l=>`<span style="margin-right:10px"><b>${a(l.nama)}</b> (${a(l.jenis)}, ${a(l.tgl_mulai)}) <span class="ghos-badge ${l.status==="Disetujui"?"":l.status==="Ditolak"?"err":"warn"}">${a(l.status)}</span>${l.status==="Menunggu"&&m?` <button type="button" class="ghos-btn" style="padding:1px 6px;font-size:10px" data-leave-approve="${a(l.id)}">Setujui</button>`:""}</span>`).join("")}</div>`:""}
        </div>

        <div class="ghos-card">
          <div class="ghos-card-head">
            <h3>Aliran Peristiwa Realtime (Postgres CDC · ${e.subscribedTables||36} Tabel)</h3>
            <span class="ghos-badge info">${i.length} event${e.lastWsTable?` · ${a(e.lastWsTable)}`:""}</span>
          </div>
          <div class="ghos-feed-list">
            ${i.slice(0,20).map(l=>`
              <div class="ghos-feed-item">
                <div>
                  <span class="ghos-badge ${l.severity==="warning"?"warn":l.severity==="alert"?"err":l.severity==="success"?"":"info"}">${a(l.channel)}</span>
                  <b style="margin-left:6px">${a(l.title)}</b>
                  <div style="color:#9fb0d0;margin-top:2px">${a(l.summary||"")}</div>
                </div>
                <div style="color:#7dd3fc;font-size:10.5px;white-space:nowrap">${a(String(l.created_at||"").slice(11,19))} UTC</div>
              </div>`).join("")||'<div style="color:#9fb0d0;font-size:12px">Belum ada event realtime tercatat.</div>'}
          </div>
        </div>
      </div>
    `}function O(e){const o=e.overview||{},t=e.portfolio||o.holding||{},s=t.positions||[],n=t.transactions||[],u=t.deals||[],d=e.catalog||[],i=["ALL","A","B","C","D","E","F","G","H","I","J","K","L","M","N"],c=r.assetQuery.trim().toLowerCase(),h=d.filter(l=>!(r.assetGroup!=="ALL"&&l.asset_group!==r.assetGroup||c&&!`${l.code} ${l.symbol} ${l.name} ${l.asset_class} ${l.desk_code} ${l.custodian_channel}`.toLowerCase().includes(c))),m=g()?g().getActiveToken():"";return`
      <div class="ghos-grid-2">
        <div class="ghos-card">
          <div class="ghos-card-head">
            <h3>Portofolio Modal Sendiri (${s.length} Posisi Live)</h3>
            <span class="ghos-badge">Non-Pialang · Mark-to-Market</span>
          </div>
          <div class="ghos-tbl-wrap">
            <table class="ghos-tbl">
              <thead><tr><th>Kode</th><th>Aset &amp; Kustodian</th><th>Unit</th><th>Nilai Pasar</th><th>Unrealized PnL</th></tr></thead>
              <tbody>
                ${s.map(l=>`
                  <tr>
                    <td><b>${a(l.asset_code)}</b><br><small style="color:#7dd3fc">${a(l.desk_code)}</small></td>
                    <td><b>${a(l.asset_name)}</b><br><small style="color:#9fb0d0">${a(l.custodian)} · ${a(l.entity_name)}</small></td>
                    <td style="font-variant-numeric:tabular-nums">${C(l.units,4)}</td>
                    <td style="font-variant-numeric:tabular-nums"><b>${b(l.market_value_idr)}</b><br><small style="color:#9fb0d0">Cost ${b(l.cost_basis_idr)}</small></td>
                    <td style="color:${Number(l.unrealized_pnl_idr)>=0?"#34d399":"#fca5a5"};font-weight:700">${Number(l.unrealized_pnl_idr)>=0?"+":""}${b(l.unrealized_pnl_idr)}</td>
                  </tr>`).join("")}
              </tbody>
            </table>
          </div>
        </div>

        <div class="ghos-card">
          <div class="ghos-card-head">
            <h3>Eksekusi Transaksi Modal Sendiri &amp; IC Gate (≥ Rp500 jt)</h3>
            <span class="ghos-badge info">${n.length} Transaksi Terbaru</span>
          </div>
          <div class="ghos-form-row">
            <input id="ghos-tx-code" class="ghos-inp" style="width:95px" value="A-01" placeholder="Kode (A-01)" />
            <select id="ghos-tx-type" class="ghos-sel">
              <option value="Beli / Tambah Posisi">Beli / Tambah Posisi</option>
              <option value="Jual / Realisasi">Jual / Realisasi</option>
              <option value="Dividen / Kupon Masuk">Dividen / Kupon Masuk</option>
            </select>
            <input id="ghos-tx-units" class="ghos-inp" type="number" step="any" style="width:90px" value="1" placeholder="Unit" />
            <input id="ghos-tx-price" class="ghos-inp" type="number" style="width:130px" value="10000000" placeholder="Harga (IDR)" />
            <label style="font-size:11.5px;display:flex;align-items:center;gap:4px;color:#9fb0d0"><input type="checkbox" id="ghos-tx-gl" checked /> Catat ke Jurnal GL</label>
            <button type="button" class="ghos-btn prim" id="ghos-tx-submit" ${m?"":"disabled title='Masuk Portal dulu'"}>Eksekusi</button>
          </div>
          <div class="ghos-tbl-wrap" style="max-height:190px;margin-bottom:10px">
            <table class="ghos-tbl">
              <thead><tr><th>Ref</th><th>Aset</th><th>Jenis</th><th>Nominal</th><th>Status</th></tr></thead>
              <tbody>
                ${n.map(l=>`
                  <tr>
                    <td><b>${a(l.tx_code)}</b></td>
                    <td>${a(l.asset_code)} · ${a(l.asset_name)}</td>
                    <td>${a(l.tx_type)}</td>
                    <td>${b(l.total_idr)}</td>
                    <td><span class="ghos-badge ${l.status==="Pending IC"?"warn":""}">${a(l.status)}</span></td>
                  </tr>`).join("")||'<tr><td colspan="5">Belum ada mutasi transaksi.</td></tr>'}
              </tbody>
            </table>
          </div>
          <div style="font-size:11.5px;color:#9fb0d0">
            <b>Deal Pipeline (${u.length}):</b> ${u.slice(0,4).map(l=>`${a(l.deal_code)} ${a(l.nama_deal)} (${b(l.nilai_estimasi)}, ${a(l.tahap)})`).join(" · ")}
          </div>
        </div>
      </div>

      <div class="ghos-card">
        <div class="ghos-card-head">
          <h3>Katalog 160 Jenis Aset Holding (${d.length?h.length+" / "+d.length:"Memuat 160 kategori…"})</h3>
          <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
            <select id="ghos-cat-grp" class="ghos-sel">
              ${i.map(l=>`<option value="${l}" ${r.assetGroup===l?"selected":""}>${l==="ALL"?"Semua Grup (A–N)":"Grup "+l}</option>`).join("")}
            </select>
            <input id="ghos-cat-q" class="ghos-inp" style="width:220px" value="${a(r.assetQuery)}" placeholder="Cari kode / simbol / aset / kustodian…" />
          </div>
        </div>
        <div class="ghos-tbl-wrap" style="max-height:280px">
          <table class="ghos-tbl">
            <thead><tr><th>Kode</th><th>Simbol</th><th>Nama Instrumen &amp; Kelas</th><th>Desk</th><th>COA</th><th>Risiko &amp; Kustodian</th></tr></thead>
            <tbody>
              ${h.slice(0,160).map(l=>`
                <tr>
                  <td><b>${a(l.code)}</b></td>
                  <td><span class="ghos-badge info">${a(l.symbol)}</span></td>
                  <td><b>${a(l.name)}</b><br><small style="color:#9fb0d0">${a(l.asset_class)} · Grup ${a(l.asset_group)}</small></td>
                  <td>${a(l.desk_code)}<br><small style="color:#9fb0d0">${a(l.entity_name)}</small></td>
                  <td>${a(l.coa_code)}</td>
                  <td><span class="ghos-badge ${(l.is_blacklisted||l.ips_tier==="BLACKLIST")?"err":Number(l.risk_tier)>=4?"warn":""}">${(l.is_blacklisted||l.ips_tier==="BLACKLIST")?"🚫 BLACKLIST":"Tier "+a(l.risk_tier)}${l.ips_tier?" · "+a(l.ips_tier):""}</span><br><small style="color:#9fb0d0">${a(l.custodian_channel)}</small></td>
                </tr>`).join("")||'<tr><td colspan="6" style="color:#9fb0d0">Memuat katalog 183 jenis aset dari Postgres…</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>
    `}function M(e){const o=e.overview||{},t=e.agents||{},s=t.agents||o.ai&&o.ai.agents||[],n=t.runs||o.ai&&o.ai.recentRuns||[],u={};n.forEach(i=>{u[i.agent_id]||(u[i.agent_id]=i)});const d=g()?g().getActiveToken():"";return`
      <div class="ghos-card">
        <div class="ghos-card-head">
          <div>
            <h3>30 Agent AI Kuantitatif · Engine: <code>pure_postgres_quant_agents</code></h3>
            <div class="ghos-collapse-note">Setiap agent menghitung metrik nyata dari tabel Postgres (GL 3101, Portofolio 183 Aset, PPN, Payroll, &amp; RPC Blockchain) tanpa teks buatan.</div>
          </div>
          <button type="button" class="ghos-btn prim" id="ghos-run-all-agents" ${d?"":"disabled title='Masuk Portal untuk menjalankan orkestrasi'"}>⚡ Jalankan Semua 30 Agent (Postgres)</button>
        </div>
        <div class="ghos-agent-grid">
          ${s.map(i=>{const c=i.lastRun||u[i.id],h=c&&c.status==="warning"?"warn":"";return`
                <div class="ghos-agent-card">
                  <div>
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
                      <b style="color:#7dd3fc">${a(i.id)} · ${a(i.name)}</b>
                      <span class="ghos-badge ${h}">${a(c?c.status:i.status||"standby")}</span>
                    </div>
                    <div style="font-size:11px;color:#9fb0d0;margin-top:3px">Owner: <b>${a(i.owner_role)}</b> · Desk: ${a(i.desk_scope||"All")}</div>
                    <div style="font-size:11.5px;color:#cfe0ff;margin-top:6px">${a(c?c.summary:i.mission)}</div>
                  </div>
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;border-top:1px solid #1e3154;padding-top:7px">
                    <span style="font-size:10.5px;color:#9fb0d0">${c?`${c.duration_ms||0}ms · ${String(c.created_at||"").slice(11,19)}`:"Belum dijalankan"}</span>
                    <button type="button" class="ghos-btn" data-run-agent="${a(i.id)}" ${d?"":"disabled"}>Jalankan ▸</button>
                  </div>
                </div>
              `}).join("")}
        </div>
      </div>
    `}function D(e){const o=e.blockchain||e.overview&&e.overview.blockchain||{},t=o.networks||[],s=o.proposals||o.daoProposals||[],n=o.txLogs||[],u=g()?g().getActiveToken():"";return`
      <div class="ghos-grid-2">
        <div class="ghos-card">
          <div class="ghos-card-head">
            <h3>${t.length||16} Jaringan Blockchain Multi-Chain Live (EVM + Non-EVM)</h3>
            <div style="display:flex;gap:6px;flex-wrap:wrap">
              <button type="button" class="ghos-btn prim" id="ghos-probe-chains" ${u?"":"disabled title='Masuk Portal dulu'"}>⟳ Probe ${t.length||16} RPC Live</button>
              <button type="button" class="ghos-btn ok" id="ghos-connect-wallet">${r.walletAddress?a(r.walletAddress.slice(0,6)+"…"+r.walletAddress.slice(-4)):"🦊 Hubungkan MetaMask"}</button>
            </div>
          </div>
          <div class="ghos-tbl-wrap">
            <table class="ghos-tbl">
              <thead><tr><th>Jaringan</th><th>Chain ID</th><th>Block / Slot</th><th>Gas (Gwei)</th><th>Latency</th><th>Status</th></tr></thead>
              <tbody>
                ${t.map(d=>{const i=d.telemetry||{},c=d.network_kind==="non-evm"?"Non-EVM":d.is_testnet?"Testnet":"Mainnet";return`
                      <tr>
                        <td><b>${a(d.name)}</b><br><small style="color:#9fb0d0">${a(d.native_symbol)} · ${c}${d.safe_address?" · Safe ✓":""}</small></td>
                        <td>${a(d.chain_id)}</td>
                        <td style="font-family:monospace">${i.block_number!=null?Number(i.block_number).toLocaleString("id-ID"):"—"}</td>
                        <td>${d.network_kind==="non-evm"?"—":i.gas_gwei!=null?i.gas_gwei:"—"}</td>
                        <td>${i.rpc_latency_ms!=null?i.rpc_latency_ms+" ms":"—"}</td>
                        <td><span class="ghos-badge ${i.status==="connected"?"":"warn"}">${a(i.status||"siap")}</span></td>
                      </tr>`}).join("")}
              </tbody>
            </table>
          </div>
          ${r.walletAddress?`<div class="ghos-form-row" style="margin-top:10px;margin-bottom:0">
                  <span style="font-size:11.5px;color:#6ee7b7">Dompet terhubung: <code>${a(r.walletAddress)}</code> (Chain ${a(r.walletChainId)})</span>
                  <button type="button" class="ghos-btn" id="ghos-sign-eip191">Tanda Tangani EIP-191 &amp; Simpan ke Postgres</button>
                </div>`:'<div class="ghos-collapse-note" style="margin-top:8px">Klik Hubungkan MetaMask untuk tanda tangan EIP-191 atau atur alamat kontrak 0x / Safe / Treasury Non-EVM (Pemilik) di bawah.</div>'}
          ${u?`<div class="ghos-form-row" style="margin-top:10px;margin-bottom:0;padding-top:8px;border-top:1px solid #1e3154">
                  <select id="ghos-bc-slug" class="ghos-sel">${t.map(d=>`<option value="${a(d.slug)}">${a(d.name)} (${d.network_kind==="non-evm"?"Non-EVM":"Chain "+d.chain_id})</option>`).join("")}</select>
                  <input id="ghos-bc-safe" class="ghos-inp" style="flex:1;min-width:150px" placeholder="Safe / Treasury Address (Pemilik)…" />
                  <input id="ghos-bc-gov" class="ghos-inp" style="flex:1;min-width:150px" placeholder="Governor / Token Address (Pemilik)…" />
                  <button type="button" class="ghos-btn" id="ghos-bc-cfg-save">Simpan Alamat Kontrak</button>
                </div>`:""}
        </div>

        <div class="ghos-card">
          <div class="ghos-card-head">
            <h3>Hybrid Snapshot DAO &amp; Full Governor (${s.length} Proposal)</h3>
            <div style="display:flex;gap:6px;flex-wrap:wrap">
              <button type="button" class="ghos-btn" id="ghos-sync-snapshot" ${u?"":"disabled"}>⟳ Sync Snapshot</button>
              <button type="button" class="ghos-btn" data-open-mod-inline="daohybrid">Hybrid DAO ▾</button>
              <button type="button" class="ghos-btn" data-open-mod-inline="daofull">Full DAO ▾</button>
            </div>
          </div>
          <div class="ghos-tbl-wrap" style="max-height:215px;margin-bottom:10px">
            <table class="ghos-tbl">
              <thead><tr><th>Kode</th><th>Mode</th><th>Judul Proposal</th><th>For / Against</th><th>Vote Live</th></tr></thead>
              <tbody>
                ${s.map(d=>`
                  <tr>
                    <td><b>${a(d.proposal_code)}</b><br><span class="ghos-badge">${a(d.state)}</span></td>
                    <td><span class="ghos-badge info">${a(d.mode)}</span></td>
                    <td><b>${a(d.title)}</b><br><small style="color:#9fb0d0">${a(d.space_or_contract)}</small></td>
                    <td>${Number(d.votes_for||0)} / ${Number(d.votes_against||0)}</td>
                    <td>
                      <div style="display:flex;gap:4px;flex-wrap:wrap">
                        <button type="button" class="ghos-btn ok" style="padding:2px 7px;font-size:10.5px" data-dao-vote="for" data-dao-code="${a(d.proposal_code)}">+1 Setuju</button>
                        <button type="button" class="ghos-btn" style="padding:2px 7px;font-size:10.5px" data-dao-vote="against" data-dao-code="${a(d.proposal_code)}">+1 Tolak</button>
                      </div>
                    </td>
                  </tr>`).join("")}
              </tbody>
            </table>
          </div>
          <div style="font-size:11.5px;color:#9fb0d0">
            <b>Log Verifikasi Wallet &amp; Kontrak (${n.length}):</b>
            ${n.slice(0,3).map(d=>`<div style="margin-top:3px">• <b>${a(d.action_type)}</b> (${a(d.network_slug)}) — <code>${a(d.signer_address||"")}</code> <span class="ghos-badge">${a(d.status)}</span></div>`).join("")||" Belum ada aktivitas wallet tercatat."}
          </div>
        </div>
      </div>
    `}function K(e){const o=e.integrations||e.overview&&e.overview.integrations||{},t=o.gateways||[],s=o.deliveries||[],n=o.subscriptions||[],u=o.connectors||[],d=g()?g().getActiveToken():"";return`
      <div class="ghos-grid-2">
        <div class="ghos-card">
          <div class="ghos-card-head">
            <h3>${t.length||20} Gateway 3rd-Party Live (Kurs, IDX IHSG, Kripto, Bank, QRIS, Pajak, Web3, IoT)</h3>
            <button type="button" class="ghos-btn prim" id="ghos-sync-market" ${d?"":"disabled title='Masuk Portal dulu'"}>⟳ Sync Kurs, Kripto &amp; IHSG</button>
          </div>
          <div class="ghos-tbl-wrap">
            <table class="ghos-tbl">
              <thead><tr><th>Provider</th><th>Kategori</th><th>Endpoint</th><th>Status</th></tr></thead>
              <tbody>
                ${t.map(i=>`
                  <tr>
                    <td><b>${a(i.name)}</b><br><small style="color:#9fb0d0">${a(i.provider)}</small></td>
                    <td>${a(i.category)}</td>
                    <td style="font-size:11px;color:#7dd3fc;word-break:break-word;max-width:170px">${a(i.endpoint_url||"-")}</td>
                    <td><span class="ghos-badge ${i.status==="active"?"":"info"}">${a(i.status)}</span></td>
                  </tr>`).join("")}
              </tbody>
            </table>
          </div>
          <div class="ghos-collapse-note" style="margin-top:8px">Konektor Workspace Arena (${o.connectorsOn||12} aktif / ${u.length||13} total): ${(()=>{const i=u.filter(c=>c.arena_status!=="on");return i.length?i.map(c=>"<b>"+a(c.name.split(" ")[0])+"</b>").join(", ")+" terhubung namun berstatus nonaktif di pengaturan Arena hingga diaktifkan oleh pengguna.":"seluruh konektor berstatus aktif."})()}</div>
        </div>

        <div class="ghos-card">
          <div class="ghos-card-head">
            <h3>Bus Webhook HMAC-SHA256 (${n.length} Outbound · ${s.length} Log)</h3>
          </div>
          <div class="ghos-form-row">
            <select id="ghos-wh-in-prov" class="ghos-sel">
              <option value="gopay">Inbound GoPay / Midtrans QRIS</option>
              <option value="bca_mutasi">Inbound Mutasi BCA / Mandiri</option>
              <option value="djp_coretax">Inbound Callback DJP Coretax</option>
              <option value="privy_esign">Inbound Privy e-Meterai</option>
              <option value="oss_ahu">Inbound OSS RBA / AHU Legal</option>
              <option value="bpjs_payroll">Inbound BPJS / Payroll HR</option>
              <option value="iot_telemetry">Inbound IoT Telemetry Lapangan</option>
            </select>
            <input id="ghos-wh-in-amt" class="ghos-inp" type="number" style="width:120px" value="1500000" placeholder="Nominal (IDR)" />
            <button type="button" class="ghos-btn ok" id="ghos-wh-in-test" ${d?"":"disabled"}>Verifikasi &amp; Log Inbound</button>
          </div>
          <div class="ghos-form-row">
            <input id="ghos-wh-out-url" class="ghos-inp" style="flex:1;min-width:190px" placeholder="Outbound HTTPS Webhook URL (mis. https://hooks.mitra.id/gio910)…" />
            <button type="button" class="ghos-btn" id="ghos-wh-out-send" ${d?"":"disabled"}>Kirim Ping HMAC-SHA256</button>
          </div>
          <div class="ghos-tbl-wrap" style="max-height:220px">
            <table class="ghos-tbl">
              <thead><tr><th>Arah</th><th>Provider / Event</th><th>HTTP</th><th>Hasil</th></tr></thead>
              <tbody>
                ${s.slice(0,15).map(i=>`
                  <tr>
                    <td><span class="ghos-badge ${i.direction==="inbound"?"info":""}">${a(i.direction)}</span></td>
                    <td><b>${a(i.provider)}</b><br><small style="color:#9fb0d0">${a(i.event_name)}</small></td>
                    <td>${a(i.http_status||"—")}</td>
                    <td><span class="ghos-badge">${a(i.status)}</span><br><small style="color:#9fb0d0">${a(i.response_excerpt||"")}</small></td>
                  </tr>`).join("")||'<tr><td colspan="4" style="color:#9fb0d0">Belum ada riwayat pengiriman webhook.</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `}function R(e){const t=(e.overview||{}).operations||{},s=e.crm.length?e.crm:t.crmContacts||[],n=e.facility.length?e.facility:t.facilityTickets||[],u=e.registers.length?e.registers:t.complianceRegisters||[],d=g()?g().getActiveToken():"";return`
      <div class="ghos-grid-2">
        <div class="ghos-card">
          <div class="ghos-card-head">
            <h3>CRM Mitra &amp; Investor (${s.length})</h3>
          </div>
          <div class="ghos-form-row">
            <input id="ghos-crm-name" class="ghos-inp" style="flex:1" placeholder="Nama PIC…" />
            <input id="ghos-crm-org" class="ghos-inp" style="flex:1" placeholder="Perusahaan / Institusi…" />
            <button type="button" class="ghos-btn prim" id="ghos-crm-add" ${d?"":"disabled"}>+ Simpan CRM</button>
          </div>
          <div class="ghos-tbl-wrap" style="max-height:220px">
            <table class="ghos-tbl">
              <thead><tr><th>Perusahaan</th><th>Kategori</th><th>Entitas</th><th>Status</th></tr></thead>
              <tbody>
                ${s.map(i=>`
                  <tr>
                    <td><b>${a(i.perusahaan)}</b>${i.nama?`<br><small style="color:#9fb0d0">${a(i.nama)}</small>`:""}</td>
                    <td>${a(i.kategori)}</td>
                    <td>${a(i.entitas)}</td>
                    <td><span class="ghos-badge">${a(i.status)}</span></td>
                  </tr>`).join("")}
              </tbody>
            </table>
          </div>
        </div>

        <div class="ghos-card">
          <div class="ghos-card-head">
            <h3>Tiket Fasilitas Kantor (${n.length} Tiket)</h3>
          </div>
          <div class="ghos-form-row">
            <input id="ghos-fac-loc" class="ghos-inp" style="width:135px" placeholder="Lokasi (Lantai/Ruang)" />
            <input id="ghos-fac-desc" class="ghos-inp" style="flex:1" placeholder="Keluhan / kebutuhan fasilitas…" />
            <button type="button" class="ghos-btn prim" id="ghos-fac-add" ${d?"":"disabled"}>+ Buat Tiket</button>
          </div>
          <div class="ghos-tbl-wrap" style="max-height:220px">
            <table class="ghos-tbl">
              <thead><tr><th>Lokasi</th><th>Keluhan / Pemeliharaan</th><th>Prioritas</th><th>Status</th></tr></thead>
              <tbody>
                ${n.map(i=>`
                  <tr>
                    <td><b>${a(i.lokasi)}</b></td>
                    <td>${a(i.keluhan)}</td>
                    <td><span class="ghos-badge ${i.prioritas==="Tinggi"?"warn":""}">${a(i.prioritas)}</span></td>
                    <td><span class="ghos-badge info">${a(i.status)}</span></td>
                  </tr>`).join("")}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div class="ghos-card">
        <div class="ghos-card-head">
          <h3>Register Kepatuhan &amp; Mitigasi Risiko (${u.length})</h3>
          <div class="ghos-form-row" style="margin:0">
            <input id="ghos-reg-id" class="ghos-inp" style="width:140px" placeholder="Kode Item (REG-...)" />
            <input id="ghos-reg-st" class="ghos-inp" style="width:140px" value="Terverifikasi" placeholder="Status" />
            <button type="button" class="ghos-btn prim" id="ghos-reg-save" ${d?"":"disabled"}>Simpan Register</button>
          </div>
        </div>
        <div class="ghos-tbl-wrap" style="max-height:220px">
          <table class="ghos-tbl">
            <thead><tr><th>Kode Item</th><th>Tipe</th><th>Status</th><th>Diperbarui</th></tr></thead>
            <tbody>
              ${u.slice(0,40).map(i=>`
                <tr>
                  <td><b>${a(i.item_id)}</b></td>
                  <td><span class="ghos-badge info">${a(i.register_type||"register")}</span></td>
                  <td><span class="ghos-badge">${a(i.status)}</span></td>
                  <td style="color:#9fb0d0">${a(String(i.updated_at||"").slice(0,19).replace("T"," "))}</td>
                </tr>`).join("")||'<tr><td colspan="4" style="color:#9fb0d0">Belum ada register kepatuhan tercatat.</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>
    `}function q(e){const o=e.overview||{},t=o.holding&&o.holding.accounting3101||{},s=e.connectorsData||{},n=s.connectors||o.integrations&&o.integrations.connectors||[],u=s.resources||[],d=s.slidesDeck&&s.slidesDeck.kpis||{},i=s.summary||{on:o.integrations?.connectorsOn||12,off:o.integrations?.connectorsOff??1,total:n.length||13},c=e.financeSummary,h=c&&c.totals||{},m=c&&c.pajak||{},l=e.pajak||[],v=e.financeJournals||[],$=e.procurement||[],y=e.auditVerify||null,w=g()?g().getActiveToken():"",_=h.pendapatanOperasional!=null?h.pendapatanOperasional:d.pendapatanOperasional||t.pendapatan||0,L=h.bebanOperasional!=null?h.bebanOperasional:t.beban||0,T=h.ekuitas3101!=null?h.ekuitas3101:d.ekuitas3101||t.surplus||0,X=h.kas1101!=null?h.kas1101:t.kas1101||0,Y=y?y.rows:d.auditRows||0,Z=y?y.broken:d.auditBroken||0;return`
      <div class="ghos-kpis">
        <div class="ghos-kpi">
          <small>Pendapatan 2026-11 (4101..4104)</small>
          <strong>${b(_)}</strong>
          <span>OPEX: ${b(L)}</span>
        </div>
        <div class="ghos-kpi">
          <small>Ekuitas / Surplus 3101</small>
          <strong style="color:#34d399">${b(T)}</strong>
          <span>Kas COA 1101: ${b(X)}</span>
        </div>
        <div class="ghos-kpi">
          <small>Payroll 183 · e-Faktur PPN · DAO</small>
          <strong>${d.payrollCount||e.payroll?.totals?.headcount||183} · ${l.length||d.fakturCount||7} · ${d.daoProposals||2}</strong>
          <span>${m.ppnKurangBayar!=null?"Kurang Bayar PPN: "+b(m.ppnKurangBayar):"Sync e-Faktur & Payroll Postgres"}</span>
        </div>
        <div class="ghos-kpi">
          <small>Rantai Audit SHA-256 &amp; Konektor</small>
          <strong>${Y} Baris · ${i.on}/${i.total} ON</strong>
          <span>Putus: ${Z} · Standby OFF: ${a(n.filter(k=>k.arena_status!=="on").map(k=>k.name.split(" ")[0]).join(", ")||"Dropbox")}</span>
        </div>
      </div>

      <div class="ghos-grid-2">
        <div class="ghos-card">
          <div class="ghos-card-head">
            <h3>Buku Besar 3101, e-Faktur PPN &amp; Procurement PO</h3>
            <div style="display:flex;gap:6px;flex-wrap:wrap">
              <button type="button" class="ghos-btn prim" id="ghos-lc-open-fin">📊 Konsol Full 3101</button>
              <button type="button" class="ghos-btn" id="ghos-lc-sync-sheets" ${w?"":"disabled"}>Sync Neraca → Sheets</button>
            </div>
          </div>
          ${w?`
                <div class="ghos-form-row">
                  <input id="ghos-jp-ref" class="ghos-inp" style="width:110px" placeholder="Ref (ADJ-11)" />
                  <input id="ghos-jp-ket" class="ghos-inp" style="flex:1;min-width:140px" placeholder="Keterangan jurnal GL…" />
                  <input id="ghos-jp-dr" class="ghos-inp" style="width:72px" value="1101" placeholder="Dr" />
                  <input id="ghos-jp-cr" class="ghos-inp" style="width:72px" value="4101" placeholder="Cr" />
                  <input id="ghos-jp-amt" class="ghos-inp" type="number" style="width:110px" placeholder="Nominal" />
                  <button type="button" class="ghos-btn prim" id="ghos-jp-post">+ Posting GL</button>
                </div>
                <div class="ghos-tbl-wrap" style="max-height:185px;margin-bottom:10px">
                  <table class="ghos-tbl">
                    <thead><tr><th>No. PO / Jurnal</th><th>Keterangan / Vendor</th><th>Nominal / Periode</th><th>Status</th></tr></thead>
                    <tbody>
                      ${$.slice(0,6).map(k=>`
                        <tr>
                          <td><code>${a(k.po_number)}</code></td>
                          <td>${a(k.vendor)} <small style="color:#9fb0d0">(${a(k.kategori)})</small></td>
                          <td>${b(k.nilai)}</td>
                          <td>${k.status==="Diajukan"?`<button type="button" class="ghos-btn ok" style="padding:2px 7px;font-size:10.5px" data-ghos-po-app="${a(k.id)}">Setujui PO</button>`:`<span class="ghos-badge">${a(k.status)}</span>`}</td>
                        </tr>`).join("")}
                      ${v.slice(0,6).map(k=>`
                        <tr>
                          <td><code>${a(k.ref)}</code></td>
                          <td>${a(k.keterangan)}</td>
                          <td>${a(k.tanggal)} (${a(k.periode)})</td>
                          <td><span class="ghos-badge info">GL</span></td>
                        </tr>`).join("")}
                    </tbody>
                  </table>
                </div>
              `:'<div class="ghos-collapse-note" style="color:#fbbf24;margin-bottom:8px">Ringkasan 3101 di atas aktif secara publik. Masuk Portal untuk melihat rincian jurnal GL, menerbitkan e-Faktur, atau menyetujui PO Vendor (&gt;Rp100 jt 4-Eyes Control).</div>'}
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <button type="button" class="ghos-btn" data-open-fin-tab="gl">Closing 3101</button>
            <button type="button" class="ghos-btn" data-open-fin-tab="pajak">PPN &amp; e-Faktur (${l.length||d.fakturCount||7})</button>
            <button type="button" class="ghos-btn" data-open-fin-tab="payroll">Payroll 183</button>
            <button type="button" class="ghos-btn" data-open-fin-tab="deposit">Deposit 2101</button>
            <button type="button" class="ghos-btn" data-open-fin-tab="audit">Audit &amp; CopyHub</button>
          </div>
        </div>

        <div class="ghos-card">
          <div class="ghos-card-head">
            <h3>13 Konektor Ekosistem (${i.on} ON · ${i.off} OFF di Arena)</h3>
            <button type="button" class="ghos-btn prim" id="ghos-lc-open-conn">⚡ Hub Konektor Full</button>
          </div>
          <div class="ghos-conn-grid" style="max-height:300px;overflow-y:auto;padding-right:2px">
            ${n.map(k=>{const S=k.arena_status==="on",tt=u.filter(et=>et.connector_slug===k.slug).length;return`
                  <div class="ghos-conn-card ${S?"":"is-off"}">
                    <div>
                      <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
                        <b style="font-size:12.5px">${a(k.name)}</b>
                        <span class="ghos-badge ${S?"":"warn"}">${S?"● ON":"○ OFF"}</span>
                      </div>
                      <div style="font-size:11px;color:#9fb0d0;margin-top:3px">${a(k.category)} · ${tt} item</div>
                    </div>
                    <div style="display:flex;gap:6px;flex-wrap:wrap">
                      <button type="button" class="ghos-btn ${S?"prim":""}" style="padding:3px 9px;font-size:11px" data-ghos-conn-ping="${a(k.slug)}">${S?"Ping Sync":"Uji Standby"}</button>
                      ${k.external_url?`<a class="ghos-btn" style="padding:3px 9px;font-size:11px" href="${a(k.external_url)}" target="_blank" rel="noopener noreferrer">Buka ↗</a>`:""}
                    </div>
                  </div>
                `}).join("")||'<div style="color:#9fb0d0">Memuat status 13 konektor…</div>'}
          </div>
        </div>
      </div>
    `}function G(e){const o=e.overview||{},t=o.operations||{},s=e.copyhubOrders||{},n=s.orders?s.orders.length:"Live",u=s.memberships?s.memberships.length:"MEMBER30",d=o.blockchain&&o.blockchain.daoProposals&&o.blockchain.daoProposals.length||2,i=t.tasksCount||"Live",c=e.seoLeads&&e.seoLeads.length?e.seoLeads.length:"Sync",h=e.documentsCount!=null?e.documentsCount:"AES-256",m=[{id:"mobile",title:"Mobile Portal",badge:"SELULER",desc:"Portal Kantor AI responsif untuk perangkat seluler & PWA.",url:"/halaman/gas-mobile/Index.html"},{id:"copyhub",title:"Copy Hub · 5 Mode",badge:`ORDERS: ${n}`,desc:`Panduan website/domain 5 mode, diskon ${u}, konsultasi Calendar & Meet.`,url:"/halaman/copy-hub/copy-hub.html"},{id:"daohybrid",title:"Hybrid DAO (gio910gerai.eth)",badge:`${d} PROPOSAL`,desc:"Voting Snapshot tanpa gas fee + kas Safe Multi-sig + Google Sheets.",url:"/halaman/dao/hybrid/dao-hybrid-widget.html"},{id:"daofull",title:"Full DAO On-Chain",badge:"GOVERNOR",desc:"Kontrak Gio910Token & Gio910Governor + enkripsi AES-256-GCM IPFS.",url:"/halaman/dao/full/dao-full-console.html"},{id:"seo",title:"Widget SEO · IG & Freename",badge:`LEADS: ${c}`,desc:"Embed IG Reel, Freename custom TLD, & form konsultasi sinkron Notion + Gmail.",url:"/halaman/seo/widget-ig-freename-kontak.html"},{id:"ekosistem",title:"Pusat Ekosistem Terpadu",badge:"DIAGNOSA",desc:"Peta seluruh modul, diagnosa live backend Supabase, & Hub Konektor 13 Aplikasi.",url:"/halaman/ekosistem/ekosistem.html"},{id:"wrapper",title:"Wrapper Web3 Penuh",badge:"EMBEDDED",desc:"Wrapper layar penuh Portal Terpadu dengan izin geolocation & kamera.",url:"/halaman/wrappers/opsi1/index.html"},{id:"ledger3101",title:"Buku Besar 3101 & GIO-5..11",badge:"AUDIT SHA-256",desc:"Closing 3101, e-Faktur PPN, Payroll 183, Deposit 2101, Procurement PO & Audit.",actionFin:"gl"}],l=[{id:"ringkas",title:"Ringkasan",desc:"KPI & berita",url:"/halaman/pages/ringkas.html"},{id:"org",title:"Organisasi",desc:"80 jabatan & 18 AI",url:"/halaman/pages/org.html"},{id:"tugas",title:"Pembagian Tugas",desc:`Matriks Linear (${i})`,url:"/halaman/pages/tugas.html"},{id:"inv",title:"Struktur Investasi",desc:"Tata kelola & IC",url:"/halaman/pages/inv.html"},{id:"aset",title:"Katalog 183 Aset",desc:"Aset modal sendiri",url:"/halaman/pages/aset.html"},{id:"dokumen",title:"Dokumen & Arsip",desc:`Docs Hub (${h})`,url:"/halaman/pages/dokumen.html"},{id:"alur",title:"Alur Kerja",desc:"SLA & SOP lintas desk",url:"/halaman/pages/alur.html"},{id:"vendor",title:"Pihak Ketiga & Biaya",desc:"Vendor & PO",url:"/halaman/pages/vendor.html"},{id:"unduh",title:"Video & Unduh OS",desc:"YouTube & installer 9 OS",url:"/halaman/pages/unduh.html"}];return`
      <div class="ghos-kpis">
        <div class="ghos-kpi"><small>Modul Utama Ekosistem</small><strong>8 Layanan Terpadu</strong><span>Portal, Mobile, CopyHub, 2x DAO, SEO, Wrapper, 3101</span></div>
        <div class="ghos-kpi"><small>Sub-Halaman Operasional</small><strong>9 Halaman Khusus</strong><span>Ringkas, Org, Tugas, Inv, Aset, Dokumen, Alur, Vendor, Unduh</span></div>
        <div class="ghos-kpi"><small>Copy Hub · DAO · Tugas</small><strong>${a(n)} · ${d} · ${a(i)}</strong><span>Tersinkron ke Postgres &amp; ${a(o.integrations?.connectorsOn||12)} Konektor ON</span></div>
        <div class="ghos-kpi"><small>Arsip Dokumen · SEO Leads</small><strong>${a(h)} · ${a(c)}</strong><span>Google Docs, Notion &amp; Gmail Outbox aktif</span></div>
      </div>

      <div class="ghos-card">
        <div class="ghos-card-head">
          <h3>Seluruh Modul Ekosistem GIO910 (Klik "Muat Inline" untuk membuka di dalam Cockpit tanpa pindah halaman)</h3>
        </div>
        <div class="ghos-mod-grid">
          ${m.map(v=>`
            <div class="ghos-mod-card">
              <div>
                <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
                  <b style="color:#7dd3fc;font-size:13px">${a(v.title)}</b>
                  <span class="ghos-badge info">${a(v.badge)}</span>
                </div>
                <div style="font-size:11.5px;color:#9fb0d0;margin-top:4px">${a(v.desc)}</div>
              </div>
              <div style="display:flex;gap:6px;flex-wrap:wrap">
                ${v.actionFin?`<button type="button" class="ghos-btn prim" data-open-fin-tab="${a(v.actionFin)}">Buka Konsol 3101 ↗</button>
                       <button type="button" class="ghos-btn" data-ghos-goto="ledger_conn">Tab 7 Ringkas</button>`:`<button type="button" class="ghos-btn prim" data-mod-inline-url="${a(v.url)}" data-mod-inline-title="${a(v.title)}" data-mod-inline-id="${a(v.id)}">Muat Inline ▾</button>
                       <a class="ghos-btn" href="${a(v.url)}" target="_blank" rel="noopener noreferrer">Tab Baru ↗</a>`}
              </div>
            </div>
          `).join("")}
        </div>
      </div>

      <div class="ghos-card">
        <div class="ghos-card-head">
          <h3>9 Sub-Halaman Operasional (<code>pages/*.html</code>)</h3>
        </div>
        <div class="ghos-sub-grid">
          ${l.map(v=>`
            <div class="ghos-sub-card">
              <div>
                <b style="font-size:12.5px">${a(v.title)}</b>
                <div style="font-size:11px;color:#9fb0d0">${a(v.desc)}</div>
              </div>
              <div style="display:flex;gap:5px;flex-wrap:wrap">
                <button type="button" class="ghos-btn prim" style="padding:3px 8px;font-size:11px" data-mod-inline-url="${a(v.url)}" data-mod-inline-title="${a(v.title)}" data-mod-inline-id="${a(v.id)}">Muat Inline</button>
                <a class="ghos-btn" style="padding:3px 8px;font-size:11px" href="${a(v.url)}" target="_blank" rel="noopener noreferrer">↗</a>
              </div>
            </div>
          `).join("")}
        </div>
      </div>

      ${r.embedMod?`
            <div class="ghos-iframe-box" id="ghos-mod-iframe-box">
              <div class="ghos-iframe-bar">
                <strong style="font-size:13px;color:#7dd3fc">Pratinjau Inline Cockpit: ${a(r.embedMod.title)} (<code>${a(r.embedMod.url)}</code>)</strong>
                <div style="display:flex;gap:6px;flex-wrap:wrap">
                  <button type="button" class="ghos-btn" id="ghos-mod-iframe-reload">⟳ Muat Ulang</button>
                  <a class="ghos-btn prim" href="${a(r.embedMod.url)}" target="_blank" rel="noopener noreferrer">Buka Layar Penuh ↗</a>
                  <button type="button" class="ghos-btn warn" id="ghos-mod-iframe-close">Tutup ✕</button>
                </div>
              </div>
              <iframe id="ghos-mod-iframe" class="ghos-iframe" src="${a(r.embedMod.url)}" title="${a(r.embedMod.title)}" allow="geolocation; camera; clipboard-read; clipboard-write"></iframe>
            </div>
          `:""}
    `}function F(e){e.querySelectorAll("[data-ghos-login]").forEach(btn=>btn.addEventListener("click",openSsoLogin)),e.querySelector("#ghos-btn-sync-all")?.addEventListener("click",()=>{g()?.refresh(!0)}),e.querySelector("#ghos-btn-collapse")?.addEventListener("click",()=>{r.collapsed=!r.collapsed,f()}),e.querySelector("#ghos-jump-modules")?.addEventListener("click",async()=>{r.tab="modules",r.collapsed=!1,r.feedback=null,f(),g()&&!g().getStore().connectorsData&&(await g().loadExtendedDatasets(),f())}),e.querySelectorAll("[data-ghos-tab]").forEach(t=>{t.addEventListener("click",async()=>{r.tab=t.dataset.ghosTab,r.collapsed=!1,r.feedback=null,f(),r.tab!=="overview"&&g()&&!g().getStore().catalog.length&&(await g().loadExtendedDatasets(),f())})}),e.querySelector("#ghos-jump-office")?.addEventListener("click",()=>{document.getElementById("konten-utama")?.scrollIntoView({behavior:"smooth",block:"start"})});const o=async t=>{const n=(e.querySelector("#ghos-att-note")?.value||"").trim();if(!window.__KAI_SECURITY__||!window.__KAI_SECURITY__.openLayeredAttendanceModal){p(!1,"Modul keamanan absensi berlapis belum dimuat. Muat ulang halaman.");return}try{const m=await window.__KAI_SECURITY__.openLayeredAttendanceModal({kind:t,defaultNote:n,endpoint:"/api/attendance/checkin"}),l=e.querySelector("#ghos-att-note");l&&(l.value=""),m&&(m.absensi||m.record)&&window.__KAI_PUSH_ATTENDANCE_ROW__&&window.__KAI_PUSH_ATTENDANCE_ROW__(m.absensi||m.record),g()&&await g().refresh(!0),p(!0,m&&m.message||"Absensi berlapis terverifikasi ke Postgres.")}catch(m){m&&!/dibatalkan/i.test(String(m.message||""))&&p(!1,m.message||String(m))}};e.querySelector("#ghos-att-in")?.addEventListener("click",()=>o("in")),e.querySelector("#ghos-att-out")?.addEventListener("click",()=>o("out")),e.querySelector("#ghos-leave-submit")?.addEventListener("click",async()=>{const t=(e.querySelector("#ghos-leave-reason")?.value||"").trim(),s=e.querySelector("#ghos-leave-type")?.value||"Dinas Lapangan";try{await g().submitLeave({jenis:s,alasan:t}),p(!0,"Pengajuan izin/cuti dicatat ke Postgres.")}catch(n){p(!1,n.message)}}),e.querySelectorAll("[data-leave-approve]").forEach(t=>{t.addEventListener("click",async()=>{try{await g().decideLeave({id:t.dataset.leaveApprove,status:"Disetujui"}),p(!0,"Pengajuan izin/cuti disetujui & disinkronkan ke Denah.")}catch(s){p(!1,s.message)}})}),e.querySelector("#ghos-cat-grp")?.addEventListener("change",t=>{r.assetGroup=t.target.value,f()}),e.querySelector("#ghos-cat-q")?.addEventListener("input",t=>{r.assetQuery=t.target.value,f();const s=document.getElementById("ghos-cat-q");s&&(s.focus(),s.setSelectionRange(s.value.length,s.value.length))}),e.querySelector("#ghos-tx-submit")?.addEventListener("click",async()=>{const t=(e.querySelector("#ghos-tx-code")?.value||"").trim().toUpperCase(),s=e.querySelector("#ghos-tx-type")?.value||"Beli / Tambah Posisi",n=Number(e.querySelector("#ghos-tx-units")?.value||0),u=Number(e.querySelector("#ghos-tx-price")?.value||0),d=!!e.querySelector("#ghos-tx-gl")?.checked;try{const i=await g().createHoldingTx({asset_code:t,tx_type:s,units:n,price_idr:u,post_to_ledger:d});p(!0,i.message)}catch(i){p(!1,i.message)}}),e.querySelector("#ghos-run-all-agents")?.addEventListener("click",async()=>{try{const t=await g().runAgents("ALL",!1);p(!0,t.message)}catch(t){p(!1,t.message)}}),e.querySelectorAll("[data-run-agent]").forEach(t=>{t.addEventListener("click",async()=>{try{const s=await g().runAgents(t.dataset.runAgent,!1);p(!0,`${t.dataset.runAgent}: ${s.runs?.[0]?.summary||"Selesai"}`)}catch(s){p(!1,s.message)}})}),e.querySelector("#ghos-probe-chains")?.addEventListener("click",async()=>{try{const t=await g().probeChains();p(!0,t.message)}catch(t){p(!1,t.message)}}),e.querySelector("#ghos-sync-snapshot")?.addEventListener("click",async()=>{try{const t=await g().syncSnapshot("gio910gerai.eth");p(!0,`Snapshot GraphQL (${t.space}): ${t.remoteFound} proposal eksternal diperiksa (${t.latencyMs}ms).`)}catch(t){p(!1,t.message)}}),e.querySelectorAll("[data-dao-vote]").forEach(t=>{t.addEventListener("click",async()=>{try{await g().voteDao({proposal_code:t.dataset.daoCode,choice:t.dataset.daoVote}),p(!0,`Suara '${t.dataset.daoVote}' pada ${t.dataset.daoCode} tercatat ke Postgres.`)}catch(s){p(!1,s.message)}})}),e.querySelectorAll("[data-open-mod-inline]").forEach(t=>{t.addEventListener("click",()=>{const s=t.dataset.openModInline,n={daohybrid:{id:"daohybrid",title:"Hybrid DAO (gio910gerai.eth)",url:"/halaman/dao/hybrid/dao-hybrid-widget.html"},daofull:{id:"daofull",title:"Full DAO On-Chain",url:"/halaman/dao/full/dao-full-console.html"}};n[s]&&(r.embedMod=n[s],f(),setTimeout(()=>document.getElementById("ghos-mod-iframe-box")?.scrollIntoView({behavior:"smooth",block:"start"}),60))})}),e.querySelector("#ghos-connect-wallet")?.addEventListener("click",async()=>{if(!window.ethereum){p(!1,"Dompet EVM (MetaMask / Rabby / Brave Wallet) tidak terdeteksi di browser ini.");return}try{const t=await window.ethereum.request({method:"eth_requestAccounts"}),s=await window.ethereum.request({method:"eth_chainId"});r.walletAddress=t&&t[0]?t[0]:"",r.walletChainId=s?parseInt(s,16):null,p(!0,`Dompet terhubung: ${r.walletAddress} (Chain ID ${r.walletChainId}).`)}catch(t){p(!1,t.message)}}),e.querySelector("#ghos-sign-eip191")?.addEventListener("click",async()=>{if(!(!window.ethereum||!r.walletAddress))try{const t=`GIO910 Holding OS v4.0 Verifikasi Wallet
Address: ${r.walletAddress}
Time: ${new Date().toISOString()}`,s=await window.ethereum.request({method:"personal_sign",params:[t,r.walletAddress]});await g().verifyWalletAction({action_type:"eip191_wallet_verify",network_slug:"ethereum",signer_address:r.walletAddress,signature_hex:s,details:{chainId:r.walletChainId,message:t}}),p(!0,"Tanda tangan EIP-191 terverifikasi & tercatat permanen di Postgres.")}catch(t){p(!1,t.message)}}),e.querySelector("#ghos-bc-cfg-save")?.addEventListener("click",async()=>{const t=e.querySelector("#ghos-bc-slug")?.value||"ethereum",s=(e.querySelector("#ghos-bc-safe")?.value||"").trim(),n=(e.querySelector("#ghos-bc-gov")?.value||"").trim(),u={slug:t};s&&(u.safe_address=s),n&&(u.governor_contract=n);try{await g().saveChainConfig(u),p(!0,`Konfigurasi alamat kontrak ${t} diperbarui di Postgres.`)}catch(d){p(!1,d.message)}}),e.querySelector("#ghos-sync-market")?.addEventListener("click",async()=>{try{const t=await g().syncMarket();p(!0,t.message)}catch(t){p(!1,t.message)}}),e.querySelector("#ghos-wh-in-test")?.addEventListener("click",async()=>{const t=e.querySelector("#ghos-wh-in-prov")?.value||"gopay",s=Number(e.querySelector("#ghos-wh-in-amt")?.value||0);try{const n=await g().testInboundWebhook(t,{event:`${t}.settlement`,amount:s,note:`Callback verifikasi gateway ${t.toUpperCase()}`});p(!0,`Webhook inbound ${t} tercatat (${n.domainEffect}).`)}catch(n){p(!1,n.message)}}),e.querySelector("#ghos-wh-out-send")?.addEventListener("click",async()=>{const t=(e.querySelector("#ghos-wh-out-url")?.value||"").trim();try{const s=await g().dispatchWebhook({target_url:t,event_name:"holding.ping_v4"});p(!0,`Webhook outbound terkirim (HTTP ${s.delivery?.http_status||"—"} · ${s.delivery?.status}).`)}catch(s){p(!1,s.message)}}),e.querySelector("#ghos-crm-add")?.addEventListener("click",async()=>{const t=(e.querySelector("#ghos-crm-name")?.value||"").trim(),s=(e.querySelector("#ghos-crm-org")?.value||"").trim();try{await g().createCrm({nama:t,perusahaan:s}),p(!0,"Kontak CRM disimpan ke Postgres.")}catch(n){p(!1,n.message)}}),e.querySelector("#ghos-fac-add")?.addEventListener("click",async()=>{const t=(e.querySelector("#ghos-fac-loc")?.value||"").trim(),s=(e.querySelector("#ghos-fac-desc")?.value||"").trim();try{await g().createFacility({lokasi:t,keluhan:s}),p(!0,"Tiket fasilitas dikirim ke Postgres.")}catch(n){p(!1,n.message)}}),e.querySelector("#ghos-reg-save")?.addEventListener("click",async()=>{const t=(e.querySelector("#ghos-reg-id")?.value||"").trim(),s=(e.querySelector("#ghos-reg-st")?.value||"Terverifikasi").trim();if(!t){p(!1,"Isi Kode Item Register terlebih dahulu.");return}try{await g().saveRegister({item_id:t,register_type:"register",status:s,data:{updated_via:"holding_os_v4"}}),p(!0,`Register ${t} (${s}) tersimpan di Postgres.`)}catch(n){p(!1,n.message)}}),e.querySelector("#ghos-lc-open-fin")?.addEventListener("click",()=>{window.__KAI_OPEN_LIVE_FINANCE__?window.__KAI_OPEN_LIVE_FINANCE__("gl"):document.getElementById("kai-fin-fab")?.click()}),e.querySelector("#ghos-lc-open-conn")?.addEventListener("click",()=>{window.__KAI_OPEN_CONNECTORS_HUB__&&window.__KAI_OPEN_CONNECTORS_HUB__("connectors")}),e.querySelectorAll("[data-open-fin-tab]").forEach(t=>{t.addEventListener("click",()=>{window.__KAI_OPEN_LIVE_FINANCE__&&window.__KAI_OPEN_LIVE_FINANCE__(t.dataset.openFinTab)})}),e.querySelector("#ghos-lc-sync-sheets")?.addEventListener("click",async()=>{try{const t=await g().connectorAction({connector:"google_sheets",action:"sync_ledger",payload:{module:"gl"}});p(!0,t.message||"Neraca Saldo 3101 tersinkron ke Google Sheets.")}catch(t){p(!1,t.message)}}),e.querySelector("#ghos-jp-post")?.addEventListener("click",async()=>{const t=(e.querySelector("#ghos-jp-ref")?.value||"").trim(),s=(e.querySelector("#ghos-jp-ket")?.value||"").trim(),n=(e.querySelector("#ghos-jp-dr")?.value||"1101").trim(),u=(e.querySelector("#ghos-jp-cr")?.value||"4101").trim(),d=Number(e.querySelector("#ghos-jp-amt")?.value||0);try{const i=await g().postJournal({ref:t,keterangan:s,periode:"2026-11",lines:[{kode:n,debit:d,kredit:0},{kode:u,debit:0,kredit:d}]});p(!0,`Jurnal ${t} berhasil diposting via public.post() (ID #${i.journal_id}).`)}catch(i){p(!1,i.message)}}),e.querySelectorAll("[data-ghos-po-app]").forEach(t=>{t.addEventListener("click",async()=>{try{await g().approvePo(t.dataset.ghosPoApp),p(!0,"PO vendor disetujui & disinkronkan ke Postgres.")}catch(s){p(!1,s.message)}})}),e.querySelectorAll("[data-ghos-conn-ping]").forEach(t=>{t.addEventListener("click",async()=>{const s=t.dataset.ghosConnPing;try{const n=await g().connectorAction({connector:s,action:"sync_ping"});p(!n.paused,n.message||`Konektor ${s} disinkronkan.`)}catch(n){p(!1,n.message)}})}),e.querySelectorAll("[data-mod-inline-url]").forEach(t=>{t.addEventListener("click",()=>{r.embedMod={id:t.dataset.modInlineId,title:t.dataset.modInlineTitle,url:t.dataset.modInlineUrl},f(),setTimeout(()=>document.getElementById("ghos-mod-iframe-box")?.scrollIntoView({behavior:"smooth",block:"start"}),60)})}),e.querySelectorAll("[data-ghos-goto]").forEach(t=>{t.addEventListener("click",()=>{r.tab=t.dataset.ghosGoto,f()})}),e.querySelectorAll("[data-ghos-subtab]").forEach(t=>{t.addEventListener("click",async()=>{const s=t.dataset.ghosSubgroup;r[s]=t.dataset.ghosSubtab,r.embedMod=null,r.feedback=null,f(),g()&&!g().getStore().catalog.length&&(await g().loadExtendedDatasets(),f())})}),e.querySelectorAll("[data-portal-nav]").forEach(t=>{t.addEventListener("click",()=>{const s=t.dataset.portalNav,n=t.dataset.portalSub,u=t.dataset.portalSubgroup;u&&n&&(r[u]=n),typeof window.__kaiNavigateTo=="function"&&(window.__kaiNavigateTo(s),window.scrollTo({top:0,behavior:"smooth"}))})}),e.querySelector("#ghos-open-diag")?.addEventListener("click",()=>{window.__KAI_OPEN_DIAG_MODAL__&&window.__KAI_OPEN_DIAG_MODAL__()}),e.querySelector("#ghos-open-payroll")?.addEventListener("click",()=>{window.__KAI_OPEN_LIVE_FINANCE__&&window.__KAI_OPEN_LIVE_FINANCE__("payroll")}),e.querySelector("#ghos-fp-add")?.addEventListener("click",async()=>{const t=(e.querySelector("#ghos-fp-lawan")?.value||"").trim(),s=e.querySelector("#ghos-fp-jenis")?.value||"Keluaran",n=Number(e.querySelector("#ghos-fp-dpp")?.value||0);try{await g().createFaktur({lawan_transaksi:t,jenis:s,dasar_pengenaan:n}),p(!0,"e-Faktur PPN berhasil diterbitkan di Postgres.")}catch(u){p(!1,u.message)}}),e.querySelector("#ghos-rec-run")?.addEventListener("click",async()=>{const t=Number(e.querySelector("#ghos-rec-bank")?.value||0);try{const s=await g().runBankRecon({saldo_bank:t,periode:"2026-11"});p(!0,`Rekonsiliasi bank selesai (${s.reconciliation?.recon_code||"OK"}: ${s.reconciliation?.status||"Cocok"}).`)}catch(s){p(!1,s.message)}}),e.querySelector("#ghos-gl-slides")?.addEventListener("click",async()=>{try{const t=await g().connectorAction({connector:"google_slides",action:"sync_deck",payload:{}});p(!0,t.message||"KPI 3101 tersinkron ke Google Slides.")}catch(t){p(!1,t.message)}}),e.querySelector("#ghos-gl-docs")?.addEventListener("click",async()=>{try{const t=await g().connectorAction({connector:"google_docs",action:"create_memo",payload:{title:"Memo Closing 3101 — "+new Date().toISOString().slice(0,10),content:"Laporan Buku Besar 3101 terpadu dari Struktur Investasi GIO910."}});p(!0,t.message||"Memo Closing 3101 dibuat di Google Docs.")}catch(t){p(!1,t.message)}}),e.querySelector("#ghos-aud-drive")?.addEventListener("click",async()=>{try{const t=await g().api("POST","/api/workspace",{op:"backup.toDrive",payload:{}});p(!0,`Snapshot Postgres tersimpan (${t.data?.name||"Google Drive"}).`)}catch(t){p(!1,t.message)}}),e.querySelector("#ghos-pay-approve")?.addEventListener("click",async()=>{try{const t=await g().approvePayroll({periode:"2026-11"});p(!0,`Payroll 183 periode 2026-11 diperbarui -> ${t.status} (${t.count} personel).`)}catch(t){p(!1,t.message)}}),e.querySelector("#ghos-mod-iframe-close")?.addEventListener("click",()=>{r.embedMod=null,f()}),e.querySelector("#ghos-mod-iframe-reload")?.addEventListener("click",()=>{const t=document.getElementById("ghos-mod-iframe");t&&(t.src=t.src)})}function P(e,o,t){return`
      <div class="ghos-tabs" role="tablist">
        ${t.map(s=>`<button type="button" role="tab" aria-selected="${o===s.id}" class="ghos-tab ${o===s.id?"is-active":""}" data-ghos-subgroup="${a(e)}" data-ghos-subtab="${a(s.id)}">${a(s.label)}</button>`).join("")}
      </div>
    `}function I(){return r.embedMod?`
      <div class="ghos-iframe-box" id="ghos-mod-iframe-box" style="margin-top:12px">
        <div class="ghos-iframe-bar">
          <strong style="font-size:13px;color:#7dd3fc">${a(r.embedMod.title)} (<code>${a(r.embedMod.url)}</code>)</strong>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <button type="button" class="ghos-btn" id="ghos-mod-iframe-reload">⟳ Muat Ulang</button>
            <a class="ghos-btn prim" href="${a(r.embedMod.url)}" target="_blank" rel="noopener noreferrer">Buka Layar Penuh ↗</a>
            <button type="button" class="ghos-btn warn" id="ghos-mod-iframe-close">Tutup ✕</button>
          </div>
        </div>
        <iframe id="ghos-mod-iframe" class="ghos-iframe" src="${a(r.embedMod.url)}" title="${a(r.embedMod.title)}" allow="geolocation; camera; clipboard-read; clipboard-write"></iframe>
      </div>
    `:""}function z(e){const o=e.overview||{},t=o.holding&&o.holding.accounting3101||{},s=e.financeSummary,n=s&&s.totals||{},u=s&&s.coa||[],d=e.financeJournals||[],i=g()?g().getActiveToken():"",c=n.pendapatanOperasional!=null?n.pendapatanOperasional:t.pendapatan||0,h=n.bebanOperasional!=null?n.bebanOperasional:t.beban||0,m=n.ekuitas3101!=null?n.ekuitas3101:t.surplus||0,l=n.kas1101!=null?n.kas1101:t.kas1101||0,v=n.piutang1201!=null?n.piutang1201:0,$=n.totalDebit!=null?n.totalDebit===n.totalKredit:!0;return`
      <div class="ghos-kpis">
        <div class="ghos-kpi"><small>Pendapatan 2026-11 (4101..4104)</small><strong>${b(c)}</strong><span>OPEX (5101..5107): ${b(h)}</span></div>
        <div class="ghos-kpi"><small>Surplus → Ekuitas 3101</small><strong style="color:#34d399">${b(m)}</strong><span>${n.hasClosing3101!==!1?"✓ Closing 3101 Terposting":"Belum Closing"}</span></div>
        <div class="ghos-kpi"><small>Kas COA 1101 · Piutang 1201</small><strong>${b(l)}</strong><span>Piutang 1201: ${b(v)}</span></div>
        <div class="ghos-kpi"><small>Neraca Saldo Debit = Kredit</small><strong>${$?"SEIMBANG 100%":"SELISIH"}</strong><span>${n.totalDebit?b(n.totalDebit):"Periode: "+(s&&s.closedPeriods||["2026-11"]).join(", ")}</span></div>
      </div>

      <div class="ghos-card">
        <div class="ghos-card-head">
          <h3>Buku Besar 3101, Neraca Saldo COA &amp; Posting Jurnal GL</h3>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <button type="button" class="ghos-btn prim" id="ghos-lc-sync-sheets" ${i?"":"disabled"}>📊 Sync Neraca → Sheets</button>
            <button type="button" class="ghos-btn" id="ghos-gl-slides" ${i?"":"disabled"}>📽️ Sync KPI → Slides</button>
            <button type="button" class="ghos-btn" id="ghos-gl-docs" ${i?"":"disabled"}>📝 Memo Closing Docs</button>
          </div>
        </div>
        ${i?`
              <div class="ghos-form-row">
                <input id="ghos-jp-ref" class="ghos-inp" style="width:120px" placeholder="Ref (ADJ-11)" />
                <input id="ghos-jp-ket" class="ghos-inp" style="flex:1;min-width:160px" placeholder="Keterangan jurnal GL…" />
                <input id="ghos-jp-dr" class="ghos-inp" style="width:76px" value="1101" placeholder="Dr" />
                <input id="ghos-jp-cr" class="ghos-inp" style="width:76px" value="4101" placeholder="Cr" />
                <input id="ghos-jp-amt" class="ghos-inp" type="number" style="width:125px" placeholder="Nominal (Rp)" />
                <button type="button" class="ghos-btn prim" id="ghos-jp-post">+ Posting GL</button>
              </div>
              <div class="ghos-grid-2">
                <div class="ghos-tbl-wrap" style="max-height:270px">
                  <table class="ghos-tbl">
                    <thead><tr><th>Kode</th><th>Nama Akun COA</th><th>Debit</th><th>Kredit</th><th>Saldo</th></tr></thead>
                    <tbody>
                      ${u.filter(y=>y.debit||y.kredit).map(y=>`<tr><td><code>${a(y.kode)}</code></td><td>${a(y.nama)}</td><td>${b(y.debit)}</td><td>${b(y.kredit)}</td><td><b>${b(y.saldo)}</b></td></tr>`).join("")||'<tr><td colspan="5" style="color:#9fb0d0">Memuat Neraca Saldo COA…</td></tr>'}
                    </tbody>
                  </table>
                </div>
                <div class="ghos-tbl-wrap" style="max-height:270px">
                  <table class="ghos-tbl">
                    <thead><tr><th>Tanggal</th><th>Ref</th><th>Periode</th><th>Keterangan Jurnal GL</th></tr></thead>
                    <tbody>
                      ${d.slice(0,20).map(y=>`<tr><td>${a(y.tanggal)}</td><td><code>${a(y.ref)}</code></td><td>${a(y.periode)}</td><td>${a(y.keterangan)}</td></tr>`).join("")||'<tr><td colspan="4" style="color:#9fb0d0">Memuat Jurnal Umum…</td></tr>'}
                    </tbody>
                  </table>
                </div>
              </div>
            `:'<div class="ghos-collapse-note" style="color:#fbbf24">Ringkasan Buku Besar 3101 tampil secara publik. Masuk akun di Portal untuk melihat Neraca Saldo COA penuh dan memposting jurnal GL via <code>public.post()</code>.</div>'}
      </div>
    `}function V(e){const t=(e.financeSummary||{}).pajak||{},s=e.pajak||[],n=e.deposits||{},u=n.reconciliations||[],d=n.deposits||[],i=g()?g().getActiveToken():"";return`
      <div class="ghos-kpis">
        <div class="ghos-kpi"><small>DPP PPN Keluaran</small><strong>${b(t.dppKeluaran||0)}</strong></div>
        <div class="ghos-kpi"><small>PPN Keluaran (11%)</small><strong>${b(t.ppnKeluaran||0)}</strong></div>
        <div class="ghos-kpi"><small>PPN Masukan Dikreditkan</small><strong>${b(t.ppnMasukan||0)}</strong></div>
        <div class="ghos-kpi"><small>Kurang Bayar SPT Masa PPN</small><strong style="color:#fbbf24">${b(t.ppnKurangBayar||0)}</strong></div>
      </div>

      <div class="ghos-grid-2">
        <div class="ghos-card">
          <div class="ghos-card-head"><h3>e-Faktur PPN (Non-PKP 0% / PKP 11%) (${s.length})</h3></div>
          ${i?`
                <div class="ghos-form-row">
                  <input id="ghos-fp-lawan" class="ghos-inp" style="flex:1;min-width:150px" placeholder="Lawan Transaksi / Tenant…" />
                  <select id="ghos-fp-jenis" class="ghos-sel"><option value="Keluaran">Keluaran</option><option value="Masukan">Masukan</option></select>
                  <input id="ghos-fp-dpp" class="ghos-inp" type="number" style="width:120px" placeholder="DPP (Rp)" />
                  <button type="button" class="ghos-btn prim" id="ghos-fp-add">+ Terbitkan</button>
                </div>
                <div class="ghos-tbl-wrap" style="max-height:240px">
                  <table class="ghos-tbl">
                    <thead><tr><th>No. Faktur</th><th>Jenis</th><th>Lawan</th><th>PPN (0%/11%)</th><th>Status</th></tr></thead>
                    <tbody>
                      ${s.map(c=>`<tr><td><code>${a(c.nomor_faktur)}</code></td><td>${a(c.jenis)}</td><td>${a(c.lawan_transaksi)}</td><td>${b(c.ppn_nilai)}</td><td><span class="ghos-badge">${a(c.status)}</span></td></tr>`).join("")||'<tr><td colspan="5" style="color:#9fb0d0">Belum ada e-Faktur.</td></tr>'}
                    </tbody>
                  </table>
                </div>
              `:'<div class="ghos-collapse-note" style="color:#fbbf24">Masuk akun di Portal untuk menerbitkan atau mengekspor e-Faktur PPN.</div>'}
        </div>

        <div class="ghos-card">
          <div class="ghos-card-head"><h3>Deposit Tenant (COA 2101) &amp; Rekonsiliasi Bank</h3></div>
          ${i?`
                <div class="ghos-form-row">
                  <input id="ghos-rec-bank" class="ghos-inp" type="number" value="664204700" style="width:170px" placeholder="Saldo Rekening Bank" />
                  <button type="button" class="ghos-btn prim" id="ghos-rec-run">Jalankan Rekonsiliasi Bank</button>
                </div>
                <div class="ghos-tbl-wrap" style="max-height:240px">
                  <table class="ghos-tbl">
                    <thead><tr><th>Kode</th><th>Rekening / Tenant</th><th>Saldo / Nominal</th><th>Status</th></tr></thead>
                    <tbody>
                      ${u.map(c=>`<tr><td><code>${a(c.recon_code)}</code></td><td>${a(c.rekening)} (Buku ${b(c.saldo_buku)})</td><td>${b(c.saldo_bank)}</td><td><span class="ghos-badge">${a(c.status)}</span></td></tr>`).join("")}
                      ${d.map(c=>`<tr><td><code>${a(c.deposit_code)}</code></td><td>${a(c.tenant_name)} (${a(c.unit)})</td><td><b>${b(c.amount)}</b></td><td><span class="ghos-badge info">${a(c.status)}</span></td></tr>`).join("")}
                    </tbody>
                  </table>
                </div>
              `:'<div class="ghos-collapse-note" style="color:#fbbf24">Masuk akun di Portal untuk menjalankan rekonsiliasi bank &amp; melihat deposit 2101.</div>'}
        </div>
      </div>
    `}function W(e){const o=e.auditVerify||{},t=e.copyhubOrders||{},s=g()?g().getActiveToken():"";return`
      <div class="ghos-kpis">
        <div class="ghos-kpi"><small>Integritas Rantai Audit SHA-256</small><strong style="color:${o.ok!==!1?"#34d399":"#fbbf24"}">${o.rows?o.ok?"UTUH 100%":"PERIKSA":"AKTIF"}</strong><span>${o.rows||0} entri · putus: ${o.broken??0}</span></div>
        <div class="ghos-kpi"><small>Order Copy Hub (MEMBER30)</small><strong>${(t.orders||[]).length} Order</strong><span>Member aktif: ${(t.memberships||[]).length}</span></div>
        <div class="ghos-kpi"><small>Cadangan Terjadwal</small><strong>Supabase + Drive</strong><span>Snapshot real-time siap unduh</span></div>
      </div>
      <div class="ghos-card">
        <div class="ghos-card-head">
          <h3>Kontrol Audit SHA-256 &amp; Konsol Finansial Lengkap</h3>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <button type="button" class="ghos-btn prim" id="ghos-aud-drive" ${s?"":"disabled"}>☁️ Backup Snapshot → Google Drive</button>
            <button type="button" class="ghos-btn" id="ghos-lc-open-fin">📊 Buka Analis AI &amp; RBAC Detail</button>
          </div>
        </div>
        <div style="font-size:12px;color:#9fb0d0">Seluruh posting Buku Besar 3101, perubahan posisi 183 aset, absensi geofence, dan persetujuan PO (&gt;Rp100 jt 4-Eyes Control) tercatat berantai dengan hash SHA-256 pada <code>public.audit_logs</code>.</div>
      </div>
    `}function U(e){const o=e.overview||{},t=e.connectorsData||{},s=t.connectors||o.integrations&&o.integrations.connectors||[],n=t.resources||[],u=t.summary||{on:o.integrations?.connectorsOn||12,off:o.integrations?.connectorsOff??1,total:s.length||13},d=e.procurement||[],i=g()?g().getActiveToken():"";return`
      <div class="ghos-grid-2">
        <div class="ghos-card">
          <div class="ghos-card-head">
            <h3>Procurement PO Vendor &amp; Persetujuan 4-Eyes (&gt;Rp100 jt)</h3>
            <span class="ghos-badge">${d.length} PO</span>
          </div>
          ${i?`<div class="ghos-tbl-wrap" style="max-height:280px"><table class="ghos-tbl"><thead><tr><th>No. PO</th><th>Vendor &amp; Kategori</th><th>Nilai</th><th>Status</th></tr></thead><tbody>
                  ${d.map(c=>`<tr><td><code>${a(c.po_number)}</code></td><td><b>${a(c.vendor)}</b><br><small style="color:#9fb0d0">${a(c.kategori)}</small></td><td>${b(c.nilai)}</td><td>${c.status==="Diajukan"?`<button type="button" class="ghos-btn ok" style="padding:2px 8px;font-size:11px" data-ghos-po-app="${a(c.id)}">Setujui PO</button>`:`<span class="ghos-badge">${a(c.status)}</span>`}</td></tr>`).join("")||'<tr><td colspan="4" style="color:#9fb0d0">Belum ada PO vendor.</td></tr>'}
                </tbody></table></div>`:'<div class="ghos-collapse-note" style="color:#fbbf24">Masuk akun di Portal untuk melihat &amp; menyetujui PO Vendor (&gt;Rp100 jt 4-Eyes Control).</div>'}
        </div>
        <div class="ghos-card">
          <div class="ghos-card-head">
            <h3>13 Konektor Ekosistem (${u.on} ON · ${u.off} OFF di Arena)</h3>
            <button type="button" class="ghos-btn prim" id="ghos-lc-open-conn">⚡ Hub Konektor Full</button>
          </div>
          <div class="ghos-conn-grid" style="max-height:280px;overflow-y:auto;padding-right:2px">
            ${s.map(c=>{const h=c.arena_status==="on",m=n.filter(l=>l.connector_slug===c.slug).length;return`
                  <div class="ghos-conn-card ${h?"":"is-off"}">
                    <div>
                      <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
                        <b style="font-size:12.5px">${a(c.name)}</b>
                        <span class="ghos-badge ${h?"":"warn"}">${h?"● ON":"○ OFF"}</span>
                      </div>
                      <div style="font-size:11px;color:#9fb0d0;margin-top:3px">${a(c.category)} · ${m} item</div>
                    </div>
                    <div style="display:flex;gap:6px;flex-wrap:wrap">
                      <button type="button" class="ghos-btn ${h?"prim":""}" style="padding:3px 9px;font-size:11px" data-ghos-conn-ping="${a(c.slug)}">${h?"Ping Sync":"Uji Standby"}</button>
                      ${c.external_url?`<a class="ghos-btn" style="padding:3px 9px;font-size:11px" href="${a(c.external_url)}" target="_blank" rel="noopener noreferrer">Buka ↗</a>`:""}
                    </div>
                  </div>
                `}).join("")||'<div style="color:#9fb0d0">Memuat status 13 konektor…</div>'}
          </div>
        </div>
      </div>
    `}function J(e){const o=e.overview||{},t=o.realtimeEvents||[],s=o.sdm||{},attList=(e.attendance&&e.attendance.length?e.attendance:s.attendanceList||[]),todayStr=e.wibDate||o.wibDate||new Date().toLocaleDateString("sv-SE",{timeZone:"Asia/Jakarta"}),todayIn=attList.filter(x=>String(x.att_date||"")===todayStr&&x.kind!=="out"),inOffCount=todayIn.filter(x=>!(x.outside_office||String(x.location_code||"").toUpperCase()==="LOC-REMOTE"||/luar kantor|remote|wfh|dinas|lapangan/i.test(String(x.location||"")+" "+String(x.work_mode||"")))).length,outOffList=todayIn.filter(x=>x.outside_office||String(x.location_code||"").toUpperCase()==="LOC-REMOTE"||/luar kantor|remote|wfh|dinas|lapangan/i.test(String(x.location||"")+" "+String(x.work_mode||""))),absentCount=Math.max(0,(s.totalPersonnel||183)-inOffCount-outOffList.length);return`
      <div class="ghos-card">
        <div class="ghos-card-head">
          <h3>Status Realtime Holding OS · Kehadiran &amp; Peristiwa CDC (${e.subscribedTables||36} Tabel)</h3>
          <span class="ghos-badge">🏢 Di Kantor Virtual: ${inOffCount}</span> <span class="ghos-badge warn">📍 Luar Kantor (Tab Lokasi): ${outOffList.length}</span> <span class="ghos-badge info">🚫 Tdk Masuk/Izin: ${absentCount}</span>
        </div>
        <div style="font-size:11.5px;color:#9fb0d0;margin-bottom:8px">
          <b>Kantor Virtual mewakili absensi riil di kantor:</b> Hanya personel yang absen Biometrik e-KYC (Muka KTP/KIA/Paspor + Suara/OTP+ZIP + Maps) di dalam geofence kantor yang tampil di Denah 4 Lantai. Personel di luar kantor tidak tampil di denah dan dipantau pada <b>Tab Lokasi (Luar Kantor)</b>, sedangkan izin/belum absen pada <b>Tab Tidak Masuk</b>.
        </div>
        <div class="ghos-feed-list" style="max-height:140px">
          ${t.slice(0,6).map(n=>`
            <div class="ghos-feed-item">
              <div><span class="ghos-badge ${n.severity==="warning"?"warn":"info"}">${a(n.channel)}</span> <b style="margin-left:5px">${a(n.title)}</b>${n.summary?` <span style="color:#9fb0d0">— ${a(n.summary)}</span>`:""}</div>
              <div style="color:#7dd3fc;font-size:10.5px;white-space:nowrap">${a(String(n.created_at||"").slice(11,19))}</div>
            </div>
          `).join("")||'<div style="color:#9fb0d0;font-size:12px">Terhubung ke Postgres Realtime WebSocket.</div>'}
        </div>
      </div>
    `}function Q(e,o){if(!hasAuth()){if(r.collapsed)return{tabsHtml:"",bodyHtml:""};if(e==="kantor")return{tabsHtml:"",bodyHtml:`
      <div class="ghos-card">
        <div class="ghos-card-head">
          <h3>GIO910 Holding OS · Mode Publik Zero-Trust (4 Lantai · 42 Ruang · 213 Meja)</h3>
          <span class="ghos-badge info">128/128 FORCE RLS Aktif</span>
        </div>
        <div style="font-size:12px;color:#cbd5e1;line-height:1.6;margin-bottom:10px">
          Denah arsitektur 4 lantai, 7 entitas hukum, 51 COA PSAK 65/71, dan katalog 160 kategori aset tersedia untuk tinjauan publik. Data kehadiran SDM, pengajuan izin/cuti, aliran peristiwa CDC realtime, alur kerja 30 Agent AI, dan konsol keuangan internal terkunci hingga verifikasi Biometrik e-KYC (Muka KTP/KIA/Paspor + Suara + Maps atau Muka + OTP + ZIP Terenkripsi + Maps).
        </div>
        <button type="button" class="ghos-btn prim" data-ghos-login="1">🛡️ Verifikasi Biometrik e-KYC (Muka KTP · Suara / OTP+ZIP · Maps)</button>
      </div>
    `};if(e==="ringkas")return{tabsHtml:"",bodyHtml:`
      <div class="ghos-kpi-grid" style="margin-bottom:12px">
        <div class="ghos-kpi"><div class="ghos-kpi-lbl">Entitas Hukum</div><div class="ghos-kpi-val">7 Entitas</div><div class="ghos-kpi-sub">Holding + 6 Anak Usaha</div></div>
        <div class="ghos-kpi"><div class="ghos-kpi-lbl">Katalog Aset</div><div class="ghos-kpi-val">160 Kategori</div><div class="ghos-kpi-sub">14 Kelas · Non-Pialang</div></div>
        <div class="ghos-kpi"><div class="ghos-kpi-lbl">Standar Akuntansi</div><div class="ghos-kpi-val">51 COA</div><div class="ghos-kpi-sub">PSAK 65/71 · Non-PKP</div></div>
        <div class="ghos-kpi"><div class="ghos-kpi-lbl">Keamanan Data</div><div class="ghos-kpi-val">128/128 FORCE RLS</div><div class="ghos-kpi-sub">Biometrik e-KYC · KTP/KIA/Paspor</div></div>
      </div>
      ${lockCard("Absensi Berlapis Anti-Curang, Pengajuan Izin/Cuti SDM & Aliran Peristiwa Realtime (CDC)","Pencatatan kehadiran biometrik/geofence, form pengajuan & persetujuan izin/cuti SDM, metrik keuangan internal (NAV, Kas 1101, Surplus 3101, Pipeline), serta aliran peristiwa Postgres CDC bersifat rahasia internal. Wajib verifikasi Muka (cocok KTP/KIA/Paspor) + Suara + Maps ATAU Muka + OTP + ZIP Terenkripsi + Maps.","Privasi SDM & Keuangan")}
    `};if(e==="org")return{tabsHtml:"",bodyHtml:lockCard("Absensi SDM, Pengajuan Izin/Cuti & Konsol Penggajian (Akun 5101)","Data absensi harian, pengajuan izin/cuti SDM, serta konsol penggajian 183 personel terkunci untuk publik. Verifikasi Muka (KTP/KIA/Paspor) + Suara/OTP+ZIP + Maps untuk membuka fitur SDM & Payroll.","HR & Payroll Terkunci")};if(e==="alur")return{tabsHtml:"",bodyHtml:lockCard("Alur Kerja · Orkestrasi 30 Agent AI Live Postgres & 20 Gateway Webhook","Orkestrasi 30 Agent AI kuantitatif (AG-01 s.d. AG-18), eksekusi workflow otomatis, 20 gateway integrasi pihak ketiga, dan webhook HMAC-SHA256 hanya dapat diakses oleh pengguna internal terautentikasi.","Alur Kerja Terkunci")};if(e==="tugas")return{tabsHtml:"",bodyHtml:lockCard("Pembagian Tugas, CRM Mitra & Tiket Fasilitas Kantor","Data CRM mitra/investor, tiket pemeliharaan fasilitas, dan distribusi tugas internal hanya tersedia setelah verifikasi Biometrik e-KYC (KTP/KIA/Paspor + Suara/OTP+ZIP + Maps).","Operasional Terkunci")};if(e==="inv")return{tabsHtml:"",bodyHtml:lockCard("Struktur Investasi, Buku Besar 3101, e-Faktur, Web3 & Jejak Audit","Buku Besar 3101, jurnal GL, e-Faktur, deposit 2101, konsol Web3/DAO, dan jejak audit SHA-256 terkunci untuk publik.","Keuangan & Audit")};if(e==="aset")return{tabsHtml:"",bodyHtml:lockCard("Portofolio Modal Sendiri, Deal Pipeline & Riwayat Order Copy Hub","Posisi mark-to-market, eksekusi transaksi IC Gate, deal pipeline, dan order internal terkunci. Katalog publik 160 kategori aset tetap dapat dijelajahi di atas.","Portofolio Terkunci")};if(e==="dokumen")return{tabsHtml:"",bodyHtml:lockCard("Register Kepatuhan & Sinkronisasi Arsip Internal","Register kepatuhan regulasi dan sinkronisasi arsip Postgres hanya tersedia bagi pengguna internal terautentikasi.","Kepatuhan Terkunci")};if(e==="vendor")return{tabsHtml:"",bodyHtml:lockCard("Pihak Ketiga, 13 Konektor Ekosistem, PO Vendor & Leads Internal","Status konektor aktif, procurement PO vendor, dan leads internal hanya tersedia setelah verifikasi Biometrik e-KYC (KTP/KIA/Paspor + Suara/OTP+ZIP + Maps).","Konektor & Vendor")};if(e==="unduh")return{tabsHtml:"",bodyHtml:`
      <div class="ghos-card">
        <div class="ghos-card-head">
          <h3>Pusat Ekosistem &amp; Portal Mobile GIO910</h3>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <a class="ghos-btn" href="/halaman/gas-mobile/Index.html">Mobile Portal ↗</a>
            <a class="ghos-btn" href="/halaman/ekosistem/ekosistem.html" target="_blank" rel="noopener noreferrer">Pusat Ekosistem ↗</a>
            <button type="button" class="ghos-btn prim" data-ghos-login="1">🛡️ Masuk Biometrik</button>
          </div>
        </div>
        <div style="font-size:12px;color:#9fb0d0">Mode Publik Zero-Trust aktif (128/128 FORCE RLS). Verifikasi Biometrik e-KYC (KTP/KIA/Paspor) untuk diagnostik sistem &amp; koneksi Realtime CDC.</div>
      </div>
    `};return{tabsHtml:"",bodyHtml:lockCard("GIO910 Holding OS · Akses Internal Terkunci","Verifikasi Biometrik e-KYC (Muka KTP/KIA/Paspor + Suara + Maps atau Muka + OTP + ZIP Terenkripsi + Maps) untuk mengakses dashboard operasional, absensi berlapis, pengajuan izin/cuti, alur kerja 30 Agent AI, dan konsol keuangan.","Biometrik e-KYC")}}if(e==="kantor")return{tabsHtml:"",bodyHtml:r.collapsed?"":J(o)};if(e==="ringkas")return{tabsHtml:"",bodyHtml:r.collapsed?"":E(o)};if(e==="org"){const s=o.overview||{},n=o.payroll||{},u=n.totals||{},d=n.rows||[],i=u.headcount||(s.sdm?s.sdm.totalPersonnel:259),c=g()?g().getActiveToken():"",h=E(o),m=`
        <div class="ghos-card" style="margin-top:12px">
          <div class="ghos-card-head">
            <h3>Penggajian SDM Terpadu (${i} Personel · Akun 5101)</h3>
            <div style="display:flex;gap:6px;flex-wrap:wrap">
              ${c?'<button type="button" class="ghos-btn prim" id="ghos-pay-approve">✓ Finalisasi Payroll 2026-11</button>':""}
              <button type="button" class="ghos-btn" id="ghos-open-payroll">📊 Konsol Payroll Lengkap</button>
            </div>
          </div>
          ${d.length?`<div class="ghos-tbl-wrap" style="max-height:220px"><table class="ghos-tbl"><thead><tr><th>Kode</th><th>Nama</th><th>Entitas</th><th>Take-Home Pay</th><th>Status</th></tr></thead><tbody>
                  ${d.slice(0,25).map(l=>`<tr><td><code>${a(l.user_code)}</code></td><td>${a(l.nama)}</td><td>${a(l.entitas)}</td><td><b>${b(l.take_home_pay)}</b></td><td><span class="ghos-badge">${a(l.status)}</span></td></tr>`).join("")}
                </tbody></table></div>`:`<div style="font-size:12px;color:#9fb0d0">Rekonsiliasi gaji pokok, BPJS, &amp; PPh 21 dari Postgres <code>public.hr_payroll</code> (${i} personel). Masuk akun untuk rincian per personel.</div>`}
        </div>
      `;return{tabsHtml:"",bodyHtml:r.collapsed?"":h+m}}if(e==="tugas"){const n=(o.overview||{}).operations||{},u=o.crm.length?o.crm:n.crmContacts||[],d=o.facility.length?o.facility:n.facilityTickets||[],i=g()?g().getActiveToken():"",c=`
        <div class="ghos-grid-2">
          <div class="ghos-card">
            <div class="ghos-card-head"><h3>CRM Mitra &amp; Investor (${u.length})</h3></div>
            <div class="ghos-form-row">
              <input id="ghos-crm-name" class="ghos-inp" style="flex:1" placeholder="Nama PIC…" />
              <input id="ghos-crm-org" class="ghos-inp" style="flex:1" placeholder="Perusahaan…" />
              <button type="button" class="ghos-btn prim" id="ghos-crm-add" ${i?"":"disabled"}>+ Simpan CRM</button>
            </div>
            <div class="ghos-tbl-wrap" style="max-height:220px"><table class="ghos-tbl"><thead><tr><th>Perusahaan</th><th>Kategori</th><th>Entitas</th><th>Status</th></tr></thead><tbody>
              ${u.map(h=>`<tr><td><b>${a(h.perusahaan)}</b>${h.nama?`<br><small style="color:#9fb0d0">${a(h.nama)}</small>`:""}</td><td>${a(h.kategori)}</td><td>${a(h.entitas)}</td><td><span class="ghos-badge">${a(h.status)}</span></td></tr>`).join("")}
            </tbody></table></div>
          </div>
          <div class="ghos-card">
            <div class="ghos-card-head"><h3>Tiket Fasilitas Kantor (${d.length})</h3></div>
            <div class="ghos-form-row">
              <input id="ghos-fac-loc" class="ghos-inp" style="width:135px" placeholder="Lokasi" />
              <input id="ghos-fac-desc" class="ghos-inp" style="flex:1" placeholder="Keluhan / pemeliharaan…" />
              <button type="button" class="ghos-btn prim" id="ghos-fac-add" ${i?"":"disabled"}>+ Buat Tiket</button>
            </div>
            <div class="ghos-tbl-wrap" style="max-height:220px"><table class="ghos-tbl"><thead><tr><th>Lokasi</th><th>Keluhan</th><th>Prioritas</th><th>Status</th></tr></thead><tbody>
              ${d.map(h=>`<tr><td><b>${a(h.lokasi)}</b></td><td>${a(h.keluhan)}</td><td><span class="ghos-badge ${h.prioritas==="Tinggi"?"warn":""}">${a(h.prioritas)}</span></td><td><span class="ghos-badge info">${a(h.status)}</span></td></tr>`).join("")}
            </tbody></table></div>
          </div>
        </div>
      `;return{tabsHtml:"",bodyHtml:r.collapsed?"":c}}if(e==="inv"){const s=P("invTab",r.invTab,[{id:"gl",label:"1 · Buku Besar 3101 & Jurnal GL"},{id:"pajak_dep",label:"2 · e-Faktur PPN, Deposit 2101 & Rekon Bank"},{id:"web3",label:"3 · Web3 16-Chain & Konsol DAO"},{id:"audit",label:"4 · Jejak Audit SHA-256 & RBAC"}]);return r.collapsed?{tabsHtml:s,bodyHtml:""}:r.invTab==="pajak_dep"?{tabsHtml:s,bodyHtml:V(o)}:r.invTab==="web3"?{tabsHtml:s,bodyHtml:D(o)+I()}:r.invTab==="audit"?{tabsHtml:s,bodyHtml:W(o)}:{tabsHtml:s,bodyHtml:z(o)}}if(e==="aset"){const s=P("asetTab",r.asetTab,[{id:"portfolio",label:"1 · Portofolio Modal Sendiri & Katalog 183 Aset Live"},{id:"copyhub",label:"2 · Aset Digital, Copy Hub 5 Mode & Wrapper Web3"}]);if(r.collapsed)return{tabsHtml:s,bodyHtml:""};if(r.asetTab==="copyhub"){const d=`
          <div class="ghos-card">
            <div class="ghos-card-head">
              <h3>Copy Hub · 5 Mode Domain &amp; Membership (<code>MEMBER30</code>)</h3>
              <div style="display:flex;gap:6px;flex-wrap:wrap">
                <button type="button" class="ghos-btn prim" data-mod-inline-url="/halaman/copy-hub/copy-hub.html" data-mod-inline-title="Copy Hub · 5 Mode" data-mod-inline-id="copyhub">Buka Copy Hub Inline ▾</button>
                <a class="ghos-btn" href="/halaman/wrappers/opsi1/index.html" target="_blank" rel="noopener noreferrer">Wrapper Web3 ↗</a>
                <a class="ghos-btn" href="/halaman/copy-hub/copy-hub.html" target="_blank" rel="noopener noreferrer">Tab Baru ↗</a>
              </div>
            </div>
            <div class="ghos-tbl-wrap" style="max-height:200px">
              <table class="ghos-tbl"><thead><tr><th>Kode Order</th><th>Paket</th><th>Final</th><th>Status</th></tr></thead><tbody>
                ${((o.copyhubOrders||{}).orders||[]).slice(0,12).map(i=>`<tr><td><code>${a(i.order_code)}</code></td><td>${a(i.pkg_title)}</td><td><b>${b(i.price_final)}</b></td><td><span class="ghos-badge">${a(i.status)}</span></td></tr>`).join("")||'<tr><td colspan="4" style="color:#9fb0d0">Klik "Buka Copy Hub Inline" atau masuk akun untuk riwayat order lengkap.</td></tr>'}
              </tbody></table>
            </div>
          </div>
          ${I()}
        `;return{tabsHtml:s,bodyHtml:d}}return{tabsHtml:s,bodyHtml:O(o)}}if(e==="dokumen"){const n=(o.overview||{}).operations||{},u=o.registers.length?o.registers:n.complianceRegisters||[],d=g()?g().getActiveToken():"",i=`
        <div class="ghos-card">
          <div class="ghos-card-head">
            <h3>Register Kepatuhan &amp; Sinkronisasi Arsip (${u.length})</h3>
            <div class="ghos-form-row" style="margin:0">
              <input id="ghos-reg-id" class="ghos-inp" style="width:140px" placeholder="Kode Item (REG-...)" />
              <input id="ghos-reg-st" class="ghos-inp" style="width:140px" value="Terverifikasi" placeholder="Status" />
              <button type="button" class="ghos-btn prim" id="ghos-reg-save" ${d?"":"disabled"}>Simpan Register</button>
            </div>
          </div>
          <div class="ghos-tbl-wrap" style="max-height:220px"><table class="ghos-tbl"><thead><tr><th>Kode Item</th><th>Tipe</th><th>Status</th><th>Diperbarui</th></tr></thead><tbody>
            ${u.slice(0,40).map(c=>`<tr><td><b>${a(c.item_id)}</b></td><td><span class="ghos-badge info">${a(c.register_type||"register")}</span></td><td><span class="ghos-badge">${a(c.status)}</span></td><td style="color:#9fb0d0">${a(String(c.updated_at||"").slice(0,19).replace("T"," "))}</td></tr>`).join("")||'<tr><td colspan="4" style="color:#9fb0d0">Belum ada register kepatuhan tercatat.</td></tr>'}
          </tbody></table></div>
        </div>
      `;return{tabsHtml:"",bodyHtml:r.collapsed?"":i}}if(e==="alur"){const s=P("alurTab",r.alurTab,[{id:"agents",label:"1 · Orkestrasi 30 Agent AI Live Postgres"},{id:"gateways",label:"2 · 20 Gateway Eksternal & Webhook HMAC-SHA256"}]);return r.collapsed?{tabsHtml:s,bodyHtml:""}:{tabsHtml:s,bodyHtml:r.alurTab==="gateways"?K(o):M(o)}}if(e==="vendor"){const s=o.overview||{},n=o.connectorsData||{},u=n.connectors||s.integrations&&s.integrations.connectors||[],d=n.summary||{on:s.integrations?.connectorsOn||12,off:s.integrations?.connectorsOff??1,total:u.length||13},i=P("vendorTab",r.vendorTab,[{id:"connectors",label:`1 · ${d.total||13} Konektor Ekosistem (${d.on} ON / ${d.off} OFF) & PO Vendor`},{id:"seo",label:"2 · Widget SEO, IG Reel & Freename Leads"}]);if(r.collapsed)return{tabsHtml:i,bodyHtml:""};if(r.vendorTab==="seo"){const c=o.seoLeads||[],h=`
          <div class="ghos-card">
            <div class="ghos-card-head">
              <h3>Widget SEO · IG Reel, Freename &amp; Leads Kontak (${c.length})</h3>
              <div style="display:flex;gap:6px;flex-wrap:wrap">
                <button type="button" class="ghos-btn prim" data-mod-inline-url="/halaman/seo/widget-ig-freename-kontak.html" data-mod-inline-title="Widget SEO, IG & Freename" data-mod-inline-id="seo">Buka Widget SEO Inline ▾</button>
                <a class="ghos-btn" href="/halaman/seo/widget-ig-freename-kontak.html" target="_blank" rel="noopener noreferrer">Tab Baru ↗</a>
              </div>
            </div>
            <div class="ghos-tbl-wrap" style="max-height:200px"><table class="ghos-tbl"><thead><tr><th>Nama</th><th>Email</th><th>Topik / TLD</th><th>Waktu</th></tr></thead><tbody>
              ${c.slice(0,15).map(m=>`<tr><td><b>${a(m.nama||m.name||"-")}</b></td><td>${a(m.email||"-")}</td><td>${a(m.topik||m.domain||m.pesan||"-")}</td><td style="color:#9fb0d0">${a(String(m.created_at||"").slice(0,16))}</td></tr>`).join("")||'<tr><td colspan="4" style="color:#9fb0d0">Klik "Buka Widget SEO Inline" untuk formulir Freename &amp; leads kontak live.</td></tr>'}
            </tbody></table></div>
          </div>
          ${I()}
        `;return{tabsHtml:i,bodyHtml:h}}return{tabsHtml:i,bodyHtml:U(o)}}if(e==="unduh"){const s=`
        <div class="ghos-card">
          <div class="ghos-card-head">
            <h3>Diagnostik Backend Supabase Live &amp; Tampilan Seluler / Ekosistem</h3>
            <div style="display:flex;gap:6px;flex-wrap:wrap">
              <button type="button" class="ghos-btn prim" id="ghos-open-diag">🩺 Uji &amp; Diagnostik Supabase</button>
              <a class="ghos-btn" href="/halaman/gas-mobile/Index.html">Mobile Portal ↗</a>
              <a class="ghos-btn" href="/halaman/ekosistem/ekosistem.html" target="_blank" rel="noopener noreferrer">Pusat Ekosistem ↗</a>
            </div>
          </div>
          <div style="font-size:12px;color:#9fb0d0">
            WebSocket Realtime: <b style="color:#6ee7b7">${a(o.wsStatus)}</b> (${o.subscribedTables||36} tabel CDC) · Sinkron terakhir: ${a(o.lastSyncAt||"—")}
          </div>
        </div>
      `;return{tabsHtml:"",bodyHtml:r.collapsed?"":s}}let t="";return r.collapsed||(r.tab==="overview"?t=E(o):r.tab==="holding"?t=O(o):r.tab==="agents"?t=M(o):r.tab==="web3"?t=D(o):r.tab==="integrations"?t=K(o):r.tab==="ops"?t=R(o):r.tab==="ledger_conn"?t=q(o):r.tab==="modules"&&(t=G(o))),{tabsHtml:H(o),bodyHtml:t}}function f(){const e=N();if(!e||!g())return;const o=g().getStore(),t=A(),{tabsHtml:s,bodyHtml:n}=Q(t,o);e.innerHTML=`
      <div class="ghos-shell">
        ${B(o)}
        ${s}
        ${r.collapsed?"":`<div class="ghos-body">
                ${r.feedback?`<div class="ghos-banner-msg ${r.feedback.ok?"":"is-err"}">${a(r.feedback.text)}</div>`:""}
                ${o.error?`<div class="ghos-banner-msg is-err">${a(o.error)}</div>`:""}
                ${n}
              </div>`}
      </div>
    `,F(e)}window.addEventListener("kai-session-change",()=>setTimeout(f,30)),window.addEventListener("kai-auth-changed",()=>setTimeout(f,30)),window.addEventListener("kai-nav-change",async()=>{r.embedMod=null,r.feedback=null,g()&&!g().getStore().catalog.length&&g().loadExtendedDatasets().catch(()=>{}),setTimeout(f,30)}),window.addEventListener("kai-nav-go",async e=>{const o=e&&e.detail||{};o.page==="inv"&&(r.invTab=o.sub||"gl"),o.page==="aset"&&(r.asetTab=o.sub||"portfolio"),o.page==="alur"&&(r.alurTab=o.sub||"agents"),o.page==="vendor"&&(r.vendorTab=o.sub||"connectors"),o.page&&typeof window.__kaiNavigateTo=="function"&&(window.__kaiNavigateTo(o.page),window.scrollTo({top:0,behavior:"smooth"})),g()&&!g().getStore().catalog.length&&await g().loadExtendedDatasets().catch(()=>{}),setTimeout(f,40)}),window.addEventListener("gio-realtime-update",e=>{const o=e&&e.detail?e.detail.kind:"";if(o==="loading"){const s=document.getElementById("ghos-btn-sync-all");s&&(s.textContent="Menyinkronkan…");return}const t=document.activeElement;t&&t.closest&&t.closest("#gio-holding-os-mount")&&(t.tagName==="INPUT"||t.tagName==="TEXTAREA"||t.tagName==="SELECT")||r.embedMod&&o!=="extended"||f()});function j(){const e=document.getElementById("root")||document.body;new MutationObserver(()=>{const t=document.getElementById("konten-utama"),n=A()==="kantor"?document.getElementById("gio-holding-os-slot"):document.getElementById("gio-holding-os-slot-page"),u=document.getElementById("gio-holding-os-mount");t&&(!u||n&&u.parentElement!==n)&&f()}).observe(e,{childList:!0,subtree:!0}),f()}document.readyState==="loading"?document.addEventListener("DOMContentLoaded",j):j()})();
