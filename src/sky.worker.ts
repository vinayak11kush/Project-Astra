// Procedural orbital portrait. Sample terrain in sphere coordinates for a compressed horizon.
let seed = 2187
function rnd() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
  return seed / 4294967296
}
const grid = Float32Array.from({ length: 65536 }, rnd)
function noise(x: number, y: number) {
  let i = Math.floor(x),
    j = Math.floor(y),
    u = x - i,
    v = y - j
  u *= u * (3 - 2 * u)
  v *= v * (3 - 2 * v)
  const a = (j & 255) * 256,
    b = ((j + 1) & 255) * 256,
    l = i & 255,
    r = (i + 1) & 255
  return (
    (grid[a + l] * (1 - u) + grid[a + r] * u) * (1 - v) +
    (grid[b + l] * (1 - u) + grid[b + r] * u) * v
  )
}
function fb(x: number, y: number, n = 7) {
  let a = 0.5,
    s = 0
  for (let i = 0; i < n; i++) {
    s += a * noise(x, y)
    a *= 0.54
    ;[x, y] = [1.63 * x + 1.32 * y, 1.63 * y - 1.32 * x]
  }
  return s
}
const sat = (v: number) => Math.min(1, Math.max(0, v))
onmessage = ({ data: [w, h] }) => {
  const pixels = new Uint8ClampedArray(w * h * 4),
    R = Math.max(0.72 * w, h * 0.64),
    cx = w * 1.045,
    cy = R + h * (w < h ? 0.39 : 0.145)
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const x = i / w,
        y = j / h,
        u = (i - cx) / R,
        v = (j - cy) / R,
        d = 1 - Math.sqrt(u * u + v * v)
      const t = fb(x * 6, y * 4),
        gas = Math.pow(t, 4) * Math.exp(-Math.abs(y + x * 1.06 - 1.03) * 4) * x
      let r = 3 + gas * 46,
        g = 7 + gas * 117,
        b = 16 + gas * 190
      const sun = Math.exp(-((u + 0.55) ** 2) * 12)
      if (d < 0) {
        const glow = Math.exp(13 * d) * (sun + 0.16),
          rim = Math.exp(180 * d),
          hot = Math.exp(500 * d)
        r += glow * 10 + rim * 65 + hot * 155
        g += glow * 85 + rim * 160 + hot * 125
        b += glow * 155 + rim * 240 + hot * 155
        if (rnd() < 0.0025) {
          let l = rnd() ** 4 * 210 + 35
          r += l
          g += l
          b += l
        }
      } else {
        const z = Math.sqrt(Math.max(0, 2 * d - d * d)),
          a = 8 * Math.atan2(u, -v),
          c = 9 * z
        const p = fb(a, c),
          q = fb(a * 3 + p * 4, c * 4 + p),
          f = fb(a * 6 + q * 3, c * 10 + p * 5, 8)
        const clouds = sat((q * 0.66 + f * 0.5 - 0.56) * 4),
          land = sat((p + f * 0.19 - 0.65) * 19)
        const light =
            sat(1.13 - z * 1.46 - u * 0.32) ** 2 * (0.32 + 0.68 * sun),
          haze = Math.exp(-z * 6),
          edge = Math.exp(-d * 390)
        const city =
          land *
          sat((noise(a * 39, c * 45) - 0.52) * 4) *
          sat((f - 0.51) * 8) *
          rnd() ** 8 *
          255 *
          (1 - clouds) *
          (1 - light)
        const white = clouds * (0.38 + f) * light
        r =
          2 +
          light * (6 + land * 24) +
          white * 195 +
          haze * 52 +
          edge * 185 +
          city
        g =
          6 +
          light * (55 + land * 30) +
          white * 172 +
          haze * 142 +
          edge * 150 +
          city * 0.64
        b =
          15 +
          light * (105 + land * 8) +
          white * 140 +
          haze * 230 +
          edge * 135 +
          city * 0.32
      }
      const grain = (rnd() - 0.5) * 5,
        k = (j * w + i) * 4
      pixels[k] = r + grain
      pixels[k + 1] = g + grain
      pixels[k + 2] = b + grain
      pixels[k + 3] = 255
    }
  postMessage({ pixels, w, h })
}
export {}
