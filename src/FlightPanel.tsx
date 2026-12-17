import { useEffect, useState } from 'react'
import { action, game, useGame } from './model'

export function FlightPanel() {
  const piloting=useGame(s=>s.piloting)
  const exterior=useGame(s=>s.exterior)
  const [, refresh]=useState(0)
  useEffect(()=>{
    if(!piloting) return
    const timer=window.setInterval(()=>refresh(n=>n+1),120)
    return ()=>window.clearInterval(timer)
  },[piloting])
  if(!piloting) return null
  const p=game.p, online=p.reactors.filter(Boolean).length
  const button=(label:string,key:string)=><button key={key}
    style={{padding:'6px 10px',border:'1px solid #547984',borderRadius:5,color:'#c9eef1',background:'#142c38'}}
    onClick={()=>{action(key);refresh(n=>n+1)}}>{label}</button>
  const drive=(label:string,key:string)=><button key={key}
    style={{padding:'8px 12px',border:'1px solid #547984',borderRadius:5,color:'#c9eef1',background:'#142c38',touchAction:'none'}}
    onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);game.keys.add(key)}}
    onPointerUp={()=>game.keys.delete(key)} onPointerCancel={()=>game.keys.delete(key)}
    onLostPointerCapture={()=>game.keys.delete(key)}>{label}</button>
  return <section aria-label="Flight controls" style={{position:'absolute',left:16,bottom:90,zIndex:6,
    maxWidth:'min(340px, calc(100vw - 32px))',padding:14,border:'1px solid #467383',
    borderRadius:8,background:'rgba(8,24,34,.93)',color:'#d1edf1',font:'13px monospace'}}>
    <strong style={{color:'#72e4e0'}}>PROJECT ASTRA / FLIGHT</strong>
    <p>Reactors {online}/3 online · {online===3?'Flight enabled':'Repair all three in reactor room'}</p>
    <p>Throttle {Math.round(p.throttle*100)}% · Heading {Math.round(((p.heading*180/Math.PI)%360+360)%360)}°</p>
    <p>Engine output {Math.round(game.drivePower*100)}% {game.boost>.1?'· BOOST ACTIVE':''}</p>
    <div style={{display:'flex',gap:5,flexWrap:'wrap'}}>
      {button('1 Lights '+(p.navLights?'ON':'OFF'),'Digit1')}
      {button('2 Scan '+(p.flightScan?'ON':'OFF'),'Digit2')}
      {button('3 Brake','Digit3')}
      {button(exterior?'C Cockpit':'C Exterior','KeyC')}
    </div>
    {p.flightScan && <p>TARGET: ELDORIA · Orbital scan active</p>}
    <p>W/S throttle · A/D steer · Hold Shift to boost · E leave seat</p>
    <div style={{display:'flex',gap:5}}>
      {drive('A','KeyA')}{drive('W','KeyW')}{drive('S','KeyS')}{drive('D','KeyD')}{drive('Boost','ShiftLeft')}
    </div>
  </section>
}
