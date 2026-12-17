import { back, configure, useGame } from './model'
export function Mixer() {
  const c = useGame(s => s.config)
  const channels = [
    ['volume','Master'], ['music','Music'], ['sfx','Sound effects'], ['ambient','Ship ambience'], ['fx','Visual effects'],
  ] as const
  return <div className="overlay"><section>
    <label>PROJECT ASTRA / AUDIO & DISPLAY</label>
    <h2>Sound mixer</h2>
    <button onClick={()=>configure({sound: !c.sound})}>Sound {c.sound ? 'on' : 'off'}</button>
    {channels.map(([key,label]) => <label className="row" key={key}>
      {label} · {Math.round((c[key] ?? .7)*100)}%
      <input type="range" min="0" max="1" step=".01" value={c[key] ?? .7}
        onChange={e=>configure({[key]:+e.target.value})}/>
    </label>)}
    <button className="mt-4" onClick={back}>Done</button>
  </section></div>
}
