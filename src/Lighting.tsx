import * as T from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { useEffect, useMemo, useRef } from 'react'
import { useThree, useFrame } from '@react-three/fiber'
import {
  EffectComposer,
  Bloom,
  SSAO,
  SMAA,
  Vignette,
  ToneMapping,
} from '@react-three/postprocessing'
import { ToneMappingMode, EffectComposer as Composer } from 'postprocessing'
import { game, useGame } from './model'
import { rooms } from './layout'
import { SUN_DIRECTION } from './render/SpaceEnvironment'

function Finish({ high }: { high: boolean }) {
  const fx = useGame(s => s.config.fx ?? 0.7)
  const ref = useRef<Composer>(null!)
  useEffect(() => {
    const composer = ref.current
    return () => composer?.dispose()
  }, [])
  return (
    <EffectComposer
      ref={ref}
      multisampling={0}
      enableNormalPass={high}
      resolutionScale={0.5}
    >
      {high ? (
        <SSAO
          samples={12}
          rings={4}
          radius={0.085}
          intensity={0.96}
          bias={0.035}
          worldDistanceThreshold={12}
          worldDistanceFalloff={3}
          worldProximityThreshold={0.65}
          worldProximityFalloff={0.25}
        />
      ) : (
        <></>
      )}
      <Bloom luminanceThreshold={1.02} intensity={0.49 * fx} mipmapBlur />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      <Vignette offset={0.32} darkness={0.31} />
      <SMAA />
    </EffectComposer>
  )
}
export function Lighting() {
  const { scene, gl, camera } = useThree()
  const quality = useGame((s) => s.config.quality),
    high = quality === 'High',
    low = quality === 'Low'
  const hemi = useRef<T.HemisphereLight>(null!),
    bedside = useRef<T.PointLight>(null!),
    spot = useRef<T.SpotLight>(null!),
    sun = useRef<T.DirectionalLight>(null!),
    cabin = useRef<T.PointLight>(null!),
    motes = useRef<T.Points>(null!)
  const dust = useMemo(
    () =>
      Float32Array.from(
        { length: (high ? 330 : low ? 48 : 156) * 3 },
        (_, i) => (Math.random() - 0.5) * [9, 3.1, 9][i % 3],
      ),
    [quality],
  )
  const ceilingMaterial = useRef<T.MeshStandardMaterial | null>(null)
  const closetLight = useRef<T.PointLight>(null!)
  const accentStrip = useRef<T.MeshStandardMaterial>(null!)
  const bedStrip = useRef<T.MeshStandardMaterial>(null!)
  const cyanCeiling = useRef<T.MeshStandardMaterial>(null!)
  const cyanRoom = useRef<T.PointLight>(null!)
  const cyanRails = useMemo(()=>new T.MeshStandardMaterial({
    color:'#17424c',emissive:'#38dceb',emissiveIntensity:0
  }),[])
  const shipCeiling = useRef<T.MeshStandardMaterial | null>(null)
  const messLight = useRef<T.PointLight>(null!)
  const resolution = high ? 1024 : low ? 256 : 512
  useEffect(()=>()=>cyanRails.dispose(),[cyanRails])
  useEffect(() => {
    const env = new RoomEnvironment(),
      gen = new T.PMREMGenerator(gl),
      tex = gen.fromScene(env, 0.025)
    scene.environment = tex.texture
    scene.environmentIntensity = 0.42
    gen.dispose()
    env.dispose()
    return () => {
      scene.environment = null
      tex.dispose()
    }
  }, [scene, gl])
  useEffect(() => {
    camera.far = 18000
    camera.updateProjectionMatrix()
    const lamp = spot.current,
      target = lamp.target,
      solarTarget = sun.current.target
    scene.add(target)
    scene.add(solarTarget)
    return () => {
      scene.remove(target)
      scene.remove(solarTarget)
      lamp.shadow.dispose()
    }
  }, [quality, camera, scene])
  useFrame(() => {
    if (!ceilingMaterial.current) {
      const fixture = scene.getObjectByName('crewCeiling') as T.Mesh | undefined
      if (fixture) ceilingMaterial.current = fixture.material as T.MeshStandardMaterial
    }
    if (!shipCeiling.current) {
      const fixture=scene.getObjectByName('shipLights') as T.Mesh | undefined
      if(fixture) shipCeiling.current=fixture.material as T.MeshStandardMaterial
    }
    const shipMode=useGame.getState().config.shipLight ?? 'Normal'
    const normal=shipMode==='Normal', cyan=shipMode==='Cyan'
    const p = game.p,
      room = rooms.find((r) => r[0] === useGame.getState().room)
    const x = room?.[1] ?? 0,
      z = room?.[2] ?? p.z
    sun.current.position
      .copy(camera.position)
      .addScaledVector(SUN_DIRECTION, 18)
    sun.current.target.position.copy(camera.position)
    spot.current.position.set(x + 0.7, 3.39, z + 0.9)
    spot.current.target.position.set(x, 0, z - 0.85)
    const crew = room?.[0] === 'Crew quarters'
    const mask = crew ? (p.lights ?? 7) : 7
    spot.current.intensity = normal && (mask & 1) ? 32 : 0
    sun.current.intensity = normal && !crew ? .48 : 0
    hemi.current.intensity = normal ? (crew ? (mask ? .13 : .015) : .9) : cyan ? .09 : 0
    scene.environmentIntensity = normal ? (crew ? (mask ? .16 : .01) : .42) : cyan ? .06 : 0
    if (ceilingMaterial.current) ceilingMaterial.current.emissiveIntensity = normal && (p.lights & 1) ? 1.9 : 0
    bedStrip.current.emissiveIntensity = normal && (p.lights & 4) ? 2 : 0
    accentStrip.current.emissiveIntensity = normal && (p.lights & 2) ? 2.4 : 0
    const night=(p.lights ?? 7)===0
    cyanCeiling.current.emissiveIntensity=normal && night?1.6:0
    cyanRails.emissiveIntensity=cyan?1.8:0
    if(shipCeiling.current) shipCeiling.current.emissiveIntensity=normal?1.9:0
    cyanRoom.current.position.set(x,3.28,z)
    messLight.current.intensity=normal?18:0
    cyanRoom.current.intensity=cyan?9:normal && night && crew?6:0
    closetLight.current.color.set(cyan || night?'#38dceb':'#ffad58')
    closetLight.current.intensity = !normal ? 0 : night ? 4 : (p.lights & 2) ? 7 : 0
    bedside.current.intensity = normal && crew && (mask & 4) ? 7 : 0
    cabin.current.color.set(crew ? '#ff963e' : '#90daff')
    cabin.current.intensity = normal && (mask & 2) ? (crew ? 8 : 17) : 0
    ;(motes.current.material as T.PointsMaterial).opacity = 0.29 * (useGame.getState().config.fx ?? .7)
    motes.current.position.set(x, 1.74, z)
    if (!useGame.getState().config.reduced)
      motes.current.rotation.y = game.time * 0.025
  })
  return (
    <>
      <hemisphereLight ref={hemi} args={['#e7f0f6', '#a5b3bd', 0.9]} />
      <directionalLight ref={sun} position={[4, 8, 2]} intensity={0.48} />
      <spotLight
        ref={spot}
        key={resolution}
        castShadow
        shadow-mapSize-width={resolution}
        shadow-mapSize-height={resolution}
        shadow-normalBias={0.025}
        shadow-bias={-0.0003}
        shadow-camera-near={0.16}
        shadow-camera-far={10}
        intensity={32}
        distance={9}
        angle={1.17}
        penumbra={0.82}
        color="#fff4df"
      />
      {[...rooms.map(([,rx,rz])=>[rx,rz]),[0,0]].map(([rx,rz],i)=>
        <group key={i}>
          {[-1,1].map(side=><mesh key={side} position={[rx+side*(i===6?1.5:3.1),3.565,rz]} material={cyanRails}>
            <boxGeometry args={[.045,.025,i===6?29:8.6]}/>
          </mesh>)}
        </group>)}
      <mesh position={[-9.48,3.565,10]}>
        <boxGeometry args={[.045,.025,8.6]}/>
        <meshStandardMaterial ref={cyanCeiling} color="#17424c" emissive="#38dceb" emissiveIntensity={0}/>
      </mesh>
      <pointLight ref={cyanRoom} position={[-7,3.28,10]} color="#38dceb" distance={9} intensity={0}/>
      <pointLight ref={bedside} position={[-10.8,1.15,12.95]} color="#ffc888" distance={2.8}/>
      <pointLight ref={closetLight} position={[-3.75,2.5,6.75]} color="#ffad58" distance={4} />
      <mesh position={[-3.49,2.72,6.75]}>
        <boxGeometry args={[.045,.025,2.68]} />
        <meshStandardMaterial ref={accentStrip} color="#ffb568" emissive="#ff963e" emissiveIntensity={2.4}/>
      </mesh>
      <mesh position={[-10.8,.84,12.95]}>
        <boxGeometry args={[.28,.025,.28]} />
        <meshStandardMaterial ref={bedStrip} color="#ffc581" emissive="#ffb35c" emissiveIntensity={2}/>
      </mesh>
      <mesh position={[-2.72,2.72,13.6]}>
        <boxGeometry args={[.12,.13,.74]}/>
        <meshStandardMaterial color="#344958" emissive="#ff963e" emissiveIntensity={0}/>
      </mesh>
      <pointLight ref={cabin} position={[-3.15, 2.72, 13.6]} distance={6.4} />
      <pointLight ref={messLight} position={[7,2.8,10]} color="#ffd29b" intensity={18} distance={6}/>
      <points ref={motes}>
        <bufferGeometry>
          <bufferAttribute
            key={quality}
            attach="attributes-position"
            args={[dust, 3]}
          />
        </bufferGeometry>
        <pointsMaterial
          color="#ffeace"
          size={0.006}
          transparent
          opacity={0.29}
          depthWrite={false}
          blending={T.AdditiveBlending}
        />
      </points>
      {[-1, 1].map((i) => (
        <mesh key={i} position={[1.29, 1.74, 2.35 * i]} rotation-z={-1.05}>
          <coneGeometry args={[1.28, 4.6, 32, 1, true]} />
          <shaderMaterial
            transparent
            depthWrite={false}
            blending={T.AdditiveBlending}
            vertexShader={`varying vec3 vN;varying vec3 vEye; varying float vY;
 void main(){vec4 p=modelViewMatrix*vec4(position,1.);vEye=-p.xyz;vN=normalMatrix*normal;vY=uv.y;gl_Position=projectionMatrix*p;}`}
            fragmentShader={`varying vec3 vN; varying vec3 vEye;varying float vY; void main(){float f=max(0.,dot(normalize(vN),normalize(vEye)));gl_FragColor=vec4(.34,.72,1.,.11*f*f*smoothstep(.0,.85,vY));}`}
          />
        </mesh>
      ))}
      {high && <Finish key={quality} high={high} />}
    </>
  )
}





