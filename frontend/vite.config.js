import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["favicon.svg", "icons/icon-192.png", "icons/icon-512.png"],
      manifest: {
        name: "Danfoss Drive Monitoring",
        short_name: "Drive Monitor",
        description: "Cloud monitoring dashboard for a Danfoss FC 302 drive",
        id: "/",
        start_url: "/",
        scope: "/",
        lang: "en",
        display: "standalone",
        theme_color: "#0b1220",
        background_color: "#0b1220",
        icons: [
          {
            src: "/icons/icon-192.png",
            sizes: "192x192",
            type: "image/png"
          },
          {
            src: "/icons/icon-512.png",
            sizes: "512x512",
            type: "image/png"
          }
        ]
      },
      workbox: {
        navigateFallback: "/index.html",
        runtimeCaching: []
      }
    })
  ]
});
