// Sekali pakai: pasang menu Domain di CMS (rute server, menu admin, canonical, robots.txt dinamis).
// Aman dijalankan ulang. Jalankan dari root proyek:  node scripts/patch-domain.mjs
import fs from "node:fs";

const snip = (n) => fs.readFileSync(new URL("./snippets/" + n, import.meta.url), "utf8");
let problems = 0;

function patch(file, reps) {
  if (!fs.existsSync(file)) { console.log(`TIDAK ADA     ${file}`); problems++; return; }
  let t = fs.readFileSync(file, "utf8");
  for (const r of reps) {
    if (t.includes(r.skipIf)) { console.log(`sudah         ${file}: ${r.name}`); continue; }
    if (!t.includes(r.from)) { console.log(`TIDAK KETEMU  ${file}: ${r.name}  (kirim file ini ke saya)`); problems++; continue; }
    t = t.split(r.from).join(r.to);
    console.log(`diubah        ${file}: ${r.name}`);
  }
  fs.writeFileSync(file, t);
}

patch("functions/api/[[route]].ts", [
  {
    name: "rute /admin/domains", skipIf: '"/admin/domains"',
    from: "// ===== Kelola admin (didaftarkan SEBELUM rute generik) =====",
    to: snip("domain-routes.ts.txt") + "// ===== Kelola admin (didaftarkan SEBELUM rute generik) =====",
  },
]);

patch("functions/_lib/env.ts", [
  {
    name: "tipe secret Cloudflare", skipIf: "CF_API_TOKEN",
    from: "SITE_URL: string;",
    to: "SITE_URL: string;\n  // Opsional: koneksi Cloudflare untuk menu Domain di CMS (isi sebagai secret)\n  CF_API_TOKEN?: string;\n  CF_ACCOUNT_ID?: string;\n  CF_PAGES_PROJECT?: string;",
  },
]);

patch("src/admin/icons.tsx", [
  {
    name: "ikon globe", skipIf: "  globe:",
    from: '  menu: <path d="M4 6h16M4 12h16M4 18h16" />,',
    to: '  globe: <><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c3 3.2 3 14.8 0 18M12 3c-3 3.2-3 14.8 0 18" /></>,\n  menu: <path d="M4 6h16M4 12h16M4 18h16" />,',
  },
]);

patch("src/admin/AdminApp.tsx", [
  { name: "impor halaman Domain", skipIf: 'from "./Domains"', from: 'import Resource from "./Resource";', to: 'import Resource from "./Resource";\nimport DomainsPage from "./Domains";' },
  { name: "item menu Domain", skipIf: '"Domain", "globe"', from: '["pengguna", "Kelola Admin", "users"],', to: '["pengguna", "Kelola Admin", "users"], ["domain", "Domain", "globe"],' },
  { name: "rute /admin/domain", skipIf: 'path="domain"', from: '<Route path="pengguna" element={<AdminsPage />} />', to: '<Route path="pengguna" element={<AdminsPage />} />\n            <Route path="domain" element={<DomainsPage />} />' },
]);

// Canonical + og:url mengikuti domain utama
patch("src/lib/settings.tsx", [
  {
    name: "baca domain utama", skipIf: "const prim =",
    from: "export function useSeo(title: string, desc?: string, image?: string) {",
    to: "export function useSeo(title: string, desc?: string, image?: string) {\n  const prim = (useSettings().primary_domain || \"\").toLowerCase();",
  },
  {
    name: "tag canonical", skipIf: 'rel = "canonical"',
    from: 'set("property", "og:type", "website");',
    to: `set("property", "og:type", "website");
    // Domain utama (dipilih di CMS, menu Domain) jadi alamat kanonis agar tidak dianggap dobel dengan pages.dev
    if (/^[a-z0-9.-]+\\.[a-z]{2,}$/.test(prim)) {
      const url = "https://" + prim + location.pathname;
      let c = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
      if (!c) { c = document.createElement("link"); c.rel = "canonical"; document.head.appendChild(c); }
      c.href = url;
      set("property", "og:url", url);
    }`,
  },
  { name: "dependensi efek", skipIf: "[title, desc, image, prim]", from: "}, [title, desc, image]);", to: "}, [title, desc, image, prim]);" },
]);

patch("public/_routes.json", [
  { name: "rute /robots.txt ke Functions", skipIf: "/robots.txt", from: '"/api/*", "/sitemap.xml"', to: '"/api/*", "/sitemap.xml", "/robots.txt"' },
]);

// robots.txt statis diganti versi dinamis (functions/robots.txt.ts)
if (fs.existsSync("functions/robots.txt.ts")) {
  if (fs.existsSync("public/robots.txt")) { fs.rmSync("public/robots.txt"); console.log("dihapus       public/robots.txt (diganti functions/robots.txt.ts)"); }
  else console.log("sudah         public/robots.txt sudah tidak ada");
} else { console.log("TIDAK ADA     functions/robots.txt.ts (ekstrak ZIP dulu)"); problems++; }

console.log(problems ? `\nSelesai dengan ${problems} masalah. Tempel hasil ini di chat.` : "\nSemua patch berhasil.");
