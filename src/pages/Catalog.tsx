import { Link, useParams, useSearchParams } from "react-router-dom";
import { useFetch, rupiah } from "../lib/api";
import { coverUrl } from "../lib/embed";
import { useSettings, useSeo, waLink } from "../lib/settings";
import { Badge, Carousel, Img, Photos, ProductCard, ProjectCard, State } from "../components/ui";

export function Products() {
  useSeo("Katalog Produk Mebel HPL & Aluminium | Pandawa Mebel", "Kitchen set, lemari, backdrop TV, dan partisi aluminium custom di Demak.");
  const [sp, setSp] = useSearchParams();
  const qs = ["q", "category", "material"].filter((k) => sp.get(k)).map((k) => `${k}=${encodeURIComponent(sp.get(k)!)}`).join("&");
  const { data, error, loading } = useFetch<any[]>(`/api/public/products?${qs}`);
  const cats = useFetch<any[]>("/api/public/categories");
  const set = (k: string, v: string) => { const n = new URLSearchParams(sp); v ? n.set(k, v) : n.delete(k); setSp(n); };
  return (
    <div className="container-x py-10">
      <h1 className="h1">Produk</h1>
      <div className="mt-6 grid gap-3 md:grid-cols-3">
        <input className="input" type="search" placeholder="Cari produk…" aria-label="Cari produk" defaultValue={sp.get("q") || ""} onChange={(e) => set("q", e.target.value)} />
        <select className="input" aria-label="Kategori" value={sp.get("category") || ""} onChange={(e) => set("category", e.target.value)}>
          <option value="">Semua kategori</option>{cats.data?.map((c) => <option key={c.id} value={c.slug}>{c.name}</option>)}
        </select>
        <select className="input" aria-label="Bahan" value={sp.get("material") || ""} onChange={(e) => set("material", e.target.value)}>
          <option value="">Semua bahan</option><option>HPL</option><option>Aluminium</option><option>Kombinasi</option>
        </select>
      </div>
      <State loading={loading} error={error} empty={!data?.length}>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{data?.map((p) => <ProductCard key={p.id} p={p} />)}</div>
      </State>
    </div>
  );
}

export function ProductDetail() {
  const { slug } = useParams();
  const s = useSettings();
  const { data: p, error, loading } = useFetch<any>(`/api/public/products/${slug}`);
  useSeo(p ? `${p.name} | Pandawa Mebel` : "Produk | Pandawa Mebel", p?.description?.slice(0, 155), coverUrl(p?.images));
  return (
    <div className="container-x py-10">
      <State loading={loading} error={error}>
        {p && <>
          <Link to="/produk" className="text-sm text-accent-600 underline">← Semua produk</Link>
          <div className="mt-4 flex flex-wrap items-center gap-2"><Badge>{p.material}</Badge>{p.category_name && <Badge>{p.category_name}</Badge>}</div>
          <h1 className="h1 mt-2">{p.name}</h1>
          <p className="mt-1 text-lg text-accent-600">{rupiah(p.price)}</p>
          <div className="mt-6"><Photos photos={p.images || []} /></div>
          <p className="mt-6 max-w-2xl whitespace-pre-line">{p.description}</p>
          {p.specs?.length > 0 && <dl className="mt-6 max-w-lg divide-y divide-wood-200 rounded-xl border border-wood-200 bg-white">{p.specs.map((x: any, i: number) => <div key={i} className="flex justify-between p-3 text-sm"><dt className="text-wood-500">{x.label}</dt><dd className="font-medium">{x.value}</dd></div>)}</dl>}
          <a href={waLink(s, `Halo Pandawa Mebel, saya tertarik dengan ${p.name}.`)} target="_blank" rel="noopener noreferrer" className="btn-primary mt-6">Tanya produk ini</a>
        </>}
      </State>
    </div>
  );
}

export function Projects() {
  useSeo("Portofolio Proyek Mebel | Pandawa Mebel", "Hasil pengerjaan mebel HPL dan aluminium untuk rumah, kantor, toko, dan kafe.");
  const { data, error, loading } = useFetch<any[]>("/api/public/projects");
  return (
    <div className="container-x py-10"><h1 className="h1">Proyek</h1>
      <State loading={loading} error={error} empty={!data?.length}><div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{data?.map((p) => <ProjectCard key={p.id} p={p} />)}</div></State>
    </div>
  );
}

export function ProjectDetail() {
  const { slug } = useParams();
  const { data: p, error, loading } = useFetch<any>(`/api/public/projects/${slug}`);
  useSeo(p ? `${p.title} | Pandawa Mebel` : "Proyek | Pandawa Mebel", p?.description?.slice(0, 155), coverUrl(p?.images));
  return (
    <div className="container-x py-10">
      <State loading={loading} error={error}>
        {p && <>
          <Link to="/proyek" className="text-sm text-accent-600 underline">← Semua proyek</Link>
          <h1 className="h1 mt-3">{p.title}</h1>
          <dl className="mt-4 flex flex-wrap gap-x-8 gap-y-2 text-sm">
            {[["Lokasi", p.location], ["Tahun", p.year], ["Bahan", p.material], ["Klien", p.client]].filter(([, v]) => v).map(([k, v]) => <div key={k as string}><dt className="text-wood-500">{k}</dt><dd className="font-medium">{v}</dd></div>)}
          </dl>
          <p className="mt-5 max-w-2xl whitespace-pre-line">{p.description}</p>
          <div className="mt-6"><Photos photos={p.images || []} /></div>
        </>}
      </State>
    </div>
  );
}

export function GalleryPage() {
  useSeo("Galeri Foto | Pandawa Mebel", "Dokumentasi pengerjaan mebel HPL dan aluminium Pandawa Mebel.");
  const { data, error, loading } = useFetch<any[]>("/api/public/gallery");
  return (
    <div className="container-x py-10"><h1 className="h1">Galeri</h1>
      <State loading={loading} error={error} empty={!data?.length}>
        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {data?.map((g) => {
            const photos = (g.images?.length ? g.images : [{ url: g.image_url }]).map((p: any) => ({ ...p, alt: p.alt || g.title }));
            return (
              <article key={g.id} className="card">
                <h2 className="p-3 font-semibold">{g.title}</h2>
                <Carousel photos={photos} />
                {g.caption && <p className="p-3 text-sm text-wood-700">{g.caption}</p>}
              </article>
            );
          })}
        </div>
      </State>
    </div>
  );
}
