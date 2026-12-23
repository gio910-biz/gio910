import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App";
import { useSesi } from "./lib/sesi";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>
);

// Validasi sesi ke server saat halaman dimuat: token yang dicabut/kedaluwarsa
// langsung dibuang — termasuk sesi lokal yang tersimpan di perangkat ini.
void useSesi.getState().periksaSesiServer();
