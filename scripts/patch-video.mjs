// Sekali pakai: tambah dukungan video (file + link embed) ke file yang pernah Anda edit manual.
// Aman dijalankan ulang (yang sudah diubah dilewati). Jalankan dari root proyek:
//   node scripts/patch-video.mjs
import fs from "node:fs";

const snip = (n) => fs.readFileSync(new URL("./snippets/" + n, import.meta.url), "utf8");
let problems = 0;

function load(file) {
  if (!fs.existsSync(file)) { console.log(`TIDAK ADA     ${file}`); problems++; return null; }
  return fs.readFileSync(file, "utf8");
}
function rep(t, file, r) {
  if (r.skipIf && t.includes(r.skipIf)) { console.log(`sudah         ${file}: ${r.name}`); return t; }
  if (!t.includes(r.from)) { console.log(`TIDAK KETEMU  ${file}: ${r.name}  (kirim file ini ke saya)`); problems++; return t; }
  console.log(`diubah        ${file}: ${r.name}`);
  return t.split(r.from).join(r.to);
}
function patch(file, reps) {
  let t = load(file);
  if (t === null) return;
  for (const r of reps) t = rep(t, file, r);
  fs.writeFileSync(file, t);
}

// ---------- Server (rute API) ----------
{
  const file = "functions/api/[[route]].ts";
  let t = load(file);
  if (t !== null) {
    t = rep(t, file, {
      name: "rute unggah video",
      skipIf: "/admin/media/video/start",
      from: "// ===== Kelola admin (didaftarkan SEBELUM rute generik) =====",
      to: snip("video-upload.ts.txt") + "// ===== Kelola admin (didaftarkan SEBELUM rute generik) =====",
    });
    if (t.includes("Accept-Ranges")) console.log(`sudah         ${file}: penyaji media (Range)`);
    else {
      const mark = 'app.get("/media/:id{[0-9]+}"';
      const s = t.indexOf(mark);
      const m = s >= 0 ? /\r?\n\}\);/.exec(t.slice(s)) : null;
      if (!m) { console.log(`TIDAK KETEMU  ${file}: penyaji media  (kirim file ini ke saya)`); problems++; }
      else {
        t = t.slice(0, s) + snip("video-serve.ts.txt").trimEnd() + t.slice(s + m.index + m[0].length);
        console.log(`diubah        ${file}: penyaji media (Range)`);
      }
    }
    t = rep(t, file, {
      name: "sampul galeri = gambar pertama",
      skipIf: "const cov =",
      from: 'if (name === "gallery") { d.image_url = d.images?.[0]?.url; d.file_id = d.images?.[0]?.fileId ?? ""; }',
      to: 'if (name === "gallery") { const cov = d.images?.find((x: any) => !x.kind || x.kind === "image") || d.images?.[0]; d.image_url = cov?.url; d.file_id = cov?.fileId ?? ""; }',
    });
    fs.writeFileSync(file, t);
  }
}

// ---------- Validasi ----------
patch("functions/_lib/validators.ts", [
  {
    name: "kind & provider pada gambar/video", skipIf: 'kind: z.enum(["image", "video", "embed"])',
    from: '  alt: z.string().max(200).optional().default(""),',
    to: '  alt: z.string().max(200).optional().default(""),\n  kind: z.enum(["image", "video", "embed"]).optional(),\n  provider: z.string().max(30).optional(),',
  },
  { name: "kunci hero_video", skipIf: '"hero_video"', from: '"seo_description","hero_image",', to: '"seo_description","hero_image","hero_video",' },
]);

// ---------- Admin ----------
patch("src/admin/pages.tsx", [
  { name: "impor HeroVideoField", skipIf: "HeroVideoField", from: 'import { ImageUploader, Pager, toast } from "./bits";', to: 'import { HeroVideoField, ImageUploader, Pager, toast } from "./bits";' },
  { name: "impor coverUrl", skipIf: "lib/embed", from: 'import { api, img, useFetch } from "../lib/api";', to: 'import { api, img, useFetch } from "../lib/api";\nimport { coverUrl } from "../lib/embed";' },
  {
    name: "kolom video hero", skipIf: "<HeroVideoField",
    from: "{SET.map(([k, l, big]) => (",
    to: '<HeroVideoField value={v.hero_video || ""} onChange={(x) => setV({ ...v, hero_video: x })} />\n      {SET.map(([k, l, big]) => (',
  },
  { name: "thumbnail dashboard (cek)", skipIf: "coverUrl(p.images)", from: "p.images?.[0]?.url ? <img src={img(p.images[0].url, 120)}", to: "coverUrl(p.images) ? <img src={img(coverUrl(p.images)!, 120)}" },
]);
patch("src/admin/Resource.tsx", [
  { name: "label produk", skipIf: '"Gambar dan video"', from: '{ k: "images", l: "Gambar", t: "images", def: [] }', to: '{ k: "images", l: "Gambar dan video", t: "images", def: [] }' },
  { name: "label proyek", skipIf: '"Galeri foto dan video"', from: '{ k: "images", l: "Galeri", t: "images", def: [] }', to: '{ k: "images", l: "Galeri foto dan video", t: "images", def: [] }' },
  { name: "label galeri", skipIf: "Foto dan video album", from: "Foto album (bisa banyak; urutan = urutan geser)", to: "Foto dan video album (bisa banyak; urutan = urutan geser)" },
]);

// ---------- Situs publik ----------
patch("src/pages/Home.tsx", [
  { name: "impor HeroBg", skipIf: "HeroBg", from: 'import { ProductCard, ProjectCard, State } from "../components/ui";', to: 'import { HeroBg, ProductCard, ProjectCard, State } from "../components/ui";' },
  { name: "hero memakai HeroBg", skipIf: "<HeroBg", from: '<img src={heroSrc} alt="" className="absolute inset-0 h-full w-full object-cover" />', to: "<HeroBg src={heroSrc} video={s.hero_video} />" },
]);
patch("src/pages/Catalog.tsx", [
  { name: "impor coverUrl", skipIf: "lib/embed", from: 'import { useFetch, rupiah } from "../lib/api";', to: 'import { useFetch, rupiah } from "../lib/api";\nimport { coverUrl } from "../lib/embed";' },
  { name: "gambar SEO = gambar pertama", skipIf: "coverUrl(p?.images)", from: "p?.images?.[0]?.url", to: "coverUrl(p?.images)" },
  { name: "galeri membawa jenis media", skipIf: "({ ...p, alt: p.alt || g.title })", from: "({ url: p.url, alt: p.alt || g.title })", to: "({ ...p, alt: p.alt || g.title })" },
]);

// ---------- Header keamanan (CSP) ----------
patch("public/_headers", [
  { name: "img-src: pratinjau YouTube", skipIf: "i.ytimg.com", from: "img-src 'self' data: https://ik.imagekit.io", to: "img-src 'self' data: https://ik.imagekit.io https://i.ytimg.com" },
  {
    name: "frame-src: domain embed", skipIf: "youtube-nocookie.com",
    from: "frame-src https://www.google.com;",
    to: "frame-src https://www.google.com https://www.youtube-nocookie.com https://www.tiktok.com https://www.instagram.com https://www.facebook.com https://platform.twitter.com https://player.vimeo.com;",
  },
  { name: "media-src: video dari situs sendiri", skipIf: "media-src", from: "object-src 'none';", to: "media-src 'self'; object-src 'none';" },
]);

console.log(problems ? `\nSelesai dengan ${problems} masalah. Tempel hasil ini di chat.` : "\nSemua patch berhasil.");
