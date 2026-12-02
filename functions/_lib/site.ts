import type { Env } from "./env";
import { getDb } from "./db";

// Alamat dasar situs: domain utama yang dipilih di CMS (menu Domain), jika tidak ada pakai SITE_URL dari wrangler.toml
export async function siteBase(env: Env): Promise<string> {
  try {
    const r = (await getDb(env)("SELECT value FROM settings WHERE key='primary_domain'"))[0];
    const d = String(r?.value || "").trim().toLowerCase();
    if (/^[a-z0-9.-]+\.[a-z]{2,}$/.test(d)) return `https://${d}`;
  } catch { /* database bermasalah: pakai SITE_URL */ }
  return (env.SITE_URL || "").replace(/\/$/, "");
}
