import { computed, nextTick, ref } from 'vue'

const colors = ['#e7eef6', '#c9d9f2', '#e4dcc4', '#d7efe6', '#f0d5cc']
const densities = [0.5, 1, 1.5, 2, 3]
const opacities = [0.4, 0.55, 0.7, 0.85, 1]

function quantile(sorted: number[], p: number): number {
  if (sorted.length === 0) return Number.NaN
  const index = (sorted.length - 1) * p
  const lo = Math.floor(index)
  const hi = Math.ceil(index)
  if (lo === hi) return sorted[lo]
  return sorted[lo] * (hi - index) + sorted[hi] * (index - lo)
}

export function installBench() {
  const params = new URLSearchParams(location.search)
  const n = Math.max(1, Math.round(Number(params.get('n') || '1')))
  const color = ref('#e7eef6')
  const density = ref(1)
  const opacity = ref(0.85)
  const ids = computed(() => Array.from({ length: n }, (_, index) => index + 1))

  function write(i: number) {
    color.value = colors[i % colors.length]
    density.value = densities[i % densities.length]
    opacity.value = opacities[i % opacities.length]
  }

  async function runSerial(count: number) {
    await nextTick()
    const samples: number[] = []
    const t0 = performance.now()
    for (let i = 0; i < count; i++) {
      const start = performance.now()
      write(i)
      await nextTick()
      samples.push(performance.now() - start)
    }
    const totalMs = performance.now() - t0
    const sorted = [...samples].sort((a, b) => a - b)
    return {
      n: count,
      totalMs,
      perMs: totalMs / count,
      sampleMin: sorted[0],
      sampleMedian: quantile(sorted, 0.5),
      sampleP95: quantile(sorted, 0.95),
      sampleMax: sorted[sorted.length - 1],
    }
  }

  async function runBurst(count: number) {
    await nextTick()
    const t0 = performance.now()
    for (let i = 0; i < count; i++) write(i)
    const syncMs = performance.now() - t0
    await nextTick()
    const totalMs = performance.now() - t0
    return {
      n: count,
      syncMs,
      flushMs: totalMs - syncMs,
      totalMs,
      perMs: totalMs / count,
    }
  }

  function measureFrames(durationMs: number) {
    return new Promise((resolve) => {
      const deltas: number[] = []
      let start = 0
      let last = 0
      const step = (t: number) => {
        if (!start) {
          start = t
          last = t
          requestAnimationFrame(step)
          return
        }
        deltas.push(t - last)
        last = t
        if (t - start < durationMs) {
          requestAnimationFrame(step)
          return
        }
        const elapsedMs = last - start
        const sorted = [...deltas].sort((a, b) => a - b)
        const sum = deltas.reduce((total, value) => total + value, 0)
        resolve({
          frames: deltas.length,
          elapsedMs,
          fps: deltas.length / (elapsedMs / 1000),
          frameMs: {
            min: sorted[0],
            p50: quantile(sorted, 0.5),
            p95: quantile(sorted, 0.95),
            p99: quantile(sorted, 0.99),
            max: sorted[sorted.length - 1],
            mean: sum / deltas.length,
          },
          longFrames20: deltas.filter((value) => value > 20).length,
          longFrames50: deltas.filter((value) => value > 50).length,
        })
      }
      requestAnimationFrame(step)
    })
  }

  window.__vaporBench = {
    n,
    runSerial,
    runBurst,
    measureFrames,
  }

  return { color, density, opacity, ids, n }
}
