import { spawnSync } from 'node:child_process'

function run(command, args, env) {
  const result = spawnSync(command, args, {
    stdio: 'inherit',
    shell: process.platform === 'win32',
    env: { ...process.env, ...env },
  })
  if (result.error) throw result.error
  if (result.status !== 0) process.exit(result.status ?? 1)
}

run('vp', ['build'])
run('vp', ['build'], { VAPOR_BUILD: '1' })
run('vue-tsc', ['-p', 'tsconfig.build.json', '--emitDeclarationOnly'])
