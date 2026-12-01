import { useEffect, useState } from "react";
import { api } from "../lib/api";

// Notifikasi sukses/gagal
export const toast = (m: string, ok = true) => window.dispatchEvent(new CustomEvent("toast", { detail: { m, ok } }));
export function Toaster() {
  const [t, setT] = useState<{ m: string; ok: boolean } | null>(null);
  useEffect(() => {
    const h = (e: any) => { setT(e.detail); setTimeout(() => setT(null), 3500); };
    window.addEventListener("toast", h);
    return () => window.removeEventListener("toast", h);
  }, []);
  return t ? <div role="status" className={`fixed right-4 top-4 z-[60] rounded-lg px-4 py-2 text-white shadow ${t.ok ? "bg-green-700" : "bg-red-700"}`}>{t.m}</div> : null;
}

export function Pager({ page, total, size, onPage }: { page: number; total: number; size: number; onPage: (p: number) => void }) {
  const pages = Math.max(1, Math.ceil(total / size));
  return (
    <div className="mt-4 flex items-center justify-between text-sm">
      <span>{total} data</span>
      <div className="flex items-center gap-2">
        <button className="btn-ghost" disabled={page <= 1} onClick={() => onPage(page - 1)}>Sebelumnya</button>
        <span>{page} / {pages}</span>
        <button className="btn-ghost" disabled={page >= pages} onClick={() => onPage(page + 1)}>Berikutnya</button>
      </div>
    </div>
  );
}

export type Photo = { url: string; fileId?: string; alt?: string };

// Kecilkan gambar di browser (maks 1400px, JPEG) agar hemat ruang di Neon
async function shrink(f: File): Promise<{ type: string; data: string }> {
  const bmp = await createImageBitmap(f);
  const k = Math.min(1, 1400 / Math.max(bmp.width, bmp.height));
  const cv = document.createElement("canvas");
  cv.width = Math.round(bmp.width * k); cv.height = Math.round(bmp.height * k);
  const ctx = cv.getContext("2d")!;
  ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, cv.width, cv.height);
  ctx.drawImage(bmp, 0, 0, cv.width, cv.height);
  return { type: "image/jpeg", data: cv.toDataURL("image/jpeg", 0.78).split(",")[1] };
}

// Jumlah gambar TIDAK dibatasi. Satu-satunya pengecualian: max={1} (mis. gambar hero) berarti
// satu gambar saja; unggahan baru menggantikan yang lama. Nilai max lain diabaikan.
export function ImageUploader({ value, onChange, max }: { value: Photo[]; onChange: (v: Photo[]) => void; max?: number }) {
  const single = max === 1;
  const [busy, setBusy] = useState(false);
  const [drag, setDrag] = useState(false);
  async function upload(files: File[]) {
    setBusy(true);
    let list = single ? [] : [...value];
    try {
      for (const f of single ? files.slice(0, 1) : files) {
        if (!f.type.startsWith("image/") || f.size > 15 * 1024 * 1024) { toast("File harus gambar, maks 15 MB", false); continue; }
        const j = await api("/api/admin/media", { method: "POST", body: await shrink(f) });
        list = [...list, { url: j.url, fileId: j.fileId, alt: "" }];
        onChange(list); // simpan per gambar, jadi yang sudah terunggah tidak hilang kalau ada yang gagal
      }
    } catch (e: any) { toast(e.message, false); }
    setBusy(false);
  }
  const move = (i: number, d: number) => { const l = [...value]; const j = i + d; if (j < 0 || j >= l.length) return; [l[i], l[j]] = [l[j], l[i]]; onChange(l); };
  return (
    <div>
      <div
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); upload(Array.from(e.dataTransfer.files)); }}
        className={`rounded-lg border-2 border-dashed p-4 text-center text-sm ${drag ? "border-accent-500 bg-accent-400/10" : "border-wood-300"}`}>
        {busy ? "Mengunggah…" : <>Tarik gambar ke sini atau <label className="cursor-pointer text-accent-600 underline">pilih file<input type="file" accept="image/*" multiple={!single} hidden onChange={(e) => { if (e.target.files) upload(Array.from(e.target.files)); e.target.value = ""; }} /></label></>}
      </div>
      {!single && value.length > 0 && <p className="mt-2 text-xs text-wood-500">{value.length} gambar (tanpa batas jumlah)</p>}
      <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4">
        {value.map((p, i) => (
          <div key={p.url} className="rounded-lg border border-wood-200 p-1">
            <img src={p.url.startsWith("/") ? p.url : `${p.url}?tr=w-200,h-150,f-auto`} alt="Pratinjau" className="aspect-[4/3] w-full rounded object-cover" />
            <div className="mt-1 flex justify-between text-xs">
              <button type="button" onClick={() => move(i, -1)} aria-label="Geser maju">←</button>
              <button type="button" onClick={() => move(i, 1)} aria-label="Geser mundur">→</button>
              <button type="button" className="text-red-700" onClick={() => onChange(value.filter((_, x) => x !== i))}>Hapus</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
