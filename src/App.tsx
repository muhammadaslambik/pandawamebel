import { lazy, Suspense } from "react";
import { Routes, Route } from "react-router-dom";
import { SettingsProvider } from "./lib/settings";
import Layout from "./components/Layout";
import Home from "./pages/Home";
import { Products, ProductDetail, Projects, ProjectDetail, GalleryPage } from "./pages/Catalog";
import { About, Services, Blog, Post, Contact, NotFound } from "./pages/Content";

// Panel admin dimuat terpisah agar situs publik tetap ringan
const AdminApp = lazy(() => import("./admin/AdminApp"));

export default function App() {
  return (
    <SettingsProvider>
      <Routes>
        <Route path="/admin/*" element={<Suspense fallback={<p className="p-8">Memuat…</p>}><AdminApp /></Suspense>} />
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="tentang" element={<About />} />
          <Route path="layanan" element={<Services />} />
          <Route path="produk" element={<Products />} />
          <Route path="produk/:slug" element={<ProductDetail />} />
          <Route path="proyek" element={<Projects />} />
          <Route path="proyek/:slug" element={<ProjectDetail />} />
          <Route path="galeri" element={<GalleryPage />} />
          <Route path="artikel" element={<Blog />} />
          <Route path="artikel/:slug" element={<Post />} />
          <Route path="kontak" element={<Contact />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </SettingsProvider>
  );
}
