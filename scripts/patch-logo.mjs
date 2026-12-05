// Sekali pakai: kecilkan gambar logo (256 px -> 128 px, tampil di layar hanya ~30-40 px) dan
// muat logo footer hanya saat footer mendekati layar. Aman dijalankan ulang.
// Jalankan dari root proyek:  node scripts/patch-logo.mjs
import fs from "node:fs";
import path from "node:path";

let problems = 0;
const kb = (n) => (n / 1024).toFixed(1) + " kB";

// 1. Logo footer: tidak perlu diunduh saat halaman dibuka (footer ada di paling bawah)
{
  const f = "src/components/Layout.tsx";
  if (!fs.existsSync(f)) { console.log(`TIDAK ADA     ${f}`); problems++; }
  else {
    let t = fs.readFileSync(f, "utf8");
    const from = '<img src={light ? "/logo-mark-light.png" : "/logo-mark.png"} alt="" width="256" height="256" className="brand-mark" />';
    const to = '<img src={light ? "/logo-mark-light.png" : "/logo-mark.png"} alt="" width="256" height="256" loading={light ? "lazy" : "eager"} decoding="async" className="brand-mark" />';
    if (t.includes('loading={light ? "lazy" : "eager"}')) console.log(`sudah         ${f}: logo footer lazy`);
    else if (t.includes(from)) { fs.writeFileSync(f, t.replace(from, () => to)); console.log(`diubah        ${f}: logo footer dimuat belakangan`); }
    else { console.log(`TIDAK KETEMU  ${f}: baris logo  (kirim file ini ke saya)`); problems++; }
  }
}

// 2. Kecilkan file logo. File asli disalin dulu ke assets-src/ (tidak ikut disajikan ke pengunjung).
let sharp;
try { sharp = (await import("sharp")).default; } catch { /* ditangani di bawah */ }
if (!sharp) {
  console.log("LEWATI        pengecilan logo: paket 'sharp' tidak bisa dimuat.\n              Alternatif: buka public/logo-mark.png dan public/logo-mark-light.png di Paint/Photos,\n              ubah ukuran jadi 128 x 128 piksel, simpan di nama yang sama.");
} else {
  const SIZE = 128;
  for (const name of ["logo-mark.png", "logo-mark-light.png"]) {
    const file = path.join("public", name);
    if (!fs.existsSync(file)) { console.log(`TIDAK ADA     ${file}`); problems++; continue; }
    const before = fs.statSync(file).size;
    const meta = await sharp(file).metadata();
    if ((meta.width || 0) <= SIZE) { console.log(`sudah         ${file}: ${meta.width}x${meta.height}, ${kb(before)}`); continue; }
    fs.mkdirSync("assets-src", { recursive: true });
    const backup = path.join("assets-src", name);
    if (!fs.existsSync(backup)) fs.copyFileSync(file, backup);
    const out = await sharp(backup).resize(SIZE, SIZE, { fit: "inside" }).png({ compressionLevel: 9, adaptiveFiltering: true }).toBuffer();
    fs.writeFileSync(file, out);
    console.log(`diubah        ${file}: ${meta.width}x${meta.height} ${kb(before)}  ->  ${SIZE}x${SIZE} ${kb(out.length)}  (asli disimpan di ${backup})`);
  }
}

console.log(problems ? `\nSelesai dengan ${problems} masalah. Tempel hasil ini di chat.` : "\nSelesai.");
