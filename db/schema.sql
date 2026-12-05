-- Skema database Pandawa Mebel (Neon / PostgreSQL)
-- Untuk database BARU: jalankan sekali di SQL Editor Neon, lalu db/seed.sql.
-- File ini sudah memuat semua tambahan (login nomor HP, album galeri, tabel media, video file),
-- jadi db/admin-phone.sql dan db/media-video.sql TIDAK perlu dijalankan lagi pada database baru.
-- (File migrasi itu hanya dipakai untuk database lama yang dibuat sebelum tambahan tersebut.)

CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- Fungsi pembaruan otomatis kolom updated_at
CREATE OR REPLACE FUNCTION set_updated_at() RETURNS trigger AS $$
BEGIN NEW.updated_at = NOW(); RETURN NEW; END;
$$ LANGUAGE plpgsql;

-- ===== Admin =====
-- Masuk dengan email ATAU nomor HP (isi salah satu atau keduanya). UNIQUE mengizinkan banyak nilai kosong.
CREATE TABLE IF NOT EXISTS admin_users (
  id            SERIAL PRIMARY KEY,
  name          TEXT,
  email         TEXT UNIQUE,
  phone         TEXT UNIQUE,              -- dinormalisasi ke format 62xxxxxxxxxx
  password_hash TEXT NOT NULL,            -- format: pbkdf2$iterasi$salt_b64$hash_b64
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ===== Kategori =====
CREATE TABLE IF NOT EXISTS categories (
  id          SERIAL PRIMARY KEY,
  name        TEXT NOT NULL,
  slug        TEXT NOT NULL UNIQUE,
  description TEXT,
  sort_order  INT NOT NULL DEFAULT 0,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ===== Produk =====
CREATE TABLE IF NOT EXISTS products (
  id          SERIAL PRIMARY KEY,
  name        TEXT NOT NULL,
  slug        TEXT NOT NULL UNIQUE,
  category_id INT REFERENCES categories(id) ON DELETE SET NULL,
  material    TEXT NOT NULL CHECK (material IN ('HPL','Aluminium','Kombinasi')),
  description TEXT,
  specs       JSONB NOT NULL DEFAULT '[]',   -- [{"label":"Tebal","value":"18 mm"}]
  price       NUMERIC(14,0),                 -- NULL = "hubungi kami"
  featured    BOOLEAN NOT NULL DEFAULT FALSE,
  published   BOOLEAN NOT NULL DEFAULT TRUE,
  -- Urut. Gambar: {"url","fileId","alt"}. Video: tambah "kind":"video" (file) atau "kind":"embed" + "provider" (link).
  images      JSONB NOT NULL DEFAULT '[]',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_products_category  ON products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_material  ON products(material);
CREATE INDEX IF NOT EXISTS idx_products_published ON products(published, featured);
CREATE INDEX IF NOT EXISTS idx_products_name_trgm ON products USING gin (name gin_trgm_ops);

-- ===== Proyek / Portofolio =====
CREATE TABLE IF NOT EXISTS projects (
  id          SERIAL PRIMARY KEY,
  title       TEXT NOT NULL,
  slug        TEXT NOT NULL UNIQUE,
  client      TEXT,
  location    TEXT,
  year        INT,
  material    TEXT NOT NULL CHECK (material IN ('HPL','Aluminium','Kombinasi')),
  description TEXT,
  images      JSONB NOT NULL DEFAULT '[]',   -- format sama dengan produk (gambar dan video)
  published   BOOLEAN NOT NULL DEFAULT TRUE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_projects_published ON projects(published, year DESC);

-- ===== Galeri (album multi-foto/video) =====
CREATE TABLE IF NOT EXISTS gallery (
  id         SERIAL PRIMARY KEY,
  title      TEXT,
  caption    TEXT,
  image_url  TEXT NOT NULL,                  -- sampul: item pertama album (diisi otomatis oleh server)
  file_id    TEXT,
  images     JSONB NOT NULL DEFAULT '[]',    -- isi album, format sama dengan produk
  sort_order INT NOT NULL DEFAULT 0,
  published  BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ===== Artikel =====
CREATE TABLE IF NOT EXISTS posts (
  id           SERIAL PRIMARY KEY,
  title        TEXT NOT NULL,
  slug         TEXT NOT NULL UNIQUE,
  excerpt      TEXT,
  content      TEXT NOT NULL DEFAULT '',     -- markdown
  cover_url    TEXT,
  cover_file_id TEXT,
  status       TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','published')),
  published_at TIMESTAMPTZ,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_posts_status ON posts(status, published_at DESC);

-- ===== Testimoni =====
CREATE TABLE IF NOT EXISTS testimonials (
  id         SERIAL PRIMARY KEY,
  name       TEXT NOT NULL,
  role       TEXT,
  content    TEXT NOT NULL,
  rating     INT NOT NULL DEFAULT 5 CHECK (rating BETWEEN 1 AND 5),
  published  BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ===== Pesan masuk (permintaan penawaran) =====
CREATE TABLE IF NOT EXISTS messages (
  id         SERIAL PRIMARY KEY,
  name       TEXT NOT NULL,
  phone      TEXT NOT NULL,
  email      TEXT,
  subject    TEXT,
  message    TEXT NOT NULL,
  status     TEXT NOT NULL DEFAULT 'baru' CHECK (status IN ('baru','dibaca','ditindaklanjuti')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_messages_status ON messages(status, created_at DESC);

-- ===== Pengaturan situs (key-value) =====
-- Termasuk primary_domain (domain utama, diatur dari menu Domain di CMS)
CREATE TABLE IF NOT EXISTS settings (
  key        TEXT PRIMARY KEY,
  value      TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ===== Media (sementara disimpan di database; disajikan di /api/media/ID) =====
-- Gambar: data_b64 berisi gambar base64. Video file: data_b64 kosong, isinya dipecah per 512 KB di media_parts.
CREATE TABLE IF NOT EXISTS media (
  id         SERIAL PRIMARY KEY,
  name       TEXT,
  mime       TEXT NOT NULL,
  data_b64   TEXT NOT NULL DEFAULT '',
  size       INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS media_parts (
  media_id integer NOT NULL REFERENCES media(id) ON DELETE CASCADE,
  idx      integer NOT NULL,
  data_b64 text    NOT NULL,
  PRIMARY KEY (media_id, idx)
);

-- ===== Rate limiting sederhana =====
CREATE TABLE IF NOT EXISTS rate_limits (
  key          TEXT PRIMARY KEY,           -- contoh: login:1.2.3.4
  count        INT NOT NULL DEFAULT 0,
  window_start TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Pasang trigger updated_at
DO $$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY['admin_users','categories','products','projects','gallery','posts','testimonials','messages']
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_%1$s_updated ON %1$s', t);
    EXECUTE format('CREATE TRIGGER trg_%1$s_updated BEFORE UPDATE ON %1$s FOR EACH ROW EXECUTE FUNCTION set_updated_at()', t);
  END LOOP;
END $$;
