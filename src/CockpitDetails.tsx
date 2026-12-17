import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { game } from './model'
import * as T from 'three'
import { RoundedBox } from '@react-three/drei'

const shell = '#243846', edge = '#65808c', black = '#101d29', teal = '#54d8dc'
type V = [number, number, number]
function Part({p, s, color = shell, lit = false}: {p: V; s: V; color?: string; lit?: boolean}) {
  return <RoundedBox position={p} args={s} radius={Math.min(.035, ...s.map(n => n * .22))} smoothness={2}>
    {lit ? <meshBasicMaterial color={color}/> : <meshStandardMaterial color={color} roughness={.68} metalness={.25}/>}
  </RoundedBox>
}
function makeDisplay(mode: number) {
  const canvas = document.createElement('canvas')
  canvas.width = 512; canvas.height = 256
  const c = canvas.getContext('2d')!
  c.fillStyle = '#091923'; c.fillRect(0,0,512,256)
  c.strokeStyle = '#173340'; c.lineWidth = 1
  for(let x=12;x<510;x+=24){c.beginPath();c.moveTo(x,48);c.lineTo(x,244);c.stroke()}
  for(let y=48;y<246;y+=24){c.beginPath();c.moveTo(12,y);c.lineTo(500,y);c.stroke()}
  c.fillStyle='#74d8dc'; c.font='bold 19px monospace'
  c.fillText(['FLIGHT / NAVIGATION','ORBITAL TRACK','SYSTEMS / STATUS'][mode],14,26)
  c.font='11px monospace'; c.fillStyle='#83aab7'
  c.fillText('PROJECT ASTRA   /   NEOASTRA SYSTEM',14,42)
  if(mode===1) {
    c.strokeStyle='#52b9cd'; c.lineWidth=2
    for(let r=24;r<=84;r+=20){c.beginPath();c.ellipse(154,145,r,r*.73,-.25,0,Math.PI*2);c.stroke()}
    c.fillStyle='#e7a759';c.beginPath();c.arc(154,145,12,0,Math.PI*2);c.fill()
    c.fillStyle='#80dce2';c.beginPath();c.arc(211,108,4,0,Math.PI*2);c.fill()
  } else {
    c.strokeStyle='#61c9d2'; c.lineWidth=2
    c.beginPath()
    for(let x=18;x<320;x+=3){
      const y=mode===0?145+25*Math.sin(x*.037)+9*Math.cos(x*.09):170-((x*17)%53)*.6
      if(x===18)c.moveTo(x,y);else c.lineTo(x,y)
    }
    c.stroke()
    c.fillStyle='#69c5c7'
    if(mode===2)for(let i=0;i<10;i++)c.fillRect(22+i*29,225-(48+((i*31)%62)),12,48+((i*31)%62))
  }
  c.fillStyle='#9ac9d1';c.font='13px monospace'
  ;['TARGET','ELDORIA','ORBIT','STABLE','LINK / OK'].forEach((t,i)=>c.fillText(t,340,79+i*31))
  c.fillStyle='#dda15b';c.fillRect(340,225,120,3)
  const t=new T.CanvasTexture(canvas); t.colorSpace=T.SRGBColorSpace
  t.anisotropy=4
  return t
}
export function CockpitDetails() {
  const maps=useMemo(()=>[0,1,2].map(makeDisplay),[])
  const nav=useRef<T.MeshBasicMaterial>(null!)
  const scan=useRef<T.Mesh>(null!)
  useFrame(()=>{
    nav.current.color.set(game.p.navLights ? '#54d8dc' : '#243846')
    scan.current.visible=game.p.flightScan
  })
  useEffect(()=>()=>maps.forEach(t=>t.dispose()),[maps])
  return <group>
    {/* Displays face the crew, above the existing bridge work surface. */}
    {[-1.92,0,1.92].map((x,i)=><group key={x} position={[x,1.62,-21.72]} rotation={[-.53,0,0]}>
      <Part p={[0,0,0]} s={[1.77,.74,.095]} color={black}/>
      <mesh position={[0,.015,.052]}>
        <planeGeometry args={[1.64,.62]}/>
        <meshBasicMaterial map={maps[i]} toneMapped={false}/>
      </mesh>
      <Part p={[0,-.35,.05]} s={[.38,.015,.02]} color={teal} lit/>
    </group>)}
    {[-1.92,0,1.92].map(x=><group key={x} position={[x,1.17,-21.22]}>
      <Part p={[0,0,0]} s={[1.62,.045,.34]} color={black}/>
      {Array.from({length:8},(_,i)=><Part key={i} p={[-.66+i*.19,.034,0]} s={[.12,.035,.19]} color={i===6?'#cf9854':edge}/>)}
    </group>)}
    <mesh position={[0,1.205,-20.99]}>
      <boxGeometry args={[5.35,.018,.026]}/>
      <meshBasicMaterial ref={nav} color={teal}/>
    </mesh>
    <mesh ref={scan} position={[1.92,1.39,-21.49]} rotation={[-.53,0,0]} visible={false}>
      <planeGeometry args={[.42,.09]}/>
      <meshBasicMaterial color="#6de2df" toneMapped={false}/>
    </mesh>
    {/* Canopy edge seals leave the central sightline clear. */}
    {[-1,1].map(s=><group key={s}>
      <Part p={[s*5.08,2.04,-22.79]} s={[.15,3.25,.19]} color={black}/>
      <Part p={[s*5.0,2.04,-22.68]} s={[.025,2.92,.035]} color={edge}/>
    </group>)}
    <Part p={[0,3.55,-22.77]} s={[10.25,.18,.22]} color={black}/>
    <Part p={[0,3.44,-22.64]} s={[9.95,.025,.04]} color={edge}/>
  </group>
}
