import { useRef } from 'react'
import * as T from 'three'
import { useFrame } from '@react-three/fiber'
import { RoundedBox } from '@react-three/drei'
import { game } from './model'

const dark='#21323e', steel='#607784'
function Bank({index,z}:{index:number;z:number}) {
  const core=useRef<T.MeshStandardMaterial>(null!)
  const indicator=useRef<T.MeshBasicMaterial>(null!)
  useFrame(()=>{
    const on=game.p.reactors[index]
    core.current.color.set(on?'#52d5d8':'#344b56')
    core.current.emissive.set(on?'#1b8995':'#06101a')
    core.current.emissiveIntensity=on?1.8:0.15
    indicator.current.color.set(on?'#62ead9':'#ef9753')
  })
  return <group>
    <mesh position={[9.65,1.85,z]} castShadow>
      <cylinderGeometry args={[.57,.57,2.75,32]}/>
      <meshStandardMaterial ref={core} color="#344b56" roughness={.42}/>
    </mesh>
    {[.22,.45,1.05,1.65,2.25,2.85,3.36].map(y=><mesh key={y} position={[9.65,y,z]}>
      <cylinderGeometry args={[.73,.73,.12,32]}/>
      <meshStandardMaterial color={dark} metalness={.55} roughness={.52}/>
    </mesh>)}
    <RoundedBox position={[7.57,.73,z]} args={[.35,1.46,1.06]} radius={.07} smoothness={2}>
      <meshStandardMaterial color={steel} roughness={.67}/>
    </RoundedBox>
    <RoundedBox position={[7.377,1.18,z]} args={[.045,.39,.88]} radius={.02}>
      <meshStandardMaterial color={dark}/>
    </RoundedBox>
    <mesh position={[7.347,1.23,z]}>
      <boxGeometry args={[.018,.105,.64]}/>
      <meshBasicMaterial ref={indicator} color="#ef9753"/>
    </mesh>
    {Array.from({length:4},(_,i)=><mesh key={i} position={[7.345, .77, z-.28+i*.185]}>
      <boxGeometry args={[.035,.09,.11]}/>
      <meshStandardMaterial color={i===3?'#c69554':'#819ba5'}/>
    </mesh>)}
  </group>
}
export function ReactorBanks(){
  return <group>{[-12,-10,-8].map((z,i)=><Bank key={z} index={i} z={z}/>)}</group>
}
