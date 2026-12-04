import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'

// Adres backendu w trybie deweloperskim (server/: npm run dev)
const API_TARGET = 'http://localhost:3000'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    vue(),
    vueDevTools(),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    // Proxy: przeglądarka widzi API pod tym samym adresem co frontend.
    // - ciasteczko z refresh tokenem działa bez dodatkowej konfiguracji,
    // - obrazki z /uploads nie są blokowane przez nagłówek
    //   Cross-Origin-Resource-Policy: same-origin (ustawia go helmet()).
    proxy: {
      '/api': API_TARGET,
      '/uploads': API_TARGET,
    },
  },
})
