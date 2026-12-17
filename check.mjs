import { chromium } from '@playwright/test'
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage({ viewport: { width: 1100, height: 680 } })
  const errors = []
  function monitor(tab) {
    tab.on('pageerror', (e) => {
      errors.push(e.message)
      console.error(e)
    })
    tab.on('console', (e) => {
      if (e.type() === 'error') errors.push(e.text())
      if (['error', 'warning'].includes(e.type()))
        console.log(e.text().slice(0, 300))
    })
    tab.on('request', (r) => {
      if (!r.url().startsWith('http://localhost:5173'))
        errors.push(r.url().slice(0, 80))
    })
  }
  monitor(page)
  await page.addInitScript(() => {
    const original = AudioNode.prototype.connect
    AudioNode.prototype.connect = function (...args) {
      if (args[0] instanceof AudioDestinationNode) window.output = this
      return original.apply(this, args)
    }
  })
  await page.goto('http://localhost:5173')
  await page.waitForSelector('#space canvas')
  const shot = async (name) => page.screenshot({ path: name + '.jpg' })
  await shot('menu')
  await page.getByText('Play', { exact: true }).click()
  await page.waitForSelector('.hud')
  await page.waitForTimeout(1100)
  await shot('game')
  console.log(await page.evaluate(() => !!document.pointerLockElement))
  for (const muted of [true, false]) {
    await page.keyboard.press('m')
    await page.waitForFunction(
      (m) =>
        m ? window.output.gain.value === 0 : window.output.gain.value > 0.1,
      muted,
    )
  }
  await page.keyboard.down('w')
  await page
    .getByText('Play handheld', { exact: false })
    .waitFor({ timeout: 10000 })
  await page.keyboard.up('w')
  await shot('desk')
  await page.keyboard.press('e')
  await page.waitForSelector('.pad', { timeout: 3000 })
  await page.keyboard.down('d')
  await page.waitForTimeout(450)
  await page.keyboard.up('d')
  const screen = await page.locator('.pad canvas').boundingBox()
  await page.mouse.move(
    screen.x + screen.width * 0.8,
    screen.y + screen.height * 0.6,
  )
  await page.waitForFunction(
    () => JSON.parse(localStorage['astra.save']).score > 0,
    null,
    { timeout: 14000 },
  )
  await page.keyboard.press('Escape')
  await page.waitForSelector('.hud')
  console.log(
    await page.evaluate(async () => {
      const {
        game: g,
        advance,
        action,
        look,
        configure,
        blockers,
        overlaps,
        useGame,
        save,
      } = await import(
        performance
          .getEntriesByType('resource')
          .find((r) => r.name.includes('/src/model.ts')).name
      )
      const { cameraRig } = await import('/src/camera.ts')
      const threeUrl = performance
        .getEntriesByType('resource')
        .find((r) => r.name.includes('/three.js?')).name
      const { PerspectiveCamera } = await import(threeUrl)
      const rig = cameraRig(),
        cam = new PerspectiveCamera()
      const surfaces = blockers()
      let checks = 0
      for (const [x, z] of [
        [-7, 10.6],
        [-3.01, 10],
        [0, 0],
        [1.94, 0],
        [-7, 7.1],
        [-4.5, 0],
        [-5, -10],
        [6, -11],
        [8.5, 10],
        [0, -17],
        [1.3, -20.45],
      ]) {
        for (let i = 0; i < 40; i++)
          for (const pitch of [-1, 0.05, 0.67, 1.23]) {
            rig(
              cam,
              x,
              0,
              z,
              (i * Math.PI) / 20,
              pitch,
              1 / 60,
              false,
              false,
              28,
            )
            for (let t = 0; t <= 10; t++) {
              const a = x + ((cam.position.x - x) * t) / 10,
                b = z + ((cam.position.z - z) * t) / 10,
                h = 1.59 + ((cam.position.y - 1.59) * t) / 10
              if (
                h < 0.05 ||
                h > 3.51 ||
                surfaces.some((s) => h < s.h + 0.06 && overlaps(a, b, s, 0.06))
              )
                throw Error('Camera obstructed ' + [a, h, b])
            }
            checks++
          }
      }
      if (checks !== 1760) throw Error('Incomplete camera sweep')
      const { roomAt, solids } = await import('/src/layout.ts')
      look(100, 0)
      if (g.p.yaw !== 0) throw Error('Event applied directly')
      advance(1 / 60)
      if (g.p.yaw >= 0 || g.p.yaw <= -0.25) throw Error('Smoothing')
      for (let i = 0; i < 60; i++) advance(1 / 60)
      if (Math.abs(g.p.yaw + 0.25) > 0.001) throw Error('Damping')
      configure({ smoothing: 0 })
      look(-100, 0)
      advance(1 / 60)
      if (Math.abs(g.p.yaw) > 0.001) throw Error('Raw look')
      configure({ smoothing: 36 })
      for (const box of blockers()) {
        if (
          !overlaps(box.x, box.z, box) ||
          overlaps(box.x + box.w / 2 + 0.36, box.z, box)
        )
          throw Error('Collider ' + box.kind)
      }
      g.p.yaw = 0
      g.keys.add('KeyW')
      for (let i = 0; i < 100; i++) advance(1 / 60)
      g.keys.clear()
      if (g.p.z < 6.72) throw Error('Desk collision')
      const move = (x, z) => {
        const p = g.p
        for (let i = 0; i < 500; i++) {
          const dx = x - p.x,
            dz = z - p.z
          if (Math.hypot(dx, dz) < 0.04) return
          p.yaw = Math.atan2(-dx, -dz)
          g.keys.add('KeyW')
          advance(1 / 60)
          g.keys.clear()
        }
        throw Error('blocked ' + [x, z, p.x, p.z])
      }
      const use = (id, yaw = 0) => {
        g.p.yaw = yaw
        advance(1 / 60)
        if (useGame.getState().prompt !== id)
          throw Error('Expected ' + id + ' got ' + useGame.getState().prompt)
        action('KeyE')
      }
      move(-7, 7.32)
      move(-5.35, 7.32)
      use('spinner')
      if (!g.spin) throw Error('spinner')
      const omega = g.spin
      advance(0.1)
      if (g.spin >= omega) throw Error('Drag')
      move(-3.68, 7.72)
      use('panel', -Math.PI / 2)
      if (!g.p.panel) throw Error('Panel')
      move(-6.85, 7.32)
      move(-6.85, 11.8)
      use('mug', Math.PI)
      if (!g.p.held) throw Error('mug')
      action('KeyG')
      if (g.p.held) throw Error('drop')
      const height = g.p.mug[1]
      for (let i = 0; i < 45; i++) advance(1 / 60)
      if (g.p.mug[1] >= height || g.p.mug[1] !== 0.85) throw Error('Gravity')
      move(-8.65, 11.8)
      move(-8.65, 13.7)
      use('locker', Math.PI / 2)
      if (!g.p.locker) throw Error('Locker')
      move(-8.65, 11.8)
      move(-5.1, 11.8)
      use('radio', Math.PI)
      move(-4, 11.8)
      move(-4, 13.65)
      use('board', Math.PI)
      move(-4, 10)
      move(0, 10)
      move(8.5, 10)
      use('bench', Math.PI)
      action('KeyE')
      move(0, 10)
      move(0, 0)
      move(-4.65, 0)
      use('map', Math.PI / 2)
      move(0, 0)
      move(0, -10)
      move(-5, -10)
      move(0, -10)
      move(5.7, -10)
      move(5.7, -12.55)
      use('core')
      move(5.7, -10)
      move(0, -10)
      move(0, -17)
      move(1.3, -17)
      move(1.3, -20.48)
      use('bridge', 0.9)
      move(1.3, -17)
      move(0, -17)
      move(0, 10)
      move(-8.32, 10)
      move(-8.32, 7.4)
      use('laptop')
      save()
      return g.p
    }),
  )
  await page.getByText('Welcome aboard', { exact: false }).click()
  await page.getByText('Music Player').click()
  await page.getByText('Eldoria at Dawn').click()
  await page.getByText('Ship Logs', { exact: true }).click()
  await page.getByText('Orbit insertion', { exact: false }).click()
  await page.keyboard.press('Escape')
  await page.reload()
  await page.waitForSelector('#space canvas')
  await page.setViewportSize({ width: 360, height: 740 })
  await shot('phone')
  await page.getByText('Continue', { exact: true }).click()
  await page.waitForSelector('.hud')
  console.log(
    await page.evaluate(() => JSON.parse(localStorage['astra.save']).read),
  )
  if (
    !(await page.evaluate(
      () =>
        JSON.parse(localStorage['astra.config']).smoothing === 36 &&
        JSON.parse(localStorage['astra.save']).rooms.length === 7,
    ))
  )
    throw Error('Persistence')
  await page.close()
  const mobile = await browser.newPage({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 360, height: 740 },
  })
  monitor(mobile)
  await mobile.goto('http://localhost:5173')
  await mobile.getByText('Play', { exact: true }).tap()
  await mobile.waitForSelector('.stick')
  const session = await mobile.context().newCDPSession(mobile)
  async function drag(x, y, endX, endY, hold) {
    for (const [type, a, b] of [
      ['touchStart', x, y],
      ['touchMove', endX, endY],
      ['touchEnd', endX, endY],
    ]) {
      await session.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: type === 'touchEnd' ? [] : [{ x: a, y: b }],
      })
      if (type === 'touchMove') await mobile.waitForTimeout(hold)
    }
  }
  await drag(57, 500, 57, 432, 790)
  await drag(235, 450, 295, 450, 250)
  await mobile.getByText('Jump', { exact: true }).tap()
  await mobile.waitForTimeout(120)
  await mobile.getByLabel('Pause').tap()
  await mobile.waitForSelector('h2')
  const pos = await mobile.evaluate(() => [
    JSON.parse(localStorage['astra.save']),
    document.documentElement.scrollWidth,
  ])
  console.log('Touch input', pos[0].z, pos[0].yaw, pos[1])
  if (pos[0].z >= 10.6 || pos[0].yaw >= 0 || pos[1] > 360) throw Error('Touch')
  await mobile.getByText('Settings', { exact: true }).tap()
  await mobile.locator('select').selectOption('Medium')
  await mobile.getByLabel('Sound', { exact: true }).uncheck()
  await mobile.waitForTimeout(500)
  if (errors.length) throw Error(errors.join(' / '))
} finally {
  await browser.close()
}
