import { defineConfig } from 'vite-plus'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  root: 'demo',
  plugins: [vue()],
  server: {
    host: '127.0.0.1',
    port: 5173,
  },
})
