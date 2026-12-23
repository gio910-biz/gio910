(()=>{"use strict";const p=(()=>{try{return window.self!==window.top}catch{return!0}})(),h=/[?&]embedded=wrapper\b/.test(location.search);if(p||h)return;function m(){if(typeof window.__KAI_BASE_PREFIX__=="string")return window.__KAI_BASE_PREFIX__;const e=document.currentScript||Array.from(document.scripts).find(t=>/kai-unified-hub\.js/.test(t.src||""));if(e&&e.getAttribute("src")){const t=e.getAttribute("src");if(t.startsWith("/aset/assets/"))return"../../";if(t.startsWith("/aset/assets/"))return"../";if(t.startsWith("/aset/assets/"))return""}const n=location.pathname;return/\/(dao\/(full|hybrid)|wrappers\/opsi1)\//.test(n)?"../../":/\/(pages|gas-mobile|seo)\//.test(n)?"../":""}const r=m(),k=window.__KAI_UNIFIED_MODULES__&&window.__KAI_UNIFIED_MODULES__.length?window.__KAI_UNIFIED_MODULES__:[{id:"portal",label:"Portal Kantor AI",path:"index.html"},{id:"mobile",label:"Mobile Portal",path:"/halaman/gas-mobile/Index.html"},{id:"copyhub",label:"Copy Hub \xB7 5 Mode",path:"/halaman/copy-hub/copy-hub.html"},{id:"daohybrid",label:"Hybrid DAO",path:"/halaman/dao/hybrid/dao-hybrid-widget.html"},{id:"daofull",label:"Full DAO",path:"/halaman/dao/full/dao-full-console.html"},{id:"seo",label:"Widget SEO",path:"/halaman/seo/widget-ig-freename-kontak.html"},{id:"ekosistem",label:"Pusat Ekosistem",path:"/halaman/ekosistem/ekosistem.html"}];function f(){const e=location.pathname.toLowerCase();return e.endsWith("/halaman/ekosistem/ekosistem.html")?"ekosistem":e.endsWith("/halaman/copy-hub/copy-hub.html")?"copyhub":e.includes("/dao/hybrid/")?"daohybrid":e.includes("/dao/full/")?"daofull":e.includes("/seo/")?"seo":e.includes("/gas-mobile/")?"mobile":e.includes("/wrappers/")?"wrapper":"portal"}function b(){const e=location.pathname.toLowerCase();return/(?:^\/$|\/index\.html$|\/gas-mobile(?:\/|$)|\/pages\/)/i.test(e)}function l(){if(document.getElementById("kuh-diag-modal"))return;if(!b()&&!document.getElementById("kai-unified-hub")){const t=document.createElement("nav");t.id="kai-unified-hub",t.setAttribute("aria-label","Navigasi Kembali ke Portal Terpadu GIO910");const i=document.createElement("div");i.className="kuh-left";const o=document.createElement("a");o.className="kuh-brand",o.href=r+"index.html",o.textContent="\u2190 Kembali ke Portal Terpadu GIO910",i.appendChild(o);const s=document.createElement("div");s.className="kuh-right";const a=document.createElement("button");a.type="button",a.id="kuh-supa-pill",a.className="kuh-supa-btn",a.innerHTML='<span class="kuh-dot"></span><span id="kuh-supa-text">Supabase Live</span>',a.addEventListener("click",_),s.appendChild(a),t.appendChild(i),t.appendChild(s),document.body&&document.body.insertBefore(t,document.body.firstChild)}const n=document.createElement("div");n.id="kuh-diag-modal",n.innerHTML=`
      <div class="kuh-card" role="dialog" aria-modal="true" aria-labelledby="kuh-diag-title">
        <h3 id="kuh-diag-title">Status Backend Supabase &amp; Proyek Terpadu GIO910</h3>
        <p style="font-size:13px;color:#94a3b8;margin:0 0 10px">
          Endpoint Edge Function: <code style="color:#7dd3fc">gio910-api</code> (<code>bhgaryezfehvfrhzlgaa</code>)
        </p>
        <pre id="kuh-diag-json">Memuat status...</pre>
        <div class="kuh-actions">
          <button type="button" class="primary" id="kuh-retest-btn">Uji Ulang /api/health</button>
          <button type="button" id="kuh-open-conn-btn">Hub Konektor (14)</button>
          <a class="kuh-act" href="${r}ekosistem.html">Buka Pusat Ekosistem</a>
          <button type="button" id="kuh-close-btn">Tutup</button>
        </div>
      </div>`,n.addEventListener("click",t=>{t.target===n&&n.classList.remove("is-open")}),document.body.appendChild(n),n.querySelector("#kuh-close-btn").addEventListener("click",()=>n.classList.remove("is-open")),n.querySelector("#kuh-open-conn-btn").addEventListener("click",()=>{n.classList.remove("is-open"),window.__KAI_OPEN_CONNECTORS_HUB__?window.__KAI_OPEN_CONNECTORS_HUB__("connectors"):location.href=r+"/halaman/ekosistem/ekosistem.html#gio-connectors-mount"}),n.querySelector("#kuh-retest-btn").addEventListener("click",async()=>{n.querySelector("#kuh-diag-json").textContent="Menghubungi Supabase gio910-api...";const t=await d();u(t)}),window.__KAI_OPEN_DIAG_MODAL__=_,d()}async function d(){if(window.__KAI_SUPABASE_BRIDGE__&&window.__KAI_SUPABASE_BRIDGE__.checkHealth){const o=await window.__KAI_SUPABASE_BRIDGE__.checkHealth(!0);return c(o),o}const e=String(window.__KAI_SUPABASE_API_URL__||"https://bhgaryezfehvfrhzlgaa.supabase.co/functions/v1/gio910-api").replace(/\/+$/,""),n=String(window.__KAI_SUPABASE_ANON_KEY__||""),t=performance.now();let i;try{const s=await(await fetch(e+"/api/health",{headers:{apikey:n,Authorization:"Bearer "+n}})).json();i={ok:!!(s&&(s.status==="healthy"||s.success)),latencyMs:Math.round(performance.now()-t),version:s.version||"1.2.0",integrations:s.integrations||{},error:null}}catch(o){i={ok:!1,latencyMs:Math.round(performance.now()-t),error:o.message||String(o)}}return c(i),i}function c(e){const n=document.getElementById("kuh-supa-pill"),t=document.getElementById("kuh-supa-text");!n||!t||!e||(n.classList.remove("is-ok","is-err"),e.ok?(n.classList.add("is-ok"),t.textContent="Supabase Live \xB7 v"+(e.version||"1.2.0")+" ("+e.latencyMs+"ms)"):(n.classList.add("is-err"),t.textContent="Supabase Offline (Fallback Lokal)"))}function u(e){const n=document.getElementById("kuh-diag-json");if(!n)return;let t="Publik / Belum Login";try{const i=JSON.parse(sessionStorage.getItem("hi_session_v1")||"null");i&&i.token&&(t=window.__KAI_SUPABASE_BRIDGE__&&window.__KAI_SUPABASE_BRIDGE__.isLiveSession(i.token)?"Sesi Live Supabase Postgres ("+(i.user&&i.user.Tier)+")":"Sesi Fallback Lokal ("+(i.user&&i.user.Tier)+")")}catch{}n.textContent=JSON.stringify({unifiedVersion:window.__KAI_UNIFIED_VERSION__||"2026.11.30-v843-unified-ecosystem",supabaseApi:window.__KAI_SUPABASE_API_URL__||"https://bhgaryezfehvfrhzlgaa.supabase.co/functions/v1/gio910-api",health:e,sessionMode:t},null,2)}async function _(){const e=document.getElementById("kuh-diag-modal");if(!e)return;e.classList.add("is-open");const n=window.__KAI_SUPABASE_BRIDGE__&&window.__KAI_SUPABASE_BRIDGE__.getHealth&&window.__KAI_SUPABASE_BRIDGE__.getHealth().checkedAt?window.__KAI_SUPABASE_BRIDGE__.getHealth():await d();u(n)}window.addEventListener("kai-supabase-health",e=>{e&&e.detail&&c(e.detail)}),window.addEventListener("gio-realtime-update",e=>{const t=(e&&e.detail||{}).store||{},i=document.getElementById("kuh-conn-text");if(i&&t.connectorsData&&t.connectorsData.summary){const a=t.connectorsData.summary;i.textContent="Konektor "+a.on+"/"+a.total+" ON"}const o=document.getElementById("kuh-supa-text"),s=document.getElementById("kuh-supa-pill");o&&s&&t.wsStatus==="connected"&&t.overview&&(s.classList.remove("is-err"),s.classList.add("is-ok"),o.textContent="Supabase WS \xB7 "+(t.subscribedTables||36)+"T Live")}),document.readyState==="loading"?document.addEventListener("DOMContentLoaded",l):l()})();
;(function(){
  try {
    if (window.self !== window.top) return;
    var CAMS = {
      'CAM-01': { floor: 'Lantai 1', room: 'Lobby Utama & Resepsionis', zone: 'Publik · Akses Kartu' },
      'CAM-02': { floor: 'Lantai 1', room: 'Koridor Verifikasi e-KYC', zone: 'Keamanan Biometrik' },
      'CAM-03': { floor: 'Lantai 2', room: 'Operasional & Akuntansi 3101', zone: 'Buku Besar & Treasury' },
      'CAM-04': { floor: 'Lantai 2', room: 'Command Center Kantor AI', zone: 'Monitoring 30 Agent & 14 Konektor' },
      'CAM-05': { floor: 'Lantai 3', room: 'Lab Quant & Risiko Portofolio', zone: '183 Aset Holding' },
      'CAM-06': { floor: 'Lantai 3', room: 'Node Web3 & DAO Governance', zone: '16 Chain · Safe Multisig' },
      'CAM-07': { floor: 'Lantai 4', room: 'Executive Boardroom Pendiri', zone: 'Akses Tier-1 Terbatas' },
      'CAM-08': { floor: 'Lantai 4', room: 'Vault Audit SHA-256 & Arsip', zone: 'Compliance & Legal' }
    };
    function getParamCam() {
      var p = new URLSearchParams(location.search).get('camera');
      return p ? String(p).trim().toUpperCase() : '';
    }
    function renderCamHud(camId) {
      if (!camId) return;
      var meta = CAMS[camId] || { floor: 'Kantor AI 4 Lantai', room: 'Kamera ' + camId, zone: 'Monitoring Operasional GIO910' };
      var el = document.getElementById('kuh-cam-hud');
      if (!el) {
        el = document.createElement('aside');
        el.id = 'kuh-cam-hud';
        el.setAttribute('aria-label', 'Deep-Link Kamera Kantor AI GIO910');
        el.style.cssText = 'position:fixed;right:14px;bottom:14px;z-index:9998;width:305px;max-width:calc(100vw - 28px);background:rgba(11,18,32,0.95);color:#e8eefc;border:1px solid rgba(56,189,248,0.45);border-radius:14px;padding:12px 14px;box-shadow:0 14px 36px rgba(0,0,0,0.45);font:12px/1.45 system-ui,-apple-system,sans-serif;backdrop-filter:blur(10px)';
        document.body.appendChild(el);
      }
      var opts = Object.keys(CAMS).map(function(k){
        return '<option value="'+k+'"'+(k===camId?' selected':'')+'>'+k+' · '+CAMS[k].floor+'</option>';
      }).join('');
      var ts = new Date().toLocaleTimeString('id-ID', { hour12: false });
      el.innerHTML =
        '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px">' +
          '<div style="display:flex;align-items:center;gap:6px;font-weight:700;color:#7dd3fc">' +
            '<span style="width:8px;height:8px;border-radius:50%;background:#34d399;display:inline-block;box-shadow:0 0 8px #34d399"></span>' +
            '<span>CCTV Deep-Link · ' + camId + '</span>' +
          '</div>' +
          '<button type="button" id="kuh-cam-close" aria-label="Tutup panel kamera" style="background:transparent;border:0;color:#94a3b8;cursor:pointer;font-size:15px;line-height:1;padding:2px 4px">×</button>' +
        '</div>' +
        '<div style="font-weight:600;color:#f8fafc;margin-bottom:2px">' + meta.floor + ' — ' + meta.room + '</div>' +
        '<div style="color:#9fb0d0;font-size:11px;margin-bottom:8px">Zona: ' + meta.zone + ' · Feed ' + ts + ' WIB · Hash ' + (location.hash || '#kantor') + '</div>' +
        '<div style="display:flex;gap:6px;align-items:center">' +
          '<select id="kuh-cam-select" style="flex:1;background:#121d33;color:#e8eefc;border:1px solid rgba(148,163,184,0.3);border-radius:8px;padding:5px 8px;font-size:11.5px">' + opts + '</select>' +
          '<button type="button" id="kuh-cam-copy" style="background:#1c2c4d;color:#dbeafe;border:1px solid #2b4370;border-radius:8px;padding:5px 9px;font-size:11px;cursor:pointer;font-weight:600">Salin URL</button>' +
        '</div>';
      el.querySelector('#kuh-cam-close').onclick = function(){ el.remove(); };
      el.querySelector('#kuh-cam-select').onchange = function(ev){
        var next = ev.target.value;
        var u = new URL(location.href);
        u.searchParams.set('camera', next);
        history.replaceState(null, '', u.toString());
        renderCamHud(next);
      };
      el.querySelector('#kuh-cam-copy').onclick = function(ev){
        if (navigator.clipboard) navigator.clipboard.writeText(location.href).catch(function(){});
        ev.target.textContent = 'Tersalin ✓';
        setTimeout(function(){ ev.target.textContent = 'Salin URL'; }, 1400);
      };
      window.__KAI_ACTIVE_CAMERA__ = Object.assign({ id: camId }, meta);
      window.dispatchEvent(new CustomEvent('gio-camera-focus', { detail: window.__KAI_ACTIVE_CAMERA__ }));
    }
    function initCam(){ var c = getParamCam(); if (c) renderCamHud(c); }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initCam);
    else initCam();
    window.addEventListener('popstate', initCam);
  } catch (_) {}
})();
