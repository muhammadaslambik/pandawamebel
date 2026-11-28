// Mengizinkan pengaturan "hero_image" disimpan dari admin. Aman dijalankan berulang.
import { readFileSync, writeFileSync } from "node:fs";
const p = "functions/_lib/validators.ts";
let s = readFileSync(p, "utf8");
if (s.includes("hero_image")) { console.log("Sudah ter-patch."); process.exit(0); }
if (!s.includes('"seo_description",')) { console.error("Gagal: daftar SETTING_KEYS tidak ditemukan. File tidak diubah."); process.exit(1); }
s = s.replace('"seo_description",', '"seo_description","hero_image",');
writeFileSync(p, s);
console.log("Berhasil.");
