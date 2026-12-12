import { defineConfig, type Plugin } from 'vite'
import vue from '@vitejs/plugin-vue'
import { fileURLToPath } from 'node:url'

const variant = process.env.BENCH_VARIANT
if (variant !== 'a' && variant !== 'b' && variant !== 'c') {
  throw new Error('Set BENCH_VARIANT to a, b, or c')
}

const entries: Record<'a' | 'b' | 'c', string> = {
  a: 'src/a/main.ts',
  b: 'src/b/main.ts',
  c: 'src/c/main.ts',
}

const overlayVapor = fileURLToPath(new URL('../dist/vapor.js', import.meta.url))
const overlayVdom = fileURLToPath(new URL('../dist/vue-vapor-overlay.js', import.meta.url))

function htmlEntry(): Plugin {
  const entry = `/${entries[variant as 'a' | 'b' | 'c']}`
  return {
    name: 'bench-html-entry',
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        return html.replace('/src/main.ts', entry)
      },
    },
  }
}

export default defineConfig({
  plugins: [vue(), htmlEntry()],
  resolve: {
    dedupe: ['vue'],
    alias: [
      { find: 'vue-vapor-overlay/vapor', replacement: overlayVapor },
      { find: 'vue-vapor-overlay', replacement: overlayVdom },
    ],
  },
  define: {
    __VUE_OPTIONS_API__: 'false',
    __VUE_PROD_DEVTOOLS__: 'false',
    __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: 'false',
  },
  build: {
    outDir: `dist/${variant}`,
    emptyOutDir: true,
    sourcemap: false,
    minify: 'esbuild',
    cssMinify: true,
    target: 'es2022',
    modulePreload: { polyfill: false },
    reportCompressedSize: false,
    rollupOptions: {
      output: {
        entryFileNames: 'entry.js',
        chunkFileNames: '[name].js',
        assetFileNames: '[name][extname]',
        manualChunks(id) {
          const normalized = id.replace(/\\/g, '/')
          if (normalized === overlayVapor || normalized === overlayVdom) return 'overlay'
          if (normalized.includes('/node_modules/vue/') || normalized.includes('/node_modules/@vue/')) {
            return 'vue'
          }
        },
      },
    },
  },
})
