# Pandawa Mebel: Website + CMS

Stack: React + Vite + Tailwind, Cloudflare Pages Functions (Hono), Neon, ImageKit.

## 1. Persiapan lokal
```bash
npm install
cp .dev.vars.example .dev.vars   # Windows PowerShell: copy .dev.vars.example .dev.vars
cp .env.example .env             # Windows PowerShell: copy .env.example .env
```
Isi `.dev.vars` dan `.env` (JANGAN di-commit; sudah ada di .gitignore).

## 2. Database Neon
1. Buat project di https://neon.tech, salin *connection string* ke `DATABASE_URL`.
2. Di **SQL Editor** Neon, jalankan isi `db/schema.sql`, lalu `db/seed.sql`.

## 3. ImageKit
Daftar di https://imagekit.io, ambil *Public Key*, *Private Key*, *URL Endpoint* (Developer options) dan isi di `.dev.vars`.

## 4. Admin pertama
```bash
npm run create-admin -- email@anda.com PasswordKuat123
```

## 5. Jalankan lokal
```bash
npm run pages:dev     # buka http://localhost:8788  (admin: /admin)
```

## 6. Push ke GitHub (repository PUBLIC)
Buat repository kosong di GitHub, lalu:
```bash
git init
git add .
git commit -m "Website Pandawa Mebel"
git branch -M main
git remote add origin https://github.com/USERNAME/pandawamebel.git
git push -u origin main
```

## 7. Deploy Cloudflare Pages
Dashboard Cloudflare → Workers & Pages → Create → Pages → Connect to Git → pilih repo.
- Project name: `pandawamebel` (domain: pandawamebel.pages.dev)
- Framework preset: Vite, Build command: `npm run build`, Output directory: `dist`

Settings → Environment variables (Production), tandai **Encrypt** untuk rahasia:
| Nama | Fungsi |
|---|---|
| `DATABASE_URL` (secret) | Koneksi Neon |
| `JWT_SECRET` (secret) | String acak ≥ 32 karakter untuk token login |
| `IMAGEKIT_PUBLIC_KEY` | Public key ImageKit |
| `IMAGEKIT_PRIVATE_KEY` (secret) | Private key ImageKit |
| `IMAGEKIT_URL_ENDPOINT` | Contoh https://ik.imagekit.io/ID_ANDA |
| `SITE_URL` | https://pandawamebel.pages.dev |

Setelah mengisi, lakukan **Retry deployment**.

## 8. Domain sendiri
Pages project → Custom domains → Set up a domain, ikuti instruksi DNS, lalu ubah `SITE_URL` dan `robots.txt`.

## Troubleshooting
- **Koneksi Neon gagal**: pastikan `?sslmode=require` ada di `DATABASE_URL`.
- **Login 401 / 500**: `JWT_SECRET` atau `DATABASE_URL` belum diisi di Cloudflare; admin belum dibuat.
- **Upload gambar gagal**: cek tiga variabel ImageKit; ukuran maksimal 5 MB.
- **404 saat refresh halaman**: pastikan `public/_redirects` dan `public/_routes.json` ikut ter-commit.
- **Origin ditolak (403)**: akses situs lewat domain yang sama dengan API.
