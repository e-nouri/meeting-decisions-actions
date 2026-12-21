import path from "node:path";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // "@/components/..." means "src/components/..."
  resolve: { alias: { "@": path.resolve(import.meta.dirname, "src") } },
  // As nginx does in the container: /api/users gives /users of the API.
  server: { proxy: { "/api": { target: process.env.API_URL, rewrite: (url) => url.replace(/^\/api/, "") } } },
});
