import { ReactNode, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { img, rupiah } from "../lib/api";

export type Photo = { url: string; alt?: string };

// Gambar lazy-load dengan transformasi ImageKit
export function Img({ src, alt = "", w = 600, className = "" }: { src?: string | null; alt?: string; w?: number; className?: string }) {
  if (!src) return <div className={`bg-wood-100 ${className}`} aria-hidden />;
  return <img src={img(src, w)} srcSet={`${img(src, Math.round(w / 2))} ${Math.round(w / 2)}w, ${img(src, w)} ${w}w`} sizes="(min-width:1024px) 33vw, 100vw" alt={alt} loading="lazy" decoding="async" className={className} />;
}

// Skeleton loading + error + data kosong
export function State({ loading, error, empty, children }: { loading: boolean; error: string; empty?: boolean; children: ReactNode }) {
  if (loading) return <div className="container-x grid gap-4 py-10 sm:grid-cols-2 lg:grid-cols-3">{[1, 2, 3].map((i) => <div key={i} className="h-56 animate-pulse rounded-xl bg-wood-100" />)}</div>;
  if (error) return <p role="alert" className="container-x py-10 text-red-700">{error}</p>;
  if (empty) return <p className="container-x py-10 text-wood-500">Belum ada data untuk ditampilkan.</p>;
  return <>{children}</>;
}

export function Lightbox({ photos, index, onClose }: { photos: Photo[]; index: number; onClose: () => void }) {
  const [i, setI] = useState(index);
  const go = (d: number) => setI((x) => (x + d + photos.length) % photos.length);
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); if (e.key === "ArrowRight") go(1); if (e.key === "ArrowLeft") go(-1); };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  });
  return (
    <div role="dialog" aria-modal="true" aria-label="Galeri foto" className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4">
      <button onClick={onClose} className="absolute right-4 top-4 rounded bg-white/90 px-3 py-1" aria-label="Tutup">Tutup</button>
      <button onClick={() => go(-1)} className="absolute left-2 rounded bg-white/90 px-3 py-2" aria-label="Sebelumnya">‹</button>
      <img src={img(photos[i].url, 1400)} alt={photos[i].alt || ""} className="max-h-full max-w-full object-contain" />
      <button onClick={() => go(1)} className="absolute right-2 rounded bg-white/90 px-3 py-2" aria-label="Berikutnya">›</button>
    </div>
  );
}

// Grid foto yang membuka lightbox
export function Photos({ photos }: { photos: Photo[] }) {
  const [open, setOpen] = useState<number | null>(null);
  if (!photos.length) return null;
  return (
    <>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        {photos.map((p, i) => (
          <button key={i} onClick={() => setOpen(i)} className="overflow-hidden rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-500" aria-label={`Perbesar foto ${i + 1}`}>
            <Img src={p.url} alt={p.alt} w={600} className="aspect-[4/3] w-full object-cover" />
          </button>
        ))}
      </div>
      {open !== null && <Lightbox photos={photos} index={open} onClose={() => setOpen(null)} />}
    </>
  );
}

export const Badge = ({ children }: { children: ReactNode }) => <span className="rounded-full bg-wood-100 px-2 py-0.5 text-xs font-medium text-wood-700">{children}</span>;

export function ProductCard({ p }: { p: any }) {
  return (
    <Link to={`/produk/${p.slug}`} className="card block transition hover:shadow-md">
      <Img src={p.images?.[0]?.url} alt={p.name} className="aspect-[4/3] w-full object-cover" />
      <div className="space-y-1 p-4">
        <Badge>{p.material}</Badge>
        <h3 className="font-semibold">{p.name}</h3>
        <p className="text-sm text-accent-600">{rupiah(p.price)}</p>
      </div>
    </Link>
  );
}

export function ProjectCard({ p }: { p: any }) {
  return (
    <Link to={`/proyek/${p.slug}`} className="card block transition hover:shadow-md">
      <Img src={p.images?.[0]?.url} alt={p.title} className="aspect-[4/3] w-full object-cover" />
      <div className="space-y-1 p-4">
        <h3 className="font-semibold">{p.title}</h3>
        <p className="text-sm text-wood-500">{[p.location, p.year].filter(Boolean).join(", ")}</p>
      </div>
    </Link>
  );
}

// Render markdown sederhana sebagai elemen React (tanpa innerHTML, aman dari XSS)
export function Md({ text }: { text: string }) {
  return (
    <div className="space-y-3 leading-relaxed">
      {text.split(/\n{2,}/).map((blk, i) => {
        const lines = blk.split("\n");
        if (blk.startsWith("## ")) return <h2 key={i} className="pt-2 font-display text-xl font-bold">{blk.slice(3)}</h2>;
        if (blk.startsWith("### ")) return <h3 key={i} className="font-semibold">{blk.slice(4)}</h3>;
        if (lines.every((l) => /^[-*] /.test(l))) return <ul key={i} className="list-disc pl-6">{lines.map((l, j) => <li key={j}>{l.slice(2)}</li>)}</ul>;
        if (lines.every((l) => /^\d+\. /.test(l))) return <ol key={i} className="list-decimal pl-6">{lines.map((l, j) => <li key={j}>{l.replace(/^\d+\. /, "")}</li>)}</ol>;
        return <p key={i}>{blk}</p>;
      })}
    </div>
  );
}

// Carousel foto ala Instagram: geser/scroll horizontal, penanda 1/N dan titik
export function Carousel({ photos }: { photos: Photo[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const [i, setI] = useState(0);
  const [open, setOpen] = useState(false);
  const go = (n: number) => { const el = ref.current; if (el) el.scrollTo({ left: n * el.clientWidth, behavior: "smooth" }); };
  const arrow = "absolute top-1/2 hidden -translate-y-1/2 rounded-full bg-white/90 px-3 py-1 shadow md:block";
  return (
    <div className="relative">
      <div ref={ref} onScroll={(e) => setI(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))} className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {photos.map((p, k) => (
          <button key={k} type="button" onClick={() => setOpen(true)} className="w-full shrink-0 snap-center" aria-label={`Perbesar foto ${k + 1} dari ${photos.length}`}>
            <Img src={p.url} alt={p.alt} w={800} className="aspect-square w-full object-cover" />
          </button>
        ))}
      </div>
      {photos.length > 1 && (
        <>
          <span className="absolute right-3 top-3 rounded-full bg-black/60 px-2 py-0.5 text-xs text-white">{i + 1}/{photos.length}</span>
          {i > 0 && <button type="button" onClick={() => go(i - 1)} aria-label="Foto sebelumnya" className={`${arrow} left-2`}>‹</button>}
          {i < photos.length - 1 && <button type="button" onClick={() => go(i + 1)} aria-label="Foto berikutnya" className={`${arrow} right-2`}>›</button>}
          <div className="absolute bottom-3 left-0 right-0 flex justify-center gap-1.5">{photos.map((_, k) => <span key={k} className={`h-1.5 w-1.5 rounded-full shadow ${k === i ? "bg-white" : "bg-white/50"}`} />)}</div>
        </>
      )}
      {open && <Lightbox photos={photos} index={i} onClose={() => setOpen(false)} />}
    </div>
  );
}
