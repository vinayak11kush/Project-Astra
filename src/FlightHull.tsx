import { useEffect, useMemo, useRef } from 'react'
import * as T from 'three'
import { useFrame } from '@react-three/fiber'
import { RoundedBox } from '@react-three/drei'
import { game } from './model'

type Point = [number,number]
type Vec = [number,number,number]
const outline:Point[]=[[-1.7,-25],[-3.8,-22],[-5.4,-15],[-8.2,-7],[-13.8,1],[-14.4,10.5],[-12.2,14.6],[-7.6,16.3],[7.6,16.3],[12.2,14.6],[14.4,10.5],[13.8,1],[8.2,-7],[5.4,-15],[3.8,-22],[1.7,-25]]
const spine:Point[]=[[-1.5,-24.6],[-3.25,-21.8],[-4.15,-12],[-5.1,4],[-4.4,13.5],[4.4,13.5],[5.1,4],[4.15,-12],[3.25,-21.8],[1.5,-24.6]]
function Plate({points,y,depth,mat,bevel=.08}:{points:Point[];y:number;depth:number;mat:T.Material;bevel?:number}) {
  const geo=useMemo(()=>{
    const shape=new T.Shape()
    points.forEach(([x,z],i)=>i?shape.lineTo(x,-z):shape.moveTo(x,-z))
    shape.closePath()
    const geometry=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:bevel,bevelThickness:bevel})
    geometry.rotateX(-Math.PI/2)
    return geometry
  },[points,depth,bevel])
  useEffect(()=>()=>geo.dispose(),[geo])
  return <mesh geometry={geo} material={mat} position-y={y} castShadow receiveShadow/>
}
function Block({p,s,mat,rot}:{p:Vec;s:Vec;mat:T.Material;rot?:Vec}) {
  return <RoundedBox position={p} args={s} rotation={rot} radius={Math.min(.12,...s.map(v=>v*.22))} smoothness={2} material={mat} castShadow receiveShadow/>
}
function Exhaust({material}:{material:T.ShaderMaterial}) {
  const plume=useRef<T.Group>(null!)
  useFrame(()=>{
    plume.current.visible=game.drivePower>.005
    plume.current.scale.z=.25+game.drivePower*1.3+game.boost*2.8
  })
  return <group ref={plume} position={[0,0,2.26]}>
    <mesh position={[0,0,1]} rotation-x={Math.PI/2} material={material}>
      <coneGeometry args={[.7,2,32,1,true]}/>
    </mesh>
    <mesh position={[0,0,.72]} rotation-x={Math.PI/2} material={material} scale={[.48,.73,.48]}>
      <coneGeometry args={[.7,2,24,1,true]}/>
    </mesh>
  </group>
}
export function FlightHull() {
  const mats=useMemo(()=>({
    hull:new T.MeshStandardMaterial({color:'#a7a69b',metalness:.42,roughness:.68}),
    plate:new T.MeshStandardMaterial({color:'#c4c0ad',metalness:.36,roughness:.72}),
    dark:new T.MeshStandardMaterial({color:'#303940',metalness:.5,roughness:.65}),
    inset:new T.MeshStandardMaterial({color:'#626b6b',metalness:.45,roughness:.68}),
    stripe:new T.MeshStandardMaterial({color:'#a96239',metalness:.24,roughness:.74}),
    glass:new T.MeshStandardMaterial({color:'#173b50',metalness:.62,roughness:.18}),
    engine:new T.MeshBasicMaterial({color:new T.Color('#67bdf4')}),
    nav:new T.MeshBasicMaterial({color:'#62dbdb'}),
    flame:new T.ShaderMaterial({
      uniforms:{uTime:{value:0},uBoost:{value:0},uPower:{value:0}},
      transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
      vertexShader:'varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:[
        'varying vec2 vUv; uniform float uTime; uniform float uBoost; uniform float uPower;',
        'void main(){float t=vUv.y;',
        'float flicker=.86+.14*sin(t*35.-uTime*28.+vUv.x*19.);',
        'vec3 color=mix(vec3(.35,1.3,2.8),mix(vec3(.12,.48,1.5),vec3(2.8,.65,.12),uBoost),t);',
        'gl_FragColor=vec4(color*flicker,(1.-t)*min(1.,uPower)*.65);',
        '#include <tonemapping_fragment>',
        '#include <colorspace_fragment>',
        '}'
      ].join('\n')
    })
  }),[])
  useEffect(()=>()=>Object.values(mats).forEach(m=>m.dispose()),[mats])
  useFrame(()=>{
    mats.nav.color.set(game.p.navLights?'#62dbdb':'#303940')
    mats.engine.color.setHSL(.56,.75,.22+game.p.throttle*.32)
    mats.flame.uniforms.uTime.value=game.time
    mats.flame.uniforms.uBoost.value=game.boost
    mats.flame.uniforms.uPower.value=game.drivePower
  })
  return <group>
    <Plate points={outline} y={-1.35} depth={1.05} mat={mats.dark} bevel={.18}/>
    <Plate points={outline} y={-.28} depth={.32} mat={mats.hull} bevel={.10}/>
    <Plate points={spine} y={.13} depth={1.03} mat={mats.hull} bevel={.13}/>
    {/* Layered armor panels on the swept wings. */}
    {[-1,1].map(side=><group key={side} scale-x={side}>
      {Array.from({length:5},(_,i)=><Block key={i} p={[7.1+i*1.42,.19,5.3+i*.34]} s={[1.25,.16,8.5-i*.7]} mat={i===3?mats.inset:mats.plate} rot={[0,-.11,0]}/>)}
      <Block p={[11.5,.32,10.3]} s={[4.4,.12,.32]} mat={mats.stripe}/>
      {Array.from({length:10},(_,i)=><Block key={i} p={[5.2+i*.79,.09,-5+i*.72]} s={[.49,.12,1.2]} mat={mats.inset} rot={[0,-.4,0]}/>)}
      {/* Outboard engine housings and ribbed exhausts. */}
      {[7.7,11.1].map((x,i)=><group key={x} position={[x,-.55,12.4-i*.55]}>
        <mesh rotation-x={Math.PI/2} castShadow>
          <cylinderGeometry args={[.85,1.03,4.5,32]}/><primitive object={mats.hull} attach="material"/>
        </mesh>
        {[-1.8,-1.4,1.4,1.8,2.2].map(z=><mesh key={z} position={[0,0,z]}>
          <torusGeometry args={[.94,.075,8,32]}/><primitive object={mats.dark} attach="material"/>
        </mesh>)}
        <mesh position={[0,0,2.25]}>
          <circleGeometry args={[.76,32]}/><primitive object={mats.engine} attach="material"/>
        </mesh>
        <Exhaust material={mats.flame}/>
      </group>)}
      <Block p={[13.6,.05,8]} s={[.14,.12,3.8]} mat={mats.nav}/>
    </group>)}
    {/* Dorsal service decks and ventilation banks. */}
    {Array.from({length:8},(_,i)=><group key={i} position={[0,1.28,-14+i*3.3]}>
      <Block p={[0,0,0]} s={[5.7,.22,2.95]} mat={i%3===1?mats.inset:mats.plate}/>
      {[-1,1].map(s=><group key={s} position={[s*2.12,.14,0]}>
        <Block p={[0,0,0]} s={[.9,.1,2.35]} mat={mats.dark}/>
        {Array.from({length:6},(_,j)=><Block key={j} p={[0,.063,-.91+j*.36]} s={[.72,.06,.12]} mat={mats.inset}/>)}
      </group>)}
    </group>)}
    <mesh position={[0,1.35,-21]} scale={[1.65,.85,2.65]} castShadow>
      <sphereGeometry args={[1,32,20]}/><primitive object={mats.glass} attach="material"/>
    </mesh>
    <Block p={[0,1.99,-21]} s={[.075,.09,4.2]} mat={mats.inset}/>
    <Block p={[0,1.95,-20.25]} s={[2.65,.085,.09]} mat={mats.inset}/>
    {[-1,1].map(s=><Block key={s} p={[s*3.55,.86,-18.1]} s={[.23,.13,4.5]} mat={mats.stripe}/>)}
  </group>
}
