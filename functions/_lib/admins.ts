import { z } from "zod";

// Samakan format nomor HP: "0812-3456-7890", "+62 812 3456 7890", "812..." -> "628123456789..."
export function normalizePhone(input: string): string {
  let d = String(input || "").replace(/\D/g, "");
  if (d.startsWith("0")) d = "62" + d.slice(1);
  else if (d.startsWith("8")) d = "62" + d;
  return d;
}

const clean = (s: string) => s.replace(/<[^>]*>/g, "").trim();
const phone = z.string().max(30).transform(normalizePhone).refine((v) => v === "" || /^\d{9,15}$/.test(v), "Nomor HP tidak valid");
const email = z.string().max(150).transform((s) => s.trim().toLowerCase()).refine((v) => v === "" || z.string().email().safeParse(v).success, "Email tidak valid");

// Login: email ATAU nomor HP
export const loginSchema = z.object({
  login: z.string().min(3, "Isi email atau nomor HP").max(150),
  password: z.string().min(1, "Isi password").max(200),
});

// Tambah/ubah admin (password: wajib saat tambah, opsional saat ubah, dicek di route)
export const adminSchema = z
  .object({
    name: z.string().max(100).transform(clean).optional().default(""),
    phone: phone.optional().default(""),
    email: email.optional().default(""),
    password: z.string().max(200).optional().default(""),
  })
  .refine((d) => d.phone || d.email, { message: "Isi email atau nomor HP", path: ["phone"] });
