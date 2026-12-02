import { icons as lucide } from '@iconify-json/lucide'
import tailwindcss from '@tailwindcss/vite'
import vue from '@vitejs/plugin-vue'
import { defineConfig, loadEnv } from 'vite'
import { iconNames } from './src/shared/icon-names.ts'

const icons = Object.fromEntries(
  iconNames.map((name) => [
    name,
    { width: lucide.width, height: lucide.height, ...lucide.icons[name.slice('i-lucide-'.length)] },
  ]),
)

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '')
  const proxy = {
    '^/backend/mbg4(?:/|$)': {
      target: env.MBG4_PROXY_TARGET || 'http://localhost:8084',
      changeOrigin: true,
      rewrite: (path: string) => path.replace(/^\/backend\/mbg4/, ''),
    },
    '^/api(?:/|$)': {
      target: env.MBG4_PROXY_TARGET || 'http://localhost:8084',
      changeOrigin: true,
    },
    '^/mbg4-api(?:/|$)': {
      target: env.MBG4_PROXY_TARGET || 'http://localhost:8084',
      rewrite: (path: string) => path.replace(/^\/mbg4-api/, ''),
    },
    '^/mbg1-api/api/dapur(?:[?]|$)': {
      target: env.MBG1_DAPUR_PROXY_TARGET || 'http://localhost:8083',
      rewrite: (path: string) => path.replace(/^\/mbg1-api/, ''),
    },
    '^/mbg1-api/api/(home|kelompok|bahan-baku|resep|menu)(?:[/\\?]|$)': {
      target: env.MBG1_PROXY_TARGET || 'http://localhost:8081',
      rewrite: (path: string) => path.replace(/^\/mbg1-api/, ''),
    },
  }
  return {
    plugins: [vue(), tailwindcss()],
    define: { __SIMBG_ICONS__: JSON.stringify(icons) },
    server: { port: 5173, strictPort: true, proxy },
    preview: { proxy },
  }
})
