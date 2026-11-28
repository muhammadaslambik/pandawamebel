import type { Env } from "./_lib/env";
import { getDb } from "./_lib/db";

// Sitemap dinamis dari database
export const onRequestGet: PagesFunction<Env> = async ({ env }) => {
  const db = getDb(env);
  const base = env.SITE_URL.replace(/\/$/, "");
  const [p, pr, po] = await Promise.all([
    db("SELECT slug FROM products WHERE published"),
    db("SELECT slug FROM projects WHERE published"),
    db("SELECT slug FROM posts WHERE status='published'"),
  ]);
  const urls = ["", "/tentang", "/layanan", "/produk", "/proyek", "/galeri", "/artikel", "/kontak",
    ...p.map((x: any) => `/produk/${x.slug}`), ...pr.map((x: any) => `/proyek/${x.slug}`), ...po.map((x: any) => `/artikel/${x.slug}`)];
  const xml = `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map((u) => `<url><loc>${base}${u}</loc></url>`).join("")}</urlset>`;
  return new Response(xml, { headers: { "Content-Type": "application/xml", "Cache-Control": "public, max-age=3600" } });
};
