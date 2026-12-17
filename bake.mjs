import { chromium } from '@playwright/test'
import { mkdir, writeFile } from 'node:fs/promises'
const browser = await chromium.launch({ channel: 'chrome' })
const page = await browser.newPage()
const maps = await page.evaluate(() => {
  const el = document.createElement('canvas'),
    n = 512
  el.width = el.height = n
  const c = el.getContext('2d')
  let seed = 2187
  const rand = () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  const result = {}
  for (const name of [
    'alloy',
    'rubber',
    'hazard',
    'normal',
    'ao',
    'rough',
    'emission',
  ]) {
    const img = c.createImageData(n, n)
    for (let y = 0; y < n; y++) {
      const brush = rand() * 13
      for (let x = 0; x < n; x++) {
        const edge = Math.min(x, n - x, y, n - y),
          rib = Math.cos((x * Math.PI) / 4),
          dust = rand(),
          scratch = dust < 0.005 ? 42 : 0
        let v = 226 + brush + dust * 14 + scratch - (edge < 4 ? 35 : 0),
          rgb = [v, v, v]
        if (name === 'ao') rgb.fill(255 - 115 * Math.exp(-edge / 8))
        if (name === 'rough') rgb.fill(178 + brush * 3 + 38 * dust)
        if (name === 'rubber') rgb.fill(183 + rib * 34 + 22 * dust)
        if (name === 'normal')
          rgb = [128 + rand() * 8 - 4, 127 + brush * 1.4 - 9 + rand() * 6, 254]
        if (name === 'hazard')
          rgb = (x + y) % 128 < 64 ? [245, 164 + brush, 39] : [23, 29, 36]
        if (name === 'emission')
          rgb.fill(140 + 110 * Math.sin((y * Math.PI) / n))
        img.data.set([...rgb, 255], 4 * (y * n + x))
      }
    }
    c.putImageData(img, 0, 0)
    result[name] = el.toDataURL().split(',')[1]
  }
  return result
})
await browser.close()
await mkdir('public/assets', { recursive: true })
for (const [name, data] of Object.entries(maps))
  await writeFile('public/assets/' + name + '.png', Buffer.from(data, 'base64'))
await writeFile(
  'public/assets/manifest.json',
  JSON.stringify(
    {
      generator: 'bake.mjs',
      models: [
        {
          file: 'astra.glb',
          source: 'art/Astra.blend',
          generator: 'art/astra.py',
          units: 'meters',
        },
      ],
      size: 512,
      files: Object.keys(maps).map((name) => ({
        file: name + '.png',
        colorSpace: ['alloy', 'rubber', 'hazard'].includes(name)
          ? 'sRGB'
          : 'linear',
      })),
      runtime: [
        'ship geometry',
        'signs',
        'sky',
        'doodles',
        'particles',
        'WebAudio',
      ],
    },
    null,
    2,
  ),
)
