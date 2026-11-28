import { FormEvent, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api, useFetch } from "../lib/api";
import { useSettings, useSeo, waLink } from "../lib/settings";
import { Img, Md, State } from "../components/ui";

export function About() {
  const s = useSettings();
  useSeo("Tentang Kami | Pandawa Mebel", "Pandawa Mebel, pengerjaan mebel HPL dan aluminium di Sayung, Demak.");
  return (
    <div className="container-x max-w-3xl py-10">
      <h1 className="h1">Tentang Pandawa Mebel</h1>
      <div className="mt-6 space-y-4">
        <p>Pandawa Mebel adalah usaha pengerjaan mebel berbahan HPL dan aluminium yang berlokasi di Desa Loireng, Sayung, Demak. Kami mengerjakan kitchen set, lemari, backdrop TV, meja kantor, rak, serta pintu dan partisi aluminium.</p>
        <p>Setiap proyek dimulai dari konsultasi dan survei ukuran, lalu desain, produksi, dan pemasangan. Kami melayani Demak, Semarang, dan sekitarnya di Jawa Tengah.</p>
        <p className="text-wood-700">{s.address}</p>
      </div>
      <a href={waLink(s)} target="_blank" rel="noopener noreferrer" className="btn-primary mt-6">Hubungi kami</a>
    </div>
  );
}

const services = [
  ["Mebel HPL", "Kitchen set, lemari, backdrop TV, dan meja dengan finishing HPL yang tahan gores dan panas."],
  ["Mebel Aluminium", "Pintu, jendela, partisi kaca, dan rak berbahan aluminium yang awet dan anti rayap."],
  ["Custom Interior", "Interior rumah, kantor, toko, dan kafe sesuai ukuran dan gaya yang Anda mau."],
  ["Pemasangan & Perbaikan", "Pemasangan oleh tim sendiri dan perbaikan mebel yang sudah ada."],
];
export function Services() {
  useSeo("Layanan Mebel HPL & Aluminium | Pandawa Mebel", "Layanan mebel HPL, mebel aluminium, dan custom interior di Demak dan Semarang.");
  return (
    <div className="container-x py-10"><h1 className="h1">Layanan</h1>
      <div className="mt-6 grid gap-4 md:grid-cols-2">{services.map(([t, d]) => <div key={t} className="card p-6"><h2 className="font-display text-lg font-bold">{t}</h2><p className="mt-2 text-wood-700">{d}</p></div>)}</div>
      <Link to="/kontak" className="btn-primary mt-8">Minta penawaran</Link>
    </div>
  );
}

export function Blog() {
  useSeo("Artikel & Tips Mebel | Pandawa Mebel", "Tips memilih HPL, merawat aluminium, dan inspirasi interior.");
  const { data, error, loading } = useFetch<any[]>("/api/public/posts");
  return (
    <div className="container-x py-10"><h1 className="h1">Artikel</h1>
      <State loading={loading} error={error} empty={!data?.length}>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{data?.map((p) => (
          <Link key={p.id} to={`/artikel/${p.slug}`} className="card block hover:shadow-md">
            {p.cover_url && <Img src={p.cover_url} alt={p.title} className="aspect-video w-full object-cover" />}
            <div className="p-4"><h2 className="font-semibold">{p.title}</h2><p className="mt-1 text-sm text-wood-700">{p.excerpt}</p></div>
          </Link>
        ))}</div>
      </State>
    </div>
  );
}

export function Post() {
  const { slug } = useParams();
  const { data: p, error, loading } = useFetch<any>(`/api/public/posts/${slug}`);
  useSeo(p ? `${p.title} | Pandawa Mebel` : "Artikel | Pandawa Mebel", p?.excerpt, p?.cover_url);
  return (
    <div className="container-x max-w-3xl py-10">
      <State loading={loading} error={error}>
        {p && <article>
          <Link to="/artikel" className="text-sm text-accent-600 underline">← Semua artikel</Link>
          <h1 className="h1 mt-3">{p.title}</h1>
          {p.cover_url && <Img src={p.cover_url} alt={p.title} w={1000} className="mt-6 w-full rounded-xl" />}
          <div className="mt-6"><Md text={p.content} /></div>
        </article>}
      </State>
    </div>
  );
}

export function Contact() {
  const s = useSettings();
  useSeo("Kontak & Minta Penawaran | Pandawa Mebel", "Hubungi Pandawa Mebel di Sayung, Demak untuk konsultasi dan penawaran.");
  const [f, setF] = useState({ name: "", phone: "", email: "", subject: "", message: "", website: "" });
  const [state, setState] = useState<"idle" | "sending" | "ok">("idle");
  const [err, setErr] = useState("");
  const on = (k: string) => (e: any) => setF({ ...f, [k]: e.target.value });
  async function submit(e: FormEvent) {
    e.preventDefault(); setState("sending"); setErr("");
    try { await api("/api/public/contact", { method: "POST", body: f }); setState("ok"); }
    catch (x: any) { setErr(x.message); setState("idle"); }
  }
  const map = s.maps_embed?.startsWith("https://www.google.com/maps") ? s.maps_embed : `https://www.google.com/maps?q=${encodeURIComponent(s.address || "Sayung Demak")}&output=embed`;
  return (
    <div className="container-x grid gap-8 py-10 md:grid-cols-2">
      <div>
        <h1 className="h1">Minta penawaran</h1>
        {state === "ok" ? <p role="status" className="mt-6 rounded-lg bg-green-100 p-4 text-green-900">Terima kasih, pesan Anda sudah kami terima. Kami hubungi secepatnya.</p> : (
          <form onSubmit={submit} className="mt-6 space-y-3">
            <label className="block text-sm">Nama<input required className="input mt-1" value={f.name} onChange={on("name")} /></label>
            <label className="block text-sm">No. WhatsApp<input required inputMode="tel" className="input mt-1" value={f.phone} onChange={on("phone")} /></label>
            <label className="block text-sm">Email (opsional)<input type="email" className="input mt-1" value={f.email} onChange={on("email")} /></label>
            <label className="block text-sm">Perihal<input className="input mt-1" value={f.subject} onChange={on("subject")} /></label>
            <label className="block text-sm">Kebutuhan Anda<textarea required rows={5} className="input mt-1" value={f.message} onChange={on("message")} /></label>
            <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute -left-[9999px]" value={f.website} onChange={on("website")} />
            {err && <p role="alert" className="text-sm text-red-700">{err}</p>}
            <button className="btn-primary" disabled={state === "sending"}>{state === "sending" ? "Mengirim…" : "Kirim permintaan"}</button>
          </form>
        )}
      </div>
      <div className="space-y-4">
        <a href={waLink(s)} target="_blank" rel="noopener noreferrer" className="btn-primary">Chat WhatsApp</a>
        <p className="text-sm"><b>Alamat:</b> {s.address}</p>
        <p className="text-sm"><b>Jam operasional:</b> {s.opening_hours}</p>
        <iframe title="Lokasi Pandawa Mebel" src={map} loading="lazy" className="h-72 w-full rounded-xl border border-wood-200" referrerPolicy="no-referrer-when-downgrade" />
      </div>
    </div>
  );
}

export function NotFound() {
  useSeo("Halaman tidak ditemukan | Pandawa Mebel");
  return <div className="container-x py-20 text-center"><h1 className="h1">404</h1><p className="mt-2">Halaman yang Anda cari tidak ada.</p><Link to="/" className="btn-primary mt-6">Kembali ke beranda</Link></div>;
}
