import { create } from 'zustand'
import {
  solids,
  doors,
  doorBox,
  props,
  roomAt,
  rubber,
  type Box,
  type Id,
} from './layout'
import { tone, hiss, mix, ambience, unlock, suspend, radioPlayback } from './audio'
type Mode =
  | 'menu'
  | 'loading'
  | 'play'
  | 'pause'
  | 'pad'
  | 'laptop'
  | 'lighting'
  | 'shipLighting'
  | 'mixer'
  | 'wardrobe'
  | 'bed'
  | 'settings'
  | 'controls'
const settings = {
  volume: 0.55,
  smoothing: 28,
  first: false,
  front: false,
  sound: true,
  music: 0.85,
  sfx: 1,
  ambient: 0.9,
  fx: 0.7,
  shipLight: 'Normal',
  sensitivity: 1,
  quality: matchMedia('(pointer:coarse)').matches ? 'Low' : 'Medium',
  reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
}
const fresh = () => ({
  x: -7,
  y: 0,
  z: 10.6,
  yaw: 0,
  pitch: 0.07,
  mug: [7.4, 0.86, 7.4],
  spinner: [-7.45, 0.94, 6.05],
  carried: null as 'mug' | 'spinner' | null,
  held: false,
  window: false,
  uniform: 0,
  sidearm: false,
  lamp: true,
  clock: false,
  locker: false,
  closet2: false,
  closet3: false,
  panel: false,
  lights: 7,
  radio: false,
  board: false,
  map: false,
  bridge: false,
  core: 0,
  reactors: [false, false, false],
  heading: 0,
  travel: 0,
  throttle: 0,
  navLights: true,
  flightScan: false,
  score: 0,
  read: [] as string[],
  rooms: [] as string[],
})
function load<T>(key: string, backup: T): T {
  try {
    return JSON.parse(localStorage.getItem('astra.' + key) ?? 'null') ?? backup
  } catch {
    return backup
  }
}
function write(key: string, v: unknown) {
  try {
    localStorage.setItem('astra.' + key, JSON.stringify(v))
  } catch {}
}
let saved = load<ReturnType<typeof fresh> | null>('save', null)
export const game = {
  remoteHeld: new Set<'mug'|'spinner'>(),
  p: fresh(),
  prev: fresh(),
  keys: new Set<string>(),
  sx: 0,
  sz: 0,
  vy: 0,
  ground: true,
  coyote: 0,
  buffer: 0,
  walk: 0,
  prevWalk: 0,
  velocityX: 0,
  velocityZ: 0,
  moveSpeed: 0,
  gaitRate: 4.6,
  sideStep: 0,
  forward: 1,
  sprint: false,
  moving: false,
  spin: 0,
  flickAt: -100,
  angle: 0,
  time: 0,
  first: false,
  front: false,
  flightYaw: 0,
  flightPitch: 0,
  orbitYaw: .85,
  orbitPitch: .42,
  orbitDistance: 43,  drivePower: 0,  boost: 0,
  alpha: 0,
  track: -1,
  acc: 0,
}
const pending = { x: 0, y: 0 }
function clearLook() {
  pending.x = pending.y = 0
}
let fallSpeed = 0
let spinnerFallSpeed = 0
const g = game
export const useGame = create(() => ({
  mode: 'menu' as Mode,
  feedback: '',
  event: 0,
  has: !!saved,
  config: { ...settings, ...load('config', settings) },
  prompt: null as Id | null,
  room: '',
  seated: false,
  piloting: false,
  exterior: false,
  bedSitting: false,
  sleeping: false,
  hidden: false,
  held: false,
  stamp: 0,
  track: -1,
}))
const set = useGame.setState,
  state = useGame.getState
export const touch = () =>
  navigator.maxTouchPoints > 0 && matchMedia('(pointer: coarse)').matches
let started = false,
  ready = false,
  foot = 0,
  lastBeat = -1
export function save() {
  if (started) {
    saved = { ...g.p }
    if (state().bedSitting) {
      saved.x = -9.1
      saved.y = 0
      saved.z = 9.9
    }
    // Sleeping is transient; Continue starts somewhere the player can walk.
    if (state().sleeping) {
      saved.x = -9.1
      saved.y = 0
      saved.z = 9.9
      saved.yaw = 0
    }
    write('save', saved)
    if (!state().has) set({ has: true })
  }
}
export function configure(v: Partial<typeof settings>) {
  const config = { ...state().config, ...v }
  set({ config })
  write('config', config)
  g.first = config.first
  mix(config)
}
export function mode(m: Mode) {
  clearLook()
  g.keys.clear()
  g.sx = g.sz = g.buffer = 0
  set({ mode: m })
  if (m === 'play' || m === 'loading') {
    if (!touch() && !document.pointerLockElement)
      document
        .querySelector('canvas')
        ?.requestPointerLock?.()
        ?.catch(() => {})
  } else if (document.pointerLockElement) document.exitPointerLock()
  if (m !== 'play' && m !== 'laptop') radioPlayback(-1)
  ambience(m === 'play' || m === 'laptop', m === 'play' ? g.spin : 0, g.p.panel)
}
export function back() {
  const m = state().mode
  if (m === 'settings' || m === 'controls') mode(started ? 'pause' : 'menu')
  else if (m === 'play') {
    save()
    mode('pause')
  } else if (m !== 'menu' && m !== 'loading') mode('play')
}
export function start(cont: boolean) {
  unlock(state().config)
  fallSpeed = 0
  spinnerFallSpeed = 0
  started = true
  g.p = cont && saved
    ? {
        ...fresh(),
        ...saved,
        carried: saved.carried ?? (saved.held ? 'mug' : null),
      }
    : fresh()
  if(!g.p.held && g.p.mug[0]<0) g.p.mug=[7.4,.86,7.4]
  if(g.p.spinner[0]===-5.35) g.p.spinner=[-7.45,.94,6.05]
  g.p.held = !!g.p.carried || g.p.held
  g.prev = { ...g.p }
  Object.assign(g, {
    vy: 0,
    ground: g.p.y === 0,
    angle: 0,
    spin: 0,
  flickAt: -100,
    walk: 0,
  prevWalk: 0,
  velocityX: 0,
  velocityZ: 0,
    moveSpeed: 0,
  gaitRate: 4.6,
    moving: false,
    first: state().config.first,
    track: -1,
    acc: 0,
  })
  for (const d of doors)
    d.open = d.prev = Math.hypot(g.p.x - d.x, g.p.z - d.z) < 2 ? 1 : 0
  set({
    room: '',
    feedback: '',
    seated: false,
    piloting: false,
    exterior: false,
    bedSitting: false,
    sleeping: false,
    hidden: false,
    prompt: null,
    held: g.p.held,
    track: -1,
  })
  mode(ready ? 'play' : 'loading')
  save()
}
export function built() {
  ready = true
  if (state().mode === 'loading') mode('play')
}
export function quit() {
  save()
  started = false
  g.track = -1
  set({ track: -1 })
  mode('menu')
}
export function track(i: number) {
  g.track = i
  set({ track: i })
  lastBeat = -1
}
export function look(dx: number, dy: number) {
  if (
    state().mode !== 'play' ||
    (state().seated && !state().piloting) ||
    state().sleeping ||
    state().hidden
  )
    return
  pending.x += dx
  pending.y += dy
}
function applyLook(delta: number) {
  const stick = navigator.getGamepads?.()?.find((p) => p?.connected)
  const axis = (n: number) =>
    (Math.sign(n) * Math.max(0, Math.abs(n) - 0.14)) / 0.86
  if (stick)
    look(
      axis(stick.axes[2] || 0) * delta * 920,
      axis(stick.axes[3] || 0) * delta * 800,
    )
  const { sensitivity, smoothing } = state().config
  const alpha =
    smoothing === 0 ? 1 : 1 - Math.exp((-delta * 65) / (1 + smoothing * 0.084))
  const s = sensitivity * 0.0025 * alpha
  if (state().piloting) {
    if (state().exterior) {
      g.orbitYaw -= pending.x * s
      g.orbitPitch = Math.max(-1.15, Math.min(1.38, g.orbitPitch + pending.y * s))
    } else {
      g.flightYaw = Math.max(-1.2, Math.min(1.2, g.flightYaw - pending.x * s))
      g.flightPitch = Math.max(-.72, Math.min(.85, g.flightPitch + pending.y * s))
    }
  } else {
    g.p.yaw -= pending.x * s
    g.p.pitch = Math.max(-1.05, Math.min(1.25, g.p.pitch + pending.y * s))
  }
  pending.x *= 1 - alpha
  pending.y *= 1 - alpha
}
export function overlaps(x: number, z: number, b: Box, r = 0.34) {
  return (
    Math.hypot(
      Math.max(0, Math.abs(x - b.x) - b.w / 2),
      Math.max(0, Math.abs(z - b.z) - b.d / 2),
    ) < r
  )
}
const collisionBoxes=solids.concat(doors.flatMap(d=>[doorBox(d,1),doorBox(d,-1)]))
export function blockers() {
  for(let i=0;i<doors.length;i++){
    const d=doors[i]
    for(let j=0;j<2;j++){
      const sign=j===0?1:-1, b=collisionBoxes[solids.length+i*2+j]
      b.x=d.x+(d.side?0:sign*(.62+d.open*1.26))
      b.z=d.z+(d.side?sign*(.62+d.open*1.26):0)
    }
  }
  return collisionBoxes
}
function nearest() {
  const p = g.p
  let best = Infinity,
    id: Id | null = null
  for (const k of Object.keys(props) as Id[]) {
    if ((k === 'mug' || k === 'spinner') && g.remoteHeld.has(k)) continue
    if (k === 'mug' && p.carried === 'mug') continue
    if (k === 'spinner' && p.carried === 'spinner') continue
    if (k === 'pad' && p.held) continue
    if (k === 'board' || k === 'closet3') continue
    if (k === 'uniform') continue
    const [x, y, z] =
      k === 'mug'
        ? p.mug
        : k === 'spinner'
          ? p.spinner
          : (props[k].slice(1) as number[])
    const dx = x - p.x,
      dz = z - p.z,
      dist = Math.hypot(dx, dz),
      dot = -(dx * Math.sin(p.yaw) + dz * Math.cos(p.yaw)) / (dist || 1)
    if (
      dist > (k === 'map' ? 3 : k === 'bench' ? 2.35 : 2.05) ||
      (dot < 0.24 && dist > 0.55) ||
      Math.abs(y - p.y - 1) > 1.65
    )
      continue
    const score = dist - 1.7 * dot
    if (
      score < best &&
      !solids.some(
        (b) => b.h > 2.9 && overlaps((x + p.x) / 2, (z + p.z) / 2, b, 0.08),
      )
    ) {
      best = score
      id = k
    }
  }
  return id
}
export function flickSpinner(reverse = false) {
  if (state().mode !== 'play' || g.p.carried !== 'spinner') return
  g.flickAt = g.time
  const direction = reverse ? -1 : 1
  g.spin = direction * Math.min(82, Math.abs(g.spin) + 31)
  tone(520 + Math.abs(g.spin) * 7, .16, .065, 1050, 'triangle')
  hiss(2400, .1, .08)
  set({feedback: reverse ? 'Spinner flicked in reverse' : 'Spinner flicked', event: Date.now()})
}
export function action(key: string) {
  if (state().mode !== 'play') return
  const p = g.p
  const { seated, sleeping, hidden } = state()
  if (state().piloting) {
    if (key === 'KeyC') {
      clearLook()
      set({exterior: !state().exterior})
    }
    if (key === 'Digit1') p.navLights = !p.navLights
    if (key === 'Digit2') p.flightScan = !p.flightScan
    if (key === 'Digit3') p.throttle = 0
    if (['Digit1','Digit2','Digit3'].includes(key)) {
      tone(550,.1,.06,820)
      set({event:Date.now()})
      save()
    }
  }
  if (key === 'KeyF' && !seated && !sleeping && !hidden) flickSpinner(g.keys.has('ShiftLeft') || g.keys.has('ShiftRight'))
  if (key === 'KeyC' && !seated && !sleeping && !hidden) { g.front = !g.front; g.first = false; configure({first:false}) }
  if (key === 'KeyV' && !seated && !sleeping && !hidden)
    configure({ first: !g.first })
  if (key === 'KeyM') mode('mixer')
  if (key === 'KeyL') mode('shipLighting')
  if (key === 'Space' && !seated && !sleeping && !hidden) g.buffer = 0.15
  if (key === 'KeyG' && p.held && !seated && !sleeping && !hidden) {
    let x = p.x,
      z = p.z,
      y = 0
    const blocks = blockers()
    for (let i = 0.05; i < 1; i += 0.05) {
      const a = p.x - i * Math.sin(p.yaw),
        b = p.z - i * Math.cos(p.yaw)
      if (blocks.some((o) => o.h > 1.1 && overlaps(a, b, o, 0.2))) break
      x = a
      z = b
    }
    for (const b of blocks) if (overlaps(x, z, b, 0.07)) y = Math.max(y, b.h)
    const drop: [number, number, number] = [x, Math.max(y, p.y + 1.09), z]
    const droppedSpinner = p.carried === 'spinner'
    if (droppedSpinner) p.spinner = drop
    else p.mug = drop
    fallSpeed = 0
    spinnerFallSpeed = 0
    p.carried = null
    p.held = false
    set({ held: false })
    tone(droppedSpinner ? 520 : 240, 0.08, 0.055)
    save()
  }
  if (key !== 'KeyE') return
  if (hidden) {
    g.p.x = -8.55
    g.p.y = 0
    g.p.z = 13.7
    g.p.yaw = -Math.PI / 2
    clearLook()
    set({ hidden: false, feedback: 'Back in the crew quarters', event: Date.now() })
    tone(230, 0.18, 0.06, 350, 'triangle')
    save()
    return
  }
  if (sleeping) {
    g.p.x = -8.2
    g.p.y = 0
    g.p.z = 9.9
    g.p.yaw = 0
    g.ground = true
    set({ sleeping: false, feedback: 'Back on your feet', event: Date.now() })
    tone(245, 0.32, 0.07, 390, 'triangle')
    save()
    return
  }
  if (seated && state().bedSitting) {
    g.p.x = -9.1
    g.p.y = 0
    g.p.z = 9.9
    g.p.yaw = 0
    g.ground = true
    set({ seated: false, bedSitting: false, feedback: 'Back on your feet', event: Date.now() })
    save()
    return
  }
  if (seated && state().piloting) {
    g.p.x = 1.15
    g.p.z = -18.3
    g.p.y = 0
    g.p.yaw = 0
    g.p.pitch = 0
    g.ground = true
    set({seated:false, piloting:false, exterior:false, feedback:'Pilot seat released',event:Date.now()})
    save()
    return
  }
  if (seated) {
    tone(123, 0.41, 0.09, 220, 'triangle')
    set({ seated: false })
    return
  }
  const id = nearest()
  if (p.carried === 'spinner' && !id) { flickSpinner(); return }
  if (!id) return
  tone(730, 0.1, 0.07, 1050)
  const feedback: Partial<Record<Id, string>> = {
    board: 'Marker sketch updated',
    panel: p.panel ? 'Cabin â€¢ Daylight' : 'Cabin â€¢ Warm lights',
    locker: p.locker ? 'Crew closet opened' : 'Crew closet sealed',
    radio: p.radio ? 'Radio off' : 'Radio â€¢ NeoAstra FM',
    bridge: p.bridge
      ? 'Scanner offline'
      : 'TARGET: ELDORIA â€¢ Orbit stable â€¢ Aurora detected',
    core: 'Reactor diagnostics',
    map: p.map ? 'System view' : 'Wide orbit view',
    spinner: 'Spinner picked up',
    mug: 'Coffee mug equipped',
    window: p.window ? 'Window shade raised' : 'Window shade lowered',
    uniform: 'Crew wardrobe updated',


    bed: 'Resting in crew quarters',
  }
  set({ feedback: feedback[id] || '', event: Date.now() })
  switch (id) {
    case 'pilotSeat':
      if (p.held) {
        set({feedback:'Set down the item before sitting',event:Date.now()})
        return
      }
      clearLook()
      g.flightYaw = g.flightPitch = 0
      g.orbitYaw = .85
      g.orbitPitch = .42
      g.orbitDistance = 43
      set({seated:true,piloting:true,exterior:false})
      p.yaw=0
      p.pitch=0
      break
    case 'reactorA':
    case 'reactorB':
    case 'reactorC': {
      const index = ['reactorA','reactorB','reactorC'].indexOf(id)
      p.reactors[index] = true
      set({feedback:'Reactor '+(index+1)+' online • '+p.reactors.filter(Boolean).length+'/3',event:Date.now()})
      tone(280,.45,.1,780,'triangle')
      break
    }
    case 'pad':
    case 'laptop':
      mode(id)
      break
    case 'spinner':
      if (p.held) {
        set({ feedback: 'Carry only one item at a time', event: Date.now() })
        return
      }
      p.carried = 'spinner'
      p.held = true
      set({ held: true })
      g.spin = Math.min(48, g.spin + 28)
      tone(740, 0.16, 0.065, 1150, 'triangle')
      break
    case 'locker':
    case 'closet2':
      p[id] = !p[id]
      if (id === 'locker' && p.locker) mode('wardrobe')
      tone(p[id] ? 215 : 420, .35, .08, p[id] ? 420 : 215, 'triangle')
      set({feedback:p[id]?'Wardrobe opened':'Wardrobe closed',event:Date.now()})
      break
    case 'window':
      p.window = !p.window
      hiss(1250, 0.5, 0.13)
      break
    case 'panel':
      mode('lighting')
      break
    case 'bridge':
      p.bridge = !p.bridge
      tone(370, 0.35, 0.1, 1540)
      break
    case 'radio':
      p.radio = !p.radio
      hiss(2400, 0.23, 0.2)
      tone(140, 0.08, 0.14)
      lastBeat = -1
      break
    case 'mug':
      if (p.held) {
        set({ feedback: 'Carry only one item at a time', event: Date.now() })
        return
      }
      tone(1620, 0.31, 0.09, 1480)
      p.carried = 'mug'
      p.held = true
      set({ held: true })
      break
    case 'bed':
      if (p.held) {
        set({ feedback: 'Set down the item before using the bed', event: Date.now() })
        return
      }
      mode('bed')
      break
    case 'bench':
      clearLook()
      tone(185, 0.44, 0.12, 81, 'triangle')
      set({ seated: true })
      break
    case 'core':
      set({feedback:'Reactors online: '+p.reactors.filter(Boolean).length+'/3',event:Date.now()})
      break
    default:
      p[id] = !p[id]
  }
  save()
}
const dt = 1 / 60
function tick() {
  const p = g.p,
    k = g.keys,
    { seated, sleeping, hidden } = state()
  g.time += dt
  if (state().mode !== 'play') return
  Object.assign(g.prev, p)
  g.prevWalk = g.walk
  for (const d of doors) {
    d.prev = d.open
    const near = Math.hypot(d.x - p.x, d.z - p.z) < 2.65
    if (near !== d.near) {
      hiss()
      d.near = near
    }
    d.open = Math.max(0, Math.min(1, d.open + (near ? 1 : -1) * dt * 2.3))
  }
  const dx = +k.has('KeyD') - +k.has('KeyA') + g.sx,
    dz = +k.has('KeyS') - +k.has('KeyW') + g.sz
  if (state().piloting && p.reactors.every(Boolean)) {
    p.throttle = Math.max(0, Math.min(1, p.throttle - dz * dt * .6))
    p.heading += dx * dt * .32
  }
  const powered = p.reactors.every(Boolean)  const boosting = powered && state().piloting && (k.has('ShiftLeft') || k.has('ShiftRight'))  g.boost += ((boosting ? 1 : 0) - g.boost) * (1 - Math.exp(-dt * 7))  const targetPower = powered ? Math.max(p.throttle, boosting ? .35 : 0) * (1 + 1.6 * g.boost) : 0  g.drivePower += (targetPower - g.drivePower) * (1 - Math.exp(-dt * 4))  if (g.drivePower < .0001) g.drivePower = 0  p.travel += g.drivePower * dt
  const len = Math.max(1, Math.hypot(dx, dz))
  g.moving =
    !seated && !sleeping && !hidden && Math.hypot(dx, dz) > 0.08
  g.sprint = g.moving && (k.has('ShiftLeft') || k.has('ShiftRight'))
  if (!seated && !sleeping && !hidden) {
  const targetSpeed = g.moving ? (g.sprint ? 4.65 : 1.8) : 0
  g.moveSpeed += (targetSpeed - g.moveSpeed) * (1 - Math.exp(-dt * (g.moving ? 8 : 12)))
  if (g.moveSpeed < .025) g.moveSpeed = 0
  const speed = (g.moveSpeed * dt) / len,
    s = Math.sin(p.yaw),
    c = Math.cos(p.yaw)
  if (g.ground) g.coyote = 0.105
  else g.coyote -= dt
  if (g.buffer > 0 && g.coyote > 0 && !seated && !sleeping && !hidden) {
    g.vy = 5.65
    g.coyote = g.buffer = 0
    g.ground = false
  }
  g.buffer -= dt
  const blocks = blockers()
  if (p.carried !== 'mug') {
    const [mx, my, mz] = p.mug
    let surface = rubber(mx, mz) ? 0.035 : 0.012
    for (const b of blocks)
      if (b.h <= my + 0.001 && overlaps(mx, mz, b, 0.085))
        surface = Math.max(surface, b.h)
    fallSpeed += dt * 13
    p.mug[1] = Math.max(surface, my - fallSpeed * dt)
    if (p.mug[1] === surface) {
      if (fallSpeed > 1) {
        tone(1230, 0.28, 0.13, 1180)
        tone(723, 0.18, 0.09)
        save()
      }
      fallSpeed = 0
    }
  }
  if (p.carried !== 'spinner') {
    const [sx, sy, sz] = p.spinner
    let surface = rubber(sx, sz) ? 0.035 : 0.012
    for (const b of blocks)
      if (b.h <= sy + 0.001 && overlaps(sx, sz, b, 0.075))
        surface = Math.max(surface, b.h)
    spinnerFallSpeed += dt * 13
    p.spinner[1] = Math.max(surface, sy - spinnerFallSpeed * dt)
    if (p.spinner[1] === surface) {
      if (spinnerFallSpeed > 1) {
        tone(1560, 0.13, 0.045, 1160, 'triangle')
        save()
      }
      spinnerFallSpeed = 0
    }
  }
  function move(axis: 'x' | 'z', delta: number) {
    const old = p[axis]
    p[axis] += delta
    if (blocks.some((b) => b.h > p.y + 0.001 && overlaps(p.x, p.z, b)))
      p[axis] = old
  }
  move('x', (dx * c + dz * s) * speed)
  move('z', (dz * c - dx * s) * speed)
  let floor = 0
  for (const b of blocks)
    if (b.h <= p.y + 0.001 && overlaps(p.x, p.z, b))
      floor = Math.max(floor, b.h)
  g.vy -= 16 * dt
  const ceiling = doors.some(
    (d) =>
      Math.abs(p.x - d.x) < (d.side ? 0.57 : 1.52) &&
      Math.abs(p.z - d.z) < (d.side ? 1.52 : 0.57),
  )
    ? 0.85
    : 1.67
  p.y = Math.min(ceiling, p.y + g.vy * dt)
  g.ground = p.y <= floor
  if (g.ground) {
    p.y = floor
    g.vy = 0
  }
  }
  g.velocityX = (p.x - g.prev.x) / dt
  g.velocityZ = (p.z - g.prev.z) / dt
  const travel = Math.hypot(p.x - g.prev.x, p.z - g.prev.z)
  if (travel < .0001) g.moveSpeed = 0
  if (travel < 0.0001) g.moving = false
  if (g.moving && g.ground) {
    g.forward = -dz / len
    g.sideStep = dx / len
  }
  if (travel > .0001 && g.ground) {
    const runAmount = Math.max(0, Math.min(1, (g.moveSpeed-1.8)/2.85))
    g.gaitRate = 4.6 - runAmount * 1.56
    g.walk += travel * g.gaitRate

    foot += travel
    if (foot > Math.PI / g.gaitRate) {
      foot = 0
      const mat = rubber(p.x, p.z)
      tone(mat ? 95 : 185, 0.14, 0.11, 48)
      hiss(mat ? 320 : 2900, 0.13, mat ? 0.07 : 0.16)
    }
  }
  g.angle += dt * g.spin
  g.spin = Math.sign(g.spin) * Math.max(0, Math.abs(g.spin) - dt * (1.45 + 0.18 * Math.abs(g.spin)))
  if (Math.random() < dt / 22) tone(128, 1.3, 0.035, 72, 'triangle')
  const nearby = nearest()
  const room = roomAt(p.x, p.z),
    prompt = sleeping
      ? 'bed'
      : hidden
        ? 'locker'
        : seated
          ? (state().piloting ? 'pilotSeat' : 'bench')
          : p.carried === 'spinner' && !nearby
            ? 'spinner'
            : nearby
  if (room !== state().room) {
    if (!p.rooms.includes(room)) p.rooms.push(room)
    set({ room, stamp: Date.now() })
    save()
  }
  if (prompt !== state().prompt) set({ prompt })
}
let lastAudioUpdate = -1
export function advance(delta: number) {
  const m = state().mode
  if (document.hidden || (m !== 'play' && m !== 'laptop')) return
  if (m === 'play' && (!state().seated || state().piloting)) applyLook(Math.min(delta, 0.1))
  g.acc += Math.min(0.1, delta)
  while (g.acc >= dt) {
    tick()
    g.acc -= dt
  }
  g.alpha = g.acc / dt
  if(g.time-lastAudioUpdate > .1 || g.time<lastAudioUpdate) {
    lastAudioUpdate=g.time
    radioPlayback(g.track >= 0 ? g.track : g.p.radio ? 2 : -1, g.track >= 0 ? 1 : 1/(1+Math.hypot(g.p.x-6.8,g.p.z-7.4)*.23))
    ambience(true, Math.abs(g.spin), g.p.panel, g.drivePower)
  }
  ambience(true, Math.abs(g.spin), g.p.panel, g.drivePower)
}
export function inputs() {
  const down = (e: KeyboardEvent) => {
    if (e.repeat) return
    if (e.code === 'Escape') {
      back()
      return
    }
    if (state().mode === 'play') {
      g.keys.add(e.code)
      action(e.code)
      if (e.code === 'Space') e.preventDefault()
    }
  }
  const flick = (e: MouseEvent) => { if (e.button === 0 && document.pointerLockElement) flickSpinner(e.shiftKey) }
  const up = (e: KeyboardEvent) => g.keys.delete(e.code)
  const mouse = (e: MouseEvent) => {
    if (document.pointerLockElement || (e.buttons === 1 && !touch()))
      look(e.movementX, e.movementY)
  }
  const lock = () => {
    clearLook()
    if (!document.pointerLockElement && state().mode === 'play' && !touch())
      back()
  }
  const hide = () => {
    suspend(document.hidden)
    if (document.hidden) {
      save()
      if (state().mode === 'play') back()
    }
  }
  const blur = () => {
    clearLook()
    g.sx = g.sz = 0
    g.keys.clear()
    save()
  }
  const wheel = (e: WheelEvent) => {
    if (state().mode !== 'play' || !state().piloting || !state().exterior) return
    e.preventDefault()
    g.orbitDistance = Math.max(27, Math.min(75, g.orbitDistance + e.deltaY * .035))
  }
  const events = {
    wheel,
    keydown: down,
    keyup: up,
    mousemove: mouse,
    mousedown: flick,
    pointerlockchange: lock,
    visibilitychange: hide,
  }
  for (const [k, v] of Object.entries(events))
    document.addEventListener(k, v as EventListener)
  window.addEventListener('pagehide', save)
  window.addEventListener('blur', blur)
  const interval = setInterval(save, 5000)
  return () => {
    clearInterval(interval)
    window.removeEventListener('pagehide', save)
    window.removeEventListener('blur', blur)
    for (const [k, v] of Object.entries(events))
      document.removeEventListener(k, v as EventListener)
  }
}





















export function useBed(sit: boolean) {
  const p = g.p
  clearLook()
  if (sit) {
    p.x = -9.1
    p.y = -0.16
    p.z = 10.67
    p.yaw = 0
    p.pitch = 0
    set({ seated: true, bedSitting: true })
  } else {
    p.x = -7.65
    p.y = 1.04
    p.z = 11.6
    p.yaw = -Math.PI / 2
    p.pitch = 0
    set({ sleeping: true })
  }
  g.vy = 0
  g.ground = true
  mode('play')
  tone(172, .28, .08, 118, 'triangle')
  save()
}
