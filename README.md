# Beasiswa — Ruang Seleksi
> **Sistem Pendukung Keputusan (SPK) Seleksi Penerima Beasiswa Berbasis Web**  
> Proyek Tugas Akhir / Praktikum Semester 3 Mata Kuliah Sistem Pendukung Keputusan — **Kelompok 1**

---

## 📌 Deskripsi Proyek

**Beasiswa — Ruang Seleksi** adalah aplikasi sistem pendukung keputusan *full-stack* yang dirancang untuk mempermudah, mendokumentasikan, dan mengotomatisasi proses seleksi penerima beasiswa secara objektif, transparan, dan akuntabel.

Sistem ini mengintegrasikan dua metode multikriteria (*Multi-Criteria Decision Making* / MCDM) populer, yaitu:
1. **Simple Additive Weighting (SAW)**
2. **Technique for Order Preference by Similarity to Ideal Solution (TOPSIS)**

Aplikasi dibangun dengan arsitektur modern berbasis monorepo yang memisahkan antara *backend* API (Laravel) dan antarmuka pengguna interaktif *frontend* SPA (React + Tailwind CSS).

---

## 💻 Prasyarat Sistem

Sebelum menjalankan proyek di lingkungan lokal, pastikan perangkat Anda telah terpasang dependensi berikut:

- **PHP**: Versi `8.2` atau lebih tinggi
- **Composer**: Versi `2.x`
- **Node.js**: Versi `18.x` atau lebih baru (disarankan LTS)
- **npm**: Versi `9.x` atau lebih baru
- **PostgreSQL**: Versi `15.x` atau lebih baru
- Ekstensi PHP yang wajib aktif: `pdo_pgsql`, `pgsql`, `mbstring`, `openssl`, `tokenizer`, `xml`, `ctype`, `json`, `bcmath`, `curl`

---

## 📁 Struktur Monorepo

Proyek ini disusun dalam struktur direktori monorepo berikut:

```text
Projectspk/
├── backend/            # RESTful API Backend (Laravel 11, Sanctum, PostgreSQL)
│   ├── app/            # Controllers, Models, Rules, Services (Algoritma SPK)
│   ├── config/         # Konfigurasi aplikasi, auth, database, cors, sanctum
│   ├── database/       # Migrasi tabel, seeder simulasi, factories
│   ├── routes/         # Definisi rute API & web
│   └── tests/          # Unit & Feature automated test suites
├── frontend/           # Single Page Application Frontend (React, Vite, Tailwind CSS)
│   ├── src/
│   │   ├── api/        # Klien Axios & integrasi endpoint backend
│   │   ├── components/ # Komponen UI antarmuka (dashboard, periode, kriteria, dsb.)
│   │   ├── context/    # React context untuk auth & session
│   │   └── styles/     # Styling global & tema warna (theme.css)
│   ├── package.json    # Manajemen dependensi frontend
│   └── vite.config.js  # Konfigurasi Vite bundler
├── docs/               # Dokumentasi teknis proyek
│   ├── database-erd.md # Skema relasi database & Mermaid ERD (10 tabel)
│   └── openapi.yaml    # Spesifikasi lengkap OpenAPI 3.0.3 Beasiswa API
├── .gitignore          # Konfigurasi git ignore root monorepo
└── README.md           # Panduan teknis utama (berkas ini)
```

---

## ⚙️ Panduan Instalasi & Menjalankan Sistem

### 1. Setup Backend (Laravel)

Buka terminal dan navigasikan ke direktori `backend`:

```bash
cd backend
```

1. **Pasang Dependensi PHP:**
   ```bash
   composer install
   ```

2. **Salin Berkas Konfigurasi Lingkungan:**
   ```bash
   cp .env.example .env
   ```

3. **Generate Application Key:**
   ```bash
   php artisan key:generate
   ```

4. **Siapkan Basis Data PostgreSQL:**
   Buat basis data baru bernama `beasiswa_spk` pada PostgreSQL Anda melalui terminal `psql` atau GUI seperti pgAdmin/DBeaver:
   ```sql
   CREATE DATABASE beasiswa_spk;
   ```
   Pastikan konfigurasi koneksi pada berkas `.env` sesuai dengan kredensial database Anda:
   ```env
   DB_CONNECTION=pgsql
   DB_HOST=127.0.0.1
   DB_PORT=5432
   DB_DATABASE=beasiswa_spk
   DB_USERNAME=postgres
   DB_PASSWORD=secret
   ```

5. **Jalankan Migrasi Database:**
   ```bash
   php artisan migrate
   ```

6. **Jalankan Seeder (Data Simulasi Development):**
   ```bash
   php artisan db:seed
   ```
   *Seeder akan mengisi akun demo, daftar kriteria default, data mahasiswa uji, dan periode seleksi contoh.*

7. **Buat Akun Administrator Pertama:**
   Gunakan perintah artisan custom berikut untuk membuat akun admin:
   ```bash
   php artisan app:create-admin
   ```
   *(Ikuti petunjuk di terminal untuk memasukkan nama, email, dan kata sandi)*

8. **Jalankan Server Backend:**
   ```bash
   php artisan serve --port=8000
   ```
   Server backend akan aktif di: `http://localhost:8000`

---

### 2. Setup Frontend (React + Vite)

Buka terminal baru dan arahkan ke direktori `frontend`:

```bash
cd frontend
```

1. **Pasang Dependensi Node.js:**
   ```bash
   npm install
   ```

2. **Siapkan Konfigurasi Lingkungan:**
   Salin berkas template lingkungan:
   ```bash
   cp .env.example .env
   ```
   Pastikan variabel `VITE_API_URL` mengarah ke server backend:
   ```env
   VITE_API_URL=http://localhost:8000
   ```

3. **Jalankan Server Pengembang Frontend:**
   ```bash
   npm run dev
   ```
   Aplikasi frontend dapat diakses melalui browser pada: `http://localhost:5173`

---

## 🔐 Konfigurasi Laravel Sanctum untuk SPA

Aplikasi menggunakan autentikasi berbasis cookie sesi (*cookie-based stateful authentication*) dari Laravel Sanctum untuk menjamin keamanan dari serangan XSS dan CSRF.

Pastikan nilai berikut terkonfigurasi dengan benar pada berkas `backend/.env`:

```env
# Domain klien frontend SPA yang diizinkan mengelola state sesi
SANCTUM_STATEFUL_DOMAINS=localhost:5173,127.0.0.1:5173

# Domain cookie sesi (harus cocok dengan host yang memanggil)
SESSION_DOMAIN=localhost

# Asal request CORS yang diizinkan
CORS_ALLOWED_ORIGINS=http://localhost:5173
```

### Alur Handshake Autentikasi:
1. Klien memanggil endpoint `GET /sanctum/csrf-cookie` untuk menginisialisasi cookie `XSRF-TOKEN`.
2. Axios menyisipkan token tersebut ke dalam header `X-XSRF-TOKEN` secara otomatis untuk setiap request berikutnya.
3. Klien memanggil `POST /login` dengan data `{ email, password }`.
4. Backend memvalidasi kredensial dan menerbitkan cookie sesi terenkripsi.

---

## 🧪 Menjalankan Pengujian (Automated Testing)

Backend telah dilengkapi dengan *test suite* (Feature & Unit Tests) untuk memastikan akurasi perhitungan algoritma SAW & TOPSIS, validasi hak akses per role, serta integritas siklus hidup periode:

```bash
cd backend
php artisan test
```

---

## 📦 Build untuk Lingkungan Produksi

Untuk melakukan kompilasi bundel aset produksi pada antarmuka frontend:

```bash
cd frontend
npm run build
```

Berkas hasil build siap rilis akan disimpan di dalam folder `frontend/dist/`.

---

## 🎨 Kustomisasi Tema Antarmuka

Tampilan UI "Ruang Seleksi" mengusung perpaduan warna modern bernuansa *academic emerald & deep slate* yang rapi. Seluruh token warna dikelola melalui variabel CSS di berkas:

📁 `frontend/src/styles/theme.css`

Daftar palet warna utama yang dapat disesuaikan:
```css
:root {
  --sidebar-bg: #182E40;    /* Latar belakang sidebar navigasi */
  --primary: #256C5E;       /* Warna aksen utama (emerald green) */
  --banner: #24594F;        /* Warna header/banner konteks */
  --accent: #DFBC73;        /* Warna highlight emas/prestasi */
  --page-bg: #EDF2F5;       /* Latar belakang konten halaman */
  --text-primary: #23384A;  /* Warna teks utama berkontras tinggi */
  --border: #DCE5EA;        /* Garis pembatas kartu & tabel */
  --card-green: #E8F5E9;    /* Kartu ringkasan status sukses */
  --card-blue: #E3F2FD;     /* Kartu ringkasan status pendaftar */
  --card-yellow: #FFF8E1;   /* Kartu ringkasan peringatan/kriteria */
  --card-purple: #F3E5F5;   /* Kartu ringkasan perhitungan */
}
```

---

## 🔄 Alur Kerja Aplikasi (Workflow Lifecycle)

Sistem mengontrol tahapan seleksi dengan aturan siklus berikut:

```text
[ 1. Buat Periode ] (draft)
         │
         ▼
[ 2. Tambah Peserta & Atur Kriteria/Bobot ] (total bobot = 100%)
         │
         ▼
[ 3. Buka Penilaian & Tugaskan Penilai ] (assessment)
         │
         ▼
[ 4. Isi Nilai Mahasiswa ] (autosave batch + deteksi konflik revisi)
         │
         ▼
[ 5. Hitung Metode SPK ] (SAW atau TOPSIS → calculation_run)
         │
         ▼
[ 6. Tinjau Hasil & Rekomendasi ] (cek kedaluwarsa & skor seri di batas kuota)
         │
         ▼
[ 7. Finalisasi ] (finalized - data & hasil dikunci permanen)
```

1. **Buat Periode Seleksi (`draft`)**: Admin membuat periode baru (atau menyalin kriteria dari periode sebelumnya), mengatur metode, kuota penerima, kriteria, bobot, serta mendaftarkan mahasiswa peserta.
2. **Buka Penilaian (`assessment`)**: Admin menugaskan akun penilai (`assessor`) yang berwenang dan membuka tahap penilaian.
3. **Pengisian Nilai**: Penilai yang ditugaskan atau Admin mengisi matriks nilai. Setiap perubahan valid menaikkan `revision` periode sehingga hasil perhitungan lama otomatis ditandai **Kedaluwarsa**.
4. **Eksekusi Perhitungan**: Admin memilih metode (`SAW` atau `TOPSIS`) dan menjalankan perhitungan. Backend memvalidasi seluruh prasyarat (metode terpilih, bobot 100%, nilai lengkap, dan tidak ada penghasilan nol pada kriteria *cost*) lalu menyimpan *snapshot* `calculation_run`.
5. **Tinjau Hasil & Finalisasi (`finalized`)**: Jika hasil masih **Terkini** (revisi cocok), Admin dapat memfinalisasi periode. Setelah `finalized`, seluruh peserta, nilai, dan konfigurasi terkunci permanen.

---

## 📐 Penjelasan Metode SPK: SAW & TOPSIS

### 1. Metode SAW (Simple Additive Weighting)
Metode SAW sering juga dikenal dengan istilah metode penjumlahan terbobot. Konsep dasarnya adalah mencari penjumlahan terbobot dari rating kinerja pada setiap alternatif di semua kriteria.

#### Langkah & Rumus SAW:
1. **Normalisasi Matriks Keputusan ($r_{ij}$):**
   - **Kriteria Keuntungan (*Benefit*):**
     $$r_{ij} = \frac{x_{ij}}{\max_i (x_{ij})}$$
   - **Kriteria Biaya (*Cost*):**
     $$r_{ij} = \frac{\min_i (x_{ij})}{x_{ij}}$$
   *Keterangan: $x_{ij}$ adalah nilai rating alternatif $i$ pada kriteria $j$.*

2. **Perhitungan Nilai Preferensi ($V_i$):**
   $$V_i = \sum_{j=1}^{n} w_j \cdot r_{ij}$$
   *Keterangan: $w_j$ adalah bobot dari kriteria ke-$j$. Nilai $V_i$ yang lebih besar mengindikasikan bahwa alternatif $A_i$ lebih direkomendasikan.*

---

### 2. Metode TOPSIS (Technique for Order Preference by Similarity to Ideal Solution)
Metode TOPSIS didasarkan pada konsep bahwa alternatif yang terpilih harus mempunyai jarak terpendek dari solusi ideal positif ($A^+$) dan memiliki jarak terjauh dari solusi ideal negatif ($A^-$).

#### Langkah & Rumus TOPSIS:
1. **Membuat Matriks Keputusan Ternormalisasi ($r_{ij}$):**
   $$r_{ij} = \frac{x_{ij}}{\sqrt{\sum_{k=1}^{m} x_{kj}^2}}$$

2. **Membuat Matriks Keputusan Ternormalisasi Terbobot ($y_{ij}$):**
   $$y_{ij} = w_j \cdot r_{ij}$$

3. **Menentukan Solusi Ideal Positif ($A^+$) dan Solusi Ideal Negatif ($A^-$):**
   - Solusi Ideal Positif ($A^+$):
     $$y_j^+ = \begin{cases} \max_i y_{ij}, & \text{jika } j \text{ adalah kriteria benefit} \\ \min_i y_{ij}, & \text{jika } j \text{ adalah kriteria cost} \end{cases}$$
   - Solusi Ideal Negatif ($A^-$):
     $$y_j^- = \begin{cases} \min_i y_{ij}, & \text{jika } j \text{ adalah kriteria benefit} \\ \max_i y_{ij}, & \text{jika } j \text{ adalah kriteria cost} \end{cases}$$

4. **Menghitung Jarak Separasi Alternatif:**
   - Jarak terhadap Solusi Ideal Positif ($D_i^+$):
     $$D_i^+ = \sqrt{\sum_{j=1}^{n} (y_{ij} - y_j^+)^2}$$
   - Jarak terhadap Solusi Ideal Negatif ($D_i^-$):
     $$D_i^- = \sqrt{\sum_{j=1}^{n} (y_{ij} - y_j^-)^2}$$

5. **Menghitung Nilai Preferensi Kedekatan Relatif ($V_i$):**
   $$V_i = \frac{D_i^-}{D_i^+ + D_i^-}$$
   *Nilai $V_i$ berada pada rentang $0 \le V_i \le 1$. Nilai $V_i$ yang mendekati 1 menunjukkan alternatif dengan prioritas penerimaan tertinggi.*

---

## 👥 Peran & Hak Akses Pengguna

Sistem membedakan hak akses berdasarkan dua peran utama:

| Kemampuan / Fitur | Administrator (`admin`) | Penilai (`assessor`) |
| :--- | :---: | :---: |
| Manajemen Pengguna & Akun | Penuh | Tidak Ada |
| Manajemen Data Induk Mahasiswa | Penuh | Lihat Daftar |
| Buat & Atur Periode Seleksi | Penuh | Lihat Periode Ditugaskan |
| Konfigurasi Kriteria & Bobot | Penuh | Baca-saja |
| Penugasan Akun Penilai | Penuh | Tidak Ada |
| Menginput / Merevisi Nilai Mahasiswa | Penuh (selama belum final) | Periode ditugaskan saat `assessment` |
| Eksekusi Kalkulasi SAW & TOPSIS | Penuh | Tidak Ada |
| Finalisasi Keputusan Beasiswa | Penuh | Tidak Ada |
| Ekspor Hasil Seleksi & Rekap CSV | Penuh | Periode ditugaskan |

---

## ⚠️ Batasan Sistem (System Constraints)

Harap perhatikan beberapa batasan arsitektur pada versi saat ini:
1. **Tidak Ada Sinkronisasi Lintas Instance (*Single Instance*):** Sistem beroperasi secara independen pada satu database terpusat dan belum mendukung replikasi *multi-master* atau konkurensi terdistribusi.
2. **Finalisasi Bersifat Permanen (*Irreversible*):** Setelah sebuah periode beralih status ke `finalized`, periode tersebut dikunci sepenuhnya. Nilai, kriteria, dan daftar mahasiswa tidak dapat disunting kembali untuk mencegah kecurangan atau perubahan historis.
3. **Agregasi Multi-Penilai Belum Tersedia:** Pengisian nilai kriteria pada satu mahasiswa dilakukan oleh satu penilai yang ditugaskan (atau menggunakan mekanisme revisi nilai terakhir), belum mendukung fitur konsensus rata-rata/median otomatis antar-banyak penilai.

---

## 🛡️ Kebijakan Penghapusan Mahasiswa

Untuk menjaga konsistensi audit dan integritas data historis:
> **Aturan Bisnis:** Data mahasiswa **TIDAK DAPAT DIHAPUS** apabila mahasiswa tersebut telah terdaftar dalam suatu periode seleksi yang **sudah difinalisasi (`finalized`)**.
> 
> Percobaan penghapusan pada kondisi ini akan memicu respons penolakan dari sistem berupa `409 Conflict` dengan pesan error penjelasan. Mahasiswa hanya dapat dihapus jika belum pernah mengikuti seleksi atau hanya terdaftar pada periode berstatus draf yang belum pernah difinalisasi.

---

## 🔑 Akun Demo (Seeder)

Setelah menjalankan `php artisan db:seed`, Anda dapat langsung masuk menggunakan akun default berikut:

- **Akun Administrator:**
  - **Email:** `admin@beasiswa.test`
  - **Password:** `password`
  - **Akses:** Seluruh modul operasional & administratif

- **Akun Penilai (Assessor):**
  - **Email:** `penilai@beasiswa.test`
  - **Password:** `password`
  - **Akses:** Modul lembar penilaian pada periode yang ditugaskan

---

## Dokumentasi Lanjutan

- [Dokumentasi Database ERD (10 Tabel & Relasi)](./docs/database-erd.md)
- [Spesifikasi OpenAPI 3.0.3](./docs/openapi.yaml)
