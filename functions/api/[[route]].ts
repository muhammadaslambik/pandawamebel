import { Hono } from "hono";
import { handle } from "hono/cloudflare-pages";
import { getCookie, setCookie, deleteCookie } from "hono/cookie";
import { z } from "zod";
import type { Env } from "../_lib/env";
import { getDb } from "../_lib/db";
import { hashPassword, verifyPassword, signToken, verifyToken } from "../_lib/auth";
import { slugify } from "../_lib/slug";
import { allow } from "../_lib/ratelimit";
import * as V from "../_lib/validators";
import * as AD from "../_lib/admins";

type A = { Bindings: Env; Variables: { user: { sub: string; email: string; name: string; phone: string } } };
const app = new Hono<A>().basePath("/api");
const ip = (c: any) => c.req.header("CF-Connecting-IP") || "local";
const bad = (c: any, e: z.ZodError) => c.json({ error: e.issues.map((i) => i.message).join(", ") }, 422);
const body = (c: any) => c.req.json().catch(() => ({}));

// CORS ketat: hanya same-origin. Request tulis dari origin lain ditolak.
app.use("*", async (c, next) => {
  if (c.req.method !== "GET") {
    const o = c.req.header("Origin");
    if (o && new URL(o).host !== new URL(c.req.url).host) return c.json({ error: "Origin ditolak" }, 403);
  }
  await next();
});

// Middleware JWT untuk semua endpoint admin
const guard = async (c: any, next: any) => {
  let payload: any;
  try { payload = await verifyToken(getCookie(c, "pm_token") || "", c.env.JWT_SECRET); }
  catch { return c.json({ error: "Silakan login" }, 401); }
  // Pastikan akun masih ada: admin yang dihapus langsung kehilangan akses
  const u = (await getDb(c.env)("SELECT id,name,email,phone FROM admin_users WHERE id=$1", [payload.sub]))[0];
  if (!u) return c.json({ error: "Silakan login" }, 401);
  c.set("user", { sub: String(u.id), email: u.email || "", name: u.name || "", phone: u.phone || "" });
  await next();
};
["/auth/me", "/auth/password", "/imagekit-auth", "/admin/*"].forEach((p) => app.use(p, guard));

// ===== Auth =====
app.post("/auth/login", async (c) => {
  const db = getDb(c.env);
  if (!(await allow(db, `login:${ip(c)}`, 5, 900))) return c.json({ error: "Terlalu banyak percobaan. Coba lagi 15 menit lagi." }, 429);
  const p = AD.loginSchema.safeParse(await body(c));
  if (!p.success) return bad(c, p.error);
  const id = p.data.login.trim();
  const byEmail = id.includes("@");
  const key = byEmail ? id.toLowerCase() : AD.normalizePhone(id);
  if (!(await allow(db, `loginid:${key}`, 10, 900))) return c.json({ error: "Terlalu banyak percobaan. Coba lagi 15 menit lagi." }, 429);
  const u = (await db(byEmail ? "SELECT * FROM admin_users WHERE email=$1" : "SELECT * FROM admin_users WHERE phone=$1", [key]))[0];
  if (!u || !(await verifyPassword(p.data.password, u.password_hash))) return c.json({ error: "Email/nomor HP atau password salah" }, 401);
  const t = await signToken({ sub: String(u.id), email: u.email || "" }, c.env.JWT_SECRET);
  setCookie(c, "pm_token", t, { httpOnly: true, secure: new URL(c.req.url).protocol === "https:", sameSite: "Strict", path: "/", maxAge: 604800 });
  return c.json({ id: u.id, name: u.name || "", email: u.email || "", phone: u.phone || "" });
});
app.post("/auth/logout", (c) => { deleteCookie(c, "pm_token", { path: "/" }); return c.json({ ok: true }); });
app.get("/auth/me", (c) => { const u = c.get("user"); return c.json({ id: Number(u.sub), name: u.name, email: u.email, phone: u.phone }); });
app.put("/auth/password", async (c) => {
  const p = V.changePasswordSchema.safeParse(await body(c));
  if (!p.success) return bad(c, p.error);
  const db = getDb(c.env);
  const u = (await db("SELECT * FROM admin_users WHERE id=$1", [c.get("user").sub]))[0];
  if (!u || !(await verifyPassword(p.data.currentPassword, u.password_hash))) return c.json({ error: "Password lama salah" }, 400);
  await db("UPDATE admin_users SET password_hash=$1 WHERE id=$2", [await hashPassword(p.data.newPassword), u.id]);
  return c.json({ ok: true });
});

// ===== ImageKit: signature upload dibuat di server =====
app.get("/imagekit-auth", async (c) => {
  const token = crypto.randomUUID();
  const expire = Math.floor(Date.now() / 1000) + 1800;
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(c.env.IMAGEKIT_PRIVATE_KEY), { name: "HMAC", hash: "SHA-1" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(token + expire));
  const signature = [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
  return c.json({ token, expire, signature, publicKey: c.env.IMAGEKIT_PUBLIC_KEY, urlEndpoint: c.env.IMAGEKIT_URL_ENDPOINT });
});

// ===== Pengaturan & statistik admin (didaftarkan SEBELUM rute generik) =====
const getSettings = async (env: Env) =>
  Object.fromEntries((await getDb(env)("SELECT key,value FROM settings")).map((r: any) => [r.key, r.value]));
app.get("/admin/settings", async (c) => c.json(await getSettings(c.env)));
app.put("/admin/settings", async (c) => {
  const p = V.settingsSchema.safeParse(await body(c));
  if (!p.success) return bad(c, p.error);
  const db = getDb(c.env);
  for (const [k, v] of Object.entries(p.data)) {
    if (!(V.SETTING_KEYS as readonly string[]).includes(k) || v === undefined) continue;
    await db("INSERT INTO settings(key,value) VALUES($1,$2) ON CONFLICT (key) DO UPDATE SET value=$2, updated_at=NOW()", [k, v]);
  }
  return c.json({ ok: true });
});
app.get("/admin/stats", async (c) =>
  c.json((await getDb(c.env)(
    `SELECT (SELECT COUNT(*)::int FROM products) products, (SELECT COUNT(*)::int FROM projects) projects,
            (SELECT COUNT(*)::int FROM posts) posts, (SELECT COUNT(*)::int FROM gallery) gallery, (SELECT COUNT(*)::int FROM testimonials) testimonials, (SELECT COUNT(*)::int FROM messages WHERE status='baru') messages`
  ))[0])
);

// ===== Media: gambar disimpan sementara di Neon (tabel media) =====
const MIME = ["image/jpeg", "image/png", "image/webp", "image/gif"];
app.post("/admin/media", async (c) => {
  const b: any = await body(c);
  const type = String(b?.type || ""), data = String(b?.data || "");
  if (!MIME.includes(type) || !/^[A-Za-z0-9+/=]+$/.test(data)) return c.json({ error: "Format gambar tidak didukung" }, 400);
  if (data.length > 2400000) return c.json({ error: "Gambar terlalu besar (maks sekitar 1,7 MB setelah dikompres)" }, 413);
  const row = (await getDb(c.env)("INSERT INTO media(mime,data_b64,size) VALUES($1,$2,$3) RETURNING id", [type, data, Math.floor(data.length * 0.75)]))[0];
  return c.json({ url: `/api/media/${row.id}`, fileId: `media:${row.id}` });
});

// ===== Video (file): diunggah per potongan 512 KB agar hemat CPU/memori Worker =====
const VIDEO_MIME = ["video/mp4", "video/webm"];
const MAX_VIDEO = 10 * 1024 * 1024;
const CHUNK = 524288;
app.post("/admin/media/video/start", async (c) => {
  const b: any = await body(c);
  const type = String(b?.type || ""), size = Number(b?.size);
  if (!VIDEO_MIME.includes(type)) return c.json({ error: "Gunakan video MP4 atau WebM" }, 400);
  if (!Number.isFinite(size) || size <= 0 || size > MAX_VIDEO) return c.json({ error: "Video terlalu besar (maks 10 MB). Untuk video lebih panjang, pakai link YouTube." }, 413);
  const row = (await getDb(c.env)("INSERT INTO media(mime,data_b64,size) VALUES($1,'',$2) RETURNING id", [type, Math.floor(size)]))[0];
  return c.json({ id: row.id, chunk: CHUNK });
});
app.post("/admin/media/video/part", async (c) => {
  const b: any = await body(c);
  const id = Number(b?.id), idx = Number(b?.index), data = String(b?.data || "");
  if (!Number.isInteger(id) || !Number.isInteger(idx) || idx < 0 || idx > Math.ceil(MAX_VIDEO / CHUNK) || data.length > 720000 || !/^[A-Za-z0-9+/=]+$/.test(data)) return c.json({ error: "Potongan video tidak valid" }, 400);
  const db = getDb(c.env);
  const m = (await db("SELECT mime FROM media WHERE id=$1", [id]))[0];
  if (!m || !String(m.mime).startsWith("video/")) return c.json({ error: "Unggahan tidak ditemukan" }, 404);
  await db("INSERT INTO media_parts(media_id,idx,data_b64) VALUES($1,$2,$3) ON CONFLICT (media_id,idx) DO UPDATE SET data_b64=$3", [id, idx, data]);
  return c.json({ ok: true });
});
app.post("/admin/media/video/finish", async (c) => {
  const b: any = await body(c);
  const id = Number(b?.id);
  const db = getDb(c.env);
  const m = Number.isInteger(id) ? (await db("SELECT mime,size FROM media WHERE id=$1", [id]))[0] : null;
  if (!m || !String(m.mime).startsWith("video/")) return c.json({ error: "Unggahan tidak ditemukan" }, 404);
  const t = (await db("SELECT COUNT(*)::int n, COALESCE(SUM(octet_length(decode(data_b64,'base64'))),0)::int bytes FROM media_parts WHERE media_id=$1", [id]))[0];
  if (t.n !== Math.ceil(m.size / CHUNK) || t.bytes !== m.size) {
    await db("DELETE FROM media WHERE id=$1", [id]); // potongan ikut terhapus (ON DELETE CASCADE)
    return c.json({ error: "Unggahan video tidak lengkap, coba lagi" }, 400);
  }
  return c.json({ url: `/api/media/${id}`, fileId: `media:${id}` });
});
app.delete("/admin/media/video/:id{[0-9]+}", async (c) => {
  await getDb(c.env)("DELETE FROM media WHERE id=$1 AND mime LIKE 'video/%'", [c.req.param("id")]);
  return c.json({ ok: true });
});

// ===== Domain (Cloudflare Pages): tambah/cek/hapus domain dari CMS =====
// Butuh secret CF_API_TOKEN + CF_ACCOUNT_ID (CF_PAGES_PROJECT opsional, bawaan "pandawamebel"). Token tidak pernah dikirim ke browser.
const cfReady = (e: Env) => !!(e.CF_API_TOKEN && e.CF_ACCOUNT_ID);
const cfProject = (e: Env) => e.CF_PAGES_PROJECT || "pandawamebel";
const HOST_RE = /^(?=.{4,253}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;
const normHost = (s: any) => String(s || "").trim().toLowerCase().replace(/^https?:\/\//, "").replace(/[\/?#].*$/, "").replace(/\.$/, "");
async function cf(env: Env, method: string, path = "", body?: any): Promise<any> {
  const url = `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(env.CF_ACCOUNT_ID!)}/pages/projects/${encodeURIComponent(cfProject(env))}/domains${path}`;
  const r = await fetch(url, {
    method,
    headers: { Authorization: `Bearer ${env.CF_API_TOKEN}`, "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const j: any = await r.json().catch(() => ({}));
  if (!r.ok || j.success === false) {
    const denied = r.status === 401 || r.status === 403;
    throw new Error(denied ? "Token Cloudflare ditolak atau izinnya kurang (butuh izin Cloudflare Pages: Edit pada akun ini)." : `Cloudflare menolak permintaan: ${j.errors?.[0]?.message || "HTTP " + r.status}`);
  }
  return j.result;
}
const dom = (d: any) => ({
  name: String(d?.name || ""),
  status: String(d?.status || ""),
  error: String(d?.validation_data?.error_message || d?.verification_data?.error_message || ""),
  isDefault: /\.pages\.dev$/.test(String(d?.name || "")),
});
const notReady = (c: any) => c.json({ error: "Koneksi Cloudflare belum disiapkan (secret CF_API_TOKEN dan CF_ACCOUNT_ID)." }, 400);

app.get("/admin/domains", async (c) => {
  const db = getDb(c.env);
  const primary = (await db("SELECT value FROM settings WHERE key='primary_domain'"))[0]?.value || "";
  const out = { configured: cfReady(c.env), primary, siteUrl: c.env.SITE_URL, project: cfProject(c.env), domains: [] as any[], error: "" };
  if (!out.configured) return c.json(out);
  try { out.domains = ((await cf(c.env, "GET")) as any[]).map(dom); } catch (e: any) { out.error = e.message; }
  return c.json(out);
});
app.post("/admin/domains", async (c) => {
  if (!cfReady(c.env)) return notReady(c);
  const name = normHost((await body(c))?.name);
  if (!HOST_RE.test(name)) return c.json({ error: "Nama domain tidak valid. Contoh: pandawamebel.eu.org" }, 422);
  if (name.endsWith(".pages.dev")) return c.json({ error: "Domain pages.dev sudah otomatis tersedia." }, 422);
  try { return c.json(dom(await cf(c.env, "POST", "", { name }))); } catch (e: any) { return c.json({ error: e.message }, 502); }
});
// Pilih domain utama (dipakai sitemap, robots.txt, canonical). name kosong = kembali ke SITE_URL bawaan.
app.put("/admin/domains/primary", async (c) => {
  const name = normHost((await body(c))?.name);
  if (name) {
    if (!cfReady(c.env)) return notReady(c);
    if (!HOST_RE.test(name)) return c.json({ error: "Nama domain tidak valid" }, 422);
    let list: any[];
    try { list = ((await cf(c.env, "GET")) as any[]).map(dom); } catch (e: any) { return c.json({ error: e.message }, 502); }
    const hit = list.find((d) => d.name === name);
    if (!hit) return c.json({ error: "Domain ini belum ditambahkan ke proyek" }, 404);
    if (hit.status !== "active" && !hit.isDefault) return c.json({ error: "Domain belum aktif. Tunggu sampai statusnya Aktif." }, 400);
  }
  await getDb(c.env)("INSERT INTO settings(key,value) VALUES('primary_domain',$1) ON CONFLICT (key) DO UPDATE SET value=$1, updated_at=NOW()", [name]);
  return c.json({ ok: true, primary: name });
});
// Cek ulang validasi domain
app.patch("/admin/domains/:name", async (c) => {
  if (!cfReady(c.env)) return notReady(c);
  const name = normHost(c.req.param("name"));
  if (!HOST_RE.test(name)) return c.json({ error: "Nama domain tidak valid" }, 422);
  try { return c.json(dom(await cf(c.env, "PATCH", `/${encodeURIComponent(name)}`, {}))); } catch (e: any) { return c.json({ error: e.message }, 502); }
});
app.delete("/admin/domains/:name", async (c) => {
  if (!cfReady(c.env)) return notReady(c);
  const name = normHost(c.req.param("name"));
  if (!HOST_RE.test(name)) return c.json({ error: "Nama domain tidak valid" }, 422);
  if (name.endsWith(".pages.dev")) return c.json({ error: "Domain bawaan pages.dev tidak bisa dihapus." }, 400);
  try { await cf(c.env, "DELETE", `/${encodeURIComponent(name)}`); } catch (e: any) { return c.json({ error: e.message }, 502); }
  await getDb(c.env)("UPDATE settings SET value='' WHERE key='primary_domain' AND value=$1", [name]);
  return c.json({ ok: true });
});

// ===== Kelola admin (didaftarkan SEBELUM rute generik) =====
const ADMIN_COLS = "id,name,email,phone,created_at";
app.get("/admin/admins", async (c) => c.json(await getDb(c.env)(`SELECT ${ADMIN_COLS} FROM admin_users ORDER BY id`)));
app.post("/admin/admins", async (c) => {
  const p = AD.adminSchema.safeParse(await body(c));
  if (!p.success) return bad(c, p.error);
  const d = p.data;
  if (d.password.length < 8) return c.json({ error: "Password minimal 8 karakter" }, 422);
  try {
    const row = (await getDb(c.env)(`INSERT INTO admin_users(name,email,phone,password_hash) VALUES($1,$2,$3,$4) RETURNING ${ADMIN_COLS}`, [d.name || null, d.email || null, d.phone || null, await hashPassword(d.password)]))[0];
    return c.json(row);
  } catch (e: any) {
    return c.json({ error: String(e.message).includes("unique") ? "Email atau nomor HP sudah dipakai admin lain" : "Gagal menyimpan" }, 409);
  }
});
app.put("/admin/admins/:id", async (c) => {
  const p = AD.adminSchema.safeParse(await body(c));
  if (!p.success) return bad(c, p.error);
  const d = p.data;
  if (d.password && d.password.length < 8) return c.json({ error: "Password minimal 8 karakter" }, 422);
  const sets = ["name=$1", "email=$2", "phone=$3"];
  const vals: any[] = [d.name || null, d.email || null, d.phone || null];
  if (d.password) { vals.push(await hashPassword(d.password)); sets.push(`password_hash=$${vals.length}`); }
  vals.push(c.req.param("id"));
  try {
    const row = (await getDb(c.env)(`UPDATE admin_users SET ${sets.join(",")} WHERE id=$${vals.length} RETURNING ${ADMIN_COLS}`, vals))[0];
    return row ? c.json(row) : c.json({ error: "Admin tidak ditemukan" }, 404);
  } catch (e: any) {
    return c.json({ error: String(e.message).includes("unique") ? "Email atau nomor HP sudah dipakai admin lain" : "Gagal menyimpan" }, 409);
  }
});
app.delete("/admin/admins/:id", async (c) => {
  const id = c.req.param("id");
  if (id === c.get("user").sub) return c.json({ error: "Tidak bisa menghapus akun yang sedang dipakai" }, 400);
  const db = getDb(c.env);
  if ((await db("SELECT COUNT(*)::int n FROM admin_users"))[0].n <= 1) return c.json({ error: "Minimal harus ada satu admin" }, 400);
  await db("DELETE FROM admin_users WHERE id=$1", [id]);
  return c.json({ ok: true });
});

// ===== CRUD generik (konfigurasi per tabel; nama kolom statis, nilai selalu parameter) =====
type RC = { t: string; s: z.ZodTypeAny; cols: string[]; json?: string[]; slug?: string; q: string[]; order: string };
const R: Record<string, RC> = {
  categories: { t: "categories", s: V.categorySchema, cols: ["name", "slug", "description", "sort_order"], slug: "name", q: ["name"], order: "sort_order, id" },
  products: { t: "products", s: V.productSchema, cols: ["name", "slug", "category_id", "material", "description", "specs", "price", "featured", "published", "images"], json: ["specs", "images"], slug: "name", q: ["name"], order: "id DESC" },
  projects: { t: "projects", s: V.projectSchema, cols: ["title", "slug", "client", "location", "year", "material", "description", "images", "published"], json: ["images"], slug: "title", q: ["title", "location"], order: "id DESC" },
  gallery: { t: "gallery", s: V.gallerySchema, cols: ["title", "caption", "image_url", "file_id", "sort_order", "published", "images"], json: ["images"], q: ["title", "caption"], order: "sort_order, id DESC" },
  posts: { t: "posts", s: V.postSchema, cols: ["title", "slug", "excerpt", "content", "cover_url", "cover_file_id", "status"], slug: "title", q: ["title"], order: "id DESC" },
  testimonials: { t: "testimonials", s: V.testimonialSchema, cols: ["name", "role", "content", "rating", "published"], q: ["name", "content"], order: "id DESC" },
  messages: { t: "messages", s: V.messageStatusSchema, cols: ["status"], q: ["name", "phone", "subject", "message"], order: "id DESC" },
};

async function save(c: any, name: string, id?: string) {
  const r = R[name];
  const p = r.s.safeParse(await body(c));
  if (!p.success) return bad(c, p.error);
  const d: any = { ...p.data };
  if (r.slug) d.slug = slugify(d.slug || d[r.slug]) || "item";
  // Galeri: foto pertama jadi sampul (image_url)
  if (name === "gallery") { const cov = d.images?.find((x: any) => !x.kind || x.kind === "image") || d.images?.[0]; d.image_url = cov?.url; d.file_id = cov?.fileId ?? ""; }
  const isJ = (k: string) => r.json?.includes(k);
  const vals = r.cols.map((k) => (isJ(k) ? JSON.stringify(d[k] ?? []) : d[k] ?? null));
  const ph = r.cols.map((k, i) => `$${i + 1}${isJ(k) ? "::jsonb" : ""}`);
  const db = getDb(c.env);
  try {
    const rows = id
      ? await db(`UPDATE ${r.t} SET ${r.cols.map((k, i) => `${k}=${ph[i]}`).join(",")} WHERE id=$${r.cols.length + 1} RETURNING *`, [...vals, id])
      : await db(`INSERT INTO ${r.t} (${r.cols.join(",")}) VALUES (${ph.join(",")}) RETURNING *`, vals);
    if (!rows[0]) return c.json({ error: "Data tidak ditemukan" }, 404);
    if (name === "posts")
      await db(`UPDATE posts SET published_at = CASE WHEN status='published' THEN COALESCE(published_at,NOW()) ELSE NULL END WHERE id=$1`, [rows[0].id]);
    return c.json(rows[0]);
  } catch (e: any) {
    return c.json({ error: String(e.message).includes("unique") ? "Slug sudah dipakai, ganti judul/nama" : "Gagal menyimpan" }, 409);
  }
}

app.get("/admin/:res", async (c) => {
  const r = R[c.req.param("res")];
  if (!r) return c.notFound();
  const q = c.req.query("q") || "";
  const page = Math.max(1, parseInt(c.req.query("page") || "1", 10) || 1);
  const size = 10;
  const where = q ? `WHERE ${r.q.map((k) => `${k} ILIKE $1`).join(" OR ")}` : "";
  const prm = q ? [`%${q}%`] : [];
  const db = getDb(c.env);
  const [rows, cnt] = await Promise.all([
    db(`SELECT * FROM ${r.t} ${where} ORDER BY ${r.order} LIMIT ${size} OFFSET ${(page - 1) * size}`, prm),
    db(`SELECT COUNT(*)::int n FROM ${r.t} ${where}`, prm),
  ]);
  return c.json({ rows, total: cnt[0].n, page, size });
});
app.get("/admin/:res/:id", async (c) => {
  const r = R[c.req.param("res")];
  if (!r) return c.notFound();
  const row = (await getDb(c.env)(`SELECT * FROM ${r.t} WHERE id=$1`, [c.req.param("id")]))[0];
  return row ? c.json(row) : c.json({ error: "Data tidak ditemukan" }, 404);
});
app.post("/admin/:res", (c) => (R[c.req.param("res")] && c.req.param("res") !== "messages" ? save(c, c.req.param("res")) : c.notFound()));
app.put("/admin/:res/:id", (c) => (R[c.req.param("res")] ? save(c, c.req.param("res"), c.req.param("id")) : c.notFound()));
app.delete("/admin/:res/:id", async (c) => {
  const r = R[c.req.param("res")];
  if (!r) return c.notFound();
  await getDb(c.env)(`DELETE FROM ${r.t} WHERE id=$1`, [c.req.param("id")]);
  return c.json({ ok: true });
});

// Tampilkan gambar dari Neon (publik, di-cache browser 1 hari)
app.get("/media/:id{[0-9]+}", async (c) => {
  const id = c.req.param("id");
  const db = getDb(c.env);
  try { const hit = await (caches as any).default.match(c.req.raw); if (hit) return hit; } catch { /* Cache API tidak tersedia */ }
  const r = (await db("SELECT mime,size,data_b64 FROM media WHERE id=$1", [id]))[0];
  if (!r) return c.notFound();
  const safe = { "X-Content-Type-Options": "nosniff", "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox" };
  if (!String(r.mime).startsWith("video/")) {
    const bin = Uint8Array.from(atob(r.data_b64), (ch) => ch.charCodeAt(0));
    const res = new Response(bin, { headers: { "Content-Type": r.mime, "Cache-Control": "public, max-age=31536000, immutable", ...safe } });
    try { c.executionCtx.waitUntil((caches as any).default.put(c.req.raw, res.clone()).catch(() => {})); } catch { /* abaikan */ }
    return res;
  }
  // Video: dilayani per potongan dengan dukungan Range (wajib agar bisa diputar/digeser di Safari & HP)
  const size = Number(r.size);
  const rg = /^bytes=(\d*)-(\d*)$/.exec(c.req.header("Range") || "");
  let start = 0, end = size - 1;
  if (rg) {
    if (rg[1] === "") start = Math.max(0, size - Number(rg[2] || 0));
    else { start = Number(rg[1]); if (rg[2] !== "") end = Math.min(size - 1, Number(rg[2])); }
    if (start > end || start >= size) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
    end = Math.min(end, start + 4 * CHUNK - 1); // maks 2 MB per respons
  }
  const parts = await db("SELECT idx,data_b64 FROM media_parts WHERE media_id=$1 AND idx BETWEEN $2 AND $3 ORDER BY idx", [id, Math.floor(start / CHUNK), Math.floor(end / CHUNK)]);
  const out = new Uint8Array(end - start + 1);
  for (const p of parts) {
    const s = atob(p.data_b64);
    const base = p.idx * CHUNK;
    const from = Math.max(start, base), to = Math.min(end + 1, base + s.length);
    for (let k = from; k < to; k++) out[k - start] = s.charCodeAt(k - base);
  }
  const headers: Record<string, string> = { "Content-Type": r.mime, "Accept-Ranges": "bytes", "Content-Length": String(out.length), "Cache-Control": "public, max-age=31536000, immutable", ...safe };
  if (rg) headers["Content-Range"] = `bytes ${start}-${end}/${size}`;
  return new Response(out, { status: rg ? 206 : 200, headers });
});

// ===== API publik (hanya data yang sudah publish) =====
app.get("/public/settings", async (c) => c.json(await getSettings(c.env)));
app.get("/public/categories", async (c) => c.json(await getDb(c.env)("SELECT id,name,slug FROM categories ORDER BY sort_order,id")));
app.get("/public/products", async (c) => {
  const w = ["p.published"]; const prm: any[] = [];
  const q = c.req.query("q"), cat = c.req.query("category"), mat = c.req.query("material");
  if (q) { prm.push(`%${q}%`); w.push(`p.name ILIKE $${prm.length}`); }
  if (cat) { prm.push(cat); w.push(`c.slug=$${prm.length}`); }
  if (mat) { prm.push(mat); w.push(`p.material=$${prm.length}`); }
  if (c.req.query("featured")) w.push("p.featured");
  const lim = Math.min(60, parseInt(c.req.query("limit") || "60", 10) || 60);
  return c.json(await getDb(c.env)(
    `SELECT p.*, c.name category_name, c.slug category_slug FROM products p LEFT JOIN categories c ON c.id=p.category_id
     WHERE ${w.join(" AND ")} ORDER BY p.featured DESC, p.id DESC LIMIT ${lim}`, prm));
});
app.get("/public/products/:slug", async (c) => {
  const row = (await getDb(c.env)(
    `SELECT p.*, c.name category_name FROM products p LEFT JOIN categories c ON c.id=p.category_id WHERE p.published AND p.slug=$1`, [c.req.param("slug")]))[0];
  return row ? c.json(row) : c.json({ error: "Produk tidak ditemukan" }, 404);
});
app.get("/public/projects", async (c) => {
  const lim = Math.min(60, parseInt(c.req.query("limit") || "60", 10) || 60);
  return c.json(await getDb(c.env)(`SELECT * FROM projects WHERE published ORDER BY year DESC NULLS LAST, id DESC LIMIT ${lim}`));
});
app.get("/public/projects/:slug", async (c) => {
  const row = (await getDb(c.env)("SELECT * FROM projects WHERE published AND slug=$1", [c.req.param("slug")]))[0];
  return row ? c.json(row) : c.json({ error: "Proyek tidak ditemukan" }, 404);
});
app.get("/public/gallery", async (c) => c.json(await getDb(c.env)("SELECT * FROM gallery WHERE published ORDER BY sort_order, id DESC")));
app.get("/public/posts", async (c) =>
  c.json(await getDb(c.env)("SELECT id,title,slug,excerpt,cover_url,published_at FROM posts WHERE status='published' ORDER BY published_at DESC")));
app.get("/public/posts/:slug", async (c) => {
  const row = (await getDb(c.env)("SELECT * FROM posts WHERE status='published' AND slug=$1", [c.req.param("slug")]))[0];
  return row ? c.json(row) : c.json({ error: "Artikel tidak ditemukan" }, 404);
});
app.get("/public/testimonials", async (c) => c.json(await getDb(c.env)("SELECT * FROM testimonials WHERE published ORDER BY id DESC")));
app.post("/public/contact", async (c) => {
  const b: any = await body(c);
  if (b?.website) return c.json({ ok: true }); // honeypot terisi = bot, diam-diam diabaikan
  const db = getDb(c.env);
  if (!(await allow(db, `contact:${ip(c)}`, 5, 3600))) return c.json({ error: "Terlalu banyak pesan. Coba lagi nanti." }, 429);
  const p = V.contactSchema.safeParse(b);
  if (!p.success) return bad(c, p.error);
  const d = p.data;
  await db("INSERT INTO messages(name,phone,email,subject,message) VALUES($1,$2,$3,$4,$5)", [d.name, d.phone, d.email || null, d.subject || null, d.message]);
  return c.json({ ok: true });
});

app.onError((e, c) => { console.error(e); return c.json({ error: "Terjadi kesalahan server" }, 500); });
app.notFound((c) => c.json({ error: "Tidak ditemukan" }, 404));
export const onRequest = handle(app);
