import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App";
import { useSesi } from "./lib/sesi";

// Lapisan proteksi konten (satu sumber: /aset/proteksi.js) — blokir salinan tak sah.
(() => {
  const el = document.createElement("script");
  el.src = "/aset/proteksi.js";
  el.defer = true;
  document.head.appendChild(el);
})();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>
);

// Validasi sesi ke server saat halaman dimuat: token yang dicabut/kedaluwarsa
// langsung dibuang — termasuk sesi lokal yang tersimpan di perangkat ini.
void useSesi.getState().periksaSesiServer();
