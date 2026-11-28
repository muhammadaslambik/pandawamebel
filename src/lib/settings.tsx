import { createContext, useContext, useEffect, ReactNode } from "react";
import { useFetch } from "./api";

type S = Record<string, string>;
const Ctx = createContext<S>({});
export const useSettings = () => useContext(Ctx);
export function SettingsProvider({ children }: { children: ReactNode }) {
  const { data } = useFetch<S>("/api/public/settings");
  return <Ctx.Provider value={data || {}}>{children}</Ctx.Provider>;
}
export const waLink = (s: S, text = "Halo Pandawa Mebel, saya ingin konsultasi.") =>
  `https://wa.me/${s.whatsapp || ""}?text=${encodeURIComponent(text)}`;

// SEO per halaman: title, description, Open Graph
export function useSeo(title: string, desc?: string, image?: string) {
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
  }, [title, desc, image]);
}
