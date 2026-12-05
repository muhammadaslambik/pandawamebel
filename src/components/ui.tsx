import { ReactNode, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { img, prefetch, rupiah } from "../lib/api";
import { isImg, parseEmbed, type MediaItem } from "../lib/embed";

export type Photo = MediaItem;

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

// ===== Pemutar video (file atau embed) =====
const SANDBOX = "allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-presentation allow-forms";

function Placeholder({ p }: { p: Photo }) {
  const e = p.kind === "embed" ? parseEmbed(p.url) : null;
  return (
    <div className="relative flex h-full w-full items-center justify-center bg-black">
      {e?.thumb && <img src={e.thumb} alt="" className="absolute inset-0 h-full w-full object-cover opacity-70" />}
      <span className="relative rounded-full bg-white/90 px-4 py-2 text-sm font-semibold text-black">▶ {e?.provider || "Video"}</span>
    </div>
  );
}

// Mengisi penuh elemen induk. Embed (iframe) hanya dimuat saat slide aktif, jadi:
// tidak berat saat halaman dibuka, dan video berhenti sendiri saat digeser.
function Player({ p, active }: { p: Photo; active: boolean }) {
  if (p.kind === "video") return <video src={p.url} controls playsInline preload="metadata" className="h-full w-full bg-black object-contain" />;
  const e = p.kind === "embed" ? parseEmbed(p.url) : null;
  if (!e) return <div className="flex h-full w-full items-center justify-center bg-black text-sm text-white/70">Video tidak tersedia</div>;
  if (!active) return <Placeholder p={p} />;
  return (
    <div className="flex h-full w-full items-center justify-center bg-black">
      <iframe
        src={e.src}
        title={`Video ${e.provider}`}
        loading="lazy"
        sandbox={SANDBOX}
        allow="autoplay; encrypted-media; picture-in-picture; fullscreen; clipboard-write"
        allowFullScreen
        referrerPolicy="strict-origin-when-cross-origin"
        style={e.vertical ? { aspectRatio: e.ratio } : undefined}
        className={e.vertical ? "h-full max-w-full border-0" : "h-full w-full border-0"}
      />
    </div>
  );
}

// Latar hero: gambar, lalu (opsional) video file atau YouTube di atasnya. Berhenti jika pengguna memilih "kurangi gerakan".
export function HeroBg({ src, video }: { src: string; video?: string }) {
  const [still, setStill] = useState(false);
  useEffect(() => { setStill(!!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches); }, []);
  const file = /^\/api\/media\/\d+$/.test(video || "");
  const yt = !file && video ? parseEmbed(video, { autoplay: true }) : null;
  return (
    <>
      <img src={src} alt="" {...({ fetchpriority: "high" } as any)} className="absolute inset-0 h-full w-full object-cover" />
      {!still && file && <video src={video} poster={src} autoPlay muted loop playsInline preload="metadata" className="absolute inset-0 h-full w-full object-cover" />}
      {!still && yt && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
          <iframe
            src={yt.src}
            title="Video latar"
            tabIndex={-1}
            sandbox={SANDBOX}
            allow="autoplay; encrypted-media"
            referrerPolicy="strict-origin-when-cross-origin"
            className="absolute left-1/2 top-1/2 h-[max(56.25vw,100vh)] w-[max(100vw,177.78vh)] -translate-x-1/2 -translate-y-1/2 border-0"
          />
        </div>
      )}
    </>
  );
}

// Sampul kartu: gambar pertama; kalau hanya ada video, pakai pratinjau YouTube atau kotak gelap bertanda putar
export function Cover({ images, alt = "", className = "" }: { images?: Photo[]; alt?: string; className?: string }) {
  const list = images || [];
  const first = list.find((p) => isImg(p) && p.url);
  if (first) return <Img src={first.url} alt={alt} className={className} />;
  const vid = list[0];
  const e = vid?.kind === "embed" ? parseEmbed(vid.url) : null;
  if (e?.thumb) return <img src={e.thumb} alt={alt} loading="lazy" decoding="async" className={className} />;
  return <div className={`flex items-center justify-center bg-wood-900 text-white/80 ${className}`} aria-hidden>{vid ? "▶ Video" : ""}</div>;
}

// ===== Carousel tanpa ujung =====
// Trik: strip berisi [salinan foto terakhir, foto 1..N, salinan foto pertama]. Saat berhenti di salinan
// (di ujung), posisi dilompatkan diam-diam ke foto aslinya, sehingga 12/12 -> 1/12 dan 1/12 -> 12/12.
type Slide = { p: Photo; clone: boolean; real: number };
// Jarak antar item pada putaran (dari item terakhir ke pertama = 1)
const circ = (a: number, b: number, n: number) => { const d = Math.abs(a - b); return Math.min(d, n - d); };
function toSlides(a: Photo[], loop: boolean): Slide[] {
  const n = a.length;
  const base = a.map((p, k) => ({ p, clone: false, real: k }));
  return loop ? [{ p: a[n - 1], clone: true, real: n - 1 }, ...base, { p: a[0], clone: true, real: 0 }] : base;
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

  // Video file yang sedang diputar dijeda saat pindah slide
  useEffect(() => { ref.current?.querySelectorAll("video").forEach((v) => v.pause()); }, [i]);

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

// Jika ada video, panah selalu tampil (di HP juga), karena menggeser di atas pemutar video tidak selalu bisa
const arrowCls = (hasMedia: boolean) => `absolute top-1/2 -translate-y-1/2 rounded-full bg-white/90 shadow ${hasMedia ? "" : "hidden md:block"}`;

// Layar penuh: foto/video berjajar tanpa jarak dalam satu strip yang mengikuti jari
// (swipe 1 jari di HP, geser 2 jari di trackpad). Panah & keyboard juga bisa. Berputar tanpa ujung.
export function Lightbox({ photos, index, onClose }: { photos: Photo[]; index: number; onClose: () => void }) {
  const n = photos.length;
  const { ref, i, loop, step, props } = useLoop(n, index);
  const slides = toSlides(photos, loop);
  const hasMedia = photos.some((p) => !isImg(p));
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
  return (
    <div role="dialog" aria-modal="true" aria-label="Galeri foto" className="fixed inset-0 z-50 bg-black">
      <div ref={ref} {...props} className={`flex h-full snap-x snap-mandatory overflow-x-auto overscroll-x-contain ${noBar}`}>
        {slides.map((s, k) => {
          const gap = Math.abs(s.real - i);
          const near = Math.min(gap, n - gap) < 2;
          return (
            <div key={k} className="flex h-full w-full shrink-0 snap-center items-center justify-center">
              {isImg(s.p) ? (
                near ? <img src={img(s.p.url, 1400)} alt={s.p.alt || ""} decoding="async" draggable={false} className="max-h-full max-w-full select-none object-contain" /> : <div className="h-full w-full" aria-hidden />
              ) : (
                <div className="h-[75vh] w-full max-w-4xl px-2">{s.clone ? <Placeholder p={s.p} /> : <Player p={s.p} active={s.real === i} />}</div>
              )}
            </div>
          );
        })}
      </div>
      <button onClick={onClose} className="absolute right-4 top-4 rounded bg-white/90 px-3 py-1" aria-label="Tutup">Tutup</button>
      {n > 1 && (
        <>
          <span className="absolute left-4 top-4 rounded-full bg-black/60 px-3 py-1 text-sm text-white">{i + 1}/{n}</span>
          <button onClick={() => step(-1)} className={`${arrowCls(hasMedia)} left-3 px-3 py-2`} aria-label="Sebelumnya">‹</button>
          <button onClick={() => step(1)} className={`${arrowCls(hasMedia)} right-3 px-3 py-2`} aria-label="Berikutnya">›</button>
        </>
      )}
    </div>
  );
}

// Foto di halaman detail: strip yang bisa digeser, klik foto untuk layar penuh
export function Photos({ photos }: { photos: Photo[] }) {
  if (!photos.length) return null;
  return <div className="max-w-3xl overflow-hidden rounded-xl"><Carousel photos={photos} aspect="aspect-[4/3]" /></div>;
}

export const Badge = ({ children }: { children: ReactNode }) => <span className="rounded-full bg-wood-100 px-2 py-0.5 text-xs font-medium text-wood-700">{children}</span>;

export function ProductCard({ p }: { p: any }) {
  return (
    <Link to={`/produk/${p.slug}`} onPointerEnter={() => prefetch(`/api/public/products/${p.slug}`)} className="card block transition hover:shadow-md">
      <Cover images={p.images} alt={p.name} className="aspect-[4/3] w-full object-cover" />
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
    <Link to={`/proyek/${p.slug}`} onPointerEnter={() => prefetch(`/api/public/projects/${p.slug}`)} className="card block transition hover:shadow-md">
      <Cover images={p.images} alt={p.title} className="aspect-[4/3] w-full object-cover" />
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

// Carousel ala Instagram: foto dan video menyambung tanpa jarak, mengikuti jari/trackpad, titik penanda & 1/N.
// Berputar tanpa ujung: setelah item terakhir kembali ke item pertama, dan sebaliknya.
export function Carousel({ photos, aspect = "aspect-square" }: { photos: Photo[]; aspect?: string }) {
  const n = photos.length;
  const { ref, i, loop, step, props } = useLoop(n, 0);
  const slides = toSlides(photos, loop);
  const hasMedia = photos.some((p) => !isImg(p));
  const [open, setOpen] = useState(false);
  // Awalnya hanya foto yang tampil yang diunduh. Begitu kursor/jari menyentuh carousel, foto di sebelahnya ikut dimuat.
  const [warm, setWarm] = useState(false);
  const show = (r: number) => r === i || (warm && circ(r, i, n) <= 1);
  return (
    <div className="relative" onPointerEnter={() => setWarm(true)} onFocus={() => setWarm(true)}>
      <div ref={ref} {...props} className={`flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain ${noBar}`}>
        {slides.map((s, k) =>
          isImg(s.p) ? (
            <button key={k} type="button" onClick={() => setOpen(true)} className="w-full shrink-0 snap-center" aria-label={`Perbesar foto ${s.real + 1} dari ${n}`}>
              <Img src={show(s.real) ? s.p.url : null} alt={s.p.alt} w={800} className={`${aspect} w-full select-none object-cover`} />
            </button>
          ) : (
            <div key={k} className={`relative w-full shrink-0 snap-center ${aspect}`}>
              <div className="absolute inset-0">{s.clone ? <Placeholder p={s.p} /> : <Player p={s.p} active={s.real === i} />}</div>
            </div>
          )
        )}
      </div>
      {n > 1 && (
        <>
          <span className="pointer-events-none absolute right-3 top-3 rounded-full bg-black/60 px-2 py-0.5 text-xs text-white">{i + 1}/{n}</span>
          <button type="button" onClick={() => step(-1)} aria-label="Sebelumnya" className={`${arrowCls(hasMedia)} left-2 px-3 py-1`}>‹</button>
          <button type="button" onClick={() => step(1)} aria-label="Berikutnya" className={`${arrowCls(hasMedia)} right-2 px-3 py-1`}>›</button>
          {n <= 20 && <div className="pointer-events-none absolute bottom-3 left-0 right-0 flex justify-center gap-1.5">{photos.map((_, k) => <span key={k} className={`h-1.5 w-1.5 rounded-full shadow ${k === i ? "bg-white" : "bg-white/50"}`} />)}</div>}
        </>
      )}
      {open && <Lightbox photos={photos} index={i} onClose={() => setOpen(false)} />}
    </div>
  );
}
