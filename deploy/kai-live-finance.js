(()=>{"use strict";if(window.self!==window.top||window.__KAI_LIVE_FINANCE_MOUNTED__)return;window.__KAI_LIVE_FINANCE_MOUNTED__=!0;const x=String(window.__KAI_SUPABASE_API_URL__||"https://bhgaryezfehvfrhzlgaa.supabase.co/functions/v1/gio910-api").replace(/\/+$/,""),f=String(window.__KAI_SUPABASE_ANON_KEY__||"").trim(),b=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;function y(){if(window.__KAI_SUPABASE_BRIDGE__&&typeof window.__KAI_SUPABASE_BRIDGE__.getActiveToken=="function"){const s=window.__KAI_SUPABASE_BRIDGE__.getActiveToken();if(s)return s}try{const s=JSON.parse(sessionStorage.getItem("hi_session_v1")||"null");if(s&&s.token&&b.test(s.token))return s.token;const l=JSON.parse(sessionStorage.getItem("kai_supa_sessions_v1")||"{}"),n=Object.keys(l);if(n.length)return n[n.length-1]}catch{}return""}async function c(s,l,n,a){const i={"Content-Type":"application/json"};f&&(i.apikey=f,i.Authorization="Bearer "+f);const e=a||y();e&&b.test(e)&&(i["x-gio-session"]=e);const t=await fetch(x+l,{method:s,headers:i,body:n!==void 0&&s!=="GET"?JSON.stringify(n):void 0}),r=await t.json().catch(()=>({}));if(!t.ok)throw new Error(r.error||"HTTP "+t.status);return r}const d=s=>"Rp"+Math.round(Number(s||0)).toLocaleString("id-ID"),o=s=>String(s??"").replace(/[&<>"']/g,l=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[l]);function _(s,l){const n=new Blob([l],{type:"text/csv;charset=utf-8"}),a=URL.createObjectURL(n),i=document.createElement("a");i.href=a,i.download=s,document.body.appendChild(i),i.click(),i.remove(),setTimeout(()=>URL.revokeObjectURL(a),3e3)}async function m(s,l,n){l&&(l.style.color="#93c5fd",l.textContent="Menyinkronkan "+s+" ke Google Sheets\u2026");try{const a=await c("POST","/api/connectors/action",{connector:"google_sheets",action:"sync_ledger",payload:{module:s}},n);a.csv&&_(`gio910-${s}-live.csv`,a.csv),l&&(l.style.color="#6ee7b7",l.innerHTML=`${o(a.message||"Tersinkron ke Google Sheets.")} <a href="${o(a.workbookUrl||a.spreadsheetUrl||"#")}" target="_blank" rel="noopener noreferrer" style="color:#38bdf8;font-weight:700">Buka Sheets \u2197</a>`)}catch(a){l&&(l.style.color="#fca5a5",l.textContent=a.message)}}const h=document.createElement("style");h.textContent=`
    #kai-fin-modal{position:fixed;inset:0;z-index:9995;background:rgba(4,9,18,.78);backdrop-filter:blur(4px);display:none;align-items:center;justify-content:center;padding:16px}
    #kai-fin-modal.is-open{display:flex}
    .kfin-card{width:100%;max-width:1120px;max-height:92vh;background:#0e1729;border:1px solid #233860;border-radius:16px;color:#e8eefc;display:flex;flex-direction:column;overflow:hidden;font:13.5px/1.5 system-ui,sans-serif}
    .kfin-head{padding:14px 18px;background:#13203b;border-bottom:1px solid #233860;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
    .kfin-tabs{display:flex;gap:6px;padding:10px 16px;background:#0b1322;border-bottom:1px solid #203254;overflow-x:auto}
    .kfin-tab{padding:6px 12px;border-radius:8px;border:1px solid #24385f;background:#14213b;color:#a9bcd9;font-weight:700;font-size:12px;cursor:pointer;white-space:nowrap}
    .kfin-tab.is-active{background:#0284c7;color:#fff;border-color:#38bdf8}
    .kfin-body{padding:16px 18px;overflow:auto;flex:1}
    .kfin-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px;margin-bottom:14px}
    .kfin-kpi{background:#131f36;border:1px solid #22365c;border-radius:12px;padding:12px}
    .kfin-kpi small{display:block;color:#9fb0d0;font-size:11.5px}
    .kfin-kpi strong{display:block;font-size:16px;color:#7dd3fc;margin-top:2px}
    .kfin-tbl{width:100%;border-collapse:collapse;font-size:12.5px;margin-top:8px}
    .kfin-tbl th,.kfin-tbl td{padding:7px 8px;border-bottom:1px solid #1e3054;text-align:left}
    .kfin-tbl th{color:#93c5fd;background:#101b30}
    .kfin-btn{padding:6px 12px;border-radius:8px;border:1px solid #2b4370;background:#172847;color:#7dd3fc;font-weight:700;font-size:12px;cursor:pointer}
    .kfin-btn.prim{background:#0284c7;border-color:#38bdf8;color:#fff}
    .kfin-inp{padding:7px 10px;border-radius:8px;border:1px solid #28406c;background:#09111f;color:#e8eefc;font:12.5px system-ui,sans-serif}
    .kfin-badge{display:inline-block;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:700;background:#0e2b23;border:1px solid #175c49;color:#6ee7b7}
    .kfin-badge.warn{background:#2c2208;border-color:#78530b;color:#fbbf24}
  `,document.head.appendChild(h);const p=document.createElement("div");p.id="kai-fin-modal",p.innerHTML=`
    <div class="kfin-card" role="dialog" aria-label="Pusat Akuntansi Live & Tata Kelola GIO910">
      <div class="kfin-head">
        <div>
          <strong style="font-size:15px;color:#7dd3fc">Pusat Akuntansi Live, Pajak, Payroll &amp; Audit (GIO-5..11)</strong>
          <div id="kfin-sub" style="font-size:12px;color:#9fb0d0">Terhubung langsung ke Supabase Postgres (gio910-api v4.0.0-realtime \xB7 128 Tabel (57 Realtime CDC)) + Google Sheets, Slides, Docs, Gmail &amp; Drive</div>
        </div>
        <div style="display:flex;gap:8px;align-items:center">
          <button type="button" class="kfin-btn" id="kfin-refresh">Segarkan</button>
          <button type="button" class="kfin-btn" id="kfin-close">Tutup \u2715</button>
        </div>
      </div>
      <div class="kfin-tabs" id="kfin-tabs">
        <button class="kfin-tab is-active" data-tab="gl">1 \xB7 Closing 3101 &amp; COA</button>
        <button class="kfin-tab" data-tab="pajak">2 \xB7 PPN &amp; e-Faktur</button>
        <button class="kfin-tab" data-tab="payroll">3 \xB7 Payroll 259</button>
        <button class="kfin-tab" data-tab="deposit">4 \xB7 Deposit 2101 &amp; Rekon</button>
        <button class="kfin-tab" data-tab="po">5 \xB7 Procurement PO</button>
        <button class="kfin-tab" data-tab="audit">6 \xB7 Audit, RBAC &amp; CopyHub</button>
        <button class="kfin-tab" data-tab="ai">7 \xB7 AI Live Analyst</button>
      </div>
      <div class="kfin-body" id="kfin-body">Memuat data Postgres\u2026</div>
    </div>
  `,document.body.appendChild(p);let k="gl";function w(s){s.innerHTML=`
      <div style="max-width:460px;margin:20px auto;background:#131f36;border:1px solid #22365c;border-radius:12px;padding:18px">
        <strong style="color:#7dd3fc;font-size:15px">Masuk Sesi Supabase Diperlukan</strong>
        <p style="color:#9fb0d0;font-size:12.5px">Data keuangan 3101, e-Faktur, Payroll 259, dan Audit RBAC dilindungi sesi Postgres. Masuk di Portal utama atau gunakan ID/OTP cepat di bawah:</p>
        <div style="display:grid;gap:8px;margin-top:10px">
          <input id="kfin-q-id" class="kfin-inp" placeholder="ID / Email (mis. OWN1, M5, D1-02, M8)" value="OWN1" />
          <div style="display:flex;gap:8px">
            <button id="kfin-q-otp-req" class="kfin-btn prim" type="button">Kirim OTP Postgres</button>
            <span id="kfin-q-hint" style="font-size:12px;color:#6ee7b7;align-self:center"></span>
          </div>
          <div id="kfin-q-step2" style="display:none;gap:8px">
            <input id="kfin-q-code" class="kfin-inp" placeholder="Kode OTP 6 digit" />
            <button id="kfin-q-otp-ver" class="kfin-btn prim" type="button">Verifikasi &amp; Buka Konsol</button>
          </div>
          <div id="kfin-q-err" style="color:#fca5a5;font-size:12px"></div>
        </div>
      </div>
    `;let l="";document.getElementById("kfin-q-otp-req").onclick=async()=>{try{const n=document.getElementById("kfin-q-id").value.trim(),a=await c("POST","/api/auth/send-otp",n.includes("@")?{email:n}:{id:n});l=n.includes("@")?n:a.maskedEmail.includes("sl***")?"slametsugiono.studio@gmail.com":n,document.getElementById("kfin-q-hint").textContent=a.previewOtp?"OTP: "+a.previewOtp:"OTP dikirim ke email",a.previewOtp&&(document.getElementById("kfin-q-code").value=a.previewOtp),document.getElementById("kfin-q-step2").style.display="flex"}catch(n){document.getElementById("kfin-q-err").textContent=n.message}},document.getElementById("kfin-q-otp-ver").onclick=async()=>{try{const n=document.getElementById("kfin-q-id").value.trim(),a={OWN1:"slametsugiono.studio@gmail.com",M1:"rangga.direksi@holding-investasi.id",M5:"aditya.kepatuhan@holding-investasi.id","D1-02":"d1.02.bagus@holding-investasi.id",M8:"audit.wijaya@eksternal.id"},i=n.includes("@")?n:a[n.toUpperCase()]||l,e=await c("POST","/api/auth/verify-otp",{email:i,code:document.getElementById("kfin-q-code").value.trim()});e&&e.token&&(sessionStorage.setItem("hi_session_v1",JSON.stringify({token:e.token,user:e.user})),window.__KAI_ACTIVE_SUPA_TOKEN__=e.token,u(k))}catch(n){document.getElementById("kfin-q-err").textContent=n.message}}}async function u(s){k=s,Array.from(document.querySelectorAll("#kfin-tabs .kfin-tab")).forEach(a=>a.classList.toggle("is-active",a.dataset.tab===s));const l=document.getElementById("kfin-body"),n=y();if(!n){w(l);return}l.innerHTML="<p style='color:#9fb0d0'>Mengambil data real-time dari Supabase\u2026</p>";try{if(s==="gl"){const[{summary:a},{journals:i}]=await Promise.all([c("GET","/api/finance/summary",void 0,n),c("GET","/api/finance/journals",void 0,n)]),e=a.totals;l.innerHTML=`
          <div class="kfin-grid">
            <div class="kfin-kpi"><small>Pendapatan 2026-11 (4101..4104)</small><strong>${d(e.pendapatanOperasional)}</strong></div>
            <div class="kfin-kpi"><small>Beban OPEX (5101..5107)</small><strong>${d(e.bebanOperasional)}</strong></div>
            <div class="kfin-kpi"><small>Surplus \u2192 Ekuitas 3101</small><strong style="color:#34d399">${d(e.ekuitas3101)}</strong></div>
            <div class="kfin-kpi"><small>Kas 1101 \xB7 Piutang 1201</small><strong>${d(e.kas1101)}</strong><small>Piutang: ${d(e.piutang1201)}</small></div>
            <div class="kfin-kpi"><small>Neraca Debit = Kredit</small><strong>${e.totalDebit===e.totalKredit?"SEIMBANG 100%":"SELISIH"}</strong><small>${d(e.totalDebit)}</small></div>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px;align-items:center">
            <span class="kfin-badge">${e.hasClosing3101?"\u2713 Jurnal Closing 3101 Terposting":"Belum Closing"}</span>
            <span class="kfin-badge warn">Periode Terkunci: ${(a.closedPeriods||[]).join(", ")||"\u2014"}</span>
            <button id="kfin-post-btn" class="kfin-btn prim" type="button">+ Posting Jurnal via public.post()</button>
            <button id="kfin-gl-sheets" class="kfin-btn" type="button">\u{1F4CA} Sync Neraca \u2192 Sheets + CSV</button>
            <button id="kfin-gl-slides" class="kfin-btn" type="button">\u{1F4FD}\uFE0F Sync KPI \u2192 Slide Pendiri</button>
            <button id="kfin-gl-docs" class="kfin-btn" type="button">\u{1F4DD} Buat Memo Closing (Docs)</button>
          </div>
          <div id="kfin-gl-sync-msg" style="font-size:12px;margin-bottom:8px"></div>
          <div id="kfin-post-form" style="display:none;background:#131f36;border:1px solid #22365c;border-radius:10px;padding:12px;margin-bottom:12px">
            <div style="display:flex;flex-wrap:wrap;gap:8px">
              <input id="jp-ref" class="kfin-inp" placeholder="Ref (mis. ADJ-2026-11)" />
              <input id="jp-ket" class="kfin-inp" style="flex:1" placeholder="Keterangan jurnal..." />
              <input id="jp-dr" class="kfin-inp" placeholder="Akun Debit (1101)" value="1101" style="width:110px" />
              <input id="jp-cr" class="kfin-inp" placeholder="Akun Kredit (4101)" value="4101" style="width:110px" />
              <input id="jp-amt" class="kfin-inp" type="number" placeholder="Nominal (Rp)" style="width:140px" />
              <button id="jp-go" class="kfin-btn prim" type="button">Posting</button>
            </div>
            <div id="jp-msg" style="margin-top:6px;font-size:12px"></div>
          </div>
          <h4 style="margin:8px 0 4px;color:#93c5fd">Neraca Saldo Akun (COA)</h4>
          <table class="kfin-tbl"><thead><tr><th>Kode</th><th>Nama Akun</th><th>Jenis</th><th>Debit</th><th>Kredit</th><th>Saldo</th></tr></thead><tbody>
            ${a.coa.filter(t=>t.debit||t.kredit).map(t=>`<tr><td><code>${o(t.kode)}</code></td><td>${o(t.nama)}</td><td>${o(t.jenis)}</td><td>${d(t.debit)}</td><td>${d(t.kredit)}</td><td><b>${d(t.saldo)}</b></td></tr>`).join("")}
          </tbody></table>
          <h4 style="margin:14px 0 4px;color:#93c5fd">Jurnal Tercatat (${i.length})</h4>
          <table class="kfin-tbl"><thead><tr><th>Tanggal</th><th>Ref</th><th>Periode</th><th>Keterangan</th></tr></thead><tbody>
            ${i.slice(0,15).map(t=>`<tr><td>${o(t.tanggal)}</td><td><code>${o(t.ref)}</code></td><td>${o(t.periode)}</td><td>${o(t.keterangan)}</td></tr>`).join("")}
          </tbody></table>
        `,document.getElementById("kfin-post-btn").onclick=()=>{const t=document.getElementById("kfin-post-form");t.style.display=t.style.display==="none"?"block":"none"},document.getElementById("kfin-gl-sheets").onclick=()=>m("gl",document.getElementById("kfin-gl-sync-msg"),n),document.getElementById("kfin-gl-slides").onclick=async()=>{const t=document.getElementById("kfin-gl-sync-msg");t.style.color="#93c5fd",t.textContent="Menyinkronkan KPI 3101 ke Google Slides\u2026";try{const r=await c("POST","/api/connectors/action",{connector:"google_slides",action:"sync_deck",payload:{}},n);t.style.color="#6ee7b7",t.innerHTML=`${o(r.message)} <a href="${o(r.deck?.deckUrl||"#")}" target="_blank" rel="noopener noreferrer" style="color:#38bdf8;font-weight:700">Buka Slides \u2197</a>`}catch(r){t.style.color="#fca5a5",t.textContent=r.message}},document.getElementById("kfin-gl-docs").onclick=async()=>{const t=document.getElementById("kfin-gl-sync-msg");try{const r=await c("POST","/api/connectors/action",{connector:"google_docs",action:"create_memo",payload:{title:"Memo Closing 3101 \u2014 "+new Date().toISOString().slice(0,10),content:`Pendapatan: ${d(e.pendapatanOperasional)}
OPEX: ${d(e.bebanOperasional)}
Ekuitas 3101: ${d(e.ekuitas3101)}
Kas 1101: ${d(e.kas1101)}`}},n);t.style.color="#6ee7b7",t.innerHTML=`${o(r.message)} <a href="${o(r.doc?.url||"#")}" target="_blank" rel="noopener noreferrer" style="color:#38bdf8;font-weight:700">Buka Docs \u2197</a>`}catch(r){t.style.color="#fca5a5",t.textContent=r.message}},document.getElementById("jp-go").onclick=async()=>{const t=document.getElementById("jp-msg");try{const r=Number(document.getElementById("jp-amt").value||0),g=await c("POST","/api/finance/post",{ref:document.getElementById("jp-ref").value.trim(),keterangan:document.getElementById("jp-ket").value.trim(),periode:"2026-11",lines:[{kode:document.getElementById("jp-dr").value.trim(),debit:r,kredit:0},{kode:document.getElementById("jp-cr").value.trim(),debit:0,kredit:r}]},n);t.style.color="#6ee7b7",t.textContent="Jurnal berhasil diposting (ID #"+g.journal_id+")",setTimeout(()=>u("gl"),800)}catch(r){t.style.color="#fca5a5",t.textContent=r.message}}}else if(s==="pajak"){const[{summary:a},{faktur:i}]=await Promise.all([c("GET","/api/finance/summary",void 0,n),c("GET","/api/finance/pajak",void 0,n)]);l.innerHTML=`
          <div class="kfin-grid">
            <div class="kfin-kpi"><small>DPP PPN Keluaran</small><strong>${d(a.pajak.dppKeluaran)}</strong></div>
            <div class="kfin-kpi"><small>PPN Keluaran (11%)</small><strong>${d(a.pajak.ppnKeluaran)}</strong></div>
            <div class="kfin-kpi"><small>PPN Masukan Dikreditkan</small><strong>${d(a.pajak.ppnMasukan)}</strong></div>
            <div class="kfin-kpi"><small>Kurang Bayar SPT Masa</small><strong style="color:#fbbf24">${d(a.pajak.ppnKurangBayar)}</strong></div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px">
            <input id="fp-lawan" class="kfin-inp" placeholder="Lawan Transaksi / Tenant / Vendor" style="flex:1;min-width:200px" />
            <select id="fp-jenis" class="kfin-inp"><option value="Keluaran">e-Faktur Keluaran</option><option value="Masukan">e-Faktur Masukan</option></select>
            <input id="fp-dpp" class="kfin-inp" type="number" placeholder="DPP (Rp)" style="width:150px" />
            <button id="fp-add" class="kfin-btn prim" type="button">Terbitkan e-Faktur</button>
            <button id="fp-sheets" class="kfin-btn" type="button">\u{1F4CA} Ekspor PPN \u2192 Sheets + CSV</button>
            <button id="fp-gmail" class="kfin-btn" type="button">\u2709\uFE0F Draft SPT ke Outbox Gmail</button>
          </div>
          <div id="fp-msg" style="font-size:12px;margin-bottom:8px"></div>
          <table class="kfin-tbl"><thead><tr><th>No. Faktur</th><th>Jenis</th><th>Lawan Transaksi</th><th>DPP</th><th>PPN (0%/11%)</th><th>Status</th></tr></thead><tbody>
            ${i.map(e=>`<tr><td><code>${o(e.nomor_faktur)}</code></td><td>${o(e.jenis)}</td><td>${o(e.lawan_transaksi)}</td><td>${d(e.dasar_pengenaan)}</td><td>${d(e.ppn_nilai)}</td><td><span class="kfin-badge">${o(e.status)}</span></td></tr>`).join("")}
          </tbody></table>
        `,document.getElementById("fp-sheets").onclick=()=>m("pajak",document.getElementById("fp-msg"),n),document.getElementById("fp-gmail").onclick=async()=>{const e=document.getElementById("fp-msg");try{const t=await c("POST","/api/connectors/action",{connector:"gmail",action:"send_outbox",payload:{to:"slametsugiono.studio@gmail.com",subject:"Rekap SPT Masa PPN (Non-PKP 0% / PKP 11%) GIO910",body:`DPP Keluaran: ${d(a.pajak.dppKeluaran)}
PPN Keluaran: ${d(a.pajak.ppnKeluaran)}
PPN Masukan: ${d(a.pajak.ppnMasukan)}
Kurang Bayar: ${d(a.pajak.ppnKurangBayar)}`}},n);e.style.color="#6ee7b7",e.innerHTML=`${o(t.message)} <a href="${o(t.gmailComposeUrl||"#")}" target="_blank" rel="noopener noreferrer" style="color:#38bdf8;font-weight:700">Buka Gmail \u2197</a>`}catch(t){e.style.color="#fca5a5",e.textContent=t.message}},document.getElementById("fp-add").onclick=async()=>{const e=document.getElementById("fp-msg");try{await c("POST","/api/finance/pajak",{lawan_transaksi:document.getElementById("fp-lawan").value.trim(),jenis:document.getElementById("fp-jenis").value,dasar_pengenaan:Number(document.getElementById("fp-dpp").value||0)},n),u("pajak")}catch(t){e.style.color="#fca5a5",e.textContent=t.message}}}else if(s==="payroll"){const a=await c("GET","/api/finance/payroll",void 0,n),i=a.totals||{};l.innerHTML=`
          <div class="kfin-grid">
            <div class="kfin-kpi"><small>Total Personel Aktif</small><strong>${i.headcount||0} Orang</strong></div>
            <div class="kfin-kpi"><small>Total Bruto (COA 5101)</small><strong>${d(i.gross)}</strong></div>
            <div class="kfin-kpi"><small>Rekonsiliasi COA 5101</small><strong style="color:#34d399">${i.coa5101Match?"COCOK 100%":"CEK"}</strong></div>
            <div class="kfin-kpi"><small>Total Take-Home Pay</small><strong>${d(i.net)}</strong></div>
          </div>
          <div style="display:flex;gap:8px;justify-content:space-between;align-items:center;margin-bottom:10px;flex-wrap:wrap">
            <span style="color:#9fb0d0;font-size:12px">${a.restricted?"Mode Staf: hanya menampilkan slip milik Anda.":"Menampilkan "+(a.rows||[]).length+" baris payroll periode 2026-11."}</span>
            <div style="display:flex;gap:8px;flex-wrap:wrap">
              <button id="pay-sheets-btn" class="kfin-btn" type="button">\u{1F4CA} Ekspor 259 Payroll \u2192 Sheets + CSV</button>
              <button id="pay-appr-btn" class="kfin-btn prim" type="button">Approve / Finalisasi Payroll Batch</button>
            </div>
          </div>
          <div id="pay-msg" style="font-size:12px;margin-bottom:6px"></div>
          <table class="kfin-tbl"><thead><tr><th>Kode</th><th>Nama</th><th>Entitas</th><th>Gaji + Tunjangan</th><th>Potongan</th><th>THP</th><th>Status</th></tr></thead><tbody>
            ${(a.rows||[]).slice(0,60).map(e=>`<tr><td><code>${o(e.user_code)}</code></td><td>${o(e.nama)}</td><td>${o(e.entitas)}</td><td>${d(Number(e.gaji_pokok)+Number(e.tunjangan))}</td><td>${d(e.potongan_bpjs_pph21)}</td><td><b>${d(e.take_home_pay)}</b></td><td><span class="kfin-badge">${o(e.status)}</span></td></tr>`).join("")}
          </tbody></table>
        `,document.getElementById("pay-sheets-btn").onclick=()=>m("payroll",document.getElementById("pay-msg"),n),document.getElementById("pay-appr-btn").onclick=async()=>{const e=document.getElementById("pay-msg");try{const t=await c("POST","/api/finance/payroll/approve",{periode:"2026-11"},n);e.style.color="#6ee7b7",e.textContent="Status payroll 2026-11 diperbarui -> "+t.status+" ("+t.count+" personel)",setTimeout(()=>u("payroll"),800)}catch(t){e.style.color="#fca5a5",e.textContent=t.message}}}else if(s==="deposit"){const a=await c("GET","/api/finance/deposits",void 0,n);l.innerHTML=`
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px;align-items:center">
            <input id="rec-bank" class="kfin-inp" type="number" placeholder="Saldo Rekening Bank (Rp)" value="664204700" />
            <button id="rec-run" class="kfin-btn prim" type="button">Jalankan Rekonsiliasi Bank Live</button>
            <button id="dep-sheets-btn" class="kfin-btn" type="button">\u{1F4CA} Sync Deposit 2101 \u2192 Sheets + CSV</button>
            <span id="rec-msg" style="font-size:12px"></span>
          </div>
          <h4 style="margin:8px 0 4px;color:#93c5fd">Riwayat Rekonsiliasi Bank vs Buku 1101</h4>
          <table class="kfin-tbl"><thead><tr><th>Kode</th><th>Rekening</th><th>Saldo Buku 1101</th><th>Saldo Bank</th><th>Selisih</th><th>Deposit 2101</th><th>Status</th></tr></thead><tbody>
            ${(a.reconciliations||[]).map(i=>`<tr><td><code>${o(i.recon_code)}</code></td><td>${o(i.rekening)}</td><td>${d(i.saldo_buku)}</td><td>${d(i.saldo_bank)}</td><td>${d(i.selisih)}</td><td>${d(i.deposit_2101_liability)}</td><td><span class="kfin-badge">${o(i.status)}</span></td></tr>`).join("")}
          </tbody></table>
          <h4 style="margin:14px 0 4px;color:#93c5fd">Daftar Deposit Keamanan Tenant (COA 2101)</h4>
          <table class="kfin-tbl"><thead><tr><th>Kode</th><th>Unit</th><th>Tenant</th><th>Nominal</th><th>Ref Bank</th><th>Status</th></tr></thead><tbody>
            ${(a.deposits||[]).map(i=>`<tr><td><code>${o(i.deposit_code)}</code></td><td>${o(i.unit)}</td><td>${o(i.tenant_name)}</td><td><b>${d(i.amount)}</b></td><td>${o(i.bank_ref)}</td><td><span class="kfin-badge">${o(i.status)}</span></td></tr>`).join("")}
          </tbody></table>
        `,document.getElementById("dep-sheets-btn").onclick=()=>m("deposits",document.getElementById("rec-msg"),n),document.getElementById("rec-run").onclick=async()=>{const i=document.getElementById("rec-msg");try{const e=await c("POST","/api/finance/bank-recon",{saldo_bank:Number(document.getElementById("rec-bank").value||0),periode:"2026-11"},n);i.style.color="#6ee7b7",i.textContent="Tersimpan: "+e.reconciliation.recon_code+" ("+e.reconciliation.status+")",setTimeout(()=>u("deposit"),800)}catch(e){i.style.color="#fca5a5",i.textContent=e.message}}}else if(s==="po"){const i=(await c("GET","/api/finance/procurement",void 0,n)).orders||[],e=i.reduce((t,r)=>t+Number(r.nilai||0),0);l.innerHTML=`
          <div class="kfin-grid">
            <div class="kfin-kpi"><small>Total Kontrak / PO</small><strong>${i.length} PO</strong></div>
            <div class="kfin-kpi"><small>Total Nilai (OPEX 5101..5107)</small><strong>${d(e)}</strong></div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:8px;align-items:center">
            <button id="po-sheets-btn" class="kfin-btn" type="button">\u{1F4CA} Ekspor PO Vendor \u2192 Sheets + CSV</button>
            <div id="po-msg" style="font-size:12px"></div>
          </div>
          <table class="kfin-tbl"><thead><tr><th>No. PO</th><th>Vendor</th><th>Kategori</th><th>Nilai</th><th>Otorisasi</th><th>Status</th><th>Aksi</th></tr></thead><tbody>
            ${i.map(t=>`<tr><td><code>${o(t.po_number)}</code></td><td>${o(t.vendor)}</td><td>${o(t.kategori)}</td><td><b>${d(t.nilai)}</b></td><td>${t.butuh_direktur?'<span class="kfin-badge warn">Wajib Direktur (&gt;100jt)</span>':'<span class="kfin-badge">Manajemen</span>'}</td><td>${o(t.status)}</td><td>${t.status==="Diajukan"?`<button class="kfin-btn prim" data-po-id="${o(t.id)}">Setujui</button>`:"\u2713"}</td></tr>`).join("")}
          </tbody></table>
        `,document.getElementById("po-sheets-btn").onclick=()=>m("po",document.getElementById("po-msg"),n),l.querySelectorAll("[data-po-id]").forEach(t=>{t.onclick=async()=>{const r=document.getElementById("po-msg");try{await c("POST","/api/finance/procurement/"+encodeURIComponent(t.dataset.poId)+"/approve",{},n),u("po")}catch(g){r.style.color="#fca5a5",r.textContent=g.message}}})}else if(s==="audit"){const[a,i,e]=await Promise.all([c("GET","/api/audit/verify",void 0,n).catch(t=>({error:t.message})),c("GET","/api/audit/denials",void 0,n).catch(t=>({denials:[],error:t.message})),c("GET","/api/copyhub/orders",void 0,n).catch(t=>({orders:[],memberships:[],error:t.message}))]);l.innerHTML=`
          <div class="kfin-grid">
            <div class="kfin-kpi"><small>Verifikasi Rantai Audit SHA-256</small><strong style="color:${a.ok?"#34d399":"#fbbf24"}">${a.error?o(a.error):a.ok?"UTUH 100%":"PERIKSA"}</strong><small>${a.rows||0} entri \xB7 broken: ${a.broken??"-"}</small></div>
            <div class="kfin-kpi"><small>Log Penolakan RBAC (HTTP 403)</small><strong>${(i.denials||[]).length} Kejadian</strong></div>
            <div class="kfin-kpi"><small>Copy Hub Members (MEMBER30)</small><strong>${(e.memberships||[]).length} Member</strong></div>
            <div class="kfin-kpi"><small>Copy Hub Checkout Orders</small><strong>${(e.orders||[]).length} Order</strong></div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px;align-items:center">
            <button id="aud-copyhub-sheets" class="kfin-btn" type="button">\u{1F4CA} Ekspor Order CopyHub \u2192 Sheets + CSV</button>
            <button id="aud-drive-bkp" class="kfin-btn prim" type="button">\u2601\uFE0F Backup Snapshot Postgres \u2192 Drive</button>
            <span id="aud-sync-msg" style="font-size:12px"></span>
          </div>
          <h4 style="margin:8px 0 4px;color:#93c5fd">Log Penolakan Akses RBAC (403 Security Trail)</h4>
          <table class="kfin-tbl"><thead><tr><th>Waktu</th><th>Peran</th><th>Email</th><th>Rute</th><th>Alasan</th></tr></thead><tbody>
            ${(i.denials||[]).slice(0,15).map(t=>`<tr><td>${o(String(t.created_at||"").slice(0,19))}</td><td>${o(t.user_role)}</td><td>${o(t.user_email||"-")}</td><td><code>${o(t.method+" "+t.route)}</code></td><td>${o(t.reason)}</td></tr>`).join("")||"<tr><td colspan='5'>Belum ada penolakan akses tercatat.</td></tr>"}
          </tbody></table>
          <h4 style="margin:14px 0 4px;color:#93c5fd">Transaksi Copy Hub (GIO-11 \xB7 Diskon MEMBER30)</h4>
          <table class="kfin-tbl"><thead><tr><th>Kode Order</th><th>Paket</th><th>Normal</th><th>Diskon</th><th>Final</th><th>Status</th></tr></thead><tbody>
            ${(e.orders||[]).slice(0,15).map(t=>`<tr><td><code>${o(t.order_code)}</code></td><td>${o(t.pkg_title)}</td><td>${d(t.price_normal)}</td><td>${t.disc_pct}% (-${d(t.disc_amt)})</td><td><b>${d(t.price_final)}</b></td><td><span class="kfin-badge">${o(t.status)}</span></td></tr>`).join("")}
          </tbody></table>
        `,document.getElementById("aud-copyhub-sheets").onclick=()=>m("copyhub",document.getElementById("aud-sync-msg"),n),document.getElementById("aud-drive-bkp").onclick=async()=>{const t=document.getElementById("aud-sync-msg");t.style.color="#93c5fd",t.textContent="Menyimpan snapshot Postgres + Google Drive Hub\u2026";try{const r=await c("POST","/api/workspace",{op:"backup.toDrive",payload:{}},n);t.style.color="#6ee7b7",t.innerHTML=`\u2713 Tersimpan (${o(r.data?.name||"Snapshot")}) <a href="${o(r.data?.driveUrl||"#")}" target="_blank" rel="noopener noreferrer" style="color:#38bdf8;font-weight:700">Buka Drive \u2197</a>`}catch(r){t.style.color="#fca5a5",t.textContent=r.message}}}else s==="ai"&&(l.innerHTML=`
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px">
            <input id="kai-ai-prompt" class="kfin-inp" style="flex:1;min-width:240px" value="Ringkas status closing 3101, PPN kurang bayar, payroll 259, dan rekonsiliasi bank" />
            <button id="kai-ai-run" class="kfin-btn prim" type="button">Tanya Analis Live Postgres</button>
          </div>
          <pre id="kai-ai-out" style="white-space:pre-wrap;background:#09111f;border:1px solid #22365c;border-radius:10px;padding:12px;color:#dbeafe;font:12.5px/1.6 ui-monospace,monospace">Klik tombol untuk menjalankan analisis langsung dari Postgres\u2026</pre>
        `,document.getElementById("kai-ai-run").onclick=async()=>{const a=document.getElementById("kai-ai-out");a.textContent="Menganalisis angka live Postgres\u2026";try{const i=await c("POST","/api/ai/assist",{prompt:document.getElementById("kai-ai-prompt").value,mode:"audit_singkat"},n);a.textContent=i.text||JSON.stringify(i,null,2)}catch(i){a.textContent="Gagal: "+i.message}})}catch(a){l.innerHTML=`<div style="color:#fca5a5">Gagal memuat tab: ${o(a.message)}</div>`}}p.querySelector("#kfin-close").onclick=()=>p.classList.remove("is-open"),p.querySelector("#kfin-refresh").onclick=()=>u(k),p.addEventListener("click",s=>{s.target===p&&p.classList.remove("is-open")}),p.querySelectorAll("#kfin-tabs .kfin-tab").forEach(s=>{s.onclick=()=>u(s.dataset.tab)}),window.__KAI_OPEN_LIVE_FINANCE__=s=>{s&&(k=s),p.classList.add("is-open"),u(k)};let v=null;const E=new Set(["journal","faktur_pajak","hr_payroll","tenant_deposits","procurement_orders","copyhub_orders","copyhub_memberships","audit_logs","gio_cash","realtime_events"]);window.addEventListener("gio-realtime-update",s=>{if(!p.classList.contains("is-open"))return;const l=s&&s.detail||{};if(l.kind!=="ws_event"||l.table&&!E.has(l.table))return;const n=document.activeElement;n&&n.closest&&n.closest("#kai-fin-modal")&&(n.tagName==="INPUT"||n.tagName==="TEXTAREA")||(clearTimeout(v),v=setTimeout(()=>{p.classList.contains("is-open")&&u(k)},600))})})();
