import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// In development, requests to /api are proxied to the FastAPI backend so the
// browser can use relative URLs. In production the base URL is taken from
// VITE_API_URL (see src/lib/apiClient.js).
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      "/api": {
        target: process.env.VITE_PROXY_TARGET || "http://localhost:8000",
        changeOrigin: true,
      },
    },
  },
  build: {
    outDir: "dist",
    sourcemap: false,
    rollupOptions: {
      output: {
        // Split heavy vendors into their own cacheable chunks.
        manualChunks: {
          react: ["react", "react-dom", "react-router-dom"],
          charts: ["recharts"],
          query: ["@tanstack/react-query"],
        },
      },
    },
  },
});
