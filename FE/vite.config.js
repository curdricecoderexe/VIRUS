import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath, URL } from 'node:url'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  server: {
    port: 5173,
    proxy: {
      // Dev: talk to the API without CORS ceremony. ws: true so the
      // Socket.IO handshake (chat/meetings realtime) upgrades correctly too.
      '/api': { target: 'http://localhost:4000', changeOrigin: true, ws: true },
    },
  },
})
