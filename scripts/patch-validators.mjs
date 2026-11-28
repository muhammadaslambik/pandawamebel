// Mengizinkan URL gambar /api/media/ID (gambar di Neon) pada validasi Zod. Aman dijalankan berulang.
import { readFileSync, writeFileSync } from "node:fs";
const p = "functions/_lib/validators.ts";
let s = readFileSync(p, "utf8");
if (s.includes("imgUrl")) { console.log("Sudah ter-patch."); process.exit(0); }
const helper = String.raw`// URL gambar: https://... atau /api/media/ID (gambar yang disimpan di Neon)
const imgUrl = z.string().max(500).refine((u) => /^https?:\/\//.test(u) || /^\/api\/media\/\d+$/.test(u), "URL gambar tidak valid");
`;
let n = 0;
s = s.replace(/z\.string\(\)\.url\(\)\.max\(500\)/g, () => { n++; return "imgUrl"; });
s = s.replace("const material =", helper + "const material =");
if (n !== 3 || !s.includes("const imgUrl")) { console.error("Gagal: pola tidak cocok (" + n + " perubahan). File tidak diubah."); process.exit(1); }
writeFileSync(p, s);
console.log("Berhasil: " + n + " tempat diperbarui.");
