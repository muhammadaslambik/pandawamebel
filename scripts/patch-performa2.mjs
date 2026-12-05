// Sekali pakai: percepatan tahap 2 (header tanpa blur, font dari server sendiri, pengaturan tersimpan di browser,
// cache gambar di tepi jaringan, tap lebih responsif). Aman dijalankan ulang.
// Urutan: 1) npm install @fontsource/inter @fontsource/poppins @fontsource/anton @fontsource/montserrat
//         2) node scripts/patch-performa2.mjs
import fs from "node:fs";
let problems = 0, notes = 0;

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

// 1. Header situs: latarnya sudah 97% pekat, jadi blur tidak terlihat tetapi membuat scroll berat
patch("src/components/Layout.tsx", [
  { name: "header tanpa backdrop-blur", skipIf: 'sticky top-0 z-40">', from: '<header className="site-header sticky top-0 z-40 backdrop-blur">', to: '<header className="site-header sticky top-0 z-40">' },
]);

// 2. CSS: bilah atas admin tanpa blur + tap lebih responsif + hormati "kurangi gerakan"
{
  const f = "src/index.css";
  if (!fs.existsSync(f)) { console.log(`TIDAK ADA     ${f}`); problems++; }
  else {
    let t = fs.readFileSync(f, "utf8");
    const a = "background:color-mix(in srgb, var(--bg) 88%, transparent); backdrop-filter:blur(8px);";
    if (t.includes("var(--bg) 96%")) console.log(`sudah         ${f}: bilah atas admin`);
    else if (t.includes(a)) { t = t.replace(a, () => "background:color-mix(in srgb, var(--bg) 96%, transparent);"); console.log(`diubah        ${f}: bilah atas admin tanpa blur`); }
    else { console.log(`TIDAK KETEMU  ${f}: bilah atas admin  (kirim file ini ke saya)`); problems++; }
    if (t.includes("/* ===== Performa ===== */")) console.log(`sudah         ${f}: aturan performa`);
    else {
      t = t.replace(/\s*$/, "\n") + `
/* ===== Performa ===== */
/* Hilangkan jeda ketuk di HP lama dan zoom ganda saat mengetuk cepat */
a, button, summary, [role="button"] { touch-action: manipulation; }
@media (prefers-reduced-motion: reduce) { html, .scroll-smooth { scroll-behavior: auto; } }
`;
      console.log(`diubah        ${f}: aturan performa ditambahkan`);
    }
    fs.writeFileSync(f, t);
  }
}

// 3. Pengaturan situs disimpan di browser: kunjungan berikutnya langsung benar, tanpa teks hero/footer yang berganti
patch("src/lib/settings.tsx", [
  { name: "impor useMemo", skipIf: "useEffect, useMemo", from: 'import { createContext, useContext, useEffect, ReactNode } from "react";', to: 'import { createContext, useContext, useEffect, useMemo, ReactNode } from "react";' },
  {
    name: "baca/simpan pengaturan di browser", skipIf: "pm_settings_v1",
    from: 'const { data } = useFetch<S>("/api/public/settings");',
    to: `const { data } = useFetch<S>("/api/public/settings");
  // Pengaturan terakhir disimpan di browser: kunjungan berikutnya langsung tampil benar (tanpa teks berganti setelah data tiba)
  const saved = useMemo<S>(() => { try { return JSON.parse(localStorage.getItem("pm_settings_v1") || "{}"); } catch { return {}; } }, []);
  useEffect(() => { if (data) { try { localStorage.setItem("pm_settings_v1", JSON.stringify(data)); } catch { /* abaikan */ } } }, [data]);`,
  },
  { name: "pakai data tersimpan sampai data baru tiba", skipIf: "value={data || saved}", from: "return <Ctx.Provider value={data || {}}>{children}</Ctx.Provider>;", to: "return <Ctx.Provider value={data || saved}>{children}</Ctx.Provider>;" },
]);

// 4. Gambar hero dimuat dengan prioritas tertinggi (ini elemen terbesar saat halaman dibuka)
patch("src/components/ui.tsx", [
  {
    name: "gambar hero prioritas tinggi", skipIf: "fetchpriority",
    from: '<img src={src} alt="" className="absolute inset-0 h-full w-full object-cover" />',
    to: '<img src={src} alt="" {...({ fetchpriority: "high" } as any)} className="absolute inset-0 h-full w-full object-cover" />',
  },
]);

// 5. Gambar dari database disimpan juga di cache tepi Cloudflare (gambar tak pernah berubah untuk ID yang sama)
patch("functions/api/[[route]].ts", [
  {
    name: "baca gambar dari cache tepi lebih dulu", skipIf: "caches as any",
    from: 'const r = (await db("SELECT mime,size,data_b64 FROM media WHERE id=$1", [id]))[0];',
    to: 'try { const hit = await (caches as any).default.match(c.req.raw); if (hit) return hit; } catch { /* Cache API tidak tersedia */ }\n  const r = (await db("SELECT mime,size,data_b64 FROM media WHERE id=$1", [id]))[0];',
  },
  {
    name: "simpan gambar ke cache tepi", skipIf: "default.put(",
    from: 'return new Response(bin, { headers: { "Content-Type": r.mime, "Cache-Control": "public, max-age=31536000, immutable", ...safe } });',
    to: 'const res = new Response(bin, { headers: { "Content-Type": r.mime, "Cache-Control": "public, max-age=31536000, immutable", ...safe } });\n    try { c.executionCtx.waitUntil((caches as any).default.put(c.req.raw, res.clone()).catch(() => {})); } catch { /* abaikan */ }\n    return res;',
  },
]);

// 6. Font dari server sendiri (tanpa menunggu Google Fonts). Hanya jika paketnya sudah di-install.
{
  const fonts = [["inter", [400, 500, 600]], ["poppins", [600, 700]], ["anton", [400]], ["montserrat", [500]]];
  const missing = fonts.filter(([p]) => !fs.existsSync(`node_modules/@fontsource/${p}`)).map(([p]) => "@fontsource/" + p);
  if (missing.length) {
    notes++;
    console.log(`LEWATI        font: paket belum ada. Jalankan dulu:\n              npm install @fontsource/inter @fontsource/poppins @fontsource/anton @fontsource/montserrat\n              lalu jalankan skrip ini sekali lagi.`);
  } else {
    const lines = [];
    for (const [p, ws] of fonts) for (const w of ws) {
      const pick = [`latin-${w}.css`, `${w}.css`].find((n) => fs.existsSync(`node_modules/@fontsource/${p}/${n}`));
      if (!pick) { console.log(`TIDAK KETEMU  font: @fontsource/${p} bobot ${w}`); problems++; } else lines.push(`import "@fontsource/${p}/${pick}";`);
    }
    if (lines.length) patch("src/main.tsx", [{ name: "impor font lokal", skipIf: "@fontsource", from: 'import "./index.css";', to: lines.join("\n") + '\nimport "./index.css";' }]);
    const hf = "index.html";
    if (!fs.existsSync(hf)) { console.log(`TIDAK ADA     ${hf}`); problems++; }
    else {
      let t = fs.readFileSync(hf, "utf8");
      const re = /^[ \t]*<link[^>]*fonts\.(googleapis|gstatic)\.com[^>]*>\r?\n/gm;
      if (!re.test(t)) console.log(`sudah         ${hf}: tautan Google Fonts sudah tidak ada`);
      else { t = t.replace(re, ""); fs.writeFileSync(hf, t); console.log(`diubah        ${hf}: tautan Google Fonts dihapus (font dimuat dari situs sendiri)`); }
    }
  }
}

console.log(problems ? `\nSelesai dengan ${problems} masalah. Tempel hasil ini di chat.` : notes ? "\nSelesai. Ada langkah font yang menunggu npm install (lihat baris LEWATI)." : "\nSemua patch berhasil.");
