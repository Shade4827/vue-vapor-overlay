import { existsSync } from 'node:fs'
import { spawnSync } from 'node:child_process'

const result = spawnSync('npm', ['run', 'build'], {
  stdio: 'inherit',
  shell: process.platform === 'win32',
})
if (result.status === 0) process.exit(0)

const committed =
  existsSync('dist/vue-vapor-overlay.js') &&
  existsSync('dist/index.d.ts') &&
  existsSync('dist/vapor.js') &&
  existsSync('dist/vapor.d.ts')
if (committed) {
  console.warn('vue-vapor-overlay: rebuild failed; using the committed dist')
  process.exit(0)
}

process.exit(result.status ?? 1)
