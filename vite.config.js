import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath, URL } from 'node:url'

export default defineConfig({
  plugins: [react()],
  build: { rollupOptions: { input: { main: fileURLToPath(new URL('./index.html', import.meta.url)), homologacao: fileURLToPath(new URL('./homologacao-ponto.html', import.meta.url)) } } },
  server: {
    port: 5173
  }
})
