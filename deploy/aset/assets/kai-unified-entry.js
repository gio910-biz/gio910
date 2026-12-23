(function(){'use strict';if(window.__KAI_ENTRY__)return;
const KEY='hi_session_v1',UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const set=Storage.prototype.setItem,remove=Storage.prototype.removeItem,id=crypto.randomUUID(),channel=typeof BroadcastChannel==='function'?new BroadcastChannel('gio910-shared-identity-v1'):null,states=new WeakMap(),monitors=new Map();let suppress=false,revision=0;
function read(){try{const s=JSON.parse(sessionStorage.getItem(KEY)||'null');return s&&UUID.test(s.token||'')&&s.user&&(!s.exp||s.exp>Date.now())?s:null}catch(_){return null}}
function emit(type,payload){channel?.postMessage({type,payload,from:id})}
function notify(s){window.__KAI_ACTIVE_SUPA_TOKEN__=s?.token||'';window.__KAI_ACTIVE_SUPA_USER__=s?.user||null;window.dispatchEvent(new CustomEvent('kai-session-change',{detail:{token:s?.token||'',user:s?.user||null}}));window.dispatchEvent(new Event('kai-admin-login-changed'));if(typeof window.__kaiSessTouch==='function')window.__kaiSessTouch()}
function clearCaches(){for(const store of [sessionStorage,localStorage])for(const k of ['kai_copyhub_admin_sess_v1','kai_supa_sessions_v1','kai_session','gio910_session','kaiSession','KAI_SESSION'])remove.call(store,k)}
function clear(remote=false){const had=!!sessionStorage.getItem(KEY);suppress=true;remove.call(sessionStorage,KEY);clearCaches();suppress=false;revision++;notify(null);if(!remote)emit('logout',null);if(remote&&had)location.reload()}
function publish(){const s=read();if(!s)return;revision++;clearCaches();notify(s);emit('session',s)}
Storage.prototype.setItem=function(k,v){const previous=this===sessionStorage&&String(k)===KEY?this.getItem(KEY):null;set.call(this,k,v);if(!suppress&&this===sessionStorage&&String(k)===KEY&&previous!==String(v))publish()};
Storage.prototype.removeItem=function(k){const previous=this===sessionStorage&&String(k)===KEY?read():null;remove.call(this,k);if(!suppress&&this===sessionStorage&&String(k)===KEY){clear();if(previous?.token)fetch('https://bhgaryezfehvfrhzlgaa.supabase.co/functions/v1/gio910-api/api/auth/logout',{method:'POST',headers:{'Content-Type':'application/json','x-gio-session':previous.token},body:'{}'}).catch(()=>{})}};
async function accept(candidate){if(!candidate||!UUID.test(candidate.token||'')||(candidate.exp&&candidate.exp<=Date.now())||read()?.token===candidate.token)return;const before=revision;try{const r=await fetch('/api/auth/me',{headers:{'x-gio-session':candidate.token},cache:'no-store'}),d=await r.json();if(!r.ok||!d.user||before!==revision)return;const old=read(),s={token:candidate.token,user:d.user,exp:Math.min(Number(candidate.exp)||Date.now()+28800000,Date.now()+28800000),savedAt:Date.now()};suppress=true;clearCaches();set.call(sessionStorage,KEY,JSON.stringify(s));suppress=false;revision++;notify(s);if(old?.token!==s.token)location.reload()}catch(_){}}
if(channel)channel.onmessage=e=>{const m=e.data;if(!m||m.from===id)return;if(m.type==='hello'){const s=read();if(s)emit('session',s)}else if(m.type==='session')accept(m.payload);else if(m.type==='logout')clear(true);else if(m.type==='attendance'||m.type==='kyc-updated'){window.__KAI_KYC__?.refreshMyStatus?.();window.__KAI_HOLDING_OS__?.refresh?.(true);window.dispatchEvent(new Event('gio-shared-refresh'))}};
function scan(){const sec=window.__KAI_SECURITY__;if(!sec?.createLivenessMonitor)return;for(const [video,stop]of monitors){if(!video.isConnected||!video.srcObject){stop();monitors.delete(video)}}for(const video of document.querySelectorAll('video')){if(!video.srcObject||monitors.has(video))continue;monitors.set(video,sec.createLivenessMonitor(video,st=>states.set(video,st)))}}setInterval(scan,350);
async function login(p){
 const live=Number(window.__KAI_LAST_LIVENESS_SCORE__||0),meta=window.__KAI_LAST_LIVENESS_META__||{};
 if(!p.faceImage||!Number.isFinite(live)||live<1.2||!meta.ts||Date.now()-Number(meta.ts)>180000)throw Error('Ambil ulang foto wajah live hingga liveness siap sebelum masuk kerja.');
 if(p.lat==null||p.lng==null||!Number.isFinite(Number(p.lat))||!Number.isFinite(Number(p.lng)))throw Error('GPS perangkat wajib tersedia sebelum masuk kerja.');
 const sec=window.__KAI_SECURITY__;if(!sec?.openLayeredAttendanceModal)throw Error('Modul verifikasi berlapis belum siap. Muat ulang halaman.');
 let embedding=null;if(window.__KAI_KYC__?.extractLiveFaceDescriptor){const ext=await window.__KAI_KYC__.extractLiveFaceDescriptor(p.faceImage);if(ext?.ok)embedding=ext.embedding;}
 const base=String(window.__KAI_SUPABASE_API_URL__||'https://bhgaryezfehvfrhzlgaa.supabase.co/functions/v1/gio910-api').replace(/\/+$/,'');
 const headers={'Content-Type':'application/json'},ak=String(window.__KAI_SUPABASE_ANON_KEY__||'');if(ak){headers.apikey=ak;headers.Authorization='Bearer '+ak;}
 let pending=null,done=false;
 try{
  const r=await fetch(base+'/api/auth/verify-otp',{method:'POST',headers,body:JSON.stringify({email:p.email,code:p.otp,type:'email'})}),auth=await r.json();
  if(!r.ok||!UUID.test(auth.token||'')||!auth.user)throw Error(auth.error||'OTP tidak sah; verifikasi dihentikan.');
  pending=auth;
  const result=await sec.openLayeredAttendanceModal({session:{token:auth.token,user:auth.user},kind:'in',endpoint:'/api/absen',lat:Number(p.lat),lng:Number(p.lng),defaultNote:p.lokasiLabel||'',capture:{faceImage:p.faceImage,faceEmbedding:embedding,livenessScore:live,ts:Number(meta.ts)}});
  const row=result.absensi||result.attendance||(result.id?result:null);if(!row?.id)throw Error('Server belum mengonfirmasi absensi. Masuk kerja belum selesai.');
  const out={...auth,...result,token:auth.token,user:auth.user,attendance:row,authMethod:'otp-layered-face-voice-or-password-gps'};
  sessionStorage.setItem(KEY,JSON.stringify({token:auth.token,user:auth.user,exp:Date.now()+28800000,savedAt:Date.now(),attendanceId:row.id,authMethod:out.authMethod}));
  done=true;emit('attendance',{id:row.id,date:row.att_date});window.dispatchEvent(new CustomEvent('gio-entry-complete',{detail:{attendance:row,kyc:result.kyc,message:result.message}}));return out;
 }finally{if(pending&&!done){try{await fetch(base+'/api/auth/logout',{method:'POST',headers:{...headers,'x-gio-session':pending.token},body:'{}'})}catch(_){}}}
}
window.__KAI_ENTRY__={login,getSession:read,getLiveState:video=>states.get(video)||{score:0,passed:false},clear,notifyKyc:()=>emit('kyc-updated',null)};window.addEventListener('gio-kyc-updated',()=>emit('kyc-updated',null));window.addEventListener('pagehide',()=>{for(const stop of monitors.values())stop();monitors.clear()});
const realFetch=window.fetch.bind(window);window.fetch=function(input,init){const method=String(init?.method||(input instanceof Request?input.method:'GET')).toUpperCase(),target=new URL(input instanceof Request?input.url:String(input),location.href),result=realFetch(input,init);if(method==='POST'&&target.pathname.includes('/api/kyc/'))result.then(r=>{if(r.ok){emit('kyc-updated',null);window.__KAI_KYC__?.refreshMyStatus?.()}}).catch(()=>{});return result};window.addEventListener("gio-attendance-confirmed",e=>{const row=e.detail?.attendance;if(row?.id)emit("attendance",{id:row.id,date:row.att_date})});emit('hello',null);
})();