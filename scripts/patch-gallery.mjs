// Validasi galeri: mendukung banyak foto (images). Aman dijalankan berulang.
import { readFileSync, writeFileSync } from "node:fs";
const p = "functions/_lib/validators.ts";
let s = readFileSync(p, "utf8");
if (s.includes("Minimal 1 foto")) { console.log("Sudah ter-patch."); process.exit(0); }
if (!s.includes("  image_url: imgUrl,")) { console.error("Gagal: baris image_url tidak ditemukan. Jalankan patch-validators.mjs dulu."); process.exit(1); }
s = s.replace("  image_url: imgUrl,", '  image_url: imgUrl.optional(), // diisi server dari foto pertama\n  images: z.array(image).min(1, "Minimal 1 foto").max(20).default([]),');
writeFileSync(p, s);
console.log("Berhasil.");
