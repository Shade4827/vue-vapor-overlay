<script setup lang="ts">
// Name is a joke on Vue Vapor Mode; this overlay is ordinary steam and is not Vapor Mode.
import {
  computed,
  onMounted,
  onUnmounted,
  ref,
  watch,
} from 'vue'
import type { CSSProperties } from 'vue'
import {
  drawScene,
  syncPuffCount,
  targetCount,
} from './engine'
import type { Puff, Scene } from './engine'
import { makePuffSprite } from './sprite'
import type { VaporOverlayProps } from './types'

defineOptions({
  name: 'VaporOverlay',
})

const props = withDefaults(defineProps<VaporOverlayProps>(), {
  mode: 'parent',
  density: 1,
  opacity: 0.85,
  speed: 1,
  color: '#e7eef6',
  direction: 'up',
  drift: 64,
  blur: 2,
  paused: false,
  zIndex: 1,
  ignoreReducedMotion: false,
})

const rootEl = ref<HTMLElement | null>(null)
const canvasEl = ref<HTMLCanvasElement | null>(null)

const rootStyle = computed((): CSSProperties => {
  const viewport = props.mode === 'viewport'
  const blur = clamp(props.blur, 0, 48)
  return {
    pointerEvents: 'none',
    position: viewport ? 'fixed' : 'absolute',
    inset: '0',
    width: viewport ? undefined : '100%',
    height: viewport ? undefined : '100%',
    overflow: 'hidden',
    zIndex: props.zIndex,
    opacity: clamp(props.opacity, 0, 1),
    filter: blur > 0 ? `blur(${blur}px)` : undefined,
  }
})

let puffs: Puff[] = []
let sprite: HTMLCanvasElement | null = null
let frameId = 0
let running = false
let lastNow = 0
let elapsed = 0
let cssWidth = 0
let cssHeight = 0
let prefersReducedMotion = false
let tabVisible = true
let onScreen = true
let cleanup = () => {}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

function motionFrozen(): boolean {
  return props.paused || (prefersReducedMotion && !props.ignoreReducedMotion)
}

function wantsAnimation(): boolean {
  return !motionFrozen() && tabVisible && onScreen && cssWidth > 1 && cssHeight > 1
}

function render(frozen: boolean, dt: number): void {
  const canvas = canvasEl.value
  if (!canvas || !sprite || cssWidth <= 0 || cssHeight <= 0) return
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  syncPuffCount(puffs, targetCount(cssWidth, cssHeight, clamp(props.density, 0, 4)), Math.random)

  const scene: Scene = {
    ctx,
    width: cssWidth,
    height: cssHeight,
    time: elapsed,
    dt,
    speed: clamp(props.speed, 0, 8),
    drift: clamp(props.drift, 0, 400),
    direction: props.direction,
    sprite,
    frozen,
  }
  drawScene(puffs, scene, Math.random)
}

function resize(): void {
  if (typeof window === 'undefined') return
  const root = rootEl.value
  const canvas = canvasEl.value
  if (!root || !canvas) return

  const rect = root.getBoundingClientRect()
  cssWidth = rect.width
  cssHeight = rect.height
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
  const bufferWidth = Math.max(1, Math.round(cssWidth * dpr))
  const bufferHeight = Math.max(1, Math.round(cssHeight * dpr))
  if (canvas.width !== bufferWidth || canvas.height !== bufferHeight) {
    canvas.width = bufferWidth
    canvas.height = bufferHeight
  }
  const ctx = canvas.getContext('2d')
  ctx?.setTransform(dpr, 0, 0, dpr, 0, 0)
  render(motionFrozen() || !wantsAnimation(), 0)
  syncLoop()
}

function frame(now: number): void {
  frameId = window.requestAnimationFrame(frame)
  const dt = Math.min(0.05, Math.max(0, (now - lastNow) / 1000))
  lastNow = now
  if (!motionFrozen()) elapsed += dt
  render(false, dt)
}

function syncLoop(): void {
  if (typeof window === 'undefined') return
  if (wantsAnimation()) {
    if (!running) {
      running = true
      lastNow = window.performance.now()
      frameId = window.requestAnimationFrame(frame)
    }
    return
  }
  if (!running) return
  running = false
  window.cancelAnimationFrame(frameId)
}

function rebuildSprite(): void {
  sprite = makePuffSprite(props.color)
}

watch(() => props.color, () => {
  rebuildSprite()
  if (!running) render(true, 0)
})

watch(
  () => [
    props.density,
    props.speed,
    props.drift,
    props.direction,
    props.paused,
    props.ignoreReducedMotion,
    props.mode,
  ] as const,
  () => {
    if (!running) render(motionFrozen(), 0)
    syncLoop()
  },
)

onMounted(() => {
  const root = rootEl.value
  if (!root || typeof window === 'undefined') return

  rebuildSprite()
  const media = window.matchMedia('(prefers-reduced-motion: reduce)')
  prefersReducedMotion = media.matches
  tabVisible = document.visibilityState !== 'hidden'

  const onMotion = () => {
    prefersReducedMotion = media.matches
    syncLoop()
    if (motionFrozen()) render(true, 0)
  }
  const onVisibility = () => {
    tabVisible = document.visibilityState !== 'hidden'
    syncLoop()
  }
  const onIntersect: IntersectionObserverCallback = (entries) => {
    onScreen = entries.some((entry) => entry.isIntersecting)
    syncLoop()
  }

  const resizeObserver = new ResizeObserver(() => {
    resize()
  })
  resizeObserver.observe(root)

  const intersectionObserver = new IntersectionObserver(onIntersect)
  intersectionObserver.observe(root)

  document.addEventListener('visibilitychange', onVisibility)
  media.addEventListener('change', onMotion)

  resize()

  cleanup = () => {
    running = false
    window.cancelAnimationFrame(frameId)
    resizeObserver.disconnect()
    intersectionObserver.disconnect()
    document.removeEventListener('visibilitychange', onVisibility)
    media.removeEventListener('change', onMotion)
  }
})

onUnmounted(() => {
  cleanup()
})
</script>

<template>
  <div
    ref="rootEl"
    data-vapor-overlay
    aria-hidden="true"
    :style="rootStyle"
  >
    <canvas
      ref="canvasEl"
      aria-hidden="true"
      style="display: block; width: 100%; height: 100%; pointer-events: none"
    />
  </div>
</template>
