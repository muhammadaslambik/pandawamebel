import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { useSettings, waLink } from "../lib/settings";

const nav: [string, string][] = [["/", "Beranda"], ["/tentang", "Tentang"], ["/layanan", "Layanan"], ["/produk", "Produk"], ["/proyek", "Proyek"], ["/galeri", "Galeri"], ["/artikel", "Artikel"], ["/kontak", "Kontak"]];

// Logo: ikon "P" (gambar) + nama usaha dan tagline berupa teks
function Brand({ light = false, large = false }: { light?: boolean; large?: boolean }) {
  return (
    <span className={`brand${light ? " brand-light" : ""}${large ? " brand-lg" : ""}`}>
      <img src={light ? "/logo-mark-light.png" : "/logo-mark.png"} alt="" width="256" height="256" className="brand-mark" />
      <span className="brand-text">
        <span className="brand-name">Pandawa <b>Mebel</b></span>
        <span className="brand-tag">HPL &amp; ALUMINIUM</span>
      </span>
    </span>
  );
}

export default function Layout() {
  const s = useSettings();
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); setOpen(false); }, [pathname]);
  // Data terstruktur untuk SEO lokal
  const ld = {
    "@context": "https://schema.org", "@type": "FurnitureStore", name: s.business_name || "Pandawa Mebel", description: s.tagline, logo: location.origin + "/logo.png", image: location.origin + "/hero.jpg",
    telephone: s.whatsapp ? "+" + s.whatsapp : undefined, email: s.email, openingHours: s.opening_hours, url: location.origin,
    address: { "@type": "PostalAddress", streetAddress: s.address, addressLocality: "Demak", addressRegion: "Jawa Tengah", addressCountry: "ID" },
  };
  const link = (to: string) => ({ isActive }: { isActive: boolean }) => `rounded px-3 py-2 text-sm font-medium ${isActive ? "font-semibold text-[#8f410f]" : "text-wood-700 hover:text-[#8f410f]"}`;
  return (
    <div className="site-bg flex min-h-screen flex-col">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
      <header className="site-header sticky top-0 z-40 backdrop-blur">
        <div className="container-x flex items-center justify-between py-2">
          <Link to="/" aria-label="Pandawa Mebel - Beranda" className="shrink-0"><Brand /></Link>
          <div className="flex items-center gap-1">
            <nav className="hidden md:flex" aria-label="Utama">{nav.map(([to, l]) => <NavLink key={to} to={to} end={to === "/"} className={link(to)}>{l}</NavLink>)}</nav>
            {/* Tombol akun: masuk ke panel admin (CMS) */}
            <Link to="/admin" aria-label="Masuk admin" title="Masuk admin" className="rounded-full p-1.5 text-wood-700 hover:bg-wood-100 hover:text-accent-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-500">
              <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4.4 3.6-8 8-8s8 3.6 8 8" /></svg>
            </Link>
            <button className="rounded border border-wood-300 px-3 py-1 md:hidden" onClick={() => setOpen(!open)} aria-expanded={open} aria-label="Menu">Menu</button>
          </div>
        </div>
        {open && <nav className="container-x flex flex-col pb-3 md:hidden" aria-label="Utama seluler">{nav.map(([to, l]) => <NavLink key={to} to={to} end={to === "/"} className={link(to)}>{l}</NavLink>)}</nav>}
      </header>
      <main className="flex-1"><Outlet /></main>
      <footer className="site-footer mt-16 text-wood-100">
        <div className="container-x grid gap-6 py-10 md:grid-cols-3">
          <div><Brand light large /><p className="mt-2 text-sm text-wood-300">{s.tagline}</p></div>
          <div className="text-sm"><p className="font-semibold">Alamat</p><p className="mt-2 text-wood-300">{s.address}</p><p className="mt-2 text-wood-300">{s.opening_hours}</p></div>
          <div className="text-sm"><p className="font-semibold">Hubungi kami</p>
            <a className="mt-2 block underline" href={waLink(s)} target="_blank" rel="noopener noreferrer">WhatsApp</a>
            {s.email && <a className="block underline" href={`mailto:${s.email}`}>{s.email}</a>}
            {["instagram", "facebook", "tiktok"].map((k) => s[k] && <a key={k} className="block capitalize underline" href={s[k]} target="_blank" rel="noopener noreferrer">{k}</a>)}
          </div>
        </div>
        <p className="border-t border-wood-700 py-4 text-center text-xs text-wood-300">© {new Date().getFullYear()} {s.business_name || "Pandawa Mebel"}</p>
      </footer>
      <a href={waLink(s)} target="_blank" rel="noopener noreferrer" aria-label="Chat WhatsApp" className="fixed bottom-4 right-4 z-40 rounded-full bg-green-700 px-5 py-3 font-semibold text-white shadow-lg hover:bg-green-600">WhatsApp</a>
    </div>
  );
}
