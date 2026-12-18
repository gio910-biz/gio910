# ARSITEKTUR & SKEMA INTEGRASI IoT: SMART VENDING, SMART DROPBOX & SMART DOOR ACCESS (GIO910 HOLDING INVESTASI)

Dokumen ini merancang skema teknis integrasi menyeluruh perangkat fisik (**Internet of Things / IoT**) dengan platform digital **GIO910 Holding OS** (Postgres Realtime Supabase, Edge Functions, serta AI Agent Pods AG-01 s.d. AG-18).

---

## 1. Status Saat Ini (Existing State vs Target State)

| Komponen | Status Saat Ini di Web/Portal | Target Integrasi IoT Fisik (Hardware) |
| :--- | :--- | :--- |
| **Akses Pintu Ruangan** | Simulasi RBAC digital (Hak Akses Ruang berdasarkan Tier SDM di web). | **Smart Door Access Lock**: ESP32 / RFID Reader (NFC/e-KTP/Mifare Desfire) + Magnetic Lock + Biometric Face Camera di depan setiap pintu ruangan. |
| **Vending Machine** | Tercatat di inventaris aset kantor & modul transaksi (Akun 1101/2101). | **IoT Smart Vending**: Modbus/MDB Protocol / ESP32 Controller terhubung ke Supabase via MQTT/WebSocket, pembayaran QRIS Dinamis & NFC Karyawan, restock otomatis oleh AG-07. |
| **Smart Dropbox (Kurir/Dokumen)** | Modul Dokumen Digital & Kearsipan (AG-17). | **Smart Locker / Dropbox Fisik**: Unit loker pintar di Lobi Utama (Lt 1) & Basement (B1) dengan barcode/QR scanner dokumen, sensor timbangan/IR, dan solenoid lock otomatis. |

---

## 2. Diagram Alur Arsitektur Integrasi (Edge to Cloud to Hardware)

```
[ PERANGKAT FISIK (IoT HARDWARE) ]
   ├── A. Smart Door Lock (RFID/NFC/Biometrik ESP32 di Pintu Rapat/Direksi/Server)
   ├── B. Smart Vending Machine (MDB Controller + QRIS Display + Relay Sensor)
   └── C. Smart Dropbox (Barcode Scanner + Solenoid Latch + Optical Sensor)
                   │
                   ▼  (Protokol Ringan: MQTT / TLS 1.3 / WSS)
   [ IoT GATEWAY / BROKER (Mosquitto / EMQX / Supabase Realtime WSS) ]
                   │
                   ▼  (Webhook & Edge Functions)
   [ GIO910 HOLDING BACKEND (Supabase Postgres + Edge API) ]
         ├── Tabel: `iot_access_logs` (Audit Trail SHA-256)
         ├── Tabel: `vending_inventory_tx` (Jurnal Otomatis PSAK)
         └── Tabel: `dropbox_deliveries` (Resi, Surat & Notifikasi)
                   │
                   ▼  (Orkestrasi AI Agents)
   [ AI AGENTS PODS KARYAWAN AI ]
         ├── AG-13 Compliance Watch: Verifikasi izin akses & anomali keamanan
         ├── AG-07 Field Ops Coordinator: Otomasi tiket restock vending machine
         ├── AG-17 Contract & Filing: Pencatatan tanda terima dokumen dropbox
         └── AG-18 Executive Orchestrator: Laporan harian ke Direksi & Komut
```

---

## 3. Rincian Teknis & Spesifikasi Implementasi

### A. Akses Masuk Tiap Ruangan (Smart Door Access Control)
1. **Perangkat Hardware Tiap Pintu**:
   - **Microcontroller**: ESP32-S3 WROOM (Dual Core, Wi-Fi 2.4GHz + BLE).
   - **Reader**: PN532 NFC / RFID reader (support e-KTP fisik & kartu ID Card RFID 13.56MHz Mifare) atau Kamera Biometrik (Face recognition via on-device embedding).
   - **Aktuator**: Magnetic Lock (EM Lock 280kg) + Relay optocoupler + Door Sensor (Reed switch) untuk mendeteksi pintu terbuka/tertutup.
   - **Exit Button**: Touchless Infrared Exit Switch di sisi dalam ruangan.
2. **Mekanisme Validasi & Keamanan (Zero-Trust Offline-First)**:
   - **Local Cache (Whitelist Offline)**: ESP32 menyimpan daftar token hash kartu lokal terenkripsi di flash memory; jika Wi-Fi putus, pimpinan/karyawan berwenang tetap bisa membuka pintu.
   - **Verifikasi Realtime**: Saat kartu ditempelkan:
     1. ESP32 mem-publish payload: `{ "device_id": "DOOR-L6-DIRUT", "rfid_hash": "...", "timestamp": 1796807663 }` via MQTT over WSS.
     2. Edge Function mencocokkan ke database karyawan. Jika Tier & Role cocok (misal Ruang Dewan Komisaris hanya KOM1, KOM2, KOM3, KA1, KA2), relay membuka pintu selama 5 detik.
     3. Tercatat langsung ke `iot_access_logs` di Supabase Postgres Realtime.
     4. Jika ada percobaan akses tidak sah > 3x, buzzer berbunyi dan AG-13 mengirim alert darurat ke WhatsApp Security di Basement.

---

### B. Smart Vending Machine (Pantry & Area Publik)
1. **Perangkat Hardware**:
   - Vending Controller Board MDB-to-RS232 / ESP32 Gateway.
   - Layar TFT Touchscreen / LCD e-Paper menampilkan status item, stok, dan QRIS Dinamis.
   - Modul Sensor Drop (Infrared Beam Sensor) untuk mendeteksi bahwa barang benar-benar jatuh ke baki pengambilan sebelum transaksi disahkan.
2. **Integrasi ke Sistem GIO910**:
   - **Mode Transaksi Karyawan**: Karyawan cukup tap kartu ID Holding (atau scan QR di aplikasi portal ``); saldo tunjangan makan/minum harian dipotong langsung dari dompet internal akun kantor.
   - **Mode Tamu/Publik**: Menampilkan QRIS dinamis; konfirmasi pembayaran diterima via Webhook Payment Gateway (Midtrans/Xendit) ke Postgres.
   - **Otomasi Restock oleh AI Agent**:
     - Bila stok minuman/camilan di tray tertentu `< 3 pcs`, database memicu trigger ke **AG-07 (Field Ops Coordinator)**.
     - AG-07 otomatis menerbitkan Purchase Order (PO) restock ke vendor konsumsi dan mengirim notifikasi WhatsApp ke tim *Housekeeping / Office Boy* di Basement.

---

### C. Smart Dropbox (Dokumen & Paket Korporat)
1. **Perangkat Hardware**:
   - Multi-compartment Smart Locker fisik di Lobi Lantai 1 & Pos Security B1.
   - Barcode & QR Code Scanner (menghadap luar untuk kurir ekspedisi JNE/TIKI/Grab/Gojek).
   - Solenoid Lock 12V independen di setiap pintu loker.
   - Sensor Berat / Micro-switch di dalam kompartemen untuk memverifikasi dokumen telah dimasukkan.
2. **Mekanisme Serah Terima Dokumen**:
   - **Kurir Datang**: Kurir men-scan nomor resi / kode pengiriman paket pada scanner Smart Dropbox.
   - **Pintu Loker Terbuka**: Sistem mencocokkan resi di database vendor/surat masuk. Kompartemen kosong yang sesuai otomatis terbuka.
   - **Konfirmasi Penutupan**: Kurir memasukkan dokumen dan menutup pintu. Sensor memastikan barang tersimpan.
   - **Pencatatan Otomatis**:
     - Sistem memotret paket/surat.
     - **AG-17 (Document Generator & Filing Agent)** membuat nomor registrasi tanda terima surat masuk (Nomor Agenda HOLD-IN-xxx).
     - Telegram / WhatsApp otomatis terkirim ke staf kesekretariatan CEO di Lantai 6 dengan kode PIN pembuka satu kali (*One-Time Access PIN*) untuk mengambil berkas tersebut.

---

## 4. Struktur Database Postgres Supabase (IoT Schema)

```sql
-- 1. Master Perangkat IoT Gedung
CREATE TABLE iot_devices (
    id VARCHAR(32) PRIMARY KEY, -- Contoh: 'DEV-DOOR-L6-CEO', 'DEV-VEND-L1-PANTRY', 'DEV-DROPBOX-LOBI'
    device_name VARCHAR(100) NOT NULL,
    device_type VARCHAR(30) NOT NULL, -- 'door_lock', 'vending', 'dropbox'
    floor_id INT NOT NULL, -- 0 (B1) s.d. 7
    room_key VARCHAR(20), -- 'DIRUT', 'BOARD', 'SERVER', dll.
    ip_address VARCHAR(45),
    mac_address VARCHAR(20) UNIQUE,
    api_key_hash VARCHAR(128) NOT NULL,
    status VARCHAR(20) DEFAULT 'ONLINE', -- 'ONLINE', 'OFFLINE', 'MAINTENANCE'
    last_ping TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Log Akses Pintu Ruangan Realtime
CREATE TABLE iot_door_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    device_id VARCHAR(32) REFERENCES iot_devices(id),
    user_id VARCHAR(20), -- 'CLEVEL1', 'KOM1', 'AG-01', dll.
    auth_method VARCHAR(20) NOT NULL, -- 'rfid_card', 'biometric_face', 'mobile_app', 'emergency_pin'
    access_status VARCHAR(20) NOT NULL, -- 'GRANTED', 'DENIED', 'FORCED_OPEN'
    reason VARCHAR(100),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Transaksi & Stok Vending Machine
CREATE TABLE iot_vending_slots (
    id SERIAL PRIMARY KEY,
    device_id VARCHAR(32) REFERENCES iot_devices(id),
    slot_number VARCHAR(10) NOT NULL, -- 'A1', 'A2', 'B1', dll.
    item_name VARCHAR(100) NOT NULL,
    price DECIMAL(12,2) NOT NULL,
    current_stock INT NOT NULL,
    min_stock_alert INT DEFAULT 3,
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Dokumen & Paket Smart Dropbox
CREATE TABLE iot_dropbox_parcels (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    device_id VARCHAR(32) REFERENCES iot_devices(id),
    compartment_no INT NOT NULL,
    tracking_no VARCHAR(50),
    sender_name VARCHAR(100),
    recipient_user_id VARCHAR(20), -- User holding penerima
    status VARCHAR(20) DEFAULT 'STORED', -- 'STORED', 'PICKED_UP', 'OVERDUE'
    pin_pickup VARCHAR(10),
    photo_url TEXT,
    stored_at TIMESTAMPTZ DEFAULT NOW(),
    picked_at TIMESTAMPTZ
);
```

---

## 5. Estimasi Kebutuhan Biaya & Komponen (Hardware Rollout)

1. **Per Pintu Ruangan (33 Ruangan Kantor)**:
   - Unit ESP32-S3 IoT Lock Controller Box + Catu Daya 12V 5A Backup Battery: ~Rp 450.000 / pintu.
   - Magnetic Lock 280kg + Bracket U/ZL + Tombol Exit Touchless: ~Rp 400.000 / pintu.
   - Total per pintu: ± **Rp 850.000 / pintu**.
2. **Smart Vending Controller (3 Unit di Pantry Lt 1, 4, 7)**:
   - MDB Interface Converter + ESP32 Webhook Relay + QRIS Screen: ± **Rp 1.800.000 / unit**.
3. **Smart Dropbox Loker (2 Unit: Lobi Lt 1 & Pos B1)**:
   - Mini PC Controller / ESP32 8-Channel Relay Solenoid + QR Barcode Bar: ± **Rp 3.500.000 / unit box**.
