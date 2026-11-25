import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

const root = fileURLToPath(new URL('.', import.meta.url))

export default defineConfig({
  plugins: [vue()],
  build: {
    lib: {
      entry: resolve(root, 'src/index.ts'),
      name: 'VueVaporOverlay',
      fileName: 'vue-vapor-overlay',
      formats: ['es'],
    },
    rollupOptions: {
      external: ['vue'],
    },
    sourcemap: true,
    emptyOutDir: true,
    minify: true,
  },
})
