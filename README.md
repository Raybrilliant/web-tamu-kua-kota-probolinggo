# SI-TERPADU (Astro 5 SSR)
### Sistem Informasi Buku Tamu Digital & Layanan Pengaduan 5 KUA Kota Probolinggo

Aplikasi web modern untuk pencatatan buku tamu dan pelaporan pengaduan masyarakat pada 5 Kantor Urusan Agama (KUA) di Kota Probolinggo: **Wonoasih, Kedopok, Kanigaran, Kademangan, dan Mayangan**. Dibangun dengan **Astro 5 (SSR)**, terintegrasi dengan API Kemenag Kota Probolinggo, dan memakai penyimpanan **JSON** ringan untuk pengaturan portal.

---

## 🌟 Fitur Utama & Peningkatan Modern

1. **Desain Glassmorphism & Modern Emerald/Gold UI**:
   - Tampilan ultra modern dengan palet warna resmi Kemenag (Deep Emerald Green & Warm Amber Gold).
   - Efek latar animasi gradien ambient dinamis, kartu interaktif glassmorphic, dan tipografi kontemporer (*Plus Jakarta Sans*).
   - Jam digital realtime WIB dengan nama hari dan tanggal Indonesia resmi.

2. **Integrasi API Kemenag Kota Probolinggo**:
   - Seluruh data buku tamu, pengaduan, dan survei kepuasan diambil dari `https://solusi-api.kemenagkotaprobolinggo.id`.
   - Tidak memakai database SQLite/SQL lokal.
   - Pengaturan ringan portal (KUA aktif, background, avatar) disimpan sebagai JSON di `data/settings.json`.
   - Access token API diperbarui otomatis melalui refresh token.

3. **Buku Tamu Digital**:
   - Form interaktif dengan validasi data pengunjung.
   - Pilihan layanan KUA lengkap (Pemeriksaan Dokumen Nikah/Rujuk, Bimwin, Kemasjidan, Konsultasi Syariah, Zakat Wakaf, Daftar Nikah, dll).
   - Kolom isian otomatis saat memilih opsi "Lainnya (Tulis Manual)".
   - **Tanda Tangan Digital Retina Canvas**: Touch-friendly untuk layar smartphone / tablet, fitur *Undo*, dan *Clear*.
   - Animasi konfeti perayaan saat pendaftaran sukses.

4. **Layanan Pengaduan & Tracking Tiket**:
   - Pembuatan kode tiket pengaduan resmi otomatis (misal: `ADU-202611-001`).
   - Fitur unggah foto bukti pendukung dengan pratinjau langsung.
   - Tanda tangan digital pelapor.

5. **Panel Admin Komprehensif**:
   - Kartu KPI Ringkasan (Total Tamu, Total Pengaduan, Perlu Tindak Lanjut, Total Arsip Data).
   - Grafik interaktif bulanan (*Chart.js*) perbandingan buku tamu vs pengaduan.
   - Tabel data dengan filter bulan dan pencarian dinamis (Nama, No HP, Keperluan/Tiket).
   - Tautan langsung hubungi pelapor/pengunjung via WhatsApp.
   - Modal pratinjau tanda tangan dan foto bukti resolusi tinggi.
   - Fitur tindak lanjut pengaduan (Update status: Menunggu, Diproses, Selesai, Ditolak, beserta catatan tanggapan resmi KUA).
   - Ekspor laporan langsung ke format **Excel (.xlsx)** dan **PDF (.pdf)**.
   - Pengaturan profil admin (ganti nama, avatar, dan kata sandi).

---

### Login Admin

- **URL Login**: `http://localhost:4321/login`
- Login memakai akun SSO Kemenag Kota Probolinggo (**NIP + password**).
- Hanya role **HUMAS KUA** (salah satu dari 5 kecamatan), **Admin**, atau **Super Admin** yang diizinkan masuk.
- HUMAS hanya melihat data KUA-nya sendiri; Admin/Super Admin melihat seluruh data 5 KUA.
- Access token API diperbarui otomatis lewat refresh token selama sesi masih berlaku.

---

## ⚙️ Konfigurasi Environment (`.env`)

Salin `.env.example` menjadi `.env`, lalu sesuaikan:

```bash
ACTIVE_KUA=KUA Wonoasih
```

- `ACTIVE_KUA` opsional. Jika diisi, KUA aktif portal **mengalahkan** pengaturan di panel admin dan form KUA di panel menjadi read-only.
- Pilihan: `KUA Wonoasih`, `KUA Kedopok`, `KUA Kanigaran`, `KUA Kademangan`, `KUA Mayangan`.
- Di deployment (Dokploy), set variabel yang sama di **Environment** aplikasi, bukan hanya di file `.env`.
- Opsional: `API_BASE_URL`, `SESSION_SECRET`.

---

## 🚀 Panduan Menjalankan Aplikasi

### 1. Mode Pengembangan (Development)
Jalankan perintah berikut di terminal:
```bash
npm run dev
```
Buka browser pada alamat: **http://localhost:4321**

### 2. Mode Produksi (Production Server)
```bash
npm run build
npm start
```

---

## 📁 Struktur Direktori

```
webbukutamu/
├── astro.config.mjs         # Konfigurasi Astro SSR & adapter Node.js
├── package.json             # Dependensi proyek
├── tsconfig.json            # Konfigurasi TypeScript
├── data/
│   ├── settings.json        # Pengaturan portal (dibuat otomatis)
│   └── uploads/             # Background/avatar kustom
├── public/
│   └── favicon.svg          # Favicon resmi
└── src/
    ├── components/
    │   └── SignaturePad.astro  # Komponen TTD Digital Retina & Touch
    ├── layouts/
    │   ├── BaseLayout.astro    # Layout publik glassmorphic
    │   └── AdminLayout.astro   # Layout panel admin dengan sidebar & topbar
    ├── lib/
    │   ├── auth.ts             # Manajemen sesi, cookie & refresh token
    │   ├── settings.ts         # Penyimpanan pengaturan JSON
    │   ├── remoteApi.ts        # Client API Kemenag
    │   └── kuaConfig.ts        # Konfigurasi 5 KUA Kota Probolinggo
    ├── styles/
    │   └── global.css          # Desain sistem & utilitas CSS glassmorphism
    └── pages/
        ├── index.astro         # Beranda utama
        ├── buku-tamu.astro     # Form isian buku tamu digital
        ├── pengaduan.astro     # Form laporan pengaduan masyarakat
        ├── login.astro         # Halaman login admin
        ├── admin/
        │   ├── index.astro     # Dashboard ringkasan & grafik
        │   ├── buku-tamu.astro # Manajemen data buku tamu & ekspor
        │   ├── pengaduan.astro # Manajemen pengaduan & tindak lanjut
        │   └── pengaturan.astro# Pengaturan KUA aktif & background
        └── api/
            ├── pengaduan.ts    # Proxy API Pengaduan (POST, GET, PUT, DELETE)
            ├── kepuasan.ts     # Proxy API Survei Kepuasan
            ├── auth/
            │   ├── login.ts    # Endpoint login SSO Kemenag
            │   └── logout.ts   # Endpoint logout
            └── admin/
                └── profile.ts  # Update profil ke API Kemenag
```
