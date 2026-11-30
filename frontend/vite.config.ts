import path from "path"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    // "@/..." oznacza folder src/, np. "@/components/ui/button"
    alias: {
      "@": path.resolve(import.meta.dirname, "./src"),
    },
  },
  server: {
    // Serwer słucha też w sieci domowej, żeby otworzyć aplikację na telefonie.
    host: true,
    // Zapytania na /api/... przekazujemy do FastAPI bez przedrostka /api,
    // np. /api/auth/me → http://127.0.0.1:8000/auth/me
    proxy: {
      "/api": {
        target: "http://127.0.0.1:8000",
        changeOrigin: true,
        rewrite: (p) => p.replace(/^\/api/, ""),
      },
    },
  },
})
