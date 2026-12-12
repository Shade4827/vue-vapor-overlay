/**
 * Production benchmark: VDOM vs Vapor vs mixed VaporOverlay.
 *
 *   cd bench && npm install
 *   node measure.mjs
 *   node measure.mjs --runs 1 --warmup 0 --only a --counts 1 --fps-ms 1000
 *
 * Reads the repo's prebuilt dist (../dist). Does not rewrite it.
 */
import { execSync, spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { createServer } from 'node:http'
import { gzipSync, brotliCompressSync, constants } from 'node:zlib'
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { dirname, extname, join, normalize, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import os from 'node:os'
import { chromium } from 'playwright'

const benchDir = dirname(fileURLToPath(import.meta.url))
const repoDir = resolve(benchDir, '..')
const resultsDir = join(benchDir, 'results')
const args = process.argv.slice(2)

function flag(name, fallback) {
  const index = args.indexOf(name)
  if (index === -1) return fallback
  return args[index + 1]
}

const buildOnly = args.includes('--build-only')
const skipFps = args.includes('--skip-fps')
const skipUasm = args.includes('--skip-uasm')
const uasmRuns = Number(flag('--uasm-runs', '3'))
const runs = Number(flag('--runs', '20'))
const warmup = Number(flag('--warmup', '1'))
const fpsMs = Number(flag('--fps-ms', '10000'))
const updates = Number(flag('--updates', '1000'))
const only = new Set(flag('--only', 'a,b,c').split(','))
const counts = flag('--counts', '1,50').split(',').map((value) => Number(value))

const VARIANTS = [
  { id: 'a', port: 4173, label: 'A createApp + vue-vapor-overlay' },
  { id: 'b', port: 4174, label: 'B createVaporApp + vue-vapor-overlay/vapor' },
  { id: 'c', port: 4175, label: 'C createApp + vaporInteropPlugin + vue-vapor-overlay/vapor' },
].filter((variant) => only.has(variant.id))

const VIEWPORT = { width: 1280, height: 720 }

function readJson(path) {
  return JSON.parse(readFileSync(path, 'utf8'))
}

function sha256(path) {
  return createHash('sha256').update(readFileSync(path)).digest('hex')
}

function git(command) {
  return execSync(command, { cwd: repoDir, encoding: 'utf8' }).trim()
}

function runCommand(command, commandArgs, env) {
  return new Promise((resolvePromise, reject) => {
    const child = spawn(command, commandArgs, {
      cwd: benchDir,
      stdio: 'inherit',
      env: { ...process.env, ...env },
    })
    child.on('error', reject)
    child.on('exit', (code) => {
      if (code === 0) resolvePromise()
      else reject(new Error(`${command} ${commandArgs.join(' ')} exited ${code}`))
    })
  })
}

async function buildAll() {
  for (const variant of VARIANTS) {
    console.log(`\n=== vite build ${variant.id} ===`)
    await runCommand(process.execPath, [join(benchDir, 'node_modules/vite/bin/vite.js'), 'build'], {
      BENCH_VARIANT: variant.id,
    })
  }
}

function walk(dir) {
  const files = []
  for (const name of readdirSync(dir)) {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) files.push(...walk(path))
    else files.push(path)
  }
  return files
}

function compressedSize(buffer) {
  const gzip = gzipSync(buffer, { level: 9 }).length
  const brotli = brotliCompressSync(buffer, {
    params: { [constants.BROTLI_PARAM_QUALITY]: 11 },
  }).length
  return { raw: buffer.length, gzip, brotli }
}

function bundleReport() {
  const reports = {}
  for (const variant of VARIANTS) {
    const dir = join(benchDir, 'dist', variant.id)
    const files = walk(dir)
      .filter((path) => extname(path) === '.js' || extname(path) === '.html' || extname(path) === '.css')
      .sort()
    const listed = files.map((path) => {
      const buffer = readFileSync(path)
      return {
        file: path.slice(dir.length + 1),
        ...compressedSize(buffer),
      }
    })
    const js = listed.filter((file) => file.file.endsWith('.js'))
    const sum = (key) => js.reduce((total, file) => total + file[key], 0)
    const overlay = js.find((file) => file.file === 'overlay.js')
    const vue = js.find((file) => file.file === 'vue.js')
    const entry = js.find((file) => file.file === 'entry.js')
    reports[variant.id] = {
      label: variant.label,
      files: listed,
      jsTotal: { raw: sum('raw'), gzip: sum('gzip'), brotli: sum('brotli') },
      overlay: overlay ?? null,
      vue: vue ?? null,
      entry: entry ?? null,
    }
    console.log(
      `${variant.id} JS raw=${sum('raw')} gzip=${sum('gzip')} brotli=${sum('brotli')} overlay=${overlay?.raw ?? 'MISSING'}`,
    )
  }
  return reports
}

function startStatic(root, port) {
  const rootResolved = resolve(root)
  const types = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
  }
  const server = createServer((req, res) => {
    try {
      const url = new URL(req.url || '/', 'http://127.0.0.1')
      let pathname = decodeURIComponent(url.pathname)
      if (pathname.endsWith('/')) pathname += 'index.html'
      const filePath = normalize(join(rootResolved, pathname))
      if (!filePath.startsWith(rootResolved)) {
        res.writeHead(403).end('forbidden')
        return
      }
      const data = readFileSync(filePath)
      res.writeHead(200, {
        'Content-Type': types[extname(filePath)] || 'application/octet-stream',
        'Cache-Control': 'no-store',
        'Cross-Origin-Opener-Policy': 'same-origin',
        'Cross-Origin-Embedder-Policy': 'require-corp',
        'Cross-Origin-Resource-Policy': 'same-origin',
      })
      res.end(data)
    } catch (error) {
      res.writeHead(404).end(String(error))
    }
  })
  return new Promise((resolvePromise) => {
    server.listen(port, '127.0.0.1', () => resolvePromise(server))
  })
}

function withTimeout(promise, ms, label) {
  return new Promise((resolvePromise, reject) => {
    const timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms)
    promise.then(
      (value) => {
        clearTimeout(timer)
        resolvePromise(value)
      },
      (error) => {
        clearTimeout(timer)
        reject(error)
      },
    )
  })
}

async function readCdpMemory(cdp) {
  await cdp.send('HeapProfiler.collectGarbage')
  await cdp.send('HeapProfiler.collectGarbage')
  const metrics = await cdp.send('Performance.getMetrics')
  const metricMap = Object.fromEntries(metrics.metrics.map((metric) => [metric.name, metric.value]))
  let heapUsage = null
  let heapUsageError = null
  try {
    heapUsage = await cdp.send('Runtime.getHeapUsage')
  } catch (error) {
    heapUsageError = error instanceof Error ? error.message : String(error)
  }
  return {
    jsHeapUsedSize: metricMap.JSHeapUsedSize ?? null,
    jsHeapTotalSize: metricMap.JSHeapTotalSize ?? null,
    nodes: metricMap.Nodes ?? null,
    jsEventListeners: metricMap.JSEventListeners ?? null,
    documents: metricMap.Documents ?? null,
    scriptDuration: metricMap.ScriptDuration ?? null,
    taskDuration: metricMap.TaskDuration ?? null,
    layoutCount: metricMap.LayoutCount ?? null,
    recalcStyleCount: metricMap.RecalcStyleCount ?? null,
    heapUsage,
    heapUsageError,
  }
}

async function tryUserAgentMemory(page) {
  const started = Date.now()
  try {
    const result = await withTimeout(
      page.evaluate(async () => {
        if (typeof performance.measureUserAgentSpecificMemory !== 'function') {
          return { unsupported: true }
        }
        const measured = await performance.measureUserAgentSpecificMemory()
        return {
          bytes: measured.bytes,
          breakdown: measured.breakdown.map((part) => ({
            bytes: part.bytes,
            types: part.types,
          })),
        }
      }),
      20000,
      'measureUserAgentSpecificMemory',
    )
    return { result, error: null, elapsedMs: Date.now() - started }
  } catch (error) {
    return {
      result: null,
      error: error instanceof Error ? error.message : String(error),
      elapsedMs: Date.now() - started,
    }
  }
}

function quantile(sorted, p) {
  const index = (sorted.length - 1) * p
  const lo = Math.floor(index)
  const hi = Math.ceil(index)
  if (lo === hi) return sorted[lo]
  return sorted[lo] * (hi - index) + sorted[hi] * (index - lo)
}

function summarize(values) {
  const sorted = values.filter((value) => Number.isFinite(value)).sort((a, b) => a - b)
  if (sorted.length === 0) return null
  const mean = sorted.reduce((total, value) => total + value, 0) / sorted.length
  return {
    n: sorted.length,
    min: sorted[0],
    p25: quantile(sorted, 0.25),
    median: quantile(sorted, 0.5),
    p75: quantile(sorted, 0.75),
    max: sorted[sorted.length - 1],
    mean,
  }
}

function pick(run, path) {
  let current = run
  for (const key of path) {
    if (current == null) return null
    current = current[key]
  }
  return typeof current === 'number' ? current : null
}

async function measureOnce(browser, variant, count) {
  const context = await browser.newContext({
    viewport: VIEWPORT,
    deviceScaleFactor: 1,
    reducedMotion: 'no-preference',
    colorScheme: 'light',
    locale: 'en-US',
    timezoneId: 'UTC',
    serviceWorkers: 'block',
  })
  const page = await context.newPage()
  page.setDefaultTimeout(180000)
  const cdp = await context.newCDPSession(page)
  const pageErrors = []
  page.on('pageerror', (error) => {
    pageErrors.push(error instanceof Error ? error.message : String(error))
  })
  try {
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 })
    await cdp.send('Network.setCacheDisabled', { cacheDisabled: true })
    await cdp.send('Performance.enable')
    await cdp.send('HeapProfiler.enable')
    await page.goto(`http://127.0.0.1:${variant.port}/?n=${count}`, {
      waitUntil: 'load',
      timeout: 60000,
    })
    await page.waitForFunction(() => window.__pageTiming || window.__pageTimingError, null, {
      timeout: 20000,
    })
    const timing = await page.evaluate(() => window.__pageTiming)
    if (!timing || timing.error) {
      throw new Error(`paint timing failed: ${JSON.stringify(timing)} errors=${pageErrors.join(' | ')}`)
    }
    if (timing.reducedMotion !== false) {
      throw new Error(`prefers-reduced-motion was active: ${JSON.stringify(timing)}`)
    }
    if (timing.canvasCount !== count || timing.overlayCount !== count) {
      throw new Error(`instance count mismatch: ${JSON.stringify(timing)}`)
    }
    if (timing.devicePixelRatio !== 1) {
      throw new Error(`unexpected devicePixelRatio ${timing.devicePixelRatio}`)
    }
    const metricsAtPaint = await cdp.send('Performance.getMetrics')
    const metricMap = Object.fromEntries(metricsAtPaint.metrics.map((metric) => [metric.name, metric.value]))
    const paintsSettled = await page.evaluate(
      () =>
        new Promise((resolvePaints) => {
          requestAnimationFrame(() => {
            requestAnimationFrame(() => {
              resolvePaints(
                performance.getEntriesByType('paint').map((entry) => ({
                  name: entry.name,
                  startTime: entry.startTime,
                })),
              )
            })
          })
        }),
    )

    const memoryAfterMount = await readCdpMemory(cdp)

    let frames = null
    if (!skipFps) {
      frames = await page.evaluate((duration) => window.__vaporBench.measureFrames(duration), fpsMs)
    }
    const memoryAfterAnimation = skipFps ? null : await readCdpMemory(cdp)

    const serial = await page.evaluate((countUpdates) => window.__vaporBench.runSerial(countUpdates), updates)
    const burst = await page.evaluate((countUpdates) => window.__vaporBench.runBurst(countUpdates), updates)
    const host = await page.evaluate(() => {
      const element = document.querySelector('.host')
      return {
        color: element?.getAttribute('data-color') ?? null,
        density: element?.getAttribute('data-density') ?? null,
        opacity: element?.getAttribute('data-opacity') ?? null,
      }
    })
    if (host.color !== '#f0d5cc' || host.density !== '3' || host.opacity !== '1') {
      throw new Error(`prop flush mismatch ${JSON.stringify(host)} errors=${pageErrors.join(' | ')}`)
    }

    return {
      variant: variant.id,
      count,
      pageErrors,
      timing,
      scriptDurationAtPaint: metricMap.ScriptDuration ?? null,
      taskDurationAtPaint: metricMap.TaskDuration ?? null,
      nodesAtPaint: metricMap.Nodes ?? null,
      jsEventListenersAtPaint: metricMap.JSEventListeners ?? null,
      paintsSettled,
      memoryAfterMount,
      memoryAfterAnimation,
      frames,
      serial,
      burst,
      host,
    }
  } finally {
    await context.close()
  }
}

async function measureOnceRetry(browser, variant, count) {
  try {
    return await measureOnce(browser, variant, count)
  } catch (error) {
    console.error(`retry ${variant.id} n=${count}:`, error instanceof Error ? error.message : error)
    return await measureOnce(browser, variant, count)
  }
}

async function measureUserAgentMemory(browser, variant, count) {
  const context = await browser.newContext({
    viewport: VIEWPORT,
    deviceScaleFactor: 1,
    reducedMotion: 'no-preference',
    colorScheme: 'light',
    locale: 'en-US',
    timezoneId: 'UTC',
    serviceWorkers: 'block',
  })
  const page = await context.newPage()
  page.setDefaultTimeout(180000)
  const cdp = await context.newCDPSession(page)
  try {
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 })
    await cdp.send('Network.setCacheDisabled', { cacheDisabled: true })
    await cdp.send('Performance.enable')
    await cdp.send('HeapProfiler.enable')
    await page.goto(`http://127.0.0.1:${variant.port}/?n=${count}`, {
      waitUntil: 'load',
      timeout: 60000,
    })
    await page.waitForFunction(() => window.__pageTiming && !window.__pageTiming.error, null, {
      timeout: 20000,
    })
    await readCdpMemory(cdp)
    const afterMount = await tryUserAgentMemory(page)
    if (!skipFps) {
      await page.evaluate((duration) => window.__vaporBench.measureFrames(duration), fpsMs)
      await readCdpMemory(cdp)
    }
    const afterAnimation = skipFps ? null : await tryUserAgentMemory(page)
    return { variant: variant.id, count, afterMount, afterAnimation }
  } finally {
    await context.close()
  }
}

function summarizeRuns(samples) {
  const groups = new Map()
  for (const sample of samples) {
    const key = `${sample.variant}:${sample.count}`
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(sample)
  }
  const summary = {}
  const fields = {
    syncMountMs: ['timing', 'syncMountMs'],
    mountToFirstPaintMs: ['timing', 'mountToFirstPaintMs'],
    scriptResourceDurationMs: ['timing', 'scriptResourceDurationMs'],
    fcpMs: null,
    fpMs: null,
    entryBodyMs: ['timing', 'entryBodyMs'],
    mountMarkMs: ['timing', 'mountMarkMs'],
    scriptDurationAtPaintS: ['scriptDurationAtPaint'],
    taskDurationAtPaintS: ['taskDurationAtPaint'],
    nodesAtPaint: ['nodesAtPaint'],
    listenersAtPaint: ['jsEventListenersAtPaint'],
    heapUsedAfterMount: ['memoryAfterMount', 'jsHeapUsedSize'],
    heapTotalAfterMount: ['memoryAfterMount', 'jsHeapTotalSize'],
    heapUsageUsedAfterMount: ['memoryAfterMount', 'heapUsage', 'usedSize'],
    heapUsageTotalAfterMount: ['memoryAfterMount', 'heapUsage', 'totalSize'],
    nodesAfterMount: ['memoryAfterMount', 'nodes'],
    listenersAfterMount: ['memoryAfterMount', 'jsEventListeners'],
    heapUsedAfterAnimation: ['memoryAfterAnimation', 'jsHeapUsedSize'],
    heapTotalAfterAnimation: ['memoryAfterAnimation', 'jsHeapTotalSize'],
    heapUsageUsedAfterAnimation: ['memoryAfterAnimation', 'heapUsage', 'usedSize'],
    nodesAfterAnimation: ['memoryAfterAnimation', 'nodes'],
    listenersAfterAnimation: ['memoryAfterAnimation', 'jsEventListeners'],
    fps: ['frames', 'fps'],
    frameMsP50: ['frames', 'frameMs', 'p50'],
    frameMsP95: ['frames', 'frameMs', 'p95'],
    frameMsMean: ['frames', 'frameMs', 'mean'],
    longFrames20: ['frames', 'longFrames20'],
    longFrames50: ['frames', 'longFrames50'],
    frameCount: ['frames', 'frames'],
    frameElapsedMs: ['frames', 'elapsedMs'],
    serialTotalMs: ['serial', 'totalMs'],
    serialPerMs: ['serial', 'perMs'],
    serialSampleMedianMs: ['serial', 'sampleMedian'],
    serialSampleP95Ms: ['serial', 'sampleP95'],
    burstTotalMs: ['burst', 'totalMs'],
    burstSyncMs: ['burst', 'syncMs'],
    burstFlushMs: ['burst', 'flushMs'],
    burstPerMs: ['burst', 'perMs'],
  }

  for (const [key, group] of groups) {
    const metrics = {}
    for (const [name, path] of Object.entries(fields)) {
      if (name === 'fcpMs' || name === 'fpMs') {
        const paintName = name === 'fcpMs' ? 'first-contentful-paint' : 'first-paint'
        metrics[name] = summarize(
          group.map((sample) => {
            const paints = sample.paintsSettled ?? sample.timing?.paints ?? []
            const match = paints.find((paint) => paint.name === paintName)
            return match ? match.startTime : null
          }),
        )
        continue
      }
      metrics[name] = summarize(group.map((sample) => pick(sample, path)))
    }
    const [variant, count] = key.split(':')
    summary[key] = {
      variant,
      count: Number(count),
      samples: group.length,
      metrics,
      uasmErrors: { afterMount: [], afterAnimation: [] },
    }
  }
  return summary
}

function barChart(title, unit, series) {
  const width = 520
  const height = 280
  const left = 56
  const right = 16
  const top = 36
  const bottom = 48
  const max = Math.max(...series.map((item) => item.value), 0)
  const axisMax = max === 0 ? 1 : max * 1.18
  const plotW = width - left - right
  const plotH = height - top - bottom
  const gap = 18
  const barW = (plotW - gap * (series.length + 1)) / series.length
  const colors = { a: '#3b6ea5', b: '#e07a3d', c: '#2f9e7a' }
  const bars = series
    .map((item, index) => {
      const h = (item.value / axisMax) * plotH
      const x = left + gap + index * (barW + gap)
      const y = top + plotH - h
      const label = item.value >= 100 ? item.value.toFixed(0) : item.value >= 10 ? item.value.toFixed(1) : item.value.toFixed(2)
      return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${h.toFixed(1)}" fill="${colors[item.id]}" rx="3"/>
      <text x="${(x + barW / 2).toFixed(1)}" y="${Math.max(top + 12, y - 6).toFixed(1)}" text-anchor="middle" font-size="12" font-family="sans-serif" fill="#1c2430">${label}</text>
      <text x="${(x + barW / 2).toFixed(1)}" y="${(height - 18).toFixed(1)}" text-anchor="middle" font-size="13" font-family="sans-serif" fill="#1c2430">${item.name}</text>`
    })
    .join('\n')
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <rect width="100%" height="100%" fill="#f7f4ef"/>
    <text x="16" y="22" font-size="14" font-family="sans-serif" fill="#1c2430">${title}</text>
    <text x="16" y="${height - 4}" font-size="11" font-family="sans-serif" fill="#5c6770">${unit}</text>
    <line x1="${left}" y1="${top + plotH}" x2="${width - right}" y2="${top + plotH}" stroke="#c8c1b6"/>
    ${bars}
  </svg>`
}

function buildChartSvg(summary, bundles) {
  const panels = []
  const take = (count, metric, fromBundle) => {
    const series = []
    for (const variant of VARIANTS) {
      if (fromBundle) {
        const bytes = bundles[variant.id]?.jsTotal?.gzip
        if (typeof bytes !== 'number') return null
        series.push({ id: variant.id, name: variant.id.toUpperCase(), value: bytes / 1024 })
        continue
      }
      const median = summary[`${variant.id}:${count}`]?.metrics?.[metric]?.median
      if (typeof median !== 'number') return null
      series.push({ id: variant.id, name: variant.id.toUpperCase(), value: median })
    }
    return series
  }

  const specs = [
    ['JS 合計 gzip', 'KiB（中央値ではなく実測サイズ）', null, true],
    ['1枚 マウント→初回キャンバス', 'ms・中央値', 'mountToFirstPaintMs', false, 1],
    ['1枚 マウント後 JS ヒープ', 'MiB・中央値', 'heapUsedAfterMount', false, 1],
    ['1枚 逐次更新 1000 回', 'ms・中央値', 'serialTotalMs', false, 1],
    ['1枚 FPS', 'frames/s・中央値', 'fps', false, 1],
    ['50枚 マウント→初回キャンバス', 'ms・中央値', 'mountToFirstPaintMs', false, 50],
    ['50枚 マウント後 JS ヒープ', 'MiB・中央値', 'heapUsedAfterMount', false, 50],
    ['50枚 逐次更新 1000 回', 'ms・中央値', 'serialTotalMs', false, 50],
    ['50枚 FPS', 'frames/s・中央値', 'fps', false, 50],
    ['1枚 同期マウント呼び出し', 'ms・中央値', 'syncMountMs', false, 1],
  ]

  for (const spec of specs) {
    const [title, unit, metric, isBundle, count] = spec
    let series = isBundle ? take(1, null, true) : take(count, metric, false)
    if (!series) continue
    if (metric === 'heapUsedAfterMount') {
      series = series.map((item) => ({ ...item, value: item.value / 1048576 }))
    }
    panels.push(barChart(title, unit, series))
  }

  const cells = panels
    .map(
      (svg) =>
        `<div style="background:#f7f4ef;border:1px solid #e4ddd2;border-radius:8px;overflow:hidden">${svg}</div>`,
    )
    .join('')
  return `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <style>
    body { margin: 0; background: #efeae3; color: #1c2430; font-family: sans-serif; }
    h1 { font-size: 22px; margin: 20px 24px 4px; }
    p { margin: 0 24px 16px; color: #5c6770; font-size: 13px; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; padding: 0 24px 24px; }
  </style>
</head>
<body>
  <h1>VaporOverlay — VDOM / Vapor / 混合</h1>
  <p>A = createApp + 通常 import。B = createVaporApp + /vapor。C = createApp + vaporInteropPlugin + /vapor。棒は中央値（gzip のみ実サイズ）。</p>
  <div class="grid">${cells}</div>
</body>
</html>`
}

async function writeChart(summary, bundles) {
  const html = buildChartSvg(summary, bundles)
  const htmlPath = join(resultsDir, 'chart.html')
  writeFileSync(htmlPath, html)
  const browser = await chromium.launch({ headless: true, channel: 'chrome' })
  const page = await browser.newPage({ viewport: { width: 1120, height: 1600 }, deviceScaleFactor: 2 })
  await page.goto(`file://${htmlPath}`)
  const pngPath = join(resultsDir, 'chart.png')
  await page.screenshot({ path: pngPath, fullPage: true })
  mkdirSync('/opt/cursor/artifacts', { recursive: true })
  const artifactPath = '/opt/cursor/artifacts/vapor-overlay-benchmark.png'
  writeFileSync(artifactPath, readFileSync(pngPath))
  await browser.close()
  console.log(`chart ${pngPath}`)
}

async function main() {
  mkdirSync(resultsDir, { recursive: true })
  const vuePkg = readJson(join(benchDir, 'node_modules/vue/package.json'))
  const vitePkg = readJson(join(benchDir, 'node_modules/vite/package.json'))
  const playwrightPkg = readJson(join(benchDir, 'node_modules/playwright/package.json'))
  await buildAll()
  const bundles = bundleReport()
  writeFileSync(join(resultsDir, 'bundles.json'), JSON.stringify(bundles, null, 2))
  if (buildOnly) return

  const servers = []
  for (const variant of VARIANTS) {
    servers.push(await startStatic(join(benchDir, 'dist', variant.id), variant.port))
    console.log(`serving ${variant.id} on ${variant.port}`)
  }

  const browser = await chromium.launch({
    headless: true,
    channel: 'chrome',
    args: [
      '--disable-dev-shm-usage',
      '--disable-background-timer-throttling',
      '--disable-renderer-backgrounding',
      '--disable-backgrounding-occluded-windows',
      '--force-color-profile=srgb',
    ],
  })

  const gpuPage = await browser.newPage()
  const gpu = await gpuPage.evaluate(() => {
    const canvas = document.createElement('canvas')
    const gl = canvas.getContext('webgl')
    if (!gl) return null
    const debug = gl.getExtension('WEBGL_debug_renderer_info')
    return {
      vendor: debug ? gl.getParameter(debug.UNMASKED_VENDOR_WEBGL) : gl.getParameter(gl.VENDOR),
      renderer: debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
    }
  })
  await gpuPage.close()

  const environment = {
    measuredAt: new Date().toISOString(),
    gitHead: git('git rev-parse HEAD'),
    gitMain: git('git rev-parse main'),
    gitStatus: git('git status --porcelain'),
    node: process.version,
    platform: `${os.platform()} ${os.release()}`,
    arch: os.arch(),
    cpuModel: os.cpus()[0]?.model ?? null,
    cpuCount: os.cpus().length,
    cpuMHz: os.cpus()[0]?.speed ?? null,
    totalMemBytes: os.totalmem(),
    vue: vuePkg.version,
    vite: vitePkg.version,
    playwright: playwrightPkg.version,
    chromium: browser.version(),
    gpu,
    viewport: VIEWPORT,
    deviceScaleFactor: 1,
    cpuThrottlingRate: 1,
    reducedMotion: 'no-preference',
    ignoreReducedMotionProp: true,
    headless: true,
    channel: 'chrome',
    runs,
    warmupDiscarded: warmup,
    fpsMs,
    updates,
    counts,
    minify: 'esbuild',
    gzipLevel: 9,
    brotliQuality: 11,
    distHashes: {
      'vue-vapor-overlay.js': sha256(join(repoDir, 'dist/vue-vapor-overlay.js')),
      'vapor.js': sha256(join(repoDir, 'dist/vapor.js')),
    },
  }

  const samples = []
  const userAgentMemory = []
  try {
    for (const count of counts) {
      for (let rep = 0; rep < warmup + runs; rep++) {
        const isWarmup = rep < warmup
        for (const variant of VARIANTS) {
          const label = `${isWarmup ? 'warmup' : 'run'} ${isWarmup ? rep : rep - warmup + 1}/${isWarmup ? warmup : runs} ${variant.id} n=${count}`
          console.log(`\n--- ${label} ---`)
          const sample = await measureOnceRetry(browser, variant, count)
          const line = `mount=${sample.timing.mountToFirstPaintMs.toFixed(2)}ms sync=${sample.timing.syncMountMs.toFixed(2)}ms heap=${sample.memoryAfterMount.jsHeapUsedSize} serial=${sample.serial.totalMs.toFixed(1)}ms fps=${sample.frames ? sample.frames.fps.toFixed(1) : 'n/a'}`
          console.log(line)
          if (!isWarmup) {
            samples.push(sample)
            writeFileSync(
              join(resultsDir, 'raw.json'),
              JSON.stringify({ environment, bundles, samples, userAgentMemory }, null, 2),
            )
          }
        }
      }
    }
    if (!skipUasm) {
      for (const count of counts) {
        for (let rep = 0; rep < uasmRuns; rep++) {
          for (const variant of VARIANTS) {
            console.log(`\n--- uasm ${rep + 1}/${uasmRuns} ${variant.id} n=${count} ---`)
            let sample
            try {
              sample = await measureUserAgentMemory(browser, variant, count)
            } catch (error) {
              sample = {
                variant: variant.id,
                count,
                afterMount: { result: null, error: error instanceof Error ? error.message : String(error), elapsedMs: null },
                afterAnimation: null,
              }
            }
            console.log(
              `uasm mount=${sample.afterMount.result?.bytes ?? sample.afterMount.error} animation=${sample.afterAnimation?.result?.bytes ?? sample.afterAnimation?.error ?? 'n/a'}`,
            )
            userAgentMemory.push(sample)
            writeFileSync(
              join(resultsDir, 'raw.json'),
              JSON.stringify({ environment, bundles, samples, userAgentMemory }, null, 2),
            )
          }
        }
      }
    }
  } finally {
    await browser.close()
    for (const server of servers) server.close()
  }

  const summary = summarizeRuns(samples)
  for (const sample of userAgentMemory) {
    const key = `${sample.variant}:${sample.count}`
    if (!summary[key]) continue
    summary[key].userAgentMemorySamples = summary[key].userAgentMemorySamples || []
    summary[key].userAgentMemorySamples.push(sample)
  }
  for (const group of Object.values(summary)) {
    const list = group.userAgentMemorySamples || []
    group.metrics.uasmAfterMount = summarize(list.map((sample) => sample.afterMount?.result?.bytes ?? null))
    group.metrics.uasmAfterAnimation = summarize(
      list.map((sample) => sample.afterAnimation?.result?.bytes ?? null),
    )
    group.uasmErrors = {
      afterMount: [...new Set(list.map((sample) => sample.afterMount?.error).filter(Boolean))],
      afterAnimation: [...new Set(list.map((sample) => sample.afterAnimation?.error).filter(Boolean))],
    }
  }
  const output = { environment, bundles, summary }
  writeFileSync(join(resultsDir, 'summary.json'), JSON.stringify(output, null, 2))
  writeFileSync(join(resultsDir, 'raw.json'), JSON.stringify({ environment, bundles, samples, userAgentMemory }, null, 2))
  await writeChart(summary, bundles)
  console.log('\nWrote results/summary.json')
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
