import type { Db } from "./db";

// Rate limit sederhana berbasis tabel rate_limits.
// Mengembalikan true jika permintaan masih diizinkan.
export async function allow(db: Db, key: string, max: number, windowSec: number): Promise<boolean> {
  const rows = await db<{ count: number }>(
    `INSERT INTO rate_limits (key, count, window_start) VALUES ($1, 1, NOW())
     ON CONFLICT (key) DO UPDATE SET
       count = CASE WHEN rate_limits.window_start < NOW() - make_interval(secs => $2::float8) THEN 1 ELSE rate_limits.count + 1 END,
       window_start = CASE WHEN rate_limits.window_start < NOW() - make_interval(secs => $2::float8) THEN NOW() ELSE rate_limits.window_start END
     RETURNING count`,
    [key, windowSec]
  );
  return rows[0].count <= max;
}