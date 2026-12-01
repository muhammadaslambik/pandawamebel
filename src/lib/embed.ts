// Mengubah link video (YouTube, TikTok, Instagram, Facebook, X, Vimeo) menjadi alamat embed (iframe).
// Alamat embed SELALU dibangun dari ID yang sudah diperiksa, bukan dari teks mentah, jadi aman.

export type MediaKind = "image" | "video" | "embed";
export type Embed = {
  provider: string;
  src: string;
  ratio: string; // contoh "16/9"
  vertical: boolean; // true = konten tegak (TikTok, Reels, Shorts, X)
  thumb?: string; // gambar pratinjau jika tersedia (YouTube)
};
export type MediaItem = { url: string; fileId?: string; alt?: string; kind?: MediaKind; provider?: string };

export const isImg = (p?: { kind?: string } | null) => !p?.kind || p.kind === "image";

// URL gambar sampul: gambar pertama (video tidak dipakai sebagai gambar)
export const coverUrl = (list?: MediaItem[] | null): string | undefined => (list || []).find((p) => isImg(p) && p.url)?.url;

const ID11 = /^[\w-]{11}$/;

export function parseEmbed(input: string, opts: { autoplay?: boolean } = {}): Embed | null {
  let u: URL;
  try { u = new URL((input || "").trim()); } catch { return null; }
  if (u.protocol !== "https:" && u.protocol !== "http:") return null;
  const h = u.hostname.toLowerCase().replace(/^(www|m|mobile)\./, "");
  const parts = u.pathname.split("/").filter(Boolean);

  // YouTube
  if (h === "youtu.be" || h === "youtube.com" || h === "youtube-nocookie.com") {
    let id = "";
    if (h === "youtu.be") id = parts[0] || "";
    else if (u.pathname === "/watch") id = u.searchParams.get("v") || "";
    else if (["shorts", "embed", "live", "v"].includes(parts[0])) id = parts[1] || "";
    if (!ID11.test(id)) return null;
    const q = opts.autoplay
      ? `autoplay=1&mute=1&loop=1&playlist=${id}&controls=0&modestbranding=1&playsinline=1&disablekb=1&rel=0`
      : "rel=0&playsinline=1";
    const vertical = parts[0] === "shorts";
    return { provider: "YouTube", src: `https://www.youtube-nocookie.com/embed/${id}?${q}`, ratio: vertical ? "9/16" : "16/9", vertical, thumb: `https://i.ytimg.com/vi/${id}/hqdefault.jpg` };
  }
  if (opts.autoplay) return null; // latar hero: hanya YouTube

  // TikTok: tiktok.com/@akun/video/1234567890
  if (h === "tiktok.com") {
    const i = parts.indexOf("video");
    const id = i > 0 ? parts[i + 1] || "" : "";
    if (!/^\d{8,25}$/.test(id)) return null;
    return { provider: "TikTok", src: `https://www.tiktok.com/embed/v2/${id}`, ratio: "9/16", vertical: true };
  }

  // Instagram: /p/KODE, /reel/KODE, /reels/KODE, /tv/KODE (boleh diawali nama akun)
  if (h === "instagram.com") {
    const i = parts.findIndex((x) => ["p", "reel", "reels", "tv"].includes(x));
    const code = i >= 0 ? parts[i + 1] || "" : "";
    if (!/^[\w-]{5,30}$/.test(code)) return null;
    const kind = parts[i] === "reels" ? "reel" : parts[i];
    const vertical = kind !== "p";
    return { provider: "Instagram", src: `https://www.instagram.com/${kind}/${code}/embed`, ratio: vertical ? "9/16" : "4/5", vertical: true };
  }

  // Facebook: video, watch, reel, atau fb.watch (harus publik)
  if (h === "facebook.com" || h === "fb.watch") {
    const ok = h === "fb.watch" ? parts.length > 0 : /\/(videos|reel|watch|share\/(v|r))(\/|$)/.test(u.pathname) || u.pathname === "/watch";
    if (!ok) return null;
    const reel = /\/reel\//.test(u.pathname);
    return { provider: "Facebook", src: `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(u.href)}&show_text=false`, ratio: reel ? "9/16" : "16/9", vertical: reel };
  }

  // X (Twitter): /akun/status/ID
  if (h === "x.com" || h === "twitter.com") {
    const i = parts.indexOf("status");
    const id = i > 0 ? parts[i + 1] || "" : "";
    if (!/^\d{5,25}$/.test(id)) return null;
    return { provider: "X", src: `https://platform.twitter.com/embed/Tweet.html?id=${id}&dnt=true`, ratio: "4/5", vertical: true };
  }

  // Vimeo: vimeo.com/123456789
  if (h === "vimeo.com" || h === "player.vimeo.com") {
    const id = parts.find((x) => /^\d{5,15}$/.test(x)) || "";
    if (!id) return null;
    return { provider: "Vimeo", src: `https://player.vimeo.com/video/${id}`, ratio: "16/9", vertical: false };
  }
  return null;
}

// Pesan bantuan kalau link tidak dikenali
export function embedHint(input: string): string {
  let h = "";
  try { h = new URL((input || "").trim()).hostname.toLowerCase(); } catch { return "Link tidak valid. Tempel link lengkap yang diawali https://"; }
  if (/(^|\.)(vm|vt)\.tiktok\.com$/.test(h)) return "Link pendek TikTok belum didukung. Buka videonya di browser lalu salin link lengkap (tiktok.com/@akun/video/angka).";
  if (/tiktok\.com$/.test(h)) return "Link TikTok harus berbentuk tiktok.com/@akun/video/angka";
  if (/instagram\.com$/.test(h)) return "Link Instagram harus ke postingan atau reel (instagram.com/p/... atau /reel/...)";
  if (/(facebook\.com|fb\.watch)$/.test(h)) return "Link Facebook harus ke video publik (facebook.com/.../videos/..., /reel/..., atau fb.watch)";
  if (/(^|\.)(x|twitter)\.com$/.test(h)) return "Link X harus ke postingan (x.com/akun/status/angka)";
  if (/youtu/.test(h)) return "Link YouTube tidak dikenali. Pakai link video (youtube.com/watch?v=..., youtu.be/..., atau /shorts/...)";
  return "Link belum didukung. Pakai YouTube, TikTok, Instagram, Facebook, X, atau Vimeo.";
}
