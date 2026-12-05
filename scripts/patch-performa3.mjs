// Sekali pakai: carousel dan layar penuh hanya mengunduh foto yang sedang tampil + tetangganya.
// Sebelumnya detail proyek dengan 12 foto mengunduh semuanya sekaligus (beberapa MB). Aman dijalankan ulang.
// Jalankan dari root proyek:  node scripts/patch-performa3.mjs
import fs from "node:fs";
const file = "src/components/ui.tsx";
if (!fs.existsSync(file)) { console.log(`TIDAK ADA     ${file}`); process.exit(1); }
let t = fs.readFileSync(file, "utf8");
let problems = 0;

function rep(name, from, to, skipIf) {
  if (t.includes(skipIf)) { console.log(`sudah         ${name}`); return; }
  const n = t.split(from).length - 1;
  if (n !== 1) { console.log(`TIDAK KETEMU  ${name}  (ditemukan ${n}x, seharusnya 1x; kirim ui.tsx ke saya)`); problems++; return; }
  t = t.replace(from, () => to);
  console.log(`diubah        ${name}`);
}

rep("fungsi jarak putaran",
  "function toSlides(a: Photo[], loop: boolean): Slide[] {",
  "// Jarak antar item pada putaran (dari item terakhir ke pertama = 1)\nconst circ = (a: number, b: number, n: number) => { const d = Math.abs(a - b); return Math.min(d, n - d); };\nfunction toSlides(a: Photo[], loop: boolean): Slide[] {",
  "const circ =");

rep("carousel: status 'warm' dan aturan tampil",
  "  const [open, setOpen] = useState(false);",
  "  const [open, setOpen] = useState(false);\n  // Awalnya hanya foto yang tampil yang diunduh. Begitu kursor/jari menyentuh carousel, foto di sebelahnya ikut dimuat.\n  const [warm, setWarm] = useState(false);\n  const show = (r: number) => r === i || (warm && circ(r, i, n) <= 1);",
  "const show = (r: number)");

rep("carousel: sentuhan memanaskan tetangga",
  '<div className="relative">',
  '<div className="relative" onPointerEnter={() => setWarm(true)} onFocus={() => setWarm(true)}>',
  "onPointerEnter={() => setWarm(true)}");

rep("carousel: foto jauh tidak diunduh",
  "<Img src={s.p.url} alt={s.p.alt} w={800}",
  "<Img src={show(s.real) ? s.p.url : null} alt={s.p.alt} w={800}",
  "show(s.real) ? s.p.url");

rep("layar penuh: jarak dihitung dari foto yang sedang tampil",
  "const gap = Math.abs(s.real - index);",
  "const gap = Math.abs(s.real - i);",
  "const gap = Math.abs(s.real - i);");

rep("layar penuh: hanya foto sekitar yang dimuat",
  '<img src={img(s.p.url, 1400)} alt={s.p.alt || ""} loading={near ? "eager" : "lazy"} decoding="async" draggable={false} className="max-h-full max-w-full select-none object-contain" />',
  'near ? <img src={img(s.p.url, 1400)} alt={s.p.alt || ""} decoding="async" draggable={false} className="max-h-full max-w-full select-none object-contain" /> : <div className="h-full w-full" aria-hidden />',
  "near ? <img src={img(s.p.url, 1400)}");

fs.writeFileSync(file, t);
console.log(problems ? `\nSelesai dengan ${problems} masalah. Tempel hasil ini di chat.` : "\nSemua patch berhasil.");
