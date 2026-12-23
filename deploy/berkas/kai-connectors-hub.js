(()=>{"use strict";if(window.__KAI_CONNECTORS_HUB_MOUNTED__)return;window.__KAI_CONNECTORS_HUB_MOUNTED__=!0;const ae=String(window.__KAI_SUPABASE_API_URL__||"https://bhgaryezfehvfrhzlgaa.supabase.co/functions/v1/gio910-api").replace(/\/+$/,""),P=String(window.__KAI_SUPABASE_ANON_KEY__||"").trim(),O=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,oe=(()=>{try{return window.self===window.top}catch{return!1}})(),n=e=>String(e??"").replace(/[&<>"']/g,p=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[p]),I=e=>"Rp"+Math.round(Number(e||0)).toLocaleString("id-ID");function se(){if(window.KAI_UNIFIED_AUTH&&typeof window.KAI_UNIFIED_AUTH.getToken=="function"){const e=window.KAI_UNIFIED_AUTH.getToken();if(e)return e}if(window.__KAI_SUPABASE_BRIDGE__&&typeof window.__KAI_SUPABASE_BRIDGE__.getActiveToken=="function"){const e=window.__KAI_SUPABASE_BRIDGE__.getActiveToken();if(e)return e}try{const e=JSON.parse(sessionStorage.getItem("hi_session_v1")||"null");if(e&&e.token&&O.test(e.token))return e.token;const p=JSON.parse(sessionStorage.getItem("kai_supa_sessions_v1")||"{}"),i=Object.keys(p);if(i.length)return i[i.length-1]}catch{}return""}async function g(e,p,i,r){const f={"Content-Type":"application/json"};P&&(f.apikey=P,f.Authorization="Bearer "+P);const h=r||se();h&&O.test(h)&&(f["x-gio-session"]=h,f["X-Session-Token"]=h);const m={method:e,headers:f,body:i!==void 0&&e!=="GET"?JSON.stringify(i):void 0},y=await fetch(ae+p,m),x=await y.json().catch(()=>({}));if(!y.ok){const l=new Error(x.error||"HTTP "+y.status);throw l.status=y.status,l.payload=x,l}return x}function E(e,p,i){const r=new Blob([p],{type:i||"text/csv;charset=utf-8"}),f=URL.createObjectURL(r),h=document.createElement("a");h.href=f,h.download=e,document.body.appendChild(h),h.click(),h.remove(),setTimeout(()=>URL.revokeObjectURL(f),3e3)}function S(e,p){const i=e||p&&p.activePreset||"default";document.documentElement.setAttribute("data-gio-figma-preset",i);const r=p&&p.useWorkSans!==void 0?!!p.useWorkSans:(()=>{try{return localStorage.getItem("gio_figma_ws_v1")==="1"}catch{return!1}})();document.documentElement.setAttribute("data-gio-figma-font",r?"work-sans":"system");try{localStorage.setItem("gio_figma_preset_v1",i),p&&p.useWorkSans!==void 0&&localStorage.setItem("gio_figma_ws_v1",r?"1":"0")}catch{}p&&(window.__KAI_FIGMA_TOKENS__=p)}try{const e=localStorage.getItem("gio_figma_preset_v1");e&&S(e,null)}catch{}let o={loading:!1,data:null,configs:null,activeTab:"connectors",catFilter:"all",feedback:null};async function u(){if(!se()){o.loading=!1;o.data=null;o.feedback={ok:!1,warn:!0,text:"Masuk sesi SSO untuk memuat & mengelola 14 konektor internal."};const p=document.getElementById("kuh-conn-text");p&&(p.textContent="Konektor (Login SSO)");return}o.loading=!0;try{const e=await g("GET","/api/connectors");o.data=e,e.figmaTokens&&S(e.figmaTokens.activePreset||"default",e.figmaTokens),window.__KAI_CONNECTOR_SUMMARY__=e.summary||null,window.dispatchEvent(new CustomEvent("kai-connectors-loaded",{detail:e}));const p=document.getElementById("kuh-conn-text");if(p&&e.summary&&(p.textContent="Konektor "+e.summary.on+"/"+e.summary.total+" ON"),e.role==="Pemilik"||e.role==="Manajemen"||e.role==="Auditor")try{const i=await g("GET","/api/config");o.configs=i.configs||[]}catch{}else o.configs=null}catch(e){o.feedback={ok:!1,text:"Gagal memuat data konektor: "+e.message}}finally{o.loading=!1}}function N(){const e=String(window.__KAI_EMBED_PAGE__||"").toLowerCase();if(!e||document.getElementById("kai-page-conn-strip"))return;const i={ringkas:{title:"Google Slides · Google Sheets · Supabase Live",desc:"Sinkronkan KPI Ekuitas 3101 & Neraca Saldo ke Slide Pendiri atau ekspor langsung ke Sheets.",buttons:[{label:"Sync KPI ke Google Slides",cls:"prim",slug:"google_slides",action:"sync_deck"},{label:"Sync Neraca 3101 → Sheets",cls:"",slug:"google_sheets",action:"sync_ledger",payload:{module:"gl"}},{label:"Uji Kesehatan Postgres",cls:"",slug:"supabase",action:"verify_health"}]},tugas:{title:"Linear Issues (GIO-5..11) ↔ Matriks Tugas Portal",desc:"Tugas Portal tersinkron dua arah dengan Linear Project GIO910.",buttons:[{label:"Buat Issue Linear Baru",cls:"prim",promptTitle:"Judul issue Linear baru (mis. Audit Q4):",slug:"linear",action:"create_issue"},{label:"Ping Sinkron Linear",cls:"",slug:"linear",action:"sync_ping"}]},dokumen:{title:"Google Docs · Notion · WordPress (salimslamet0 Live)",desc:"Setiap dokumen baru otomatis tercatat ke Google Docs Hub, Notion, atau WordPress CMS (gio910gerai.wordpress.com).",buttons:[{label:"Buat Memo Google Docs",cls:"prim",promptTitle:"Judul Memo Google Docs:",slug:"google_docs",action:"create_memo"},{label:"Simpan Entri Katalog Notion",cls:"",promptTitle:"Judul Entri Notion:",slug:"notion",action:"add_entry"},{label:"Kirim Artikel/Draft WordPress",cls:"",promptTitle:"Judul Artikel WordPress (salimslamet0):",slug:"wordpress",action:"publish_draft"}]},alur:{title:"Google Calendar · Video Meet · Gmail Outbox",desc:"Jadwalkan rapat koordinasi atau siapkan surat resmi langsung dari Alur Kerja.",buttons:[{label:"Buat Ruang Video Meet + Calendar",cls:"prim",promptTitle:"Topik Rapat Kantor AI:",slug:"google_calendar",action:"create_meet"},{label:"Siapkan Draft Gmail",cls:"",promptEmail:!0,slug:"gmail",action:"send_outbox"}]},inv:{title:"Google Sheets Live_Postgres_3101 · Konsol 3101",desc:"Ekspor portofolio investasi, deposit 2101, dan saldo akun 3101 ke Google Sheets.",buttons:[{label:"Sync Deposit 2101 → Sheets",cls:"prim",slug:"google_sheets",action:"sync_ledger",payload:{module:"deposits"}},{label:"Sync Neraca 3101 → Sheets",cls:"",slug:"google_sheets",action:"sync_ledger",payload:{module:"gl"}}]},aset:{title:"Google Sheets KAI_Data · Inventaris Aset",desc:"Salin daftar aset kantor aktif dari Postgres ke tab Google Sheets KAI_Data.",buttons:[{label:"Sync Aset Kantor → Google Sheets",cls:"prim",slug:"google_sheets",action:"sync_ledger",payload:{module:"aset"}}]},vendor:{title:"Google Sheets PO & Pajak PPN · Gmail Notifikasi",desc:"Ekspor PO vendor (>Rp100 Jt 4-Eyes Control) dan PPN e-Faktur ke Sheets.",buttons:[{label:"Ekspor PO Vendor → Sheets",cls:"prim",slug:"google_sheets",action:"sync_ledger",payload:{module:"po"}},{label:"Ekspor e-Faktur PPN → Sheets",cls:"",slug:"google_sheets",action:"sync_ledger",payload:{module:"pajak"}}]},org:{title:"Notion Directory · Payroll 183 Personel",desc:"Sinkronkan direktori unit kerja & rekap payroll 183 personel.",buttons:[{label:"Ekspor Payroll 183 → Sheets",cls:"prim",slug:"google_sheets",action:"sync_ledger",payload:{module:"payroll"}},{label:"Catat Pembaruan ke Notion",cls:"",promptTitle:"Judul Pembaruan Organisasi:",slug:"notion",action:"add_entry"}]},unduh:{title:"Google Drive Release Hub · Dropbox (Arena OFF Standby)",desc:"Daftarkan paket rilis OS ke Google Drive Hub atau cek antrean standby Dropbox.",buttons:[{label:"Backup Snapshot → Google Drive",cls:"prim",slug:"google_drive",action:"backup_snapshot"},{label:"Cek Standby Dropbox (Arena OFF)",cls:"warn",slug:"dropbox",action:"archive_standby"}]}}[e];if(!i)return;const r=document.createElement("aside");r.id="kai-page-conn-strip",r.className="kcx-strip",r.innerHTML=`
      <div class="kcx-head">
        <div>
          <span class="kcx-title">⚡ Konektor Aktif (${n(e.toUpperCase())}): ${n(i.title)}</span>
          <div style="color:#9fb0d0;font-size:11.5px">${n(i.desc)}</div>
        </div>
        <div class="kcx-actions">
          ${i.buttons.map((h,m)=>`<button type="button" class="kcx-btn ${n(h.cls||"")}" data-kcx-idx="${m}">${n(h.label)}</button>`).join("")}
        </div>
      </div>
      <div class="kcx-out" id="kcx-out"></div>
    `;const f=()=>{document.getElementById("kai-page-conn-strip")||(document.body&&document.body.appendChild(r),r.querySelectorAll("[data-kcx-idx]").forEach(h=>{h.onclick=async()=>{const m=i.buttons[Number(h.dataset.kcxIdx)],y=r.querySelector("#kcx-out");y.classList.add("is-shown");let x={...m.payload||{}};if(m.promptTitle){const l=window.prompt(m.promptTitle,"Pembaruan GIO910 · "+e.toUpperCase());if(!l)return;x.title=l}if(m.promptEmail){const l=window.prompt("Email penerima:","slametsugiono.studio@gmail.com");if(!l)return;const _=window.prompt("Subjek email:","Koordinasi Kantor AI GIO910");if(!_)return;x={to:l,subject:_,body:"Dikirim dari modul "+e+" Portal GIO910."}}y.textContent="Menjalankan aksi konektor "+m.slug+"…";try{const l=await g("POST","/api/connectors/action",{connector:m.slug,action:m.action,payload:x}),_=[],$=l.spreadsheetUrl||l.workbookUrl||l.deck?.deckUrl||l.doc?.url||l.event?.hangoutLink||l.event?.htmlLink||l.gmailComposeUrl||l.backup?.driveUrl;$&&_.push(`<a href="${n($)}" target="_blank" rel="noopener noreferrer" style="color:#38bdf8;font-weight:700;margin-left:8px">Buka Hasil ↗</a>`),l.csv&&E(`gio910-${m.payload?.module||e}.csv`,l.csv),y.innerHTML=`${l.paused?"⚠️ ":"✓ "}${n(l.message||"Berhasil.")}${_.join("")}`}catch(l){y.innerHTML=`<span style="color:#fca5a5">${n(l.message)} (Pastikan Anda sudah masuk sesi di Portal)</span>`}}}))};document.readyState==="loading"?document.addEventListener("DOMContentLoaded",f):setTimeout(f,120)}if(!oe){se()&&g("GET","/api/connectors?include_resources=0").then(e=>{e&&e.figmaTokens&&S(e.figmaTokens.activePreset||"default",e.figmaTokens)}).catch(()=>{}),N();return}const F=document.createElement("style");F.textContent=`
    #gio-conn-modal{position:fixed;inset:0;z-index:10010;background:rgba(3,7,18,.8);backdrop-filter:blur(5px);display:none;align-items:center;justify-content:center;padding:14px}
    #gio-conn-modal.is-open{display:flex}
    .gch-shell{background:#0d1629;border:1px solid var(--gio-accent-border,rgba(56,189,248,.34));border-radius:16px;color:#e8eefc;font:13.5px/1.5 system-ui,-apple-system,sans-serif;width:100%;max-width:1180px;max-height:92vh;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 24px 64px rgba(0,0,0,.6)}
    .gch-inline{background:#0d1629;border:1px solid var(--gio-accent-border,rgba(56,189,248,.28));border-radius:16px;color:#e8eefc;font:13.5px/1.5 system-ui,-apple-system,sans-serif;overflow:hidden;margin-bottom:22px}
    .gch-head{padding:14px 18px;background:#121f3a;border-bottom:1px solid #22365c;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px}
    .gch-tabs{display:flex;flex-wrap:wrap;gap:6px;padding:10px 16px;background:#0a1221;border-bottom:1px solid #1d2f52}
    .gch-tab{padding:6px 12px;border-radius:8px;border:1px solid #24385f;background:#13203b;color:#a9bcd9;font-weight:700;font-size:12px;cursor:pointer}
    .gch-tab.is-active{background:var(--gio-accent,#38bdf8);color:var(--gio-accent-ink,#061e2e);border-color:var(--gio-accent,#38bdf8)}
    .gch-body{padding:16px 18px;overflow:auto;flex:1}
    .gch-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;margin-bottom:14px}
    .gch-kpi{background:#121e36;border:1px solid #22365c;border-radius:12px;padding:11px 13px}
    .gch-kpi small{display:block;color:#9fb0d0;font-size:11px}
    .gch-kpi strong{display:block;font-size:16px;color:var(--gio-accent,#7dd3fc);margin-top:2px}
    .gch-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:11px}
    .gch-card{background:#121e36;border:1px solid #22365c;border-radius:12px;padding:13px;display:flex;flex-direction:column;justify-content:space-between;gap:9px}
    .gch-card.is-off{border-color:rgba(245,158,11,.45);background:rgba(30,27,18,.55)}
    .gch-box{background:#0f1a30;border:1px solid #22365c;border-radius:12px;padding:13px;margin-bottom:14px}
    .gch-pill{display:inline-flex;align-items:center;gap:5px;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:700;white-space:nowrap}
    .gch-pill.on{background:rgba(16,185,129,.15);color:#6ee7b7;border:1px solid rgba(16,185,129,.42)}
    .gch-pill.off{background:rgba(245,158,11,.15);color:#fcd34d;border:1px solid rgba(245,158,11,.45)}
    .gch-pill.cat{background:#192949;color:#93c5fd;border:1px solid #2a4270}
    .gch-btn{padding:6px 11px;border-radius:8px;border:1px solid #2b4370;background:#172847;color:#dbeafe;font-weight:700;font-size:12px;cursor:pointer;text-decoration:none;display:inline-flex;align-items:center;gap:5px}
    .gch-btn.prim{background:var(--gio-accent,#38bdf8);border-color:var(--gio-accent,#38bdf8);color:var(--gio-accent-ink,#061e2e)}
    .gch-btn:hover{filter:brightness(1.08)}
    .gch-inp,.gch-sel,.gch-area{padding:7px 10px;border-radius:8px;border:1px solid #28406c;background:#08101e;color:#e8eefc;font:12.5px system-ui,sans-serif;max-width:100%}
    .gch-tbl{width:100%;border-collapse:collapse;font-size:12.5px;margin-top:8px}
    .gch-tbl th,.gch-tbl td{padding:7px 8px;border-bottom:1px solid #1e3054;text-align:left;vertical-align:top}
    .gch-tbl th{color:#93c5fd;background:#101b30}
    .gch-note{padding:9px 12px;border-radius:10px;font-size:12.5px;margin-bottom:12px;border:1px solid}
    .gch-note.ok{background:rgba(16,185,129,.12);border-color:rgba(16,185,129,.4);color:#6ee7b7}
    .gch-note.err{background:rgba(239,68,68,.12);border-color:rgba(239,68,68,.4);color:#fca5a5}
    .gch-note.warn{background:rgba(245,158,11,.12);border-color:rgba(245,158,11,.42);color:#fcd34d}
    .gch-swatches{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}
    .gch-swatch{display:flex;align-items:center;gap:8px;background:#0a1221;border:1px solid #22365c;border-radius:10px;padding:7px 10px;font-size:12px}
    .gch-chip{width:20px;height:20px;border-radius:6px;border:1px solid rgba(255,255,255,.25);flex:0 0 auto}
    @media (max-width:680px){
      .gch-head,.gch-body,.gch-tabs{padding:10px 12px}
      .gch-grid{grid-template-columns:1fr}
      .gch-tbl{display:block;overflow-x:auto}
    }
  `,document.head.appendChild(F);const v=document.createElement("div");v.id="gio-conn-modal",v.innerHTML='<div class="gch-shell" role="dialog" aria-modal="true" aria-label="Hub Konektor Ekosistem GIO910"><div id="gio-conn-modal-inner" style="display:flex;flex-direction:column;max-height:92vh;overflow:hidden"></div></div>',v.addEventListener("click",e=>{e.target===v&&v.classList.remove("is-open")}),document.body.appendChild(v);function D(e,p){if(!e)return;const i=o.data,r=i&&i.summary||{total:14,on:13,off:1,resourcesCount:0,eventsCount:0},f=i&&i.role||"Public",h=i&&i.roleCapabilities||{},m=i&&i.connectors||[],y=i&&i.resources||[],x=i&&i.events||[],l=i&&i.figmaTokens||window.__KAI_FIGMA_TOKENS__||{activePreset:"default",colors:[]},_=i&&i.slidesDeck||null,$=m.filter(t=>t.arena_status!=="on"),T=$.map(t=>t.name.split(" ")[0]).join(", ")||"Dropbox",L=m.find(t=>t.slug==="wordpress"),A=!L||L.arena_status==="on",ie={all:`Semua (${m.length||14})`,google_workspace:"Google Workspace (6)",dev_design:"Linear, Notion, Figma, WordPress & GitHub (5)",data_infra:"Supabase & Vercel (2)",off:`OFF di Arena (${m.length?$.length:1})`},ce=m.filter(t=>o.catFilter==="off"?t.arena_status!=="on":o.catFilter==="google_workspace"?t.category==="google_workspace":o.catFilter==="dev_design"?["linear","notion","figma","wordpress","github"].includes(t.slug):o.catFilter==="data_infra"?["supabase","vercel"].includes(t.slug):!0),le=o.feedback?`<div class="gch-note ${o.feedback.ok?"ok":o.feedback.warn?"warn":"err"}">${n(o.feedback.text)}${o.feedback.link?` <a class="gch-btn" style="margin-left:8px" href="${n(o.feedback.link)}" target="_blank" rel="noopener noreferrer">Buka Hasil ↗</a>`:""}</div>`:"";let w="";if(!i)w='<p style="color:#9fb0d0">Menghubungi Supabase <code>gio910-api</code> (/api/connectors)…</p>';else if(o.activeTab==="connectors")w=`
        <div class="gch-kpis">
          <div class="gch-kpi"><small>Konektor Aktif (ON)</small><strong>${r.on} / ${r.total}</strong></div>
          <div class="gch-kpi"><small>Konektor Dijeda (OFF)</small><strong style="color:#fcd34d">${r.off} (${n(T)})</strong></div>
          <div class="gch-kpi"><small>Resource Tersinkron</small><strong>${r.resourcesCount} Item</strong></div>
          <div class="gch-kpi"><small>Sesi &amp; Peran Saat Ini</small><strong>${n(f)}</strong></div>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px">
          ${Object.entries(ie).map(([t,a])=>`<button type="button" class="gch-btn ${o.catFilter===t?"prim":""}" data-cat="${t}">${a}</button>`).join("")}
        </div>
        <div class="gch-grid">
          ${ce.map(t=>{const a=t.arena_status==="on",s=y.filter(c=>c.connector_slug===t.slug).length;return`
              <div class="gch-card ${a?"":"is-off"}">
                <div>
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:6px">
                    <strong style="font-size:14px">${n(t.name)}</strong>
                    <span class="gch-pill ${a?"on":"off"}">${a?"● ON":"○ OFF di Arena"}</span>
                  </div>
                  <div style="display:flex;gap:5px;flex-wrap:wrap;margin-bottom:6px">
                    <span class="gch-pill cat">${n(t.category)}</span>
                    <span class="gch-pill cat">${s} item</span>
                  </div>
                  <p style="margin:0;color:#9fb0d0;font-size:12px">${n(t.summary||(a?"Terhubung live ke Postgres + layanan eksternal.":"Toggle OFF di Arena — sinkronisasi eksternal dijeda."))}</p>
                </div>
                <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center">
                  ${t.external_url?`<a class="gch-btn" href="${n(t.external_url)}" target="_blank" rel="noopener noreferrer">Buka ↗</a>`:""}
                  <button type="button" class="gch-btn ${a?"prim":""}" data-ping="${n(t.slug)}">${t.slug==="github"?"Periksa GitHub (Baca Saja)":(a?"Ping Sync":"Uji Standby OFF")}</button>
                </div>
              </div>
            `}).join("")}
        </div>
        <div class="gch-box" style="margin-top:14px;border-color:rgba(56,189,248,.38)">
          <strong style="color:#7dd3fc">WordPress CMS (${A?"ON · gio910gerai.wordpress.com":"Standby OFF"}) &amp; Standby OFF (${n(T)})</strong>
          <p style="color:#9fb0d0;font-size:12px;margin:4px 0 8px">WordPress CMS aktif terhubung ke <code>gio910gerai.wordpress.com</code> untuk menyimpan &amp; menyinkronkan artikel/draf ke Postgres, sedangkan <b>${n(T)}</b> dijeda di Arena (antrean arsip tetap siap di Postgres).</p>
          <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center">
            <input id="gch-wp-title" class="gch-inp" placeholder="Judul artikel / draf WordPress (salimslamet0)…" style="flex:1 1 220px" />
            <input id="gch-wp-content" class="gch-inp" placeholder="Ringkasan isi artikel…" style="flex:1 1 220px" />
            <button type="button" class="gch-btn ${A?"prim":""}" id="gch-wp-draft">${A?"Kirim Draft WordPress Live":"Simpan Draft WordPress (OFF)"}</button>
            <button type="button" class="gch-btn" id="gch-dbx-standby">Uji Antrean Dropbox (OFF)</button>
          </div>
        </div>
      `;else if(o.activeTab==="linear_notion"){const t=y.filter(c=>c.connector_slug==="linear"),a=y.filter(c=>c.connector_slug==="notion"),s=["Todo","In Progress","In Review","Done"];w=`
        <h3 style="margin:0 0 8px;color:var(--gio-accent,#7dd3fc);font-size:15px">Linear Issues (${t.length}) — Project GIO910</h3>
        ${h.canMutateLinear?"":`<div class="gch-note warn">Masuk sebagai <b>Staf / Manajemen / Pemilik</b> untuk mengubah status, menambah catatan, atau membuat issue Linear &amp; Notion (saat ini: <b>${n(f)}</b>).</div>`}
        <div class="gch-box">
          <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center">
            <input id="gch-lin-title" class="gch-inp" placeholder="Judul issue Linear baru (otomatis masuk Tugas Portal)…" style="flex:1 1 240px" />
            <select id="gch-lin-prio" class="gch-sel">
              <option value="high">Prioritas Tinggi</option>
              <option value="medium" selected>Prioritas Sedang</option>
              <option value="low">Prioritas Rendah</option>
            </select>
            <button type="button" class="gch-btn prim" id="gch-lin-create">+ Buat Issue Linear</button>
          </div>
        </div>
        <table class="gch-tbl">
          <thead><tr><th>Kode</th><th>Judul</th><th>Status</th><th>Catatan</th><th>Aksi</th></tr></thead>
          <tbody>
            ${t.map(c=>{const k=Array.isArray(c.payload&&c.payload.notes)?c.payload.notes:[];return`
                <tr>
                  <td><a href="${n(c.url||"#")}" target="_blank" rel="noopener noreferrer" style="color:var(--gio-accent,#7dd3fc);font-weight:700">${n(c.external_id)}</a></td>
                  <td>${n(c.title)}</td>
                  <td><span class="gch-pill ${c.status==="Done"?"on":"cat"}">${n(c.status)}</span></td>
                  <td style="color:#9fb0d0;font-size:11.5px">${k.length?n(k[k.length-1].text):n(c.updated_by||"-")}</td>
                  <td>
                    <div style="display:flex;gap:4px;flex-wrap:wrap">
                      <select class="gch-sel" data-lin-sel="${n(c.external_id)}">
                        ${s.map(b=>`<option value="${b}" ${b===c.status?"selected":""}>${b}</option>`).join("")}
                      </select>
                      <button type="button" class="gch-btn prim" data-lin-save="${n(c.external_id)}">Simpan</button>
                      <button type="button" class="gch-btn" data-lin-note="${n(c.external_id)}">+ Catatan</button>
                    </div>
                  </td>
                </tr>
              `}).join("")}
          </tbody>
        </table>

        <h3 style="margin:18px 0 8px;color:var(--gio-accent,#7dd3fc);font-size:15px">Notion Workspace &amp; Katalog Terhubung (${a.length})</h3>
        <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px;align-items:center">
          <input id="gch-not-title" class="gch-inp" placeholder="Judul entri baru Notion + Dokumen Postgres" style="flex:1 1 220px" />
          <input id="gch-not-note" class="gch-inp" placeholder="Ringkasan catatan operasional" style="flex:1 1 220px" />
          <button type="button" class="gch-btn prim" id="gch-not-add">Tambah Entri Notion</button>
        </div>
        <table class="gch-tbl">
          <thead><tr><th>Tipe</th><th>Judul</th><th>Status</th><th>Diperbarui</th></tr></thead>
          <tbody>
            ${a.map(c=>`
              <tr>
                <td><a href="${n(c.url||"#")}" target="_blank" rel="noopener noreferrer" style="color:var(--gio-accent,#7dd3fc)">${n(c.resource_type)}</a></td>
                <td>${n(c.title)}</td>
                <td><span class="gch-pill on">${n(c.status)}</span></td>
                <td style="color:#9fb0d0;font-size:11.5px">${n(c.updated_by||"-")}</td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      `}else if(o.activeTab==="google_figma"){const t=y.filter(b=>String(b.connector_slug).startsWith("google_")||b.connector_slug==="gmail"),a=!h.canReadGmail,s=Array.isArray(l.colors)&&l.colors.length?l.colors:[{name:"Fuschia/100",hex:"#EF5DA8",styleId:"91:0"},{name:"Fuschia/80",hex:"#F178B6",styleId:"91:1"},{name:"Fuschia/60",hex:"#FCDDEC",styleId:"91:2"},{name:"Iris/100",hex:"#5D5FEF",styleId:"91:3"},{name:"Iris/80",hex:"#7879F1",styleId:"91:4"},{name:"Iris/60",hex:"#A5A6F6",styleId:"91:5"}],c=[{id:"default",label:"Default Sky (#38BDF8)"},{id:"fuschia-100",label:"Figma Fuschia 100 (#EF5DA8)"},{id:"iris-100",label:"Figma Iris 100 (#5D5FEF)"},{id:"fuschia-iris",label:"Figma Fuschia × Iris Duo"}],k=_&&_.kpis||{};w=`
        <h3 style="margin:0 0 8px;color:var(--gio-accent,#7dd3fc);font-size:15px">Figma Design System · <code>KIK's team library</code> (File <code>oiSuDVXhzfUzi0nSO7FFyB</code>)</h3>
        <div class="gch-swatches">
          ${s.map(b=>`<div class="gch-swatch"><span class="gch-chip" style="background:${n(b.hex)}"></span><div><b>${n(b.name)}</b><div style="color:#9fb0d0;font-size:11px">${n(b.hex)} · ${n(b.styleId||"")}</div></div></div>`).join("")}
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:14px;align-items:center">
          ${c.map(b=>`<button type="button" class="gch-btn ${(l.activePreset||"default")===b.id?"prim":""}" data-figma-preset="${b.id}">${b.label}</button>`).join("")}
          <button type="button" class="gch-btn ${l.useWorkSans?"prim":""}" id="gch-figma-font">Font Work Sans: ${l.useWorkSans?"AKTIF":"Default"}</button>
        </div>

        <div class="gch-box">
          <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px">
            <strong style="color:var(--gio-accent,#7dd3fc)">Google Slides · Deck Ringkasan untuk Pendiri (Live KPI 3101)</strong>
            <div style="display:flex;gap:6px;flex-wrap:wrap">
              <button type="button" class="gch-btn prim" id="gch-slides-sync">Sync KPI Live ke Slide Pendiri</button>
              <a class="gch-btn" href="${n(_&&_.deckUrl||"https://docs.google.com/presentation/d/1conQN26p44-ytRBNcnluTESzxVvYeSdxw_fvv4-EUY0/edit")}" target="_blank" rel="noopener noreferrer">Buka Deck ↗</a>
            </div>
          </div>
          <div class="gch-kpis" style="margin-bottom:0">
            <div class="gch-kpi"><small>Pendapatan 2026-11</small><strong>${I(k.pendapatanOperasional)}</strong></div>
            <div class="gch-kpi"><small>Ekuitas / Surplus 3101</small><strong style="color:#34d399">${I(k.ekuitas3101)}</strong></div>
            <div class="gch-kpi"><small>Payroll · e-Faktur · DAO</small><strong>${k.payrollCount||183} · ${k.fakturCount||7} · ${k.daoProposals||2}</strong></div>
            <div class="gch-kpi"><small>Rantai Audit SHA-256</small><strong style="color:#6ee7b7">${k.auditRows||0} baris (putus: ${k.auditBroken||0})</strong></div>
          </div>
        </div>

        <div class="gch-box">
          <strong style="color:var(--gio-accent,#7dd3fc);display:block;margin-bottom:8px">Aksi Cepat 6 Konektor Google Workspace (Live Postgres ↔ Google)</strong>
          <div style="display:grid;gap:8px">
            <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center">
              <select id="gch-sh-mod" class="gch-sel">
                <option value="gl">Google Sheets: Neraca Saldo &amp; Closing 3101</option>
                <option value="pajak">Google Sheets: PPN &amp; e-Faktur</option>
                <option value="payroll">Google Sheets: Payroll 183 Personel</option>
                <option value="deposits">Google Sheets: Deposit Tenant 2101</option>
                <option value="po">Google Sheets: Procurement PO Vendor</option>
                <option value="copyhub">Google Sheets: Transaksi Copy Hub MEMBER30</option>
                <option value="dao">Google Sheets: Proposal DAO (Hybrid &amp; Governor)</option>
                <option value="aset">Google Sheets: Inventaris &amp; Aset Kantor AI</option>
              </select>
              <button type="button" class="gch-btn prim" id="gch-sh-sync">Sync Sheets + Unduh CSV</button>
              <button type="button" class="gch-btn" id="gch-ws-backup">Backup Snapshot → Drive</button>
              <button type="button" class="gch-btn" id="gch-ws-verify">Uji Backup &amp; SHA-256</button>
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center">
              <input id="gch-doc-title" class="gch-inp" placeholder="Judul Memo Google Docs…" style="flex:1 1 200px" />
              <input id="gch-doc-body" class="gch-inp" placeholder="Isi ringkasan memo…" style="flex:1 1 240px" />
              <button type="button" class="gch-btn" id="gch-doc-create">Buat Memo Docs</button>
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center">
              <input id="gch-cal-title" class="gch-inp" placeholder="Judul Agenda Calendar / Ruang Meet…" style="flex:1 1 220px" />
              <button type="button" class="gch-btn" id="gch-cal-meet">+ Jadwalkan Calendar + Meet</button>
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center">
              <input id="gch-gm-to" class="gch-inp" placeholder="Email tujuan Gmail…" style="width:180px" />
              <input id="gch-gm-subj" class="gch-inp" placeholder="Subjek email…" style="flex:1 1 180px" />
              <input id="gch-gm-body" class="gch-inp" placeholder="Pesan singkat…" style="flex:1 1 180px" />
              <button type="button" class="gch-btn" id="gch-gm-send">Catat Outbox + Buka Gmail</button>
            </div>
          </div>
        </div>

        <h3 style="margin:0 0 8px;color:var(--gio-accent,#7dd3fc);font-size:15px">Registri Google Workspace Sync (${t.length} item aktif)</h3>
        ${a?`<div class="gch-note warn">Subjek &amp; isi email Gmail disembunyikan untuk peran <b>${n(f)}</b> (khusus Pemilik / Manajemen / Auditor).</div>`:""}
        <table class="gch-tbl">
          <thead><tr><th>Layanan</th><th>Judul</th><th>Status</th><th>Tautan</th></tr></thead>
          <tbody>
            ${t.slice(0,60).map(b=>`
              <tr>
                <td><span class="gch-pill cat">${n(b.connector_slug)}</span></td>
                <td>${n(b.title)}</td>
                <td><span class="gch-pill on">${n(b.status)}</span></td>
                <td>${b.url?`<a class="gch-btn" href="${n(b.url)}" target="_blank" rel="noopener noreferrer">Buka ↗</a>`:"-"}</td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      `}else if(o.activeTab==="events_config"){const t=o.configs||[];w=`
        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px">
          <h3 style="margin:0;color:var(--gio-accent,#7dd3fc);font-size:15px">Log Sinkronisasi Konektor (${x.length})</h3>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <button type="button" class="gch-btn prim" id="gch-supa-health">Verifikasi Supabase 68 Tabel (36 Realtime)</button>
            <button type="button" class="gch-btn" id="gch-vercel-ping">Uji Proxy Vercel (/api/connectors?sub=health)</button>
          </div>
        </div>
        ${x.length?`
          <table class="gch-tbl">
            <thead><tr><th>Waktu</th><th>Konektor</th><th>Aksi</th><th>Status</th><th>Aktor</th></tr></thead>
            <tbody>
              ${x.slice(0,20).map(a=>`
                <tr>
                  <td style="font-size:11.5px;color:#9fb0d0">${n(String(a.created_at||"").replace("T"," ").slice(0,19))}</td>
                  <td><span class="gch-pill cat">${n(a.connector_slug)}</span></td>
                  <td><code>${n(a.action)}</code></td>
                  <td><span class="gch-pill ${a.status==="paused_in_arena"?"off":"on"}">${n(a.status)}</span></td>
                  <td>${n(a.actor_name||"-")}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        `:'<div class="gch-note warn">Masuk sesi login untuk melihat riwayat log konektor detail &amp; webhook.</div>'}

        <h3 style="margin:18px 0 8px;color:var(--gio-accent,#7dd3fc);font-size:15px">Runtime Configuration Registry (${t.length})</h3>
        ${f!=="Pemilik"?'<div class="gch-note warn">Hanya peran <b>Pemilik</b> yang dapat mengubah konfigurasi runtime via <code>POST /api/config</code>.</div>':`
          <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px;align-items:center">
            <select id="gch-cfg-key" class="gch-sel">
              <option value="SESSION_HOURS">SESSION_HOURS</option>
              <option value="OTP_TTL_SEC">OTP_TTL_SEC</option>
              <option value="OTP_MAX_REQ_15MIN">OTP_MAX_REQ_15MIN</option>
              <option value="PIN_MAX_FAIL">PIN_MAX_FAIL</option>
              <option value="PIN_LOCK_MIN">PIN_LOCK_MIN</option>
            </select>
            <input id="gch-cfg-val" class="gch-inp" placeholder="Nilai baru (mis. 8)" />
            <button type="button" class="gch-btn prim" id="gch-cfg-save">Simpan Konfigurasi (/api/config)</button>
          </div>
        `}
        ${t.length?`
          <table class="gch-tbl">
            <thead><tr><th>Kunci</th><th>Kategori</th><th>Nilai</th><th>Diperbarui</th></tr></thead>
            <tbody>
              ${t.slice(0,16).map(a=>`
                <tr>
                  <td><code>${n(a.key)}</code></td>
                  <td>${n(a.category||"-")}</td>
                  <td style="max-width:340px;overflow-wrap:anywhere;font-size:11.5px;color:#cbd5e1">${n(typeof a.value=="string"?a.value:JSON.stringify(a.value))}</td>
                  <td style="font-size:11px;color:#9fb0d0">${n(String(a.updated_at||"").slice(0,10))}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        `:""}
      `}e.innerHTML=`
      <div class="gch-head">
        <div>
          <strong style="font-size:15px;color:var(--gio-accent,#7dd3fc)">Hub Konektor Ekosistem GIO910 · ${r.total} Aplikasi (${r.on} ON · ${r.off} OFF)</strong>
          <div style="font-size:12px;color:#9fb0d0">Semua konektor aktif mengelola fitur nyata web: Postgres ↔ Linear, Notion, Google Workspace, Figma &amp; Vercel</div>
        </div>
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
          <button type="button" class="gch-btn" data-gch-refresh="1">Segarkan Data</button>
          ${p?'<button type="button" class="gch-btn" data-gch-close="1">Tutup ✕</button>':'<button type="button" class="gch-btn prim" data-gch-open-modal="1">Layar Penuh ↗</button>'}
        </div>
      </div>
      <div class="gch-tabs">
        <button type="button" class="gch-tab ${o.activeTab==="connectors"?"is-active":""}" data-gch-tab="connectors">1 · Semua Konektor (${r.total})</button>
        <button type="button" class="gch-tab ${o.activeTab==="linear_notion"?"is-active":""}" data-gch-tab="linear_notion">2 · Linear &amp; Notion</button>
        <button type="button" class="gch-tab ${o.activeTab==="google_figma"?"is-active":""}" data-gch-tab="google_figma">3 · Google Workspace &amp; Figma</button>
        <button type="button" class="gch-tab ${o.activeTab==="events_config"?"is-active":""}" data-gch-tab="events_config">4 · Log, Supabase, Vercel &amp; Config</button>
      </div>
      <div class="gch-body">${le}${w}</div>
    `,e.querySelectorAll("[data-gch-tab]").forEach(t=>{t.onclick=()=>{o.activeTab=t.dataset.gchTab,o.feedback=null,d()}}),e.querySelectorAll("[data-cat]").forEach(t=>{t.onclick=()=>{o.catFilter=t.dataset.cat,d()}});const j=e.querySelector("[data-gch-refresh]");j&&(j.onclick=async()=>{await u(),d()});const B=e.querySelector("[data-gch-close]");B&&(B.onclick=()=>v.classList.remove("is-open"));const K=e.querySelector("[data-gch-open-modal]");K&&(K.onclick=()=>G(o.activeTab)),e.querySelectorAll("[data-ping]").forEach(t=>{t.onclick=async()=>{const a=t.dataset.ping;if(a==="github"){t.disabled=true;try{const opts={headers:{Accept:"application/vnd.github+json"},signal:AbortSignal.timeout(15000)};const responses=await Promise.all([fetch("https://api.github.com/repos/Slam691410/gio910",opts),fetch("https://api.github.com/repos/Slam691410/gio910/commits/main",opts)]);if(responses.some(r=>!r.ok))throw Error("GitHub API HTTP "+responses.find(r=>!r.ok).status+"; coba lagi nanti jika batas akses publik tercapai.");const [repo,commit]=await Promise.all(responses.map(r=>r.json()));o.feedback={ok:true,text:"GitHub API terverifikasi: "+repo.full_name+" | branch "+repo.default_branch+" | commit "+String(commit.sha||"").slice(0,7)+" | Mode baca saja; bukan izin push atau sinkronisasi otomatis.",link:commit.html_url}}catch(err){o.feedback={ok:false,text:"Pemeriksaan GitHub gagal: "+err.message}}finally{t.disabled=false}d();return}try{const s=await g("POST","/api/connectors/action",{connector:a,action:"sync_ping"});o.feedback={ok:!s.paused,warn:!!s.paused,text:s.message||"Sinkronisasi selesai."},await u()}catch(s){o.feedback={ok:!1,text:s.message}}d()}});const U=e.querySelector("#gch-wp-draft");U&&(U.onclick=async()=>{const t=(e.querySelector("#gch-wp-title")?.value||"").trim()||"Artikel Rilis Produk GIO910",a=(e.querySelector("#gch-wp-content")?.value||"").trim();try{const s=await g("POST","/api/connectors/action",{connector:"wordpress",action:"publish_draft",payload:{title:t,content:a}});o.feedback={ok:!s.paused,warn:!!s.paused,text:s.message,link:s.resource&&s.resource.url||s.postUrl},await u()}catch(s){o.feedback={ok:!1,text:s.message}}d()});const M=e.querySelector("#gch-dbx-standby");M&&(M.onclick=async()=>{try{const t=await g("POST","/api/connectors/action",{connector:"dropbox",action:"archive_standby",payload:{target:"backup-snapshot"}});o.feedback={ok:!0,warn:!0,text:t.message},await u()}catch(t){o.feedback={ok:!1,text:t.message}}d()});const R=e.querySelector("#gch-lin-create");R&&(R.onclick=async()=>{const t=(e.querySelector("#gch-lin-title")?.value||"").trim(),a=e.querySelector("#gch-lin-prio")?.value||"medium";try{const s=await g("POST","/api/connectors/action",{connector:"linear",action:"create_issue",payload:{title:t,priority:a}});o.feedback={ok:!0,text:s.message},await u()}catch(s){o.feedback={ok:!1,text:s.message}}d()}),e.querySelectorAll("[data-lin-save]").forEach(t=>{t.onclick=async()=>{const a=t.dataset.linSave,s=e.querySelector(`[data-lin-sel="${a}"]`),c=s?s.value:"Done";try{const k=await g("POST","/api/connectors/action",{connector:"linear",action:"update_status",payload:{id:a,status:c}});o.feedback={ok:!0,text:k.message||"Status Linear diperbarui."},await u()}catch(k){o.feedback={ok:!1,text:k.message}}d()}}),e.querySelectorAll("[data-lin-note]").forEach(t=>{t.onclick=async()=>{const a=t.dataset.linNote,s=window.prompt(`Tambah catatan pada ${a}:`,"Diverifikasi via Hub Konektor GIO910");if(s){try{const c=await g("POST","/api/connectors/action",{connector:"linear",action:"add_note",payload:{id:a,note:s}});o.feedback={ok:!0,text:c.message},await u()}catch(c){o.feedback={ok:!1,text:c.message}}d()}}});const q=e.querySelector("#gch-not-add");q&&(q.onclick=async()=>{const t=(e.querySelector("#gch-not-title")?.value||"").trim(),a=(e.querySelector("#gch-not-note")?.value||"").trim();try{const s=await g("POST","/api/connectors/action",{connector:"notion",action:"add_entry",payload:{title:t,note:a}});o.feedback={ok:!0,text:s.message||"Entri Notion ditambahkan."},await u()}catch(s){o.feedback={ok:!1,text:s.message}}d()}),e.querySelectorAll("[data-figma-preset]").forEach(t=>{t.onclick=async()=>{const a=t.dataset.figmaPreset;S(a,null);try{const s=await g("POST","/api/connectors/action",{connector:"figma",action:"apply_theme",payload:{preset:a}});o.feedback={ok:!0,text:s.message||"Tema Figma '"+a+"' diterapkan."},await u()}catch{o.feedback={ok:!0,warn:!0,text:"Pratinjau lokal tema Figma '"+a+"' aktif di semua komponen web (masuk untuk menyimpan global ke Postgres)."}}d()}});const z=e.querySelector("#gch-figma-font");z&&(z.onclick=async()=>{const a=!(document.documentElement.getAttribute("data-gio-figma-font")==="work-sans");S(l.activePreset||"default",{...l,useWorkSans:a});try{const s=await g("POST","/api/connectors/action",{connector:"figma",action:"apply_theme",payload:{preset:l.activePreset||"default",useWorkSans:a}});o.feedback={ok:!0,text:s.message},await u()}catch{o.feedback={ok:!0,warn:!0,text:"Font Work Sans lokal "+(a?"diaktifkan.":"dimatikan.")}}d()});const H=e.querySelector("#gch-slides-sync");H&&(H.onclick=async()=>{try{const t=await g("POST","/api/connectors/action",{connector:"google_slides",action:"sync_deck",payload:{}});o.feedback={ok:!0,text:t.message,link:t.deck&&t.deck.deckUrl},await u()}catch(t){o.feedback={ok:!1,text:t.message}}d()});const W=e.querySelector("#gch-sh-sync");W&&(W.onclick=async()=>{const t=e.querySelector("#gch-sh-mod")?.value||"gl";try{const a=await g("POST","/api/connectors/action",{connector:"google_sheets",action:"sync_ledger",payload:{module:t}});a.csv&&E(`gio910-${t}-live.csv`,a.csv),o.feedback={ok:!0,text:a.message,link:a.workbookUrl||a.spreadsheetUrl},await u()}catch(a){o.feedback={ok:!1,text:a.message}}d()});const J=e.querySelector("#gch-doc-create");J&&(J.onclick=async()=>{const t=(e.querySelector("#gch-doc-title")?.value||"").trim(),a=(e.querySelector("#gch-doc-body")?.value||"").trim();try{const s=await g("POST","/api/connectors/action",{connector:"google_docs",action:"create_memo",payload:{title:t,content:a}});o.feedback={ok:!0,text:s.message,link:s.doc&&s.doc.url},await u()}catch(s){o.feedback={ok:!1,text:s.message}}d()});const V=e.querySelector("#gch-cal-meet");V&&(V.onclick=async()=>{const t=(e.querySelector("#gch-cal-title")?.value||"").trim()||"Rapat Koordinasi GIO910";try{const a=await g("POST","/api/connectors/action",{connector:"google_calendar",action:"create_meet",payload:{title:t}});o.feedback={ok:!0,text:a.message,link:a.event&&(a.event.meetingUri||a.event.htmlLink)},await u()}catch(a){o.feedback={ok:!1,text:a.message}}d()});const X=e.querySelector("#gch-gm-send");X&&(X.onclick=async()=>{const t=(e.querySelector("#gch-gm-to")?.value||"").trim(),a=(e.querySelector("#gch-gm-subj")?.value||"").trim(),s=(e.querySelector("#gch-gm-body")?.value||"").trim();try{const c=await g("POST","/api/connectors/action",{connector:"gmail",action:"send_outbox",payload:{to:t,subject:a,body:s}});o.feedback={ok:!0,text:c.message,link:c.gmailComposeUrl},await u()}catch(c){o.feedback={ok:!1,text:c.message}}d()});const Y=e.querySelector("#gch-ws-backup");Y&&(Y.onclick=async()=>{try{const a=(await g("POST","/api/workspace",{op:"backup.toDrive",payload:{}})).data||{};o.feedback={ok:!0,text:`Backup Postgres + Drive tersimpan (${a.name}, ${a.totalRows} baris).`,link:a.driveUrl},await u()}catch(t){o.feedback={ok:!1,text:t.message}}d()});const Q=e.querySelector("#gch-ws-verify");Q&&(Q.onclick=async()=>{try{const a=(await g("POST","/api/workspace",{op:"backup.test",payload:{}})).data||{},s=a.auditChain?a.auditChain.broken:0;o.feedback={ok:!!a.ok,text:`Uji backup ${a.ok?"LULUS":"GAGAL"} · ${(a.tables||[]).length} tabel · SHA-256 putus: ${s}.`}}catch(t){o.feedback={ok:!1,text:t.message}}d()});const Z=e.querySelector("#gch-supa-health");Z&&(Z.onclick=async()=>{try{const t=await g("POST","/api/connectors/action",{connector:"supabase",action:"verify_health",payload:{}});o.feedback={ok:!0,text:t.message},await u()}catch(t){o.feedback={ok:!1,text:t.message}}d()});const ee=e.querySelector("#gch-vercel-ping");ee&&(ee.onclick=async()=>{try{const t=await fetch("/api/connectors?sub=health"),a=await t.json();o.feedback={ok:t.ok,text:`Proxy Vercel OK (HTTP ${t.status}) -> gio910-api ${a.version||""} (${a.integrations?.connectors_on||12} ON, ${a.integrations?.dao_proposals||0} DAO, ${a.integrations?.seo_leads||0} SEO leads).`}}catch(t){o.feedback={ok:!1,text:"Proxy Vercel gagal: "+t.message}}d()});const te=e.querySelector("#gch-cfg-save");te&&(te.onclick=async()=>{const t=e.querySelector("#gch-cfg-key")?.value,a=(e.querySelector("#gch-cfg-val")?.value||"").trim();let s=a;/^\d+(\.\d+)?$/.test(a)&&(s=Number(a));try{await g("POST","/api/config",{key:t,value:s}),o.feedback={ok:!0,text:`Konfigurasi ${t} = ${s} tersimpan di Postgres.`},await u()}catch(c){o.feedback={ok:!1,text:c.message}}d()})}function d(){const e=document.getElementById("gio-connectors-mount");e&&(e.className="gch-inline",D(e,!1)),v.classList.contains("is-open")&&D(document.getElementById("gio-conn-modal-inner"),!0)}async function G(e){e&&(o.activeTab=e),o.feedback=null,v.classList.add("is-open"),d(),await u(),d()}window.__KAI_OPEN_CONNECTORS_HUB__=G,window.addEventListener("kai-session-change",()=>{u().then(d)});let C=null;const ne=new Set(["gio_connectors","gio_connector_resources","gio_connector_events","seo_leads","dao_proposals","copyhub_orders","documents","gio_tasks"]);window.addEventListener("gio-realtime-update",e=>{if(!(v.classList.contains("is-open")||!!document.getElementById("gio-connectors-mount")))return;const i=e&&e.detail||{};if(i.kind!=="ws_event"||i.table&&!ne.has(i.table))return;const r=document.activeElement;r&&r.closest&&(r.closest("#gio-conn-modal")||r.closest("#gio-connectors-mount"))&&(r.tagName==="INPUT"||r.tagName==="TEXTAREA"||r.tagName==="SELECT")||(clearTimeout(C),C=setTimeout(()=>{u().then(d)},650))}),N(),(async()=>(await u(),d()))()})();
