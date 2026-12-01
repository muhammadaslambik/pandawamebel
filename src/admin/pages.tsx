import { FormEvent, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { api, img, useFetch } from "../lib/api";
import { coverUrl } from "../lib/embed";
import { Icon } from "./icons";
import { HeroVideoField, ImageUploader, Pager, toast } from "./bits";

export function Login({ onDone }: { onDone: (u: any) => void }) {
  const [f, setF] = useState({ login: "", password: "" });
  const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent) {
    e.preventDefault(); setBusy(true); setErr("");
    try { onDone(await api("/api/auth/login", { method: "POST", body: f })); } catch (x: any) { setErr(x.message); }
    setBusy(false);
  }
  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <form onSubmit={submit} className="card w-full max-w-sm space-y-4 p-7">
        <div className="flex items-center gap-3">
          <img src="/logo-mark.png" alt="" className="h-10 w-10 shrink-0" />
          <div><p className="serif text-xl font-bold leading-tight">Pandawa Mebel</p><p className="text-xs font-semibold uppercase tracking-[0.25em] text-accent-600">CMS</p></div>
        </div>
        <h1 className="serif text-2xl font-bold">Masuk Admin</h1>
        <label className="block text-sm">Email atau nomor HP<input type="text" required autoComplete="username" placeholder="nama@email.com atau 08xxxxxxxxxx" className="input mt-1" value={f.login} onChange={(e) => setF({ ...f, login: e.target.value })} /></label>
        <label className="block text-sm">Password<input type="password" required className="input mt-1" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></label>
        {err && <p role="alert" className="text-sm text-red-700">{err}</p>}
        <button className="btn-primary w-full" disabled={busy}>{busy ? "Memeriksa…" : "Masuk"}</button>
        <a href="/" className="block text-center text-sm text-wood-500 underline">← Kembali ke situs</a>
      </form>
    </div>
  );
}

export function Dashboard() {
  const stats = useFetch<any>("/api/admin/stats");
  const latest = useFetch<any>("/api/admin/products?page=1");
  const today = new Date().toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const cards: [string, string, string, string][] = [
    ["products", "Produk", "box", "di katalog"], ["projects", "Proyek", "briefcase", "portofolio"], ["posts", "Artikel", "file", "draf dan terbit"],
    ["gallery", "Album galeri", "image", "di galeri"], ["testimonials", "Testimoni", "quote", "dari pelanggan"], ["messages", "Pesan baru", "inbox", "perlu dibalas"],
  ];
  const quick: [string, string, string][] = [
    ["/admin/produk?new=1", "Tambah produk", "plus"], ["/admin/proyek?new=1", "Tambah proyek", "plus"], ["/admin/artikel?new=1", "Tulis artikel", "file"],
    ["/admin/galeri?new=1", "Buat album galeri", "image"], ["/admin/pesan", "Lihat pesan masuk", "inbox"], ["/admin/pengaturan", "Pengaturan situs", "settings"],
  ];
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <span className="adm-tile hidden sm:inline-flex"><Icon n="dashboard" /></span>
          <div><h1 className="h1">Selamat datang, Admin</h1><p className="text-sm text-wood-500">{today} • Admin</p></div>
        </div>
        <Link to="/admin/produk?new=1" className="btn-primary"><Icon n="plus" size={16} className="mr-1.5" />Produk Baru</Link>
      </div>
      {stats.error && <p role="alert" className="text-red-700">{stats.error}</p>}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
        {cards.map(([k, l, ic, sub]) => (
          <div key={k} className="card p-4">
            <span className="adm-tile"><Icon n={ic} size={19} /></span>
            <p className="serif mt-3 text-3xl font-bold">{stats.loading ? "…" : stats.data?.[k] ?? 0}</p>
            <p className="text-sm font-semibold">{l}</p><p className="text-xs text-wood-500">{sub}</p>
          </div>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <section className="card p-5 lg:col-span-2">
          <div className="flex items-center justify-between"><h2 className="serif text-xl font-bold">Produk terbaru</h2><Link to="/admin/produk" className="text-sm text-accent-600">Lihat semua →</Link></div>
          <ul className="mt-3 divide-y divide-wood-200">
            {latest.loading && <li className="py-4 text-sm text-wood-500">Memuat…</li>}
            {!latest.loading && !latest.data?.rows?.length && <li className="py-4 text-sm text-wood-500">Belum ada produk.</li>}
            {latest.data?.rows?.slice(0, 5).map((p: any) => (
              <li key={p.id} className="flex items-center gap-3 py-3">
                {coverUrl(p.images) ? <img src={img(coverUrl(p.images)!, 120)} alt="" className="h-12 w-16 shrink-0 rounded-lg object-cover" /> : <span className="adm-tile h-12 w-16 shrink-0"><Icon n="box" /></span>}
                <div className="min-w-0 flex-1"><p className="truncate font-semibold">{p.name}</p><p className="text-xs text-wood-500">{p.material}</p></div>
                <span className={`adm-badge ${p.published ? "adm-ok" : ""}`}>{p.published ? "Tayang" : "Draf"}</span>
              </li>
            ))}
          </ul>
        </section>
        <section className="card p-5">
          <h2 className="serif text-xl font-bold">Aksi cepat</h2>
          <div className="mt-3 space-y-2">
            {quick.map(([to, l, ic]) => <Link key={to} to={to} className="adm-link"><span className="flex items-center gap-2"><Icon n={ic} size={17} />{l}</span><Icon n="arrow" size={16} /></Link>)}
          </div>
        </section>
      </div>
    </div>
  );
}

// Kotak masuk: permintaan penawaran dari form kontak
export function Inbox() {
  const [page, setPage] = useState(1); const [data, setData] = useState<any>({ rows: [], total: 0, size: 10 });
  const [err, setErr] = useState("");
  const load = () => api(`/api/admin/messages?page=${page}`).then(setData).catch((e) => setErr(e.message));
  useEffect(() => { load(); }, [page]);
  async function setStatus(id: number, status: string) {
    try { await api(`/api/admin/messages/${id}`, { method: "PUT", body: { status } }); load(); } catch (e: any) { toast(e.message, false); }
  }
  async function del(id: number) {
    if (!confirm("Hapus pesan ini?")) return;
    try { await api(`/api/admin/messages/${id}`, { method: "DELETE" }); toast("Pesan dihapus"); load(); } catch (e: any) { toast(e.message, false); }
  }
  return (
    <div><h1 className="h1">Kotak Masuk</h1>
      {err && <p role="alert" className="mt-4 text-red-700">{err}</p>}
      {!data.rows.length && <p className="mt-6 text-wood-500">Belum ada pesan masuk.</p>}
      <div className="mt-6 space-y-3">
        {data.rows.map((m: any) => (
          <details key={m.id} className="card p-4" onToggle={(e) => (e.currentTarget as HTMLDetailsElement).open && m.status === "baru" && setStatus(m.id, "dibaca")}>
            <summary className="cursor-pointer"><b>{m.name}</b> · {m.subject || "Permintaan penawaran"} <span className="ml-2 rounded-full bg-wood-100 px-2 py-0.5 text-xs">{m.status}</span></summary>
            <p className="mt-3 whitespace-pre-line text-sm">{m.message}</p>
            <p className="mt-2 text-sm text-wood-700">WA/HP: <a className="underline" href={`https://wa.me/${m.phone.replace(/\D/g, "").replace(/^0/, "62")}`} target="_blank" rel="noopener noreferrer">{m.phone}</a>{m.email && <> · {m.email}</>}</p>
            <div className="mt-3 flex gap-3 text-sm"><button className="text-accent-600 underline" onClick={() => setStatus(m.id, "ditindaklanjuti")}>Tandai ditindaklanjuti</button><button className="text-red-700 underline" onClick={() => del(m.id)}>Hapus</button></div>
          </details>
        ))}
      </div>
      <Pager page={page} total={data.total} size={10} onPage={setPage} />
    </div>
  );
}

const SET: [string, string, boolean?][] = [
  ["business_name", "Nama usaha"], ["tagline", "Tagline"], ["hero_title", "Judul hero"], ["hero_subtitle", "Subjudul hero", true],
  ["whatsapp", "Nomor WhatsApp (format 628xxxxxxxxxx)"], ["email", "Email"], ["address", "Alamat", true], ["opening_hours", "Jam operasional"],
  ["instagram", "Link Instagram"], ["facebook", "Link Facebook"], ["tiktok", "Link TikTok"], ["twitter", "Link X (Twitter)"], ["youtube", "Link YouTube"],
  ["maps_embed", "URL embed Google Maps (https://www.google.com/maps/embed?...)"], ["seo_title", "SEO: judul default"], ["seo_description", "SEO: deskripsi default", true],
];
export function SettingsPage() {
  const [v, setV] = useState<Record<string, string> | null>(null); const [busy, setBusy] = useState(false);
  useEffect(() => { api("/api/admin/settings").then(setV).catch((e) => toast(e.message, false)); }, []);
  async function save(e: FormEvent) {
    e.preventDefault(); setBusy(true);
    try { await api("/api/admin/settings", { method: "PUT", body: v }); toast("Pengaturan disimpan"); } catch (x: any) { toast(x.message, false); }
    setBusy(false);
  }
  if (!v) return <p>Memuat…</p>;
  return (
    <form onSubmit={save} className="max-w-2xl space-y-4"><h1 className="h1">Pengaturan Situs</h1>
      <div>
        <p className="text-sm font-medium">Gambar latar hero (lebar minimal 1920 px, rasio sekitar 3:1; sisi kiri sebaiknya gelap/polos untuk teks)</p>
        <div className="mt-2"><ImageUploader max={1} value={v.hero_image ? [{ url: v.hero_image }] : []} onChange={(l) => setV({ ...v, hero_image: l[0]?.url || "" })} /></div>
        <p className="mt-1 text-xs text-wood-500">Kosongkan (hapus gambar) untuk memakai gambar bawaan. Jangan lupa klik Simpan pengaturan.</p>
      </div>
      {/* Gaya ikon sosial di footer */}
      <label className="block text-sm font-medium">Gaya ikon sosial media (footer)
        <select className="input mt-1 font-normal" value={v.social_style || "mono"} onChange={(e) => setV({ ...v, social_style: e.target.value })}>
          <option value="mono">Hitam putih (polos)</option>
          <option value="color">Berwarna (warna asli tiap logo)</option>
        </select>
      </label>
      <HeroVideoField value={v.hero_video || ""} onChange={(x) => setV({ ...v, hero_video: x })} />
      {SET.map(([k, l, big]) => (
        <label key={k} className="block text-sm font-medium">{l}
          {big ? <textarea rows={3} className="input mt-1 font-normal" value={v[k] || ""} onChange={(e) => setV({ ...v, [k]: e.target.value })} />
            : <input className="input mt-1 font-normal" value={v[k] || ""} onChange={(e) => setV({ ...v, [k]: e.target.value })} />}
        </label>
      ))}
      <button className="btn-primary" disabled={busy}>{busy ? "Menyimpan…" : "Simpan pengaturan"}</button>
    </form>
  );
}

export function PasswordPage() {
  const [f, setF] = useState({ currentPassword: "", newPassword: "" }); const [busy, setBusy] = useState(false);
  async function save(e: FormEvent) {
    e.preventDefault(); setBusy(true);
    try { await api("/api/auth/password", { method: "PUT", body: f }); toast("Password diganti"); setF({ currentPassword: "", newPassword: "" }); } catch (x: any) { toast(x.message, false); }
    setBusy(false);
  }
  return (
    <form onSubmit={save} className="max-w-sm space-y-4"><h1 className="h1">Ganti Password</h1>
      <label className="block text-sm">Password lama<input type="password" required className="input mt-1" value={f.currentPassword} onChange={(e) => setF({ ...f, currentPassword: e.target.value })} /></label>
      <label className="block text-sm">Password baru (min. 8 karakter)<input type="password" required minLength={8} className="input mt-1" value={f.newPassword} onChange={(e) => setF({ ...f, newPassword: e.target.value })} /></label>
      <button className="btn-primary" disabled={busy}>Simpan password</button>
    </form>
  );
}

// ===== Kelola admin: tambah/ubah/hapus admin, masuk dengan email atau nomor HP =====
type AdminRow = { id: number; name: string | null; email: string | null; phone: string | null };
const showPhone = (p?: string | null) => (p ? (p.startsWith("62") ? "0" + p.slice(2) : p) : "");

function AdminForm({ initial, onClose, onSaved }: { initial: AdminRow | null; onClose: () => void; onSaved: () => void }) {
  const [v, setV] = useState({ name: initial?.name || "", phone: showPhone(initial?.phone), email: initial?.email || "", password: "" });
  const base = useRef(JSON.stringify(v));
  const down = useRef(false);
  const tryClose = () => { if (JSON.stringify(v) !== base.current && !confirm("Perubahan belum disimpan. Tutup dan buang perubahan?")) return; onClose(); };
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === "Escape") tryClose(); }; window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); });
  const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent) {
    e.preventDefault(); setBusy(true); setErr("");
    try { await api(`/api/admin/admins${initial ? "/" + initial.id : ""}`, { method: initial ? "PUT" : "POST", body: v }); toast("Berhasil disimpan"); onSaved(); }
    catch (x: any) { setErr(x.message); toast(x.message, false); }
    setBusy(false);
  }
  return (
    <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 overflow-y-auto bg-black/50 p-4" onPointerDown={(e) => { down.current = e.target === e.currentTarget; }} onClick={(e) => { if (down.current && e.target === e.currentTarget) tryClose(); }}>
      <form onSubmit={submit} className="mx-auto max-w-md space-y-4 rounded-xl bg-white p-5">
        <h2 className="serif text-xl font-bold">{initial ? "Ubah" : "Tambah"} Admin</h2>
        <label className="block text-sm font-medium">Nama<input className="input mt-1 font-normal" value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} /></label>
        <label className="block text-sm font-medium">Nomor HP<input type="tel" inputMode="tel" placeholder="08xxxxxxxxxx" className="input mt-1 font-normal" value={v.phone} onChange={(e) => setV({ ...v, phone: e.target.value })} /></label>
        <label className="block text-sm font-medium">Email<input type="email" placeholder="nama@email.com" className="input mt-1 font-normal" value={v.email} onChange={(e) => setV({ ...v, email: e.target.value })} /></label>
        <p className="text-xs text-wood-500">Isi salah satu atau keduanya. Admin bisa masuk dengan nomor HP atau email.</p>
        <label className="block text-sm font-medium">{initial ? "Password baru (kosongkan jika tidak diganti)" : "Password (minimal 8 karakter)"}
          <input type="password" autoComplete="new-password" required={!initial} minLength={initial ? undefined : 8} className="input mt-1 font-normal" value={v.password} onChange={(e) => setV({ ...v, password: e.target.value })} /></label>
        {err && <p role="alert" className="text-sm text-red-700">{err}</p>}
        <div className="flex justify-end gap-2"><button type="button" className="btn-ghost" onClick={onClose}>Batal</button><button className="btn-primary" disabled={busy}>{busy ? "Menyimpan…" : "Simpan"}</button></div>
      </form>
    </div>
  );
}

export function AdminsPage() {
  const me = useFetch<any>("/api/auth/me");
  const [rows, setRows] = useState<AdminRow[]>([]);
  const [loading, setLoading] = useState(true); const [err, setErr] = useState("");
  const [edit, setEdit] = useState<AdminRow | "new" | null>(null);
  const load = () => api("/api/admin/admins").then((d) => { setRows(d); setErr(""); }).catch((e) => setErr(e.message)).finally(() => setLoading(false));
  useEffect(() => { load(); }, []);
  async function del(a: AdminRow) {
    if (!confirm(`Hapus admin "${a.name || a.email || showPhone(a.phone)}"? Akun ini tidak bisa masuk lagi.`)) return;
    try { await api(`/api/admin/admins/${a.id}`, { method: "DELETE" }); toast("Admin dihapus"); load(); } catch (e: any) { toast(e.message, false); }
  }
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="h1">Kelola Admin</h1>
        <button className="btn-primary" onClick={() => setEdit("new")}><Icon n="plus" size={16} className="mr-1.5" />Tambah Admin</button>
      </div>
      <p className="mt-2 text-sm text-wood-500">Admin masuk dengan email atau nomor HP beserta password. Semua admin punya akses yang sama.</p>
      {err && <p role="alert" className="mt-4 text-red-700">{err}</p>}
      <div className="mt-4 overflow-x-auto rounded-xl border border-wood-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-wood-100"><tr><th className="p-3">Nama</th><th className="p-3">Nomor HP</th><th className="p-3">Email</th><th className="p-3">Aksi</th></tr></thead>
          <tbody>
            {loading && <tr><td className="p-4" colSpan={4}>Memuat…</td></tr>}
            {rows.map((a) => (
              <tr key={a.id} className="border-t border-wood-200">
                <td className="p-3">{a.name || "-"} {me.data?.id === a.id && <span className="adm-badge adm-ok ml-1">Anda</span>}</td>
                <td className="p-3">{showPhone(a.phone) || "-"}</td>
                <td className="p-3">{a.email || "-"}</td>
                <td className="space-x-2 whitespace-nowrap p-3">
                  <button className="text-accent-600 underline" onClick={() => setEdit(a)}>Ubah</button>
                  {me.data?.id !== a.id && <button className="text-red-700 underline" onClick={() => del(a)}>Hapus</button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {edit && <AdminForm initial={edit === "new" ? null : edit} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); load(); }} />}
    </div>
  );
}
