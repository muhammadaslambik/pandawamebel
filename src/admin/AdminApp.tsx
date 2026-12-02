import { FormEvent, useEffect, useState } from "react";
import { Routes, Route, NavLink, Link, useLocation, useNavigate } from "react-router-dom";
import { api } from "../lib/api";
import { Toaster } from "./bits";
import { Icon } from "./icons";
import Resource from "./Resource";
import DomainsPage from "./Domains";
import { AdminsPage, Dashboard, Inbox, Login, PasswordPage, SettingsPage } from "./pages";

type Item = [string, string, string]; // [path, label, ikon]
const groups: { label: string; items: Item[] }[] = [
  { label: "Konten", items: [["", "Dashboard", "dashboard"], ["produk", "Produk", "box"], ["kategori", "Kategori", "tag"], ["proyek", "Proyek", "briefcase"], ["galeri", "Galeri", "image"], ["artikel", "Artikel", "file"], ["testimoni", "Testimoni", "quote"]] },
  { label: "Pesan", items: [["pesan", "Kotak Masuk", "inbox"]] },
  { label: "Akun", items: [["pengaturan", "Pengaturan Situs", "settings"], ["pengguna", "Kelola Admin", "users"], ["domain", "Domain", "globe"], ["password", "Ganti Password", "key"]] },
];
const res: [string, string][] = [["produk", "products"], ["kategori", "categories"], ["proyek", "projects"], ["galeri", "gallery"], ["artikel", "posts"], ["testimoni", "testimonials"]];

export default function AdminApp() {
  const [user, setUser] = useState<any>(undefined); // undefined = memeriksa sesi
  const [theme, setTheme] = useState<string>(() => { try { return localStorage.getItem("pm_admin_theme") || "dark"; } catch { return "dark"; } });
  const [drawer, setDrawer] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [unread, setUnread] = useState(0);
  const [q, setQ] = useState("");
  const { pathname } = useLocation();
  const nav = useNavigate();

  useEffect(() => {
    document.title = "Admin | Pandawa Mebel";
    if (!document.getElementById("pm-admin-font")) {
      const l = document.createElement("link");
      l.id = "pm-admin-font"; l.rel = "stylesheet";
      l.href = "https://fonts.googleapis.com/css2?family=Playfair+Display:wght@600;700&display=swap";
      document.head.appendChild(l);
    }
    api("/api/auth/me").then(setUser).catch(() => setUser(null));
  }, []);
  useEffect(() => {
    setDrawer(false);
    if (user) api("/api/admin/stats").then((s) => setUnread(s.messages || 0)).catch(() => {});
  }, [pathname, user]);

  const toggleTheme = () => { const t = theme === "dark" ? "light" : "dark"; setTheme(t); try { localStorage.setItem("pm_admin_theme", t); } catch { /* abaikan */ } };
  const logout = async () => { await api("/api/auth/logout", { method: "POST" }); setUser(null); };
  const menu = () => (window.innerWidth >= 768 ? setCollapsed((c) => !c) : setDrawer((d) => !d));
  const search = (e: FormEvent) => { e.preventDefault(); nav(`/admin/produk?q=${encodeURIComponent(q.trim())}`); };

  if (user === undefined) return <div className="admin" data-theme={theme}><p className="p-8">Memuat…</p></div>;
  if (!user) return <div className="admin" data-theme={theme}><Toaster /><Login onDone={setUser} /></div>;

  return (
    <div className="admin" data-theme={theme}>
      <Toaster />
      {drawer && <div className="fixed inset-0 z-30 bg-black/60 md:hidden" onClick={() => setDrawer(false)} aria-hidden />}
      <aside className={`adm-side fixed inset-y-0 left-0 z-40 flex w-64 flex-col transition-transform duration-200 ${drawer ? "translate-x-0" : "-translate-x-full"} ${collapsed ? "md:-translate-x-full" : "md:translate-x-0"}`}>
        <div className="flex items-center justify-between px-4 py-5">
          <div className="flex items-center gap-3">
            <img src="/logo-mark.png" alt="" className="h-10 w-10 shrink-0" />
            <div><p className="serif text-lg font-bold leading-tight text-white">Pandawa Mebel</p><p className="text-[10px] font-semibold uppercase tracking-[0.25em]" style={{ color: "#e6b65f" }}>CMS</p></div>
          </div>
          <button className="adm-icon md:hidden" style={{ color: "#cdbca2" }} onClick={() => setDrawer(false)} aria-label="Tutup menu"><Icon n="x" /></button>
        </div>
        <nav className="flex-1 overflow-y-auto px-3 pb-4" aria-label="Menu admin">
          {groups.map((g) => (
            <div key={g.label}>
              <p className="adm-label">{g.label}</p>
              {g.items.map(([to, label, ic]) => (
                <NavLink key={to} to={`/admin/${to}`} end className="adm-nav">
                  <Icon n={ic} size={19} /><span className="flex-1">{label}</span>
                  {to === "pesan" && unread > 0 && <span className="adm-dot">{unread}</span>}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <div className="m-3 flex items-center gap-3 rounded-2xl p-3" style={{ background: "#241a11" }}>
          <span className="adm-avatar shrink-0">{(user.name || user.email || user.phone || "A")[0].toUpperCase()}</span>
          <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold text-white">{user.name || "Admin"}</p><p className="truncate text-xs" style={{ color: "#a8957d" }}>{user.email || user.phone}</p></div>
          <button onClick={logout} className="adm-icon" style={{ color: "#cdbca2" }} aria-label="Keluar" title="Keluar"><Icon n="logout" size={18} /></button>
        </div>
      </aside>

      <div className={collapsed ? "md:pl-0" : "md:pl-64"}>
        <header className="adm-top sticky top-0 z-20 flex items-center gap-2 px-4 py-3 md:px-8">
          <button className="adm-icon" onClick={menu} aria-label="Buka/tutup menu"><Icon n="menu" /></button>
          <form onSubmit={search} className="adm-search hidden max-w-md flex-1 items-center gap-2 px-4 py-2 md:flex">
            <Icon n="search" size={17} className="text-wood-500" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari produk…" aria-label="Cari produk" className="text-sm" />
          </form>
          <div className="ml-auto flex items-center gap-1">
            <button className="adm-icon" onClick={toggleTheme} aria-label="Ganti tema" title="Ganti tema"><Icon n={theme === "dark" ? "sun" : "moon"} /></button>
            <Link to="/admin/pesan" className="adm-icon" aria-label="Pesan masuk" title="Pesan masuk">
              <Icon n="bell" />{unread > 0 && <span className="adm-dot absolute -right-0.5 -top-0.5">{unread}</span>}
            </Link>
            <a href="/" className="btn-ghost ml-1 inline-flex whitespace-nowrap !rounded-full !px-3 !py-1.5 text-xs sm:!px-4 sm:text-sm">Lihat Situs <Icon n="external" size={14} className="ml-1" /></a>
            <Link to="/admin/password" className="adm-avatar ml-1" aria-label="Akun saya" title="Akun saya">{(user.name || user.email || user.phone || "A")[0].toUpperCase()}</Link>
          </div>
        </header>
        <main className="min-w-0 p-4 md:p-8">
          <Routes>
            <Route index element={<Dashboard />} />
            {res.map(([p, n]) => <Route key={p} path={p} element={<Resource key={n} name={n} />} />)}
            <Route path="pesan" element={<Inbox />} />
            <Route path="pengaturan" element={<SettingsPage />} />
            <Route path="pengguna" element={<AdminsPage />} />
            <Route path="domain" element={<DomainsPage />} />
            <Route path="password" element={<PasswordPage />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}
