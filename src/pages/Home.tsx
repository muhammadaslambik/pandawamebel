import { Link } from "react-router-dom";
import { img, useFetch } from "../lib/api";
import { useSettings, useSeo, waLink } from "../lib/settings";
import { ProductCard, ProjectCard, State } from "../components/ui";

const steps = ["Konsultasi", "Survei", "Desain", "Produksi", "Pemasangan"];
const perks = [
  ["HPL", "Tahan gores, panas, dan air. Motif kayu atau warna solid, mudah dibersihkan."],
  ["Aluminium", "Ringan, anti karat, dan anti rayap. Cocok untuk pintu, partisi, dan rak."],
  ["Custom ukuran", "Dibuat sesuai ruangan Anda, dari rumah, kantor, toko, sampai kafe."],
];

export default function Home() {
  const s = useSettings();
  // Latar hero: gambar dari Pengaturan (admin) jika ada, jika tidak pakai /hero.jpg bawaan
  const heroSrc = /^(\/api\/media\/\d+|https:\/\/)/.test(s.hero_image || "") ? img(s.hero_image, 2000) : "/hero.jpg";
  useSeo(s.seo_title || "Pandawa Mebel | Mebel HPL & Aluminium di Demak", s.seo_description, heroSrc);
  const prods = useFetch<any[]>("/api/public/products?featured=1&limit=6");
  const projs = useFetch<any[]>("/api/public/projects?limit=3");
  const testi = useFetch<any[]>("/api/public/testimonials");
  return (
    <>
      <section className="relative overflow-hidden bg-wood-900 text-white">
        <img src={heroSrc} alt="" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-black/55 md:bg-transparent md:bg-gradient-to-r md:from-black/60 md:via-black/10 md:to-transparent" aria-hidden />
        <div className="container-x relative py-16 md:py-28">
          <div className="max-w-2xl rounded-3xl bg-black/40 p-6 shadow-2xl ring-1 ring-white/15 backdrop-blur-md md:p-10">
          <h1 className="font-display text-4xl font-bold leading-tight [text-shadow:0_2px_14px_rgba(0,0,0,.55)] md:text-5xl">{s.hero_title || "Mebel HPL & Aluminium Custom"}</h1>
          <p className="mt-4 text-base text-wood-100 [text-shadow:0_1px_8px_rgba(0,0,0,.6)] md:text-lg">{s.hero_subtitle}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href={waLink(s)} target="_blank" rel="noopener noreferrer" className="btn-primary">Konsultasi via WhatsApp</a>
            <Link to="/proyek" className="btn bg-white/10 text-white hover:bg-white/20">Lihat proyek kami</Link>
          </div>
          </div>
        </div>
      </section>
      <section className="container-x grid gap-4 py-12 md:grid-cols-3">
        {perks.map(([t, d]) => <div key={t} className="card p-5"><h2 className="font-display text-lg font-bold">{t}</h2><p className="mt-2 text-sm text-wood-700">{d}</p></div>)}
      </section>
      <section className="py-6">
        <div className="container-x flex items-end justify-between"><h2 className="h1">Produk unggulan</h2><Link to="/produk" className="text-accent-600 underline">Semua produk</Link></div>
        <State loading={prods.loading} error={prods.error} empty={!prods.data?.length}>
          <div className="container-x grid gap-4 pt-6 sm:grid-cols-2 lg:grid-cols-3">{prods.data?.map((p) => <ProductCard key={p.id} p={p} />)}</div>
        </State>
      </section>
      <section className="py-10">
        <div className="container-x flex items-end justify-between"><h2 className="h1">Proyek terbaru</h2><Link to="/proyek" className="text-accent-600 underline">Semua proyek</Link></div>
        <State loading={projs.loading} error={projs.error} empty={!projs.data?.length}>
          <div className="container-x grid gap-4 pt-6 sm:grid-cols-2 lg:grid-cols-3">{projs.data?.map((p) => <ProjectCard key={p.id} p={p} />)}</div>
        </State>
      </section>
      <section className="site-band py-12">
        <div className="container-x"><h2 className="h1">Proses kerja</h2>
          <ol className="mt-6 grid gap-3 md:grid-cols-5">{steps.map((t, i) => <li key={t} className="card p-4"><span className="text-sm text-wood-500">Langkah {i + 1}</span><p className="font-semibold">{t}</p></li>)}</ol>
        </div>
      </section>
      <section className="container-x py-12">
        <h2 className="h1">Kata pelanggan</h2>
        <State loading={testi.loading} error={testi.error} empty={!testi.data?.length}>
          <div className="mt-6 grid gap-4 md:grid-cols-3">{testi.data?.slice(0, 3).map((t) => (
            <figure key={t.id} className="card p-5"><blockquote className="text-sm">“{t.content}”</blockquote><figcaption className="mt-3 text-sm font-semibold">{t.name}<span className="block font-normal text-wood-500">{t.role}</span></figcaption></figure>
          ))}</div>
        </State>
      </section>
      <section className="container-x">
        <div className="rounded-3xl bg-gradient-to-br from-[#e07a35] via-[#b95a1e] to-[#5a4430] p-8 text-white shadow-lg md:p-12">
          <h2 className="font-display text-2xl font-bold">Punya rencana proyek mebel?</h2>
          <p className="mt-2">Ceritakan kebutuhan Anda, kami kirim estimasi biaya dan waktu pengerjaan.</p>
          <Link to="/kontak" className="btn mt-5 bg-white text-accent-600 hover:bg-wood-100">Minta penawaran</Link>
        </div>
      </section>
    </>
  );
}
