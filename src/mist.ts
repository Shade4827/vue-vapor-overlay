import { drawScene, syncPuffCount, targetCount } from './engine'
import type { Puff, Scene } from './engine'
import { makePuffSprite } from './sprite'
import type { VaporOverlayProps } from './types'

/** Defaults shared by the Virtual DOM and Vapor wrappers. */
export const vaporOverlayDefaults: Required<VaporOverlayProps> = {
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
}

export interface MistOverlayStyle {
  pointerEvents: 'none'
  position: 'fixed' | 'absolute'
  inset: '0'
  overflow: 'hidden'
  zIndex: NonNullable<VaporOverlayProps['zIndex']>
  opacity: number
  width?: string
  height?: string
  filter?: string
}

interface MistHost {
  getRoot: () => HTMLElement | null
  getCanvas: () => HTMLCanvasElement | null
  getSettings: () => VaporOverlayProps
}

export interface MistController {
  /** Attach observers and paint the first frame. Call after the elements exist. */
  start: () => void
  /** Drop observers and the animation frame. */
  stop: () => void
  /** Re-read settings while the loop is paused. */
  sync: () => void
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

function readSettings(props: VaporOverlayProps): Required<VaporOverlayProps> {
  return {
    mode: props.mode ?? vaporOverlayDefaults.mode,
    density: props.density ?? vaporOverlayDefaults.density,
    opacity: props.opacity ?? vaporOverlayDefaults.opacity,
    speed: props.speed ?? vaporOverlayDefaults.speed,
    color: props.color ?? vaporOverlayDefaults.color,
    direction: props.direction ?? vaporOverlayDefaults.direction,
    drift: props.drift ?? vaporOverlayDefaults.drift,
    blur: props.blur ?? vaporOverlayDefaults.blur,
    paused: props.paused ?? vaporOverlayDefaults.paused,
    zIndex: props.zIndex ?? vaporOverlayDefaults.zIndex,
    ignoreReducedMotion: props.ignoreReducedMotion ?? vaporOverlayDefaults.ignoreReducedMotion,
  }
}

/** Root style for either wrapper. Undefined keys are omitted so Vapor does not write them. */
export function mistOverlayStyle(props: VaporOverlayProps): MistOverlayStyle {
  const settings = readSettings(props)
  const viewport = settings.mode === 'viewport'
  const blur = clamp(settings.blur, 0, 48)
  const style: MistOverlayStyle = {
    pointerEvents: 'none',
    position: viewport ? 'fixed' : 'absolute',
    inset: '0',
    overflow: 'hidden',
    zIndex: settings.zIndex,
    opacity: clamp(settings.opacity, 0, 1),
  }
  if (!viewport) {
    style.width = '100%'
    style.height = '100%'
  }
  if (blur > 0) style.filter = `blur(${blur}px)`
  return style
}

/**
 * Canvas mist loop. Framework-agnostic: callers pass element getters and a
 * settings snapshot. Create one controller per component instance.
 */
export function createMist(host: MistHost): MistController {
  const puffs: Puff[] = []
  let sprite: HTMLCanvasElement | null = null
  let spriteColor: string | null = null
  let frameId = 0
  let running = false
  let lastNow = 0
  let elapsed = 0
  let cssWidth = 0
  let cssHeight = 0
  let prefersReducedMotion = false
  let tabVisible = true
  let onScreen = true
  let started = false
  let media: MediaQueryList | null = null
  let resizeObserver: ResizeObserver | null = null
  let intersectionObserver: IntersectionObserver | null = null

  const settings = () => readSettings(host.getSettings())

  function motionFrozen(): boolean {
    return settings().paused || (prefersReducedMotion && !settings().ignoreReducedMotion)
  }

  function wantsAnimation(): boolean {
    return !motionFrozen() && tabVisible && onScreen && cssWidth > 1 && cssHeight > 1
  }

  function ensureSprite(color: string): void {
    if (sprite && spriteColor === color) return
    spriteColor = color
    sprite = makePuffSprite(color)
  }

  function render(frozen: boolean, dt: number): void {
    const canvas = host.getCanvas()
    const current = settings()
    ensureSprite(current.color)
    if (!canvas || !sprite || cssWidth <= 0 || cssHeight <= 0) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    syncPuffCount(
      puffs,
      targetCount(cssWidth, cssHeight, clamp(current.density, 0, 4)),
      Math.random,
    )

    const scene: Scene = {
      ctx,
      width: cssWidth,
      height: cssHeight,
      time: elapsed,
      dt,
      speed: clamp(current.speed, 0, 8),
      drift: clamp(current.drift, 0, 400),
      direction: current.direction,
      sprite,
      frozen,
    }
    drawScene(puffs, scene, Math.random)
  }

  function resize(): void {
    if (typeof window === 'undefined') return
    const root = host.getRoot()
    const canvas = host.getCanvas()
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

  function onMotion(): void {
    prefersReducedMotion = media?.matches ?? false
    syncLoop()
    if (motionFrozen()) render(true, 0)
  }

  function onVisibility(): void {
    tabVisible = document.visibilityState !== 'hidden'
    syncLoop()
  }

  function onIntersect(entries: IntersectionObserverEntry[]): void {
    onScreen = entries.some((entry) => entry.isIntersecting)
    syncLoop()
  }

  function start(): void {
    if (started) return
    const root = host.getRoot()
    if (!root || typeof window === 'undefined') return

    started = true
    media = window.matchMedia('(prefers-reduced-motion: reduce)')
    prefersReducedMotion = media.matches
    tabVisible = document.visibilityState !== 'hidden'

    resizeObserver = new ResizeObserver(() => {
      resize()
    })
    resizeObserver.observe(root)

    intersectionObserver = new IntersectionObserver(onIntersect)
    intersectionObserver.observe(root)

    document.addEventListener('visibilitychange', onVisibility)
    media.addEventListener('change', onMotion)

    resize()
  }

  function stop(): void {
    if (!started || typeof window === 'undefined') return
    started = false
    running = false
    window.cancelAnimationFrame(frameId)
    resizeObserver?.disconnect()
    intersectionObserver?.disconnect()
    document.removeEventListener('visibilitychange', onVisibility)
    media?.removeEventListener('change', onMotion)
    resizeObserver = null
    intersectionObserver = null
    media = null
  }

  function sync(): void {
    if (!started) return
    if (!running) render(motionFrozen(), 0)
    syncLoop()
  }

  return { start, stop, sync }
}
