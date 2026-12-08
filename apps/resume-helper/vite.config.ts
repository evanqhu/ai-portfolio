import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      // 前端里 fetch('/api/...') 会自动转发到 Express 后端
      "/api": "http://localhost:8787",
    },
  },
})
