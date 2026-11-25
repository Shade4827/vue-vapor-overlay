import type { VaporDirection } from './types'
import { fbm } from './noise'

export interface Puff {
  along: number
  across: number
  velocity: number
  /** Diameter relative to the shorter side of the overlay. */
  sizeRatio: number
  phase: number
  swayHz: number
  swayAmp: number
  depth: number
  seed: number
  alpha: number
  aspect: number
  spin: number
  /** 0 = slow bank of fog, 1 = a smaller wisp that reads as motion. */
  layer: 0 | 1
}

export interface Scene {
  ctx: CanvasRenderingContext2D
  width: number
  height: number
  /** Seconds since the overlay started animating. */
  time: number
  /** Seconds since the previous frame. Ignored while frozen. */
  dt: number
  speed: number
  drift: number
  direction: VaporDirection
  sprite: CanvasImageSource
  frozen: boolean
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

function smoothstep(edge0: number, edge1: number, value: number): number {
  const t = clamp((value - edge0) / (edge1 - edge0), 0, 1)
  return t * t * (3 - 2 * t)
}

/** Fade in off the origin edge, hold, then thin out as the vapor dissipates. */
function envelope(along: number): number {
  return smoothstep(0, 0.14, along) * (1 - smoothstep(0.58, 1.08, along))
}

export function targetCount(width: number, height: number, density: number): number {
  if (width < 2 || height < 2 || density <= 0) return 0
  const raw = ((width * height) / 18000) * density
  return Math.max(1, Math.round(clamp(raw, 0, 90)))
}

export function createPuff(random: () => number, prefill: boolean): Puff {
  const layer: 0 | 1 = random() < 0.4 ? 0 : 1
  const bank = layer === 0
  return {
    along: prefill ? random() : random() * 0.05,
    across: clamp(random() * 1.2 - 0.1, -0.08, 1.08),
    velocity: (bank ? 0.028 : 0.055) + random() * (bank ? 0.025 : 0.05),
    sizeRatio: bank ? 0.42 + random() * 0.28 : 0.16 + random() * 0.16,
    phase: random() * Math.PI * 2,
    swayHz: 0.06 + random() * 0.1,
    swayAmp: 0.45 + random() * 0.9,
    depth: random(),
    seed: random() * 200,
    alpha: bank ? 0.3 + random() * 0.14 : 0.42 + random() * 0.16,
    aspect: bank ? 1.15 + random() * 0.9 : 0.75 + random() * 0.7,
    spin: (random() - 0.5) * 0.9,
    layer,
  }
}

export function syncPuffCount(puffs: Puff[], count: number, random: () => number): void {
  while (puffs.length < count) puffs.push(createPuff(random, true))
  if (puffs.length > count) puffs.length = count
}

function project(
  direction: VaporDirection,
  across: number,
  along: number,
  width: number,
  height: number,
): { x: number; y: number } {
  switch (direction) {
    case 'up':
      return { x: across, y: height - along }
    case 'down':
      return { x: across, y: along }
    case 'left':
      return { x: width - along, y: across }
    case 'right':
      return { x: along, y: across }
  }
}

function applyEdgeFade(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  direction: VaporDirection,
): void {
  const specs: Record<VaporDirection, [number, number, number, number]> = {
    up: [0, height, 0, 0],
    down: [0, 0, 0, height],
    left: [width, 0, 0, 0],
    right: [0, 0, width, 0],
  }
  const [x0, y0, x1, y1] = specs[direction]
  const gradient = ctx.createLinearGradient(x0, y0, x1, y1)
  gradient.addColorStop(0, 'rgba(0, 0, 0, 1)')
  gradient.addColorStop(0.3, 'rgba(0, 0, 0, 0.95)')
  gradient.addColorStop(0.68, 'rgba(0, 0, 0, 0.78)')
  gradient.addColorStop(1, 'rgba(0, 0, 0, 0.38)')

  ctx.save()
  ctx.globalAlpha = 1
  ctx.globalCompositeOperation = 'destination-in'
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, width, height)
  ctx.restore()
}

export function drawScene(puffs: Puff[], scene: Scene, random: () => number): void {
  const { ctx, width, height } = scene
  ctx.clearRect(0, 0, width, height)
  if (puffs.length === 0 || width <= 0 || height <= 0) return

  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'

  const shortSide = Math.min(width, height)
  const vertical = scene.direction === 'up' || scene.direction === 'down'
  const alongLength = vertical ? height : width
  const acrossLength = vertical ? width : height

  for (const puff of puffs) {
    if (!scene.frozen) {
      puff.along += puff.velocity * scene.speed * scene.dt
      if (puff.along > 1.12) Object.assign(puff, createPuff(random, false))
    }

    const turbAlong = fbm(puff.seed * 0.017 + scene.time * 0.03, puff.along * 2.2)
    const turbAcross = fbm(
      puff.across * 1.8 + puff.seed * 0.013,
      puff.along * 1.4 + scene.time * 0.05,
    )
    const sway =
      Math.sin(scene.time * puff.swayHz * Math.PI * 2 + puff.phase) * puff.swayAmp * scene.drift
    const across = puff.across * acrossLength + sway + (turbAcross - 0.5) * scene.drift * 1.4
    const travel = alongLength + shortSide * puff.sizeRatio
    const along = -shortSide * 0.12 + puff.along * travel + (turbAlong - 0.5) * scene.drift * 0.45
    const point = project(scene.direction, across, along, width, height)
    const breathe = 1 + Math.sin(scene.time * 0.55 + puff.phase) * 0.045
    const growth = 0.78 + puff.along * 0.62
    const size = shortSide * puff.sizeRatio * growth * breathe
    const alpha = puff.alpha * envelope(puff.along) * (0.6 + puff.depth * 0.5)
    if (alpha <= 0.004 || size < 2) continue

    ctx.save()
    ctx.translate(point.x, point.y)
    ctx.rotate(puff.spin + (turbAcross - 0.5) * 0.35)
    ctx.scale(puff.aspect, puff.layer === 0 ? 0.82 : 0.96)
    ctx.globalAlpha = alpha
    ctx.drawImage(scene.sprite, -size / 2, -size / 2, size, size)
    ctx.restore()
  }

  applyEdgeFade(ctx, width, height, scene.direction)
}
