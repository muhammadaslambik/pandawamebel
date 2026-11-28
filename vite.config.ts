import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Saat `npm run dev`, permintaan /api diteruskan ke wrangler (port 8788)
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: { "/api": "http://localhost:8788", "/sitemap.xml": "http://localhost:8788" },
  },
  build: { outDir: "dist", sourcemap: false },
});