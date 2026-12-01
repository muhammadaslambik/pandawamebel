import { ReactNode, useEffect, useLayoutEffect, useRef, useState } from "react";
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

const noBar = "[scrollbar-width:none] [&::-webkit-scrollbar]:hidden";

// ===== Carousel tanpa ujung =====
// Trik: strip berisi [foto terakhir, foto 1..N, foto pertama]. Saat berhenti di salinan
// (di ujung), posisi dilompatkan diam-diam ke foto aslinya, sehingga 12/12 -> 1/12 dan 1/12 -> 12/12.
function withClones<T>(a: T[], loop: boolean): T[] {
  return loop ? [a[a.length - 1], ...a, a[0]] : a;
}

function useLoop(n: number, start = 0) {
  const ref = useRef<HTMLDivElement>(null);
  const loop = n > 1;
  const off = loop ? 1 : 0;
  const [i, setI] = useState(start);
  const pos = useRef(start + off);
  const touching = useRef(false);
  const timer = useRef<number | undefined>(undefined);

  const jump = (p: number) => {
    const el = ref.current;
    if (!el) return;
    el.style.scrollSnapType = "none"; // matikan snap sebentar agar lompatan tidak "melawan"
    el.scrollLeft = p * el.clientWidth;
    pos.current = p;
    requestAnimationFrame(() => { if (ref.current) ref.current.style.scrollSnapType = ""; });
  };

  const settle = () => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      const el = ref.current;
      if (!el || !loop || touching.current) return;
      const p = Math.round(el.scrollLeft / el.clientWidth);
      if (p === 0) jump(n);
      else if (p === n + 1) jump(1);
    }, 120);
  };

  useLayoutEffect(() => {
    jump(start + off);
    const onResize = () => jump(pos.current);
    window.addEventListener("resize", onResize);
    return () => { window.removeEventListener("resize", onResize); window.clearTimeout(timer.current); };
  }, []);

  const onScroll = () => {
    const el = ref.current;
    if (!el) return;
    const p = Math.round(el.scrollLeft / el.clientWidth);
    pos.current = p;
    setI(loop ? (p - 1 + n) % n : Math.max(0, Math.min(p, n - 1)));
    settle();
  };

  const step = (d: number) => {
    const el = ref.current;
    if (!el) return;
    const p = Math.round(el.scrollLeft / el.clientWidth);
    el.scrollTo({ left: (p + d) * el.clientWidth, behavior: "smooth" });
  };

  const props = {
    onScroll,
    onTouchStart: () => { touching.current = true; },
    onTouchEnd: () => { touching.current = false; settle(); },
    onTouchCancel: () => { touching.current = false; settle(); },
  };
  return { ref, i, loop, step, props };
}

// Layar penuh: foto berjajar tanpa jarak dalam satu strip yang mengikuti jari
// (swipe 1 jari di HP, geser 2 jari di trackpad). Panah & keyboard juga bisa. Berputar tanpa ujung.
export function Lightbox({ photos, index, onClose }: { photos: Photo[]; index: number; onClose: () => void }) {
  const n = photos.length;
  const { ref, i, loop, step, props } = useLoop(n, index);
  const slides = withClones(photos, loop);
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden"; // halaman di belakang tidak ikut bergulir
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, []);
  const arrow = "absolute top-1/2 hidden -translate-y-1/2 rounded-full bg-white/90 px-3 py-2 shadow md:block";
  return (
    <div role="dialog" aria-modal="true" aria-label="Galeri foto" className="fixed inset-0 z-50 bg-black">
      <div ref={ref} {...props} className={`flex h-full snap-x snap-mandatory overflow-x-auto overscroll-x-contain ${noBar}`}>
        {slides.map((p, k) => {
          const real = loop ? (k - 1 + n) % n : k;
          const gap = Math.abs(real - index);
          const near = Math.min(gap, n - gap) < 2;
          return (
            <div key={k} className="flex h-full w-full shrink-0 snap-center items-center justify-center">
              <img src={img(p.url, 1400)} alt={p.alt || ""} loading={near ? "eager" : "lazy"} decoding="async" draggable={false} className="max-h-full max-w-full select-none object-contain" />
            </div>
          );
        })}
      </div>
      <button onClick={onClose} className="absolute right-4 top-4 rounded bg-white/90 px-3 py-1" aria-label="Tutup">Tutup</button>
      {n > 1 && (
        <>
          <span className="absolute left-4 top-4 rounded-full bg-black/60 px-3 py-1 text-sm text-white">{i + 1}/{n}</span>
          <button onClick={() => step(-1)} className={`${arrow} left-3`} aria-label="Sebelumnya">‹</button>
          <button onClick={() => step(1)} className={`${arrow} right-3`} aria-label="Berikutnya">›</button>
        </>
      )}
    </div>
  );
}

// Foto di halaman detail: strip yang bisa digeser, klik untuk layar penuh
export function Photos({ photos }: { photos: Photo[] }) {
  if (!photos.length) return null;
  return <div className="max-w-3xl overflow-hidden rounded-xl"><Carousel photos={photos} aspect="aspect-[4/3]" /></div>;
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

// Carousel ala Instagram: foto menyambung tanpa jarak, mengikuti jari/trackpad, titik penanda & 1/N.
// Berputar tanpa ujung: setelah foto terakhir kembali ke foto pertama, dan sebaliknya.
export function Carousel({ photos, aspect = "aspect-square" }: { photos: Photo[]; aspect?: string }) {
  const n = photos.length;
  const { ref, i, loop, step, props } = useLoop(n, 0);
  const slides = withClones(photos, loop);
  const [open, setOpen] = useState(false);
  const arrow = "absolute top-1/2 hidden -translate-y-1/2 rounded-full bg-white/90 px-3 py-1 shadow md:block";
  return (
    <div className="relative">
      <div ref={ref} {...props} className={`flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain ${noBar}`}>
        {slides.map((p, k) => {
          const real = loop ? (k - 1 + n) % n : k;
          return (
            <button key={k} type="button" onClick={() => setOpen(true)} className="w-full shrink-0 snap-center" aria-label={`Perbesar foto ${real + 1} dari ${n}`}>
              <Img src={p.url} alt={p.alt} w={800} className={`${aspect} w-full select-none object-cover`} />
            </button>
          );
        })}
      </div>
      {n > 1 && (
        <>
          <span className="absolute right-3 top-3 rounded-full bg-black/60 px-2 py-0.5 text-xs text-white">{i + 1}/{n}</span>
          <button type="button" onClick={() => step(-1)} aria-label="Foto sebelumnya" className={`${arrow} left-2`}>‹</button>
          <button type="button" onClick={() => step(1)} aria-label="Foto berikutnya" className={`${arrow} right-2`}>›</button>
          {n <= 20 && <div className="absolute bottom-3 left-0 right-0 flex justify-center gap-1.5">{photos.map((_, k) => <span key={k} className={`h-1.5 w-1.5 rounded-full shadow ${k === i ? "bg-white" : "bg-white/50"}`} />)}</div>}
        </>
      )}
      {open && <Lightbox photos={photos} index={i} onClose={() => setOpen(false)} />}
    </div>
  );
}
