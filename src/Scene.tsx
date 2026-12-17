import { useRef, useMemo, useEffect } from 'react'
import * as T from 'three'
import { Lighting } from './Lighting'
import { CockpitDetails } from './CockpitDetails'
import { FlightHull } from './FlightHull'
import { assetUrl } from './assets'
import { RemoteCrew } from './RemoteCrew'
import { ReactorBanks } from './ReactorBanks'
import { cameraRig } from './camera'
import { prepareModel, animateSuit } from './astronaut'
import { SpaceEnvironment } from './render/SpaceEnvironment'
import { Edges, useGLTF, useTexture } from '@react-three/drei'
import { useFrame, useLoader } from '@react-three/fiber'
import { RoundedBox } from '@react-three/drei'
import { ship, dispose } from './ship'
import { batchStatic } from './batch'
import { Wardrobe, RetroRadio, SidearmProp } from './CrewRoom'
import { game as g, advance, built, blockers, overlaps, useGame } from './model'
import { doors, props, type Id } from './layout'
const white = '#dce7ef',
  ink = '#192b40',
  mint = '#62fff4',
  gold = '#ff883a',
  pi = Math.PI
type Vec = [number, number, number]
function B({
  p,
  s,
  c = ink,
  l = false,
}: {
  p: Vec
  s: Vec
  c?: string
  l?: boolean
}) {
  return (
    <RoundedBox
      position={p}
      args={s}
      radius={Math.min(0.027, Math.min(...s) * 0.22)}
      smoothness={1}
      castShadow={!l}
      receiveShadow
    >
      {l ? (
        <meshBasicMaterial color={c} />
      ) : (
        <meshStandardMaterial metalness={0.28} roughness={0.54} color={c} />
      )}
    </RoundedBox>
  )
}
function Ring({ r, c = mint }: { r: number; c?: string }) {
  return (
    <mesh rotation-x={pi / 2}>
      <torusGeometry args={[r, 0.012, 6, 80]} />
      <meshBasicMaterial color={c} />
    </mesh>
  )
}
function Mug() {
  return (
    <group>
      <mesh position-y={0.14}>
        <cylinderGeometry args={[0.119, 0.11, 0.26, 24]} />
        <meshStandardMaterial color={gold} />
      </mesh>
      <mesh position-y={0.271}>
        <cylinderGeometry args={[0.102, 0.1, 0.005]} />
        <meshBasicMaterial color="#321a14" />
      </mesh>
      <mesh position={[0.122, 0.15, 0]}>
        <torusGeometry args={[0.07, 0.018]} />
        <meshStandardMaterial color={gold} />
      </mesh>
    </group>
  )
}
function SpinnerModel() {
  const asset = useGLTF(assetUrl('assets/spinner.glb'), false, false)
  const model = useMemo(() => batchStatic(asset.scene), [asset])
  return <group scale={.42}>
    <primitive object={model} position-y={0.025}/>
    {[0,1,2].map(i=><group key={i} rotation-y={i*pi*2/3}>
      <mesh position={[.286,-.041,0]} rotation-x={pi/2}>
        <torusGeometry args={[.063,.009,8,24]}/><meshStandardMaterial color="#477c80" metalness={.55} roughness={.4}/>
      </mesh>
      <mesh position={[.286,.068,0]} rotation-x={pi/2}>
        <torusGeometry args={[.063,.009,8,24]}/>
        <meshStandardMaterial color="#477c80" metalness={.55} roughness={.4}/>
      </mesh>
    </group>)}
    <mesh position-y={0.084}>
      <cylinderGeometry args={[.043,.043,.014,32]}/>
      <meshStandardMaterial color="#e39a53" metalness={.75} roughness={.25}/>
    </mesh>
  </group>
}
function HandheldModel() {
  const asset = useGLTF(assetUrl('assets/nitendo.glb'), false, false)
  const model = useMemo(() => batchStatic(asset.scene), [asset])
  return <primitive object={model}/>
}
function ObservationPane() {
  return <group position={[-7,3.45,14.82]} rotation-y={pi}>
    <group name="windowPivot">
      <B p={[0,-1.06,.015]} s={[4.82,2.10,.035]} c="#657782"/>
      <B p={[0,-2.10,.035]} s={[4.8,.035,.055]} c="#a0afb4"/>
    </group>
    <B p={[0,.02,0]} s={[5.1,.13,.2]} c="#445c6a"/>
  </group>
}
function LaptopScreen() {
  const map=useMemo(()=>{
    const c=document.createElement('canvas');c.width=512;c.height=300
    const g=c.getContext('2d')!;g.fillStyle='#102b39';g.fillRect(0,0,512,300)
    g.fillStyle='#76d8c7';g.font='bold 24px monospace';g.fillText('PROJECT ASTRA',20,36)
    g.font='15px monospace';g.fillText('CREW TERMINAL / ONLINE',20,63)
    g.strokeStyle='#427888';g.strokeRect(20,82,472,195)
    for(let i=0;i<6;i++){g.fillStyle=i===0?'#88dfcf':'#507d87';g.fillRect(37,101+i*25,110+(i*47)%230,5)}
    const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t
  },[])
  useEffect(()=>()=>map.dispose(),[map])
  return <mesh position={[-10.42,1.24,5.69]}><planeGeometry args={[.945,.566]}/><meshBasicMaterial map={map}/></mesh>
}
function Doodles() {
  const maps=useMemo(()=>[0,1].map(version=>{
    const canvas=document.createElement('canvas');canvas.width=768;canvas.height=460
    const c=canvas.getContext('2d')!
    c.fillStyle='#253f48';c.fillRect(0,0,768,460)
    c.strokeStyle='#38545b';c.lineWidth=1
    for(let x=0;x<768;x+=24){c.beginPath();c.moveTo(x,0);c.lineTo(x,460);c.stroke()}
    for(let y=0;y<460;y+=24){c.beginPath();c.moveTo(0,y);c.lineTo(768,y);c.stroke()}
    c.fillStyle='#b5e7dc';c.font='bold 19px monospace';c.fillText('CREW BOARD / DECK 01',24,32)
    const notes=[
      {x:25,y:55,w:228,h:184,a:-.035,col:'#e9d6a1',title:'Night watch',lines:['Mira  20:00','Sana  00:00','Ivo   04:00']},
      {x:279,y:65,w:207,h:183,a:.045,col:'#b4d8c7',title:'Coffee club',lines:['Dark roast today','Bring your mug','- Jae']},
      {x:513,y:53,w:225,h:199,a:-.025,col:'#e0c1a8',title:'Orbit sketch',lines:['Eldoria / pass 04']},
      {x:75,y:274,w:281,h:150,a:.026,col:'#c4c8e0',title:'Gym playlist',lines:['NeoAstra FM','Quiet mix / track 02']},
      {x:402,y:285,w:296,h:135,a:-.025,col:'#e1d7b7',title:version?'New sketch':'Crew message',lines:version?['Map updated','See navigation']:['Earth photo arrived!','Frame it above the desk.']}
    ]
    for(const n of notes){
      c.save();c.translate(n.x+n.w/2,n.y+n.h/2);c.rotate(n.a);c.translate(-n.w/2,-n.h/2)
      c.shadowColor='#07121c99';c.shadowBlur=9;c.shadowOffsetY=4
      c.fillStyle=n.col;c.fillRect(0,0,n.w,n.h);c.shadowBlur=0;c.shadowOffsetY=0
      c.fillStyle='#263945';c.font='italic bold 23px cursive';c.fillText(n.title,13,34)
      c.font='16px monospace';n.lines.forEach((l,i)=>c.fillText(l,13,63+i*25))
      if(n.title==='Orbit sketch'){c.strokeStyle='#476276';c.lineWidth=3;c.beginPath();c.arc(113,127,27,0,Math.PI*2);c.ellipse(113,127,65,12,-.3,0,Math.PI*2);c.stroke()}
      c.fillStyle='#ad6748';c.beginPath();c.arc(n.w/2,8,5,0,Math.PI*2);c.fill();c.restore()
    }
    const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;return t
  }),[])
  useEffect(()=>()=>maps.forEach(t=>t.dispose()),[maps])
  return <group position={[-4.4,1.88,14.81]} rotation-y={pi}>
    <B p={[0,0,-.027]} s={[2.33,1.43,.07]} c="#53636d"/>
    {maps.map((map,i)=><mesh key={i} name={'board'+i}>
      <planeGeometry args={[2.25,1.32]}/><meshBasicMaterial map={map}/>
    </mesh>)}
  </group>
}
function Globe({
  radius,
  star = false,
  color = mint,
}: {
  radius: number
  star?: boolean
  color?: string
}) {
  const uniforms = useMemo(
    () => ({
      tint: { value: new T.Color(color) },
      solar: { value: star ? 1 : 0 },
    }),
    [color, star],
  )
  return (
    <mesh>
      <sphereGeometry args={[radius, 48, 32]} />
      <shaderMaterial
        uniforms={uniforms}
        vertexShader={`
 varying vec3 N;varying vec3 point;varying vec3 eye;
 void main(){
 N=normalize(normalMatrix*normal);point=normal;
 vec4 view=modelViewMatrix*vec4(position,1.);
 eye=-view.xyz;
 gl_Position=projectionMatrix*view;
 }`}
        fragmentShader={`
 uniform vec3 tint;uniform float solar;
 varying vec3 N;varying vec3 point;varying vec3 eye;
 void main(){
 vec3 n=normalize(N),p=normalize(point);
 float f=max(0.,dot(n,normalize(eye)));
 float rim=pow(1.-f,2.1);
 float light=max(0.,dot(n,normalize(vec3(-.75,.36,.42))));
 float grain=.5+.5*sin(21.*p.x+5.*cos(9.*p.z)+sin(p.y*43.))*sin(15.*p.y+4.*cos(14.*p.x)+p.z*3.);
 float scan=.83+.17*cos(109.*p.y);
 vec3 world=tint*(.09+light*(.47+grain*1.08)*scan+2.6*rim)+vec3(.06,.14,.18)*rim;
 vec3 sun=vec3(2.6,.47,.052)*(.58+grain*.86)+vec3(1.4,1.6,.86)*pow(f,3.);
 gl_FragColor=vec4(mix(world,sun,solar),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`}
      />
    </mesh>
  )
}
function MissionPhoto() {
  const map=useTexture(assetUrl('assets/neoastra-mission.png'))
  map.colorSpace=T.SRGBColorSpace
  return <group position={[-9.1,2.2,5.2]}>
    <B p={[0,0,0]} s={[2.56,1.49,.07]} c="#4b555b"/>
    <mesh position={[0,0,.04]}><planeGeometry args={[2.44,1.3725]}/><meshBasicMaterial map={map} toneMapped={false}/></mesh>
  </group>
}
function CrewBed() {
  const cyan=useMemo(()=>new T.MeshStandardMaterial({
    color:'#16434c',emissive:'#36dfee',emissiveIntensity:1.5,roughness:.35
  }),[])
  const glow=useRef<T.PointLight>(null!)
  useFrame(()=>{
    const on=(useGame.getState().config.shipLight ?? 'Normal')==='Normal' && ((g.p.lights ?? 7)===0 || !!(g.p.lights & 2))
    cyan.emissiveIntensity=on?1.5:0
    if(glow.current) glow.current.intensity=on?2.5:0
  })
  useEffect(()=>()=>cyan.dispose(),[cyan])
  const cloth=useMemo(()=>{
    const geo=new T.PlaneGeometry(1.82,2.78,64,96)
    geo.rotateX(-Math.PI/2)
    const p=geo.getAttribute('position')
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),z=p.getZ(i)
      const edge=Math.pow(Math.abs(x)/.91,16)
      const quilt=Math.pow(Math.sin((x+z)*Math.PI/.39)*Math.sin((x-z)*Math.PI/.39),2)
      p.setY(i,.016*quilt+.006*Math.sin(8*z+3*x)-edge*.17)
    }
    geo.computeVertexNormals();return geo
  },[])
  const fabric=useMemo(()=>{
    const c=document.createElement('canvas');c.width=c.height=512
    const ctx=c.getContext('2d')!
    ctx.fillStyle='#597e86';ctx.fillRect(0,0,512,512)
    for(let i=0;i<512;i+=3){
      ctx.fillStyle=i%2?'#c4d8d215':'#142e3a20'
      ctx.fillRect(i,0,1,512);ctx.fillRect(0,i,512,1)
    }
    ctx.strokeStyle='#a9c0bb80';ctx.lineWidth=2
    for(let i=-512;i<=1024;i+=64){
      ctx.beginPath();ctx.moveTo(i,0);ctx.lineTo(i+512,512);ctx.stroke()
      ctx.beginPath();ctx.moveTo(i,0);ctx.lineTo(i-512,512);ctx.stroke()
    }
    const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace
    t.anisotropy=4;return t
  },[])
  useEffect(()=>()=>{cloth.dispose();fabric.dispose()},[cloth,fabric])
  return <group position={[-9.4,0,11.6]} rotation-y={pi/2}>
    <RoundedBox position={[0,.27,0]} args={[1.85,.43,3.98]} radius={.09} smoothness={3}>
      <meshStandardMaterial color="#384a56" metalness={.45} roughness={.55}/>
    </RoundedBox>
    <B p={[0,.51,0]} s={[1.87,.12,4]} c="#71838c"/>
    <RoundedBox position={[0,.65,0]} args={[1.78,.19,3.85]} radius={.075} smoothness={3}>
      <meshStandardMaterial color="#c4cfcc" roughness={.94}/>
    </RoundedBox>
    <RoundedBox position={[0,1.02,-1.93]} args={[1.87,.91,.16]} radius={.065} smoothness={3}>
      <meshStandardMaterial color="#465e6b" metalness={.35} roughness={.52}/>
    </RoundedBox>
    {[-.56,0,.56].map(x=><RoundedBox key={x} position={[x,1.10,-1.824]} args={[.53,.54,.075]} radius={.035} smoothness={3}>
      <meshStandardMaterial color="#607782" roughness={.8}/>
    </RoundedBox>)}
    <RoundedBox position={[0,.80,-1.47]} args={[1.38,.24,.67]} radius={.115} smoothness={5}>
      <meshStandardMaterial color="#d5d8ca" roughness={1}/>
    </RoundedBox>
    <mesh position={[0,.79,.49]} geometry={cloth} receiveShadow castShadow>
      <meshStandardMaterial map={fabric} roughness={.96} side={T.DoubleSide}/>
    </mesh>
    <RoundedBox position={[0,.81,-.79]} args={[1.72,.085,.21]} radius={.04} smoothness={3}>
      <meshStandardMaterial color="#76969a" roughness={.96}/>
    </RoundedBox>
    {[-1,1].map(s=><B key={s} p={[s*.92,.4,0]} s={[.035,.045,3.65]} c="#84969d"/>)}
    {[-1,1].map(side=><mesh key={side} position={[side*.88,.16,0]} material={cyan}>
      <boxGeometry args={[.025,.025,3.42]}/>
    </mesh>)}
    <pointLight ref={glow} position={[0,.14,0]} color="#43deed" distance={2.5} intensity={0}/>
    <B p={[-1.35,.4,-1.4]} s={[.72,.74,.76]} c="#526673"/>
    <B p={[-1.35,.79,-1.4]} s={[.78,.07,.82]} c="#819299"/>
    <B p={[-1.35,.53,-.995]} s={[.27,.035,.055]} c="#b4a388"/>
  </group>
}
function CrewFurnishings() {
  const fabric=useMemo(()=>{
    const c=document.createElement('canvas');c.width=c.height=128
    const ctx=c.getContext('2d')!;ctx.fillStyle='#9b6656';ctx.fillRect(0,0,128,128)
    for(let i=0;i<128;i++){
      ctx.fillStyle=i%2?'#d49c8244':'#60483d55';ctx.fillRect(i,0,1,128)
      ctx.fillStyle=i%2?'#e5ae8a33':'#63413955';ctx.fillRect(0,i,128,1)
    }
    const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace
    t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(14,16);return t
  },[])
  useEffect(()=>()=>fabric.dispose(),[fabric])
  return <mesh position={[-7.9,.023,11.6]} rotation-x={-pi/2} receiveShadow>
    <planeGeometry args={[3.05,2.1]}/><meshStandardMaterial map={fabric} roughness={1}/>
  </mesh>
}
function Objects() {
  const dust = useMemo(
    () => Float32Array.from({ length: 1200 }, () => Math.random() * 3 - 1.5),
    [],
  )
  return (
    <>
      
      <B p={[-10.42, 0.91, 5.93]} s={[1.02, 0.057, 0.64]} />
      <B p={[-10.42, 1.24, 5.64]} s={[1.02, 0.66, 0.06]} />
      <LaptopScreen/>
      <MissionPhoto/>
      <CrewBed/>
      <CrewFurnishings/>
      <Wardrobe x={-11} id={0}/>
      <Wardrobe x={-11} id={1}/>
      
      <RetroRadio/>
      <ObservationPane/>
      <group name="pad" position={[-8.8,0.96,6.06]}>
        <HandheldModel/>
      </group>
      <group name="spinner">
        <SpinnerModel />
      </group>
      <group name="mug">
        <Mug />
      </group>
      <group position={[-7, 0.86, 0]}>
        <Ring r={1.54} />
      </group>
      <group name="orbit" position={[-7, 1.95, 0]}>
        <points>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" args={[dust, 3]} />
          </bufferGeometry>
          <pointsMaterial color={mint} size={0.019} />
        </points>
        <Globe radius={0.32} star />
        {[0.58, 1, 1.45].map((r, i) => (
          <group key={i} rotation={[i * 0.22, i * 2 + 0.81, 0]}>
            <Ring r={r} />
            <group position-x={r}>
              <Globe
                radius={i === 1 ? 0.2 : 0.116}
                color={['#ffb377', '#6cf6ff', '#9899ff'][i]}
              />
            </group>
          </group>
        ))}
      </group>
      <group name="bridge" position={[0, 2.3, -22.14]}>
        <Ring r={1} />
        <Globe radius={0.54} />
      </group>
      <ReactorBanks />
      {doors.map((d, i) => (
        <group
          key={i}
          position={[d.x, 0, d.z]}
          rotation-y={d.side ? -pi / 2 : 0}
        >
          {[-1, 1].map((s) => (
            <group name={'door' + i + s} key={s}>
              <B p={[0, 1.34, 0]} s={[1.24, 2.68, 0.15]} c="#445f71" />
              <B p={[0, 1.46, 0]} s={[1.05, 1.94, 0.164]} c="#7791a1" />
              <B p={[-s * 0.51, 1.5, 0]} s={[0.04, 2.18, 0.19]} c={mint} l />
            </group>
          ))}
        </group>
      ))}
    </>
  )
}
const bounds: Record<Id, [number, number, number, number]> = {
  pad: [0.78, 0.18, 0.45, 0.04],
  laptop: [1.11, 0.77, 0.87, 0.33],
  spinner: [0.29, 0.07, 0.28, 0.02],
  mug: [0.42, 0.34, 0.34, 0.145],
  radio: [1, 0.65, 0.47, 0.27],
  board: [2.31, 1.41, 0.09, 0],
  bench: [3.12, 0.65, 1.09, -0.25],
  map: [3.55, 0.89, 3.55, -0.39],
  core: [3.8, 0.93, 1.39, 0.32],
  pilotSeat: [1.3, 1.65, 1.35, 0],
  reactorA: [.35, 1.6, 1.1, 0],
  reactorB: [.35, 1.6, 1.1, 0],
  reactorC: [.35, 1.6, 1.1, 0],
  bridge: [6.06, 0.96, 1.4, 0.28],
  panel: [0.17, 0.59, 0.82, 0.06],
  locker: [.18,.46,.15,0],
  closet2: [.18,.46,.15,0],
  closet3: [.18,.46,.15,0],
  window: [.35,.2,.25,0],
  uniform: [.55,1.05,.65,0],


  bed: [1.95, 0.16, 4.04, -0.02],
}
function Highlight() {
  const id = useGame((s) => s.prompt)
  const frame = useRef<T.Mesh>(null!)
  useFrame(() => {
    if (!id || !frame.current || (id === 'spinner' && g.p.carried === 'spinner'))
      return
    const [x, y, z] =
      id === 'mug'
        ? g.p.mug
        : id === 'spinner'
          ? g.p.spinner
          : (props[id].slice(1) as number[])
    frame.current.position.set(x, y + bounds[id][3], z)
  })
  if (!id) return null
  const [w, h, d] = bounds[id]
  return (
    <mesh ref={frame} key={id}>
      <boxGeometry args={[w, h, d]} />
      <meshBasicMaterial
        color="#ffae32"
        transparent
        opacity={0.075}
        depthWrite={false}
      />
      <Edges color="#ffae32" lineWidth={2.3} toneMapped={false} />
    </mesh>
  )
}
export default function Scene({ sky }: { sky: HTMLCanvasElement }) {
  const exterior = useGame(s => s.piloting && s.exterior)
  const orbitEye = useMemo(() => new T.Vector3(), [])
  const orbitTarget = useMemo(() => new T.Vector3(0, .2, -3), [])
  const wasExterior = useRef(false)
  const maps = useLoader(
    T.TextureLoader,
    ['alloy', 'rubber', 'hazard', 'normal', 'ao', 'rough', 'emission'].map(
      (name) => assetUrl('assets/' + name + '.png'),
    ),
  )
  const asset = useGLTF(assetUrl('assets/astra-refined.glb'), false, false)
  const civilianAsset = useGLTF(assetUrl('assets/crew-civilian.glb'), false, false)
  const { pilot, interior, outfit, syncCivilian, animateFlick } = useMemo(() => {
    const prepared=prepareModel(asset.scene.clone(true), maps, civilianAsset.scene.clone(true))
    return {...prepared, interior:batchStatic(prepared.interior)}
  }, [asset, civilianAsset])
  const pose = useMemo(animateSuit, [])
  const station = useMemo(() => ship(sky, maps), [sky]),
    handAnchor = useMemo(() => new T.Vector3(0, -0.33, 0), []),
    carryOffset = useMemo(() => new T.Vector3(0.065, 0.025, -0.09), []),
    root = useRef<T.Group>(null!),
    avatar = useRef<T.Group>(null!),
    poseRoot = useRef<T.Group>(null!),
    hand = useRef<T.Group>(null!),
    sit = useRef(0),
    sleep = useRef(0),
    seatAtBed = useRef(false),
    visualYaw = useRef<number | null>(null),
    hideLerp = useRef(0),
    rig = useMemo(cameraRig, [])
  const objects = useRef<Record<string, T.Object3D>>({})
  useEffect(() => {
    root.current.traverse((o) => {
      if (o.name) objects.current[o.name] = o
      if (o instanceof T.Mesh && o.material.name === 'glow')
        objects.current.glow = o
    })
    built()
    return () => {
      dispose(station)
      dispose(interior)
      dispose(pilot)
    }
  }, [station])
  useFrame(({ camera }, delta) => {
    const { config, seated, piloting, bedSitting, sleeping, hidden, mode } = useGame.getState()
    if (mode === 'menu' || !objects.current.windowPivot || !objects.current.orbit || !objects.current.ElbowR) return
    advance(delta)
    const p = g.p,
      o = objects.current,
      cam = camera as T.PerspectiveCamera,
      lerp = T.MathUtils.lerp
    sit.current = +seated
    sleep.current = lerp(
      sleep.current,
      +sleeping,
      config.reduced ? 1 : 1 - Math.exp(-delta * 5),
    )
    hideLerp.current = lerp(
      hideLerp.current,
      +hidden,
      config.reduced ? 1 : 1 - Math.exp(-delta * 6),
    )
    if (seated) seatAtBed.current = bedSitting
    const k = sit.current
    const x = lerp(lerp(g.prev.x, p.x, g.alpha), seatAtBed.current ? -9.1 : piloting ? 0 : 8.5, k),
      z = lerp(lerp(g.prev.z, p.z, g.alpha), seatAtBed.current ? 10.67 : piloting ? -19.4 : 11.62, k),
      y = lerp(lerp(g.prev.y, p.y, g.alpha), seatAtBed.current ? -0.16 : piloting ? -0.22 : -0.297, k),
      yaw = bedSitting ? p.yaw : p.yaw + Math.atan2(-Math.sin(p.yaw), Math.cos(p.yaw)) * k,
      pitch = lerp(p.pitch, 0.32, k)
    o.windowPivot.scale.y = lerp(o.windowPivot.scale.y, p.window ? 1 : .025, config.reduced ? 1 : 1-Math.exp(-delta*7))
    outfit(p.uniform)
    avatar.current.position.set(x,y,z)
    if (visualYaw.current === null || config.reduced) visualYaw.current = yaw
    else {
      const difference = Math.atan2(Math.sin(yaw - visualYaw.current), Math.cos(yaw - visualYaw.current))
      visualYaw.current += difference * (1 - Math.exp(-Math.min(delta, .05) * 16))
    }
    avatar.current.rotation.y = visualYaw.current
    poseRoot.current.rotation.x = sleep.current * (pi / 2)
    pose(o, k, delta, config.reduced, avatar.current.position, visualYaw.current ?? yaw)
    syncCivilian()
    animateFlick()
    if (p.held) {
      const handle = avatar.current.worldToLocal(
        o.ElbowR.localToWorld(handAnchor.set(0,-.33,0)),
      )
      o.carry.position.copy(handle).add(carryOffset)
      o.carrySpinner.position.copy(o.carry.position)
    }
    o.carrySpinner.rotation.y = pi + g.angle
    o.handSpinner.rotation.y = g.angle
    o.sidearm.visible=!!p.sidearm && !hidden
    o.carry.visible = p.carried === 'mug' && !hidden
    o.carrySpinner.visible = p.carried === 'spinner' && !hidden
    o.mug.visible = p.carried !== 'mug' && !g.remoteHeld.has('mug')
    o.mug.position.fromArray(p.mug)
    o.spinner.visible = p.carried !== 'spinner' && !g.remoteHeld.has('spinner')
    o.spinner.position.fromArray(p.spinner)
    o.spinner.position.y += 0.018
    o.spinner.rotation.y = g.angle
    o.handMug.visible = p.carried === 'mug'
    o.handSpinner.visible = p.carried === 'spinner'
    o.pad.visible = mode !== 'pad'


    o.orbit.scale.setScalar(p.map ? 0.64 : 1)
    o.orbit.rotation.y = config.reduced ? 0 : g.time * 0.19
    o.bridge.visible = p.bridge

    doors.forEach((d, i) => {
      for (const s of [-1, 1])
        o['door' + i + s].position.x =
          s * (0.62 + 1.26 * lerp(d.prev, d.open, g.alpha))
    })
    o.shadow.position.set(x, 0.045, z)
    if (piloting) {
      if (exterior) {
        const horizontal = Math.cos(g.orbitPitch) * g.orbitDistance
        orbitEye.set(
          Math.sin(g.orbitYaw) * horizontal,
          Math.sin(g.orbitPitch) * g.orbitDistance,
          Math.cos(g.orbitYaw) * horizontal,
        ).add(orbitTarget)
        cam.position.lerp(orbitEye, wasExterior.current && !config.reduced ? 1-Math.exp(-delta*12) : 1)
        cam.lookAt(orbitTarget)
      } else {
        cam.position.set(0, 1.48, -19.4)
        cam.rotation.set(-g.flightPitch, g.flightYaw, 0, 'YXZ')
      }
      wasExterior.current = exterior
      avatar.current.visible = false
    } else if (hidden) {
      wasExterior.current = false
      const blend = hideLerp.current
      cam.position.set(-9.91 - 0.66 * blend, 1.47, 13.7)
      cam.lookAt(-8.5, 1.42, 13.7)
      avatar.current.visible = false
    } else {
      wasExterior.current = false
      avatar.current.visible = rig(
        cam,
        x,
        y,
        z,
        yaw,
        pitch,
        delta,
        config.reduced,
        g.first && !seated && !sleeping,
        config.smoothing,
        sleeping,
      )
    }
    cam.fov = lerp(
      cam.fov,
      piloting && !config.reduced
        ? 62 + Math.min(10, g.drivePower * 4)
        : p.bridge && Math.hypot(x, z + 21.45) < 2.3
        ? 46
        : g.sprint && !config.reduced
          ? 68
          : 62,
      Math.min(1, delta * 8),
    )
    cam.updateProjectionMatrix()
    hand.current.visible = !avatar.current.visible && p.held && !hidden && !piloting
    hand.current.position
      .set(Math.min(0.28, 0.26 * cam.aspect), -0.29, -0.54)
      .applyQuaternion(cam.quaternion)
      .add(cam.position)
    hand.current.quaternion.copy(cam.quaternion)
  })
  return (
    <group ref={root}>
      <SpaceEnvironment />
      <Lighting />

      {exterior && <FlightHull />}
      <group visible={!exterior}>
      <primitive object={station} />
      <primitive object={interior} />

      <CockpitDetails />
      <Objects />
      <RemoteCrew pilot={pilot} />
      <group ref={avatar}>
        <group ref={poseRoot}>
          <primitive object={pilot} />
        </group>
        <group name="sidearm" position={[.18,.92,.02]} rotation={[0,pi/2,-.12]} visible={false}>
          <SidearmProp/>
        </group>
        <group name="carry" rotation-y={pi}>
          <Mug />
        </group>
        <group name="carrySpinner" rotation={[-.9,pi,.15]}>
          <SpinnerModel />
        </group>
      </group>
      <group ref={hand} scale={0.72}>
        <group name="handMug">
          <Mug />
          <B p={[0.12, -0.03, 0]} s={[0.16, 0.18, 0.21]} />
        </group>
        <group name="handSpinner">
          <SpinnerModel />
        </group>
      </group>
      </group>
    </group>
  )
}




























