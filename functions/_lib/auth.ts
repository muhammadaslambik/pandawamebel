import { SignJWT, jwtVerify } from "jose";

const ITERATIONS = 100000; // batas iterasi PBKDF2 di Cloudflare Workers
const enc = new TextEncoder();

const toB64 = (buf: ArrayBuffer) => btoa(String.fromCharCode(...new Uint8Array(buf)));
const fromB64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

async function derive(password: string, salt: Uint8Array, iterations: number) {
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  return crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations }, key, 256);
}

// Hasil: pbkdf2$iterasi$salt_b64$hash_b64
export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hash = await derive(password, salt, ITERATIONS);
  return `pbkdf2$${ITERATIONS}$${toB64(salt.buffer)}$${toB64(hash)}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [scheme, iter, saltB64, hashB64] = stored.split("$");
  if (scheme !== "pbkdf2") return false;
  const hash = await derive(password, fromB64(saltB64), parseInt(iter, 10));
  const a = new Uint8Array(hash);
  const b = fromB64(hashB64);
  if (a.length !== b.length) return false;
  let diff = 0; // perbandingan waktu-konstan
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

export async function signToken(payload: { sub: string; email: string }, secret: string) {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(enc.encode(secret));
}

export async function verifyToken(token: string, secret: string) {
  const { payload } = await jwtVerify(token, enc.encode(secret));
  return payload as { sub: string; email: string };
}