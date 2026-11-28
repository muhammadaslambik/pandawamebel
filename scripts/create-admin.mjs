// Membuat admin pertama.
// Pakai: node scripts/create-admin.mjs email@anda.com PasswordKuat123
// Butuh DATABASE_URL di file .env atau environment.
import { neon } from "@neondatabase/serverless";
import { readFileSync, existsSync } from "node:fs";
import { webcrypto } from "node:crypto";

const crypto = webcrypto;
const ITERATIONS = 100000; // harus sama dengan functions/_lib/auth.ts

// Baca .env sederhana
if (existsSync(".env")) {
  for (const line of readFileSync(".env", "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}

const [email, password] = process.argv.slice(2);
if (!email || !password) {
  console.error("Pakai: node scripts/create-admin.mjs <email> <password>");
  process.exit(1);
}
if (password.length < 8) {
  console.error("Password minimal 8 karakter.");
  process.exit(1);
}
if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL belum diisi (.env).");
  process.exit(1);
}

const toB64 = (buf) => Buffer.from(new Uint8Array(buf)).toString("base64");

const salt = crypto.getRandomValues(new Uint8Array(16));
const keyMat = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations: ITERATIONS }, keyMat, 256);
const stored = `pbkdf2$${ITERATIONS}$${toB64(salt)}$${toB64(bits)}`;

const sql = neon(process.env.DATABASE_URL);
const run = typeof sql.query === "function" ? sql.query.bind(sql) : sql;
await run(
  `INSERT INTO admin_users (email, password_hash) VALUES ($1, $2)
   ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash`,
  [email.toLowerCase(), stored]
);
console.log(`Admin ${email} berhasil dibuat/diperbarui.`);