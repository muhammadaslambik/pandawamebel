import { useEffect, useState } from "react";
import { api } from "../lib/api";
import { embedHint, parseEmbed, type MediaItem } from "../lib/embed";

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

export type Photo = MediaItem;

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

// ===== Video file: diunggah per potongan (sama dengan CHUNK di server) =====
const VIDEO_TYPES = ["video/mp4", "video/webm"];
const MAX_VIDEO = 10 * 1024 * 1024;
const VIDEO_MSG = "Video maksimal 10 MB. Untuk video lebih panjang, tempel link YouTube.";

function blobToB64(b: Blob): Promise<string> {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(String(r.result).split(",")[1] || "");
    r.onerror = () => rej(new Error("Gagal membaca file"));
    r.readAsDataURL(b);
  });
}

export async function uploadVideo(f: File, onProgress?: (pct: number) => void): Promise<{ url: string; fileId: string }> {
  const s = await api("/api/admin/media/video/start", { method: "POST", body: { type: f.type, size: f.size } });
  const CH: number = s.chunk;
  const total = Math.ceil(f.size / CH);
  try {
    for (let i = 0; i < total; i++) {
      await api("/api/admin/media/video/part", { method: "POST", body: { id: s.id, index: i, data: await blobToB64(f.slice(i * CH, (i + 1) * CH)) } });
      onProgress?.(Math.round(((i + 1) / total) * 100));
    }
    return await api("/api/admin/media/video/finish", { method: "POST", body: { id: s.id, parts: total } });
  } catch (e) {
    api(`/api/admin/media/video/${s.id}`, { method: "DELETE" }).catch(() => {}); // bersihkan unggahan setengah jadi
    throw e;
  }
}

function Tile({ p }: { p: Photo }) {
  if (p.kind === "video") return <video src={p.url} muted preload="metadata" className="aspect-[4/3] w-full rounded bg-black object-cover" />;
  if (p.kind === "embed") {
    const e = parseEmbed(p.url);
    return (
      <div className="relative flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded bg-black text-xs text-white">
        {e?.thumb && <img src={e.thumb} alt="" className="absolute inset-0 h-full w-full object-cover opacity-70" />}
        <span className="relative rounded bg-black/60 px-2 py-0.5">▶ {p.provider || e?.provider || "Video"}</span>
      </div>
    );
  }
  return <img src={p.url.startsWith("/") ? p.url : `${p.url}?tr=w-200,h-150,f-auto`} alt="Pratinjau" className="aspect-[4/3] w-full rounded object-cover" />;
}

// Jumlah gambar/video TIDAK dibatasi. Pengecualian: max={1} (mis. gambar sampul) = satu gambar saja,
// unggahan baru menggantikan yang lama, dan video tidak ditawarkan. Nilai max lain diabaikan.
export function ImageUploader({ value, onChange, max }: { value: Photo[]; onChange: (v: Photo[]) => void; max?: number }) {
  const single = max === 1;
  const [busy, setBusy] = useState(false);
  const [pct, setPct] = useState<number | null>(null);
  const [drag, setDrag] = useState(false);
  const [link, setLink] = useState("");

  async function upload(files: File[]) {
    setBusy(true);
    let list = single ? [] : [...value];
    try {
      for (const f of single ? files.slice(0, 1) : files) {
        if (!single && VIDEO_TYPES.includes(f.type)) {
          if (f.size > MAX_VIDEO) { toast(VIDEO_MSG, false); continue; }
          setPct(0);
          const j = await uploadVideo(f, setPct);
          setPct(null);
          list = [...list, { url: j.url, fileId: j.fileId, alt: "", kind: "video" }];
          onChange(list);
          continue;
        }
        if (f.type.startsWith("video/")) { toast(single ? "Bagian ini hanya untuk gambar" : "Gunakan video MP4 atau WebM", false); continue; }
        if (!f.type.startsWith("image/") || f.size > 15 * 1024 * 1024) { toast("File harus gambar (maks 15 MB) atau video MP4/WebM (maks 10 MB)", false); continue; }
        const j = await api("/api/admin/media", { method: "POST", body: await shrink(f) });
        list = [...list, { url: j.url, fileId: j.fileId, alt: "" }];
        onChange(list); // simpan per berkas, jadi yang sudah terunggah tidak hilang kalau ada yang gagal
      }
    } catch (e: any) { toast(e.message, false); }
    setPct(null);
    setBusy(false);
  }

  function addLink() {
    const e = parseEmbed(link);
    if (!e) { toast(embedHint(link), false); return; }
    onChange([...value, { url: link.trim(), fileId: "", alt: "", kind: "embed", provider: e.provider }]);
    setLink("");
  }

  const move = (i: number, d: number) => { const l = [...value]; const j = i + d; if (j < 0 || j >= l.length) return; [l[i], l[j]] = [l[j], l[i]]; onChange(l); };
  return (
    <div>
      <div
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); upload(Array.from(e.dataTransfer.files)); }}
        className={`rounded-lg border-2 border-dashed p-4 text-center text-sm ${drag ? "border-accent-500 bg-accent-400/10" : "border-wood-300"}`}>
        {busy ? (pct !== null ? `Mengunggah video… ${pct}%` : "Mengunggah…") : <>
          Tarik {single ? "gambar" : "gambar atau video"} ke sini atau <label className="cursor-pointer text-accent-600 underline">pilih file<input type="file" accept={single ? "image/*" : "image/*,video/mp4,video/webm"} multiple={!single} hidden onChange={(e) => { if (e.target.files) upload(Array.from(e.target.files)); e.target.value = ""; }} /></label>
          {!single && <span className="mt-1 block text-xs text-wood-500">Video file: MP4 atau WebM, maksimal 10 MB</span>}
        </>}
      </div>
      {!single && (
        <div className="mt-2 flex gap-2">
          <input type="url" className="input min-w-0 flex-1" placeholder="Tempel link video: YouTube, TikTok, Instagram, Facebook, X, Vimeo" aria-label="Link video" value={link} onChange={(e) => setLink(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addLink(); } }} />
          <button type="button" className="btn-ghost whitespace-nowrap" onClick={addLink} disabled={!link.trim()}>Tambah video</button>
        </div>
      )}
      {!single && value.length > 0 && <p className="mt-2 text-xs text-wood-500">{value.length} item (gambar dan video, tanpa batas jumlah)</p>}
      <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4">
        {value.map((p, i) => (
          <div key={p.url + i} className="rounded-lg border border-wood-200 p-1">
            <Tile p={p} />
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

// Video latar hero (Pengaturan Situs): file video atau link YouTube. Kosong = hanya gambar.
export function HeroVideoField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [link, setLink] = useState("");
  const [pct, setPct] = useState<number | null>(null);
  const isFile = /^\/api\/media\/\d+$/.test(value);
  async function pick(f?: File) {
    if (!f) return;
    if (!VIDEO_TYPES.includes(f.type)) { toast("Gunakan video MP4 atau WebM", false); return; }
    if (f.size > MAX_VIDEO) { toast(VIDEO_MSG, false); return; }
    try { setPct(0); const j = await uploadVideo(f, setPct); onChange(j.url); toast("Video diunggah. Klik Simpan pengaturan."); }
    catch (e: any) { toast(e.message, false); }
    setPct(null);
  }
  function applyLink() {
    const e = parseEmbed(link, { autoplay: true });
    if (!e) { toast("Untuk latar hero hanya link YouTube yang bisa dipakai (youtube.com/watch?v=... atau youtu.be/...)", false); return; }
    onChange(link.trim()); setLink("");
  }
  return (
    <div>
      <p className="text-sm font-medium">Video latar hero (opsional)</p>
      <p className="mt-1 text-xs text-wood-500">Diputar otomatis tanpa suara dan berulang di atas gambar latar. Hanya file video atau YouTube; TikTok, Instagram, Facebook, dan X tidak bisa jadi latar. Gambar latar tetap dipakai sebagai cadangan.</p>
      {value ? (
        <div className="mt-2 flex flex-wrap items-center gap-3 rounded-lg border border-wood-200 p-3 text-sm">
          <span className="min-w-0 flex-1 break-all">{isFile ? "Video file tersimpan" : value}</span>
          {isFile && <video src={value} muted preload="metadata" className="h-14 rounded bg-black" />}
          <button type="button" className="text-red-700 underline" onClick={() => onChange("")}>Hapus video</button>
        </div>
      ) : (
        <div className="mt-2 space-y-2">
          <div className="rounded-lg border-2 border-dashed border-wood-300 p-3 text-center text-sm">
            {pct !== null ? `Mengunggah video… ${pct}%` : <>Unggah video: <label className="cursor-pointer text-accent-600 underline">pilih file MP4/WebM (maks 10 MB)<input type="file" accept="video/mp4,video/webm" hidden onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }} /></label></>}
          </div>
          <div className="flex gap-2">
            <input type="url" className="input min-w-0 flex-1" placeholder="atau tempel link YouTube" aria-label="Link YouTube untuk latar hero" value={link} onChange={(e) => setLink(e.target.value)} />
            <button type="button" className="btn-ghost whitespace-nowrap" onClick={applyLink} disabled={!link.trim()}>Pakai link</button>
          </div>
        </div>
      )}
    </div>
  );
}
