-- Penyimpanan video file: dipecah per potongan 512 KB (tabel media menyimpan metadata, potongan ada di media_parts)
CREATE TABLE IF NOT EXISTS media_parts (
  media_id integer NOT NULL REFERENCES media(id) ON DELETE CASCADE,
  idx      integer NOT NULL,
  data_b64 text    NOT NULL,
  PRIMARY KEY (media_id, idx)
);
