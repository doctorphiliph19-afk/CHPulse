import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const backendProxy = {
    '/api': {
      target: env.VITE_BACKEND_URL || 'http://localhost:3000',
      changeOrigin: true,
    },
  }

  return {
    plugins: [react()],
    preview: {
      allowedHosts: ['chpulsewebap.onrender.com'],
      proxy: backendProxy,
    },
    server: {
      port: 5173,
      proxy: backendProxy,
    },
  }
})
