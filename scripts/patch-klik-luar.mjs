// Sekali pakai: (1) klik di luar formulir admin menutup formulir, (2) klik di luar menu hamburger hanya menutup menu.
// Aman dijalankan ulang. Jalankan dari root proyek:  node scripts/patch-klik-luar.mjs
import fs from "node:fs";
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

// ---------- Formulir admin (Produk, Proyek, Galeri, dst.) ----------
const DIALOG = '<div role="dialog" aria-modal="true" className="fixed inset-0 z-50 overflow-y-auto bg-black/50 p-4">';
const DIALOG_NEW = '<div role="dialog" aria-modal="true" className="fixed inset-0 z-50 overflow-y-auto bg-black/50 p-4" onPointerDown={(e) => { down.current = e.target === e.currentTarget; }} onClick={(e) => { if (down.current && e.target === e.currentTarget) tryClose(); }}>';
const CONFIRM = '"Perubahan belum disimpan. Tutup dan buang perubahan?"';

patch("src/admin/Resource.tsx", [
  { name: "impor useRef", skipIf: "useCallback, useEffect, useRef", from: 'import { FormEvent, useCallback, useEffect, useState } from "react";', to: 'import { FormEvent, useCallback, useEffect, useRef, useState } from "react";' },
  {
    name: "logika tutup formulir", skipIf: "const tryClose",
    from: '  const [err, setErr] = useState("");',
    to: `  const [err, setErr] = useState("");
  // Klik di luar formulir / tombol Esc = tutup. Jika ada perubahan yang belum disimpan, tanya dulu agar data tidak hilang tanpa sengaja.
  const base = useRef(JSON.stringify(v));
  const down = useRef(false);
  const setLoaded = (nv: any) => { base.current = JSON.stringify(nv); setV(nv); };
  const tryClose = () => { if (saving) return; if (JSON.stringify(v) !== base.current && !confirm(${CONFIRM})) return; onClose(); };
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === "Escape") tryClose(); }; window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); });`,
  },
  { name: "data yang dimuat jadi acuan perubahan", skipIf: ".then((d) => setLoaded({ ...d,", from: ".then((d) => setV({ ...d,", to: ".then((d) => setLoaded({ ...d," },
  { name: "klik latar menutup", skipIf: "onPointerDown", from: DIALOG, to: DIALOG_NEW },
]);

// ---------- Formulir Tambah/Ubah Admin ----------
patch("src/admin/pages.tsx", [
  { name: "impor useRef", skipIf: "useEffect, useRef, useState", from: 'import { FormEvent, useEffect, useState } from "react";', to: 'import { FormEvent, useEffect, useRef, useState } from "react";' },
  {
    name: "logika tutup formulir admin", skipIf: "const tryClose",
    from: 'const [v, setV] = useState({ name: initial?.name || "", phone: showPhone(initial?.phone), email: initial?.email || "", password: "" });',
    to: `const [v, setV] = useState({ name: initial?.name || "", phone: showPhone(initial?.phone), email: initial?.email || "", password: "" });
  const base = useRef(JSON.stringify(v));
  const down = useRef(false);
  const tryClose = () => { if (JSON.stringify(v) !== base.current && !confirm(${CONFIRM})) return; onClose(); };
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === "Escape") tryClose(); }; window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); });`,
  },
  { name: "klik latar menutup", skipIf: "onPointerDown", from: DIALOG, to: DIALOG_NEW },
]);

// ---------- Menu hamburger di situs ----------
patch("src/components/Layout.tsx", [
  {
    name: "Esc menutup menu", skipIf: 'e.key === "Escape") setOpen(false)',
    from: "useEffect(() => { window.scrollTo(0, 0); setOpen(false); }, [pathname]);",
    to: `useEffect(() => { window.scrollTo(0, 0); setOpen(false); }, [pathname]);
  useEffect(() => { if (!open) return; const k = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); }; window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [open]);`,
  },
  {
    // Lapisan transparan di bawah header: klik di luar menu hanya menutup menu (tidak ikut menekan tombol/tautan di bawahnya)
    name: "lapisan penangkap klik di luar menu", skipIf: "fixed inset-0 z-30",
    from: '<header className="site-header sticky top-0 z-40 backdrop-blur">',
    to: '{open && <div className="fixed inset-0 z-30 md:hidden" onClick={() => setOpen(false)} aria-hidden="true" />}\n      <header className="site-header sticky top-0 z-40 backdrop-blur">',
  },
  {
    name: "tombol WhatsApp melayang tidak menangkap klik saat menu terbuka", skipIf: 'pointer-events-none" : ""}`}',
    from: 'className="fixed bottom-4 right-4 z-40 rounded-full bg-green-700 px-5 py-3 font-semibold text-white shadow-lg hover:bg-green-600"',
    to: 'className={`fixed bottom-4 right-4 z-40 rounded-full bg-green-700 px-5 py-3 font-semibold text-white shadow-lg hover:bg-green-600 ${open ? "pointer-events-none" : ""}`}',
  },
]);

console.log(problems ? `\nSelesai dengan ${problems} masalah. Tempel hasil ini di chat.` : "\nSemua patch berhasil.");
