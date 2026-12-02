import type { Env } from "./_lib/env";
import { siteBase } from "./_lib/site";

// robots.txt dinamis: baris Sitemap otomatis mengikuti domain utama yang dipilih di CMS (menu Domain)
export const onRequestGet: PagesFunction<Env> = async ({ env }) => {
  const base = await siteBase(env);
  const txt = `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\n\nSitemap: ${base}/sitemap.xml\n`;
  return new Response(txt, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
};
