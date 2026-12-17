import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { game, useGame } from '../model'
import { FlightParticles } from './FlightParticles'
import {
  atmosphereFragment,
  cloudFragment,
  planetFragment,
  starsFragment,
  starsVertex,
  sunFragment,
  haloFragment,
} from './shaders/planet'

export const SUN_DIRECTION = new THREE.Vector3(-.65,.25,-.72).normalize()
const PLANET_DIRECTION = new THREE.Vector3(.08,-.13,-1).normalize()
const MOON_DIRECTION = new THREE.Vector3(1,.08,.12).normalize()
const up = new THREE.Vector3(0, 1, 0)

function seeded(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}
function galaxyCanvas(size: number) {
  const c = document.createElement('canvas')
  c.width = size * 2
  c.height = size
  const ctx = c.getContext('2d')!,
    w = c.width,
    h = c.height
  const base = ctx.createLinearGradient(0, 0, 0, h)
  base.addColorStop(0, '#020611')
  base.addColorStop(0.5, '#050918')
  base.addColorStop(1, '#020611')
  ctx.fillStyle = base
  ctx.fillRect(0, 0, w, h)
  const cloud = (
    x: number,
    y: number,
    rx: number,
    ry: number,
    color: string,
    blur: number,
  ) => {
    ctx.save()
    ctx.filter = 'blur(' + blur + 'px)'
    const g = ctx.createRadialGradient(x, y, 1, x, y, rx)
    g.addColorStop(0, color)
    g.addColorStop(0.44, color)
    g.addColorStop(1, 'transparent')
    ctx.fillStyle = g
    ctx.fillRect(x - rx, y - ry, rx * 2, ry * 2)
    ctx.restore()
  }
  for (let i = 0; i < 22; i++) {
    const x = (i * w) / 22
    const y = h * (0.5 + 0.13 * Math.sin(i * 0.38))
    cloud(
      x,
      y,
      w * 0.105,
      h * 0.12,
      i % 4 === 0 ? 'rgba(72,90,185,.16)' : 'rgba(151,117,187,.13)',
      h * 0.035,
    )
    cloud(x, y, w * 0.083, h * 0.062, 'rgba(227,179,131,.13)', h * 0.023)
  }
  const band = ctx.createLinearGradient(0, h * 0.23, 0, h * 0.75)
  band.addColorStop(0, 'rgba(15,22,54,0)')
  band.addColorStop(0.34, 'rgba(114,127,180,.10)')
  band.addColorStop(0.5, 'rgba(202,190,183,.19)')
  band.addColorStop(0.69, 'rgba(97,107,163,.09)')
  band.addColorStop(1, 'rgba(10,17,43,0)')
  ctx.save()
  ctx.globalCompositeOperation = 'screen'
  ctx.fillStyle = band
  ctx.beginPath()
  ctx.moveTo(0, h * 0.36)
  for (let x = 0; x <= w; x += w / 32)
    ctx.lineTo(x, h * (0.36 + 0.16 * Math.sin((x / w) * 6.28 + 0.3)))
  for (let x = w; x >= 0; x -= w / 32)
    ctx.lineTo(x, h * (0.59 + 0.16 * Math.sin((x / w) * 6.28 + 0.3)))
  ctx.closePath()
  ctx.fill()
  ctx.restore()
  // Irregular brown dust lanes split the bright galactic band.
  ctx.save()
  ctx.globalCompositeOperation = 'multiply'
  ctx.strokeStyle = 'rgba(4,8,21,.55)'
  ctx.lineCap = 'round'
  ctx.lineWidth = h * 0.018
  for (let i = 0; i < 9; i++) {
    ctx.beginPath()
    ctx.moveTo(-20, h * (0.43 + i * 0.009))
    ctx.bezierCurveTo(
      w * 0.3,
      h * (0.36 + i * 0.012),
      w * 0.61,
      h * (0.63 - i * 0.018),
      w + 20,
      h * (0.45 + i * 0.008),
    )
    ctx.stroke()
  }
  ctx.restore()
  cloud(
    w * 0.61,
    h * 0.51,
    w * 0.12,
    h * 0.11,
    'rgba(255,190,120,.18)',
    h * 0.04,
  )
  cloud(
    w * 0.22,
    h * 0.69,
    w * 0.11,
    h * 0.09,
    'rgba(65,104,241,.13)',
    h * 0.045,
  )
  cloud(
    w * 0.84,
    h * 0.32,
    w * 0.075,
    h * 0.08,
    'rgba(137,68,211,.12)',
    h * 0.04,
  )
  const rand = seeded(2187)
  for (let i = 0; i < Math.round(size * 4); i++) {
    const x = rand() * w,
      y =
        h *
        (0.5 + 0.16 * Math.sin((x / w) * 6.28 + 0.3) + (rand() - 0.5) * 0.29)
    const r = 0.25 + rand() * 1.1
    ctx.fillStyle =
      rand() > 0.83 ? 'rgba(255,220,177,.15)' : 'rgba(190,199,255,.075)'
    ctx.fillRect(x, y, r, r)
  }
  const map = new THREE.CanvasTexture(c)
  map.colorSpace = THREE.SRGBColorSpace
  map.generateMipmaps = true
  map.minFilter = THREE.LinearMipmapLinearFilter
  return map
}
function starGeometry(count: number) {
  const rand = seeded(8472187),
    pos = new Float32Array(count * 3),
    color = new Float32Array(count * 3),
    phase = new Float32Array(count),
    mag = new Float32Array(count),
    seed = new Float32Array(count)
  const normal = () => {
    const a = Math.max(0.0001, rand()),
      b = rand()
    return Math.sqrt(-2 * Math.log(a)) * Math.cos(2 * Math.PI * b)
  }
  const mix = (a: number, b: number, t: number) => a + (b - a) * t
  for (let i = 0; i < count; i++) {
    const lon = rand() * Math.PI * 2,
      lat =
        rand() < 0.73
          ? Math.max(-0.48, Math.min(0.48, normal() * 0.135))
          : Math.asin(rand() * 2 - 1)
    const r = 14800,
      cos = Math.cos(lat)
    pos.set(
      [r * cos * Math.sin(lon), r * Math.sin(lat), r * cos * Math.cos(lon)],
      i * 3,
    )
    const t = Math.pow(rand(), 1.35),
      warm = rand() > 0.89
    const c = warm
      ? [1, mix(0.34, 0.77, t), mix(0.15, 0.57, t)]
      : [mix(1, 0.62, t), mix(0.91, 0.76, t), mix(0.79, 1, t)]
    color.set(c, i * 3)
    const bright = rand() > 0.99
    mag[i] = bright ? 2.1 + rand() * 1.5 : 0.53 + Math.pow(rand(), 2) * 0.73
    phase[i] = rand() * Math.PI * 2
    seed[i] = rand()
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  geo.setAttribute('color', new THREE.BufferAttribute(color, 3))
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1))
  geo.setAttribute('aMagnitude', new THREE.BufferAttribute(mag, 1))
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1))
  return geo
}
export function SpaceEnvironment() {
  const { camera } = useThree(),
    quality = useGame((s) => s.config.quality),
    reduced = useGame((s) => s.config.reduced),
    mode = useGame((s) => s.mode),
    room = useGame((s) => s.room)
  const low = quality === 'Low',
    high = quality === 'High',
    starCount = low ? 4000 : high ? 12000 : 8000,
    segments = low ? 48 : high ? 128 : 64,
    skySize = low ? 512 : high ? 2048 : 1024
  const sceneRef = useRef<THREE.Group>(null!),
    planetRef = useRef<THREE.Group>(null!),
    cloudRef = useRef<THREE.Mesh>(null!),
    sunRef = useRef<THREE.Mesh>(null!),
    haloRef = useRef<THREE.Mesh>(null!)
  const [galaxy,setGalaxy] = useState<THREE.DataTexture | null>(null)
  useEffect(()=>{
    const worker=new Worker(new URL('./galaxy.worker.ts',import.meta.url),{type:'module'})
    let texture:THREE.DataTexture | undefined
    worker.onmessage=({data:{pixels,w,h}})=>{
      texture=new THREE.DataTexture(pixels,w,h,THREE.RGBAFormat)
      texture.colorSpace=THREE.SRGBColorSpace
      texture.wrapS=THREE.RepeatWrapping
      texture.magFilter=THREE.LinearFilter
      texture.minFilter=THREE.LinearMipMapLinearFilter
      texture.generateMipmaps=true
      texture.needsUpdate=true
      setGalaxy(texture)
      worker.terminate()
    }
    worker.postMessage([skySize*2,skySize])
    return ()=>{worker.terminate();texture?.dispose()}
  },[skySize])
  const fallback=useMemo(()=>galaxyCanvas(256),[])
  const stars = useMemo(() => starGeometry(starCount), [starCount])
  const uniformSet = useMemo(
    () => ({
      sun: { value: SUN_DIRECTION.clone() },
      time: { value: 0 },
      seed: { value: 2.17 },
      motion: { value: 1 },
    }),
    [],
  )
  const planetMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uSun: uniformSet.sun,
          uTime: uniformSet.time,
          uSeed: uniformSet.seed,
        },
        vertexShader: `varying vec3 vNormal;varying vec3 vPosition;varying vec3 vView;void main(){vPosition=position;vec4 world=modelMatrix*vec4(position,1.);vNormal=normalize(mat3(modelMatrix)*normal);vView=cameraPosition-world.xyz;gl_Position=projectionMatrix*viewMatrix*world;}`,
        fragmentShader: planetFragment,
        defines: low ? {} : { CLOUDS_ON: 1 },
        depthWrite: true,
        fog: false,
      }),
    [uniformSet, low],
  )
  const cloudMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: { uSun: uniformSet.sun, uTime: uniformSet.time },
        vertexShader: `varying vec3 vNormal;varying vec3 vPosition;varying vec3 vView;void main(){vPosition=position;vec4 world=modelMatrix*vec4(position,1.);vNormal=normalize(mat3(modelMatrix)*normal);vView=cameraPosition-world.xyz;gl_Position=projectionMatrix*viewMatrix*world;}`,
        fragmentShader: cloudFragment,
        transparent: true,
        depthWrite: false,
        side: THREE.FrontSide,
        fog: false,
      }),
    [uniformSet],
  )
  const atmMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: { uSun: uniformSet.sun },
        vertexShader: `varying vec3 vNormal;varying vec3 vView;void main(){vec4 world=modelMatrix*vec4(position,1.);vNormal=normalize(mat3(modelMatrix)*normal);vView=cameraPosition-world.xyz;gl_Position=projectionMatrix*viewMatrix*world;}`,
        fragmentShader: atmosphereFragment,
        transparent: true,
        depthWrite: false,
        side: THREE.BackSide,
        blending: THREE.AdditiveBlending,
        fog: false,
        toneMapped: false,
      }),
    [uniformSet],
  )
  const starsMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: { uTime: uniformSet.time, uMotion: uniformSet.motion },
        vertexShader: starsVertex,
        fragmentShader: starsFragment,
        transparent: true,
        depthWrite: false,
        vertexColors: true,
        blending: THREE.AdditiveBlending,
        fog: false,
        toneMapped: false,
      }),
    [uniformSet],
  )
  const sunMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: `varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader: sunFragment,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      }),
    [],
  )
  const haloMat=useMemo(()=>new THREE.ShaderMaterial({
    vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:haloFragment,transparent:true,depthWrite:false,
    blending:THREE.AdditiveBlending,toneMapped:false
  }),[])
  const sphere = useMemo(
    () => new THREE.SphereGeometry(1, segments, Math.round(segments * 0.75)),
    [segments],
  )
  const cloudSphere = useMemo(
    () =>
      new THREE.SphereGeometry(
        1,
        Math.round(segments * 0.7),
        Math.round(segments * 0.52),
      ),
    [segments],
  )
  const atmosphere = useMemo(
    () =>
      new THREE.SphereGeometry(
        1,
        Math.round(segments * 0.7),
        Math.round(segments * 0.52),
      ),
    [segments],
  )
  const skySphere = useMemo(() => new THREE.SphereGeometry(1, 64, 40), [])
  const skyMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: galaxy ?? fallback,
        toneMapped: false,
        side: THREE.BackSide,
        depthWrite: false,
        depthTest: true,
        fog: false,
      }),
    [galaxy,fallback],
  )
  useEffect(()=>()=>fallback.dispose(),[fallback])
  useEffect(()=>()=>stars.dispose(),[stars])
  useEffect(()=>()=>planetMat.dispose(),[planetMat])
  useEffect(()=>()=>cloudMat.dispose(),[cloudMat])
  useEffect(()=>()=>atmMat.dispose(),[atmMat])
  useEffect(()=>()=>starsMat.dispose(),[starsMat])
  useEffect(()=>()=>sunMat.dispose(),[sunMat])
  useEffect(()=>()=>haloMat.dispose(),[haloMat])
  useEffect(()=>()=>sphere.dispose(),[sphere])
  useEffect(()=>()=>skySphere.dispose(),[skySphere])
  useEffect(()=>()=>skyMat.dispose(),[skyMat])
  useEffect(()=>()=>cloudSphere.dispose(),[cloudSphere])
  useEffect(()=>()=>atmosphere.dispose(),[atmosphere])
  const direction = useMemo(() => new THREE.Vector3(), []),
    localDirection = useMemo(() => new THREE.Vector3(), []),
    right = useMemo(() => new THREE.Vector3(), []),
    localSun = useMemo(() => new THREE.Vector3(), []),
    sunAt = useMemo(() => new THREE.Vector3(), []),
    inv = useMemo(() => new THREE.Quaternion(), []),
    moonDirection=useMemo(()=>new THREE.Vector3(),[]),
    moonRef=useRef<THREE.Mesh>(null!)
  useFrame((_, dt) => {
    const active = !document.hidden && (mode === 'play' || mode === 'laptop')
    if (!active) return
    // Celestial directions are world-fixed, independent of the player's room.
    uniformSet.sun.value.copy(SUN_DIRECTION)
    uniformSet.time.value = reduced ? 0 : game.time
    uniformSet.motion.value = reduced ? 0 : 1
    sceneRef.current.position.copy(camera.position)
    sceneRef.current.rotation.y = (reduced ? 0 : game.time * 0.00015) - game.p.heading
    inv.copy(sceneRef.current.quaternion).invert()
    localDirection.copy(PLANET_DIRECTION).applyAxisAngle(up, -game.p.heading).applyQuaternion(inv)
    localSun.copy(SUN_DIRECTION).applyAxisAngle(up, -game.p.heading).applyQuaternion(inv)
    planetRef.current.position.copy(localDirection).multiplyScalar(12500 - 1800 * (1 - Math.exp(-game.p.travel * .0008)))
    moonDirection.copy(MOON_DIRECTION).applyAxisAngle(up, -game.p.heading).applyQuaternion(inv).multiplyScalar(13000)
    moonRef.current.position.copy(moonDirection)
    planetRef.current.rotation.set(
      0.27,
      reduced ? 0 : game.time * 0.00065,
      0.13,
    )
    if (cloudRef.current)
      cloudRef.current.rotation.set(
        0.27,
        reduced ? 0 : game.time * 0.00091,
        0.13,
      )
    sunAt.copy(localSun).multiplyScalar(15200)
    sunRef.current.position.copy(sunAt)
    sunRef.current.quaternion.copy(inv).multiply(camera.quaternion)
    haloRef.current.position.copy(sunAt).addScaledVector(localSun, -90)
    haloRef.current.quaternion.copy(sunRef.current.quaternion)
  })
  return (
    <group>
    <FlightParticles count={low ? 500 : high ? 2200 : 1200} reduced={reduced}/>
    <group ref={sceneRef} renderOrder={-1000}>
      <mesh
        scale={14900}
        renderOrder={-1000}
        frustumCulled={false}
        geometry={skySphere}
        material={skyMat}
      />
      <points
        geometry={stars}
        material={starsMat}
        renderOrder={-999}
        frustumCulled={false}
      />
      <group ref={planetRef} renderOrder={-998}>
        <mesh
          geometry={sphere}
          material={planetMat}
          scale={4000}
          renderOrder={-998}
        />
        {!low && (
          <mesh
            ref={cloudRef}
            geometry={cloudSphere}
            material={cloudMat}
            scale={4045}
            renderOrder={-997}
          />
        )}
        <mesh
          geometry={atmosphere}
          material={atmMat}
          scale={4100}
          renderOrder={-996}
        />
      </group>
      <mesh ref={moonRef} geometry={sphere} scale={930} renderOrder={-995}>
        <shaderMaterial
          uniforms={{uSun:uniformSet.sun}}
          vertexShader={`varying vec3 n;varying vec3 p;void main(){p=normal; n=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`}
          fragmentShader={`
            varying vec3 n; varying vec3 p; uniform vec3 uSun;
            float hash(vec3 p){return fract(sin(dot(p,vec3(27.1,113.5,57.3)))*43758.54);}
            float noise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
              float x00=mix(hash(i),hash(i+vec3(1,0,0)),f.x);
              float x10=mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x);
              float x01=mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x);
              float x11=mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x);
              return mix(mix(x00,x10,f.y),mix(x01,x11,f.y),f.z);}
            void main(){float t=noise(p*12.)*.5+noise(p*39.)*.3+noise(p*127.)*.2;
              float craters=smoothstep(.64,.83,noise(p*35.));
              float light=max(dot(normalize(n),uSun),0.);
              vec3 rock=mix(vec3(.14,.18,.22),vec3(.52,.55,.57),t)*(1.-craters*.5);
              gl_FragColor=vec4(rock*(.025+light*.85),1.);
              #include <tonemapping_fragment>
              #include <colorspace_fragment>
            }`}
        />
      </mesh>
      <mesh
        ref={sunRef}
        scale={190}
        material={sunMat}
        renderOrder={-995}
        frustumCulled={false}
      >
        <planeGeometry args={[1, 1]} />
      </mesh>
      <mesh
        ref={haloRef}
        scale={1200}
        material={haloMat}
        renderOrder={-994}
        frustumCulled={false}
      >
        <planeGeometry args={[1, 1]} />
      </mesh>
    </group>
    </group>
  )
}
