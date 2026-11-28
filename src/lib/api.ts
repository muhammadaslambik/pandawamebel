import { useEffect, useState } from "react";

// Pembungkus fetch: cookie HttpOnly ikut terkirim otomatis
export async function api<T = any>(path: string, opts: { method?: string; body?: any } = {}): Promise<T> {
  const r = await fetch(path, {
    method: opts.method || "GET",
    credentials: "same-origin",
    headers: opts.body ? { "Content-Type": "application/json" } : undefined,
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || "Terjadi kesalahan");
  return j;
}

// Hook ambil data dengan state loading & error
export function useFetch<T = any>(path: string) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let ok = true;
    setLoading(true);
    api<T>(path)
      .then((d) => { if (ok) { setData(d); setError(""); } })
      .catch((e) => ok && setError(e.message))
      .finally(() => ok && setLoading(false));
    return () => { ok = false; };
  }, [path]);
  return { data, error, loading };
}

// Transformasi gambar ImageKit (resize + format otomatis)
export const img = (u?: string | null, w = 600) => (!u ? "" : u.startsWith("/") ? u : `${u}${u.includes("?") ? "&" : "?"}tr=w-${w},f-auto,q-80`);
export const rupiah = (n?: number | string | null) => (n ? "Rp " + Number(n).toLocaleString("id-ID") : "Hubungi kami");
