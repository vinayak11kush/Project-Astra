import { back, configure, useGame } from './model'
export function ShipLightingMenu() {
  const light=useGame(s=>s.config.shipLight ?? 'Normal')
  return <div className="overlay"><section>
    <label>PROJECT ASTRA / SHIP SYSTEMS</label>
    <h2>Ship lighting</h2>
    {['Normal','Cyan','Off'].map(value=><button key={value}
      className={'w-full mb-2 '+(light===value?'primary':'')}
      aria-pressed={light===value} onClick={()=>configure({shipLight:value})}>
      {value==='Cyan'?'Cyan night':value} {light===value?'· Active':''}
    </button>)}
    <button onClick={back}>Done</button>
  </section></div>
}
