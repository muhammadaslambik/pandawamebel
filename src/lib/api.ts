import { useEffect, useState } from "react";

// Pembungkus fetch: cookie HttpOnly ikut terkirim otomatis
export async function api<T = any>(path: string, opts: { method?: string; body?: any } = {}): Promise<T> {
  const method = opts.method || "GET";
  const r = await fetch(path, {
    method,
    credentials: "same-origin",
    headers: opts.body ? { "Content-Type": "application/json" } : undefined,
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || "Terjadi kesalahan");
  if (method !== "GET") cache.clear(); // data berubah (mis. dari admin): buang cache agar tampilan selalu terbaru
  return j;
}

// ===== Cache data publik di memori browser =====
// Berpindah halaman, kembali ke halaman sebelumnya, atau membuka detail yang sudah di-prefetch jadi instan.
// < FRESH: pakai cache tanpa menghubungi server. FRESH..STALE_MAX: tampilkan cache langsung, lalu perbarui diam-diam.
const FRESH = 60_000;
const STALE_MAX = 10 * 60_000;
const cache = new Map<string, { t: number; d: any }>();
const inflight = new Map<string, Promise<any>>();
const norm = (p: string) => p.replace(/[?&]+$/, "");
const cacheable = (p: string) => p.startsWith("/api/public/");

function load<T>(path: string): Promise<T> {
  const k = norm(path);
  let p = inflight.get(k);
  if (!p) {
    p = api<T>(path).then((d) => { cache.set(k, { t: Date.now(), d }); return d; }).finally(() => inflight.delete(k));
    inflight.set(k, p);
  }
  return p;
}

// Ambil data lebih awal (mis. saat kursor/jari menyentuh tautan) supaya halaman tujuan terbuka seketika
export function prefetch(path: string) {
  if (!cacheable(path)) return;
  const c = cache.get(norm(path));
  if (c && Date.now() - c.t < FRESH) return;
  load(path).catch(() => {});
}
const ROUTE_DATA: Record<string, string[]> = {
  "/": ["/api/public/products?featured=1&limit=6", "/api/public/projects?limit=3", "/api/public/testimonials"],
  "/produk": ["/api/public/products?", "/api/public/categories"],
  "/proyek": ["/api/public/projects"],
  "/galeri": ["/api/public/gallery"],
  "/artikel": ["/api/public/posts"],
};
export const prefetchRoute = (to: string) => (ROUTE_DATA[to] || []).forEach(prefetch);

// Hook ambil data dengan state loading & error
export function useFetch<T = any>(path: string) {
  const hit = cacheable(path) ? cache.get(norm(path)) : undefined;
  const usable = !!hit && Date.now() - hit.t < STALE_MAX;
  const [data, setData] = useState<T | null>(usable ? hit!.d : null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(!usable);
  useEffect(() => {
    let ok = true;
    const use = cacheable(path);
    const c = use ? cache.get(norm(path)) : undefined;
    const age = c ? Date.now() - c.t : Infinity;
    if (c && age < STALE_MAX) {
      setData(c.d); setError(""); setLoading(false);
      if (age < FRESH) return () => { ok = false; };
    } else setLoading(true);
    (use ? load<T>(path) : api<T>(path))
      .then((d) => { if (ok) { setData(d); setError(""); } })
      .catch((e) => { if (ok && !c) setError(e.message); }) // gagal memperbarui tapi sudah ada data: tampilkan data lama
      .finally(() => ok && setLoading(false));
    return () => { ok = false; };
  }, [path]);
  return { data, error, loading };
}

// Transformasi gambar ImageKit (resize + format otomatis)
export const img = (u?: string | null, w = 600) => (!u ? "" : u.startsWith("/") ? u : `${u}${u.includes("?") ? "&" : "?"}tr=w-${w},f-auto,q-80`);
export const rupiah = (n?: number | string | null) => (n ? "Rp " + Number(n).toLocaleString("id-ID") : "Hubungi kami");
