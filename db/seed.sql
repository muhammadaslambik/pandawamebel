-- Data awal contoh. Jalankan SETELAH schema.sql.
-- Gambar dikosongkan; unggah lewat panel admin (/admin).

INSERT INTO categories (name, slug, description, sort_order) VALUES
 ('Kitchen Set',        'kitchen-set',        'Dapur custom berbahan HPL dan aluminium, tahan air dan rayap.', 1),
 ('Lemari & Wardrobe',  'lemari-wardrobe',    'Lemari pakaian, lemari dinding, dan walk-in closet.', 2),
 ('Backdrop TV',        'backdrop-tv',        'Panel backdrop TV dan rak dinding minimalis.', 3),
 ('Meja Kantor',        'meja-kantor',        'Meja kerja, meja meeting, dan resepsionis.', 4),
 ('Rak & Display',      'rak-display',        'Rak toko, kafe, dan display produk.', 5),
 ('Pintu & Partisi Aluminium', 'pintu-partisi-aluminium', 'Pintu, jendela, dan partisi aluminium kaca.', 6)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO products (name, slug, category_id, material, description, specs, price, featured, published) VALUES
 ('Kitchen Set Minimalis HPL', 'kitchen-set-minimalis-hpl',
  (SELECT id FROM categories WHERE slug='kitchen-set'), 'HPL',
  'Kitchen set custom ukuran sesuai ruangan dengan finishing HPL motif kayu atau solid color. Tahan panas, mudah dibersihkan.',
  '[{"label":"Material rangka","value":"Multipleks 18 mm"},{"label":"Finishing","value":"HPL"},{"label":"Pengerjaan","value":"21-30 hari"}]',
  NULL, TRUE, TRUE),
 ('Lemari Pakaian Sliding HPL', 'lemari-pakaian-sliding-hpl',
  (SELECT id FROM categories WHERE slug='lemari-wardrobe'), 'HPL',
  'Lemari pakaian pintu sliding hemat ruang dengan interior rapi dan rel berkualitas.',
  '[{"label":"Material rangka","value":"Multipleks 18 mm"},{"label":"Pintu","value":"Sliding"},{"label":"Pengerjaan","value":"14-21 hari"}]',
  NULL, TRUE, TRUE),
 ('Backdrop TV Panel HPL', 'backdrop-tv-panel-hpl',
  (SELECT id FROM categories WHERE slug='backdrop-tv'), 'HPL',
  'Backdrop TV dengan panel dinding, rak melayang, dan lampu LED strip.',
  '[{"label":"Finishing","value":"HPL motif kayu"},{"label":"Tambahan","value":"LED strip"}]',
  NULL, TRUE, TRUE),
 ('Partisi Kaca Aluminium', 'partisi-kaca-aluminium',
  (SELECT id FROM categories WHERE slug='pintu-partisi-aluminium'), 'Aluminium',
  'Partisi ruang kantor dan toko dengan rangka aluminium dan kaca tempered.',
  '[{"label":"Rangka","value":"Aluminium 4 inci"},{"label":"Kaca","value":"Tempered 8 mm"}]',
  NULL, TRUE, TRUE),
 ('Rak Display Toko Kombinasi', 'rak-display-toko-kombinasi',
  (SELECT id FROM categories WHERE slug='rak-display'), 'Kombinasi',
  'Rak display toko dengan rangka aluminium dan rak HPL, kuat dan ringan.',
  '[{"label":"Rangka","value":"Aluminium"},{"label":"Rak","value":"HPL"}]',
  NULL, FALSE, TRUE)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO projects (title, slug, client, location, year, material, description) VALUES
 ('Interior Kafe Minimalis', 'interior-kafe-minimalis', 'Kafe Senja', 'Demak', 2024, 'Kombinasi',
  'Pengerjaan counter bar, rak display, dan partisi aluminium untuk kafe.'),
 ('Kitchen Set Rumah Tinggal', 'kitchen-set-rumah-tinggal', NULL, 'Semarang', 2024, 'HPL',
  'Kitchen set L-shape dengan top table HPL tahan panas.'),
 ('Partisi Kantor Aluminium', 'partisi-kantor-aluminium', NULL, 'Kudus', 2023, 'Aluminium',
  'Partisi ruang meeting dan ruang staf dengan kaca tempered.')
ON CONFLICT (slug) DO NOTHING;

INSERT INTO posts (title, slug, excerpt, content, status, published_at) VALUES
 ('Tips Memilih HPL untuk Kitchen Set', 'tips-memilih-hpl-kitchen-set',
  'Panduan singkat memilih ketebalan, motif, dan merek HPL.',
  E'## Kenapa HPL?\n\nHPL tahan gores, panas, dan air.\n\n## Yang perlu dicek\n\n- Ketebalan lembar\n- Kualitas lem dan pemasangan\n- Motif dan tekstur',
  'published', NOW()),
 ('Cara Merawat Aluminium Agar Awet', 'cara-merawat-aluminium',
  'Perawatan sederhana untuk pintu dan partisi aluminium.',
  E'## Perawatan rutin\n\n1. Lap dengan kain lembut.\n2. Hindari cairan abrasif.\n3. Periksa engsel dan rel secara berkala.',
  'published', NOW())
ON CONFLICT (slug) DO NOTHING;

INSERT INTO testimonials (name, role, content, rating) VALUES
 ('Budi Santoso', 'Pemilik rumah, Sayung', 'Hasil kitchen set rapi dan selesai tepat waktu. Komunikasinya enak.', 5),
 ('Rina Wulandari', 'Pemilik kafe, Demak', 'Rak dan counter sesuai desain. Harga transparan.', 5),
 ('Hendra', 'Manajer kantor, Semarang', 'Partisi aluminium kuat dan pemasangannya bersih.', 5);

INSERT INTO settings (key, value) VALUES
 ('business_name', 'Pandawa Mebel'),
 ('tagline', 'Mebel HPL & Aluminium Custom untuk Rumah dan Usaha Anda'),
 ('hero_title', 'Wujudkan Mebel Impian dengan HPL & Aluminium'),
 ('hero_subtitle', 'Kitchen set, lemari, backdrop TV, hingga partisi aluminium. Dikerjakan rapi, bergaransi, dan sesuai ukuran ruangan Anda.'),
 ('whatsapp', '6281234567890'),
 ('email', 'info@pandawamebel.example'),
 ('address', 'Desa Loireng, Kec. Sayung, Kab. Demak, RT 04 / RW 02, Jawa Tengah, Indonesia'),
 ('instagram', ''),
 ('facebook', ''),
 ('tiktok', ''),
 ('opening_hours', 'Senin - Sabtu, 08.00 - 17.00 WIB'),
 ('maps_embed', ''),
 ('seo_title', 'Pandawa Mebel | Mebel HPL & Aluminium di Demak'),
 ('seo_description', 'Pandawa Mebel melayani kitchen set, lemari, backdrop TV, dan partisi aluminium di Demak, Semarang, dan Jawa Tengah.')
ON CONFLICT (key) DO NOTHING;