# Sensus Pajak

Sistem entry data & kertas kerja untuk administrasi pajak daerah (**PBJT** — Pajak Barang dan
Jasa Tertentu). Admin menyusun **bank formulir**; petugas membuat **kertas kerja** bernomor
otomatis bersama timnya, lalu mengisi **data per formulir** — satu formulir boleh diisi
berkali-kali (mis. beberapa objek) — lengkap dengan **foto**, dan mengekspornya ke CSV.

- **Frontend** — React 18 + Vite, CSS biasa (tanpa framework UI), ikon [Lucide](https://lucide.dev),
  seluruh antarmuka Bahasa Indonesia
- **Backend** — Node.js + Express + Prisma ORM
- **Database** — MySQL 8
- **Auth** — JWT + bcrypt (khusus admin)
- **Deploy** — Railway: 1 service Node (API + hasil build frontend) + 1 database MySQL + 1 volume foto

---

## Daftar isi

1. [Alur pemakaian](#alur-pemakaian) · [Pemakaian di HP](#pemakaian-di-hp)
2. [Struktur repo](#struktur-repo)
3. [Menjalankan secara lokal](#menjalankan-secara-lokal)
4. [Variabel environment](#variabel-environment)
5. [Skrip npm](#skrip-npm)
6. [Hak akses](#hak-akses)
7. [Tes, lint & CI](#tes-lint--ci) · [Skema database](#skema-database)
8. [Format JSON jawaban](#format-json-jawaban)
9. [Foto](#foto)
10. [Penomoran anti-duplikat](#penomoran-anti-duplikat)
11. [Lokasi (GPS)](#lokasi-gps)
12. [NIK, NPWP, NOP PBB, RT & RW](#nik-npwp-nop-pbb-rt--rw) · [Integrasi NIB dan NOP](#integrasi-nib-dan-nop)
13. [Menyusun urutan formulir & pertanyaan](#menyusun-urutan-formulir--pertanyaan)
14. [Batas aplikasi](#batas-aplikasi)
15. [Referensi API](#referensi-api)
16. [Deploy ke server kantor](#deploy-ke-server-kantor) · [Deploy ke Railway](#deploy-ke-railway)
17. [Pemecahan masalah](#pemecahan-masalah)

---

## Alur pemakaian

1. **Buat kertas kerja** — nomor 5 digit tampil otomatis; pilih **tim petugas 1–8 orang** dari
   data petugas (petugas nomor 1 = penanggung jawab). Petugas yang belum terdaftar bisa
   didaftarkan langsung dari layar ini. Tekan **Buat kertas kerja**.
2. **Isi data per formulir** — tombol melayang **+ Tambah data** di halaman kertas kerja membuka
   pilihan bank formulir (di HP sebagai lembar dari bawah, di komputer sebagai jendela). Pilih
   formulir → isi → **Simpan**, atau **Simpan & tambah lagi** untuk objek berikutnya dengan
   formulir yang sama. Halaman kertas kerja sendiri hanya memuat data yang sudah terkumpul, supaya
   menambah data baru tidak tertukar dengan membuka data yang ada.
3. **Foto** — pertanyaan bertipe foto menyediakan **Ambil foto** (kamera belakang) dan
   **Dari galeri**. Foto diperkecil di browser lalu langsung diunggah.
4. **Susun bank formulir** (admin) — tambah pertanyaan dari bilah **Tambah pertanyaan**, lalu
   seret pegangan ⠿ untuk mengatur urutan formulir maupun urutan pertanyaan di dalamnya.
5. **Berkas tidak lengkap** — di bawah isian setiap data ada centang **Berkas tidak lengkap** dan
   kolom catatan (mis. "fotokopi KTP belum ada"). Data bertanda muncul dengan label merah; daftar
   kertas kerja punya saringan **Berkas tidak lengkap**, halaman kertas kerja punya tombol
   **Hanya berkas tidak lengkap**, dan Dashboard menampilkan jumlahnya (kartunya bisa diketuk).
   Formulir yang dinyalakan admin (sakelar **Boleh disimpan tanpa isian wajib bila ditandai Berkas
   tidak lengkap** di menu Formulir, mis. PBB-P2) boleh disimpan walau isian wajibnya kosong selama
   dicentang berkas tidak lengkap — kecuali pertanyaan Lokasi (koordinat), yang tetap wajib. Melepas
   centangnya mengembalikan semua kolom wajib.
6. **Tandai selesai** (minimal satu data), atau **Ekspor CSV** kapan saja.
   **Ubah petugas** dan penghapusan memerlukan login admin. Data yang sudah tersimpan tetap
   bisa dibuka dan diubah.
7. **Ajukan hapus** — petugas yang ingin menghapus kertas kerja atau satu data menekan
   **Ajukan hapus** di bagian bawah halamannya, memilih namanya dari tim, dan menulis alasan.
   Halaman itu lalu menampilkan pita kuning "diajukan untuk dihapus" (bisa dibatalkan selama
   belum diputuskan), dan data yang diajukan berlabel **Diajukan hapus** di halaman kertas kerjanya.
   Admin memutuskan lewat menu **Pengajuan Hapus** (di HP: dari kartu di Dashboard) atau
   langsung di pita halaman tersebut — **Setujui & hapus** atau **Tolak**. Pengajuan yang ditolak
   tetap disebutkan di halaman sasarannya supaya petugas tahu, dan semua keputusan tercatat di
   tab **Riwayat**.
8. **Cari & periksa tim** — kotak cari di daftar kertas kerja menerima nomor atau nama petugas.
   Beberapa kata tanpa koma (`surya recky`) menemukan tim yang berisi **semua** nama itu. Nama
   yang dipisah koma (`surya, supiyawati, syahrian, recky`) menemukan tim yang berisi **salah
   satunya**; kartu yang timnya kurang menyebut **Belum ada: …**, dan tombol **Belum lengkap**
   menyisakan tim yang kurang saja. Admin lalu bisa melengkapinya lewat **Tambah petugas
   massal** (centang kartunya → **Lanjut** → pilih petugas); nama yang sudah ada di tim dilewati.

---

## Pemakaian di HP

Aplikasi terutama dipakai petugas di lapangan lewat smartphone, jadi tampilannya disusun
untuk HP lebih dulu (desktop tetap memakai sidebar).

- **Navigasi seperti aplikasi** — bilah judul di atas dengan tombol kembali, bilah tab di bawah
  (Dashboard, Kertas Kerja, Peta, Petugas, dan — untuk admin — Ekspor & Formulir). Layar pengisian menyembunyikan bilah tab supaya
  lega, dan bilah tab juga tersembunyi saat papan ketik terbuka.
- **Tombol Kembali HP berfungsi** — tombol/gestur kembali berpindah antar-layar, bukan menutup
  aplikasi. Setiap layar punya alamat sendiri (mis. `/kertas-kerja/12/isi/3`), jadi bisa dimuat
  ulang tanpa kehilangan posisi.
- **Dropdown & kalender sebagai lembar dari bawah layar**, dengan pilihan setinggi jari; daftar
  lebih dari 8 pilihan (mis. kelurahan) punya kotak cari. Tombol Kembali menutup lembarnya.
- **Nyaman disentuh** — teks input 16 px (iPhone tidak memperbesar layar saat mengetik), sasaran
  sentuh 44–48 px, keyboard angka untuk nominal & NIP, dan tombol **Simpan** menempel di dasar
  layar. Tombol Simpan terkunci selama foto masih diunggah.
- **Draf otomatis di perangkat** — isian disimpan ke penyimpanan browser setiap kali berubah. Bila
  halaman tertutup, HP kehabisan baterai, atau sinyal hilang, saat formulir dibuka lagi muncul
  tawaran **Lanjutkan isian**. Draf dihapus setelah data berhasil tersimpan. Foto pada draf yang
  lebih tua dari 20 jam perlu diambil ulang (unggahan yang tak pernah disimpan dibersihkan server
  setelah 24 jam).
- **Dialog milik aplikasi** — konfirmasi hapus dan peringatan "belum disimpan" memakai dialog
  sendiri, bukan `window.confirm` bawaan browser: bahasanya Indonesia, tombolnya setinggi jari
  dan menempel di dasar layar, serta bisa ditutup dengan tombol Kembali HP.
- **Pasang ke layar utama** — Chrome Android: menu ⋮ → *Instal aplikasi / Tambahkan ke layar
  utama*. Safari iPhone: *Bagikan* → *Tambah ke Layar Utama*. Aplikasi lalu terbuka tanpa bilah
  alamat, langsung ke daftar kertas kerja. Fitur ini membutuhkan HTTPS (sudah tersedia di Railway).

> Belum ada mode offline penuh: **menyimpan ke server tetap membutuhkan koneksi**. Tanpa koneksi,
> isian aman sebagai draf di perangkat dan bisa disimpan setelah sinyal kembali.

---

## Struktur repo

Monorepo dengan npm workspaces — satu `npm install` di root menyiapkan keduanya.

```
.
├── client/                         React (Vite)
│   ├── public/                     lambang.webp (sumber) + ikon turunannya, manifest
│   └── src/
│       ├── App.jsx                 sidebar, navigasi, status login
│       ├── api.js                  klien REST, token, unggah foto
│       ├── styles.css
│       ├── lib/
│       │   ├── format.js           format tanggal, ribuan, NIK/NPWP/NOP, daftar tipe pertanyaan
│       │   ├── answers.js          konversi nilai UI <-> JSON API, validasi wajib & panjang digit
│       │   ├── ringkas.js          judul & ringkasan data untuk daftar
│       │   ├── router.js           alamat per layar + tombol Kembali HP + konfirmasi keluar
│       │   ├── admin.js            status login admin untuk komponen dalam
│       │   ├── konfigurasi.js      batas aplikasi dari server (petugasMaks dll.)
│       │   ├── lapisanPeta.js      lapisan GIS di Peta Sensus: daftar, nyala/mati per browser, unduh isi
│       │   ├── persilBpn.js        persil BPN di Peta Sensus: ringkasan, pilihan kecamatan, warna (BPN / NOP PBB / Terintegrasi), ubin kanvas
│       │   ├── padanan.js          pemadanan NIB-NOP di layar: pilihan -> keputusan, petunjuk luas, baris status
│       │   ├── titipanBidang.js    bidang + NOP dari tab NOP Peta Sensus yang diisikan ke formulir PBB berikutnya
│       │   ├── nib.js              jawaban Bidang Tanah BPN (NIB): bentuk, tampilan, NIB dari sertifikat
│       │   ├── useLokasiSaya.js    tombol "Lokasi saya" (peta Lokasi, Bidang, dan Peta Sensus): mengikuti GPS 30 detik sampai peta digeser
│       │   ├── shapefile.js        pembaca shapefile persil BPN di browser + tebakan sistem koordinat
│       │   ├── useDragUrut.js      seret (drag & drop) untuk menyusun ulang daftar
│       │   ├── useMobile.js        deteksi tata letak HP
│       │   └── useOutside.js
│       ├── components/
│       │   ├── Icons.jsx           semua ikon (Lucide) + lambang, satu tempat
│       │   ├── CustomSelect.jsx    dropdown kustom (BUKAN <select>)
│       │   ├── DatePicker.jsx      kalender kustom (BUKAN <input type="date">)
│       │   ├── MoneyInput.jsx      nominal berformat ribuan + awalan "Rp"
│       │   ├── FotoInput.jsx       kamera/galeri, perkecil, unggah, pratinjau
│       │   ├── PetugasTim.jsx      penyusun tim petugas 1–8 orang
│       │   ├── LoginAdmin.jsx      kartu login admin (dipakai /masuk & /formulir)
│       │   ├── Sheet.jsx           lembar pilihan dari bawah layar (HP)
│       │   ├── WilayahInput.jsx    kecamatan & kelurahan bertingkat
│       │   ├── LokasiInput.jsx     titik GPS + akurasi
│       │   ├── Dialog.jsx          dialog konfirmasi aplikasi (pengganti window.confirm)
│       │   ├── PengajuanHapus.jsx  pita pengajuan menunggu + isian "Ajukan hapus"
│       │   ├── KelolaLapisan.jsx   admin: unggah / atur / hapus lapisan GIS (GeoJSON)
│       │   ├── KelolaPersil.jsx    admin: impor shapefile persil BPN, ringkasan, hapus
│       │   ├── NibInput.jsx        pertanyaan Bidang Tanah BPN: usulan dari titik, pilih di peta, ketik NIB sertifikat
│       │   ├── PetaBidang.jsx      peta pemilih bidang BPN (mesin peta/BidangGoogle & BidangLeaflet)
│       │   ├── PitaTitipan.jsx     pengingat di kertas kerja: bidang dari peta akan terisi di formulir PBB
│       │   ├── NopBidang.jsx       NOP di satu bidang (tab NOP peta & kotak bidang formulir): status padanan, daftar, tambah, hapus
│       │   ├── PadankanBidang.jsx  jendela Padankan: NOP mana yang benar untuk bidang ini, NOP lainnya kenapa
│       │   ├── peta/PanelBidang.jsx panel bidang Peta Sensus (kiri atas): tab NIB & tab NOP (padankan / tambah / hapus NOP)
│       │   ├── peta/               mesin peta Google & Leaflet, bersama.jsx, PilihLapisan.jsx (tombol Lapisan), CariNib.jsx
│       │   ├── Fields.jsx          semua tipe input pengisian (termasuk NIK, NPWP, NOP, NIB, RT & RW)
│       │   └── Toast.jsx, Ui.jsx
│       └── pages/
│           ├── Dashboard.jsx
│           ├── kertas-kerja/       satu berkas per layar
│           │   ├── index.js        barel: keempat layar di bawah ini
│           │   ├── Daftar.jsx      daftar + pencarian + penyaringan
│           │   ├── Buat.jsx        wizard nomor + tim petugas
│           │   ├── Detail.jsx      tim, kemajuan, daftar data, ekspor
│           │   ├── IsiData.jsx     isi & ubah satu data + draf otomatis
│           │   └── bersama.js      perkakas kecil yang dipakai keempatnya
│           ├── PetugasPage.jsx
│           ├── PengajuanPage.jsx   antrean & riwayat pengajuan hapus (admin)
│           └── FormulirPage.jsx    login admin + penyusun formulir
│
├── server/                         Express + Prisma
│   ├── index.js                    app, static client/dist, error handler, startup
│   ├── prisma/
│   │   ├── schema.prisma
│   │   ├── migrations/             migrasi SQL siap `migrate deploy`
│   │   └── seed.js                 data contoh (formulir + petugas)
│   ├── data/
│   │   ├── wilayah-indonesia.tsv   kode & nama wilayah Kemendagri se-Indonesia (dibangkitkan)
│   │   └── perbarui-wilayah.js     pembangun berkas TSV di atas dari sumbernya
│   ├── src/
│   │   ├── config.js               pembacaan .env + guard produksi
│   │   ├── batas.js                petugasMaks & fotoMaks - satu sumber untuk klien juga
│   │   ├── auth.js                 bcrypt, JWT (+versi token), middleware admin, seed admin
│   │   ├── keamanan.js             header keamanan (CSP dll.)
│   │   ├── laju.js                 pembatas laju bersama (login, cek NOP, cari wilayah)
│   │   ├── nomor.js                penomoran 5 digit dalam transaksi
│   │   ├── answers.js              normalisasi & validasi nilai per tipe
│   │   ├── entri.js                simpan data: jawaban, rincian tarif, tautan foto
│   │   ├── foto.js                 simpan/hapus berkas foto + pembersih foto yatim (per batch)
│   │   ├── hapus.js                hapus kertas kerja / data + tutup pengajuan hapusnya
│   │   ├── pengajuan.js            validasi & bentuk JSON pengajuan hapus
│   │   ├── wilayah.js              data kecamatan & kelurahan Kota Banjarbaru + normalisasi nilai wilayah
│   │   ├── wilayahIndonesia.js     pencarian kelurahan/desa se-Indonesia (dimuat ke memori saat dipakai)
│   │   ├── bentuk.js               bentuk keluaran JSON bersama
│   │   ├── format.js               format tanggal/uang + penyusun CSV (anti rumus)
│   │   ├── ekspor.js               susunan tabel ekspor (satu pintu untuk semua jenis ekspor) + penulis CSV & Excel
│   │   ├── eksporPeta.js           tabel ekspor -> titik GeoJSON / KML untuk QGIS, ArcGIS, Google Earth
│   │   ├── lapisanPeta.js          pembaca & perapi GeoJSON lapisan GIS (tolak CRS selain EPSG:4326)
│   │   ├── persil.js               persil BPN: periksa kiriman impor, petak peta, bidang di titik, cari NIB
│   │   ├── integrasi.js            integrasi NIB-NOP: pola hubungan, status bidang di peta, laporan & daftar kerja
│   │   ├── muatEkspor.js           pemuatan data ekspor besar secara bertahap (hemat memori)
│   │   ├── eksporWilayah.js        aturan ekspor per kecamatan / kelurahan objek pajak
│   │   ├── eksporSpj.js            laporan SPJ: satu baris per kertas kerja (tanggal, petugas, wilayah & RT/RW objek)
│   │   ├── cadangan.js             cadangan manual: mysqldump, arsip foto per bulan, tiket unduh
│   │   └── routes/                 auth, petugas, formulir, kertasKerja, entri, pengajuan, foto, dashboard, peta, lapisan, persil, integrasi, nop, wilayah, ekspor, cadangan
│   └── test/                       tes node:test - logika murni, tanpa database
│
├── uploads/                        foto (lokal; di Railway pakai volume) — tidak di-commit
├── .github/workflows/ci.yml        lint + tes + build + prisma validate
├── eslint.config.js                satu konfigurasi untuk server & client
├── package.json                    workspaces + skrip + path schema Prisma
├── railway.json · nixpacks.toml
└── .env.example
```

---

## Menjalankan secara lokal

### Prasyarat

- Node.js **18.18+** (disarankan 20 LTS)
- MySQL **8**

### 1. Siapkan database MySQL

**Opsi A — MySQL yang terpasang di komputer**

```sql
CREATE DATABASE formkita CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'formkita'@'localhost' IDENTIFIED BY 'formkita';
GRANT ALL PRIVILEGES ON formkita.* TO 'formkita'@'localhost';
FLUSH PRIVILEGES;
```

**Opsi B — Docker (paling cepat)**

```bash
docker run -d --name formkita-mysql \
  -e MYSQL_ROOT_PASSWORD=formkita \
  -e MYSQL_DATABASE=formkita \
  -p 3306:3306 mysql:8.0
```

> Gunakan tag `mysql:8.0`. Tag `mysql:8` kini mengarah ke 8.4 yang sudah membuang
> beberapa opsi server lama.

### 2. Install, konfigurasi, migrasi

```bash
npm install                     # ikut menjalankan prisma generate
cp .env.example .env            # PowerShell: Copy-Item .env.example .env
npx prisma migrate deploy
```

Sesuaikan `DATABASE_URL`, `JWT_SECRET`, `ADMIN_USERNAME`, dan `ADMIN_PASSWORD` di `.env`.

### 3. Jalankan

```bash
npm run dev
```

- Frontend (Vite) — <http://localhost:5173> ← **buka ini**
- Backend (Express) — <http://localhost:4000>

Foto tersimpan di folder `uploads/` di root repo (atau `UPLOAD_DIR`).

### Mode produksi di lokal

```bash
npm run build && npm start      # buka http://localhost:4000
```

### Data contoh

Dengan `SEED_DEMO=true`, saat start pertama pada database kosong aplikasi mengisi 3 formulir
contoh (termasuk pertanyaan foto dan kecamatan & kelurahan) dan 3 petugas. Manual: `npm run db:seed`.

---

## Variabel environment

| Variabel         | Wajib | Default         | Keterangan                                                              |
| ---------------- | :---: | --------------- | ----------------------------------------------------------------------- |
| `DATABASE_URL`   |  ✅   | —               | `mysql://user:pass@host:port/db`                                        |
| `JWT_SECRET`     |  ✅   | —               | Penanda tangan token admin. **Server menolak start di produksi tanpa ini.** |
| `JWT_EXPIRES_IN` |       | `12h`           | Masa berlaku token admin                                                |
| `JWT_PETUGAS_EXPIRES_IN` |  | `30d`       | Masa berlaku sesi petugas (HP diingat); diperpanjang otomatis selama aplikasi dipakai |
| `ADMIN_USERNAME` |       | `admin`         | Akun admin yang di-seed saat start pertama                              |
| `ADMIN_PASSWORD` |       | `admin123`      | Password admin saat akun pertama dibuat (disimpan sebagai hash bcrypt). **Di produksi server menolak start bila akunnya belum ada dan nilainya lemah** — kosong, < 8 karakter, atau nilai contoh seperti `admin123` |
| `PORT`           |       | `4000`          | Port HTTP. **Railway meng-inject ini** — jangan di-hardcode             |
| `HOST`           |       | `0.0.0.0`       | Alamat yang didengarkan. **Di server kantor isi `127.0.0.1`** agar hanya bisa dicapai lewat reverse proxy |
| `UPLOAD_DIR`     |       | `./uploads`     | Folder foto. **Di Railway arahkan ke mount path volume.**               |
| `UPLOAD_MAX_MB`  |       | `8`             | Batas ukuran satu foto yang diterima server                             |
| `APP_TIMEZONE`   |       | `Asia/Makassar` | Zona waktu kolom "Waktu input" pada CSV                                 |
| `SEED_DEMO`      |       | `false`         | `true` = isi data contoh bila database kosong                           |
| `MYSQLDUMP_PATH` |       | —               | Lokasi `mysqldump` untuk *Unduh database*; kosong = dicari otomatis      |
| `CORS_ORIGIN`    |       | —               | Asal frontend saat dev. Kosongkan di produksi (satu origin)             |
| `EPBB_API_URL`   |       | —               | Endpoint cek NOP EPBB, mis. `https://epbb.contoh.go.id/api/nop/cek`. Kosong = tombol **Lihat** tidak tampil |
| `EPBB_API_KEY`   |       | —               | Kunci API EPBB — sama dengan `api_nop_key` di EPBB                       |
| `EPBB_TIMEOUT_MS`|       | `10000`         | Batas tunggu respons EPBB                                               |
| `APP_URL`        |       | —               | Alamat publik aplikasi, mis. `https://sensus.contoh.go.id`. Dipakai menyusun tautan foto di berkas ekspor; kosong = diambil dari header `Host` permintaan |
| `GOOGLE_MAPS_API_KEY` |  | —               | Kunci Maps JavaScript API. Kosong = peta memakai OpenStreetMap / Esri saja. Lihat [Peta Google](#peta-google) |

---

## Skrip npm

| Perintah                   | Fungsi                                                       |
| -------------------------- | ------------------------------------------------------------ |
| `npm run dev`              | Backend + frontend bersamaan (hot reload)                    |
| `npm run build`            | Build frontend ke `client/dist`                              |
| `npm start`                | Jalankan server produksi                                     |
| `npm test`                 | Jalankan tes (tanpa database — logika murni saja)            |
| `npm run lint`             | Periksa server & client dengan ESLint                        |
| `npm run prisma:migrate`   | Buat migrasi baru saat skema berubah                         |
| `npm run prisma:deploy`    | Terapkan migrasi (dipakai di Railway)                        |
| `npm run prisma:studio`    | Lihat isi database                                           |
| `npm run db:seed`          | Isi data contoh                                              |

---

## Hak akses

Ada tiga jenis akun: **admin**, **petugas**, dan **pejabat** (hanya melihat).
Semuanya masuk lewat layar login yang sama; server yang menentukan siapa yang masuk.

Selama **Wajib login** (halaman **Petugas**) belum dinyalakan, halaman lapangan
tetap terbuka tanpa login seperti semula, dan hanya pengelolaan serta penghapusan
yang butuh login admin.

> **Perhatikan:** tanpa wajib login, siapa pun yang tahu alamat aplikasi bisa
> membaca dan mengubah data sensus di halaman lapangan — termasuk NIK, NPWP,
> nomor telepon, alamat, foto, dan titik koordinat rumah wajib pajak. Nyalakan
> wajib login setelah akun petugas dibagikan.

### Login petugas

Admin membuatkan akun dari halaman **Petugas**:

1. **Buat akun untuk N petugas** — username dibuat dari nama (`andi.saputra`,
   gelar dibuang, kembaran diberi angka) dan password acak 10 huruf tanpa huruf
   yang mudah tertukar. Daftarnya terunduh sebagai Excel; **itu satu-satunya
   salinan password** — yang tersimpan di database hanya hash-nya. Paling banyak
   100 akun per klik.
2. Bagikan username & password ke masing-masing petugas. Petugas login sekali di
   HP-nya; **HP diingat 30 hari sejak terakhir dipakai** (diperpanjang otomatis
   paling sering sehari sekali), jadi yang membuka aplikasi minimal sebulan sekali
   tidak perlu login lagi. Sesi admin tetap 12 jam.
3. Nyalakan **Wajib login**. Sejak itu semua API — termasuk foto dan cek NOP
   EPBB — menolak permintaan tanpa sesi (`401` dengan `perluMasuk: true`), dan
   setiap layar selain **Dashboard** berganti kartu login. Dashboard sengaja
   tetap terbuka supaya pimpinan bisa memantau tanpa akun; isinya hanya angka
   ringkasan dan nama 10 petugas teratas, tanpa data wajib pajak. Yang tetap
   terbuka hanya `/api/auth/*`, `/api/konfigurasi`, `/api/dashboard/stats`, dan
   `/api/health`. Admin selalu bisa masuk, jadi saklar ini tidak bisa mengunci
   aplikasi.

Per petugas, tombol **Akun** membuka: ganti username / buat password baru (lupa
password), **Keluarkan dari semua HP** (HP hilang — akunnya tetap), dan **Hapus
akun**. Petugas bisa mengganti password sendiri di halaman **Akun**.

Setelah login, petugas otomatis menjadi anggota pertama saat membuat kertas kerja
dan terpilih sebagai pengaju hapus, dan namanya tercatat pada data yang ia simpan
(kolom **Diisi oleh** di ekspor) serta pada titik lokasi yang ia tetapkan.

**Foto** dimuat lewat `<img>`, yang tidak bisa membawa header `Authorization`.
Karena itu login juga memasang cookie `sp_foto` (HttpOnly, SameSite=Lax,
`Path=/api/foto`) berisi token yang sama. Cookie hanya diterima untuk permintaan
baca dan browser tidak mengirimnya ke endpoint lain, jadi tidak membuka celah
CSRF. Tautan foto di berkas ekspor tetap bisa dibuka di browser yang sudah login.

### Akun pejabat

Untuk pimpinan yang perlu memantau tanpa bisa mengubah apa pun. Admin
membuatnya di halaman **Petugas → Akun Pejabat** (nama/jabatan, username,
password; password hanya tampil sekali setelah disimpan). Dari tombol **Akun**
di barisnya, admin bisa mengganti nama, username, atau password,
**Keluarkan dari semua perangkat**, dan **Hapus akun**. Pejabat bukan petugas,
jadi tidak muncul di pilihan tim kertas kerja. Username tidak boleh sama dengan
akun admin, petugas, atau pejabat lain. Sesinya diingat 30 hari seperti petugas.

Yang bisa dilakukan pejabat:

- **Melihat** Dashboard, daftar & detail kertas kerja, isi setiap data (tampilan
  baca saja, termasuk foto dan koordinat), Peta Sensus, dan daftar petugas.
- **Mengganti password sendiri** dan keluar.

Yang tidak bisa: membuat kertas kerja, menambah / mengubah data, menandai
selesai, mengunggah foto, mengajukan
hapus, cek NOP ke EPBB, serta semua aksi khusus admin (ekspor, pengajuan hapus,
formulir, petugas).

Pengamannya ada di server: `tolakTulisPejabat` di
[`server/src/auth.js`](server/src/auth.js) dipasang untuk seluruh `/api` dan
menjawab **403** untuk setiap permintaan selain `GET`/`HEAD` dari akun pejabat
(kecuali `/auth/password`, `/auth/keluar`, `/auth/login`), juga untuk `GET /nop/*`.
Karena aturannya satu untuk semua, rute tulis yang ditambahkan kelak otomatis
tertutup bagi pejabat. Tombol yang disembunyikan di layar hanya untuk kenyamanan.

### Login admin

Prinsipnya: **pekerjaan lapangan terbuka, pengelolaan dan penghapusan butuh admin.**

| Aksi                                                                         | Perlu login admin |
| ---------------------------------------------------------------------------- | :---------------: |
| Melihat dashboard, kertas kerja, formulir, dan daftar petugas                 |        —          |
| Membuat kertas kerja beserta timnya, menandai selesai                         |        —          |
| Mengisi data, mengubah data, mengunggah & melihat foto                        |        —          |
| Mengajukan hapus kertas kerja / data, membatalkan pengajuan yang menunggu      |        —          |
| **Melihat, menyetujui & menolak pengajuan hapus**                             |       ✅          |
| **Ekspor CSV & Excel (kertas kerja, formulir, seluruh data, daftar petugas)** |       ✅          |
| **Mengubah tim petugas kertas kerja yang sudah dibuat**                       |       ✅          |
| **Menambah / mengubah / menghapus petugas, impor daftar petugas**             |       ✅          |
| **Membuat akun login petugas, menyalakan wajib login**                        |       ✅          |
| **Menghapus kertas kerja**                                                    |       ✅          |
| **Menghapus data (entri)**                                                    |       ✅          |
| **Membuat / mengubah / menghapus formulir**                                   |       ✅          |

Aksi khusus admin **tidak ditampilkan** selama belum login; di tempatnya muncul
pemberitahuan singkat beserta tombol **Masuk admin** — kecuali tombol hapus, yang
digantikan tombol **Ajukan hapus**. Menu **Formulir**, **Ekspor**, dan **Pengajuan
Hapus** disembunyikan sebelum login. Login bisa dibuka kapan saja lewat `/masuk`
(tombol **Masuk** di kaki sidebar, atau **Masuk** di bilah atas pada HP).

Menyembunyikan tombol hanya untuk kenyamanan — **server memeriksa token pada setiap
aksi khusus admin** dan menjawab `401` bila tidak ada (`403` untuk petugas yang
sudah login), jadi memanggil API langsung pun tetap ditolak.

### Pengamanan akun admin

- **Percobaan login dibatasi** 10 kegagalan per username per IP dan 50 kegagalan
  per IP, per 15 menit. Yang dihitung hanya percobaan yang gagal, sehingga yang
  tahu passwordnya tidak pernah terkunci; batas per IP sengaja longgar karena
  petugas yang belajar login bersama di kantor keluar lewat IP yang sama.
  Username yang tidak terdaftar dijawab dengan pesan dan waktu yang sama.
- **Password lemah ditolak di produksi.** Bila akun admin belum ada dan
  `ADMIN_PASSWORD` kosong, kurang dari 8 karakter, atau masih nilai contoh
  (`admin123` dan sejenisnya), server berhenti dengan pesan yang menjelaskan
  sebabnya — lebih baik gagal deploy daripada berjalan dengan admin yang bisa ditebak.
- **Ganti password mencabut semua sesi.** Setiap akun punya nomor versi token yang
  naik saat password diganti; token lama yang masih dalam masa berlaku
  langsung ditolak, termasuk di perangkat lain. Perangkat yang sedang dipakai
  mengganti password menerima token baru dan tidak ikut terlempar.
- **Sesi admin 12 jam, tidak diperpanjang**, supaya komputer kantor yang dipakai
  bersama tidak tetap masuk. Sesi petugas 30 hari dan diperpanjang (lihat
  [Login petugas](#login-petugas)).
- **Sinyal hilang tidak mengeluarkan siapa pun.** Pemeriksaan sesi saat aplikasi
  dibuka hanya membuang token bila server menjawab 401; gagal terhubung tidak
  dianggap sesi berakhir.

### Mengubah pembagian ini

Semuanya ditentukan oleh ada-tidaknya middleware `requireAdmin` pada sebuah route.
Misalnya, agar petugas boleh menghapus datanya sendiri, hapus `requireAdmin` dari
`DELETE` di [`server/src/routes/entri.js`](server/src/routes/entri.js) lalu buang
`auth: true` pada `deleteEntri` di [`client/src/api.js`](client/src/api.js).

---

## Tes, lint & CI

```bash
npm test        # node --test, tanpa database
npm run lint    # ESLint untuk server & client sekaligus
```

Tes sengaja hanya menyentuh **logika murni** — validasi jawaban, penyusunan CSV
& Excel, pembatas laju, pembacaan berkas impor, dan penyaring
titik peta. Karena itu tidak ada database di CI, dan `npm test` bisa dijalankan di
mana saja tanpa persiapan. Berkas tesnya ada di [`server/test/`](server/test/).

Beberapa hal yang dikunci tes, supaya tidak diam-diam kembali rusak:

| Berkas tes             | Yang dijaga                                                            |
| ---------------------- | ---------------------------------------------------------------------- |
| `format.test.js`       | Sel CSV yang akan dibaca Excel sebagai rumus selalu dilucuti           |
| `keamanan.test.js`     | Header keamanan dan host ubin peta di CSP                               |
| `laju.test.js`         | Pembatas login hanya menghitung percobaan yang gagal                   |
| `auth.test.js`         | Password contoh ditolak; versi token ikut ditandatangani               |
| `answers.test.js`      | Arti "kosong" tiap tipe pertanyaan (sisi server sebagai acuan)         |
| `imporPetugas.test.js` | Pembacaan .csv/.xlsx daftar petugas & penomoran barisnya               |
| `peta.test.js`         | Titik tanpa koordinat tidak pernah masuk peta                          |
| `kertasKerja.test.js`  | Batas paginasi daftar, serta pencarian & penyaringan yang pindah ke server |
| `ekspor.test.js`       | Lokasi terekspor sebagai kolom latitude & longitude, utuh di Excel; semua jenis ekspor memberi urutan, *No. data*, dan isi baris yang sama; satu kolom nama & NIP per petugas; RT & RW dipecah |
| `eksporSpj.test.js`    | Laporan SPJ: satu baris per kertas kerja, kolom petugas sebanyak tim terbesar, tanggal di zona waktu aplikasi & sebagai tanggal Excel, wilayah & RT/RW dari data pertama, urutan & saringan per wilayah, pilihan RW / RT; tanpa isian wilayah objek: titik koordinat objek lalu GPS (kantor / kasar dilewati) dipetakan ke kecamatan & kelurahan BPN berkode SISMIOP |
| `eksporTim.test.js`    | Petugas & tim per kelurahan: anggota sama (urutan apa pun) = satu tim, penanggung jawab dari kertas kerja pertama, kelurahan dari kode atau nama, kelurahan tanpa tim tetap ikut, kertas kerja tanpa kelurahan / di luar Banjarbaru di kelompok terakhir, saringan kecamatan / kelurahan, PDF |
| `eksporPeta.test.js`   | GeoJSON / KML: titik [bujur, lintang] dari kolom Lokasi, baris tanpa koordinat dihitung, kolom sama di setiap titik, teks KML di-escape |
| `lapisanPeta.test.js`  | Lapisan GIS: berkas UTM / TM-3 ditolak, koordinat dibulatkan, batas ukuran isi                |
| `lokasiSaya.test.js`   | Titik biru "Lokasi saya": posisi cache browser ditolak, pembacaan terbaru diikuti (lonjakan kasar dari jaringan diabaikan), peta dipusatkan ulang saat GPS mengunci atau perangkat berpindah |
| `persil.test.js`       | Persil BPN: bidang di luar Banjarbaru / bentuk rusak ditolak, petak & kunci wilayah, titik di bidang berlubang / bertumpuk, pencarian NIB, wilayah di titik jalan (bidang terdekat ≤ 50 m) |
| `shapefile.test.js`    | Pembaca shapefile di browser (`client/src/lib/shapefile.js`): TM-3 / UTM ke derajat, .prj salah / tidak ada, CRS campur, bidang nyasar & rusak, lubang |
| `persilBpn.test.js`    | Warna persil per kecamatan (`client/src/lib/persilBpn.js`): lima kecamatan Banjarbaru berbeda, warna mengikuti nama bukan urutan, cadangan untuk kecamatan lain; isi ringkas (zoom 13–16) bolak-balik server → browser kembali ke tempatnya, beserta id tiap bidang; bidang yang diketuk di bawah panel keterangan digeser ke arah terpendek |
| `integrasi.test.js`    | Integrasi NIB-NOP: bentuk jawaban Bidang Tanah BPN, NIB sertifikat 13 digit, pola tiap data (1 NIB = 1 NOP, beberapa NIB / NOP, campuran, tanpa NOP / NIB), status bidang di peta, kolom ekspor & daftar kerja Excel |
| `nopBidang.test.js`    | Lapisan NOP PBB: NOP dari tab NOP digabung dengan data sensus (pasangan sama sekali, pola dari keduanya), isi tab NOP, siapa boleh menghapus, kiriman NOP ditolak bila tidak sah, Excel pasangan NIB-NOP, GeoJSON tanpa data pribadi |
| `padanan.test.js`      | Pemadanan (lapisan Terintegrasi): 1 NIB = 1 NOP padan sendiri, beberapa NOP perlu dipadankan, NOP ganda tidak lagi membuat bidang lain perlu dipadankan, NOP yang dipadankan ke bidang lain / bentrok, perlu dipecah, NOP baru membatalkan keputusan, kiriman keputusan ditolak bila tidak lengkap, antrean, tindak lanjut Excel, kolom Terintegrasi di Excel pasangan & GeoJSON |
| `padananLayar.test.js` | Pemadanan di layar (`client/src/lib/padanan.js`): petunjuk dari luas (terdaftar dua kali / tanah dibagi / luas belum diperbarui), pilihan layar diterima server, keputusan tersimpan dipulihkan saat **Ubah**, baris status kotak NOP |
| `titikBidang.test.js`  | Koordinat objek dari bidang NIB: titik selalu di dalam bidang (persegi, bentuk U, berlubang, MultiPolygon), asal "bidang" disimpan & diekspor, tidak dianggap GPS kasar / di kantor |

[`.github/workflows/ci.yml`](.github/workflows/ci.yml) menjalankan lint, tes,
build frontend, dan `prisma validate` pada setiap push ke `main` dan setiap PR.

---

## Skema database

| Tabel                   | Isi                                                                         |
| ----------------------- | --------------------------------------------------------------------------- |
| `admin`                 | `username` unik + `password_hash`                                           |
| `petugas`               | Nama & NIP — sumber dropdown tim petugas                                    |
| `formulir`              | Bank formulir + `ikon` (nama ikon kartu, kosong = nomor) + `urutan` (susunan tampil, diatur admin lewat seret) |
| `pertanyaan`            | `tipe` (20 enum, termasuk `foto`, `wilayah`, `lokasi`, `rtrw`, `luas`, `nik`, `npwp`, `niknpwp`, `telepon`, `nop` & `nib`), `label`, `keterangan`, `wajib`, `range_harga`, `isi_epbb`, `kolom` (`""`/`kiri`/`kanan`), `urutan` |
| `pertanyaan_opsi`       | Opsi dropdown/radio/checkbox & daftar "Jenis tarif"                         |
| `kertas_kerja`          | `nomor` CHAR(5) **UNIQUE**, `status` (kolom `judul`, `titik_*`, `lokasi_status`, dan `lokasi_dicek_*` tidak dipakai lagi) |
| `kertas_kerja_petugas`  | Tim petugas (1–8), `urutan` 0 = penanggung jawab                            |
| `entri`                 | Satu data: `kertas_kerja_id` + `formulir_id` (boleh berulang); `berkas_lengkap` + `catatan_berkas` |
| `jawaban`               | `nilai` JSON, **UNIQUE(entri_id, pertanyaan_id)**                           |
| `rincian_tarif`         | Bentuk ternormalisasi jawaban "rincian tarif" per entri, untuk pelaporan    |
| `entri_nib`             | Bentuk ternormalisasi jawaban "Bidang Tanah BPN": satu baris per bidang per data (`kode_wilayah`, `nib`, `sumber`, `luas_peta`) bersama `nop` data itu, ditulis ulang setiap data disimpan - sumber pencocokan NIB-NOP |
| `bidang_nop`            | NOP yang dicatat langsung pada bidang dari Peta Sensus (tab NOP): `kode_wilayah`, `nib`, `nop`, `keterangan`, siapa yang menambahkan (`oleh_peran`, `oleh_id`, `oleh_nama`). Unik per (bidang, NOP). Tidak terikat kertas kerja, jadi tidak ikut terhapus saat reset kertas kerja |
| `padanan_bidang`        | Keputusan pemadanan satu bidang (lapisan Terintegrasi): `kode_wilayah`, `nib` (unik), `hasil` (`padan` / `pecah` / `tanpa`), `nop_utama`, `rincian` JSON - setiap NOP saat diputuskan dengan `tindak` (`utama` / `ganda` / `gabung` / `salah_bidang` / `sah`), `luasPbb`, `luasBeda` - `catatan`, siapa yang memutuskan. Diputuskan ulang = ditimpa. Tidak ikut terhapus saat reset kertas kerja |
| `foto`                  | Berkas foto: `berkas` (path relatif), `entri_id`, `pertanyaan_id`, `mime`   |
| `pengajuan_hapus`       | Pengajuan hapus dari petugas: `jenis` (`kertas_kerja`/`entri`), tautan sasaran, salinan `nomor_kk` & `judul`, `alasan`, `pengaju`, `status` (`menunggu`/`disetujui`/`ditolak`), `diputuskan_at`, `diputuskan_oleh` |
| `nomor_counter`         | Tepat 1 baris (`id = 1`) untuk penomoran                                    |
| `lapisan_peta`          | Lapisan GIS di Peta Sensus: `nama`, `warna`, `tampil` (menyala saat peta dibuka), `isi` GeoJSON (`LONGTEXT`, maks. 12 MB), `jumlah_fitur`, `ukuran`, `dibuat_oleh` |
| `persil`                | Bidang persil BPN: `nib`, `kode_wilayah`, `kecamatan`, `kelurahan`, `tipe_hak`, `luas_peta`, `atribut` (JSON), `geometri` GeoJSON WGS 84, kotak `min/max_lat/lon`, petak `sel_lat`/`sel_lon` + `besar`, `kunci_wilayah` (penggantian saat impor ulang), `impor` + `aktif` (tersembunyi sampai impornya selesai) |

Perilaku relasi:

- Menghapus **kertas kerja** → entri, jawaban, rincian tarif, dan foto ikut terhapus (termasuk berkasnya).
- Menghapus **entri** → jawaban, fotonya, dan baris `entri_nib`-nya ikut terhapus.
- Menghapus **formulir** → ditolak **409** bila sudah diisi, kecuali `?force=true` (data ikut terhapus).
- Menghapus **petugas** yang masih ada di tim kertas kerja → ditolak **409**.
- Pengajuan hapus **tidak ikut terhapus** bersama sasarannya: tautannya menjadi `NULL` dan
  barisnya tetap ada sebagai riwayat. Kertas kerja / data yang terhapus lewat jalan apa pun
  (persetujuan, tombol hapus admin, atau formulir yang dihapus paksa) menutup pengajuan yang
  masih menunggu untuknya sebagai `disetujui`. Skrip reset kertas kerja mengosongkan tabel ini.
- Mengubah formulir memakai *update* untuk pertanyaan yang id-nya dikirim ulang, sehingga data
  yang sudah tersimpan tidak hilang saat admin menambah atau mengurutkan ulang pertanyaan.

### Migrasi dari versi sebelumnya

Migrasi `20261109100000_padanan_bidang` hanya menambah tabel `padanan_bidang` (keputusan
pemadanan NIB-NOP, lihat [Integrasi NIB dan NOP](#integrasi-nib-dan-nop)); tidak ada data lama yang berubah.

Migrasi `20261108100000_nop_per_bidang` hanya menambah tabel `bidang_nop` (NOP per bidang dari
Peta Sensus, lihat [Integrasi NIB dan NOP](#integrasi-nib-dan-nop)); tidak ada data lama yang berubah.

Migrasi `20261107100000_integrasi_nib` menambah nilai enum tipe pertanyaan `nib` (Bidang Tanah
BPN), tabel `entri_nib`, dan indeks `persil (aktif, kode_wilayah, nib)`; lihat
[Integrasi NIB dan NOP](#integrasi-nib-dan-nop). Tidak ada data lama yang berubah.

Migrasi `20261106100000_persil_bpn` hanya menambah tabel `persil` (persil BPN, lihat
[Persil BPN](#persil-bpn)); tidak ada data lama yang berubah.

Migrasi `20261104100000_lapisan_peta` hanya menambah tabel `lapisan_peta` (lapisan GIS di Peta
Sensus); tidak ada data lama yang berubah.

Migrasi `20260915120000_tipe_telepon` menambah satu nilai enum tipe pertanyaan: `telepon`
(satu atau lebih nomor telepon berketerangan, mis. `Pemilik - 081234567890`).

Migrasi `20260915110000_ikon_formulir` menambah kolom `formulir.ikon` (nama ikon Lucide, mis.
`store`; bawaan kosong). Formulir lama tetap menampilkan nomor urut sampai admin memilih ikon.
Daftar ikon yang bisa dipilih ada di `DAFTAR_IKON_FORMULIR` (`client/src/components/Icons.jsx`).

Migrasi `20260915100000_keterangan_pertanyaan` menambah kolom `pertanyaan.keterangan`
(maks. 500 karakter, bawaan kosong) — petunjuk pengisian yang tampil di bawah judul pertanyaan.

Migrasi `20260915090000_tipe_niknpwp` menambah satu nilai enum tipe pertanyaan: `niknpwp`
(NIK dan NPWP dalam satu pertanyaan).

Migrasi `20260914130000_tipe_nop` menambah satu nilai enum tipe pertanyaan: `nop`
(Nomor Objek Pajak PBB, 18 digit).

Migrasi `20260914120000_urutan_formulir_identitas` menambah kolom `formulir.urutan` —
formulir lama diberi nomor urut mengikuti urutan pembuatannya sehingga susunan yang
selama ini tampil tidak berubah — dan menambah tiga nilai enum tipe pertanyaan:
`rtrw`, `nik`, dan `npwp`.

Migrasi `20260914100000_judul_kertas_kerja` menambah kolom `judul` dan mengisinya untuk
kertas kerja lama dengan `"Kertas kerja <nomor>"`, sehingga tidak ada baris yang tampil
tanpa judul di daftar. Judul baru wajib diketik petugas saat membuat.

Migrasi `20260913120000_entri_tim_foto` memindahkan data lama, bukan membuangnya:
petugas tunggal menjadi anggota pertama tim, setiap formulir terpilih yang sudah punya
jawaban menjadi satu entri, dan jawaban serta rincian tarifnya ditautkan ke entri itu.
Kolom `kertas_kerja.nama_objek` dihapus — nama objek kini diisi lewat pertanyaan formulir.

---

## Format JSON jawaban

| Tipe pertanyaan                                           | Bentuk JSON                                       |
| --------------------------------------------------------- | ------------------------------------------------- |
| `text`, `paragraph`, `number`, `date`, `dropdown`, `radio` | string (`"2026-03-07"`, `"1250000"`)             |
| `checkbox`                                                | array string                                      |
| `range`                                                   | `{ "min": angka\|null, "max": angka\|null }`      |
| `linetariff`                                              | array `{ layanan, jenis, harga_min, harga_max }`  |
| `foto`                                                    | array `{ id, nama }`                              |
| `wilayah`                                                 | `{ kecamatan, kode_kecamatan, kelurahan, kode_kelurahan }`; di luar Banjarbaru ditambah `kabupaten`, `provinsi`, dan `kode_kemendagri` (atau `manual: true`) — lihat [Kecamatan & kelurahan](#kecamatan--kelurahan) |
| `lokasi`                                                  | `{ lat, lon, akurasi, ketinggian, waktu, sumber }` — `sumber` = `"gps"` / `"peta"` |
| `rtrw`                                                    | `{ rt, rw }` — dua string tepat 3 digit (`"007"`) |
| `luas`                                                    | `{ tanah, bangunan }` — m², angka\|null (`0` sah untuk bangunan) |
| `nik`, `npwp`, `nop`                                      | string digit (`"3172010101010001"`)               |
| `niknpwp`                                                 | `{ nik, npwp }` — dua string digit, boleh salah satu kosong |
| `telepon`                                                 | array `{ keterangan, nomor }` — nomor 8–15 digit, boleh diawali `+`, maks. 10 baris |
| `nib`                                                     | `{ bidang: [{ kode, nib, sumber, diPeta, tipeHak, luas, kelurahan, kecamatan }], status }` — maks. 20 bidang; `status` (`belum_sertifikat` / `belum_diketahui`) hanya bila tanpa bidang. Lihat [Integrasi NIB dan NOP](#integrasi-nib-dan-nop) |

`harga_max` **null** = harga tunggal; **terisi** = rentang (diatur per baris, hanya bila admin
menyalakan **"Izinkan harga rentang"**). Server selalu menormalkan nilai masuk: string di-`trim`,
nominal menjadi angka, tanggal non-`YYYY-MM-DD` ditolak, dan foto diperiksa kepemilikannya.

---

## Foto

**Alur dua tahap.** Foto diunggah begitu dipilih (`POST /api/foto`) dan belum tertaut ke data
mana pun. Saat data disimpan, id foto dikirim di jawaban lalu ditautkan ke entri tersebut.

- **Diperkecil di browser** — sisi terpanjang maks. 1600 px, JPEG 82%. Hemat kuota petugas.
- **Diperiksa di server** — jenis dikenali dari isi berkas (JPG/PNG/WEBP), bukan dari nama;
  batas `UPLOAD_MAX_MB`; nama berkas diacak; maks. 10 foto per pertanyaan.
- **Tidak bisa dicuri antar-data** — id foto yang sudah milik entri lain diabaikan.
- **Foto yang dilepas** saat mengubah data dihapus dari disk setelah penyimpanan berhasil.
- **Pembersih otomatis** (saat start & tiap 6 jam): menghapus unggahan yang tidak disimpan
  dalam 24 jam, serta berkas di disk yang tidak lagi tercatat di database. Keduanya
  diproses **500 berkas sekali jalan** — disk ditelusuri sambil jalan dan hanya berkas
  yang sudah cukup tua yang ditanyakan ke database, jadi pemakaian memorinya tetap sama
  baik ada seratus foto maupun ratusan ribu. Berkas berumur < 30 menit selalu dilewati
  agar unggahan yang sedang berjalan tidak ikut terhapus.

Berkas disajikan lewat `GET /api/foto/:id`, jadi hanya foto yang tercatat yang bisa diakses.

---

## Lokasi (GPS)

Tipe pertanyaan **Lokasi (GPS / peta)** menyimpan satu titik koordinat beserta akurasinya.

### Memilih titik lewat peta

Petugas menekan **Pilih di peta** (`PetaLokasi.jsx`) lalu mengetuk titik atau menggeser penanda.
Tombol **Ambil lokasi** (GPS) baru muncul setelah peta dibuka: titik GPS langsung terlihat di peta dan
bisa digeser ke bangunan objek, karena yang dicatat koordinat objek pajak, bukan posisi petugas saat
sensus. Bila peta ditutup selagi GPS mengunci, **Pakai Yang Ini!** tetap tampil; **Tunggu lebih lama**
juga hanya tampil bersama peta. Tersedia peta jalan dan citra **satelit** — berguna untuk
menunjuk bangunan yang sinyal GPS-nya buruk. Petanya Google bila `GOOGLE_MAPS_API_KEY` diisi,
dengan OpenStreetMap / Esri World Imagery sebagai cadangan (lihat [Peta Google](#peta-google)).

- Di bawah peta ada kolom **Tempel dari Google Maps**: koordinat hasil tekan lama di aplikasi
  Google Maps (`-3.439325, 114.829525`), derajat-menit-detik, tautan lengkap, atau tautan
  **Bagikan** (`maps.app.goo.gl`, dibuka lewat server). Cara ini gratis dan tidak memakai kuota.
- Peta dimuat terpisah (`React.lazy`), jadi pustaka peta hanya diunduh saat peta dibuka.
- Peta dibuka di titik yang sudah ada; bila masih kosong, di pusat Kota Banjarbaru.
- Titik dari peta tersimpan dengan `sumber: "peta"` dan `akurasi: null`; tampil berlencana
  **Dipilih di peta**.
- Di ekspor CSV/Excel, Lokasi dipecah jadi tiga kolom: `… (Latitude)`, `… (Longitude)`, dan
  `… (Keterangan)` berisi `±12 m` (akurasi GPS) atau `dipilih di peta`. Di Excel koordinatnya angka
  utuh sampai 7 desimal, jadi bisa disaring, diurutkan, atau diimpor ke aplikasi peta. Untuk QGIS
  dan ArcGIS lebih mudah lagi lewat ekspor **GeoJSON / KML** (lihat
  [Ekspor ke QGIS / ArcGIS](#ekspor-ke-qgis--arcgis-geojson--kml)).
- Petugas bisa mengambil GPS dulu lalu membetulkannya di peta — penanda ikut pindah ke titik GPS.
- Potongan peta diambil dari internet, jadi **peta butuh koneksi**. Bila berkas peta gagal diunduh,
  tampil *Peta gagal dimuat* (bukan halaman kosong) dan Ambil lokasi (GPS) tetap bisa dipakai. Peta
  pertanyaan Bidang Tanah BPN mendapat pengaman yang sama.

#### Sumber potongan peta dan cadangannya

`client/src/lib/ubinPeta.js` memegang daftar sumber ubin untuk kedua peta (pemilih titik dan
sebaran). Peta jalan memakai OpenStreetMap, satelit memakai Esri World Imagery.

Server ubin OpenStreetMap dijalankan sukarelawan dan **memblokir aplikasi yang tidak mengenalkan
diri** — yang tampil bukan peta melainkan gambar bertuliskan *"Access blocked"*. Dua hal menjaga
peta tetap hidup:

- **Aplikasi mengenalkan diri.** Di peramban, identitas itu adalah header `Referer`, jadi
  `Referrer-Policy` di `server/src/keamanan.js` bernilai `strict-origin-when-cross-origin`
  (bukan `same-origin`, yang tidak mengirim `Referer` ke luar sama sekali). Yang terkirim hanya
  asal — `https://host` — tidak pernah jalur atau isi kueri halaman.
- **Cadangan otomatis.** Sebelum lapisan peta jalan dipasang, klien menguji satu ubin OSM dan
  membaca status HTTP-nya; bila ditolak, peta jalan langsung memakai **Esri World Street Map**.
  Hasil ujinya disimpan di `sessionStorage`, jadi pengujian hanya sekali per sesi. Pemeriksaan
  status ini perlu karena ubin "Access blocked" **tetap tergambar** sebagai gambar yang sah —
  `tileerror` Leaflet tidak pernah menyala untuk blokir semacam itu.

Bila daftar sumber ubin berubah, tambahkan hostnya ke `img-src` (dan `connect-src` bila ikut
diuji) pada `server/src/keamanan.js`; `keamanan.test.js` akan gagal lebih dulu bila terlewat.

Akurasi diperoleh dengan **mengamati** posisi, bukan sekali ambil. Pembacaan pertama sebuah
perangkat biasanya berasal dari jaringan seluler/Wi-Fi dan bisa meleset ratusan meter; setelah
beberapa detik GPS mengunci lebih banyak satelit dan angkanya membaik. Karena itu petugas membuka
peta, menekan **Ambil lokasi**, lalu:

1. `watchPosition` berjalan dengan `enableHighAccuracy` dan `maximumAge: 0` (tolak posisi cache),
2. tiap pembacaan dibandingkan — hanya yang **paling akurat** yang disimpan,
3. pengamatan berhenti sendiri begitu akurasi **≤ 10 m**, atau setelah **12 detik tanpa perbaikan
   sama sekali** — hitungannya disetel ulang tiap kali angkanya membaik, jadi perangkat yang masih
   menurunkan akurasinya tidak dipotong di tengah jalan (pengaman keras: 60 detik),
4. petugas boleh menekan **Tunggu lebih lama** untuk satu ronde tambahan tanpa kehilangan angka
   terbaik, berhenti lebih awal, atau mengambil ulang di tempat terbuka.

Hasilnya tampil sebagai **dua kartu** — Lintang dan Bujur — masing-masing dengan angka desimal
6 digit (untuk disalin ke aplikasi lain) dan bentuk derajat/menit/detik di bawahnya
(`3°26'21.1" LS`), bentuk yang lazim dibaca di peta cetak dan dokumen. Tombol **Salin koordinat**
menyalin `lat, lon` ke papan klip.

Akurasi ditampilkan sebagai lencana berwarna: hijau ≤ 10 m, kuning ≤ 30 m, merah di atas itu —
jadi petugas tahu kapan hasilnya layak disimpan. Tersedia juga tautan **Buka di peta**.

### Kalau akurasinya mentok kasar (puluhan–ratusan meter)

Sebabnya bisa dibaca dari pola pembacaan yang tampil selama pencarian
(`… terbaik sejauh ini ±87 m · 1 pembacaan`):

| Gejala | Artinya |
| ------ | -------- |
| Akurasi ≥ 50 m dan hanya **1–2 pembacaan** | Hampir pasti **bukan sinyal satelit**, melainkan posisi tebakan dari Wi-Fi / menara seluler. Posisinya tidak pernah berubah, jadi `watchPosition` tidak pernah berbunyi lagi. Inilah yang terjadi di **laptop/PC — perangkatnya memang tidak punya penerima GPS** |
| Akurasi kasar tetapi pembacaannya banyak | GPS sedang bekerja tetapi sinyal satelit tertutup — di dalam ruangan, di bawah atap seng, atau terhalang gedung |

Jadi angka seperti **±87 m dengan "1 pembacaan"** bukan kerusakan aplikasi: itu tanda perangkatnya
tidak sedang memakai satelit. Ujilah dari HP, lewat `https://`, dengan mode akurasi tinggi menyala,
di tempat terbuka — di sana angkanya biasanya turun ke 5–20 m.

Yang tersimpan: `lat` & `lon` (7 desimal ≈ 1 cm), `akurasi` dan `ketinggian` dalam meter,
`waktu` pengambilan, serta `sumber` (`gps` atau `peta`). Server menolak koordinat di luar jangkauan sah (lat ±90, lon ±180) dengan
menganggapnya kosong, sehingga pertanyaan wajib akan gagal validasi. Di CSV, sel berisi
`-3.4456123, 114.8412988 (±8 m)` — bisa langsung ditempel ke aplikasi peta mana pun.

> Geolocation hanya berjalan di **konteks aman**: HTTPS atau `localhost`. Di Railway sudah HTTPS.
> Petugas juga harus mengizinkan akses lokasi saat browser bertanya.

### Koordinat & pemeriksaan lokasi

Ada dua macam koordinat:

| Koordinat | Asal | Dipakai untuk |
| --------- | ---- | ------------- |
| **Pertanyaan Lokasi** di formulir | Diisi petugas, mis. Koordinat Objek Pajak pada PBB-P2 — termasuk rumah kedua di tempat lain. | Peta Sensus (satu titik per data yang mengisinya) dan pemeriksaan lokasi |
| **GPS asli** per data | Posisi HP petugas saat data **baru** disimpan (kolom `entri.rekam_*`), direkam diam-diam tanpa ditampilkan. Tidak bisa diubah. | Bukti kunjungan, tersimpan di database |

| Kapan | Yang terjadi |
| ----- | ------------ |
| Mengisi data baru | Posisi HP dipantau sejak layar dibuka dan direkam saat **Simpan**. Konfirmasi muncul bila koordinat pertanyaan Lokasi diambil dengan GPS **di area kantor BPPRD** (radius 50 m, `KANTOR` di `server/src/batas.js`) atau kurang akurat (> 100 m). |
| Mengubah data | Posisi HP **tidak** direkam. |
| Halaman kertas kerja | Data yang koordinatnya perlu dicek berlabel, dan bisa disaring dengan **Cek koordinat**. |
| Tandai selesai | Bila ada koordinat pertanyaan Lokasi yang perlu dicek, muncul konfirmasi: **Periksa dulu** (menyaring data itu) atau **Tetap tandai selesai**. |

Titik kantor dan ambang akurasinya ada di `server/src/batas.js` (`KANTOR`, `AKURASI_KASAR_M`) dan
dikirim ke klien lewat `/api/konfigurasi`. Aturan penilaiannya ada di `server/src/cekLokasi.js`,
dengan salinan di `client/src/lib/cekLokasi.js`.

**Sudah dicek & kunci (admin).** Admin menandai koordinat objek yang sudah diperiksa (centang di
samping baris data, di bawah pertanyaan Lokasi pada layar Ubah Data, atau tombol di balon Peta
Sensus). Yang sudah dicek **terkunci untuk petugas** — pertanyaan Lokasi hanya bisa dilihat, dan
server menolak / mengabaikan perubahannya — sementara admin tetap bisa menyesuaikan tanpa melepas
centang. Peta Sensus punya saringan **Belum dicek / Sudah dicek**; titik yang sudah dicek bertanda ✓.

Titik yang ditunjuk di peta tidak diperiksa terhadap area kantor, supaya objek yang bertetangga
dengan kantor tetap bisa ditandai. Aplikasi web tidak bisa mendeteksi aplikasi pemalsu GPS (*fake GPS*).

> **Fitur "Lokasi sensus" per kertas kerja dihapus (2026-11-04):** panel *Tetapkan di peta /
> Rekam di sini / Buka di Google Maps / Lokasi sensus sudah dicek*, label status lokasi dan saringan
> *Lokasi perlu dicek / Lokasi belum dicek* di daftar kertas kerja, tampilan *Lokasi sensus* di Peta
> Sensus, bilah status GPS di layar isi data, serta endpoint `/kertas-kerja/:id/titik`, `/rekam`,
> dan `/lokasi-dicek`. Kolom databasenya dibiarkan supaya isian lama tidak hilang.

### Peta Google

Bila `GOOGLE_MAPS_API_KEY` diisi, pemilih titik dan Peta Sensus memakai **Maps JavaScript API**.
Bila kosong, atau Google gagal, keduanya memakai peta cadangan (Leaflet + OpenStreetMap / Esri)
tanpa tindakan petugas. Di bawah peta cadangan tampil keterangan *Peta Google sedang tidak
tersedia*.

**Yang dianggap gagal** (`client/src/lib/googleMaps.js`): skrip tidak termuat atau lebih dari 12
detik; `gm_authFailure` (kunci ditolak, domain tidak diizinkan); dan galat yang dicetak Google ke
konsol (`Google Maps JavaScript API error: ...`), misalnya `OverQuotaMapError` saat kuota harian
habis atau `BillingNotEnabledMapError`. Setelah gagal, peta cadangan dipakai sampai tab atau
aplikasi ditutup.

**Biaya.** Maps JavaScript API dihitung per *map load*, yaitu setiap kali peta dibuka. Geser dan
zoom tidak dihitung. Kuota gratisnya **10.000 map load per bulan**; setelah itu $7 per 1.000.
Kolom **Tempel dari Google Maps** tidak memakai kuota sama sekali.

**Membuat kuncinya** (Google Cloud Console, akun dengan penagihan aktif):

1. Buat project, lalu aktifkan **Maps JavaScript API** (APIs & Services → Library).
2. APIs & Services → Credentials → **Create credentials → API key**.
3. Batasi kuncinya:
   - *Application restrictions* → **Websites** → `https://sensuspajak.banjarbarukota.go.id/*`
     (tambahkan `http://localhost:5173/*` bila ingin mencoba saat pengembangan).
   - *API restrictions* → **Restrict key** → hanya **Maps JavaScript API**.
4. **Kunci biaya di Rp 0:** APIs & Services → Maps JavaScript API → **Quotas** → *Map loads per
   day* → isi **300**. Batas ini menjaga pemakaian tetap di bawah kuota gratis bulanan
   (300 × 31 = 9.300). Bila tercapai, peta hari itu memakai cadangan.
5. Opsional: Billing → **Budgets & alerts** → anggaran Rp 0 dengan pemberitahuan email.
6. Isi `GOOGLE_MAPS_API_KEY=` di `.env` server, lalu `pm2 reload sensus-pajak`.

Kunci ini memang terbaca browser, karena begitulah Maps JavaScript API bekerja. Pengamannya
adalah pembatasan domain dan kuota harian di langkah 3–4.

**Peta Sensus yang ringan.** Ratusan titik yang digambar satu per satu membuat zoom dan geser
tersendat, terutama di peta Google. Karena itu titik yang berdekatan dikelompokkan menjadi satu
lingkaran berangka (`@googlemaps/markerclusterer` / `leaflet.markercluster`) sampai zoom 16; ketuk
kelompoknya untuk memperbesar, dan dari zoom 17 semua titik tampil satu per satu. Hanya titik di
layar yang digambar. Gambar titik dan kelompok (SVG) sama untuk kedua peta
(`client/src/components/peta/bersama.jsx`). Di komputer peta setinggi sisa layar, dan tombol
**Layar penuh** tersedia di kedua peta.

**CSP.** Host Google hanya masuk Content-Security-Policy bila kuncinya diisi
(`server/src/keamanan.js`), mengikuti daftar resmi Google. Daftar itu juga memuat `'unsafe-eval'`,
yang dibutuhkan Maps JavaScript API. `'unsafe-inline'` sengaja tidak dipakai di `script-src`.

### Ekspor ke QGIS / ArcGIS (GeoJSON / KML)

Setiap panel di halaman **Ekspor** punya tombol **GeoJSON** dan **KML** di samping Excel / CSV
(`server/src/eksporPeta.js`). Isinya tabel yang sama dengan Excel (baris, kolom, dan urutannya),
tetapi setiap baris menjadi satu **titik**:

- Koordinat titik diambil dari kolom Lokasi pertama yang terisi di baris itu. Baris tanpa koordinat
  tidak ikut; setelah mengunduh, layar menyebut berapa titik yang ikut dan berapa baris yang
  tertinggal (header `X-Jumlah-Titik` / `X-Tanpa-Titik`). Tanpa satu titik pun → **400**.
- *Semua formulir* = satu titik per baris kertas kerja, jadi titik objek pajak sekaligus membawa
  identitas wajib pajak dari formulir lain di kertas kerja itu.
- Koordinatnya **WGS 84 (EPSG:4326)** derajat desimal, persis dari GPS HP. Kolom angka tetap angka;
  sel kosong ditulis `null` supaya setiap titik punya kolom yang sama; judul kolom kembar diberi
  akhiran ` (2)`.
- **GeoJSON** untuk QGIS dan ArcGIS. **KML** (Schema + SimpleData, susunan yang juga ditulis GDAL)
  untuk Google Earth / Google My Maps; nama tiap titik = nomor kertas kerja.
- Berkasnya ditulis bertahap. Atribut diulang di setiap titik, jadi berkas seluruh data bisa
  puluhan MB, tetapi memori server hanya naik puluhan MB (uji 20.000 titik × 60 kolom: berkas
  62 MB, memori +40 MB).

| Aplikasi         | Cara membuka                                                                       |
| ---------------- | ---------------------------------------------------------------------------------- |
| QGIS             | Seret berkas `.geojson` ke kanvas, atau *Layer → Add Layer → Add Vector Layer*. CRS terbaca sendiri |
| ArcGIS Pro       | Tool **JSON To Features** untuk `.geojson`, atau **KML To Layer** untuk `.kml`     |
| ArcGIS Online    | *Content → New item →* berkas `.geojson`                                           |
| Google Earth Pro | *File → Open* berkas `.kml`                                                        |

Peta blok / persil ber-CRS UTM 50S (EPSG:32750) atau TM-3 tetap bisa ditumpuk: QGIS dan ArcGIS
memproyeksikan ulang sendiri selama CRS tiap layer benar. Citra satelit Google dan Esri bisa
bergeser beberapa meter satu sama lain, jadi titik yang ditunjuk petugas di satelit Google bisa
tampak sedikit bergeser di atas citra Esri atau peta persil.

### Lapisan dari GIS (QGIS / ArcGIS)

Peta Sensus bisa menampilkan lapisan dari GIS (batas kelurahan, blok PBB, ZNT, atau persil) di
bawah titik sensus. Tombol **Lapisan** di bilah alat peta menyalakan / mematikannya; pilihan itu
tersimpan di browser masing-masing. Mengetuk bidang lapisan membuka balon berisi atributnya
(paling banyak 12 kolom). Lapisan digambar di peta Google maupun peta cadangan (Leaflet, di kanvas
supaya ribuan persil tetap ringan) dan tampil di legenda. Kodenya: `client/src/lib/lapisanPeta.js`
(daftar, nyala/mati, pengunduhan), `components/peta/PilihLapisan.jsx`, `components/KelolaLapisan.jsx`.

**Mengunggah (admin):** **Lapisan → Kelola lapisan…** → pilih berkas, beri nama dan warna, dan
pilih apakah langsung tampil saat peta dibuka. Dari sana juga ganti nama, ganti warna, atur
*Tampil saat peta dibuka*, atau hapus. Mengganti isi = hapus lalu unggah ulang.

Berkasnya **GeoJSON berkoordinat EPSG:4326 (WGS 84)**:

- QGIS: klik kanan layer → *Export → Save Features As…* → Format **GeoJSON**, CRS **EPSG:4326 - WGS 84**.
- ArcGIS Pro: tool **Features To JSON**, centang *Output to GeoJSON* dan *Project to WGS_1984*.

| Aturan (`server/src/lapisanPeta.js`) | Batas / perilaku |
| --- | --- |
| Ukuran berkas | 18 MB (`UNGGAH_MAKS_MB`), di bawah batas Nginx 20m panduan server; dicek juga di browser |
| Isi tersimpan setelah dirapikan | 12 MB, karena batas paket MariaDB bawaan (`max_allowed_packet`) 16 MB |
| Jumlah fitur | 50.000 |
| CRS | Member `crs` selain CRS84 / EPSG:4326 ditolak. Koordinat di luar ±180 / ±90 (meter UTM / TM-3 tanpa member `crs`) juga ditolak. Pesannya berisi cara menyimpan ulang |
| Perapian | Koordinat dibulatkan 6 desimal (±11 cm), nilai Z dibuang, atribut kosong dibuang, fitur tanpa geometri dilewati (jumlahnya dikabarkan) |

Isinya disimpan di tabel `lapisan_peta` (kolom `LONGTEXT`), jadi ikut cadangan database.
`GET /api/lapisan/:id` dijawab gzip dari simpanan memori dan **304** selama isinya sama (`ETag`); di
browser, isi lapisan diunduh sekali per sesi.

**Hak akses.** Siapa pun yang boleh membuka Peta Sensus (bila *wajib login* menyala: admin, petugas,
pejabat) bisa melihat lapisan beserta atributnya. Buang dulu kolom data pribadi yang tidak perlu
(mis. NIK pemilik persil) di QGIS sebelum mengunggah. Mengunggah, mengubah, dan menghapus khusus admin.

### Persil BPN

Peta pendaftaran tanah BPN (shapefile persil per kecamatan) bisa dimasukkan ke aplikasi. Hasilnya:

- **Peta Sensus:** bidang tergambar mulai **zoom 13** (seluruh Banjarbaru dalam satu layar, tampil
  sebagai sebaran berwarna; dari zoom 17 batas tiap bidang lengkap), di peta Google maupun cadangan,
  dengan **warna per kecamatan** (tabel di bawah). Mengetuk bidang menyorotnya dan menampilkan NIB, tipe
  hak, luas peta, kelurahan, dan atribut lain di **panel tetap di kiri atas peta**: tidak ikut bergeser
  saat peta digeser, dan bidang yang diketuk di bawah panel otomatis digeser ke sampingnya. Panelnya
  ditutup dengan tombol ×, atau dengan mengetuk di luar bidang. Tombol zoom ada di kanan atas (peta
  Google maupun cadangan), kanan bawah untuk tombol **Lokasi saya**. **Lapisan → Persil BPN** menyalakan / mematikannya, dan
  centang di bawahnya memilih kecamatan mana yang tampil (tersimpan per browser). Legenda menyebut
  kecamatan yang tampil; di HP diringkas jadi satu contoh warna. **Warna bidang → NOP PBB**
  (lapisan NOP PBB) mewarnai bidang menurut NOP-nya. Panel bidang punya tab **NIB** (data BPN) dan
  **NOP** (NOP di bidang itu, tambah NOP, isi formulir PBB) - lihat
  [Integrasi NIB dan NOP](#integrasi-nib-dan-nop).
- **Lokasi saya** (kanan bawah Peta Sensus, sama dengan peta di formulir): titik biru posisi HP beserta
  ketelitian GPS-nya (*GPS ± 5 m*), supaya petugas tahu bidang mana yang ada di dekatnya. GPS baru
  dipantau setelah tombolnya ditekan; peta mengikuti posisi selama 30 detik, berhenti bila peta digeser.
  Posisi yang bukan GPS (perkiraan jaringan) tidak digambar, dan sebabnya tampil di bawah peta.
- **Cari NIB** di bilah alat peta: NIB 5 digit (kembar di kelurahan lain → pilih kelurahannya) atau
  NIB lengkap 13 digit (kode wilayah + NIB, mis. `17.11.74.02.03612`). Peta menuju bidangnya dan
  menyorotnya.
- **Halaman data:** jawaban Lokasi berdiri sendiri, tanpa keterangan persil BPN di bawahnya (dulu
  ada, tetapi membingungkan petugas). Bidang BPN objek dicatat lewat pertanyaan Bidang Tanah BPN.
- **Ekspor:** setiap pertanyaan Lokasi mendapat tiga kolom tambahan, *(NIB BPN)*, *(Tipe hak BPN)*,
  dan *(Luas peta BPN m²)*, di CSV, Excel, GeoJSON, dan KML. Tanpa persil tersimpan, kolom itu tidak ada.

| Kecamatan | Peta jalan | Satelit |
| --- | --- | --- |
| Banjarbaru Selatan | biru `#2a78d6` | `#3987e5` |
| Banjarbaru Utara | magenta `#e87ba4` | `#d55181` |
| Cempaka | kuning `#eda100` | `#c98500` |
| Landasan Ulin | hijau `#008300` | `#008300` |
| Liang Anggang | ungu `#6250d6` | `#9085e9` |

Warnanya dari palet kategori baku (satelit memakai langkah warna untuk latar gelap), tanpa teal dan
amber milik titik sensus, dan dipasangkan supaya kecamatan yang **bertetangga** tetap terbedakan:
diuji dengan validator palet pada 8 pasangan kecamatan yang bersentuhan (hanya Liang Anggang yang
tidak bersentuhan dengan kedua Banjarbaru) - selisih ΔE ≥ 19 bagi penglihatan normal dan ≥ 6,9 bagi
buta warna, dibantu nama kecamatan di legenda, balon, dan centang. Warna mengikuti nama kecamatan,
jadi menyembunyikan satu kecamatan tidak mengubah warna yang lain. Kecamatan lain (data di luar
Banjarbaru) mendapat oranye, merah, lalu abu-abu (`warnaKecamatan` di `client/src/lib/persilBpn.js`).

**Mengimpor (admin):** **Lapisan → Kelola persil BPN…** → *Pilih berkas shapefile* → pilih `.shp`
dan `.dbf` (beserta `.prj` / `.cpg` bila ada), boleh semua kecamatan sekaligus → **Impor**. Berkas
RAR / ZIP diekstrak dulu. Impor seluruh Banjarbaru (±212 ribu bidang, `.dbf` ±330 MB) ±1 menit;
biarkan halamannya terbuka. Kelurahan yang ikut diimpor diganti isinya, kelurahan lain tetap; gagal
atau dibatalkan di tengah jalan = persil lama tidak berubah.

**Cara kerjanya.** Browser membaca shapefile-nya sendiri (`client/src/lib/shapefile.js`), karena
`.dbf` BPN ratusan MB, jauh di atas batas unggah Nginx, padahal isinya sebagian besar spasi.
Bidang dikirim sebagai GeoJSON ringkas ±1 MB sekali kirim, lalu diperiksa ulang server
(`server/src/persil.js`).

**Sistem koordinat ditebak per bidang, bukan dipercaya dari `.prj`.** Data BPN Banjarbaru
(Oktober 2026): `.prj` Banjarbaru Utara bertuliskan UTM 50S padahal angkanya TM-3 zona 50.1; tiga
kecamatan tanpa `.prj`; berkas Banjarbaru Selatan berisi Kel. Sungai Besar dalam UTM 50S sementara
kelurahan lainnya TM-3. Karena itu tiap bidang dicoba berurutan dengan: sistem koordinat `.prj`,
derajat WGS 84, TM-3 zona 50.1, UTM 50S, UTM 50N (zona dari pusat wilayah kerja, `WILAYAH` di
`server/src/batas.js`). Yang pertama jatuh dalam 40 km dari pusat Banjarbaru dipakai. Pembacaan
yang salah jatuh ratusan sampai ribuan km jauhnya, jadi tidak mungkin tertukar. DGN95 dianggap
sama dengan WGS 84 (elipsoid sama); datum lain (mis. ID74) diberi peringatan.

Laporan sesudah impor menyebut per berkas sistem koordinat yang dipakai, `.prj` yang tidak cocok,
dan bidang yang dilewati beserta NIB-nya: yang tidak jatuh di Banjarbaru dengan sistem koordinat mana
pun (1 bidang di data Cempaka), dan yang bentuknya rusak, hanya garis / titik walau luasnya
tercatat (43 bidang di data 2026). Bidang yang rusak itu perlu diperbaiki di sumbernya (BPN).

**Penyimpanan & penggambaran.** Tiap bidang disimpan dengan geometri GeoJSON dan kotak pembatasnya,
ditandai petak data ±550 m sudut barat dayanya (`sel_lat`, `sel_lon`). Bidang **tidak** dijadikan
objek peta satu per satu (Google / Leaflet tersendat di puluhan ribu objek): persil digambar ke
**ubin kanvas 256 px** seperti ubin peta biasa - `OverlayMapType` di Google, `L.GridLayer` di
Leaflet. Tiap ubin digambar dari data yang diunduh sekali lalu disimpan di memori dan di cache
browser, dalam dua tingkat rincian:

| Zoom | Data | Ukuran |
| --- | --- | --- |
| 13–16 | **Ringkas** per sel ±2,2 km (4 × 4 petak): koordinat dibulatkan 1e-5° (±1,1 m), garis disederhanakan ±3 m (Douglas-Peucker), ditulis sebagai selisih antartitik. Sampai zoom 16 satu piksel ≥ ±2,4 m, jadi bedanya tidak terlihat. Begitu persil pertama tergambar, browser mengunduh **semua** sel kota di belakang (tiga sekaligus) - geser dan zoom berikutnya tidak menunggu jaringan | Seluruh kota 83 sel, 6,8 MB / **2,1 MB gzip**; sel terbesar 316 KB, disusun ≤ 160 ms lalu disimpan di memori server sampai persil berubah; seluruhnya disiapkan di belakang 20 detik sesudah server menyala dan sesudah impor / hapus (±4 detik) |
| 17 ke atas | **Lengkap** per petak ±550 m: id, kecamatan, poligon. Selama petaknya belum tiba, ubin digambar dulu dari isi ringkas lalu dipertajam - persil tidak pernah hilang saat peta digeser / diperbesar | Petak terpadat ±1.400 bidang: ±290 KB, ±55 KB gzip, ±60 ms |

Keterangan "Memuat persil BPN…" hanya muncul bila ada bagian peta yang belum bisa digambar sama
sekali (biasanya hanya saat pertama dibuka); unduhan di belakang dan penajaman tidak. Isi petak /
sel disimpan browser seminggu (`immutable`, alamatnya memuat versi). Diuji di peta Google dengan
jaringan diperlambat (jeda 150 ms, ±10 Mbps): 5× perbesar, 2× geser, 3× perkecil tanpa sekali pun
persil hilang atau keterangan memuat muncul.

Bidang kecil masuk sel ringkas tempat sudut barat dayanya saja (tidak pernah ganda); bidang besar
masuk setiap sel yang disentuhnya dan digambar sekali menurut id-nya.

Setiap warna digambar sebagai satu `Path2D` berisi ribuan cincin, dan cincin ditutup dengan garis ke
titik awalnya - **bukan `closePath()`**: di Chrome, `closePath()` pada jalur sepanjang itu makin
lambat seiring panjangnya. Sebelum diganti, Peta Sensus membeku ±18 detik saat menggambar seluruh
kota (17,5 detik di `closePath` saja); sesudahnya ±0,3 detik, tanpa jeda beku di atas ±70 ms. Keterangan bidang (NIB, luas,
...) baru diambil saat bidangnya diketuk. Bidang yang lebih besar dari satu petak (`besar`,
±750 bidang) dicari tanpa petak. Bidang di sebuah titik (ketukan, halaman data, ekspor) memakai
indeks yang sama lalu diuji titik-di-poligon, termasuk lubang.

**Hak akses.** Melihat persil sama dengan lapisan GIS (siapa pun yang boleh membuka Peta Sensus);
impor dan hapus khusus admin. Folder `Data NIB BPN/` (shapefile asli) diabaikan Git.

---

## Kecamatan & kelurahan

Tipe pertanyaan **Kecamatan & Kelurahan** punya tiga cara mengisi.

**1. Daftar Banjarbaru (bawaan).** Data wilayah Kota Banjarbaru di `server/src/wilayah.js`
(5 kecamatan, 20 kelurahan, berkode SISMIOP), disajikan lewat `GET /api/wilayah`.

- Setelah kecamatan dipilih, daftar kelurahan otomatis hanya berisi kelurahan kecamatan itu.
- Memilih kelurahan lebih dulu langsung mengisi kecamatannya.
- Mengganti kecamatan mengosongkan kelurahan yang tidak lagi cocok.
- Server memvalidasi ulang pasangannya dan menyimpan kodenya (mis. `020` / `001`), jadi kombinasi
  yang tidak cocok tidak pernah tersimpan. Wajib diisi berarti kecamatan **dan** kelurahan terisi.

**2. Cari se-Indonesia** — untuk alamat di luar Banjarbaru (mis. KTP subjek pajak dari daerah
lain). Petugas mengetik minimal 3 huruf nama kelurahan/desa, boleh ditambah nama kecamatan atau
kabupaten (`sukamaju bogor`), lalu memilih dari hasil yang lengkap dengan kecamatan, kabupaten/kota,
dan provinsinya.

- Datanya kode & nama wilayah Kemendagri (Kepmendagri No 300.2.2-2430 Tahun 2025: 38 provinsi,
  514 kabupaten/kota, 7.285 kecamatan, 83.762 kelurahan/desa) di `server/data/wilayah-indonesia.tsv`.
- Data sebesar itu **tidak** dikirim ke browser. Server memuatnya ke memori saat pertama dicari
  (±18 MB, ±0,1 detik, sekali per proses); tiap pencarian `GET /api/wilayah/cari?q=` memakan
  beberapa milidetik dan membalas paling banyak 20 baris (±3 KB). Hasil yang namanya persis sama
  didahulukan, lalu Kalimantan Selatan.
- Pencarian terbuka (formulir diisi tanpa login), jadi dibatasi **1.000 pencarian per IP per 10 menit**.
- Tersimpan sebagai `{ kecamatan, kelurahan, kabupaten, provinsi, kode_kemendagri }` (`kode_kecamatan`
  & `kode_kelurahan` kosong — keduanya khusus kode SISMIOP). Server mengambil semua nama dari data
  menurut `kode_kemendagri`, bukan dari kiriman browser. Kelurahan Banjarbaru yang terpilih lewat
  pencarian disimpan dalam bentuk daftar Banjarbaru, lengkap dengan kode SISMIOP-nya.

**3. Ketik manual** — cadangan bila tidak ketemu di data: kecamatan, kelurahan/desa, kabupaten/kota,
dan provinsi diketik bebas, disimpan dengan `manual: true` tanpa kode.

Di ekspor CSV/Excel, wilayah dipecah per tingkat: `… (Kelurahan/Desa)`, `… (Kecamatan)`,
`… (Kabupaten/Kota)`, `… (Provinsi)`. Data dari daftar Banjarbaru otomatis berisi *Kota Banjarbaru* /
*Kalimantan Selatan*; ketikan manual lama yang belum punya kabupaten/provinsi dibiarkan kosong.

Untuk mengubah daftar Banjarbaru, sunting `server/src/wilayah.js`. Bila Kemendagri menerbitkan kode
wilayah baru, ambil `db/wilayah.sql` terbaru dari [cahyadsn/wilayah](https://github.com/cahyadsn/wilayah)
(lisensi MIT) lalu jalankan
`node server/data/perbarui-wilayah.js path/ke/wilayah.sql "Kepmendagri No ... Tahun ..."`. Jawaban
yang kodenya hilang dari data baru tetap menyimpan namanya (menjadi ketikan manual).
Keduanya cukup di-deploy ulang, tanpa migrasi database.

---

## NIK, NPWP, NOP PBB, RT & RW

Lima tipe pertanyaan khusus identitas. Semuanya hanya menerima angka — huruf dan tanda baca
dibuang saat diketik — dan panjang digitnya diperiksa **dua kali**: di browser sebelum kirim
(`client/src/lib/answers.js`) dan lagi di server sebelum simpan (`server/src/answers.js`),
supaya nilai yang salah panjang tidak pernah masuk database.

| Tipe            | Panjang            | Catatan                                                            |
| --------------- | ------------------ | ------------------------------------------------------------------ |
| **NIK**         | tepat **16** digit | Sesuai KTP-el. Ditampilkan berkelompok empat: `3172 0101 0101 0001` |
| **NPWP**        | **15–17** digit    | 15 = format lama, 16 = NPWP baru (memakai NIK), 17 = NITKU          |
| **NIK / NPWP**  | seperti di atas    | Dua kolom bersanding, disimpan sebagai `{ nik, npwp }`. Wajib = minimal salah satu |
| **NOP PBB**     | tepat **18** digit | Nomor Objek Pajak. Ditampilkan `63.72.010.001.002-0123.0`            |
| **RT & RW**     | masing-masing **3** digit | Dua kolom terpisah, disimpan sebagai `{ rt, rw }`. Di ekspor jadi dua kolom teks `… (RT)` dan `… (RW)` |
| **Luas Tanah & Bangunan** | angka m², desimal koma | Dua kolom bersanding, disimpan `{ tanah, bangunan }`. Wajib = keduanya diisi (bangunan boleh `0`). Di ekspor jadi dua kolom angka |

- Di bawah kolom NIK/NPWP/NOP ada penghitung `12/16 digit` yang berubah kuning selama belum cukup.
- RT/RW yang diketik pendek dilengkapi nol di depan saat kursor pindah kolom — `7` menjadi `007`.
- Mengisi salah satu dari RT atau RW saja ditolak; keduanya harus lengkap. Pertanyaan yang tidak
  ditandai **wajib** boleh dikosongkan sepenuhnya.
- **NIK / NPWP** untuk wajib pajak yang bisa berupa badan usaha (tanpa NIK) atau perorangan (belum
  tentu punya NPWP): bila wajib, cukup salah satu terisi. Kolom yang diisi tetap harus benar
  panjang digitnya. Di ekspor dipecah menjadi dua kolom, `… (NIK)` dan `… (NPWP)`.
- NPWP 15 digit ditampilkan bertanda titik (`09.123.456.7-890.123`) di isian, ringkasan data, dan
  CSV. Titik itu hanya hiasan — yang tersimpan tetap deret digitnya saja.
- NOP dikelompokkan sambil diketik mengikuti susunan resminya — provinsi 2, kabupaten/kota 2,
  kecamatan 3, kelurahan 3, blok 3, nomor urut objek 4, kode khusus 1.

### Cek NOP ke EPBB

Bila `EPBB_API_URL` dan `EPBB_API_KEY` diisi, kolom NOP mendapat tombol **Lihat** (aktif setelah
18 digit lengkap). Tombol itu membuka modal berisi data dari EPBB/SISMIOP: **NOP, Nama WP, Letak Subjek
Pajak, Letak Objek Pajak, Luas Tanah & Bangunan, Status Bayar**. Bila ada SPPT yang belum dibayar, tahun-tahunnya
ditampilkan; bila tidak ada, statusnya **Lunas**.

```
browser ──GET /api/nop/:nop──▶ server Sensus Pajak ──GET {EPBB_API_URL}/{nop} + X-Api-Key──▶ EPBB ──▶ Oracle
```

- Kunci API hanya ada di server; browser tidak pernah melihatnya.
- Endpoint EPBB (`application/controllers/api/Nop.php`) **hanya membaca**: `DAT_OBJEK_PAJAK`,
  `DAT_SUBJEK_PAJAK`, `REF_KECAMATAN`, `REF_KELURAHAN`, `SPPT`.
- "Belum bayar" = `STATUS_PEMBAYARAN_SPPT = 0`, nilai SPPT > 0, mulai tahun `api_nop_tahun_awal`
  (default 2014, sama dengan aturan tunggakan pembayaran bank). SPPT batal (status 2) diabaikan.
- **Isi otomatis ke formulir.** Di editor formulir, pertanyaan yang cocok mendapat pilihan
  **Isi otomatis dari EPBB** (hanya tampil bila formulir punya pertanyaan NOP PBB). Setelah cek NOP,
  modal menampilkan daftar kolom yang akan diisi; petugas menekan **Isi ke Formulir** untuk
  mengonfirmasi. Kolom yang sudah terisi ditandai *(diganti)*. Data yang tidak ada di EPBB
  (mis. RW kosong) tidak menghapus isian petugas.
- **Penanda "Data EPBB".** Kolom yang diisi dari EPBB mendapat label **Data EPBB** di samping
  judul pertanyaan. Penanda ikut tersimpan (`jawaban.dari_epbb`) sehingga tetap tampil saat data
  dibuka lagi, dan **dilepas otomatis begitu petugas mengubah isinya** — label itu berarti isinya
  masih sama persis dengan EPBB.

  | Sumber                                  | Tipe pertanyaan       | Contoh isi                                  |
  | --------------------------------------- | --------------------- | ------------------------------------------- |
  | Nama WP                                 | Teks / Paragraf       | `HJ. SITI AMINAH`                           |
  | Letak Objek Pajak (alamat lengkap)      | Teks / Paragraf       | `JL. MAWAR NO. 5, RT 005/RW 002, KEL. …, KEC. …` |
  | Alamat Objek Pajak (jalan & nomor)      | Teks / Paragraf       | `JL. MAWAR NO. 5`                           |
  | RT & RW Objek Pajak                     | RT & RW               | `005` / `002`                               |
  | Kecamatan & kelurahan Objek Pajak       | Kecamatan & Kelurahan | dari kode kecamatan/kelurahan di NOP        |
  | Letak Subjek Pajak (alamat lengkap)     | Teks / Paragraf       | `JL. A. YANI KM 33 NO. 12, RT 003/RW 001, KEL. …, BANJARBARU` |
  | Alamat Subjek Pajak (jalan & nomor)     | Teks / Paragraf       | `JL. A. YANI KM 33 NO. 12`                  |
  | RT & RW Subjek Pajak                    | RT & RW               | `003` / `001`                               |
  | Kecamatan & kelurahan Subjek Pajak      | Kecamatan & Kelurahan | dicocokkan dari nama kelurahan WP ¹         |
  | Kelurahan & kota Subjek Pajak           | Teks / Paragraf       | `KEL. LOKTABAT UTARA, BANJARBARU`           |
  | Luas tanah & bangunan                   | Luas Tanah & Bangunan | `250,5` / `72`                              |
  | Luas tanah / Luas bangunan              | Angka                 | `250,5`                                     |
  | Status bayar                            | Teks / Paragraf       | `Lunas` atau `Belum bayar: 2023, 2025`      |

  ¹ SISMIOP tidak menyimpan kecamatan wajib pajak, hanya nama kelurahan & kota. Server mencocokkan
  keduanya ke data wilayah se-Indonesia (`KEL. KELAYAN SELATAN` + `BANJARMASIN` → Kec. Banjarmasin
  Selatan, Kota Banjarmasin); kota boleh berupa nama kabupaten atau kecamatan. Hasilnya hanya dipakai
  bila cocoknya tunggal. Bila tidak (nama kelurahan kembar dan kotanya kosong), kelurahan dicari di
  daftar Banjarbaru menurut namanya, dan sisanya diisi sebagai ketikan manual — kecamatannya
  dilengkapi petugas.

- Formulir diisi tanpa login, jadi `/api/nop` dibatasi **60 pengecekan per IP per 10 menit**.
- Pemasangan di EPBB: salin `application/config/api_nop.sample.php` menjadi `api_nop.php`, isi
  `api_nop_key` dengan string acak panjang, set `api_nop_enabled = true`.

### Cari NOP dari nama, NIK, atau letak objek

Di bawah kolom NOP ada tautan **Cari NOP dari nama, NIK, atau letak objek**, untuk petugas yang
belum tahu NOP-nya. Tautan ini membuka modal yang sama dengan tombol **Lihat**, dimulai dari
pencarian:

1. Isi satu atau lebih: **Nama wajib pajak**, **NIK**, **Letak objek** (jalan, kelurahan, atau
   kecamatan). Semua yang diisi harus cocok. Nama dan letak dicocokkan per kata: `siti aminah`
   menemukan `HJ. SITI NUR AMINAH`. NIK harus persis 16 digit. NOP 18 digit yang diketik di kolom
   nama langsung dibuka sebagai NOP.
2. Hasilnya tampil 50 objek per halaman, urut nama WP. Tiap objek berisi nama, NOP, jalan, lalu
   dua baris berlabel: **RT/RW, luas tanah, luas bangunan**, lalu **kelurahan, kecamatan**.
   Tombol **Lihat lebih banyak** menambahkan 50 berikutnya ke bawah daftar. Satu pencarian dibatasi
   500 objek; setelah itu petugas diminta menambah kata kunci.
3. Memilih satu hasil menampilkan informasi lengkapnya seperti tombol **Lihat**. **Kembali**
   mengembalikan ke daftar hasil tanpa mengulang pencarian.
4. **Pakai NOP Ini** mengisi kolom NOP. Bila formulir punya kolom bersumber EPBB, tombolnya menjadi
   **Pakai & Isi Formulir** dan kolom-kolom itu ikut terisi.

```
browser ──GET /api/nop/cari?nama&nik&letak──▶ server ──GET {EPBB_API_URL tanpa /cek}/cari?…──▶ EPBB ──▶ Oracle
```

- Pencarian **terbuka tanpa login**, sama seperti cek NOP. Siapa pun yang tahu alamat aplikasi bisa
  mencari nama orang lalu mendapat NOP dan letak objeknya. Sebagai penahan:
  - NIK hanya dipakai untuk mencari dan **tidak pernah dikirim balik**;
  - hasil pencarian hanya berisi nama, NOP, letak, dan luas objek;
  - nama dan letak minimal 3 huruf;
  - satu pencarian paling banyak 500 objek (10 halaman), jadi kata kunci yang terlalu umum
    (mis. letak `banjarbaru`) tidak bisa dipakai menarik seluruh daftar wajib pajak;
  - `/api/nop/cari` dibatasi **30 permintaan per IP per 10 menit** (setiap **Lihat lebih banyak**
    dihitung satu), terpisah dari batas cek NOP;
  - log server tidak mencatat kata kunci pencarian.
- Di EPBB: `GET api/nop/cari` di `application/controllers/api/Nop.php` (kunci API sama), query di
  `M_api_nop::cari_objek()`. Nama dicari di `DAT_SUBJEK_PAJAK.NM_WP`; NIK di
  `DAT_SUBJEK_PAJAK.SUBJEK_PAJAK_ID` (kolom ini tidak selalu berisi NIK di data SISMIOP, jadi
  NIK yang benar pun bisa tidak ketemu); letak di `JALAN_OP`, `BLOK_KAV_NO_OP`, dan nama
  kelurahan/kecamatan objek. Ukuran halaman diatur `api_nop_cari_maks` (bawaan 50); halaman
  berikutnya diminta dengan `mulai` = jumlah hasil yang sudah tampil. Urutannya nama WP lalu NOP,
  jadi tidak ada objek yang terulang atau terlewat antarhalaman. Batas 500 dijaga server Sensus Pajak
  (`CARI_MAKS_TOTAL` di `server/src/epbb.js`).
- EPBB yang belum diperbarui (berkas `Nop.php` lama) membalas pencarian dengan halaman login.
  Petugas mendapat pesan *Pencarian NOP belum tersedia di EPBB*, sedangkan cek NOP tetap berjalan.

- Pesan *EPBB sedang gangguan: database Oracle-nya bermasalah (ORA-…)* berarti EPBB sendiri tidak bisa
  memakai Oracle; `EPBB_API_URL` tidak perlu diubah. Mis. `ORA-12514` = database belum terdaftar di
  listener (biasanya belum menyala).

### Integrasi NIB dan NOP

PBB belum punya peta per bidang, sedangkan BPN punya peta pendaftaran tanah (NIB). Sensus ini
mencatat hubungan keduanya **apa adanya**: satu NOP boleh menempati beberapa bidang, satu bidang
boleh berisi beberapa NOP. Penyatuan menjadi 1 NIB = 1 NOP dikerjakan sesudahnya, dari daftar
kerja yang disusun aplikasi. Kodenya: `server/src/integrasi.js`, `client/src/components/NibInput.jsx`,
`client/src/components/peta/PanelBidang.jsx`, `client/src/pages/IntegrasiPage.jsx`.

Pasangan NIB-NOP dicatat dari dua arah, lalu dibaca bersama sebagai **lapisan NOP PBB**:

| | Mulai dari | Lalu | Cocok untuk |
| --- | --- | --- | --- |
| **Formulir PBB** | NOP (satu objek pajak) | pilih bidangnya di pertanyaan *Bidang Tanah BPN* | sensus lapangan lengkap: data WP, bangunan, foto |
| **Tab NOP di Peta Sensus** | bidang ber-NIB | tambah NOP-nya | pemetaan cepat tanpa formulir, mis. dari daftar SISMIOP |

Pasangan yang sama di kedua sumber dihitung sekali. NOP berbeda di bidang yang sama (dari formulir
dan dari peta) membuat bidang itu **perlu dipadankan**: petugas atau admin memilih NOP yang benar untuk
bidang itu (**Padankan**, lihat [Pemadanan](#pemadanan-lapisan-terintegrasi)).

Peta Sensus punya tiga lapisan bidang (**Lapisan → Warna bidang**), dengan bentuk bidang yang sama:

| Lapisan | Isinya |
| --- | --- |
| **BPN** | Bidang dan NIB asli BPN, warna per kecamatan |
| **NOP PBB** | Semua NOP yang tercatat di tiap bidang apa adanya, termasuk 1 NIB dengan beberapa NOP |
| **Terintegrasi** | Hasil pemadanan: satu NOP untuk tiap bidang |

**Memasang.** Admin menambah pertanyaan bertipe **Bidang Tanah BPN (NIB)** ke formulir PBB yang juga
punya pertanyaan **NOP PBB** (Formulir → Tambah pertanyaan). Letakkan Bidang Tanah BPN di atas
supaya petugas memilih bidang dulu, lalu mengetik NOP-nya di isian **NOP objek** (lihat di bawah).
Atur juga **Isi dari EPBB** pada pertanyaan data wajib pajak (nama, alamat, luas) supaya terisi dari NOP. Data lama formulir itu langsung terhitung
"NOP tanpa NIB" sampai petugas melengkapinya.

**Petugas mengisi** dengan salah satu atau gabungan cara ini:

1. **Usulan dari titik Lokasi** - bila pertanyaan Lokasi sudah terisi, tampil bidang tempat titik itu
   berada; **Pakai bidang ini** memilihnya.
2. **Pilih di peta** - peta persil BPN (bawaan satelit) berpusat di titik Lokasi. Peta **langsung
   terbuka** pada data yang belum punya bidang maupun alasan tanpa NIB; data yang sudah berbidang
   dibuka dengan peta tertutup (hemat kuota peta). Ketuk bidang untuk
   memilih, ketuk lagi untuk membatalkan; bidang terpilih disorot. Boleh beberapa bidang (maks. 20),
   jumlah luas petanya tampil di bawah daftar. Kartu bidang (dengan isian NOP objek) tampil **di bawah
   peta**, jadi peta tidak bergeser saat bidang diketuk. Urutan pertanyaannya: usulan dari titik
   Lokasi, tombol Pilih di peta / Ketik NIB (sejajar, dua kolom sama lebar), peta atau kotak ketik NIB,
   lalu kartu bidang.
3. **Ketik NIB** (dari sertifikat) - NIB lengkap 13 digit (`17.11.74.02.03612`) atau 5 digit nomor
   bidangnya, lalu **Cari**. NIB lengkap yang tidak ada di peta BPN tetap bisa dicatat
   (**Catat NIB ini**), bertanda *tidak ada di peta BPN*.

Tanpa NIB, petugas mencentang **Tidak ada NIB** dulu, baru pilihan alasannya tampil: **Tanah belum
bersertifikat** atau **Bersertifikat, NIB belum diketahui**. Melepas centang menghapus alasannya, dan
memilih bidang melepas centangnya. Bila pertanyaannya wajib, salah satu harus terisi: bidang atau
alasan (pesan: *Pilih bidangnya, atau centang Tidak ada NIB lalu pilih alasannya.*).

- Tipe hak, luas peta, kelurahan, dan kecamatan setiap bidang disalin server dari tabel `persil` saat
  data disimpan, bukan dari kiriman browser. NIB yang sudah dicatat tidak hilang walau persil
  diimpor ulang (bidang yang dipecah BPN mendapat NIB baru).
- Kartu setiap bidang terpilih (`components/NopBidang.jsx`, sama dengan tab NOP di Peta Sensus)
  menyebut **NOP lain di bidang ini** - dari formulir lain dan dari peta. Bila bidang itu berisi lebih
  dari satu NOP (termasuk NOP formulir ini), tampil baris **Perlu dipadankan** dengan tombol
  **Padankan** - petugas yang tahu keadaan lapangan bisa langsung memadankannya. Bidang yang sudah
  dipadankan tampil **Sudah dipadankan** (**Ubah**).
- **Koordinat objek terisi otomatis dari bidang.** Bila pertanyaan Lokasi (koordinat objek) masih kosong,
  memilih bidang mengisinya dengan titik di dalam bidang pertama yang ada di peta BPN, bertanda
  **Dari bidang NIB** (`sumber: "bidang"`; titik berat bidang, atau tengah potongan terlebar bila
  bidangnya berbentuk L / U / berlubang - `client/src/lib/nib.js` titikDalamBidang). Titik itu ikut
  pindah bila bidangnya diganti dan dihapus bila bidangnya dilepas. Koordinat yang diambil dengan GPS,
  dipilih / digeser petugas di peta, atau sudah dicek admin tidak pernah ditimpa, dan membuka data lama
  tidak mengubah apa pun. Seperti titik yang dipilih di peta, titik dari bidang tidak diperiksa sebagai
  GPS kasar / GPS di kantor. Petugas tetap bisa menggesernya ke bangunan yang tepat.
- Begitu ada bidang terpilih, pertanyaan NOP PBB **pindah ke kotak bidang** sebagai isian **NOP objek**
  (di dalam kartu bila hanya satu bidang, di bawah daftar bila beberapa) dan tidak lagi tampil di
  tempat asalnya - NOP tidak ditulis dua kali. Isiannya lengkap dengan **Lihat** / **Cari NOP** EPBB dan
  **Isi ke Formulir** yang mengisi data wajib pajak dari EPBB; pesan wajib diisi juga tampil di sana.
  Petugas cukup memilih bidang, mengetik NOP, lalu Isi ke Formulir. Tanpa bidang, pertanyaan NOP PBB
  tampil di tempatnya seperti biasa.
- **+ Tambah NOP lain** di kartu bidang (petugas / admin yang login, sesudah NOP objek terisi) menambah
  NOP lain ke bidang tersebut, mis. 1 NIB untuk 2 NOP, tanpa membuat data baru. NOP itu **langsung
  tersimpan** saat **Tambahkan** ditekan - tidak menunggu tombol Simpan formulir - dan bisa dihapus lagi
  oleh admin atau penambahnya. NIB dari sertifikat yang tidak ada di peta BPN tidak bisa ditambah NOP.
- Tampilan HP: tombol lepas bidang (✕) ada di baris judul NIB, jadi isian NOP memakai seluruh lebar kartu.
  Di kolom NOP yang sempit (HP, kartu bidang, panel Peta Sensus - *container query* `nop` di
  `styles.css`) tombol **Lihat** turun ke baris penghitung digit supaya 18 digit NOP terbaca utuh;
  di layar lebar tombolnya tetap di samping isian.
- Kotak **Ketik NIB** tertutup sendiri begitu bidangnya dipilih.
- Ekspor: setiap pertanyaan Bidang Tanah BPN menjadi kolom *(NIB)*, *(Jumlah bidang)*, *(Luas peta BPN m²)*,
  *(Tipe hak BPN)*, *(Kelurahan BPN)*, dan *(Keterangan)* (alasan tanpa NIB / NIB yang tidak ada di peta).

**Pola** setiap data disimpulkan aplikasi dari seluruh data, bukan diisi petugas:

| Pola | Artinya | Tindak lanjut yang biasa |
| --- | --- | --- |
| 1 NIB = 1 NOP | NOP tepat di satu bidang, bidang itu tidak dicatat untuk NOP lain | Sudah cocok |
| Beberapa NIB, 1 NOP | Satu NOP menempati beberapa bidang (mis. beberapa sertifikat bersebelahan) | Calon pemecahan NOP |
| 1 NIB, beberapa NOP | Satu bidang untuk beberapa NOP (dijual sebagian sebelum sertifikat dipecah, rumah susun) | Sering memang benar; tunggu pemecahan di BPN |
| Campuran | Keduanya sekaligus | Ditinjau satu per satu |
| NIB tanpa NOP | Bidang tercatat, NOP kosong | Calon objek baru, atau objek yang dikecualikan |
| NOP tanpa NIB | Belum bersertifikat, NIB belum diketahui, atau belum diisi | Lengkapi bila bersertifikat |

Data yang disensus dua kali dengan NOP dan NIB yang sama tetap dihitung 1 NIB = 1 NOP.

**Tab NOP di Peta Sensus.** Mengetuk bidang (atau **Cari NIB**) membuka panel di kiri atas peta dengan
dua tab; tab terakhir yang dipilih diingat per perangkat:

- **NIB** - NIB, tipe hak, luas peta, kelurahan, kecamatan, dan atribut berkas BPN.
- **NOP** (dengan jumlahnya) - baris status padanan di atas (**Padan**, **Perlu dipadankan** dengan
  tombol **Padankan**, **Sudah dipadankan** dengan **Ubah**, **Perlu dipecah**), lalu setiap NOP di
  bidang itu beserta asalnya: *Formulir KK ...* (judul data, tombol **Buka**) dan/atau *Ditambah ...*
  (siapa, kapan). NOP hasil padanan bertanda *NOP bidang ini*; NOP yang juga tercatat di bidang lain
  disebut.
  - **+ Tambah NOP** (petugas atau admin yang login): NOP 18 digit (tombol **Lihat** EPBB tersedia bila
    cek NOP aktif), lalu **Tambahkan**. Bidangnya harus ada di peta BPN yang aktif; pasangan yang sudah ada
    ditolak. Warna lapisan langsung diperbarui.
  - **Hapus** hanya untuk admin, atau petugas yang menambahkannya sendiri. NOP dari data sensus tidak bisa
    dihapus di sini - ubah lewat formulirnya.
  - **Isi formulir PBB untuk bidang ini**: bidang (dan NOP yang diketik, NOP hasil padanan, atau
    satu-satunya NOP bidang itu) dititipkan; petugas memilih kertas kerja lalu **Tambah data** → formulir PBB seperti biasa, dan
    pertanyaan Bidang Tanah BPN serta NOP PBB terisi otomatis - begitu juga pertanyaan yang diatur
    **Isi dari EPBB** (nama WP, alamat, luas), langsung dari data EPBB NOP itu bila cek NOP aktif. Pita di
    halaman kertas kerja mengingatkannya (bisa **Batal**); titipan hilang saat tab browser ditutup atau
    setelah satu jam.

**Halaman Integrasi NIB** (sidebar; di HP dari kartu di Dashboard): panel **Pemadanan** (jumlah bidang
per status Terintegrasi, antrean *Perlu dipadankan* yang membuka tab NOP bidangnya di Peta Sensus, dan
**Unduh tindak lanjut (Excel)** untuk admin), jumlah per pola (ketuk untuk menyaring), daftar data per pola beserta *NOP lain di bidang yang sama* dan *bidang lain milik NOP ini*,
luas peta BPN dibanding luas tanah isian, pencarian NOP / NIB / nama, dan **cakupan per kelurahan**
(berapa bidang BPN yang sudah tercatat, dari sensus maupun peta). NOP dari peta yang pasangannya belum
ada di data sensus tampil sebagai baris *Dari peta* (satu per NOP); mengetuknya membuka Peta Sensus di
bidangnya (`/peta?nib=...`). Admin bisa **Unduh Excel** daftar kerjanya, disaring sama dengan layarnya,
lengkap dengan selisih luas, sumber, dan tautan ke tiap data.

**Lapisan NOP PBB dan Terintegrasi** (panel di halaman Integrasi, khusus admin):

- **Unduh peta (GeoJSON)** - satu Feature per bidang BPN yang tercatat, koordinat EPSG:4326, untuk QGIS
  (Layer → Add Layer → Add Vector Layer). Kolom: `nib`, `kode_wilayah`, `nomor_bidang`, `nop` (bila
  tepat satu), `daftar_nop`, `jumlah_nop`, `status` (`cocok` / `tinjau` / `tanpa_nop`),
  `keterangan_status`, `status_terpadu` (`padan` / `tinjau` / `pecah` / `tanpa_nop`),
  `keterangan_terpadu`, `nop_padan` (NOP bidang ini sesudah dipadankan), `sumber`, `tipe_hak`,
  `luas_peta`, `kelurahan`, `kecamatan`. Tanpa nama atau alamat wajib pajak. Satu berkas bisa
  diwarnai menurut lapisan NOP PBB (`status`) atau Terintegrasi (`status_terpadu`): inilah peta PBB per bidang.
- **Pasangan NIB-NOP (Excel)** - satu baris per pasangan (bidang tanpa NOP juga), dengan status, status
  terintegrasi, hasil padanan NOP itu, sumber, nomor kertas kerja, keterangan dan penambah dari peta,
  jumlah NOP di bidang itu, jumlah bidang NOP itu, dan data BPN-nya.

**Peta Sensus → Lapisan → Warna bidang** memilih lapisannya: **BPN** (warna per kecamatan),
**NOP PBB**, atau **Terintegrasi**. Warna yang sama berarti hal yang sama di kedua lapisan status:

| Warna (peta jalan / satelit) | NOP PBB | Terintegrasi |
| --- | --- | --- |
| biru `#2a78d6` / `#3987e5` | 1 NIB = 1 NOP | Padan (dengan sendirinya, atau sudah dipadankan) |
| oranye `#eb6834` / `#d95926` | Beberapa NIB / NOP | Perlu dipadankan |
| ungu tua `#9b3f99` / `#b04fae` | - | Perlu dipecah: semua NOP-nya benar |
| toska `#1baf7a` / `#199e70` | NIB tanpa NOP | Belum ber-NOP |
| abu-abu tipis | Belum tercatat | Belum tercatat |

Biru, oranye, dan toska adalah tiga slot pertama palet kategori; ungu tua dipilih supaya keempatnya
tetap terbedakan berpasangan di peta, juga bagi buta warna (divalidasi untuk semua pasangan, peta jalan
dan satelit). Legenda menyebut jumlah bidang per status. Pilihan warnanya tersimpan per browser; datanya dimuat saat mode ini dipilih,
halaman dibuka, atau NOP ditambah / dihapus / dipadankan. Untuk menggambarnya, isi ringkas peta (zoom 13–16) membawa id setiap bidang.

#### Pemadanan (lapisan Terintegrasi)

Bidang yang berisi beberapa NOP, atau yang NOP-nya juga tercatat di bidang lain, **perlu dipadankan**:
petugas atau admin memutuskan NOP mana yang benar untuk bidang itu. Tombol **Padankan** ada di tab NOP
Peta Sensus dan di kartu bidang formulir PBB (`client/src/components/PadankanBidang.jsx`, aturannya
`server/src/integrasi.js` susunTerpadu). Bidang 1 NIB = 1 NOP padan dengan sendirinya.

Jendela Padankan menjejerkan setiap NOP dengan nama wajib pajak, luas tanah, dan letak objeknya dari
EPBB (bila cek NOP aktif), ditandai *beda dengan BPN* bila luasnya berbeda lebih dari 10% dari luas peta
BPN, lalu memberi satu kalimat petunjuk (`client/src/lib/padanan.js` petunjukLuas):

| Luas EPBB dibanding luas peta BPN | Petunjuk |
| --- | --- |
| Luas beberapa NOP hampir sama dengan bidangnya | Kemungkinan NOP-nya terdaftar dua kali |
| Jumlah luas NOP-nya pas dengan bidangnya | Kemungkinan tanahnya sudah dibagi |
| Tidak cocok | Mungkin luas PBB belum diperbarui dari BPN, atau ada NOP milik bidang lain |

Petugas memilih **NOP mana yang benar untuk bidang ini**, lalu untuk setiap NOP lainnya **kenapa**:

| Pilihan | Artinya | Tindak lanjut |
| --- | --- | --- |
| *Terdaftar dua kali* | Objek yang sama didaftar dua kali | Hapus NOP ganda (SISMIOP) |
| *Digabung ke NOP ini* | Tanah dibagi di PBB tanpa perlu, pemiliknya sama | Gabungkan ke NOP bidang ini (SISMIOP) |
| *Milik bidang lain* | Salah tunjuk | Cek letak NOP-nya; tambahkan di bidang yang benar |
| **Semua benar, sertifikatnya perlu dipecah** | Tanah sudah dibagi di PBB, sertifikat belum | Bidang ditandai *Perlu dipecah* (BPN) |
| **Benar, tapi NOP ini juga mencakup bidang lain** (satu NOP) | Satu NOP untuk beberapa sertifikat | Pecah NOP per bidang, atau gabung sertifikat |
| **Bukan, NOP ini milik bidang lain** (satu NOP) | NOP-nya salah bidang | Bidang menjadi *Belum ber-NOP* |

Bila luas PBB NOP yang dipilih berbeda dari BPN, tampil centang **Luas PBB perlu disesuaikan**
(bawaannya tercentang) - kemungkinan luas PBB belum diperbarui dari BPN. Catatan boleh diisi.

- Keputusan tersimpan per bidang (`padanan_bidang`) dengan nama yang memutuskan. Petugas dan admin
  boleh memadankan dan mengubah padanan siapa pun (**Ubah** memulihkan pilihan sebelumnya), atau
  **Batalkan padanan**.
- Bila sesudahnya ada **NOP baru** di bidang itu, keputusannya tidak berlaku lagi: bidang kembali
  *Perlu dipadankan lagi*. NOP yang dihapus sesudahnya tidak membatalkan keputusan.
- Keputusan yang berlaku mengalahkan catatan yang belum dipadankan: NOP yang ditandai *Terdaftar dua
  kali* di bidang A tidak lagi membuat bidang B (yang juga mencatat NOP itu) perlu dipadankan. NOP yang
  sudah dipadankan ke bidang A membuat bidang B yang mencatatnya *Perlu dipadankan* (NOP-nya sudah
  dipadankan ke bidang lain); NOP yang dipadankan ke dua bidang sekaligus membuat keduanya bentrok.
- Lapisan NOP PBB tidak berubah oleh pemadanan: ia tetap menampilkan data apa adanya.
- EPBB / SISMIOP tidak diubah aplikasi. **Unduh tindak lanjut (Excel)** (admin, halaman Integrasi NIB)
  mendaftar pekerjaannya dari keputusan yang masih berlaku: hapus NOP ganda, gabungkan NOP, sesuaikan
  luas bumi PBB dengan BPN (beserta selisihnya), pecah sertifikat, pecah NOP, dan cek letak NOP - dengan
  kolom *Untuk* (PBB / BPN / petugas lapangan), NIB, luas, wilayah, catatan, yang memutuskan, waktu, dan
  tautan peta.

---

## Menyusun urutan formulir & pertanyaan

### Tata letak dua kolom

Setiap pertanyaan punya pilihan posisi **Penuh / Kolom kiri / Kolom kanan** (di kaki kartu
pertanyaan). Pertanyaan kiri dan kanan yang berurutan tampil **bersanding** di halaman isi data —
mis. formulir PBB-P2 dengan *Subjek Pajak* di kiri dan *Objek Pajak* di kanan — sedangkan
pertanyaan **Penuh** (NOP, lokasi, foto, catatan) memakai seluruh lebar dan memutus blok kolom.

- **Judul kolom kiri / kanan** diatur per formulir (muncul setelah ada pertanyaan berkolom) dan
  tampil di atas masing-masing kolom. Boleh dikosongkan.
- Di desktop halaman isi data melebar supaya kedua kolom lega. Di HP kolom ditumpuk: kiri dulu,
  lalu kanan.
- Urutan tetap mengikuti susunan pertanyaan; posisi hanya mengatur tampilan, tidak mengubah data
  maupun ekspor.


Urutan diatur admin di halaman **Bank Formulir**, dengan menyeret pegangan ⠿ (`useDragUrut.js`).
Karena memakai *Pointer Events*, bukan HTML5 drag-and-drop, cara ini jalan sama baiknya dengan
tetikus maupun sentuhan layar HP. Halaman ikut tergulir sendiri saat seretan menyentuh tepi layar.

| Yang diurutkan       | Cara simpan                                                              |
| -------------------- | ------------------------------------------------------------------------ |
| **Urutan formulir**  | Langsung dikirim ke server saat dilepas (`PUT /formulir/urutan`); bila gagal, susunan kembali seperti semula |
| **Urutan pertanyaan** | Ikut tersimpan bersama formulir saat menekan **Simpan formulir**         |

Untuk papan ketik dan pembaca layar, pegangan ⠿ bisa difokuskan lalu digeser dengan **panah
atas/bawah**. Daftar pertanyaan juga masih punya tombol ▲ ▼ seperti sebelumnya.

Urutan formulir dipakai konsisten di seluruh aplikasi: daftar bank formulir, daftar formulir di
halaman kertas kerja, pengelompokan data terkumpul, dan urutan kolom pada ekspor CSV.

### Impor & ekspor bank formulir

Untuk memindahkan susunan formulir antar server (mis. disusun di server uji, lalu dipasang di
produksi): halaman **Bank Formulir** → panel **Impor & Ekspor**.

1. Di server asal, klik **Unduh bank formulir**. Hasilnya berkas `bank-formulir-TANGGAL.json`
   berisi judul, deskripsi, ikon, judul kolom, serta pertanyaan & opsi tiap formulir, urut
   sesuai bank formulir. Data isian, foto, dan id database **tidak** ikut.
2. Di server tujuan, login admin → **Impor dari berkas** → pilih berkas tadi.

Formulir hasil impor ditambahkan di akhir daftar, masing-masing sebagai formulir baru.
Formulir yang **judulnya sudah ada** (huruf besar/kecil diabaikan) dilewati dan **tidak
diubah**, jadi berkas yang sama aman diimpor ulang. Formulir yang tidak sah (mis. dropdown
tanpa opsi) ditolak; sisanya tetap masuk. Hasilnya dilaporkan per formulir. Untuk mengganti
formulir yang sudah ada dengan versi dari berkas, hapus dulu formulir itu, lalu impor ulang.

---

## Penomoran anti-duplikat

Nomor digenerate **di server, dalam satu transaksi** bersama pembuatan barisnya:

```sql
UPDATE nomor_counter SET last_nomor = last_nomor + 1 WHERE id = 1;
SELECT last_nomor FROM nomor_counter WHERE id = 1;   -- -> LPAD 5 digit
```

`UPDATE` mengunci baris counter sampai transaksi selesai, sehingga pembuatan bersamaan tetap
mendapat nomor berbeda. `kertas_kerja.nomor` juga `UNIQUE` sebagai pengaman terakhir. Nomor
di layar "Buat kertas kerja" hanya pratinjau.

---

## Batas aplikasi

Angka batas hanya ditulis sekali, di [`server/src/batas.js`](server/src/batas.js):
`PETUGAS_MAKS` (8) dan `FOTO_MAKS_PER_PERTANYAAN` (10). Klien membacanya lewat
`GET /api/konfigurasi` (dimuat sekali per sesi) sehingga tampilan dan validasi server
tidak pernah berbeda. Untuk mengubahnya, sunting `batas.js` lalu deploy ulang — tidak
ada angka kembar yang perlu ikut diubah.

`client/src/lib/konfigurasi.js` menyimpan nilai sementara yang dipakai hanya selama
jawaban server belum tiba, supaya layar tidak berkedip saat pertama kali dibuka.

---

## Referensi API

Semua endpoint berawalan `/api`. Tanda 🔒 = perlu header `Authorization: Bearer <token>`.
Selama **wajib login** menyala, semua endpoint selain `/auth/*`, `/konfigurasi`,
`/dashboard/stats`, dan `/health` juga butuh token (admin, petugas, atau pejabat). Token petugas & pejabat yang umurnya lewat
sehari dijawab dengan header `X-Token-Baru` berisi penggantinya.

### Auth

| Method | Endpoint      | Keterangan                                             |
| ------ | ------------- | ------------------------------------------------------ |
| `POST` | `/auth/login` | `{ username, password }` → `{ token, role, username, nama, petugasId? }`. Admin, petugas, dan pejabat lewat pintu yang sama; memasang cookie foto. Dibatasi **10 kegagalan / username / IP** dan **50 / IP** per 15 menit; percobaan yang berhasil tidak dihitung. Kelebihan → **429** |
| `GET`  | `/auth/me`    | 🔒 Profil pemakai yang masuk (`role`, `username`, `nama`, `petugasId?`) |
| `POST` | `/auth/keluar` | Buang cookie foto di browser ini → **204** |
| `PUT`  | `/auth/password` | 🔒 `{ passwordLama, passwordBaru }` → `{ ok, token }` — ganti password sendiri, admin, petugas, maupun pejabat (min. 8 karakter); password lama salah → **400**. **Semua token lama langsung dicabut**, jadi `token` yang dikembalikan harus dipakai menggantikan yang sedang dipegang |

### Petugas

| Method   | Endpoint       | Keterangan                                   |
| -------- | -------------- | -------------------------------------------- |
| `GET`    | `/petugas`     | Daftar petugas. Untuk admin ditambah `akun: { username, masukTerakhir }` atau `null` |
| `POST`   | `/petugas`     | 🔒 `{ nama, nip }`                           |
| `PUT`    | `/petugas/:id/akun` | 🔒 `{ username, password? }` — buat / ubah akun login. Password wajib untuk akun baru; password baru mencabut semua sesi petugas itu. **409** bila username dipakai petugas lain atau admin |
| `DELETE` | `/petugas/:id/akun` | 🔒 Hapus akun login (petugasnya tetap) |
| `POST`   | `/petugas/:id/keluarkan` | 🔒 Cabut semua sesi petugas ini (HP hilang) |
| `POST`   | `/petugas/akun-massal` | 🔒 Buat akun untuk ≤ 100 petugas yang belum punya → **.xlsx** (Nama, NIP, Username, Password); header `X-Jumlah-Akun`, `X-Sisa-Akun`. **409** bila semua sudah punya |
| `PUT`    | `/petugas/wajib-login` | 🔒 `{ wajib: boolean }` — saklar wajib login |
| `PUT`    | `/petugas/:id` | 🔒 Ubah nama / NIP                           |
| `DELETE` | `/petugas/:id` | 🔒 **409** bila masih ada di tim kertas kerja |

### Akun pejabat (khusus admin)

| Method   | Endpoint                 | Keterangan |
| -------- | ------------------------ | ---------- |
| `GET`    | `/pejabat`               | 🔒 Daftar akun pejabat (`id`, `nama`, `username`, `masukTerakhir`) |
| `POST`   | `/pejabat`               | 🔒 `{ nama, username, password }` → **201**. **409** bila username sudah dipakai admin, petugas, atau pejabat lain |
| `PUT`    | `/pejabat/:id`           | 🔒 `{ nama, username, password? }` — password baru mencabut semua sesinya |
| `POST`   | `/pejabat/:id/keluarkan` | 🔒 Cabut semua sesinya (HP hilang); akunnya tetap |
| `DELETE` | `/pejabat/:id`           | 🔒 Hapus akun → **204** |

### Formulir

| Method   | Endpoint        | Keterangan                                                   |
| -------- | --------------- | ------------------------------------------------------------ |
| `GET`    | `/formulir`     | Daftar ringkas + `jumlahPertanyaan`, `jumlahData`            |
| `GET`    | `/formulir/:id` | Formulir lengkap (pertanyaan + opsi)                         |
| `POST`   | `/formulir`     | 🔒 Simpan formulir beserta pertanyaan & opsinya              |
| `PUT`    | `/formulir/:id` | 🔒 Idem, mempertahankan id pertanyaan yang dikirim ulang     |
| `PUT`    | `/formulir/urutan` | 🔒 `{ ids: [...] }` — susun ulang urutan tampil bank formulir |
| `DELETE` | `/formulir/:id` | 🔒 **409** bila sudah diisi; `?force=true` tetap menghapus   |
| `GET`    | `/formulir/:id/export`      | Unduh CSV seluruh data formulir ini dari semua kertas kerja |
| `GET`    | `/formulir/:id/export/xlsx` | Idem, format Excel (.xlsx)                                  |
| `GET`    | `/formulir/:id/export/geojson` · `/kml` | Idem, titik untuk QGIS / ArcGIS / Google Earth ([lihat](#ekspor-ke-qgis--arcgis-geojson--kml)) |
| `GET`    | `/formulir/ekspor-bank`     | 🔒 Unduh seluruh bank formulir sebagai JSON (susunan saja, tanpa data) |
| `POST`   | `/formulir/impor`           | 🔒 Body = isi berkas ekspor-bank. Tambah formulir di akhir daftar; judul yang sudah ada dilewati → `{ dibaca, ditambahkan, dilewati[], ditolak[] }` |

### Kertas kerja

| Method   | Endpoint                          | Keterangan                                                |
| -------- | --------------------------------- | --------------------------------------------------------- |
| `GET`    | `/kertas-kerja`                   | Daftar **berpaginasi** — lihat di bawah tabel             |
| `GET`    | `/kertas-kerja/pilihan`           | 🔒 Daftar ringkas tanpa paginasi untuk dropdown halaman Ekspor |
| `GET`    | `/kertas-kerja/nomor-berikutnya`  | Pratinjau nomor + `petugasMaks` (8)                       |
| `POST`   | `/kertas-kerja`                   | `{ petugasIds: [1..8 id] }` → nomor otomatis              |
| `GET`    | `/kertas-kerja/:id`               | Tim petugas, seluruh entri, definisi formulir yang diisi  |
| `PUT`    | `/kertas-kerja/:id/petugas`       | 🔒 `{ petugasIds }` — ganti tim                           |
| `POST`   | `/kertas-kerja/tambah-petugas`    | 🔒 `{ kertasKerjaIds, petugasIds }` — tambahkan petugas ke banyak tim sekaligus (anggota lama tetap; tim yang akan lebih dari 8 orang dilewati) → `{ ditambahkan, sudahAda, penuh, tidakDitemukan }` |
| `PUT`    | `/kertas-kerja/:id/status`        | `{ status }` — `selesai` butuh minimal 1 data (**422**)   |
| `POST`   | `/kertas-kerja/:id/entri`         | `{ formulirId, jawaban, berkasLengkap?, catatanBerkas? }` — tambah satu data |
| `DELETE` | `/kertas-kerja/:id`               | 🔒 Hapus beserta seluruh data & foto                      |
| `GET`    | `/kertas-kerja/:id/export`        | Unduh CSV; `?formulir=<id>` = hanya satu formulir         |
| `GET`    | `/kertas-kerja/:id/export/xlsx`   | Unduh Excel (.xlsx), isi sama dengan CSV; `?formulir=<id>` idem |
| `GET`    | `/kertas-kerja/:id/export/geojson` · `/kml` | Idem, titik untuk aplikasi peta; **400** bila tidak ada data berkoordinat |

**`GET /kertas-kerja?hal=1&per=20&cari=&saring=semua&timKurang=`**

```json
{
  "baris": [ { "id": 7, "nomor": "00007", "status": "draft", "petugas": [], "jumlahData": 3, "jumlahTidakLengkap": 1, "namaData": ["Ahmad Fauzi", "Warung Bu Siti"] } ],
  "hal": 1, "per": 20, "total": 137, "adaLagi": true,
  "jumlah": { "semua": 137, "draft": 40, "selesai": 97, "kosong": 3, "kurang": 12 },
  "salahSatu": null
}
```

| Parameter   | Bawaan  | Keterangan                                                                 |
| ----------- | ------- | -------------------------------------------------------------------------- |
| `hal`       | `1`     | Halaman, mulai dari 1                                                       |
| `per`       | `20`    | Baris per halaman, **dibatasi 100**                                         |
| `cari`      | —       | Nomor atau nama petugas di tim; setiap kata harus cocok. Kata tanpa huruf = penggalan nomor (non-angka dibuang, jadi `4` menemukan `00004`). **Koma** = salah satu: `surya, recky` menemukan tim yang berisi Surya *atau* Recky |
| `saring`    | `semua` | `semua` · `draft` · `selesai` · `kosong` (belum berisi data) · `kurang` (punya data berkas tidak lengkap). Nilai lain = `semua` |
| `timKurang` | —       | `1` = hanya tim yang belum memuat semua nama di `cari`. Berlaku bila `cari` berisi dua nama atau lebih dipisah koma; selain itu diabaikan |

Bila `cari` berisi dua nama atau lebih dipisah koma, setiap baris mendapat
`belumAda` (nama dari kata kunci yang tidak ada di timnya, ditulis seperti
diketik) dan `salahSatu` berisi `{ nama, timKurang }`: daftar nama itu dan
jumlah tim yang belum lengkap (tanpa memandang saringan, sama seperti `jumlah`).
Untuk pencarian lain `salahSatu` bernilai `null` dan `belumAda` tidak ada.

Nilai yang tidak masuk akal dibulatkan ke batasnya, bukan ditolak: `per=100000`
menjadi 100, `hal=0` menjadi 1, dan saringan yang tidak dikenal menjadi `semua`.

`namaData` berisi nama orang yang sudah didata di kertas kerja itu, urut masuk
dan tanpa kembar (huruf besar-kecil tidak dibedakan). Tiap data menyumbang
jawaban pertanyaan nama pertama yang terisi: pertanyaan teks bersumber EPBB
"Nama WP", atau yang labelnya memuat "nama"/"pemilik" tetapi tidak memuat
"usaha", "alamat", "tempat", atau "objek". Data tanpa nama orang dilewati.
Kartu daftar menampilkan dua nama pertama, sisanya sebagai "+N".

Daftar ini dipaginasi karena tumbuh terus sepanjang umur aplikasi dan tidak
pernah menyusut. Karena itu **pencarian, penyaringan, dan angka pada tombol
saringan ikut dikerjakan server** — kalau ditinggal di klien, ketiganya hanya
akan bekerja atas halaman yang kebetulan sedang dimuat. `jumlah` dihitung atas
hasil *pencarian*, bukan seluruh tabel, supaya tombol saringan tidak
menjanjikan hasil yang tak akan muncul.

Di layar, halaman berikutnya diambil lewat tombol **Muat lebih banyak** yang
menambahkan baris ke daftar yang sudah tampil; kotak pencarian menunggu 300 ms
setelah ketikan berhenti sebelum memanggil server.

Dropdown di halaman **Ekspor** sengaja tidak dipaginasi (`/kertas-kerja/pilihan`):
dropdown-nya sudah punya kotak pencarian sendiri, dan memaginasi daftar pilihan
justru menyembunyikan kertas kerja yang sedang dicari. Barisnya dibuat seringan
mungkin sebagai gantinya — tanpa status dan tanpa hitungan berkas tidak lengkap,
yang keduanya tidak dipakai di layar itu.

### Data (entri)

| Method   | Endpoint     | Keterangan                                    |
| -------- | ------------ | --------------------------------------------- |
| `GET`    | `/entri/:id` | Satu data + formulirnya + nomor kertas kerja  |
| `PUT`    | `/entri/:id` | `{ jawaban, berkasLengkap?, catatanBerkas? }` — ubah data (tanpa `berkasLengkap` penanda tidak berubah). Koordinat objek yang sudah dicek hanya bisa diubah admin |
| `PUT`    | `/entri/:id/koordinat-dicek` | 🔒 `{ dicek }` — tandai koordinat objek (pertanyaan Lokasi) sudah dicek. **422** bila belum diisi |
| `DELETE` | `/entri/:id` | 🔒 Hapus data beserta fotonya                 |

Body `jawaban` berbentuk `{ "<pertanyaanId>": nilai }` (lihat format di atas). Kolom wajib
**selalu** divalidasi saat menyimpan data; bila ada yang kosong server menjawab **422**
`{ "error": "...", "errors": { "<pertanyaanId>": "Kolom ini wajib diisi." } }` tanpa menyimpan apa pun.

`GET /kertas-kerja/:id` dan `GET /entri/:id` menyertakan `pengajuanHapus`: pengajuan terakhir
yang masih menunggu atau ditolak untuk sasaran itu (atau `null`). Setiap entri di detail kertas
kerja juga membawa `diajukanHapus` (ada pengajuan menunggu atau tidak).

### Pengajuan hapus

| Method   | Endpoint                          | Keterangan                                                        |
| -------- | --------------------------------- | ----------------------------------------------------------------- |
| `POST`   | `/pengajuan-hapus`                | `{ jenis: "kertas_kerja" \| "entri", sasaranId, petugasId, alasan }` — `petugasId` harus anggota tim kertas kerjanya; alasan 1–500 karakter; **409** bila sudah ada yang menunggu |
| `DELETE` | `/pengajuan-hapus/:id`            | Batalkan pengajuan yang masih menunggu                            |
| `GET`    | `/pengajuan-hapus?status=menunggu` | 🔒 `{ baris, menunggu }` — antrean, terlama dulu; `status=riwayat` → 100 keputusan terbaru |
| `POST`   | `/pengajuan-hapus/:id/setujui`    | 🔒 Hapus sasarannya (beserta data & foto), pengajuan → `disetujui` |
| `POST`   | `/pengajuan-hapus/:id/tolak`      | 🔒 Sasaran tetap ada, pengajuan → `ditolak`                       |

Memutuskan pengajuan yang sudah diputuskan dijawab **409**.

### Foto

| Method | Endpoint     | Keterangan                                                       |
| ------ | ------------ | ---------------------------------------------------------------- |
| `POST` | `/foto`      | multipart, field `berkas` → `{ id, nama, url, ukuran }`          |
| `GET`  | `/foto/:id`  | Berkas gambar                                                    |

### Dashboard

| Method | Endpoint           | Keterangan                                                                        |
| ------ | ------------------ | --------------------------------------------------------------------------------- |
| `GET`  | `/dashboard/stats` | Kertas kerja, selesai, data, data berkas tidak lengkap (`tidakLengkap`), pengajuan hapus menunggu (`pengajuanHapus`), foto, formulir, petugas + 10 petugas dengan kertas kerja terbanyak (`rekapPetugas`); `integrasiNib` = `{ data, peta }` bila ada formulir berpertanyaan Bidang Tanah BPN atau NOP dari peta, atau `null` |
| `GET`  | `/health`          | Health check (dipakai Railway)                                                    |
| `GET`  | `/konfigurasi`     | Batas aplikasi: `petugasMaks`, `fotoMaksPerPertanyaan`, `uploadMaksMb`, `lapisanMaksMb`, `cekNop`, `lokasi` (titik kantor & batas akurasi), `googleMapsKey` |
| `POST` | `/tautan-peta`     | `{ teks }` → `{ lat, lon }` dari koordinat / tautan Google Maps; tautan `maps.app.goo.gl` diikuti pengalihannya (hanya ke host Google). Dibatasi 60 per 10 menit per IP |
| `GET`  | `/wilayah`         | Kecamatan & kelurahan Kota Banjarbaru                                             |

### Cadangan (khusus admin)

| Method | Endpoint             | Keterangan                                                                 |
| ------ | -------------------- | -------------------------------------------------------------------------- |
| `GET`  | `/cadangan`          | `{ database: { tersedia, ukuran }, foto: [{ bulan, jumlah, ukuran }] }`     |
| `POST` | `/cadangan/tiket`    | `{ jenis: "database" }` atau `{ jenis: "foto", bulan: "2026-10" }` → `{ tiket }`, sekali pakai, 2 menit. **400** bulan tidak sah · **404** tidak ada foto bulan itu · **503** mysqldump tidak ada |
| `GET`  | `/cadangan/unduh`    | `?tiket=` → `.sql.gz` / `.tar`. Tanpa login (tiketnya izinnya). **410** tiket sudah dipakai / kedaluwarsa |

### Ekspor per wilayah, per petugas, seluruh data & laporan SPJ (khusus admin)

`kecamatan` dan `kelurahan` berisi kode SISMIOP dari `GET /wilayah`; `kelurahan` kosong = seluruh
kecamatan. Kode yang tidak dikenal → **400**.

| Method | Endpoint                   | Keterangan                                                          |
| ------ | -------------------------- | ------------------------------------------------------------------- |
| `GET`  | `/ekspor/wilayah/ringkas`  | `?kecamatan=&kelurahan=` → `{ kertasKerja, data, formulir: [{ id, judul, jumlah }], tanpaWilayah }` |
| `GET`  | `/ekspor/wilayah`          | `?kecamatan=&kelurahan=&formulir=` → CSV; `formulir` kosong = semua formulir |
| `GET`  | `/ekspor/wilayah/xlsx`     | Idem, Excel (.xlsx)                                                 |
| `GET`  | `/ekspor/petugas/ringkas`  | `?petugas=<id>[,<id>…]` (maks. 50) → `{ kertasKerja, kertasKerjaBerdata, data, formulir: [{ id, judul, jumlah }] }`; petugas tidak dikenal → **404** |
| `GET`  | `/ekspor/petugas`          | `?petugas=<id>[,<id>…]&formulir=` → CSV data di kertas kerja yang timnya memuat salah satu petugas itu |
| `GET`  | `/ekspor/petugas/xlsx`     | Idem, Excel (.xlsx)                                                 |
| `GET`  | `/ekspor/semua`            | CSV seluruh data semua formulir dari semua kertas kerja, satu baris per kertas kerja |
| `GET`  | `/ekspor/semua/xlsx`       | Idem, Excel (.xlsx)                                                 |
| `GET`  | `/ekspor/spj/ringkas`      | `?kecamatan=&kelurahan=&rw=&rt=` (semua boleh kosong, bertingkat) → `{ kertasKerja, tanpaWilayah, dariPeta, tanpaData, rw: [{ nilai, jumlah }], rt: [{ nilai, jumlah }], tanpaRtRw }`; pilihan tidak sah → **400** |
| `GET`  | `/ekspor/spj`              | CSV laporan SPJ mentah: satu baris per kertas kerja berisi data, urut nomor |
| `GET`  | `/ekspor/spj/xlsx`         | Idem, Excel (.xlsx)                                                 |
| `GET`  | `/ekspor/spj/wilayah`      | `?kecamatan=&kelurahan=&rw=&rt=` → CSV laporan SPJ urut kecamatan > kelurahan > RW > RT, dipersempit ke pilihan itu |
| `GET`  | `/ekspor/spj/formulir`     | CSV laporan SPJ mentah dengan seluruh isian formulir di kanannya (`/xlsx` untuk Excel) |
| `GET`  | `/ekspor/spj/wilayah/xlsx` | Idem, Excel (.xlsx)                                                 |
| `GET`  | `/ekspor/epbb/ringkas`     | `?kecamatan=&kelurahan=` (kelurahan wajib) → `{ objek, tanpaNop, nopGanda, perluUpdate, sama }` |
| `GET`  | `/ekspor/epbb/pdf`         | Daftar PBB satu kelurahan untuk input EPBB: satu baris per data formulir PBB (yang punya pertanyaan NOP), kolom tetap gaya SPOP, urut NOP; PDF A4 mendatar untuk dicetak, dengan kolom *Input* untuk dicentang |
| `GET`  | `/ekspor/epbb/xlsx`        | Idem, Excel dengan judul, kolom, dan susunan yang sama dengan PDF. Keduanya menerima `&berubah=1`: hanya yang perlu diupdate |

**Daftar PBB untuk input EPBB** (`server/src/eksporEpbb.js`, panel paling atas di halaman Ekspor).
Kolomnya dikenali dari tipe pertanyaan, **Isi dari EPBB**, lalu labelnya: NOP; nama (`nama_wp` /
label "Nama …"); NIK, NPWP, telepon; status wajib pajak (pilihan berlabel "Status Wajib Pajak" / "Status Kepemilikan"); alamat WP (`letak_sp` / label "Alamat …"); letak objek
(`letak_op` / label "Alamat/Letak … Objek"); wilayah & RT/RW objek atau subjek (aturan
`pertanyaanObjek`); luas (tipe Luas, atau angka berlabel "Luas tanah/bumi" & "Luas bangunan"). Data
wajib pajak yang tidak ada di formulir PBB diambil dari formulir lain di kertas kerja yang sama
(mis. Identitas Wajib Pajak); nomor telepon juga dikenali dari pertanyaan teks berlabel "Telepon" / "HP" / "WA". Data objek hanya dari formulir PBB itu. PDF dan Excel-nya sama (satu daftar kolom `KOLOM`): judul,
kelurahan / kecamatan / jumlah objek / tanggal cetak, lalu kolom yang dikelompokkan jadi
**SUBJEK PAJAK** (nama, NIK / NPWP, status, telepon, alamat, RT/RW) dan **OBJEK PAJAK** (letak, RT/RW, luas),
ditutup nomor kertas kerja dan kolom *Input*. Di Excel luas berupa angka (NOP, NIK, RT/RW tetap teks),
teks terbungkus di tempat yang sama dengan PDF, dan siap cetak A4 mendatar dengan judul tabel berulang.

Status EPBB (penentu unduhan *yang berubah saja*) membandingkan isian bersumber **Isi dari EPBB** di formulir PBB lewat penanda
`jawaban.dari_epbb` (masih persis hasil *Isi ke Formulir*):

| Status | Artinya | Ikut "yang berubah saja" |
| ------ | ------- | ------------------------ |
| Sama dengan EPBB | Semua isian bersumber EPBB masih bertanda *Data EPBB* | Tidak |
| Berubah | Ada isian bersumber EPBB yang diubah / ditambah petugas | Ya |
| Belum dibandingkan | Tidak satu pun isian diisi otomatis dari EPBB, jadi tidak bisa dipastikan sama | Ya |
| Objek baru | Belum ada NOP | Ya |

Isian tanpa sumber EPBB (NIK, telepon, luas yang tidak diatur *Isi dari EPBB*) dan *Status bayar*
tidak ikut dibandingkan.

Setiap ekspor di atas kecuali laporan SPJ (dan ekspor per kertas kerja & per formulir) juga tersedia sebagai
`…/geojson` dan `…/kml` dengan query yang sama: satu titik per baris berkoordinat, header
`X-Jumlah-Titik` & `X-Tanpa-Titik`, **400** bila tidak ada satu titik pun.

### Lapisan peta

| Method   | Endpoint       | Keterangan                                                                      |
| -------- | -------------- | ------------------------------------------------------------------------------- |
| `GET`    | `/lapisan`     | `[{ id, nama, warna, tampil, jumlahFitur, ukuran, versi, dibuatOleh, createdAt }]` tanpa isinya |
| `GET`    | `/lapisan/:id` | GeoJSON FeatureCollection (gzip, `ETag` → **304**)                              |
| `POST`   | `/lapisan`     | 🔒 Multipart `berkas` (+ `nama`, `warna` `#RRGGBB`, `tampil`) → lapisan + `dilewati`. **400** CRS bukan EPSG:4326, berkas / isi terlalu besar, tanpa fitur |
| `PUT`    | `/lapisan/:id` | 🔒 `{ nama?, warna?, tampil? }`                                                  |
| `DELETE` | `/lapisan/:id` | 🔒 Hapus                                                                        |

Kedua `GET` dibatasi 600 permintaan per 10 menit per IP.

### Persil BPN

| Method | Endpoint | Keterangan |
| ------ | -------- | ---------- |
| `GET`  | `/persil` | `{ jumlah, versi, wilayah: [{ kunci, kodeWilayah, kecamatan, kelurahan, jumlah, diimpor, oleh }], sel: [[i, j]] }` - `sel` = sel ringkas berisi bidang, diunduh browser di belakang |
| `GET`  | `/persil/petak/:i/:j?v=<versi>` | Bidang di petak ±550 m itu, ringkas: `{ kecamatan: [nama], bidang: [[id, indeks kecamatan, poligon-poligon]] }` (`i` = bujur, `j` = lintang, `floor(derajat / 0.005)`); boleh disimpan browser seminggu karena alamatnya memuat versi. 6.000 per 10 menit per IP |
| `GET`  | `/persil/ringkas/:i/:j?v=<versi>` | Isi ringkas sel ±2,2 km (zoom 13–16, `floor(derajat / 0.02)`): `{ kecamatan, asal, bidang: [indeks kecamatan, n, dx, dy, ...], besar: [[id, indeks kecamatan, [x, y, dx, dy, ...]]] }`, satuan 1e-5°. Disimpan browser seminggu dan di memori server; 6.000 per 10 menit per IP |
| `GET`  | `/persil/titik?lat=&lon=[&bentuk=1]` | `{ ada, persil }`: bidang tempat titik itu berada (yang terkecil bila bertumpuk), atau `null`. `bentuk=1` menambah `batas` dan `fitur` GeoJSON (bidang yang diketuk di peta) |
| `GET`  | `/persil/cari?q=` | Bidang ber-NIB itu (maks. 20) + `batas` dan `fitur` GeoJSON. NIB 5 digit (dengan / tanpa nol depan) atau lengkap 13 digit; tanda baca diabaikan |
| `POST` | `/persil/impor` | 🔒 Mulai impor → `{ token, kirimMaks }`; sisa impor tak selesai > 6 jam dibuang |
| `POST` | `/persil/impor/:token` | 🔒 `{ sumber, fitur: [...] }` (≤ 3.000 bidang, < 2 MB) → `{ diterima, ditolak: { alasan: jumlah } }` |
| `POST` | `/persil/impor/:token/selesai` | 🔒 Tampilkan hasil impor, menggantikan kelurahan yang sama, dalam satu transaksi → `{ jumlah, diganti, wilayah }` |
| `DELETE` | `/persil/impor/:token` | 🔒 Batalkan impor yang belum selesai |
| `POST` | `/persil/hapus` | 🔒 `{ kunci: [...] }` atau `{ semua: true }` → `{ dihapus }` |

`/persil`, `/persil/titik`, dan `/persil/cari` dibatasi 1.200 per 10 menit per IP. Bidang dari
`/persil/titik?bentuk=1` dan `/persil/cari` membawa `kunci` (`kode|nib`) dan
`fitur.properties.nop`: isi tab NOP bidang itu (sama dengan `GET /integrasi/nop-bidang`).
Isi ringkas membawa `id`: id bidang tiap cincin di `bidang`, sebagai selisih berurutan (browser
memintanya dengan `&f=2` supaya isi bentuk lama di cache tidak terpakai).

### Integrasi NIB-NOP

| Method | Endpoint | Keterangan |
| ------ | -------- | ---------- |
| `GET`  | `/integrasi?pola=&cari=&mulai=` | `{ pola: { kunci: label }, ringkas: { formulir, data, peta, pola, bidang, bidangDiPeta, bidangCocok, nop }, cakupan: [{ kunci, kecamatan, kelurahan, bidangBpn, tersensus }], data: { baris, total, mulai, lebih } }` - 50 baris per halaman. Baris `jenis: "sensus"` (satu per data) atau `jenis: "peta"` (NOP dari peta yang belum ada di data sensus) |
| `GET`  | `/integrasi/bidang` | Status bidang untuk Peta Sensus: `{ cocok: [id], tinjau: [id], tanpa_nop: [id] }`, id persil sebagai selisih berurutan. `?lapisan=terpadu`: lapisan Terintegrasi `{ padan, tinjau, pecah, tanpa_nop }` |
| `GET`  | `/integrasi/cek?kunci=&kecuali=` | `kunci` = daftar kunci bidang (kode wilayah, garis tegak, NIB) dipisah koma, `kecuali` = id data yang sedang dibuka. Data lain dan NOP dari peta di bidang itu: `{ [kunci]: [{ sumber: "sensus", entriId, kkId, nomor, nop, judul } \| { sumber: "peta", nop, oleh }] }` (peringatan di layar isi data) |
| `GET`  | `/integrasi/nop-bidang?kunci=&kecuali=` | Isi tab NOP satu bidang (`kecuali` = id data yang sedang dibuka di formulir, tidak disebut sebagai data sensus): `{ nop: [{ nop, sensus: [{ entriId, kkId, nomor, judul }], peta: [{ id, keterangan, oleh, waktu, bisaHapus }], bidangLain }], tanpaNop: [...], padan: { status, nop, alasan, berlaku, keputusan: { hasil, nopUtama, rincian, catatan, oleh, waktu } \| null } \| null }` |
| `POST` | `/integrasi/nop-bidang` | Petugas / admin yang login: `{ kunci, nop, keterangan, kecuali? }` → **201** isi tab NOP terbaru. **400** NOP / bidang / keterangan tidak sah · **401** belum login · **403** pejabat · **404** bidang tidak ada di peta BPN aktif · **409** pasangan sudah ada |
| `DELETE` | `/integrasi/nop-bidang/:id?kecuali=` | Admin, atau petugas yang menambahkannya → isi tab NOP terbaru. **403** bukan miliknya · **404** sudah dihapus |
| `GET`  | `/integrasi/padanan?mulai=` | Antrean pemadanan: `{ ringkas: { padan, tinjau, pecah, tanpa_nop }, alasan, data: { baris: [{ kunci, nib, nop, alasan, luas, tipeHak, kelurahan, kecamatan, diPeta }], total, mulai, lebih } }` |
| `PUT`  | `/integrasi/padanan` | Petugas / admin: `{ kunci, rincian: [{ nop, tindak, luasPbb, luasBeda }], catatan, kecuali? }` → isi tab NOP terbaru. `rincian` harus menyebut setiap NOP yang sekarang tercatat di bidang itu. **400** tidak lengkap / tidak sah · **401** belum login · **403** pejabat |
| `DELETE` | `/integrasi/padanan?kunci=&kecuali=` | Petugas / admin: batalkan padanan bidang itu → isi tab NOP terbaru |
| `GET`  | `/integrasi/unduh-tindak-lanjut` | 🔒 Tindak lanjut hasil pemadanan (.xlsx) |
| `GET`  | `/integrasi/unduh?pola=&cari=` | 🔒 Daftar kerja (.xlsx) |
| `GET`  | `/integrasi/unduh-pasangan` | 🔒 Pasangan NIB-NOP kedua sumber (.xlsx) |
| `GET`  | `/integrasi/unduh-geojson` | 🔒 Lapisan NOP PBB dan Terintegrasi (`application/geo+json`, EPSG:4326) |

Laporan dan status bidang disusun dari seluruh data lalu disimpan di memori sampai ada data yang
berubah (paling lama 60 detik); dibatasi 1.200 per 10 menit per IP.

### Cek NOP

| Method | Endpoint     | Keterangan                                                                                          |
| ------ | ------------ | --------------------------------------------------------------------------------------------------- |
| `GET`  | `/nop/:nop`  | `{ nop, namaWp, letakSp, letakOp, rinciOp, luasTanah, luasBangunan, belumBayar: ["2023"] }` · `404` tidak terdaftar · `429` terlalu sering · `502` EPBB bermasalah · `503` belum dikonfigurasi |
| `GET`  | `/nop/cari`  | `?nama=&nik=&letak=&mulai=` → `{ hasil: [{ nop, namaWp, jalanOp, rt, rw, kelurahan, kecamatan, luasTanah, luasBangunan }], lebih, dibatasi }` (50 per halaman, maks. 500) · `400` kata kunci kurang / lewat 500 · `429` terlalu sering · `502` EPBB bermasalah / belum diperbarui · `503` belum dikonfigurasi |

### Bentuk error

Semua error berupa JSON `{ "error": "pesan" }` plus detail bila ada (`errors` pada 422,
`terpakai` pada 409). Status: `400` input tidak valid · `401` perlu login admin · `404` tidak
ditemukan · `409` data masih dipakai · `422` validasi gagal.

### Ekspor CSV & Excel

Keduanya disusun di `server/src/ekspor.js` dengan isi yang sama; GeoJSON / KML untuk aplikasi peta
memakai tabel yang sama ([Ekspor ke QGIS / ArcGIS](#ekspor-ke-qgis--arcgis-geojson--kml)). Tersedia enam cakupan:

| Cakupan | Tombol | Nama berkas |
| --- | --- | --- |
| Satu kertas kerja, semua formulir | **Ekspor Excel / CSV** di halaman kertas kerja (atau daftar kertas kerja) | `kertas-kerja-00012.xlsx` |
| Satu kertas kerja, satu formulir | **Excel / CSV** di judul grup formulir pada *Data terkumpul* | `kertas-kerja-00012-identitas-wajib-pajak.xlsx` |
| Satu formulir, semua kertas kerja | **Excel / CSV** di baris formulir pada Bank Formulir (bila sudah ada data) | `formulir-identitas-wajib-pajak.xlsx` |
| Seluruh data: semua formulir, semua kertas kerja | Halaman **Ekspor** → *Per formulir* → *Semua formulir* | `semua-data.xlsx` |
| Satu kecamatan / kelurahan objek pajak, semua formulir atau satu formulir | Halaman **Ekspor** saja | `wilayah-cempaka-palam.xlsx`, `wilayah-cempaka-palam-pbb-p2.xlsx` |
| Satu atau beberapa petugas (kertas kerja yang timnya memuat salah satunya), semua formulir atau satu formulir | Halaman **Ekspor** saja | `petugas-surya-arisandi.xlsx`, `petugas-surya-arisandi-dan-2-lainnya-pbb-p2.xlsx` |

Semua cakupan tersedia di halaman **Ekspor** (`/ekspor`, `EksporPage.jsx`, menu tersendiri
di sidebar & bilah tab HP): pilih kertas kerja lalu *Semua formulir* atau satu formulir, pilih
formulir untuk seluruh kertas kerja (*Semua formulir* = seluruh data), pilih kecamatan, kelurahan
(*Semua kelurahan* = seluruh kecamatan), dan formulir, atau pilih petugas dan formulir, kemudian
**Unduh Excel** / **Unduh CSV** (atau **GeoJSON** / **KML**). Selama berkas disiapkan, semua tombolnya
terkunci (*Menyiapkan...*).

**Seluruh data** sama dengan menggabungkan ekspor *Semua formulir* setiap kertas kerja, urut nomor
kertas kerja. Kertas kerja yang belum berisi data tidak punya baris; layar ekspor menyebut jumlahnya.

**Semua ekspor memberi hasil yang sama untuk data yang sama.** Semuanya lewat satu fungsi,
`susunTabel` di `server/src/ekspor.js`, yang menetapkan urutan (nomor kertas kerja → urutan formulir
di bank → waktu input → id) dan *No. data*. *No. data* dihitung dari seluruh data kertas kerja sebelum
disaring wilayah: data ke-2 sebuah kertas kerja tetap bernomor 2 di ekspor kelurahan mana pun, sama
dengan di ekspor per kertas kerja dan per formulir.

**Per petugas** memuat semua data di kertas kerja yang timnya memuat petugas itu - patokan yang sama
dengan angka *data · kertas kerja* di menu Petugas, jadi jumlahnya bisa dicocokkan. Bisa beberapa
petugas sekaligus: kertas kerja yang timnya memuat salah satu dari mereka, masing-masing sekali saja
(memilih anggota satu tim tidak membuat datanya dobel). Kolom *Diisi oleh*
tidak dipakai karena baru tercatat sejak ada login petugas. Kertas kerja yang belum berisi data tidak
punya baris; layar ekspor menyebut jumlahnya.

**Per kecamatan / kelurahan** (`server/src/eksporWilayah.js`) berpatokan pada letak **objek** pajak,
bukan alamat KTP wajib pajak. Yang dihitung sebagai wilayah objek: pertanyaan *Kecamatan &
Kelurahan* bersumber EPBB *wilayah objek*, berlabel "objek", atau berlabel netral; yang labelnya
menyebut subjek / wajib pajak / KTP / domisili / pemilik tidak. Satu kertas kerja = satu objek, jadi
data tanpa pertanyaan wilayah objek (mis. Identitas Wajib Pajak) ikut bila kertas kerjanya punya data
yang objeknya di wilayah itu; data yang objeknya sendiri di kelurahan lain tidak ikut. Sebelum
mengunduh, layar menampilkan jumlah kertas kerja & data, serta berapa kertas kerja berisi data yang
belum punya wilayah objek (tidak masuk ekspor wilayah mana pun).

**Petugas & tim per kelurahan** (`server/src/eksporTim.js`, `GET /api/ekspor/tim/pdf`) - PDF A4
tegak sederhana untuk dicetak: per kelurahan, satu baris per tim berisi nama anggotanya dipisah koma
(penanggung jawab dulu), mis. "Kelurahan Loktabat Utara - 1. Surya, Recky, Piya, Syahrian".
Kelurahan tanpa tim tidak dicantumkan. Sumbernya baris laporan SPJ, jadi kelurahannya = letak
objek pajak dari isian atau dari peta BPN. Tim = susunan anggota yang sama persis; petugas yang ikut
beberapa tim tercantum di tiap tim. Bisa dipersempit ke satu kecamatan / kelurahan; tanpa pilihan,
tim yang kelurahannya belum diketahui dicantumkan di bagian akhir.

**Laporan SPJ** (`server/src/eksporSpj.js`) punya susunan sendiri, tanpa isian formulir: satu baris
per kertas kerja yang sudah berisi data, dengan kolom `Tanggal Sensus`, `Nomor Kertas Kerja`,
`Status`, `Nama Petugas 1` … `Nama Petugas n` (satu kolom per anggota tim, penanggung jawab dulu;
sebanyak tim terbesar di laporan itu), `Kecamatan`, `Kelurahan`, `RW`, `RT`, `Sumber RT/RW`
(`Isian`, `Perkiraan (...)`, atau `Tidak ada`). *Tanggal Sensus* =
tanggal data pertama kertas kerja itu disimpan (zona waktu aplikasi), tersimpan sebagai tanggal Excel
sehingga bisa difilter per bulan / hari. Wilayah dan RT/RW diambil dari pertanyaan wilayah & RT-RW
objek (aturan yang sama dengan ekspor per wilayah; yang bersumber EPBB *subjek pajak* atau berlabel
wajib pajak tidak dipakai) pada data pertama yang mengisinya - kertas kerja yang berisi objek di
beberapa RT tetap satu baris, supaya jumlah baris = jumlah kertas kerja. Dua format, kolomnya sama:
**mentah** (semua kertas kerja berisi data, urut nomor) dan **per wilayah** (urut kecamatan >
kelurahan > RW > RT > tanggal > nomor; bisa dipersempit ke satu kecamatan, kelurahan, RW, lalu RT -
pilihan RW / RT yang ditawarkan hanya yang ada datanya). Tanpa pilihan kecamatan, kertas kerja yang
belum punya wilayah objek ditaruh di akhir dengan kolom wilayah kosong. Format ketiga, **dengan seluruh
isian formulir**, adalah laporan mentah ditambah kolom `Baris ke-` dan kolom semua formulir (sama
dengan ekspor "Seluruh data", tanpa kolom identitas kertas kerjanya). Kertas kerja yang punya lebih
dari satu data untuk formulir yang sama mendapat lebih dari satu baris, dengan kolom SPJ diulang;
saring `Baris ke-` = 1 untuk menghitung kertas kerja.

Kertas kerja **tanpa isian wilayah objek** (mis. PBJT, yang formulirnya tidak menanyakan letak objek)
mendapat kecamatan & kelurahan dari **peta BPN** (Persil BPN), bukan dari Google: bidang tempat titik
koordinatnya jatuh, lalu namanya dicocokkan ke kode SISMIOP sehingga saringan per wilayah tetap
berlaku. Titiknya koordinat objek (pertanyaan Lokasi) data pertama yang mengisinya, atau bila tidak ada,
GPS perangkat saat data pertama disimpan; titik yang terekam di kantor atau akurasinya lebih buruk
dari 100 m dilewati. Titik di jalan / sungai memakai bidang terdekat paling jauh 50 m
(`pencariWilayahPersil` di `server/src/persil.js`; hasilnya disimpan di memori sampai persil
berubah). RT/RW tidak ada di peta BPN, jadi tetap dari isian petugas, diperkirakan (di bawah), atau
kosong. Layar ekspor menyebut berapa kertas kerja yang wilayahnya diambil dari peta.

**Perkiraan RT/RW** (mati kecuali `SPJ_PERKIRAAN_RTRW=1` di `.env`): petugas turun ke lapangan per
hari dan biasanya bertahan di satu lingkungan, jadi kertas kerja yang RT maupun RW-nya kosong mengambil
RT/RW kertas kerja lain dengan **tanggal sensus sama, tim beririsan (ada petugas yang sama), dan
kelurahan sama**, termasuk kelurahan yang didapat dari peta BPN. Acuannya hanya isian petugas, bukan perkiraan lain,
supaya tebakan tidak berantai. Aturannya berurutan: semua kandidat sepakat RW & RT → dipakai; bila
berbeda, kandidat dengan titik koordinat terdekat asal ≤ 300 m (tanpa titik: jam simpan terdekat asal
≤ 60 menit); bila tidak ada yang cukup dekat tetapi RW-nya sama semua → RW saja; selain itu tetap
kosong. Kolom `Sumber RT/RW` menyebut kertas kerja acuannya, mis. `Perkiraan (dari KK 00012, tim &
tanggal sama)`. Sebelum menyalakannya, ukur ketepatannya terhadap data sungguhan (baca-saja):

```bash
node server/scripts/uji-perkiraan-rtrw.js
```

Skrip itu menganggap kosong setiap RT/RW isian petugas, menebaknya dari kertas kerja lain, lalu
membandingkan dengan isian aslinya: jumlah tertebak, RW tepat, dan RT tepat per aturan dan per jumlah
kandidat, contoh tebakan yang meleset, serta berapa kertas kerja kosong yang akan terisi.

Semua ekspor diurutkan menurut nomor kertas kerja; kolom `Nomor`, `Status`, lalu sepasang
`Nama Petugas n` & `NIP Petugas n` per anggota tim (penanggung jawab dulu; sebanyak tim terbesar di
berkas itu, tim yang lebih kecil dibiarkan kosong) mengikuti kertas kerja masing-masing baris. Kolom
pertanyaan berjudul `Judul formulir - Label` (pertanyaan NIK / NPWP, lokasi, wilayah, luas, dan RT &
RW dipecah jadi beberapa kolom - RT & RW subjek maupun objek menjadi `… (RT)` dan `… (RW)`); pertanyaan foto berisi tautan lengkap ke fotonya. Bentuk barisnya ada dua:

- **Semua formulir → satu baris per kertas kerja** (`susunEksporPerKk`). Tiap formulir mendapat satu
  blok kolom berdampingan: pertanyaannya, lalu `Kelengkapan berkas`, `Catatan kekurangan berkas`,
  `Waktu input`, dan `Diisi oleh` formulir itu. Jadi Identitas Wajib Pajak dan PBB-P2 sebuah kertas
  kerja berada di baris yang sama. Bila sebuah kertas kerja punya lebih dari satu data untuk formulir
  yang sama, kertas kerja itu mendapat baris sebanyak data terbanyaknya (data ke-n di baris ke-n),
  dan formulir yang datanya hanya satu diulang di setiap barisnya supaya tiap baris tetap lengkap
  saat disaring.
- **Satu formulir → satu baris per data** (`susunEkspor`). Kolom: `Nomor`, `Status`, kolom
  petugas, `Formulir`, `No. data`, `Waktu input`, `Diisi oleh`, `Kelengkapan berkas` (`Lengkap` /
  `Tidak lengkap`), `Catatan kekurangan berkas`, lalu kolom pertanyaannya.

- **CSV** diawali **BOM UTF-8** agar rapi saat dibuka di Excel.
- **Excel (.xlsx)** memakai `exceljs`: baris judul tebal dan dibekukan, filter otomatis, lebar kolom
  menyesuaikan isi. Jawaban angka tersimpan sebagai angka (bisa dijumlah); NIK, NPWP, dan NOP tetap
  teks supaya tidak berubah menjadi `3,17E+15`. Pada ekspor yang memuat beberapa formulir (satu baris
  per kertas kerja, termasuk laporan SPJ dengan seluruh isian formulir), kolom tiap formulir diberi
  warna sendiri - judul kolom lebih tua, selnya lebih muda - dengan garis tebal di batas antarformulir.
- **Hemat memori.** Server di-restart PM2 bila memakai lebih dari 512 MB
  (`deploy/ecosystem.config.js`), sementara ekspor seluruh data berisi ribuan baris × ratusan kolom.
  Karena itu data ekspor besar dimuat bertahap per 1.000 entri (`server/src/muatEkspor.js`), Excel
  ditulis baris demi baris (`WorkbookWriter`), dan formatter tanggal/angka dipakai ulang
  (`server/src/format.js`). Pada data uji seukuran produksi (±10.600 data), puncak memori ekspor
  seluruh data ke Excel turun dari ±1,2 GB menjadi ±330 MB, dan ekspor PBB-P2 ke Excel dari ±645 MB
  menjadi ±240 MB.
- **Sel CSV yang akan dibaca sebagai rumus dilucuti.** Isi data diketik petugas
  lewat endpoint yang terbuka, sementara yang membuka berkas hasil ekspor adalah
  admin — tanpa penjagaan ini, isian seperti `=HYPERLINK("http://…")` akan
  dieksekusi Excel saat berkasnya dibuka. Sel yang diawali `=`, `+`, `-`, `@`,
  TAB, atau CR diberi apostrof di depan; angka negatif dikecualikan supaya
  kolomnya tetap bisa dijumlah. Berkas `.xlsx` tidak terpengaruh karena ExcelJS
  menulis teks sebagai teks, bukan rumus.

---

## Deploy ke server kantor

Aplikasi dipindahkan dari Railway ke server kantor (aaPanel, satu server dengan SIP dan EPBB)
agar data wajib pajak tersimpan di Indonesia. Berkas pendukungnya ada di [`deploy/`](deploy/):

| Berkas                                                    | Fungsi                                                   |
| --------------------------------------------------------- | -------------------------------------------------------- |
| [`deploy/pasang.sh`](deploy/pasang.sh)                     | Pemasangan pertama sekali jalan: `.env`, build, database, PM2 |
| [`deploy/buat-database.sh`](deploy/buat-database.sh)       | Membuat database, user, dan tabel dari nol; menulis `DATABASE_URL` |
| [`deploy/ecosystem.config.js`](deploy/ecosystem.config.js) | Cara PM2 menjalankan proses aplikasi                      |
| [`deploy/mulai.js`](deploy/mulai.js)                       | Titik masuk PM2: kembalikan kode ke versi Git, lalu jalankan server |
| [`deploy/jaga-kode.js`](deploy/jaga-kode.js)               | Simpan suntingan langsung di server sebagai patch, lalu kembalikan kode ke versi Git |
| [`deploy/perbarui.sh`](deploy/perbarui.sh)               | Pembaruan: pull → install → migrasi → build → reload      |
| [`server/scripts/tarik-foto.js`](server/scripts/tarik-foto.js) | Menyalin foto dari server lama lewat `/api/foto/:id`   |

Panduan langkah demi langkah, termasuk pemindahan data dan hari pindah:
[docs/migrasi-server-kantor.md](docs/migrasi-server-kantor.md).

### Cadangan manual (diunduh dari aplikasi)

Cadangan terjadwal di server ikut hilang bila servernya yang rusak. Karena itu admin bisa
mengunduh salinan dari halaman **Ekspor → Cadangan data** untuk disimpan di harddisk / flashdisk
kantor (`server/src/cadangan.js`, `server/src/routes/cadangan.js`):

| Berkas | Isi | Kapan diunduh |
| --- | --- | --- |
| `sensus-pajak-database-2026-10-27_1430.sql.gz` | `mysqldump` seluruh database (kertas kerja, data, petugas, akun, pengaturan) | Rutin, mis. setiap hari |
| `sensus-pajak-foto-2026-10.tar` | Folder `uploads/2026/10` (foto dikelompokkan per bulan unggah) | Bulan yang sudah lewat cukup sekali; bulan berjalan berkala |

- Dibuat dengan `mysqldump --single-transaction`: salinannya konsisten tanpa mengunci tabel, jadi
  petugas tetap bisa menyimpan selama cadangan dibuat. Password database diberikan lewat berkas opsi
  sementara (izin 600) yang dihapus begitu mysqldump selesai, bukan lewat argumen.
- `mysqldump` dicari di `MYSQLDUMP_PATH`, `/www/server/mysql/bin`, `/usr/bin`, `/usr/local/bin`,
  lalu `PATH`. Bila tidak ketemu, tombol *Unduh database* nonaktif dengan keterangannya.
- Unduhan dialirkan langsung ke disk lewat tautan biasa (berkas foto bisa berukuran GB). Karena
  tautan biasa tidak membawa token, admin lebih dulu meminta **tiket sekali pakai** (berlaku 2 menit);
  `/api/cadangan/unduh` hanya menerima tiket itu. Setiap unduhan dicatat di log PM2 beserta username
  admin-nya.
- **`.env` tidak ikut** (JWT, password database, kunci API). Simpan salinannya terpisah.
- Berkasnya berisi seluruh data pribadi wajib pajak dan hash password akun: simpan di tempat aman.

**Memulihkan** (di server, folder aplikasi `/www/wwwroot/sensus-pajak`):

```bash
pm2 stop sensus-pajak
# 1. Database dulu - pakai cadangan database TERBARU. Nama database & user sesuai DATABASE_URL di .env.
gunzip -c sensus-pajak-database-2026-10-27_1430.sql.gz | mysql -u USER -p NAMA_DATABASE
# 2. Foto, ulangi untuk setiap berkas bulan:
tar -xf sensus-pajak-foto-2026-10.tar -C /www/wwwroot/sensus-pajak/uploads
# 3. Nyalakan lagi
pm2 start sensus-pajak
```

Urutannya penting: aplikasi menghapus berkas foto yang tidak tercatat di database saat menyala
(`sapuFotoYatim`), jadi database harus pulih **sebelum** aplikasi dinyalakan. Foto yang diunggah
setelah cadangan database dibuat tidak punya catatan, sehingga ikut terhapus sebagai foto yatim.

---

## Deploy ke Railway

### 1. Project, database, service

1. Buat project di [Railway](https://railway.app) → **+ New → Database → MySQL**.
2. **+ New → GitHub Repo**, pilih repo ini. Railway memakai `railway.json` + `nixpacks.toml`:
   build `npm run build`, start `npx prisma migrate deploy && node server/index.js`,
   healthcheck `/api/health`.

### 2. Volume untuk foto (wajib)

Service aplikasi → **Settings → Volumes → New Volume**, mount path **`/app/uploads`**.

> Tanpa volume, **seluruh foto hilang setiap deploy ulang atau restart**, karena filesystem
> container bersifat sementara. Data teks tetap aman di MySQL. Karena volume menempel pada satu
> instance, **jangan menaikkan replica di atas 1**.

### 3. Environment variables pada service aplikasi

```
DATABASE_URL   = mysql://${{MySQL.MYSQLUSER}}:${{MySQL.MYSQL_ROOT_PASSWORD}}@${{MySQL.MYSQLHOST}}:${{MySQL.MYSQLPORT}}/${{MySQL.MYSQLDATABASE}}
JWT_SECRET     = <string acak panjang>
ADMIN_USERNAME = admin
ADMIN_PASSWORD = <password kuat, minimal 8 karakter>
APP_URL        = https://<domain-railway-anda>
UPLOAD_DIR     = /app/uploads
NODE_ENV       = production
```

- Ganti `MySQL` pada `${{MySQL.…}}` bila nama service database berbeda.
- **Jangan** set `PORT` — Railway meng-inject sendiri.
- Biarkan `CORS_ORIGIN` kosong.
- `ADMIN_PASSWORD` yang lemah membuat server **menolak start** saat akun admin
  belum ada. Itu disengaja; isi dengan password sungguhan.

> **Satu instance saja.** Pembatas laju login & cek NOP menghitung di memori
> proses, dan pembersih foto yatim berjalan di tiap proses. Selama replica tetap
> 1 — bawaan Railway — keduanya tepat. Bila suatu saat di-scale ke beberapa
> instance, batas lajunya berlipat sebanyak instance dan penghitungnya perlu
> dipindah ke penyimpanan bersama (mis. Redis).

### 4. Deploy

Saat start: migrasi dijalankan, akun admin di-seed (bila belum ada), counter nomor disiapkan,
folder foto dibuat, dan pembersih foto yatim berjalan. Buat URL publik lewat
**Settings → Networking → Generate Domain**. HTTPS dari Railway juga membuat tombol
**Ambil foto** membuka kamera dengan lancar di HP.

`ADMIN_PASSWORD` hanya dipakai saat akun admin **belum ada**. Setelah itu:

- **Ganti password** — login admin → tombol **Akun** (kaki sidebar, atau bilah atas di HP) →
  isi password lama & baru. Kolom password punya tombol mata untuk menampilkan isian.
- **Lupa password** — reset langsung di container aplikasi (password acak dicetak sekali):

  ```
  railway ssh --service <nama-service-aplikasi> node server/scripts/reset-admin.js
  ```

  Tambahkan `[username] [passwordBaru]` untuk menentukan sendiri. Secara lokal:
  `node server/scripts/reset-admin.js`.
- **Reset kertas kerja** (periode baru, nomor mulai lagi dari 00001) — hapus semua kertas
  kerja, datanya, dan fotonya; admin, petugas, dan formulir tetap. Draf di perangkat petugas
  ikut dibuang saat aplikasinya dibuka ulang. Tanpa `--yakin` hanya menghitung:

  ```
  railway ssh --service <nama-service-aplikasi> node server/scripts/reset-kertas-kerja.js --yakin
  ```

  Panduan lengkap untuk pemula: [docs/reset-kertas-kerja.md](docs/reset-kertas-kerja.md).

### Backup

Cadangkan **database** (tab *Data* pada service MySQL, atau `mysqldump` dengan
`MYSQL_PUBLIC_URL`) **dan isi volume foto**.

---

## Pemecahan masalah

**`Environment variable not found: DATABASE_URL`** — `.env` belum ada, atau perintah Prisma
tidak dijalankan dari root repo.

**`Can't reach database server`** — MySQL belum berjalan atau kredensial salah.

**`Error validating datasource db: the URL must start with the protocol mysql://` di
Railway** — `DATABASE_URL` terkirim kosong, biasanya karena service MySQL yang dirujuk
`${{MySQL.…}}` sudah dihapus atau namanya berubah. Panduan pemulihannya:
[docs/pulihkan-database-railway.md](docs/pulihkan-database-railway.md).

**`Build frontend belum tersedia` di port 4000** — jalankan `npm run build`, atau pakai
`npm run dev` dan buka port 5173.

**`JWT_SECRET wajib diisi di produksi`** — set variabelnya.

**Foto hilang setelah deploy** — volume belum dipasang, atau `UPLOAD_DIR` tidak menunjuk ke
mount path volume.

**"Format foto tidak didukung"** — foto HEIC dari iPhone hanya bisa dikonversi otomatis di
Safari. Di browser lain, atur kamera iPhone ke *Most Compatible* (JPEG).

**Tombol "Tandai selesai" nonaktif** — kertas kerja belum berisi satu data pun.

**Nomor kertas kerja melompat** — wajar bila ada pembuatan yang gagal setelah nomor diambil;
counter tidak pernah dimundurkan demi menjaga keunikan.
