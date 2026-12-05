import { createContext, useContext, useEffect, useMemo, ReactNode } from "react";
import { useFetch } from "./api";

type S = Record<string, string>;
const Ctx = createContext<S>({});
export const useSettings = () => useContext(Ctx);
export function SettingsProvider({ children }: { children: ReactNode }) {
  const { data } = useFetch<S>("/api/public/settings");
  // Pengaturan terakhir disimpan di browser: kunjungan berikutnya langsung tampil benar (tanpa teks berganti setelah data tiba)
  const saved = useMemo<S>(() => { try { return JSON.parse(localStorage.getItem("pm_settings_v1") || "{}"); } catch { return {}; } }, []);
  useEffect(() => { if (data) { try { localStorage.setItem("pm_settings_v1", JSON.stringify(data)); } catch { /* abaikan */ } } }, [data]);
  return <Ctx.Provider value={data || saved}>{children}</Ctx.Provider>;
}
export const waLink = (s: S, text = "Halo Pandawa Mebel, saya ingin konsultasi.") =>
  `https://wa.me/${s.whatsapp || ""}?text=${encodeURIComponent(text)}`;

// SEO per halaman: title, description, Open Graph
export function useSeo(title: string, desc?: string, image?: string) {
  const prim = (useSettings().primary_domain || "").toLowerCase();
  useEffect(() => {
    document.title = title;
    const set = (attr: string, key: string, val?: string) => {
      if (!val) return;
      let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
      if (!el) { el = document.createElement("meta"); el.setAttribute(attr, key); document.head.appendChild(el); }
      el.content = val;
    };
    set("name", "description", desc);
    set("property", "og:title", title);
    set("property", "og:description", desc);
    set("property", "og:image", image && image.startsWith("/") ? location.origin + image : image);
    set("property", "og:type", "website");
    // Domain utama (dipilih di CMS, menu Domain) jadi alamat kanonis agar tidak dianggap dobel dengan pages.dev
    if (/^[a-z0-9.-]+\.[a-z]{2,}$/.test(prim)) {
      const url = "https://" + prim + location.pathname;
      let c = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
      if (!c) { c = document.createElement("link"); c.rel = "canonical"; document.head.appendChild(c); }
      c.href = url;
      set("property", "og:url", url);
    }
  }, [title, desc, image, prim]);
}
