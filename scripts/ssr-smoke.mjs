import { createSSRApp, h } from 'vue'
import { renderToString } from '@vue/server-renderer'
import { VaporOverlay } from '../dist/vue-vapor-overlay.js'

if (typeof window !== 'undefined' || typeof document !== 'undefined') {
  throw new Error('SSR smoke must run without a DOM')
}

const html = await renderToString(
  createSSRApp({
    render: () =>
      h('section', { style: 'position: relative; height: 240px' }, [
        h(VaporOverlay, {
          mode: 'parent',
          density: 1.2,
          opacity: 0.4,
          color: '#ffffff',
          direction: 'up',
        }),
      ]),
  }),
)

const fixed = await renderToString(
  createSSRApp({
    render: () => h(VaporOverlay, { mode: 'viewport' }),
  }),
)

function assertIncludes(source, needle, label) {
  const compact = source.replace(/\s*:\s*/g, ':')
  if (!source.includes(needle) && !compact.includes(needle.replace(/\s*:\s*/g, ':'))) {
    throw new Error(`${label} missing ${JSON.stringify(needle)}\n${source}`)
  }
}

assertIncludes(html, 'data-vapor-overlay', 'parent render')
assertIncludes(html, 'pointer-events: none', 'parent render')
assertIncludes(html, 'aria-hidden="true"', 'parent render')
assertIncludes(html, 'position: absolute', 'parent render')
assertIncludes(fixed, 'position: fixed', 'viewport render')

console.log('ssr smoke ok')
