import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'client', 'src'),
      '@shared': path.resolve(__dirname, 'shared'),
      '@assets': path.resolve(__dirname, 'attached_assets'),
    },
  },
  root: path.resolve(__dirname, 'client'),
  server: {
    host: true,
    allowedHosts: 'all', // allow Replit *.replit.dev host
    port: 5173,
    proxy: {
      '/api': {
        target: 'https://childcloud-api-staging-eu-958682143036.europe-west1.run.app',
        changeOrigin: true,
      },
    },
  },
  build: {
    outDir: path.resolve(__dirname, 'dist/public'),
    assetsDir: 'assets',
    emptyOutDir: true,
    sourcemap: false,
  },
})
