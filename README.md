# Pandawa Mebel: Website + CMS

Website company profile dan panel admin (CMS) untuk usaha mebel HPL & Aluminium, Desa Loireng, Sayung, Demak.

**Stack:** React + Vite + Tailwind + React Router. API: Cloudflare Pages Functions (Hono). Database: Neon PostgreSQL. Gambar dan video: sementara disimpan di Neon (ImageKit sudah disiapkan tetapi ditunda).

## Fitur singkat
- Situs publik: Beranda, Tentang, Layanan, Produk (filter + cari), Proyek, Galeri (album), Artikel, Kontak (form ke database).
- Foto dan video di semua fitur gambar: jumlah tidak dibatasi, carousel berputar tanpa ujung, layar penuh. Video bisa berupa file (MP4/WebM, maks 10 MB) atau link YouTube, TikTok, Instagram, Facebook, X, Vimeo (diputar lewat embed). Hero bisa memakai video file atau YouTube.
- CMS di `/admin`: Produk, Kategori, Proyek, Galeri, Artikel, Testimoni, Kotak Masuk, Pengaturan Situs (termasuk gaya ikon sosial), Kelola Admin (login email atau nomor HP), **Domain** (tambah/cek/hapus domain Cloudflare Pages dan pilih domain utama), Ganti Password.
- SEO: title/description/Open Graph per halaman, JSON-LD, `sitemap.xml` dan `robots.txt` dinamis (mengikuti domain utama), tag canonical.

## 1. Persiapan lokal
```bash
npm install
cp .dev.vars.example .dev.vars   # Windows PowerShell: copy .dev.vars.example .dev.vars
cp .env.example .env             # Windows PowerShell: copy .env.example .env
```
Isi `.dev.vars` dan `.env` (JANGAN di-commit; sudah ada di `.gitignore`, dan repo ini publik).

Isi minimal `.dev.vars`: `DATABASE_URL`, `JWT_SECRET`. Untuk menu **Domain** tambahkan juga `CF_API_TOKEN` dan `CF_ACCOUNT_ID` (lihat bagian 8). ImageKit tidak wajib selama gambar disimpan di Neon.

## 2. Database Neon
1. Buat project di https://neon.tech, salin *connection string* ke `DATABASE_URL` (harus memuat `?sslmode=require`).
2. Di **SQL Editor** Neon, jalankan berurutan:
   1. `db/schema.sql`: semua tabel dan kolom terbaru (sudah mencakup login nomor HP, album galeri, tabel `media`, dan potongan video `media_parts`).
   2. `db/seed.sql`: data contoh (pengaturan, kategori, produk, proyek, artikel, testimoni).
   3. Opsional: `db/seed-images.sql` dan `db/gallery-albums.sql` (ilustrasi dan album contoh).

`db/admin-phone.sql` dan `db/media-video.sql` hanya untuk database lama yang dibuat sebelum tambahan tersebut. Pada database baru tidak perlu dijalankan.

## 3. Admin pertama
```bash
npm run create-admin -- email@anda.com PasswordKuat123
```
Admin berikutnya ditambahkan dari menu **Kelola Admin** (bisa memakai nomor HP).

## 4. Jalankan lokal
```bash
npm run pages:dev     # buka http://localhost:8788  (admin: /admin)
```
Database Neon dipakai bersama oleh lokal dan produksi jika `DATABASE_URL`-nya sama.

## 5. Gambar dan video
- **Gambar:** dikompres di browser (maks 1400 px, JPEG), disimpan di tabel `media` (base64), disajikan di `/api/media/ID` dan di-cache permanen di browser.
- **Video file:** MP4 atau WebM, maks 10 MB. Diunggah per potongan 512 KB ke tabel `media_parts` dan dilayani dengan dukungan Range. Untuk video yang lebih panjang, pakai link YouTube.
- **Video link:** disimpan sebagai tautan, diputar lewat iframe embed. Hanya postingan publik yang bisa diputar.
- Menghapus gambar atau video dari daftar belum menghapus barisnya di database (data yatim, belum ada pembersihan).

## 6. Push ke GitHub (repository PUBLIC)
```bash
git init
git add .
git commit -m "Website Pandawa Mebel"
git branch -M main
git remote add origin https://github.com/USERNAME/pandawamebel.git
git push -u origin main
```
Sebelum commit, jalankan `git status` dan pastikan `.env` dan `.dev.vars` tidak ikut.

## 7. Deploy Cloudflare Pages
Dashboard Cloudflare → Workers & Pages → Create → Pages → Connect to Git → pilih repo.
- Project name: `pandawamebel` (domain: pandawamebel.pages.dev)
- Framework preset: Vite, Build command: `npm run build`, Output directory: `dist`

Settings → Variables and Secrets (Production), pilih tipe **Secret** untuk rahasia:

| Nama | Tipe | Fungsi |
|---|---|---|
| `DATABASE_URL` | Secret | Koneksi Neon |
| `JWT_SECRET` | Secret | String acak ≥ 32 karakter untuk token login |
| `CF_API_TOKEN` | Secret | Token API untuk menu Domain (izin Account → Cloudflare Pages → Edit) |
| `CF_ACCOUNT_ID` | Secret | Account ID Cloudflare (ada di URL dashboard) |
| `CF_PAGES_PROJECT` | Opsional | Nama proyek Pages, bawaan `pandawamebel` |

`SITE_URL` dan `IMAGEKIT_*` (non-rahasia) diatur di `wrangler.toml` bagian `[vars]`, dan barisnya hanya-baca di dashboard. Setelah mengubah secret, lakukan deploy ulang (push atau Retry deployment).

## 8. Domain sendiri (misalnya pandawamebel.eu.org)
Bagian yang dilakukan di luar CMS (sekali saja): daftarkan domain di nic.eu.org, lalu di Cloudflare pilih **Add a site** untuk domain itu, dan ganti nameserver di nic.eu.org dengan dua nameserver dari Cloudflare.

Setelah zone di Cloudflare aktif, semuanya dari CMS:
1. Buka **Admin → Domain**, ketik domainnya, klik **Tambah domain**.
2. Status **Menunggu** itu normal; klik **Cek ulang** setelah beberapa menit. Jika berhari-hari tidak aktif, pastikan di DNS zone ada CNAME ke `pandawamebel.pages.dev`.
3. Setelah **Aktif**, klik **Jadikan utama**. Sitemap, `robots.txt`, dan canonical langsung mengikuti, tanpa mengubah `SITE_URL` secara manual.

Membuat token: Cloudflare → profil → API Tokens → Create Token → Custom token → Start with an Account policy → pilih **Cloudflare Pages: Edit** → batasi ke akun Anda saja.

## 9. Peta folder
- `functions/api/[[route]].ts`: seluruh API (Hono). Rute khusus `/admin/...` harus didaftarkan SEBELUM rute generik `/admin/:res`.
- `functions/_lib/`: `auth`, `db`, `env`, `ratelimit`, `slug`, `validators`, `admins`, `site`.
- `functions/sitemap.xml.ts` dan `functions/robots.txt.ts`: dinamis.
- `src/`: `pages/` (situs publik), `admin/` (CMS), `components/`, `lib/` (`api` dengan cache dan prefetch, `settings`, `embed`).
- `public/`: aset statis, `_headers` (CSP ketat; sumber eksternal baru harus ditambahkan di sini), `_routes.json` (rute yang dijalankan Functions).
- `db/`: skema, data contoh, dan migrasi.
- `scripts/`: `create-admin.mjs` dan skrip patch sekali pakai (`patch-*.mjs`, boleh dihapus jika sudah terpasang).

## Troubleshooting
- **Koneksi Neon gagal / halaman lambat di kunjungan pertama:** pastikan `?sslmode=require` ada di `DATABASE_URL`. Neon versi gratis tidur setelah sekitar 5 menit sepi, sehingga permintaan pertama bisa sekitar 1 detik.
- **Login 401 / 500:** `JWT_SECRET` atau `DATABASE_URL` belum diisi di Cloudflare, atau admin belum dibuat.
- **Upload gambar gagal:** gambar maks 15 MB sebelum dikompres; setelah dikompres server menerima sekitar 1,7 MB. Video maks 10 MB, format MP4 atau WebM.
- **Video embed/hero tidak tampil di produksi:** periksa `public/_headers` (baris `frame-src` dan `media-src`), lalu hard refresh. Buka F12 → Console untuk pesan "Refused to frame".
- **Menu Domain menampilkan pesan token/izin:** `CF_API_TOKEN` atau `CF_ACCOUNT_ID` belum diisi sebagai Secret, atau token tidak memiliki izin Cloudflare Pages: Edit.
- **404 saat refresh halaman:** pastikan `public/_redirects` dan `public/_routes.json` ikut ter-commit.
- **Origin ditolak (403):** akses situs lewat domain yang sama dengan API.
- **Perubahan di admin tidak langsung terlihat:** data publik disimpan sementara di memori browser (maks 1 menit). Setelah menyimpan di admin, cache otomatis dibuang; jika tetap lama, muat ulang halaman.
