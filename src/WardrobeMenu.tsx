import { back, game, save, useGame } from './model'
import { useState } from 'react'
export function WardrobeMenu() {
  const [selected,setSelected] = useState(game.p.uniform)
  const [sidearm,setSidearm] = useState(game.p.sidearm ?? false)
  function equip(n:number) {
    game.p.uniform=n
    setSelected(n)
    save()
  }
  return <div className="overlay"><section>
    <label>PROJECT ASTRA / WARDROBE 01</label>
    <h2>Crew outfits</h2>
    {['Pressure suit','Teal crew jacket','Amber crew jacket'].map((name,i)=>
      <button key={name} className={'w-full mb-2 '+(selected===i?'primary':'')}
        aria-pressed={selected===i} onClick={()=>equip(i)}>{name}{selected===i?' · Equipped':''}</button>)}
    <button className="w-full mb-2" aria-pressed={sidearm} onClick={()=>{
      game.p.sidearm=!sidearm
      setSidearm(!sidearm)
      save()
    }}>{sidearm?'Return sidearm to locker':'Equip cosmetic sidearm'}</button>
    <button onClick={back}>Done</button>
  </section></div>
}
