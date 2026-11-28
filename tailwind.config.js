/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // Nuansa kayu hangat + satu aksen (oranye tembaga)
        wood: { 50: "#faf6f1", 100: "#f2e8db", 200: "#e3cfb4", 300: "#cfb08a", 500: "#8b6b4a", 700: "#5a4430", 900: "#2b2118" },
        accent: { 400: "#e8894a", 500: "#d9722f", 600: "#b95a1e" },
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
        display: ["Poppins", "Inter", "sans-serif"],
      },
    },
  },
  plugins: [],
};