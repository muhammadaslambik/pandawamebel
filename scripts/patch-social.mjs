// Sekali pakai: hapus batas jumlah gambar di validasi server + tambah pengaturan X & YouTube.
// Jalankan dari root proyek: node scripts/patch-social.mjs
import fs from "node:fs";

function patch(file, reps) {
  if (!fs.existsSync(file)) { console.log(`TIDAK ADA  ${file}`); return; }
  let t = fs.readFileSync(file, "utf8");
  for (const r of reps) {
    if (r.skipIf && t.includes(r.skipIf)) { console.log(`sudah     ${file}: ${r.name}`); continue; }
    if (!t.includes(r.from)) { console.log(`lewati    ${file}: ${r.name} (teks lama tidak ada, kemungkinan sudah diubah)`); continue; }
    t = t.split(r.from).join(r.to);
    console.log(`diubah    ${file}: ${r.name}`);
  }
  fs.writeFileSync(file, t);
}

patch("functions/_lib/validators.ts", [
  { name: "batas gambar produk/proyek", from: "z.array(image).max(12)", to: "z.array(image)" },
  { name: "batas gambar proyek", from: "z.array(image).max(20)", to: "z.array(image)" },
  { name: "batas foto galeri", from: '.min(1, "Minimal 1 foto").max(20)', to: '.min(1, "Minimal 1 foto")' },
  { name: "kunci twitter/youtube", skipIf: '"twitter"', from: '"instagram","facebook","tiktok",', to: '"instagram","facebook","tiktok","twitter","youtube",' },
]);

patch("src/admin/pages.tsx", [
  {
    name: "kolom X & YouTube di Pengaturan", skipIf: '"twitter"',
    from: '["tiktok", "Link TikTok"],',
    to: '["tiktok", "Link TikTok"], ["twitter", "Link X (Twitter)"], ["youtube", "Link YouTube"],',
  },
]);
