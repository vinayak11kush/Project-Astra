import { back, useBed } from './model'
export function BedMenu() {
  return <div className="overlay"><section>
    <label>PROJECT ASTRA / CREW QUARTERS</label>
    <h2>Crew bunk</h2>
    <button className="w-full mb-2" onClick={()=>useBed(true)}>Sit on edge</button>
    <button className="w-full mb-2" onClick={()=>useBed(false)}>Lie down</button>
    <button onClick={back}>Cancel</button>
  </section></div>
}
