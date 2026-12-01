import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { api, useFetch } from "../lib/api";
import { ImageUploader, Pager, toast } from "./bits";

type Field = { k: string; l: string; t: "text" | "textarea" | "number" | "select" | "check" | "images" | "image" | "specs" | "category"; opts?: string[]; fk?: string; def?: any; rows?: number };
type Cfg = { title: string; cols: [string, string][]; fields: Field[] };

const pub: Field = { k: "published", l: "Tampilkan di situs", t: "check", def: true };
const mat: Field = { k: "material", l: "Bahan", t: "select", opts: ["HPL", "Aluminium", "Kombinasi"], def: "HPL" };

export const CFG: Record<string, Cfg> = {
  categories: { title: "Kategori", cols: [["name", "Nama"], ["sort_order", "Urutan"]], fields: [
    { k: "name", l: "Nama", t: "text" }, { k: "description", l: "Deskripsi", t: "textarea" }, { k: "sort_order", l: "Urutan", t: "number", def: 0 }] },
  products: { title: "Produk", cols: [["name", "Nama"], ["material", "Bahan"], ["featured", "Unggulan"], ["published", "Tayang"]], fields: [
    { k: "name", l: "Nama produk", t: "text" }, { k: "category_id", l: "Kategori", t: "category" }, mat,
    { k: "description", l: "Deskripsi", t: "textarea", rows: 5 }, { k: "specs", l: "Spesifikasi (satu per baris, format Label: Nilai)", t: "specs" },
    { k: "price", l: "Harga (kosongkan = hubungi kami)", t: "number" }, { k: "featured", l: "Produk unggulan", t: "check", def: false }, pub,
    { k: "images", l: "Gambar dan video", t: "images", def: [] }] },
  projects: { title: "Proyek", cols: [["title", "Judul"], ["location", "Lokasi"], ["year", "Tahun"], ["published", "Tayang"]], fields: [
    { k: "title", l: "Judul proyek", t: "text" }, { k: "client", l: "Klien (opsional)", t: "text" }, { k: "location", l: "Lokasi", t: "text" },
    { k: "year", l: "Tahun", t: "number" }, mat, { k: "description", l: "Deskripsi", t: "textarea", rows: 5 }, pub, { k: "images", l: "Galeri foto dan video", t: "images", def: [] }] },
  gallery: { title: "Galeri", cols: [["title", "Judul"], ["sort_order", "Urutan"], ["published", "Tayang"]], fields: [
    { k: "title", l: "Judul", t: "text" }, { k: "caption", l: "Keterangan", t: "text" },
    { k: "sort_order", l: "Urutan", t: "number", def: 0 }, pub, { k: "images", l: "Foto dan video album (bisa banyak; urutan = urutan geser)", t: "images", def: [] }] },
  posts: { title: "Artikel", cols: [["title", "Judul"], ["status", "Status"]], fields: [
    { k: "title", l: "Judul", t: "text" }, { k: "excerpt", l: "Ringkasan", t: "textarea", rows: 2 },
    { k: "content", l: "Isi (markdown: ## judul, - daftar, 1. daftar bernomor)", t: "textarea", rows: 12 },
    { k: "cover_url", fk: "cover_file_id", l: "Gambar sampul", t: "image" }, { k: "status", l: "Status", t: "select", opts: ["draft", "published"], def: "draft" }] },
  testimonials: { title: "Testimoni", cols: [["name", "Nama"], ["rating", "Bintang"], ["published", "Tayang"]], fields: [
    { k: "name", l: "Nama", t: "text" }, { k: "role", l: "Keterangan (mis. pemilik rumah)", t: "text" }, { k: "content", l: "Isi testimoni", t: "textarea" },
    { k: "rating", l: "Bintang (1-5)", t: "number", def: 5 }, pub] },
};

const specsToText = (a: any[] = []) => a.map((s) => `${s.label}: ${s.value}`).join("\n");
const textToSpecs = (t: string) => t.split("\n").map((l) => { const i = l.indexOf(":"); return i > 0 ? { label: l.slice(0, i).trim(), value: l.slice(i + 1).trim() } : null; }).filter(Boolean);

function Form({ name, id, onClose, onSaved }: { name: string; id: number | null; onClose: () => void; onSaved: () => void }) {
  const c = CFG[name];
  const cats = useFetch<any[]>("/api/public/categories");
  const [v, setV] = useState<any>(() => Object.fromEntries(c.fields.map((f) => [f.k, f.def ?? ""])));
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");
  // Klik di luar formulir / tombol Esc = tutup. Jika ada perubahan yang belum disimpan, tanya dulu agar data tidak hilang tanpa sengaja.
  const base = useRef(JSON.stringify(v));
  const down = useRef(false);
  const setLoaded = (nv: any) => { base.current = JSON.stringify(nv); setV(nv); };
  const tryClose = () => { if (saving) return; if (JSON.stringify(v) !== base.current && !confirm("Perubahan belum disimpan. Tutup dan buang perubahan?")) return; onClose(); };
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === "Escape") tryClose(); }; window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); });
  useEffect(() => {
    if (id) api(`/api/admin/${name}/${id}`).then((d) => setLoaded({ ...d, specs: specsToText(d.specs), price: d.price ?? "", category_id: d.category_id ?? "", images: d.images?.length ? d.images : d.image_url ? [{ url: d.image_url, fileId: d.file_id || "", alt: d.title || "" }] : d.images ?? [] })).catch((e) => setErr(e.message));
  }, [id, name]);
  async function submit(e: FormEvent) {
    e.preventDefault(); setSaving(true); setErr("");
    const b: any = { ...v };
    for (const f of c.fields) {
      if (f.t === "number" || f.t === "category") b[f.k] = v[f.k] === "" || v[f.k] === null ? null : Number(v[f.k]);
      if (f.t === "specs") b[f.k] = textToSpecs(v[f.k] || "");
      if (f.t === "image" && !v[f.k]) { b[f.k] = f.k === "cover_url" ? null : v[f.k]; if (f.fk) b[f.fk] = v[f.fk] || null; }
    }
    // Buang nilai null agar nilai bawaan validasi dipakai (kecuali kolom yang memang boleh kosong)
    for (const k of Object.keys(b)) if (b[k] === null && !["category_id", "price", "year", "cover_url", "cover_file_id"].includes(k)) delete b[k];
    try { await api(`/api/admin/${name}${id ? "/" + id : ""}`, { method: id ? "PUT" : "POST", body: b }); toast("Berhasil disimpan"); onSaved(); }
    catch (x: any) { setErr(x.message); toast(x.message, false); }
    setSaving(false);
  }
  return (
    <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 overflow-y-auto bg-black/50 p-4" onPointerDown={(e) => { down.current = e.target === e.currentTarget; }} onClick={(e) => { if (down.current && e.target === e.currentTarget) tryClose(); }}>
      <form onSubmit={submit} className="mx-auto max-w-2xl space-y-4 rounded-xl bg-white p-5">
        <h2 className="font-display text-xl font-bold">{id ? "Ubah" : "Tambah"} {c.title}</h2>
        {c.fields.map((f) => (
          <div key={f.k}>
            {f.t === "check" ? (
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!v[f.k]} onChange={(e) => setV({ ...v, [f.k]: e.target.checked })} />{f.l}</label>
            ) : (
              <label className="block text-sm font-medium">{f.l}
                {f.t === "text" && <input className="input mt-1 font-normal" required={f.k === "name" || f.k === "title" || f.k === "image_url"} value={v[f.k] ?? ""} onChange={(e) => setV({ ...v, [f.k]: e.target.value })} />}
                {f.t === "number" && <input type="number" className="input mt-1 font-normal" value={v[f.k] ?? ""} onChange={(e) => setV({ ...v, [f.k]: e.target.value })} />}
                {(f.t === "textarea" || f.t === "specs") && <textarea rows={f.rows || 3} className="input mt-1 font-normal" value={v[f.k] ?? ""} onChange={(e) => setV({ ...v, [f.k]: e.target.value })} />}
                {f.t === "select" && <select className="input mt-1 font-normal" value={v[f.k]} onChange={(e) => setV({ ...v, [f.k]: e.target.value })}>{f.opts!.map((o) => <option key={o}>{o}</option>)}</select>}
                {f.t === "category" && <select className="input mt-1 font-normal" value={v[f.k] ?? ""} onChange={(e) => setV({ ...v, [f.k]: e.target.value })}><option value="">Tanpa kategori</option>{cats.data?.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}</select>}
              </label>
            )}
            {f.t === "images" && <><p className="text-sm font-medium">{f.l}</p><ImageUploader value={v[f.k] || []} onChange={(l) => setV({ ...v, [f.k]: l })} /></>}
            {f.t === "image" && <><p className="text-sm font-medium">{f.l}</p>
              <ImageUploader max={1} value={v[f.k] ? [{ url: v[f.k], fileId: v[f.fk!] }] : []} onChange={(l) => setV({ ...v, [f.k]: l[0]?.url || "", [f.fk!]: l[0]?.fileId || "" })} /></>}
          </div>
        ))}
        {err && <p role="alert" className="text-sm text-red-700">{err}</p>}
        <div className="flex justify-end gap-2"><button type="button" className="btn-ghost" onClick={onClose}>Batal</button><button className="btn-primary" disabled={saving}>{saving ? "Menyimpan…" : "Simpan"}</button></div>
      </form>
    </div>
  );
}

// Halaman CRUD generik: tabel + cari + paginasi + hapus dengan konfirmasi
export default function Resource({ name }: { name: string }) {
  const c = CFG[name];
  const [q, setQ] = useState(""); const [qi, setQi] = useState(""); const [page, setPage] = useState(1);
  const [data, setData] = useState<any>({ rows: [], total: 0, size: 10 });
  const [loading, setLoading] = useState(true); const [error, setError] = useState("");
  const [edit, setEdit] = useState<number | null | undefined>(undefined); // undefined=tutup, null=baru
  const [sp, setSp] = useSearchParams();
  // ?q=... dari kotak pencarian atas, ?new=1 dari tombol "Baru"/Aksi cepat
  useEffect(() => { const x = sp.get("q") || ""; setQ(x); setQi(x); setPage(1); }, [sp]);
  useEffect(() => { if (sp.get("new")) { setEdit(null); const n = new URLSearchParams(sp); n.delete("new"); setSp(n, { replace: true }); } }, [sp]);
  const load = useCallback(() => {
    setLoading(true);
    api(`/api/admin/${name}?q=${encodeURIComponent(q)}&page=${page}`).then(setData).catch((e) => setError(e.message)).finally(() => setLoading(false));
  }, [name, q, page]);
  useEffect(load, [load]);
  async function del(id: number) {
    if (!confirm("Yakin hapus data ini? Tindakan ini tidak bisa dibatalkan.")) return;
    try { await api(`/api/admin/${name}/${id}`, { method: "DELETE" }); toast("Data dihapus"); load(); } catch (e: any) { toast(e.message, false); }
  }
  const show = (x: any) => (x === true ? "Ya" : x === false ? "-" : String(x ?? "-").slice(0, 60));
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="h1">{c.title}</h1>
        <button className="btn-primary" onClick={() => setEdit(null)}>Tambah</button>
      </div>
      <form className="mt-4 flex gap-2" onSubmit={(e) => { e.preventDefault(); setPage(1); setQ(qi); }}>
        <input className="input max-w-xs" placeholder="Cari…" aria-label="Cari" value={qi} onChange={(e) => setQi(e.target.value)} /><button className="btn-ghost">Cari</button>
      </form>
      {error && <p role="alert" className="mt-4 text-red-700">{error}</p>}
      <div className="mt-4 overflow-x-auto rounded-xl border border-wood-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-wood-100"><tr>{c.cols.map(([, l]) => <th key={l} className="p-3">{l}</th>)}<th className="p-3">Aksi</th></tr></thead>
          <tbody>
            {loading && <tr><td className="p-4" colSpan={c.cols.length + 1}>Memuat…</td></tr>}
            {!loading && !data.rows.length && <tr><td className="p-4 text-wood-500" colSpan={c.cols.length + 1}>Belum ada data. Klik Tambah untuk mulai.</td></tr>}
            {data.rows.map((r: any) => (
              <tr key={r.id} className="border-t border-wood-200">
                {c.cols.map(([k]) => <td key={k} className="p-3">{show(r[k])}</td>)}
                <td className="space-x-2 whitespace-nowrap p-3"><button className="text-accent-600 underline" onClick={() => setEdit(r.id)}>Ubah</button><button className="text-red-700 underline" onClick={() => del(r.id)}>Hapus</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pager page={page} total={data.total} size={data.size || 10} onPage={setPage} />
      {edit !== undefined && <Form name={name} id={edit} onClose={() => setEdit(undefined)} onSaved={() => { setEdit(undefined); load(); }} />}
    </div>
  );
}
