// Tipe environment variable untuk Cloudflare Pages Functions
export type Env = {
  DATABASE_URL: string;
  JWT_SECRET: string;
  IMAGEKIT_PUBLIC_KEY: string;
  IMAGEKIT_PRIVATE_KEY: string;
  IMAGEKIT_URL_ENDPOINT: string;
  SITE_URL: string;
  // Opsional: koneksi Cloudflare untuk menu Domain di CMS (isi sebagai secret)
  CF_API_TOKEN?: string;
  CF_ACCOUNT_ID?: string;
  CF_PAGES_PROJECT?: string;
};