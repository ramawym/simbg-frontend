import { icons as lucide } from '@iconify-json/lucide'
import tailwindcss from '@tailwindcss/vite'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'
import { iconNames } from './src/shared/icon-names.ts'

const icons = Object.fromEntries(iconNames.map((name) => [
  name,
  { width: lucide.width, height: lucide.height, ...lucide.icons[name.slice('i-lucide-'.length)] },
]))

export default defineConfig({
  plugins: [vue(), tailwindcss()],
  define: { __SIMBG_ICONS__: JSON.stringify(icons) },
  server: { port: 5173, strictPort: true },
})
