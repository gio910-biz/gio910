/* GIO910 · lapisan proteksi konten — penghambat salinan tak sah.
   Blokir: klik-kanan, salin/cut di luar form, seret gambar, pintasan devtools.
   Watermark halus + larangan pilih teks (input/textarea tetap bebas). */
(function () {
  "use strict";
  if (window.__GIO_PROTEKSI__) return;
  window.__GIO_PROTEKSI__ = true;

  var FORM = 'input, textarea, select, [contenteditable="true"]';
  function diForm(t) {
    return !!(t && t.closest && t.closest(FORM));
  }

  /* 1 · klik-kanan (kecuali di dalam form) */
  document.addEventListener("contextmenu", function (e) {
    if (diForm(e.target)) return;
    e.preventDefault();
    return false;
  }, { capture: true, passive: false });

  /* 2 · salin/cut — hanya boleh di dalam form */
  ["copy", "cut"].forEach(function (ev) {
    document.addEventListener(ev, function (e) {
      if (diForm(e.target)) return;
      e.preventDefault();
      return false;
    }, { capture: true, passive: false });
  });

  /* 3 · seret gambar/teks keluar */
  document.addEventListener("dragstart", function (e) {
    e.preventDefault();
    return false;
  }, { capture: true, passive: false });

  /* 4 · pintasan devtools / lihat sumber */
  document.addEventListener("keydown", function (e) {
    var k = (e.key || "").toLowerCase();
    var mod = e.ctrlKey || e.metaKey;
    if (
      e.key === "F12" ||
      (mod && e.shiftKey && ["i", "j", "c"].indexOf(k) >= 0) ||
      (mod && !e.shiftKey && k === "u") ||
      (e.metaKey && e.altKey && ["i", "j"].indexOf(k) >= 0)
    ) {
      e.preventDefault();
      e.stopPropagation();
      return false;
    }
  }, { capture: true, passive: false });

  /* 5 · CSS: larang pilih teks di luar form; larang seret gambar */
  function pasangCss() {
    if (document.getElementById("gio-proteksi-css")) return;
    var s = document.createElement("style");
    s.id = "gio-proteksi-css";
    s.textContent =
      "html{-webkit-user-select:none;user-select:none}" +
      "input,textarea,select,[contenteditable=\"true\"]{-webkit-user-select:text!important;user-select:text!important}" +
      "img{-webkit-user-drag:none}";
    document.head.appendChild(s);
  }

  /* 6 · watermark samar berulang */
  function pasangWatermark() {
    if (document.getElementById("gio-watermark")) return;
    var d = document.createElement("div");
    d.id = "gio-watermark";
    d.setAttribute("aria-hidden", "true");
    d.textContent = "© GIO910 · salinan tanpa izin dilarang";
    var c = [
      ["position", "fixed"], ["left", "0"], ["top", "0"], ["right", "0"], ["bottom", "0"],
      ["pointerEvents", "none"], ["zIndex", "2147483000"],
      ["display", "flex"], ["alignItems", "center"], ["justifyContent", "center"],
      ["transform", "rotate(-24deg)"],
      ["fontSize", "clamp(26px, 6vw, 76px)"], ["fontWeight", "800"], ["letterSpacing", "2px"],
      ["color", "rgba(120,180,255,0.055)"], ["whiteSpace", "nowrap"], ["overflow", "hidden"]
    ];
    for (var i = 0; i < c.length; i++) d.style.setProperty(c[i][0], c[i][1]);
    (document.documentElement || document.body).appendChild(d);
  }

  function pasang() {
    pasangCss();
    pasangWatermark();
  }
  if (document.head) pasang();
  else document.addEventListener("DOMContentLoaded", pasang);
})();
