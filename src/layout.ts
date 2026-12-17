export type Box = {
  x: number
  z: number
  w: number
  d: number
  h: number
  y: number
  kind: string
}
export const solids: Box[] = [],
  doors: {
    x: number
    z: number
    side: boolean
    open: number
    prev: number
    near: boolean
    name: string
  }[] = []
function box(
  kind: string,
  x: number,
  z: number,
  w: number,
  d: number,
  h = 3.8,
  y = 0,
) {
  solids.push({ kind, x, z, w, d, h, y })
}
export const rooms = [
  ['Crew quarters', -7, 10],
  ['Mess & gym', 7, 10],
  ['Navigation', -7, 0],
  ['Cargo bay', -7, -10],
  ['Reactor', 7, -10],
  ['Cockpit', 0, -19],
] as const
for (const [name, x, z] of rooms) {
  const s = Math.sign(x)
  if (s) {
    for (const a of [-1, 1]) box('wall', 2.5 * s, z + a * 3.12, 0.24, 3.76)
    box('wall', 11.5 * s, z, 0.24, 10)
    box('wall', x, z - 5, 9, 0.24)
    if (z === 10 || x === 7) box('wall', x, z + 5, 9, 0.24)
  } else {
    for (const a of [-1, 1]) {
      box('wall', a * 3.25, -15, 4.1, 0.24)
      box('wall', a * 5.3, -19, 0.24, 8)
    }
    box('window', 0, -23, 10.6, 0.24)
  }
  doors.push({
    x: s * 2.5,
    z: s ? z : -15,
    side: !!s,
    open: 0,
    prev: 0,
    near: false,
    name,
  })
}
box('window', 2.5, 0, 0.24, 10)
box('window', 0, 15, 5, 0.24)
box('desk', -9.1, 5.78, 4.6, 1.22, 0.88)
box('bed', -9.4, 11.6, 4, 1.86, 0.72)
box('wardrobe', -3.06, 6.05, .82, 1.28, 2.78)
box('wardrobe', -3.06, 7.45, .82, 1.28, 2.78)


box('table', 6, 7.4, 3.4, 1.55, 0.85)
box('bench', 8.5, 12, 3, 1, 0.58)
box('locker', 10.65, 7.5, 1.2, 4, 2.7)
box('map', -7, 0, 3.5, 3.5, 0.85)
box('terminal', -7, -4.15, 5, 1.2, 1.17)
box('glass', 8, -10, 0.16, 7)
for (const z of [-12,-10,-8]) {
  box('reactor',9.65,z,1.46,1.46,3.42)
  box('reactor',7.57,z,.35,1.06,1.46)
}
box('terminal', 5.7, -14, 3.7, 1.3, 1.15)
for (const z of [-13, -7])
  for (const x of [-10, -8.6, -5.5])
    box('crate', x, z, 1.38, 1.38, x === -10 ? 2.76 : 1.38)
box('shelf', -10.75, -10, 1.15, 4, 3)
box('crate', -6.8, -9.5, 1.38, 1.38, 1.38)
box('terminal', 0, -21.5, 6, 1.25, 1.15)
box('chair', 0, -19.4, 1.3, 1.35, 1.65)
for (const s of [-1, 1]) box('terminal', 4.45 * s, -19, 1.25, 4, 1.15)
export const props = {
  pad: ['Play handheld', -8.8, 0.9, 6.06],
  laptop: ['Open laptop', -10.42, 0.9, 6],
  spinner: ['Pick up spinner', -7.45, 0.93, 6.05],
  mug: ['Pick up mug', -6.85, 0.86, 12.95],
  radio: ['Toggle radio', 6.8, 1.1, 7.4],
  board: ['Change doodle', -4.35, 1.85, 14.83],
  bench: ['Sit on bench', 8.5, 0.58, 12],
  window: ['Toggle window shade', -7, 1.55, 14.6],
  uniform: ['Wear crew jacket', -10.45, 1.65, 8.35],


  bed: ['Lie down in bed', -9.4, 0.88, 11.6],
  map: ['Change map scale', -7, 0.85, 0],
  locker: ['Toggle wardrobe 01', -3.55, 1.35, 6.05],
  closet2: ['Toggle wardrobe 02', -3.55, 1.35, 7.45],
  closet3: ['Toggle wardrobe 03', 1000, 1.35, 1000],
  panel: ['Open cabin lighting controls', -2.68, 1.55, 12.28],
  pilotSeat: ['Sit in pilot seat', 0, 0.7, -19.4],
  reactorA: ['Repair reactor 01', 7.25, 1.35, -12],
  reactorB: ['Repair reactor 02', 7.25, 1.35, -10],
  reactorC: ['Repair reactor 03', 7.25, 1.35, -8],
  bridge: ['Scan Eldoria', 0, 1.2, -21.45],
  core: ['Cycle reactor lights', 5.7, 1.18, -14],
} as const
export type Id = keyof typeof props
export const roomAt = (x: number, z: number) =>
  rooms.find(
    ([, a, b]) =>
      Math.abs(x - a) < (a ? 4.5 : 5.3) && Math.abs(z - b) < (a ? 5 : 4),
  )?.[0] ?? 'Observation corridor'
export const rubber = (x: number, z: number) =>
  (Math.abs(x + 6.8) < 2.3 && Math.abs(z - 9.6) < 2) ||
  (Math.abs(x - 8) < 2.9 && Math.abs(z - 11.7) < 2.3)
export const doorBox = (d: (typeof doors)[number], s: number): Box => ({
  kind: 'door',
  x: d.x + (d.side ? 0 : s * (0.62 + d.open * 1.26)),
  z: d.z + (d.side ? s * (0.62 + d.open * 1.26) : 0),
  w: d.side ? 0.16 : 1.24,
  d: d.side ? 1.24 : 0.16,
  h: 3.8,
  y: 0,
})












