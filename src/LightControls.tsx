import { useState } from 'react'
import { back, game, save } from './model'
export function LightControls() {
  const [mask,setMask]=useState(game.p.lights ?? 7)
  function update(v:number){game.p.lights=v;setMask(v);save()}
  return <div className="overlay"><section>
    <label>PROJECT ASTRA / CREW LIGHTING</label>
    <h2>Cabin lighting</h2>
    {['Ceiling lights','Ambient accents','Bedside light'].map((name,i)=>
      <button key={name} className={'w-full mb-2 '+(mask&(1<<i)?'primary':'')} aria-pressed={!!(mask&(1<<i))} onClick={()=>update(mask^(1<<i))}>{name} · {mask&(1<<i)?'On':'Off'}</button>)}
    <div className="flex gap-2"><button onClick={()=>update(7)}>All on</button><button onClick={()=>update(0)}>All off</button></div>
    <button className="mt-4" onClick={back}>Done</button>
  </section></div>
}
