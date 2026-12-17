/* GIO910 Unified Access Control & Session Authority v8.4.5-biometric-ekyc
   Single source of truth synchronizing:
   - sessionStorage['hi_session_v1'] (Portal Utama, Security v46, KYC v47)
   - localStorage['gio910_shared_session_v1'] (SSO lintas sub-portal)
   - localStorage['rcos_session_token'] / ['rcos_session_user'] (RCOS, POS, Investasi, Parameter)
*/
(function () {
  "use strict";

  var UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  var P = "Pemilik", M = "Manajemen", S = "Staf", F = "Freelancer", A = "Auditor";

  function normalizeRole(raw) {
    var s = String(raw || "").trim().toLowerCase();
    if (!s) return "";
    if (s === "pemilik" || s === "owner" || s === "superadmin" || s === "super_admin" || s === "founder" || s === "direktur_utama" || s === "komisaris") return P;
    if (s === "manajemen" || s === "manager" || s === "admin" || s === "management" || s === "direktur" || s === "vp" || s === "head" || s === "hr_admin") return M;
    if (s === "auditor" || s === "audit" || s === "compliance") return A;
    if (s === "freelancer" || s === "mitra" || s === "kontraktor") return F;
    if (s === "staf" || s === "staff" || s === "karyawan" || s === "employee" || s === "kasir" || s === "cashier" || s === "operator") return S;
    return String(raw).trim();
  }

  function safeJson(raw) {
    try { return raw ? JSON.parse(raw) : null; } catch (_) { return null; }
  }

  function normalizeUser(u) {
    if (!u || typeof u !== "object") return null;
    var role = normalizeRole(u.Tier || u.tier || u.role || u.Role || "");
    var nama = u.Nama || u.full_name || u.name || u.email || u.Email || "Pengguna";
    var email = u.Email || u.email || "";
    var id = u.ID || u.user_code || u.id || email || "";
    return Object.assign({}, u, {
      ID: id,
      id: u.id || id,
      Nama: nama,
      name: nama,
      full_name: nama,
      Email: email,
      email: email,
      Tier: role || S,
      tier: role || S,
      role: role || S,
      rawRole: u.role || u.Tier || ""
    });
  }

  function readCanonicalSession() {
    var token = "";
    var user = null;
    var authMethod = "";

    try {
      var hi = safeJson(sessionStorage.getItem("hi_session_v1"));
      if (hi && hi.token && (UUID_RE.test(hi.token) || String(hi.token).length >= 8)) {
        token = String(hi.token);
        user = normalizeUser(hi.user || hi);
        authMethod = hi.authMethod || "";
      }
    } catch (_) {}

    if (!token || !user) {
      try {
        var sh = safeJson(localStorage.getItem("gio910_shared_session_v1"));
        if (sh && sh.token && UUID_RE.test(sh.token)) {
          var expOk = !sh.expires_at || Date.parse(sh.expires_at) > Date.now();
          if (expOk) {
            token = token || String(sh.token);
            user = user || normalizeUser(sh.user || sh);
            authMethod = authMethod || sh.authMethod || "sso-shared";
          }
        }
      } catch (_) {}
    }

    if (!token) {
      try {
        var rt = String(localStorage.getItem("rcos_session_token") || "").trim();
        if (rt && UUID_RE.test(rt)) {
          token = rt;
          var ru = safeJson(localStorage.getItem("rcos_session_user"));
          user = user || normalizeUser(ru || { Nama: "Pengguna SSO", Tier: S });
          authMethod = authMethod || "rcos-sso";
        }
      } catch (_) {}
    }

    if (!token) {
      try {
        var ch = safeJson(localStorage.getItem("kai_copyhub_admin_sess_v1"));
        if (ch && ch.token && UUID_RE.test(ch.token)) {
          token = String(ch.token);
          user = user || normalizeUser(ch.user || ch);
          authMethod = authMethod || "copyhub-sso";
        }
      } catch (_) {}
    }

    if (!token && window.__KAI_ACTIVE_SUPA_TOKEN__ && UUID_RE.test(window.__KAI_ACTIVE_SUPA_TOKEN__)) {
      token = String(window.__KAI_ACTIVE_SUPA_TOKEN__);
    }

    if (!token) return null;
    if (!user) user = normalizeUser({ Nama: "Pengguna Terautentikasi", Tier: S });
    return { token: token, user: user, authMethod: authMethod || "unified-sso" };
  }

  function syncSession(token, userObj, opts) {
    if (!token) return null;
    opts = opts || {};
    var u = normalizeUser(userObj || { Nama: "Pengguna", Tier: S });
    var payload = {
      token: String(token),
      user: u,
      authMethod: opts.authMethod || "unified-sso",
      expires_at: opts.expires_at || new Date(Date.now() + 8 * 3600 * 1000).toISOString(),
      synced_at: new Date().toISOString()
    };
    window.__KAI_ACTIVE_SUPA_TOKEN__ = String(token);
    try { sessionStorage.setItem("hi_session_v1", JSON.stringify(payload)); } catch (_) {}
    try { localStorage.setItem("gio910_shared_session_v1", JSON.stringify(payload)); } catch (_) {}
    try { localStorage.setItem("rcos_session_token", String(token)); } catch (_) {}
    try { localStorage.setItem("rcos_session_user", JSON.stringify(u)); } catch (_) {}
    try { localStorage.setItem("kai_copyhub_admin_sess_v1", JSON.stringify({ token: String(token), user: u })); } catch (_) {}
    try { applyAccessState(); } catch (_) {}
    try { window.dispatchEvent(new CustomEvent("kai-auth-changed", { detail: payload })); window.dispatchEvent(new CustomEvent("kai-session-change", { detail: payload })); } catch (_) {}
    return payload;
  }

  function clearSession() {
    window.__KAI_ACTIVE_SUPA_TOKEN__ = "";
    try { sessionStorage.removeItem("hi_session_v1"); } catch (_) {}
    try { sessionStorage.removeItem("kai_supa_sessions_v1"); } catch (_) {}
    try { localStorage.removeItem("gio910_shared_session_v1"); } catch (_) {}
    try { localStorage.removeItem("rcos_session_token"); } catch (_) {}
    try { localStorage.removeItem("rcos_session_user"); } catch (_) {}
    try { localStorage.removeItem("kai_copyhub_admin_sess_v1"); } catch (_) {}
    try { applyAccessState(); } catch (_) {}
    try { window.dispatchEvent(new CustomEvent("kai-auth-changed", { detail: null })); window.dispatchEvent(new CustomEvent("kai-session-change", { detail: null })); } catch (_) {}
  }

  function isMgmtOrOwner(sess) {
    var s = sess || readCanonicalSession();
    var r = normalizeRole(s && s.user && (s.user.Tier || s.user.role));
    return r === P || r === M;
  }

  function buildAuthHeaders(extra, tokenOverride) {
    var h = Object.assign({ "Content-Type": "application/json" }, extra || {});
    var tok = tokenOverride || (readCanonicalSession() || {}).token || "";
    if (tok && UUID_RE.test(tok)) {
      h["x-gio-session"] = tok;
      h["X-Session-Token"] = tok;
    }
    return h;
  }

  (function hydrateEarly() {
    var s = readCanonicalSession();
    if (s && s.token) {
      window.__KAI_ACTIVE_SUPA_TOKEN__ = s.token;
      try {
        if (!sessionStorage.getItem("hi_session_v1")) {
          sessionStorage.setItem("hi_session_v1", JSON.stringify(s));
        }
      } catch (_) {}
    }
  })();

  window.KAI_UNIFIED_AUTH = {
    version: "8.4.3",
    normalizeRole: normalizeRole,
    normalizeUser: normalizeUser,
    getSession: readCanonicalSession,
    getToken: function () { var s = readCanonicalSession(); return s ? s.token : ""; },
    getRole: function () { var s = readCanonicalSession(); return s && s.user ? normalizeRole(s.user.Tier || s.user.role) : ""; },
    isAuthenticated: function () { return !!readCanonicalSession(); },
    isMgmtOrOwner: isMgmtOrOwner,
    buildAuthHeaders: buildAuthHeaders,
    syncSession: syncSession,
    clearSession: clearSession
  };

  window.__KAI_PAGE_TIER__ = {
    kantor: null,
    ringkas: null,
    org: null,
    tugas: [P, M, S, F, A],
    inv: [P, M, S, A],
    aset: null,
    dokumen: null,
    alur: [P, M, S, F, A],
    vendor: [P, M, A],
    unduh: null
  };

  window.__KAI_TOOL_TIER__ = {
    "kai-btn-info": null,
    "kai-btn-cari": null,
    "kai-btn-teks": null,
    "kai-btn-berita": null,
    "kai-btn-ops": [P, M, S, F, A],
    "kai-btn-data": [P, M, A],
    "kai-btn-cetak": [P, M, S, F, A],
    "kai-btn-kyc": [P, M, S, F, A],
    "kai-btn-kyc-review": [P, M]
  };

  function allowed(tiers, role) {
    if (!tiers) return true;
    if (!role) return false;
    return tiers.indexOf(normalizeRole(role)) !== -1;
  }

  function applyAccessState() {
    var sess = readCanonicalSession();
    var role = sess && sess.user ? normalizeRole(sess.user.Tier || sess.user.role) : null;
    if (document.body) {
      document.body.classList.toggle("kai-public", !role);
      document.body.classList.toggle("kai-authed", !!role);
      document.body.setAttribute("data-kai-role", role || "public");
    }

    var btns = document.querySelectorAll("nav.kai-nav button");
    var keys = Object.keys(window.__KAI_PAGE_TIER__);
    btns.forEach(function (b, idx) {
      var k = b.getAttribute("data-page") || keys[idx];
      if (!k || !(k in window.__KAI_PAGE_TIER__)) return;
      var ok = allowed(window.__KAI_PAGE_TIER__[k], role);
      b.style.display = ok ? "" : "none";
      b.setAttribute("aria-hidden", ok ? "false" : "true");
    });

    Object.keys(window.__KAI_TOOL_TIER__).forEach(function (id) {
      var el = document.getElementById(id);
      if (!el) return;
      var ok = allowed(window.__KAI_TOOL_TIER__[id], role);
      el.style.display = ok ? "" : "none";
    });

    var embed = window.__KAI_EMBED_PAGE__;
    if (embed && embed in window.__KAI_PAGE_TIER__) {
      var pageOk = allowed(window.__KAI_PAGE_TIER__[embed], role);
      var gate = document.getElementById("kai-access-gate");
      if (!pageOk) {
        if (!gate && document.body) {
          gate = document.createElement("div");
          gate.id = "kai-access-gate";
          gate.style.cssText = "position:fixed;inset:0;z-index:9998;background:rgba(8,14,26,.94);color:#e8eefc;display:flex;align-items:center;justify-content:center;padding:24px;font-family:system-ui,-apple-system,sans-serif;";
          gate.innerHTML =
            '<div style="max-width:440px;background:#111c33;border:1px solid #28406c;border-radius:16px;padding:24px;text-align:center;box-shadow:0 20px 60px rgba(0,0,0,.55)">' +
            '<div style="font-size:32px;margin-bottom:8px">🔐</div>' +
            '<h2 style="margin:0 0 8px;font-size:18px;color:#fff">Verifikasi Biometrik e-KYC Diperlukan</h2>' +
            '<p style="margin:0 0 18px;font-size:13px;color:#9fb0d0;line-height:1.55">Halaman <b>' + String(embed).toUpperCase() + '</b> hanya tersedia setelah verifikasi Biometrik e-KYC (Muka KTP/KIA/Paspor + Suara + Maps ATAU Muka + OTP + ZIP Terenkripsi + Maps).</p>' +
            '<div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap">' +
            '<button type="button" id="kai-gate-login-btn" style="background:#38bdf8;color:#061e2e;border:0;border-radius:10px;padding:10px 16px;font-weight:700;cursor:pointer">🛡️ Verifikasi Biometrik e-KYC</button>' +
            '<a href="/index.html" style="background:#1c2d4f;color:#dbeafe;border:1px solid #2b4370;border-radius:10px;padding:10px 16px;font-weight:700;text-decoration:none">← Portal Utama</a>' +
            '</div></div>';
          document.body.appendChild(gate);
          var btn = gate.querySelector("#kai-gate-login-btn");
          if (btn) btn.onclick = function () {
            if (window.__KAI_SECURITY__ && typeof window.__KAI_SECURITY__.openBiometricEntryModal === "function") { window.__KAI_SECURITY__.openBiometricEntryModal(); } else if (window.KAI_ACCESS_HUB && typeof window.KAI_ACCESS_HUB.openLogin === "function") {
              window.KAI_ACCESS_HUB.openLogin();
            } else {
              window.location.href = "/index.html#login";
            }
          };
        }
      } else if (gate) {
        gate.remove();
      }
    }
  }

  window.__kaiAuthed = function () { return !!readCanonicalSession(); };
  window.__kaiTier = function () { var s = readCanonicalSession(); return s && s.user ? normalizeRole(s.user.Tier || s.user.role) : ""; };
  window.__kaiSessTouch = function () { try { applyAccessState(); } catch (_) {} try { window.dispatchEvent(new Event("kai-auth-changed")); } catch (_) {} };
  window.__KAI_APPLY_ACCESS__ = applyAccessState;

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", applyAccessState);
  } else {
    applyAccessState();
  }
  window.addEventListener("storage", applyAccessState);
  window.addEventListener("kai-auth-changed", applyAccessState);
  setInterval(applyAccessState, 1800);
})();