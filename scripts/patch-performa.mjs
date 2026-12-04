// Sekali pakai: percepatan situs (prefetch saat disentuh, panel hero lebih ringan di HP, cache gambar permanen, cache aset statis).
// Aman dijalankan ulang. Jalankan dari root proyek:  node scripts/patch-performa.mjs
import fs from "node:fs";
let problems = 0;

function patch(file, reps) {
  if (!fs.existsSync(file)) { console.log(`TIDAK ADA     ${file}`); problems++; return; }
  let t = fs.readFileSync(file, "utf8");
  for (const r of reps) {
    if (r.skipIf && t.includes(r.skipIf)) { console.log(`sudah         ${file}: ${r.name}`); continue; }
    if (!t.includes(r.from)) { console.log(`TIDAK KETEMU  ${file}: ${r.name}  (kirim file ini ke saya)`); problems++; continue; }
    t = t.split(r.from).join(r.to);
    console.log(`diubah        ${file}: ${r.name}`);
  }
  fs.writeFileSync(file, t);
}

// Menu navigasi: ambil data halaman tujuan begitu kursor/jari menyentuh tombolnya
patch("src/components/Layout.tsx", [
  { name: "impor prefetchRoute", skipIf: "prefetchRoute", from: 'import { useSettings, waLink } from "../lib/settings";', to: 'import { useSettings, waLink } from "../lib/settings";\nimport { prefetchRoute } from "../lib/api";' },
  {
    name: "prefetch pada tombol menu (desktop dan HP)", skipIf: "onPointerEnter={() => prefetchRoute(to)}",
    from: '<NavLink key={to} to={to} end={to === "/"} className={link(to)}>',
    to: '<NavLink key={to} to={to} end={to === "/"} className={link(to)} onPointerEnter={() => prefetchRoute(to)} onFocus={() => prefetchRoute(to)}>',
  },
]);

// Kartu produk/proyek: detail dimuat lebih awal saat disentuh
patch("src/components/ui.tsx", [
  { name: "impor prefetch", skipIf: "prefetch, rupiah", from: 'import { img, rupiah } from "../lib/api";', to: 'import { img, prefetch, rupiah } from "../lib/api";' },
  {
    name: "prefetch detail produk", skipIf: "prefetch(`/api/public/products/",
    from: '<Link to={`/produk/${p.slug}`} className="card block transition hover:shadow-md">',
    to: '<Link to={`/produk/${p.slug}`} onPointerEnter={() => prefetch(`/api/public/products/${p.slug}`)} className="card block transition hover:shadow-md">',
  },
  {
    name: "prefetch detail proyek", skipIf: "prefetch(`/api/public/projects/",
    from: '<Link to={`/proyek/${p.slug}`} className="card block transition hover:shadow-md">',
    to: '<Link to={`/proyek/${p.slug}`} onPointerEnter={() => prefetch(`/api/public/projects/${p.slug}`)} className="card block transition hover:shadow-md">',
  },
]);

// Panel kaca di hero: efek blur hanya di layar lebar (blur area besar membuat scroll di HP tersendat)
patch("src/pages/Home.tsx", [
  {
    name: "panel hero tanpa blur di HP", skipIf: "md:backdrop-blur-md",
    from: "bg-black/40 p-6 shadow-2xl ring-1 ring-white/15 backdrop-blur-md md:p-10",
    to: "bg-black/55 p-6 shadow-2xl ring-1 ring-white/15 md:bg-black/40 md:p-10 md:backdrop-blur-md",
  },
]);

// Gambar dan video dari database tidak pernah berubah untuk ID yang sama: simpan permanen di browser
patch("functions/api/[[route]].ts", [
  { name: "cache media permanen (1 tahun)", skipIf: "max-age=31536000, immutable", from: "public, max-age=86400", to: "public, max-age=31536000, immutable" },
]);

// Logo/gambar statis di-cache 1 hari (sebelumnya diperiksa ulang ke server di setiap halaman)
const hf = "public/_headers";
if (!fs.existsSync(hf)) { console.log(`TIDAK ADA     ${hf}`); problems++; }
else {
  let t = fs.readFileSync(hf, "utf8");
  if (t.includes("/*.jpg")) console.log(`sudah         ${hf}: cache aset statis`);
  else {
    const add = ["", "/*.jpg", "/*.png", "/*.ico", "/*.svg"].map((x) => (x ? `${x}\n  Cache-Control: public, max-age=86400` : "")).join("\n");
    t = t.replace(/\s*$/, "\n") + add + "\n";
    fs.writeFileSync(hf, t);
    console.log(`diubah        ${hf}: cache aset statis (jpg, png, ico, svg: 1 hari)`);
  }
}

console.log(problems ? `\nSelesai dengan ${problems} masalah. Tempel hasil ini di chat.` : "\nSemua patch berhasil.");
