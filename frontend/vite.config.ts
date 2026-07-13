import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// O frontend chama /api e /assets; o Vite repassa (proxy) pro backend em :3001.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      "/api": "http://localhost:3001",
      "/assets": "http://localhost:3001",
    },
  },
});
