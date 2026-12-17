import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { RoundedBox } from '@react-three/drei'
import * as T from 'three'
import { game, useGame } from './model'

type V=[number,number,number]
let woodTexture: T.CanvasTexture | undefined
function grain() {
  if(woodTexture)return woodTexture
  const el=document.createElement('canvas');el.width=128;el.height=512
  const c=el.getContext('2d')!;c.fillStyle='#e9e0d2';c.fillRect(0,0,128,512)
  for(let i=0;i<210;i++){
    const x=(i*47.73)%128
    c.strokeStyle=i%3?'#80654e20':'#5f46352b';c.lineWidth=.4+(i%4)*.22
    c.beginPath();c.moveTo(x,0);c.bezierCurveTo(x+Math.sin(i)*9,140,x+Math.cos(i)*8,365,x,512);c.stroke()
  }
  woodTexture=new T.CanvasTexture(el);woodTexture.colorSpace=T.SRGBColorSpace
  return woodTexture
}
function Box({p,s,c,metal=0,rough=.65}:{p:V,s:V,c:string,metal?:number,rough?:number}) {
  return <RoundedBox position={p} args={s} radius={Math.min(.045,Math.min(...s)*.22)} smoothness={2} castShadow receiveShadow>
    <meshStandardMaterial color={c} map={c === "#74513b" ? grain() : null} metalness={metal} roughness={rough}/>
  </RoundedBox>
}
const oak='#43596a', edge='#788c98', dark='#202e3a', lining='#314351', brass='#bfa578'
function Hanger({color,x}:{color:string,x:number}) {
  const coat=useMemo(()=>{
    const s=new T.Shape()
    s.moveTo(-.14,.38);s.lineTo(-.31,.29);s.lineTo(-.39,-.18);s.lineTo(-.28,-.21)
    s.lineTo(-.19,.08);s.lineTo(-.2,-.38);s.lineTo(.2,-.38);s.lineTo(.19,.08)
    s.lineTo(.28,-.21);s.lineTo(.39,-.18);s.lineTo(.31,.29);s.lineTo(.14,.38)
    s.lineTo(0,.27);s.closePath()
    return new T.ExtrudeGeometry(s,{depth:.09,bevelEnabled:true,bevelSize:.025,bevelThickness:.025,bevelSegments:3,steps:1})
  },[])
  return <group position={[x,1.62,.0]}>
    <mesh geometry={coat} position={[0,0,-.02]} castShadow><meshStandardMaterial color={color} roughness={.95}/></mesh>
    <Box p={[0,-.025,.085]} s={[.012,.57,.012]} c="#a99b83"/>
    <mesh position={[0,.46,.02]}><torusGeometry args={[.055,.009,8,18,Math.PI*1.5]}/><meshStandardMaterial color={brass} metalness={.7}/></mesh>
  </group>
}
// Decorative inventory model, built as a single solid silhouette.
export function SidearmProp() {
  const geometry=useMemo(()=>{
    const shape=new T.Shape()
    const points=[[-.16,.10],[.16,.10],[.16,.035],[.025,.025],[-.015,-.15],[-.115,-.15],[-.09,.025],[-.16,.025]]
    points.forEach(([x,y],i)=>i?shape.lineTo(x,y):shape.moveTo(x,y))
    shape.closePath()
    return new T.ExtrudeGeometry(shape,{depth:.062,bevelEnabled:true,bevelThickness:.009,bevelSize:.009,bevelSegments:3})
  },[])
  return <mesh geometry={geometry} castShadow>
    <meshStandardMaterial color="#303a44" roughness={.88} metalness={.1}/>
  </mesh>
}
export function Wardrobe({x,id}:{x:number,id:0|1|2}) {
  const door=useRef<T.Group>(null!)
  const storedSidearm=useRef<T.Group>(null!)
  const cyan=useRef<T.MeshStandardMaterial>(null!)
  const open=()=>[game.p.locker,game.p.closet2,game.p.closet3][id]
  useFrame((_,dt)=>{
    if(storedSidearm.current) storedSidearm.current.visible=!game.p.sidearm
    if(cyan.current) cyan.current.emissiveIntensity=useGame.getState().config.shipLight==='Cyan' || (useGame.getState().config.shipLight==='Normal' && (game.p.lights ?? 7)===0)?1.7:0
    door.current.rotation.y=T.MathUtils.lerp(door.current.rotation.y,open()?1.48:0,1-Math.exp(-dt*9))})
  return <group position={[-3.06,0,6.05+id*1.4]} rotation-y={Math.PI/2}>
    <Box p={[0,1.39,.34]} s={[1.28,2.78,.13]} c={dark}/>
    {[-1,1].map(s=><Box key={s} p={[s*.6,1.39,0]} s={[.08,2.78,.82]} c={oak}/>)}
    <Box p={[0,2.74,0]} s={[1.28,.09,.82]} c={edge}/>
    <Box p={[0,.09,0]} s={[1.28,.18,.82]} c={dark}/>
    <Box p={[0,.49,0]} s={[1.17,.08,.74]} c={edge}/>
    <Box p={[0,2.35,0]} s={[1.17,.08,.74]} c={edge}/>
    <Box p={[0,.29,-.38]} s={[1.14,.3,.07]} c={oak}/>
    <Box p={[0,.33,-.435]} s={[.28,.035,.06]} c={brass} metal={.7}/>
    <mesh position={[0,2.21,0]} rotation-z={Math.PI/2}><cylinderGeometry args={[.024,.024,1.08,16]}/><meshStandardMaterial color={brass} metalness={.75}/></mesh>
    {id===0 && <group ref={storedSidearm} position={[.27,.76,-.18]} rotation-z={-.12}><SidearmProp/></group>}
    <Hanger x={-.1} color={['#397578','#a4784d','#536278'][id]}/>
    <Box p={[.28,.65,.04]} s={[.45,.22,.51]} c="#aa9276"/>
    <group ref={door} position={[-.61,0,-.414]}>
      <Box p={[.61,1.42,0]} s={[1.22,2.58,.085]} c={oak}/>
      <Box p={[.61,1.44,-.051]} s={[1.07,2.38,.035]} c={dark}/>
      <Box p={[.61,1.44,-.074]} s={[1.01,2.32,.025]} c="#526675"/>
      {[.94,2.05].map(y=><group key={y}>
        <Box p={[.60,y,-.096]} s={[.86,.96,.018]} c="#526675"/>
        {[-1,1].map(a=><Box key={a} p={[.60+a*.435,y,-.11]} s={[.018,.98,.025]} c={edge}/>)}
        {[-1,1].map(a=><Box key={a} p={[.60,y+a*.48,-.11]} s={[.88,.018,.025]} c={edge}/>)}
      </group>)}
      <mesh position={[.17,1.43,-.13]}>
        <boxGeometry args={[.018,2.06,.018]}/>
        <meshStandardMaterial ref={cyan} color="#16434d" emissive="#38dceb" emissiveIntensity={0}/>
      </mesh>
      <Box p={[.17,1.43,-.112]} s={[.022,2.08,.025]} c="#a7b8c2" metal={.7}/>
      {[.46,.52,.58].map(y=><Box key={y} p={[.65,y,-.112]} s={[.48,.016,.025]} c="#293c49"/>)}
      <Box p={[1.06,1.42,-.115]} s={[.045,.39,.08]} c={brass} metal={.72}/>
      <Box p={[.61,2.46,-.093]} s={[.54,.025,.018]} c={edge}/>
    </group>
  </group>
}
export function RetroRadio() {
  const face=useMemo(()=>{
    const el=document.createElement('canvas');el.width=512;el.height=180
    const c=el.getContext('2d')!
    c.fillStyle='#2b2925';c.fillRect(0,0,512,180)
    c.fillStyle='#a69476';c.fillRect(17,17,241,146)
    c.fillStyle='#39362d'
    for(let y=23;y<159;y+=9)for(let x=24;x<254;x+=9){c.beginPath();c.arc(x+(y%2)*3,y,2.7,0,Math.PI*2);c.fill()}
    c.fillStyle='#151d1b';c.fillRect(277,20,219,93)
    c.fillStyle='#d2ba82';c.font='bold 15px monospace';c.fillText('NEOASTRA FM',290,43)
    c.font='12px monospace';c.fillText('88   92   96  100',289,89)
    for(let x=290;x<490;x+=8)c.fillRect(x,54,1,x%3?9:15)
    c.fillStyle='#f8ac58';c.fillRect(351,49,3,32)
    const t=new T.CanvasTexture(el);t.colorSpace=T.SRGBColorSpace;return t
  },[])
  return <group position={[6.8,.86,7.4]} rotation-y={Math.PI}>
    <Box p={[0,.27,0]} s={[1,.54,.34]} c="#74513b" rough={.52}/>
    <Box p={[0,.27,.174]} s={[.94,.48,.03]} c="#292a26"/>
    <mesh position={[0,.3,.194]}><planeGeometry args={[.89,.32]}/><meshStandardMaterial map={face} roughness={.72}/></mesh>
    {[-.4,.4].map(x=><mesh key={x} position={[x,.095,.207]} rotation-x={Math.PI/2}>
      <cylinderGeometry args={[.048,.048,.045,24]}/><meshStandardMaterial color={brass} metalness={.7}/>
    </mesh>)}
  </group>
}



