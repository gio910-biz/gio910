/* GIO910 Biometric e-KYC Access Hub, Layered Attendance & Ecosystem Launcher v8.4.5 */
(function () {
  "use strict";
  if (typeof window === "undefined" || window.__KAI_ENTERPRISE_V49_LOADED__) return;
  window.__KAI_ENTERPRISE_V49_LOADED__ = true;

  var UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  var kycCache = null;

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c];
    });
  }

  function getAuth() {
    if (window.KAI_UNIFIED_AUTH && typeof window.KAI_UNIFIED_AUTH.getSession === "function") {
      return window.KAI_UNIFIED_AUTH.getSession();
    }
    try {
      var hi = JSON.parse(sessionStorage.getItem("hi_session_v1") || "null");
      if (hi && hi.token) return hi;
    } catch (_) {}
    try {
      var sh = JSON.parse(localStorage.getItem("gio910_shared_session_v1") || "null");
      if (sh && sh.token) return sh;
    } catch (_) {}
    try {
      var rt = localStorage.getItem("gio_session_token") || localStorage.getItem("kai_session_token") || localStorage.getItem("gio910_session") || localStorage.getItem("rcos_session_token");
      if (rt && UUID_RE.test(rt)) {
        var ru = JSON.parse(localStorage.getItem("rcos_session_user") || "null");
        return { token: rt, user: ru || { Nama: "Personel GIO910", Tier: "Staf" } };
      }
    } catch (_) {}
    return null;
  }

  function isMgmt(sess) {
    if (window.KAI_UNIFIED_AUTH && typeof window.KAI_UNIFIED_AUTH.isMgmtOrOwner === "function") {
      return window.KAI_UNIFIED_AUTH.isMgmtOrOwner(sess);
    }
    var r = String((sess && sess.user && (sess.user.Tier || sess.user.role)) || "").toLowerCase();
    return ["pemilik", "manajemen", "owner", "admin", "superadmin"].indexOf(r) !== -1;
  }

  function saveAuth(token, user, meta) {
    if (window.KAI_UNIFIED_AUTH && typeof window.KAI_UNIFIED_AUTH.syncSession === "function") {
      return window.KAI_UNIFIED_AUTH.syncSession(token, user, meta);
    }
    try {
      var payload = { token: token, user: user, authMethod: (meta && meta.authMethod) || "biometric-ekyc" };
      sessionStorage.setItem("hi_session_v1", JSON.stringify(payload));
      localStorage.setItem("gio910_shared_session_v1", JSON.stringify(payload));
      localStorage.setItem("gio_session_token", token);
      localStorage.setItem("kai_session_token", token);
      localStorage.setItem("gio910_session", token);
      localStorage.setItem("rcos_session_token", token);
      localStorage.setItem("rcos_session_user", JSON.stringify(user));
      localStorage.setItem("kai_copyhub_admin_sess_v1", JSON.stringify(payload));
      window.dispatchEvent(new CustomEvent("kai-session-change", { detail: payload }));
      window.dispatchEvent(new CustomEvent("kai-auth-changed", { detail: payload }));
    } catch (_) {}
  }

  async function doLogout() {
    var s = getAuth();
    if (s && s.token) {
      try {
        await fetch("/api/auth/logout", {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-Session-Token": s.token, "x-gio-session": s.token }
        });
      } catch (_) {}
    }
    kycCache = null;
    if (window.KAI_UNIFIED_AUTH && typeof window.KAI_UNIFIED_AUTH.clearSession === "function") {
      window.KAI_UNIFIED_AUTH.clearSession();
    } else {
      try {
        sessionStorage.removeItem("hi_session_v1");
        localStorage.removeItem("gio910_shared_session_v1");
        localStorage.removeItem("gio_session_token");
        localStorage.removeItem("kai_session_token");
        localStorage.removeItem("gio910_session");
        localStorage.removeItem("rcos_session_token");
        localStorage.removeItem("rcos_session_user");
        localStorage.removeItem("kai_copyhub_admin_sess_v1");
      } catch (_) {}
    }
    renderLauncher();
    renderDrawerBody();
  }

  async function refreshKycBadge() {
    var s = getAuth();
    if (!s || !s.token || !UUID_RE.test(s.token)) { kycCache = null; renderLauncher(); return; }
    try {
      var r = await fetch("/api/kyc/me", {
        headers: { "x-gio-session": s.token, "X-Session-Token": s.token }
      });
      if (r.ok) {
        kycCache = await r.json().catch(function () { return null; });
        renderLauncher();
        renderDrawerBody();
      }
    } catch (_) {}
  }

  function injectCss() {
    if (document.getElementById("kai-v843-access-css")) return;
    var st = document.createElement("style");
    st.id = "kai-v843-access-css";
    st.textContent = [
      "#gio-access-launcher{position:fixed;right:16px;bottom:16px;z-index:150000;display:flex;align-items:center;gap:8px;padding:9px 14px;border-radius:999px;background:rgba(10,18,34,.95);border:1px solid rgba(56,189,248,.45);color:#f1f5f9;font:600 12.5px/1.2 system-ui,-apple-system,sans-serif;cursor:pointer;box-shadow:0 10px 30px rgba(2,6,23,.55);backdrop-filter:blur(10px);transition:transform .15s,border-color .15s}",
      "#gio-access-launcher:hover{transform:translateY(-1px);border-color:#38bdf8}",
      ".gal-dot{width:8px;height:8px;border-radius:50%;background:#f59e0b;flex:0 0 auto}",
      ".gal-dot.on{background:#10b981;box-shadow:0 0 8px rgba(16,185,129,.7)}",
      ".gal-tag{font-size:10.5px;padding:2px 7px;border-radius:999px;background:rgba(56,189,248,.16);color:#7dd3fc;border:1px solid rgba(56,189,248,.3)}",
      "#gio-access-drawer-bg{position:fixed;inset:0;z-index:150010;background:rgba(2,6,23,.68);backdrop-filter:blur(4px);display:none;justify-content:flex-end}",
      "#gio-access-drawer-bg.open{display:flex}",
      "#gio-access-drawer{width:min(420px,95vw);height:100%;background:#0b1324;border-left:1px solid #22365c;color:#e8eefc;font:13px/1.5 system-ui,-apple-system,sans-serif;display:flex;flex-direction:column;box-shadow:-16px 0 48px rgba(0,0,0,.6)}",
      ".gad-head{padding:15px 18px;background:#101c34;border-bottom:1px solid #22365c;display:flex;align-items:center;justify-content:space-between;gap:10px}",
      ".gad-head h3{margin:0;font-size:14.5px;color:#fff}",
      ".gad-x{background:#192949;border:1px solid #2b4370;color:#cbd5e1;border-radius:8px;width:30px;height:30px;cursor:pointer;font-weight:700}",
      ".gad-body{padding:14px 16px;overflow:auto;flex:1;display:flex;flex-direction:column;gap:13px}",
      ".gad-card{background:#111d35;border:1px solid #22365c;border-radius:12px;padding:12px 13px}",
      ".gad-title{font-size:11px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:#7dd3fc;margin:0 0 8px}",
      ".gad-btn-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px}",
      ".gad-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;padding:9px 11px;border-radius:9px;border:1px solid #2b4370;background:#162544;color:#e2e8f0;font:700 12px/1.25 system-ui,sans-serif;cursor:pointer;text-decoration:none;text-align:center}",
      ".gad-btn:hover{border-color:#38bdf8;background:#1b3058}",
      ".gad-btn.prim{background:linear-gradient(135deg,#0284c7,#0ea5e9);border-color:#38bdf8;color:#fff}",
      ".gad-btn.ok{background:linear-gradient(135deg,#059669,#10b981);border-color:#34d399;color:#052e1e}",
      ".gad-btn.warn{background:rgba(245,158,11,.15);border-color:rgba(245,158,11,.45);color:#fde68a}",
      ".gad-btn.danger{background:rgba(239,68,68,.14);border-color:rgba(239,68,68,.42);color:#fca5a5}",
      ".gad-links{display:grid;grid-template-columns:1fr 1fr;gap:6px}",
      ".gad-link{display:flex;align-items:center;gap:6px;padding:7px 9px;border-radius:8px;background:#0c1629;border:1px solid #1e3154;color:#cbd5e1;text-decoration:none;font:600 12px/1.2 system-ui,sans-serif}",
      ".gad-link:hover{border-color:#38bdf8;color:#fff}",
      ".gad-pills{display:flex;flex-wrap:wrap;gap:5px;margin-top:6px}",
      ".gad-pill{font-size:11px;padding:2px 8px;border-radius:999px;background:#0a1222;border:1px solid #263c66;color:#93c5fd}",
      ".gad-pill.ok{border-color:rgba(16,185,129,.45);color:#6ee7b7}",
      ".gad-pill.warn{border-color:rgba(245,158,11,.45);color:#fcd34d}",
      "#gio-kyc-onboard-modal{position:fixed;inset:0;z-index:200050;background:rgba(2,6,23,.84);backdrop-filter:blur(5px);display:none;align-items:center;justify-content:center;padding:16px}",
      "#gio-kyc-onboard-modal.open{display:flex}",
      ".gul-card{width:min(490px,96vw);background:#0d1629;border:1px solid #2a4370;border-radius:16px;color:#e8eefc;font:13px/1.5 system-ui,-apple-system,sans-serif;overflow:hidden;box-shadow:0 24px 64px rgba(0,0,0,.65)}",
      ".gul-body{padding:16px;display:flex;flex-direction:column;gap:10px}",
      ".gul-inp{width:100%;box-sizing:border-box;padding:9px 11px;border-radius:9px;border:1px solid #2b4370;background:#08101e;color:#f1f5f9;font:13px system-ui,sans-serif}",
      ".gul-msg{font-size:12px;min-height:18px}"
    ].join("\n");
    document.head.appendChild(st);
  }

  function renderLauncher() {
    var btn = document.getElementById("gio-access-launcher");
    if (!btn) return;
    var s = getAuth();
    if (s && s.user) {
      var role = s.user.Tier || s.user.role || "Staf";
      var kycSt = kycCache && kycCache.kyc ? (kycCache.kyc.kycStatus || kycCache.kyc.kyc_status) : "";
      var kycTag = kycSt === "verified" ? "e-KYC ✓" : kycSt === "pending_review" ? "e-KYC ⏳" : "e-KYC";
      btn.innerHTML =
        '<span class="gal-dot on"></span>' +
        '<span>' + esc(String(s.user.Nama || s.user.name || "Akun").split(" ")[0]) + '</span>' +
        '<span class="gal-tag">' + esc(role) + ' · ' + esc(kycTag) + '</span>' +
        '<span style="color:#94a3b8">▴</span>';
    } else {
      btn.innerHTML =
        '<span class="gal-dot"></span>' +
        '<span>🛡️ Masuk Biometrik · e-KYC</span>' +
        '<span class="gal-tag">KTP/KIA/Paspor</span>';
    }
  }

  function openBiometricLogin(opts) {
    var sec = window.__KAI_SECURITY__ || window.KAI_SECURITY_V46;
    if (sec && typeof sec.openBiometricEntryModal === "function") {
      return sec.openBiometricEntryModal(opts || {}).then(function (res) {
        renderLauncher();
        refreshKycBadge();
        return res;
      }).catch(function () {});
    }
    openInitialKycOnboarding();
  }

  function openInitialKycOnboarding() {
    var modal = document.getElementById("gio-kyc-onboard-modal");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "gio-kyc-onboard-modal";
      modal.innerHTML =
        '<div class="gul-card" role="dialog" aria-modal="true" aria-label="Pendaftaran Awal e-KYC KTP/KIA/Paspor">' +
          '<div class="gad-head"><h3>🪪 Pendaftaran Awal e-KYC (KTP / KIA / Paspor)</h3><button type="button" class="gad-x" id="gko-close">✕</button></div>' +
          '<div class="gul-body">' +
            '<div style="background:#2a220e;border:1px solid #5c4814;border-radius:10px;padding:10px;font-size:12px;color:#fde68a">' +
              '<b>Khusus Aktivasi Awal Akun Baru (Belum Unggah KTP/KIA/Paspor):</b> Verifikasi email terdaftar dengan kode OTP 6 digit agar dapat langsung mengunggah <b>KTP / KIA / Paspor</b>, Wajah 128-D, Voiceprint Suara, &amp; File ZIP Terenkripsi. Untuk masuk &amp; absen harian, wajib jalur Biometrik e-KYC penuh.' +
            '</div>' +
            '<input id="gko-email" class="gul-inp" type="email" placeholder="Email resmi akun PT GIO910…" autocomplete="username" />' +
            '<button type="button" id="gko-send" class="gad-btn warn" style="width:100%">📧 Kirim Kode OTP Aktivasi e-KYC (6 Digit)</button>' +
            '<input id="gko-code" class="gul-inp" placeholder="Masukkan kode OTP 6 digit dari email…" inputmode="numeric" maxlength="6" />' +
            '<button type="button" id="gko-go" class="gad-btn prim" style="width:100%;padding:11px">🪪 Verifikasi &amp; Lanjut Unggah KTP / KIA / Paspor →</button>' +
            '<button type="button" id="gko-back-bio" class="gad-btn" style="width:100%">🛡️ Sudah Punya KTP/KIA/Paspor? Kembali ke Masuk Biometrik</button>' +
            '<div id="gko-msg" class="gul-msg"></div>' +
          '</div>' +
        '</div>';
      document.body.appendChild(modal);

      modal.addEventListener("click", function (ev) { if (ev.target === modal) modal.classList.remove("open"); });
      modal.querySelector("#gko-close").onclick = function () { modal.classList.remove("open"); };
      modal.querySelector("#gko-back-bio").onclick = function () {
        modal.classList.remove("open");
        openBiometricLogin();
      };

      var setMsg = function (ok, txt) {
        var m = modal.querySelector("#gko-msg");
        m.style.color = ok ? "#6ee7b7" : "#fca5a5";
        m.textContent = txt || "";
      };

      modal.querySelector("#gko-send").onclick = async function () {
        var email = modal.querySelector("#gko-email").value.trim().toLowerCase();
        if (!email) return setMsg(false, "Masukkan email akun PT GIO910 terlebih dahulu.");
        setMsg(true, "Mengirim kode OTP aktivasi e-KYC…");
        try {
          var r = await fetch("/api/auth/send-otp", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email: email })
          });
          var j = await r.json().catch(function () { return {}; });
          if (!r.ok) throw new Error(j.error || "Gagal mengirim OTP.");
          setMsg(true, "✓ Kode OTP aktivasi terkirim ke " + (j.maskedEmail || email) + ".");
        } catch (e) {
          setMsg(false, e && e.message ? e.message : "Gagal mengirim OTP.");
        }
      };

      modal.querySelector("#gko-go").onclick = async function () {
        var email = modal.querySelector("#gko-email").value.trim().toLowerCase();
        var code = modal.querySelector("#gko-code").value.trim();
        if (!email || !/^\d{6}$/.test(code)) return setMsg(false, "Masukkan email & kode OTP 6 digit yang valid.");
        setMsg(true, "Memverifikasi OTP aktivasi & membuka formulir KTP/KIA/Paspor…");
        try {
          var r = await fetch("/api/auth/verify-otp", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email: email, code: code, otp: code })
          });
          var j = await r.json().catch(function () { return {}; });
          if (!r.ok || !j.token) throw new Error(j.error || "Kode OTP tidak valid.");
          saveAuth(j.token, j.user || { Email: email, Nama: email.split("@")[0], Tier: "Staf" }, { authMethod: "kyc-initial-onboarding", expires_at: j.expires_at });
          setMsg(true, "✓ Sesi aktivasi terbuka! Membuka pendaftaran KTP / KIA / Paspor…");
          setTimeout(function () {
            modal.classList.remove("open");
            renderLauncher();
            refreshKycBadge();
            var kycMod = window.__KAI_KYC__ || window.KAI_KYC_V47;
            if (kycMod && typeof kycMod.openKycEnrollmentModal === "function") {
              kycMod.openKycEnrollmentModal("doc");
            }
          }, 500);
        } catch (e) {
          setMsg(false, e && e.message ? e.message : "Verifikasi OTP gagal.");
        }
      };
    }
    modal.classList.add("open");
  }

  function renderDrawerBody() {
    var body = document.getElementById("gio-access-drawer-body");
    if (!body) return;
    var s = getAuth();
    var authed = !!(s && s.token);
    var u = (s && s.user) || {};
    var kyc = kycCache && kycCache.kyc ? kycCache.kyc : null;
    var faceOk = !!(kyc && (kyc.faceEnrolled || kyc.face_enrolled));
    var voiceOk = !!(kyc && (kyc.voiceEnrolled || kyc.voice_enrolled));
    var docType = kyc && (kyc.docType || kyc.doc_type);
    var kycStatus = kyc && (kyc.kycStatus || kyc.kyc_status);
    var docLabel = docType ? (String(docType).toUpperCase() + " · " + (kycStatus || "submitted")) : "Belum Unggah KTP/KIA/Paspor";

    body.innerHTML =
      '<div class="gad-card">' +
        '<div class="gad-title">1 · Verifikasi Biometrik e-KYC (KTP / KIA / Paspor)</div>' +
        (authed
          ? '<div style="font-size:13.5px;font-weight:700;color:#fff">' + esc(u.Nama || u.name || "Personel") + '</div>' +
            '<div style="font-size:12px;color:#9fb0d0">' + esc(u.Email || u.email || u.ID || "") + '</div>' +
            '<div class="gad-pills">' +
              '<span class="gad-pill ok">● Peran: ' + esc(u.Tier || u.role || "Staf") + '</span>' +
              '<span class="gad-pill ' + (faceOk ? "ok" : "warn") + '">Wajah 128-D: ' + (faceOk ? "Aktif" : "Belum") + '</span>' +
              '<span class="gad-pill ' + (voiceOk ? "ok" : "warn") + '">Suara MFCC: ' + (voiceOk ? "Aktif" : "Belum") + '</span>' +
              '<span class="gad-pill ' + (kycStatus === "verified" ? "ok" : "warn") + '">e-KYC: ' + esc(docLabel) + '</span>' +
            '</div>' +
            '<div class="gad-btn-grid" style="margin-top:10px">' +
              '<button type="button" class="gad-btn prim" id="gad-btn-zip">📦 Unduh File ZIP Terenkripsi</button>' +
              '<button type="button" class="gad-btn danger" id="gad-btn-logout">🚪 Keluar Sesi</button>' +
            '</div>'
          : '<p style="margin:0 0 10px;font-size:12px;color:#9fb0d0"><b>Standar Keamanan Tinggi (Zero-Downgrade):</b> Wajib <b>Muka (cocok KTP/KIA/Paspor) + Suara + Maps</b> ATAU <b>Muka (cocok KTP/KIA/Paspor) + OTP + ZIP Terenkripsi + Maps</b>.</p>' +
            '<button type="button" class="gad-btn prim" style="width:100%" id="gad-btn-login">🛡️ Masuk Biometrik e-KYC (KTP/KIA/Paspor)</button>' +
            '<button type="button" class="gad-btn" style="width:100%;margin-top:7px" id="gad-btn-onboard">🪪 Belum Daftar KTP/KIA/Paspor? Aktivasi Awal e-KYC</button>'
        ) +
      '</div>' +

      '<div class="gad-card">' +
        '<div class="gad-title">2 · Absensi Biometrik &amp; Status Kantor Virtual</div>' +
        '<p style="margin:0 0 9px;font-size:11.5px;color:#9fb0d0">Wajah 128-D wajib cocok KTP/KIA/Paspor + (Suara / OTP+ZIP Terenkripsi) + GPS Geofence. Absen di kantor tampil di <b>Kantor Virtual</b>; absen luar kantor tampil di <b>Tab Lokasi</b>.</p>' +
        '<div class="gad-btn-grid">' +
          '<button type="button" class="gad-btn ok" id="gad-att-in">🛡️ Absen Masuk</button>' +
          '<button type="button" class="gad-btn warn" id="gad-att-out">🛡️ Absen Pulang</button>' +
          '<button type="button" class="gad-btn" id="gad-kyc-open">🪪 Daftar KTP/KIA/Paspor &amp; Suara</button>' +
          (isMgmt(s)
            ? '<button type="button" class="gad-btn prim" id="gad-kyc-rev">📋 Review KYC Karyawan</button>'
            : '<button type="button" class="gad-btn" id="gad-login-switch">🛡️ Ganti / Verifikasi Biometrik</button>') +
        '</div>' +
      '</div>' +

      '<div class="gad-card">' +
        '<div class="gad-title">3 · Navigasi Ekosistem PT GIO910</div>' +
        '<div class="gad-links">' +
          '<a class="gad-link" href="/index.html">🏢 Portal Utama</a>' +
          '<a class="gad-link" href="/halaman/rcos/rcos.html">🧭 RCOS Command</a>' +
          '<a class="gad-link" href="/halaman/investasi/investasi.html">📊 Investment OS</a>' +
          '<a class="gad-link" href="/halaman/pos/pos.html">🧾 POS Multi-Outlet</a>' +
          '<a class="gad-link" href="/halaman/parameter/parameter.html">⚙️ Pusat Parameter</a>' +
          '<a class="gad-link" href="/halaman/gerai/gerai.html">🛍️ PT Gerai Publik</a>' +
          '<a class="gad-link" href="/halaman/karir/karir.html">💼 Portal Karir</a>' +
          '<a class="gad-link" href="/halaman/copy-hub/copy-hub.html">✍️ Copy Hub</a>' +
          '<a class="gad-link" href="/halaman/ekosistem/ekosistem.html">🌐 Peta Ekosistem</a>' +
          '<a class="gad-link" href="/gas-mobile/Index.html">📱 Portal Mobile</a>' +
        '</div>' +
        '<div class="gad-title" style="margin-top:11px">Sub-Modul Portal (Direct)</div>' +
        '<div class="gad-links">' +
          '<a class="gad-link" href="/pages/ringkas.html">📈 Ringkasan</a>' +
          '<a class="gad-link" href="/pages/org.html">👥 Organisasi</a>' +
          '<a class="gad-link" href="/pages/tugas.html">✅ Tugas</a>' +
          '<a class="gad-link" href="/pages/inv.html">💎 Investasi 3101</a>' +
          '<a class="gad-link" href="/pages/aset.html">🏛️ 183 Aset</a>' +
          '<a class="gad-link" href="/pages/dokumen.html">📂 Dokumen</a>' +
          '<a class="gad-link" href="/pages/alur.html">🔄 Alur Kerja</a>' +
          '<a class="gad-link" href="/pages/vendor.html">🤝 Vendor &amp; PO</a>' +
        '</div>' +
      '</div>';

    var bLogin = body.querySelector("#gad-btn-login") || body.querySelector("#gad-login-switch");
    if (bLogin) bLogin.onclick = function () { closeDrawer(); openBiometricLogin(); };

    var bOnboard = body.querySelector("#gad-btn-onboard");
    if (bOnboard) bOnboard.onclick = function () { closeDrawer(); openInitialKycOnboarding(); };

    var bLogout = body.querySelector("#gad-btn-logout");
    if (bLogout) bLogout.onclick = function () { doLogout(); };

    var bZip = body.querySelector("#gad-btn-zip");
    if (bZip) bZip.onclick = function () {
      closeDrawer();
      var sec = window.__KAI_SECURITY__ || window.KAI_SECURITY_V46;
      if (sec && typeof sec.openPasswordZipModal === "function") {
        sec.openPasswordZipModal();
      } else {
        alert("Modul keamanan ZIP sedang dimuat. Silakan coba lagi sebentar.");
      }
    };

    var bIn = body.querySelector("#gad-att-in");
    if (bIn) bIn.onclick = function () {
      closeDrawer();
      if (!getAuth()) return openBiometricLogin({ kind: "in" });
      var sec = window.__KAI_SECURITY__ || window.KAI_SECURITY_V46;
      if (sec && typeof sec.openLayeredAttendanceModal === "function") {
        sec.openLayeredAttendanceModal({ kind: "in" }).catch(function (e) { if (e && e.message) alert(e.message); });
      }
    };

    var bOut = body.querySelector("#gad-att-out");
    if (bOut) bOut.onclick = function () {
      closeDrawer();
      if (!getAuth()) return openBiometricLogin({ kind: "out" });
      var sec = window.__KAI_SECURITY__ || window.KAI_SECURITY_V46;
      if (sec && typeof sec.openLayeredAttendanceModal === "function") {
        sec.openLayeredAttendanceModal({ kind: "out" }).catch(function (e) { if (e && e.message) alert(e.message); });
      }
    };

    var bKyc = body.querySelector("#gad-kyc-open");
    if (bKyc) bKyc.onclick = function () {
      closeDrawer();
      if (!getAuth()) return openInitialKycOnboarding();
      var kycMod = window.__KAI_KYC__ || window.KAI_KYC_V47;
      if (kycMod && typeof kycMod.openKycEnrollmentModal === "function") {
        kycMod.openKycEnrollmentModal("doc");
      } else {
        alert("Modul Biometrik & e-KYC sedang dimuat.");
      }
    };

    var bRev = body.querySelector("#gad-kyc-rev");
    if (bRev) bRev.onclick = function () {
      closeDrawer();
      var kycMod = window.__KAI_KYC__ || window.KAI_KYC_V47;
      if (kycMod && typeof kycMod.openKycReviewModal === "function") {
        kycMod.openKycReviewModal();
      }
    };
  }

  function openDrawer() {
    var bg = document.getElementById("gio-access-drawer-bg");
    if (!bg) return;
    renderDrawerBody();
    bg.classList.add("open");
    refreshKycBadge();
  }

  function closeDrawer() {
    var bg = document.getElementById("gio-access-drawer-bg");
    if (bg) bg.classList.remove("open");
  }

  function mountUi() {
    if (!document.body || document.getElementById("gio-access-drawer-bg")) return;
    try { if (window.self !== window.top) return; } catch (_) {}
    injectCss();

    /* GIO21-PILL-HAPUS: bar melayang #gio-access-launcher dihapus (silang user) — Mode Pengunjung Umum & tombol Masuk tetap; drawer via KAI_ACCESS_HUB.openDrawer */
    var bg = document.createElement("div");
    bg.id = "gio-access-drawer-bg";
    bg.innerHTML =
      '<aside id="gio-access-drawer" role="dialog" aria-modal="true" aria-label="Pusat Akses Biometrik e-KYC GIO910">' +
        '<div class="gad-head">' +
          '<h3>🛡️ Pusat Biometrik e-KYC &amp; Ekosistem GIO910</h3>' +
          '<button type="button" class="gad-x" id="gad-close">✕</button>' +
        '</div>' +
        '<div class="gad-body" id="gio-access-drawer-body"></div>' +
      '</aside>';
    bg.addEventListener("click", function (ev) { if (ev.target === bg) closeDrawer(); });
    document.body.appendChild(bg);
    bg.querySelector("#gad-close").onclick = closeDrawer;

    renderLauncher();
    refreshKycBadge();

    if (window.location.hash === "#login") {
      setTimeout(function () { openBiometricLogin(); }, 250);
    }
  }

  window.KAI_ACCESS_HUB = {
    version: "8.4.5-biometric-ekyc",
    openDrawer: openDrawer,
    closeDrawer: closeDrawer,
    openLogin: openBiometricLogin,
    openInitialKycOnboarding: openInitialKycOnboarding,
    logout: doLogout,
    refresh: function () { renderLauncher(); refreshKycBadge(); }
  };

  window.addEventListener("kai-auth-changed", function () { renderLauncher(); refreshKycBadge(); });
  window.addEventListener("kai-session-change", function () { renderLauncher(); refreshKycBadge(); });
  window.addEventListener("storage", function () { renderLauncher(); });
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mountUi);
  else mountUi();

  // ---- GLOBAL ECOSYSTEM BIOMETRIC ENFORCER (ALL 18 PAGES) ----
  function isStandaloneEcosystemPage() {
    var p = (window.location && window.location.pathname) || "";
    return /\/(rcos|investasi|pos|parameter|gerai|karir|copy-hub|ekosistem)\.html$/i.test(p);
  }

  function launchEcosystemBiometric(extraOpts) {
    var reloadAfter = isStandaloneEcosystemPage();
    return openBiometricLogin(Object.assign({}, extraOpts || {}, {
      onSuccess: function (res) {
        try {
          if (res && res.token) saveAuth(res.token, res.user || {}, { authMethod: res.authMethod || "biometric-ekyc" });
        } catch (_) {}
        if (extraOpts && typeof extraOpts.onSuccess === "function") {
          try { extraOpts.onSuccess(res); } catch (_) {}
        }
        if (reloadAfter) {
          setTimeout(function () { window.location.reload(); }, 250);
        }
      }
    }));
  }

  // Override any page-local openLoginModal() (/halaman/parameter/parameter.html, gerai.html, karir.html)
  function bindLegacyOverrides() {
    try {
      if (typeof window.openLoginModal === "function" && !window.openLoginModal.__bioPatched) {
        var bioFn = function () { launchEcosystemBiometric(); };
        bioFn.__bioPatched = true;
        window.openLoginModal = bioFn;
      }
      if (typeof window.doPosLogin === "function" && !window.doPosLogin.__bioPatched) {
        var posFn = function () { launchEcosystemBiometric(); };
        posFn.__bioPatched = true;
        window.doPosLogin = posFn;
      }
    } catch (_) {}
  }

  // Capture-phase interceptor for legacy login buttons across all standalone ecosystem pages
  document.addEventListener("click", function (ev) {
    if (getAuth()) return;
    var el = ev.target && ev.target.closest ? ev.target.closest(
      "#btn-inv-login, #btn-inv-banner-login, #btn-admin-login, #btnOpenLogin, #btnAuth, #gioGateBtn, #posBioLoginBtn, #rcosBioLoginBtn"
    ) : null;
    if (!el) return;
    ev.preventDefault();
    ev.stopImmediatePropagation();
    launchEcosystemBiometric();
  }, true);

  setTimeout(bindLegacyOverrides, 100);
  setTimeout(bindLegacyOverrides, 800);
  window.KAI_ACCESS_HUB.openEcosystemBiometric = launchEcosystemBiometric;
})();
