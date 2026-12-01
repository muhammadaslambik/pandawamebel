// Sekali pakai: tambah pengaturan "social_style" (hitam putih / berwarna) di validasi server + form Pengaturan.
// Jalankan dari root proyek: node scripts/patch-social-style.mjs
import fs from "node:fs";

function patch(file, reps) {
  if (!fs.existsSync(file)) { console.log(`TIDAK ADA  ${file}`); return; }
  let t = fs.readFileSync(file, "utf8");
  for (const r of reps) {
    if (t.includes(r.skipIf)) { console.log(`sudah     ${file}: ${r.name}`); continue; }
    if (!t.includes(r.from)) { console.log(`TIDAK KETEMU ${file}: ${r.name} (cek manual)`); continue; }
    t = t.split(r.from).join(r.to);
    console.log(`diubah    ${file}: ${r.name}`);
  }
  fs.writeFileSync(file, t);
}

patch("functions/_lib/validators.ts", [
  { name: "kunci social_style", skipIf: '"social_style"', from: '"instagram","facebook","tiktok","twitter","youtube",', to: '"instagram","facebook","tiktok","twitter","youtube","social_style",' },
]);

const select = `{/* Gaya ikon sosial di footer */}
      <label className="block text-sm font-medium">Gaya ikon sosial media (footer)
        <select className="input mt-1 font-normal" value={v.social_style || "mono"} onChange={(e) => setV({ ...v, social_style: e.target.value })}>
          <option value="mono">Hitam putih (polos)</option>
          <option value="color">Berwarna (warna asli tiap logo)</option>
        </select>
      </label>
      `;
patch("src/admin/pages.tsx", [
  { name: "pilihan gaya ikon", skipIf: "social_style", from: "{SET.map(([k, l, big]) => (", to: select + "{SET.map(([k, l, big]) => (" },
]);
