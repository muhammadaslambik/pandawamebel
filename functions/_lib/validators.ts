import { z } from "zod";

// Hapus tag HTML sederhana dari input teks
const clean = (s: string) => s.replace(/<[^>]*>/g, "").trim();
const text = (max: number) => z.string().max(max).transform(clean);

// URL gambar: https://... atau /api/media/ID (gambar yang disimpan di Neon)
const imgUrl = z.string().max(500).refine((u) => /^https?:\/\//.test(u) || /^\/api\/media\/\d+$/.test(u), "URL gambar tidak valid");
const material = z.enum(["HPL", "Aluminium", "Kombinasi"]);
const image = z.object({
  url: imgUrl,
  fileId: z.string().max(100).optional().default(""),
  alt: z.string().max(200).optional().default(""),
  kind: z.enum(["image", "video", "embed"]).optional(),
  provider: z.string().max(30).optional(),
});

export const loginSchema = z.object({
  email: z.string().email().max(150),
  password: z.string().min(1).max(200),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(200),
  newPassword: z.string().min(8, "Minimal 8 karakter").max(200),
});

export const categorySchema = z.object({
  name: text(100).pipe(z.string().min(2, "Nama wajib diisi")),
  slug: z.string().max(100).optional(),
  description: text(500).optional().default(""),
  sort_order: z.coerce.number().int().default(0),
});

export const productSchema = z.object({
  name: text(150).pipe(z.string().min(2, "Nama wajib diisi")),
  slug: z.string().max(150).optional(),
  category_id: z.coerce.number().int().nullable().optional(),
  material,
  description: text(5000).optional().default(""),
  specs: z.array(z.object({ label: text(60), value: text(120) })).max(20).default([]),
  price: z.coerce.number().min(0).nullable().optional(),
  featured: z.boolean().default(false),
  published: z.boolean().default(true),
  images: z.array(image).default([]),
});

export const projectSchema = z.object({
  title: text(150).pipe(z.string().min(2, "Judul wajib diisi")),
  slug: z.string().max(150).optional(),
  client: text(120).optional().default(""),
  location: text(120).optional().default(""),
  year: z.coerce.number().int().min(1990).max(2100).nullable().optional(),
  material,
  description: text(5000).optional().default(""),
  images: z.array(image).default([]),
  published: z.boolean().default(true),
});

export const gallerySchema = z.object({
  title: text(120).optional().default(""),
  caption: text(300).optional().default(""),
  image_url: imgUrl.optional(), // diisi server dari foto pertama
  images: z.array(image).min(1, "Minimal 1 foto").default([]),
  file_id: z.string().max(100).optional().default(""),
  sort_order: z.coerce.number().int().default(0),
  published: z.boolean().default(true),
});

export const postSchema = z.object({
  title: text(200).pipe(z.string().min(2, "Judul wajib diisi")),
  slug: z.string().max(200).optional(),
  excerpt: text(300).optional().default(""),
  content: z.string().max(50000).default(""), // markdown; dirender aman di frontend
  cover_url: imgUrl.nullable().optional(),
  cover_file_id: z.string().max(100).nullable().optional(),
  status: z.enum(["draft", "published"]).default("draft"),
});

export const testimonialSchema = z.object({
  name: text(100).pipe(z.string().min(2, "Nama wajib diisi")),
  role: text(120).optional().default(""),
  content: text(600).pipe(z.string().min(5, "Isi testimoni wajib diisi")),
  rating: z.coerce.number().int().min(1).max(5).default(5),
  published: z.boolean().default(true),
});

export const contactSchema = z.object({
  name: text(100).pipe(z.string().min(2, "Nama wajib diisi")),
  phone: text(30).pipe(z.string().min(8, "Nomor tidak valid")),
  email: z.string().email().max(150).optional().or(z.literal("")),
  subject: text(150).optional().default(""),
  message: text(2000).pipe(z.string().min(10, "Pesan terlalu pendek")),
  website: z.string().max(0).optional(), // honeypot: harus kosong
});

export const messageStatusSchema = z.object({
  status: z.enum(["baru", "dibaca", "ditindaklanjuti"]),
});

// Kunci pengaturan yang boleh diubah dari admin
export const SETTING_KEYS = [
  "business_name","tagline","hero_title","hero_subtitle","whatsapp","email","address",
  "instagram","facebook","tiktok","twitter","youtube","social_style","opening_hours","maps_embed","seo_title","seo_description","hero_image","hero_video",
] as const;

export const settingsSchema = z.object(
  Object.fromEntries(SETTING_KEYS.map((k) => [k, z.string().max(1000).transform(clean).optional()]))
);