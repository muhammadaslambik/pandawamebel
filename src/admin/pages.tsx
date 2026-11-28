import { FormEvent, useEffect, useState } from "react";
import { api, useFetch } from "../lib/api";
import { Pager, toast } from "./bits";

export function Login({ onDone }: { onDone: (u: any) => void }) {
  const [f, setF] = useState({ email: "", password: "" });
  const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent) {
    e.preventDefault(); setBusy(true); setErr("");
    try { onDone(await api("/api/auth/login", { method: "POST", body: f })); } catch (x: any) { setErr(x.message); }
    setBusy(false);
  }
  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <form onSubmit={submit} className="card w-full max-w-sm space-y-4 p-6">
        <h1 className="font-display text-2xl font-bold">Masuk Admin</h1>
        <label className="block text-sm">Email<input type="email" required className="input mt-1" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></label>
        <label className="block text-sm">Password<input type="password" required className="input mt-1" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></label>
        {err && <p role="alert" className="text-sm text-red-700">{err}</p>}
        <button className="btn-primary w-full" disabled={busy}>{busy ? "Memeriksa…" : "Masuk"}</button>
      </form>
    </div>
  );
}

export function Dashboard() {
  const { data, error, loading } = useFetch<any>("/api/admin/stats");
  const items: [string, string][] = [["products", "Produk"], ["projects", "Proyek"], ["posts", "Artikel"], ["messages", "Pesan baru"]];
  return (
    <div><h1 className="h1">Dashboard</h1>
      {error && <p role="alert" className="mt-4 text-red-700">{error}</p>}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {items.map(([k, l]) => <div key={k} className="card p-5"><p className="text-sm text-wood-500">{l}</p><p className="font-display text-3xl font-bold">{loading ? "…" : data?.[k] ?? 0}</p></div>)}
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
  ["instagram", "Link Instagram"], ["facebook", "Link Facebook"], ["tiktok", "Link TikTok"],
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
