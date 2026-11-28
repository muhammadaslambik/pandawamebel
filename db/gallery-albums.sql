-- Galeri berisi banyak foto per album (aman diulang). Jalankan di SQL Editor Neon.

ALTER TABLE gallery ADD COLUMN IF NOT EXISTS images JSONB NOT NULL DEFAULT '[]';

UPDATE gallery SET images = jsonb_build_array(jsonb_build_object('url', image_url, 'fileId', COALESCE(file_id,''), 'alt', COALESCE(title,''))) WHERE images = '[]'::jsonb;

DELETE FROM gallery WHERE title LIKE 'Contoh - %';

INSERT INTO gallery(title,caption,image_url,sort_order,images) VALUES ('Contoh - Kitchen dan Lemari','Kitchen set, lemari sliding, dan backdrop TV berbahan HPL. Geser untuk melihat foto lainnya.','/api/media/'||(SELECT id FROM media WHERE name='sample-kitchen'),1,jsonb_build_array(jsonb_build_object('url','/api/media/'||(SELECT id FROM media WHERE name='sample-kitchen'),'fileId','','alt','Kitchen set HPL'),jsonb_build_object('url','/api/media/'||(SELECT id FROM media WHERE name='sample-lemari'),'fileId','','alt','Lemari sliding'),jsonb_build_object('url','/api/media/'||(SELECT id FROM media WHERE name='sample-tv'),'fileId','','alt','Backdrop TV')));

INSERT INTO gallery(title,caption,image_url,sort_order,images) VALUES ('Contoh - Pintu dan Partisi Aluminium','Partisi kaca, pintu aluminium, dan rak display.','/api/media/'||(SELECT id FROM media WHERE name='sample-partisi'),2,jsonb_build_array(jsonb_build_object('url','/api/media/'||(SELECT id FROM media WHERE name='sample-partisi'),'fileId','','alt','Partisi aluminium'),jsonb_build_object('url','/api/media/'||(SELECT id FROM media WHERE name='sample-pintu'),'fileId','','alt','Pintu aluminium'),jsonb_build_object('url','/api/media/'||(SELECT id FROM media WHERE name='sample-rak'),'fileId','','alt','Rak display')));

INSERT INTO gallery(title,caption,image_url,sort_order,images) VALUES ('Contoh - Kafe dan Kantor','Counter kafe dan meja kerja kantor.','/api/media/'||(SELECT id FROM media WHERE name='sample-cafe'),3,jsonb_build_array(jsonb_build_object('url','/api/media/'||(SELECT id FROM media WHERE name='sample-cafe'),'fileId','','alt','Counter kafe'),jsonb_build_object('url','/api/media/'||(SELECT id FROM media WHERE name='sample-meja'),'fileId','','alt','Meja kantor')));
