-- Admin boleh masuk dengan email ATAU nomor HP. Jalankan di SQL Editor Neon (aman diulang).
ALTER TABLE admin_users ADD COLUMN IF NOT EXISTS name TEXT;
ALTER TABLE admin_users ADD COLUMN IF NOT EXISTS phone TEXT;
ALTER TABLE admin_users ALTER COLUMN email DROP NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS idx_admin_users_phone ON admin_users(phone) WHERE phone IS NOT NULL;
UPDATE admin_users SET name = 'Admin' WHERE name IS NULL;
