// gio-edit.js — penerap override Mode Edit (diam-diam, tanpa mengubah tampilan asli)
(async () => {
  try {
    let page = location.pathname || '/';
    if (page === '/' || page === '') page = '/index.html';
    if (page.endsWith('/')) page = page.slice(0, -1) + (page === '/' ? '' : '');
    const r = await fetch('https://bhgaryezfehvfrhzlgaa.supabase.co/functions/v1/gio-edit?page=' + encodeURIComponent(page), { cache: 'no-store' });
    if (!r.ok) return;
    const d = await r.json();
    for (const o of d.overrides || []) {
      try {
        const el = document.querySelector(o.selector);
        if (el) el.innerHTML = o.html;
      } catch (_e) { /* selector tidak valid — lewati */ }
    }
  } catch (_e) { /* offline / diblokir — abaikan */ }
})();
