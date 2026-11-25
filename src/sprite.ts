const FALLBACK = { r: 231, g: 238, b: 246 }

export interface Rgb {
  r: number
  g: number
  b: number
}

/** Resolve a CSS color to 8-bit RGB. Safe to call during SSR (returns the fallback). */
export function cssColorToRgb(input: string): Rgb {
  if (typeof document === 'undefined') return FALLBACK
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('2d')
  if (!context) return FALLBACK
  context.fillStyle = '#000000'
  context.fillStyle = input
  const normalized = String(context.fillStyle)
  const hex = normalized.match(/^#([0-9a-f]{6})$/i)
  if (hex?.[1]) {
    const value = hex[1]
    return {
      r: Number.parseInt(value.slice(0, 2), 16),
      g: Number.parseInt(value.slice(2, 4), 16),
      b: Number.parseInt(value.slice(4, 6), 16),
    }
  }
  const channels = normalized.match(/[\d.]+/g)
  if (!channels || channels.length < 3) return FALLBACK
  return {
    r: Number(channels[0]),
    g: Number(channels[1]),
    b: Number(channels[2]),
  }
}

/**
 * Soft, slightly lopsided puff. Drawn once and reused as a sprite so each
 * frame is a handful of `drawImage` calls instead of fresh gradients.
 */
export function makePuffSprite(color: string): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null
  const size = 384
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const context = canvas.getContext('2d')
  if (!context) return null
  const { r, g, b } = cssColorToRgb(color)

  const paint = (cx: number, cy: number, radius: number, peak: number) => {
    const gradient = context.createRadialGradient(cx, cy, radius * 0.04, cx, cy, radius)
    gradient.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${peak})`)
    gradient.addColorStop(0.2, `rgba(${r}, ${g}, ${b}, ${peak * 0.82})`)
    gradient.addColorStop(0.42, `rgba(${r}, ${g}, ${b}, ${peak * 0.4})`)
    gradient.addColorStop(0.68, `rgba(${r}, ${g}, ${b}, ${peak * 0.12})`)
    gradient.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`)
    context.fillStyle = gradient
    context.beginPath()
    context.arc(cx, cy, radius, 0, Math.PI * 2)
    context.fill()
  }

  paint(size * 0.5, size * 0.54, size * 0.48, 1)
  paint(size * 0.36, size * 0.4, size * 0.3, 0.75)
  paint(size * 0.66, size * 0.44, size * 0.26, 0.55)
  return canvas
}
