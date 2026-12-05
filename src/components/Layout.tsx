import { ReactNode, useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { useSettings, waLink } from "../lib/settings";
import { prefetchRoute } from "../lib/api";

const nav: [string, string][] = [["/", "Beranda"], ["/tentang", "Tentang"], ["/layanan", "Layanan"], ["/produk", "Produk"], ["/proyek", "Proyek"], ["/galeri", "Galeri"], ["/artikel", "Artikel"], ["/kontak", "Kontak"]];

// Logo: ikon "P" (gambar) + nama usaha dan tagline berupa teks
function Brand({ light = false, large = false }: { light?: boolean; large?: boolean }) {
  return (
    <span className={`brand${light ? " brand-light" : ""}${large ? " brand-lg" : ""}`}>
      <img src={light ? "/logo-mark-light.png" : "/logo-mark.png"} alt="" width="256" height="256" loading={light ? "lazy" : "eager"} decoding="async" className="brand-mark" />
      <span className="brand-text">
        <span className="brand-name">Pandawa <b>Mebel</b></span>
        <span className="brand-tag">HPL &amp; ALUMINIUM</span>
      </span>
    </span>
  );
}

// ===== Ikon sosial (SVG inline, tanpa sumber eksternal sehingga aman dengan CSP) =====
const stroke = (c: ReactNode) => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{c}</svg>
);
const solid = (d: string) => (
  <svg viewBox="0 0 24 24" width="19" height="19" fill="currentColor" aria-hidden="true"><path d={d} /></svg>
);

const ICONS: Record<string, ReactNode> = {
  whatsapp: stroke(<><path d="M3 21l1.65-4.9A9 9 0 1 1 8 19.4L3 21z" /><path d="M9 8c0 3.5 3.5 7 7 7l1-1.6-2.1-1.2-1 .8c-1-.4-2-1.4-2.4-2.4l.8-1L10.2 7 9 8z" /></>),
  instagram: stroke(<><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" /></>),
  facebook: stroke(<path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />),
  tiktok: solid("M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z"),
  twitter: solid("M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"),
  youtube: stroke(<><path d="M22.54 6.42a2.78 2.78 0 0 0-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 0 0-1.94 2A29 29 0 0 0 1 11.75a29 29 0 0 0 .46 5.33A2.78 2.78 0 0 0 3.4 19c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 0 0 1.94-2 29 29 0 0 0 .46-5.25 29 29 0 0 0-.46-5.33z" /><path d="M9.75 15.02l5.75-3.27-5.75-3.27v6.54z" /></>),
  email: stroke(<><path d="M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z" /><path d="M22 6l-10 7L2 6" /></>),
};
const LABELS: Record<string, string> = { whatsapp: "WhatsApp", instagram: "Instagram", facebook: "Facebook", tiktok: "TikTok", twitter: "X", youtube: "YouTube", email: "Email" };

// Warna asli tiap platform (dipakai jika Pengaturan -> Gaya ikon sosial = Berwarna)
const BRAND: Record<string, string> = {
  whatsapp: "#25D366",
  instagram: "linear-gradient(45deg,#f58529,#dd2a7b 55%,#8134af)",
  facebook: "#1877F2",
  tiktok: "#000000",
  twitter: "#000000",
  youtube: "#FF0000",
  email: "#B95A1E",
};

// Pastikan link sosial punya https:// (kalau admin hanya mengetik "instagram.com/akun")
const ext = (u: string) => (/^https?:\/\//i.test(u) ? u : "https://" + u.replace(/^\/+/, ""));

function Socials({ s }: { s: Record<string, string> }) {
  const color = s.social_style === "color"; // default: hitam putih
  const items: [string, string][] = [["whatsapp", waLink(s as any)]];
  if (s.email) items.push(["email", `mailto:${s.email}`]);
  for (const k of ["instagram", "facebook", "tiktok", "twitter", "youtube"]) if (s[k]) items.push([k, ext(s[k])]);
  return (
    <div className="mt-3 flex flex-wrap gap-2">
      {items.map(([k, href]) => (
        <a
          key={k}
          href={href}
          {...(k === "email" ? {} : { target: "_blank", rel: "noopener noreferrer" })}
          aria-label={LABELS[k]}
          style={color ? { background: BRAND[k] } : undefined}
          className={`group relative inline-flex h-10 w-10 items-center justify-center rounded-full border transition focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-500 ${color ? "border-white/25 text-white hover:scale-110" : "border-wood-700 bg-white/5 text-wood-100 hover:border-transparent hover:bg-accent-500 hover:text-white"}`}
        >
          {ICONS[k]}
          <span role="tooltip" className="pointer-events-none absolute -top-9 left-1/2 -translate-x-1/2 whitespace-nowrap rounded bg-black px-2 py-1 text-xs font-medium text-white opacity-0 shadow transition group-hover:opacity-100 group-focus-visible:opacity-100">{LABELS[k]}</span>
        </a>
      ))}
    </div>
  );
}

export default function Layout() {
  const s = useSettings();
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); setOpen(false); }, [pathname]);
  useEffect(() => { if (!open) return; const k = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); }; window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [open]);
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
      {open && <div className="fixed inset-0 z-30 md:hidden" onClick={() => setOpen(false)} aria-hidden="true" />}
      <header className="site-header sticky top-0 z-40">
        <div className="container-x flex items-center justify-between py-2">
          <Link to="/" aria-label="Pandawa Mebel - Beranda" className="shrink-0"><Brand /></Link>
          <div className="flex items-center gap-1">
            <nav className="hidden md:flex" aria-label="Utama">{nav.map(([to, l]) => <NavLink key={to} to={to} end={to === "/"} className={link(to)} onPointerEnter={() => prefetchRoute(to)} onFocus={() => prefetchRoute(to)}>{l}</NavLink>)}</nav>
            {/* Tombol akun: masuk ke panel admin (CMS) */}
            <Link to="/admin" aria-label="Masuk admin" title="Masuk admin" className="rounded-full p-1.5 text-wood-700 hover:bg-wood-100 hover:text-accent-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-500">
              <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4.4 3.6-8 8-8s8 3.6 8 8" /></svg>
            </Link>
            <button className="rounded border border-wood-300 px-3 py-1 md:hidden" onClick={() => setOpen(!open)} aria-expanded={open} aria-label="Menu">Menu</button>
          </div>
        </div>
        {open && <nav className="container-x flex flex-col pb-3 md:hidden" aria-label="Utama seluler">{nav.map(([to, l]) => <NavLink key={to} to={to} end={to === "/"} className={link(to)} onPointerEnter={() => prefetchRoute(to)} onFocus={() => prefetchRoute(to)}>{l}</NavLink>)}</nav>}
      </header>
      <main className="flex-1"><Outlet /></main>
      <footer className="site-footer mt-16 text-wood-100">
        <div className="container-x grid gap-6 py-10 md:grid-cols-3">
          <div><Brand light large /><p className="mt-2 text-sm text-wood-300">{s.tagline}</p></div>
          <div className="text-sm"><p className="font-semibold">Alamat</p><p className="mt-2 text-wood-300">{s.address}</p><p className="mt-2 text-wood-300">{s.opening_hours}</p></div>
          <div className="text-sm"><p className="font-semibold">Hubungi kami</p>
            <Socials s={s as any} />
          </div>
        </div>
        <p className="border-t border-wood-700 py-4 text-center text-xs text-wood-300">© {new Date().getFullYear()} {s.business_name || "Pandawa Mebel"}</p>
      </footer>
      <a href={waLink(s)} target="_blank" rel="noopener noreferrer" aria-label="Chat WhatsApp" className={`fixed bottom-4 right-4 z-40 rounded-full bg-green-700 px-5 py-3 font-semibold text-white shadow-lg hover:bg-green-600 ${open ? "pointer-events-none" : ""}`}>WhatsApp</a>
    </div>
  );
}
