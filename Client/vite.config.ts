import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { crx } from '@crxjs/vite-plugin'
import tailwindcss from '@tailwindcss/vite'
import manifest from './manifest.config.ts'

const rootDir = path.dirname(fileURLToPath(import.meta.url))
const isPages = process.env.BUILD_TARGET === 'pages'

export default defineConfig({
  base: isPages ? '/Tabnest/' : '/',
  plugins: [
    react(),
    tailwindcss(),
    ...(isPages ? [] : [crx({ manifest })]),
  ],
  resolve: {
    alias: {
      '@': path.resolve(rootDir, './src'),
    },
  },
  build: {
    outDir: isPages ? 'dist-pages' : 'dist-extension',
    emptyOutDir: true,
  },
  server: {
    port: 5173,
    strictPort: true,
    hmr: {
      port: 5173,
    },
  },
})
