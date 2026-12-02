import { FormEvent, useEffect, useState } from "react";
import { api } from "../lib/api";
import { toast } from "./bits";

type Dom = { name: string; status: string; error: string; isDefault: boolean };
type Info = { configured: boolean; primary: string; siteUrl: string; project: string; domains: Dom[]; error: string };

const LABEL: Record<string, string> = { active: "Aktif", pending: "Menunggu", initializing: "Menyiapkan", deactivated: "Nonaktif", blocked: "Diblokir", error: "Error" };
const enc = encodeURIComponent;

export default function DomainsPage() {
  const [d, setD] = useState<Info | null>(null);
  const [err, setErr] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState("");

  const load = () => api("/api/admin/domains").then((x) => { setD(x); setErr(""); }).catch((e) => setErr(e.message));
  useEffect(() => { load(); }, []);

  async function run(key: string, fn: () => Promise<any>, ok: string) {
    setBusy(key);
    try { await fn(); toast(ok); await load(); } catch (e: any) { toast(e.message, false); }
    setBusy("");
  }
  function add(e: FormEvent) {
    e.preventDefault();
    run("add", async () => { await api("/api/admin/domains", { method: "POST", body: { name } }); setName(""); }, "Domain ditambahkan. Status awal 'Menunggu' itu normal.");
  }
  function remove(x: Dom) {
    const extra = d?.primary === x.name ? "\n\nDomain ini sedang jadi domain utama; domain utama akan dikembalikan ke bawaan." : "";
    if (!confirm(`Hapus domain "${x.name}" dari proyek?\n\nSitus tidak bisa dibuka lagi lewat domain ini. Catatan DNS di Cloudflare perlu dibereskan manual.${extra}`)) return;
    run("del:" + x.name, () => api(`/api/admin/domains/${enc(x.name)}`, { method: "DELETE" }), "Domain dihapus");
  }
  const setPrimary = (n: string) => run("pri:" + n, () => api("/api/admin/domains/primary", { method: "PUT", body: { name: n } }), n ? "Domain utama diganti" : "Kembali ke domain bawaan");

  if (!d) return <div><h1 className="h1">Domain</h1>{err ? <p role="alert" className="mt-4 text-red-700">{err}</p> : <p className="mt-4">Memuat…</p>}</div>;

  const custom = d.domains.filter((x) => !x.isDefault);
  return (
    <div className="max-w-3xl space-y-5">
      <div>
        <h1 className="h1">Domain</h1>
        <p className="mt-2 text-sm text-wood-500">Tambah, cek, dan hapus domain situs tanpa membuka dashboard Cloudflare. Domain utama dipakai untuk sitemap, robots.txt, dan tag canonical.</p>
      </div>

      {!d.configured && (
        <section className="card space-y-2 p-5">
          <h2 className="serif text-lg font-bold">Koneksi Cloudflare belum disiapkan</h2>
          <p className="text-sm">Tambahkan dua secret di Cloudflare Pages (Settings, Variables and Secrets), lalu deploy ulang. Untuk uji lokal, tambahkan juga di <code>.dev.vars</code>:</p>
          <ul className="list-disc pl-6 text-sm">
            <li><code>CF_API_TOKEN</code>: API Token dengan izin <b>Account, Cloudflare Pages, Edit</b></li>
            <li><code>CF_ACCOUNT_ID</code>: Account ID Cloudflare Anda</li>
            <li><code>CF_PAGES_PROJECT</code> (opsional): nama proyek Pages, bawaan <code>{d.project}</code></li>
          </ul>
          <p className="text-xs text-wood-500">Token hanya dibaca server dan tidak pernah dikirim ke browser.</p>
        </section>
      )}

      {d.error && <p role="alert" className="rounded-lg border border-red-300 p-3 text-sm text-red-700">{d.error}</p>}

      <section className="card p-5">
        <h2 className="serif text-lg font-bold">Domain utama</h2>
        <p className="mt-1 text-sm">
          {d.primary ? <><b>{d.primary}</b></> : <>Belum dipilih. Memakai alamat bawaan <b>{d.siteUrl}</b>.</>}
        </p>
        {d.primary && <button className="mt-2 text-sm text-accent-600 underline" disabled={!!busy} onClick={() => setPrimary("")}>Kembali ke domain bawaan</button>}
      </section>

      {d.configured && (
        <section className="card p-5">
          <h2 className="serif text-lg font-bold">Tambah domain</h2>
          <form onSubmit={add} className="mt-3 flex flex-wrap gap-2">
            <input className="input min-w-0 flex-1" placeholder="contoh: pandawamebel.eu.org" aria-label="Nama domain" value={name} onChange={(e) => setName(e.target.value)} required />
            <button className="btn-primary" disabled={busy === "add" || !name.trim()}>{busy === "add" ? "Menambahkan…" : "Tambah domain"}</button>
          </form>
          <p className="mt-2 text-xs text-wood-500">Domain induk (tanpa www) hanya bisa dipasang jika sudah menjadi zone di akun Cloudflare yang sama. Subdomain (misalnya www.contoh.eu.org) bisa memakai CNAME ke <code>{d.project}.pages.dev</code>.</p>
        </section>
      )}

      {d.configured && (
        <section>
          <div className="flex items-center justify-between">
            <h2 className="serif text-lg font-bold">Domain di proyek ini</h2>
            <button className="text-sm text-accent-600 underline" onClick={load}>Muat ulang</button>
          </div>
          <div className="mt-3 overflow-x-auto rounded-xl border border-wood-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="bg-wood-100"><tr><th className="p-3">Domain</th><th className="p-3">Status</th><th className="p-3">Aksi</th></tr></thead>
              <tbody>
                {!d.domains.length && <tr><td className="p-4 text-wood-500" colSpan={3}>{d.error ? "Daftar tidak bisa dimuat." : "Belum ada domain."}</td></tr>}
                {d.domains.map((x) => (
                  <tr key={x.name} className="border-t border-wood-200 align-top">
                    <td className="p-3">
                      <span className="break-all font-medium">{x.name}</span>
                      {d.primary === x.name && <span className="adm-badge adm-ok ml-2">Utama</span>}
                      {x.isDefault && <span className="adm-badge ml-2">Bawaan</span>}
                      {x.error && x.status !== "active" && <p className="mt-1 text-xs text-wood-500">{x.error}</p>}
                    </td>
                    <td className="p-3"><span className={`adm-badge ${x.status === "active" ? "adm-ok" : ""}`}>{LABEL[x.status] || x.status || "?"}</span></td>
                    <td className="space-x-3 whitespace-nowrap p-3">
                      {x.status !== "active" && !x.isDefault && <button className="text-accent-600 underline" disabled={!!busy} onClick={() => run("chk:" + x.name, () => api(`/api/admin/domains/${enc(x.name)}`, { method: "PATCH" }), "Validasi dicek ulang")}>{busy === "chk:" + x.name ? "Memeriksa…" : "Cek ulang"}</button>}
                      {(x.status === "active" || x.isDefault) && d.primary !== x.name && <button className="text-accent-600 underline" disabled={!!busy} onClick={() => setPrimary(x.name)}>Jadikan utama</button>}
                      {!x.isDefault && <button className="text-red-700 underline" disabled={!!busy} onClick={() => remove(x)}>Hapus</button>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <details className="card p-5" open={d.configured && !custom.length}>
        <summary className="cursor-pointer font-semibold">Langkah memasang domain eu.org (sekali saja)</summary>
        <ol className="mt-3 list-decimal space-y-2 pl-6 text-sm">
          <li>Tunggu nic.eu.org menyetujui domain Anda.</li>
          <li>Di Cloudflare pilih <b>Add a site</b>, masukkan domainnya (misalnya <code>pandawamebel.eu.org</code>), pilih paket Free.</li>
          <li>Di nic.eu.org, ganti nameserver domain dengan dua nameserver yang diberikan Cloudflare. Tunggu zone di Cloudflare berstatus aktif.</li>
          <li>Kembali ke halaman ini, ketik domainnya di kolom <b>Tambah domain</b>, lalu klik tombolnya.</li>
          <li>Status <b>Menunggu</b> itu normal. Klik <b>Cek ulang</b> setelah beberapa menit. Jika berhari-hari tidak aktif, cek tab DNS zone di Cloudflare: harus ada CNAME yang mengarah ke <code>{d.project}.pages.dev</code>.</li>
          <li>Setelah status <b>Aktif</b>, klik <b>Jadikan utama</b>. Sitemap, robots.txt, dan canonical langsung mengikuti.</li>
          <li>Opsional: tambahkan juga versi <code>www</code> jika diperlukan.</li>
        </ol>
      </details>
    </div>
  );
}
