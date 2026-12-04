import { useEffect, useRef, useState } from "react";

type T = { id: number; name: string; role?: string; content: string };

// Testimoni: barisan kartu yang bisa digeser kiri-kanan (jari di HP, trackpad, atau tombol panah di layar lebar).
// Menampilkan semua testimoni; 1 kartu di HP, 2 di tablet, 3 di layar lebar.
export default function Testimonials({ items }: { items: T[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const [st, setSt] = useState({ start: true, end: true, can: false });

  // Dipanggil di setiap event scroll: state hanya diubah bila nilainya benar-benar berbeda (tanpa render ulang berulang)
  const check = () => {
    const el = ref.current;
    if (!el) return;
    const next = { start: el.scrollLeft <= 4, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 4, can: el.scrollWidth > el.clientWidth + 4 };
    setSt((p) => (p.start === next.start && p.end === next.end && p.can === next.can ? p : next));
  };
  useEffect(() => {
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, [items.length]);

  // Geser sebesar satu kartu (lebar kartu + jarak 1rem)
  const go = (d: number) => {
    const el = ref.current;
    if (!el) return;
    const card = el.querySelector("figure");
    const w = card ? card.getBoundingClientRect().width + 16 : el.clientWidth;
    el.scrollBy({ left: d * w, behavior: "smooth" });
  };

  const arrow = "absolute top-1/2 hidden -translate-y-1/2 rounded-full bg-white/95 px-3 py-2 shadow-md transition hover:bg-white disabled:opacity-40 md:block";
  return (
    <div className="relative">
      <div
        ref={ref}
        onScroll={check}
        tabIndex={0}
        role="region"
        aria-label="Testimoni pelanggan, geser untuk melihat lainnya"
        className="flex snap-x snap-mandatory gap-4 overflow-x-auto overscroll-x-contain scroll-smooth pb-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-500 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {items.map((t) => (
          <figure key={t.id} className="card w-[85%] shrink-0 snap-start p-5 sm:w-[calc((100%-1rem)/2)] md:w-[calc((100%-2rem)/3)]">
            <blockquote className="text-sm">“{t.content}”</blockquote>
            <figcaption className="mt-3 text-sm font-semibold">{t.name}<span className="block font-normal text-wood-500">{t.role}</span></figcaption>
          </figure>
        ))}
      </div>
      {st.can && (
        <>
          <button type="button" onClick={() => go(-1)} disabled={st.start} aria-label="Testimoni sebelumnya" className={`${arrow} left-1`}>‹</button>
          <button type="button" onClick={() => go(1)} disabled={st.end} aria-label="Testimoni berikutnya" className={`${arrow} right-1`}>›</button>
        </>
      )}
    </div>
  );
}
