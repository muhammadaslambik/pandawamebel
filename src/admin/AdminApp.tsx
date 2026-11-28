import { useEffect, useState } from "react";
import { Routes, Route, NavLink } from "react-router-dom";
import { api } from "../lib/api";
import { Toaster } from "./bits";
import Resource from "./Resource";
import { Dashboard, Inbox, Login, PasswordPage, SettingsPage } from "./pages";

const menu: [string, string][] = [["", "Dashboard"], ["produk", "Produk"], ["kategori", "Kategori"], ["proyek", "Proyek"], ["galeri", "Galeri"], ["artikel", "Artikel"], ["testimoni", "Testimoni"], ["pesan", "Kotak Masuk"], ["pengaturan", "Pengaturan"], ["password", "Ganti Password"]];
const res: [string, string][] = [["produk", "products"], ["kategori", "categories"], ["proyek", "projects"], ["galeri", "gallery"], ["artikel", "posts"], ["testimoni", "testimonials"]];

export default function AdminApp() {
  const [user, setUser] = useState<any>(undefined); // undefined = memeriksa sesi
  useEffect(() => { document.title = "Admin | Pandawa Mebel"; api("/api/auth/me").then(setUser).catch(() => setUser(null)); }, []);
  if (user === undefined) return <p className="p-8">Memuat…</p>;
  if (!user) return <><Toaster /><Login onDone={setUser} /></>;
  const logout = async () => { await api("/api/auth/logout", { method: "POST" }); setUser(null); };
  return (
    <div className="min-h-screen md:flex">
      <Toaster />
      <aside className="bg-wood-900 p-4 text-wood-100 md:w-56 md:shrink-0">
        <p className="font-display text-lg font-bold">Admin Pandawa</p>
        <nav className="mt-4 flex flex-wrap gap-1 md:flex-col" aria-label="Menu admin">
          {menu.map(([to, l]) => <NavLink key={to} to={`/admin/${to}`} end className={({ isActive }) => `rounded px-3 py-2 text-sm ${isActive ? "bg-accent-600 text-white" : "hover:bg-wood-700"}`}>{l}</NavLink>)}
          <a href="/" className="rounded px-3 py-2 text-sm hover:bg-wood-700">Lihat situs</a>
          <button onClick={logout} className="rounded px-3 py-2 text-left text-sm hover:bg-wood-700">Keluar ({user.email})</button>
        </nav>
      </aside>
      <main className="min-w-0 flex-1 p-4 md:p-8">
        <Routes>
          <Route index element={<Dashboard />} />
          {res.map(([p, n]) => <Route key={p} path={p} element={<Resource key={n} name={n} />} />)}
          <Route path="pesan" element={<Inbox />} />
          <Route path="pengaturan" element={<SettingsPage />} />
          <Route path="password" element={<PasswordPage />} />
        </Routes>
      </main>
    </div>
  );
}
