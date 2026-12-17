import * as T from 'three'

/** Mission-independent telemetry on the cabin glass and notebook. */
export function display(
  root: T.Group,
  sky: HTMLCanvasElement,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  title: string,
) {
  const canvas = document.createElement('canvas'),
    ctx = canvas.getContext('2d')!
  const big = w > 2,
    W = (canvas.width = big ? 1792 : 768),
    H = (canvas.height = Math.round((W * h) / w))
  ctx.fillStyle = '#04101e'
  ctx.fillRect(0, 0, W, H)
  ctx.drawImage(sky, W * 0.12, -H * 0.11, W * 0.9, H * 1.7)
  const grad = ctx.createLinearGradient(0, 0, W, 0)
  grad.addColorStop(0, '#081725')
  grad.addColorStop(0.35, '#081725fb')
  grad.addColorStop(0.8, '#08172500')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, W, H)
  ctx.strokeStyle = '#89dfff25'
  ctx.lineWidth = 1
  for (let i = 0; i < W; i += 58) {
    ctx.beginPath()
    ctx.moveTo(i, 0)
    ctx.lineTo(i, H)
    ctx.stroke()
  }
  for (let i = 0; i < H; i += 58) {
    ctx.beginPath()
    ctx.moveTo(0, i)
    ctx.lineTo(W, i)
    ctx.stroke()
  }
  const mint = '#71ffec',
    white = '#e3f4ff'
  function text(
    value: string,
    x: number,
    y: number,
    size: number,
    color = white,
  ) {
    ctx.fillStyle = color
    ctx.font = 'bold ' + size + 'px monospace'
    ctx.fillText(value, x, y)
  }
  text(
    big ? 'A / 01     CREW QUARTERS' : 'A / 01   CREW TERMINAL',
    52,
    62,
    28,
    mint,
  )
  text(title, 48, H * 0.5, big ? 123 : 92)
  text('NEOASTRA SYSTEM    /    2187', 52, H * 0.613, big ? 30 : 25, '#a1b5c7')
  ctx.fillStyle = mint
  ctx.fillRect(54, H * 0.736, 105, 5)
  text(
    big
      ? 'PROJECT ASTRA    +    SURVEY VESSEL 01'
      : 'MAIL   /   LOGS   /   AUDIO',
    52,
    H - 43,
    23,
  )
  if (big) {
    text('ORBITAL FEED     01', W - 345, 62, 25)
    ctx.strokeStyle = '#bbfeffc2'
    ctx.lineWidth = 2
    for (const r of [41, 63, 204]) {
      ctx.beginPath()
      ctx.arc(W * 0.752, H * 0.51, r, 0, Math.PI * 2)
      ctx.stroke()
    }
    for (let i = 0; i < 60; i++) {
      ctx.save()
      ctx.translate(W * 0.752, H * 0.51)
      ctx.rotate((Math.PI * i) / 30)
      ctx.fillStyle = white
      ctx.fillRect(184, 0, i % 5 ? 5 : 16, 2)
      ctx.restore()
    }
    ctx.fillStyle = mint
    ctx.fillRect(W * 0.752 - 5, H * 0.51 - 5, 10, 10)
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const screen = new T.Mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({ map, color: new T.Color(1.28, 1.33, 1.38) }),
  )
  screen.position.set(x, y, z)
  root.add(screen)
}

export function scanner(
  root: T.Group,
  x: number,
  z: number,
  width: number,
  label: string,
) {
  const surface = document.createElement('canvas')
  surface.width = 1600
  surface.height = 320
  const c = surface.getContext('2d')!
  c.fillStyle = '#031622'
  c.fillRect(0, 0, 1600, 320)
  c.strokeStyle = '#215168'
  for (let i = 0; i < 1600; i += 32) {
    c.beginPath()
    c.moveTo(i, 0)
    c.lineTo(i, 320)
    c.stroke()
    c.beginPath()
    c.moveTo(0, i)
    c.lineTo(1600, i)
    c.stroke()
  }
  c.font = 'bold 27px monospace'
  c.fillStyle = '#6df5ea'
  c.fillText('01  /  PROJECT ASTRA', 41, 52)
  c.font = 'bold 49px monospace'
  c.fillStyle = '#e2f6ff'
  c.fillText(label, 40, 162)
  c.font = 'bold 23px monospace'
  c.fillText('NEOASTRA SYSTEM    +    2187', 40, 218)
  c.fillStyle = '#ffb257'
  c.fillRect(42, 266, 132, 9)
  c.strokeStyle = '#64efe5'
  c.lineWidth = 3
  for (let j = 0; j < 4; j++) {
    c.beginPath()
    c.ellipse(837, 160, 65 + j * 39, 36 + j * 23, -0.34, 0, Math.PI * 2)
    c.stroke()
  }
  c.fillStyle = '#ffe6a9'
  c.beginPath()
  c.arc(837, 160, 23, 0, Math.PI * 2)
  c.fill()
  for (let i = 0; i < 26; i++) {
    c.fillStyle = i < 20 ? '#62eade' : '#ffac54'
    c.fillRect(
      1120 + i * 17,
      257,
      11,
      -(
        74 +
        Math.sin(i * 0.7) * 18 +
        Math.cos(i * 0.36) * 41 +
        Math.sin(i * 3) * 8
      ),
    )
  }
  c.font = 'bold 24px monospace'
  c.fillText('SIGNAL     /     STABLE', 1122, 64)
  const map = new T.CanvasTexture(surface)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const panel = new T.Mesh(
    new T.PlaneGeometry(width, 0.807),
    new T.MeshBasicMaterial({ map }),
  )
  panel.position.set(x, 1.56, z - 0.36)
  root.add(panel)
}
