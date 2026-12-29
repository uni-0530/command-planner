import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // /api で始まるものは、APIサーバー（3001番）に回す
    proxy: {
      '/api': 'http://127.0.0.1:3001',
    },
  },
})
