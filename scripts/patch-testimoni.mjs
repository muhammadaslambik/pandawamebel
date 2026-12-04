// Sekali pakai: "Kata pelanggan" di beranda jadi barisan yang bisa digeser kiri-kanan.
// Aman dijalankan ulang. Jalankan dari root proyek:  node scripts/patch-testimoni.mjs
import fs from "node:fs";

const file = "src/pages/Home.tsx";
if (!fs.existsSync(file)) { console.log(`TIDAK ADA     ${file}`); process.exit(1); }
let t = fs.readFileSync(file, "utf8");
let problems = 0;

const imp = 'import { HeroBg, ProductCard, ProjectCard, State } from "../components/ui";';
if (t.includes("components/Testimonials")) console.log("sudah         impor Testimonials");
else if (t.includes(imp)) { t = t.replace(imp, () => imp + '\nimport Testimonials from "../components/Testimonials";'); console.log("diubah        impor Testimonials"); }
else { console.log("TIDAK KETEMU  baris impor ui (kirim Home.tsx ke saya)"); problems++; }

const re = /<div className="mt-6 grid gap-4 md:grid-cols-3">\{testi\.data\?\.slice\(0, 3\)\.map\(\(t\) => \([\s\S]*?\)\)\}<\/div>/;
if (t.includes("<Testimonials")) console.log("sudah         bagian Kata pelanggan");
else if (re.test(t)) { t = t.replace(re, () => '<div className="mt-6"><Testimonials items={testi.data || []} /></div>'); console.log("diubah        bagian Kata pelanggan (semua testimoni, bisa digeser)"); }
else { console.log("TIDAK KETEMU  bagian Kata pelanggan (kirim Home.tsx ke saya)"); problems++; }

fs.writeFileSync(file, t);
console.log(problems ? `\nSelesai dengan ${problems} masalah.` : "\nSemua patch berhasil.");
