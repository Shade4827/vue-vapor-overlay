function fade(t: number): number {
  return t * t * t * (t * (t * 6 - 15) + 10)
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t
}

/** Integer hash to 0–1. Stable for negative cell coordinates. */
function hash(ix: number, iy: number): number {
  let n = Math.imul(ix | 0, 374761393) + Math.imul(iy | 0, 668265263)
  n = Math.imul(n ^ (n >>> 13), 1274126177)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295
}

/** Smooth value noise in the 0–1 range. */
export function valueNoise(x: number, y: number): number {
  const x0 = Math.floor(x)
  const y0 = Math.floor(y)
  const tx = fade(x - x0)
  const ty = fade(y - y0)
  const v00 = hash(x0, y0)
  const v10 = hash(x0 + 1, y0)
  const v01 = hash(x0, y0 + 1)
  const v11 = hash(x0 + 1, y0 + 1)
  return lerp(lerp(v00, v10, tx), lerp(v01, v11, tx), ty)
}

/** Four-octave noise, normalized to 0–1. */
export function fbm(x: number, y: number): number {
  let sum = 0
  let amplitude = 0.5
  let frequency = 1
  let weight = 0
  for (let octave = 0; octave < 4; octave += 1) {
    sum += amplitude * valueNoise(x * frequency, y * frequency)
    weight += amplitude
    frequency *= 2
    amplitude *= 0.5
  }
  return sum / weight
}
