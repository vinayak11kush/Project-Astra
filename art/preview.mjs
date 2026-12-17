import { chromium } from '@playwright/test'
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 768 } })
  page.on('pageerror', (e) => console.log(e))
  page.on('console', (m) => {
    if (['warning', 'error'].includes(m.type()))
      console.log(m.text().slice(0, 320))
  })
  await page.goto('http://localhost:5173')
  await page.getByText('Play', { exact: true }).click()
  await page.waitForSelector('.hud', { timeout: 20000 })
  for (const [file, x, z, yaw, pitch] of [
    ['crew', -7, 10.6, Math.PI, 0.21],
    ['corridor', 0, 0, -Math.PI / 2, 0.16],
    ['nav', -3.88, 0.35, -Math.PI / 2, 0.14],
    ['bridge', 1.44, -17.36, 0, 0.135],
    ['bunk', -6.26, 9.56, 1.45, 0.265],
  ]) {
    await page.evaluate(
      async (p) => {
        const m = await import(
          performance
            .getEntriesByType('resource')
            .find((e) => e.name.includes('/src/model.ts')).name
        )
        Object.assign(m.game.p, p)
      },
      { x, z, yaw, pitch },
    )
    await page.waitForTimeout(950)
    await page.screenshot({ path: file + '.jpg', quality: 93 })
  }
} finally {
  await browser.close()
}
