import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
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

const distDir = join(dirname(fileURLToPath(import.meta.url)), '../dist')
const vaporBundle = readFileSync(join(distDir, 'vapor.js'), 'utf8')
const standardBundle = readFileSync(join(distDir, 'vue-vapor-overlay.js'), 'utf8')

function assert(condition, message) {
  if (!condition) throw new Error(message)
}

assert(
  vaporBundle.includes('defineVaporComponent'),
  'vapor entry should be compiled with defineVaporComponent',
)
assert(vaporBundle.includes('vapor=true'), 'vapor entry should come from a vapor SFC')
assert(
  !vaporBundle.includes('createElementVNode'),
  'vapor entry should not emit vdom render helpers',
)
assert(!vaporBundle.includes('openBlock'), 'vapor entry should not emit vdom render helpers')
assert(
  standardBundle.includes('createElementVNode') || standardBundle.includes('createElementBlock'),
  'default entry should stay a Virtual DOM component',
)
assert(!standardBundle.includes('defineVaporComponent'), 'default entry must not be Vapor-compiled')
assert(
  !standardBundle.includes('from"vue/vapor"'),
  'default entry must not import the Vapor runtime',
)

console.log('ssr smoke ok')
