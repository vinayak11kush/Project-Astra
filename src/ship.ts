import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import * as T from 'three'
import { display, scanner } from './display'
import { solids, doors } from './layout'
const dark = '#142433',
  trim = '#34495a',
  steel = '#8094a4',
  white = '#dae4eb',
  cyan = '#66faff',
  gold = '#ff984c',
  navy = '#0a1724'
type Piece = [number, number, number, number, number, number, string, number]
export function ship(sky: HTMLCanvasElement, maps: T.Texture[]) {
  const root = new T.Group(),
    parts: Piece[] = [],
    bevels: Piece[] = [],
    bolts: Piece[] = [],
    mats: Piece[] = [],
    hazards: Piece[] = [],
    lights: Piece[] = [],
    pipes: Piece[] = [],
    armor: [number,number,number,number,number,number,string][] = [],
    braces: [T.Vector3,T.Vector3][] = []
  function box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c = steel,
    angle = 0,
    lit = false,
  ) {
    ;(lit
      ? lights
      : c === '#193444'
        ? mats
        : Math.min(w, h, d) > 0.115 && Math.max(w, h, d) < 4
          ? bevels
          : parts
    ).push([x, y, z, w, h, d, c, angle])
  }
  function panel(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    text: string,
    angle = 0,
    accent = cyan,
  ) {
    const canvas = document.createElement('canvas')
    canvas.width = 768
    canvas.height = Math.round((768 * h) / w)
    const ctx = canvas.getContext('2d')!,
      H = canvas.height
    ctx.fillStyle = navy
    ctx.fillRect(0, 0, 768, H)
    ctx.fillStyle = accent
    ctx.fillRect(0, 0, 12, H)
    ctx.font =
      'bold ' + Math.min(80, H * 0.49, 1160 / text.length) + 'px monospace'
    ctx.fillText(text.toUpperCase(), 40, H * 0.61)
    if (H > 160) {
      ctx.font = '23px monospace'
      ctx.fillText('2187   /   PROJECT ASTRA     +     NEOASTRA SYSTEM', 42, 46)
      for (let i = 0; i < 51; i++)
        ctx.fillRect(
          42 + i * 13,
          H * 0.87,
          9,
          -H * 0.12 * (0.6 + 0.4 * Math.sin(i * 0.35)),
        )
    }
    const map = new T.CanvasTexture(canvas)
    map.colorSpace = T.SRGBColorSpace
    const m = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({ map }),
    )
    m.position.set(x, y, z)
    m.rotation.y = angle
    root.add(m)
  }
  function deck(x: number, z: number, w: number, d: number) {
    box(x, -0.14, z, w, 0.22, d, dark)
    box(x, 3.84, z, w, 0.15, d, trim)
    for (let i = 0; i < w; i += 2)
      for (let j = 0; j < d; j += 2) {
        const W = Math.min(2, w - i),
          D = Math.min(2, d - j),
          a = x + (W - w) / 2 + i,
          b = z + (D - d) / 2 + j
        box(a, -0.05, b, W - 0.024, 0.1, D - 0.024, '#495458')
        box(a, 3.755, b, W - 0.05, 0.09, D - 0.05, '#a2a397')
        for (const s of [-1, 1])
          box(
            a + s * (W / 2 - 0.14),
            0.002,
            b - D / 2 + 0.12,
            0.14,
            0.004,
            0.04,
            dark,
          )
      }
    // Recessed service cassettes and transverse pressure frames.
    for (let t = -d/2 + 1.5; t < d/2 - .55; t += 3) {
      box(x, 3.665, z+t, Math.min(w*.34, 1.72), .09, 1.94, dark)
      box(x, 3.613, z+t, Math.min(w*.31, 1.56), .035, 1.75, trim)
      for (let k=0;k<7;k++)
        box(x, 3.585, z+t-.69+k*.23, Math.min(w*.28, 1.37), .025, .085, dark)
      for (const side of [-1,1]) {
        box(x+side*Math.min(w*.22,1.15),3.625,z+t,.042,.035,1.76,'#61919a')
        box(x+side*Math.min(w*.22,1.15),3.602,z+t+.69,.047,.025,.22,cyan,0,true)
      }
    }
    for (let t=-d/2+.12;t<d/2;t+=3) {
      box(x,3.685,z+t,w-.18,.09,.16,trim)
      for (const side of [-1,1]) {
        braces.push([
          new T.Vector3(x+side*(w/2-.24),3.04,z+t),
          new T.Vector3(x+side*(w/2-.83),3.64,z+t),
        ])
        box(x+side*(w/2-.30),3.59,z+t,.30,.20,.26,steel)
        box(x+side*(w/2-.24),.035,z+t,.22,.025,.43,'#a97542')
      }
    }
    for (const s of [-1, 1]) {
      const a = x + s * w * 0.31
      box(a, 3.66, z, 0.46, 0.14, d, dark)
      for (let i = 1; i < d; i += 3)
        box(a, 3.578, z - d / 2 + i, 0.32, 0.035, 1.88, '#ecffff', 0, true)
      box(a, 0.006, z, 0.048, 0.01, d, x === 0 ? cyan : '#bccad1')
      // Cable ladder between the service runs
      for (let k = 0.35; k < d; k += 0.72) {
        box(
          x + s * (w * 0.5 - 0.58),
          3.27,
          z - d / 2 + k,
          0.69,
          0.05,
          0.088,
          trim,
        )
      }
      box(x + s * (w * 0.5 - 0.84), 3.38, z, 0.062, 0.2, d, dark)
      for (let j = 0; j < 2; j++)
        pipes.push([
          x + s * (w * 0.5 - 0.4 - j * 0.21),
          3.4,
          z,
          0.085,
          d,
          0.085,
          j ? trim : steel,
          0,
        ])
    }
  }
  deck(0, 0, 5, 30)
  deck(0, -19, 10.6, 8)
  for (const door of doors)
    if (door.side) deck(Math.sign(door.x) * 7, door.z, 9, 10)
  for (let i = 0; i < 300; i++)
    box(0, 0.009, -14.95 + i * 0.1, 1.52, 0.015, 0.062, trim)
  for (const [x, z, w, d] of [
    [-6.8, 9.6, 4.6, 4],
    [8, 11.7, 5.8, 4.6],
  ]) {
    box(x, 0.017, z, w, 0.03, d, '#193444')
    for (let i = -2; i <= 2; i++)
      box(x + (i * w) / 5, 0.033, z, 0.023, 0.004, d, trim)
  }
  for (const b of solids) {
    const { kind, x, z, w, d, h } = b
    if (kind === 'wall' || kind === 'window') {
      const side = w < d,
        L = Math.max(w, d),
        win = kind === 'window'
      function strip(
        y: number,
        a: number,
        l: number,
        H: number,
        D: number,
        color: string,
        lit = false,
      ) {
        box(
          x + (side ? 0 : a),
          y,
          z + (side ? a : 0),
          side ? D : l,
          H,
          side ? l : D,
          color,
          0,
          lit,
        )
      }
      if (false && kind === 'wall' && Math.abs(Math.abs(x) - 11.5) < .01 && Math.abs(z - 10) < .01) {
        const center=x<0?2.2:-.8, half=x<0?1.25:1.9
        const left=center-half, right=center+half
        strip(.68,0,L,1.36,.24,trim)
        strip(3.49,0,L,.62,.24,trim)
        strip(2.25,(-L/2+left)/2,left+L/2,1.78,.24,trim)
        strip(2.25,(right+L/2)/2,L/2-right,1.78,.24,trim)
        strip(.18,0,L,.30,.32,dark)
        strip(.32,0,L,.032,.34,cyan,true)
        strip(1.36,center,half*2+.16,.12,.34,steel)
        strip(3.13,center,half*2+.16,.12,.34,steel)
        for(const a of [left,right]) strip(2.25,a,.13,1.85,.34,steel)
        const glass=new T.Mesh(new T.PlaneGeometry(half*2-.08,1.65),
          new T.MeshPhysicalMaterial({color:'#beddeb',transparent:true,opacity:.05,depthWrite:false,side:T.DoubleSide}))
        glass.position.set(x,2.25,z+center); glass.rotation.y=Math.PI/2; glass.renderOrder=4; root.add(glass)
        continue
      }
      if (kind === 'wall' && x === -7 && z === 15) {
        strip(.65,0,9,1.30,.24,trim)
        strip(3.625,0,9,.35,.24,trim)
        for (const a of [-3.5,3.5]) strip(2.375,a,2,2.15,.24,trim)
        for (const y of [1.30,3.45]) strip(y,0,5.1,.12,.34,steel)
        for (const a of [-2.5,2.5]) strip(2.375,a,.13,2.22,.34,steel)
        const glass=new T.Mesh(new T.PlaneGeometry(4.94,2.08),
          new T.MeshPhysicalMaterial({color:'#beddeb',transparent:true,opacity:.05,depthWrite:false,side:T.DoubleSide}))
        glass.position.set(x,2.375,z);glass.rotation.y=Math.PI;glass.renderOrder=4;root.add(glass)
        continue
      }
      if (win) {
        const mesh = new T.Mesh(
          new T.PlaneGeometry(L, 2.7),
          new T.MeshPhysicalMaterial({
            color: '#c5e7ff',
            roughness: 0.14,
            metalness: 0.08,
            transparent: true,
            opacity: 0.085,
            depthWrite: false,
            side: T.DoubleSide,
          }),
        )
        mesh.rotation.y = side ? -Math.PI / 2 : z > 0 ? Math.PI : 0
        mesh.position.set(x, 2, z)
        mesh.renderOrder = 4
        root.add(mesh)
        strip(0.4, 0, L, 0.8, 0.34, trim)
        strip(3.52, 0, L, 0.6, 0.34, trim)
      } else {
        strip(1.9, 0, L, 3.8, 0.18, trim)
        const n = Math.ceil(L / 1.65)
        for (let i = 0; i < n; i++) {
          const a = -L / 2 + ((i + 0.5) * L) / n
          strip(1.92, a, L / n - 0.024, 3.16, 0.245, '#a7a69b')
          strip(0.58, a, L / n - 0.045, 0.56, 0.27, steel)
          strip(2.99, a, L / n - 0.03, 0.48, 0.28, '#879ba9')
          if (i % 3 === 0) {
            for (let k = 0; k < 6; k++)
              strip(2.86 + k * 0.046, a, 0.77, 0.024, 0.292, dark)
          }
          for (const sign of [-1, 1])
            for (const height of [1.01, 2.67]) {
              const offset = a + sign * ((L / n) * 0.5 - 0.095)
              bolts.push([
                x + (side ? 0 : offset),
                height,
                z + (side ? offset : 0),
                0.023,
                0.023,
                0.145,
                trim,
                side ? Math.PI / 2 : 0,
              ])
            }
          strip(2.58, a, 0.21, 0.045, 0.26, trim)
          // Layered pressure panels on both sides of each bulkhead.
          const span=L/n
          for (const sign of [-1,1]) {
            const face=(u:number,y:number,len:number,hh:number,th:number,off:number,c:string,lit=false)=>{
              box(x+(side?sign*off:u),y,z+(side?u:sign*off),
                side?th:len,hh,side?len:th,c,0,lit)
            }
            face(a,1.73,span-.16,1.53,.035,.144,'#354b59')
            armor.push([
              x+(side?sign*.15:a),1.73,z+(side?a:sign*.15),
              span-.23,1.44,side?sign*Math.PI/2:sign>0?0:Math.PI,
              i%3===1?'#999d91':'#b4b1a2',
            ])
            face(a,1.12,span-.36,.055,.035,.201,'#425965')
            face(a,2.36,span-.37,.035,.03,.202,'#526b77')
            face(a-span*.20,2.22,span*.34,.048,.03,.205,'#a96239')
            if (i%3===1) {
              face(a,1.85,span*.58,.49,.035,.204,'#273c49')
              for(let v=0;v<5;v++)
                face(a,1.68+v*.082,span*.5,.024,.035,.226,'#50636b')
            } else {
              face(a,1.51,span*.52,.022,.025,.205,'#526b77')
              face(a-span*.27,2.16,.12,.055,.035,.209,'#c48a50')
            }
            for(const u of [-1,1]) for(const yy of [1.15,2.31])
              face(a+u*(span/2-.18),yy,.045,.045,.035,.212,'#405360')
          }
        }
      }
      strip(0.16, 0, L, 0.32, 0.38, dark)
      strip(0.29, 0, L, 0.035, 0.39, cyan, true)
      strip(3.52, 0, L, 0.48, 0.43, trim)
      strip(0.87, 0, L, 0.08, 0.32, trim)
      for (let i = 0; i <= L; i += win ? 2.5 : 4)
        strip(1.9, i - L / 2, 0.13, 3.8, 0.43, trim)
      continue
    }
    if (kind === 'glass') {
      const m = new T.Mesh(
        new T.BoxGeometry(w, h, d),
        new T.MeshPhysicalMaterial({
          roughness: 0.11,
          metalness: 0.26,
          clearcoat: 1,
          depthWrite: false,
          transparent: true,
          opacity: 0.16,
          color: cyan,
        }),
      )
      m.position.set(x, h / 2, z)
      root.add(m)
      for (const i of [-3.5, 0, 3.5]) box(x, 1.9, z + i, 0.24, h, 0.15, trim)
      for (const y of [0.17, 1.13, 1.2, 3.55]) box(x, y, z, 0.2, 0.05, d, steel)
      panel(x - 0.12, 1.8, z, 2, 0.32, '03 / REACTOR', -Math.PI / 2, gold)
      continue
    }
    if (['desk', 'table', 'bench', 'chair'].includes(kind)) continue
    if(kind === 'wardrobe') continue
    if (kind === 'locker') {
      // The east side stays open for the sliding access door in Scene.tsx.
      // This gives the hide interaction a real, visible interior to look into.
      box(x - w / 2 + 0.055, h / 2, z, 0.11, h, d, trim)
      box(x, h / 2, z - d / 2 + 0.055, w, h, 0.11, trim)
      box(x, h / 2, z + d / 2 - 0.055, w, h, 0.11, trim)
      box(x, h - 0.055, z, w, 0.11, d, steel)
      box(x, 0.055, z, w, 0.11, d, trim)
      const front = x - Math.sign(x) * w / 2
      box(front, h / 2, z - d / 2 + 0.09, 0.12, h, 0.18, steel)
      box(front, h / 2, z + d / 2 - 0.09, 0.12, h, 0.18, steel)
      if (x < 0) {
        box(x-w/2+.13,1.48,z,.06,2.55,d-.28,navy)
        box(x,2.49,z,w-.18,.07,d-.25,steel)
        box(x,.43,z,w-.18,.07,d-.25,steel)
        continue
      }
      for (let i = 0; i < 3; i++) {
        const a = x - Math.sign(x) * w * 0.5,
          b = z + ((i - 1) * d) / 3
        if (x < 0 && i === 1) {
          box(a + 0.014, 1.5, b, 0.04, 2.55, 0.72, navy)
          panel(a + 0.044, 1.62, b, 0.64, 0.34, 'MIRA / 01', Math.PI / 2, gold)
          box(a + 0.04, 1.25, b, 0.09, 0.045, 0.69, steel)
          continue
        }
        box(a, h * 0.51, b, 0.12, h - 0.2, d / 3 - 0.028, steel)
        box(a, 1.54, b, 0.16, 0.26, 0.06, dark)
        for (let j = 0; j < 4; j++)
          box(a, 2.2 + j * 0.06, b, 0.14, 0.034, d * 0.17, dark)
      }
      continue
    }
    if (kind === 'shelf') {
      for (let i = 0; i < 4; i++) {
        box(x, 0.1 + i * 0.94, z, w, 0.09, d, steel)
        for (let j = -1; j <= 1 && i < 3; j++)
          box(
            x,
            0.47 + i * 0.94,
            z + j * 1.2,
            0.84,
            0.66,
            0.96,
            i === 1 ? gold : trim,
          )
      }
      for (const a of [-1, 1]) box(x, 1.5, z + a * 1.95, w, 3, 0.12, trim)
      continue
    }
    if (kind === 'crate') {
      for (let y = 0.69; y < h; y += 1.38) {
        box(x, y, z, 1.27, 1.27, 1.27, '#876043')
        for (const i of [-1, 1]) {
          box(x, y + i * 0.605, z, 1.36, 0.14, 1.36, dark)
          box(x + i * 0.46, y, z, 0.1, 1.3, 1.35, gold)
          box(x, y, z + i * 0.46, 1.35, 1.3, 0.1, trim)
          box(x, y + 0.2, z + i * 0.641, 0.44, 0.23, 0.03, white)
        }
      }
      continue
    }
    if (kind === 'terminal') {
      const side = d > w
      for (let i = -1; i <= 1; i++) {
        const a = side ? x : x + i * w * 0.31,
          b = side ? z + i * d * 0.31 : z
        box(
          a,
          h + 0.01,
          b,
          side ? 0.78 : w * 0.28,
          0.025,
          side ? d * 0.26 : 0.68,
          '#196078',
        )
        for (let j = 0; j < 5; j++)
          box(
            a - 0.25 + j * 0.12,
            h + 0.03,
            b + 0.22,
            0.075,
            0.026,
            0.07,
            j === 3 ? gold : cyan,
            0,
            true,
          )
      }
      if (!side && x !== 0)
        scanner(
          root,
          x,
          z,
          w * 0.74,
          x > 0
            ? 'REACTOR  /  NOMINAL'
            : x === 0
              ? 'TARGET: ELDORIA'
              : 'ORBITAL TRACK',
        )
    }
  }
  for (const { x, z, side, name } of doors) {
    // Painted deck identification sits beside the pressure door.
    const stencil=document.createElement('canvas')
    stencil.width=512; stencil.height=180
    const ink=stencil.getContext('2d')!
    ink.fillStyle='#b0c4c9'
    ink.font='bold 42px monospace'
    ink.fillText(name.toUpperCase(),18,65,475)
    ink.fillStyle='#bd935e'
    ink.font='bold 19px monospace'
    ink.fillText('PROJECT ASTRA  /  DECK 01',19,104)
    for(let j=0;j<22;j++){
      ink.beginPath()
      const a=20+j*21
      ink.moveTo(a,125);ink.lineTo(a+11,125);ink.lineTo(a+2,143);ink.lineTo(a-9,143)
      ink.closePath();ink.fill()
    }
    const map=new T.CanvasTexture(stencil)
    map.colorSpace=T.SRGBColorSpace
    const marking=new T.Mesh(new T.PlaneGeometry(1.12,.394),
      new T.MeshBasicMaterial({map,transparent:true,opacity:.78,depthWrite:false,
        polygonOffset:true,polygonOffsetFactor:-2}))
    const floorMark=new T.Group()
    floorMark.position.set(x+(side?Math.sign(x)*1.03:1.75),.048,z+(side?1.82:-1.03))
    floorMark.rotation.y=side?Math.sign(x)*Math.PI/2:0
    marking.rotation.x=-Math.PI/2
    floorMark.add(marking);root.add(floorMark)
    const angle = side ? Math.PI / 2 : 0
    for (const s of [-1, 1]) {
      box(
        x + (side ? 0 : s * 1.32),
        1.9,
        z + (side ? s * 1.32 : 0),
        0.23,
        3.8,
        0.52,
        dark,
        angle,
      )
      box(
        x + (side ? 0 : s * 1.21),
        1.48,
        z + (side ? s * 1.21 : 0),
        0.045,
        2.6,
        0.54,
        cyan,
        angle,
        true,
      )
      const inside = side ? s === Math.sign(x) : s === -1
      panel(
        x + (side ? s * 0.29 : 0),
        3.05,
        z + (side ? 0 : s * 0.29),
        2.51,
        0.45,
        inside ? 'Observation corridor' : name,
        angle + (s < 0 ? Math.PI : 0),
      )
    }
    hazards.push([x, 0.024, z, 2.4, 0.025, 0.24, white, angle])
    box(x, 3.24, z, 2.8, 1.12, 0.54, trim, angle)
  }
  // Laptop keys follow the corner work surface.
  for(let row=0;row<4;row++) for(let col=0;col<12;col++)
    box(-10.835+col*.075,.946,5.76+row*.067,.061,.014,.053,row===3&&col===11?gold:steel)
  box(-10.42,.943,6.109,.29,.007,.152,trim)
  // Mess trays and stacked bowls.
  for (let i = 0; i < 3; i++) {
    box(
      5.1 + i * 0.083,
      0.884 + i * 0.044,
      7.35,
      1.07,
      0.044,
      0.66,
      i === 1 ? gold : steel,
    )
    box(6.93, 0.93, 7.14 + i * 0.3, 0.42, 0.14, 0.26, white)
    box(6.93, 1.005, 7.14 + i * 0.3, 0.32, 0.015, 0.18, trim)
  }
  panel(-2.73, 1.61, 12.28, 0.72, 0.46, 'Cabin / Lux', -Math.PI / 2, gold)



  panel(7.55, 2.15, 5.24, 3, 0.74, 'Mess   +   Fitness', 0, gold)
  panel(-7, 2.38, -4.76, 4, 1, 'NeoAstra system')
  panel(-7, 2.46, -14.76, 3, 0.7, 'Cargo   //   01', 0, gold)
  panel(0, 3.43, -22.73, 5, 0.42, 'Project Astra  —  Survey Vessel 01')

  const shade = document.createElement('canvas')
  shade.width = shade.height = 128
  const cx = shade.getContext('2d')!,
    grad = cx.createRadialGradient(64, 64, 0, 64, 64, 64)
  grad.addColorStop(0, '#000915dd')
  grad.addColorStop(0.52, '#00091588')
  grad.addColorStop(1, '#00091500')
  cx.fillStyle = grad
  cx.fillRect(0, 0, 128, 128)
  const material = new T.MeshBasicMaterial({
    map: new T.CanvasTexture(shade),
    transparent: true,
    depthWrite: false,
  })
  const shadows = new T.InstancedMesh(
    new T.PlaneGeometry(),
    material,
    solids.length,
  )
  const plane = new T.Object3D()
  plane.rotation.x = -Math.PI / 2
  solids.forEach(({ x, z, w, d }, i) => {
    plane.position.set(x, 0.041, z)
    plane.scale.set(w * 1.7 + 0.9, d * 1.7 + 0.9, 1)
    plane.updateMatrix()
    shadows.setMatrixAt(i, plane.matrix)
  })
  root.add(shadows)
  const shadow = new T.Mesh(new T.PlaneGeometry(1.32, 1.05), material)
  shadow.rotation.x = -Math.PI / 2
  shadow.name = 'shadow'
  root.add(shadow)
  // Group by finish so repeated fittings share both geometry and textures.
  const [alloy, rubber, hazard, normal, ao, rough, emission] = maps
  for (const map of [alloy, rubber, hazard]) map.colorSpace = T.SRGBColorSpace
  const metal = (metalness: number, roughness: number, map = alloy) =>
    new T.MeshStandardMaterial({
      map,
      metalness,
      roughness,
      aoMap: ao,
      normalMap: normal,
      normalScale: new T.Vector2(0.38, 0.38),
      roughnessMap: rough,
    })
  function batch(
    list: Piece[],
    geo: T.BufferGeometry,
    material: T.Material,
    tube = false,
    name = '',
  ) {
    const mesh = new T.InstancedMesh(geo, material, list.length),
      o = new T.Object3D()
    list.forEach(([x, y, z, w, h, d, c, a], i) => {
      o.position.set(x, y, z)
      o.scale.set(w, h, d)
      o.rotation.set(tube ? Math.PI / 2 : 0, a, 0)
      o.updateMatrix()
      mesh.setMatrixAt(i, o.matrix)
      mesh.setColorAt(i, new T.Color(c))
    })
    mesh.name = name
    mesh.receiveShadow = true
    mesh.castShadow = false
    root.add(mesh)
  }
  batch(bevels, new RoundedBoxGeometry(1, 1, 1, 1, 0.033), metal(0.32, 0.68))
  batch(bolts, new T.IcosahedronGeometry(1, 0), metal(0.85, 0.39))
  batch(mats, new T.BoxGeometry(), metal(0.015, 1, rubber))
  batch(hazards, new T.BoxGeometry(), metal(0.21, 0.67, hazard))
  batch(parts, new T.BoxGeometry(), metal(0.34, 0.65))
  const crewCeiling = lights.filter(([x,y,z]) => y > 3.5 && x > -11.5 && x < -2.5 && z > 5 && z < 15)
  const otherLights = lights.filter(([x,y,z]) => !(y > 3.5 && x > -11.5 && x < -2.5 && z > 5 && z < 15))
  const luminous = () => new T.MeshStandardMaterial({
    emissive: '#acffff', emissiveIntensity: 1.9, emissiveMap: emission,
  })
  batch(otherLights, new T.BoxGeometry(), luminous(), false, 'shipLights')
  batch(crewCeiling, new T.BoxGeometry(), luminous(), false, 'crewCeiling')
  batch(pipes, new T.CylinderGeometry(1, 1, 1, 10), metal(0.82, 0.42), true)
  // Chamfered armor plates share one extruded geometry across the ship.
  const outline=new T.Shape()
  const corners=[[-.5,-.43],[-.44,-.5],[.44,-.5],[.5,-.43],[.5,.43],[.44,.5],[-.44,.5],[-.5,.43]]
  corners.forEach(([x,y],i)=>i?outline.lineTo(x,y):outline.moveTo(x,y))
  outline.closePath()
  const plateGeo=new T.ExtrudeGeometry(outline,{depth:.034,bevelEnabled:true,bevelThickness:.008,bevelSize:.008,bevelSegments:1,steps:1})
  const plates=new T.InstancedMesh(plateGeo,metal(.38,.71),armor.length)
  const plateTransform=new T.Object3D()
  armor.forEach(([x,y,z,w,h,angle,c],i)=>{
    plateTransform.position.set(x,y,z)
    plateTransform.rotation.set(0,angle,0)
    plateTransform.scale.set(w,h,1)
    plateTransform.updateMatrix()
    plates.setMatrixAt(i,plateTransform.matrix)
    plates.setColorAt(i,new T.Color(c))
  })
  plates.receiveShadow=true
  root.add(plates)
  const struts=new T.InstancedMesh(new T.CylinderGeometry(1,1,1,8),metal(.42,.62),braces.length)
  const fitting=new T.Object3D(), axis=new T.Vector3(0,1,0), direction=new T.Vector3()
  braces.forEach(([a,b],i)=>{
    direction.subVectors(b,a)
    fitting.position.copy(a).addScaledVector(direction,.5)
    fitting.scale.set(.087,direction.length(),.087)
    fitting.quaternion.setFromUnitVectors(axis,direction.normalize())
    fitting.updateMatrix()
    struts.setMatrixAt(i,fitting.matrix)
    struts.setColorAt(i,new T.Color('#738b96'))
  })
  struts.receiveShadow=true
  root.add(struts)
  return root
}
export function dispose(root: T.Object3D) {
  root.traverse((m) => {
    if (m instanceof T.Mesh) {
      m.geometry.dispose()
      for (const value of Object.values(m.material))
        if (value instanceof T.Texture) value.dispose()
      m.material.dispose()
      if (m instanceof T.InstancedMesh) m.dispose()
    }
  })
}











