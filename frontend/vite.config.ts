import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig(({ mode }) => ({
  envPrefix: 'VITE_API_BASE_URL',
  plugins: [
    react(),
    tailwindcss(),
  ],
  server: {
    proxy: {
      '/api': {
        target: loadEnv(mode, process.cwd(), 'KATA_API_PROXY_TARGET').KATA_API_PROXY_TARGET
          || 'http://localhost:3000',
        changeOrigin: true,
      },
    },
  },
}))
