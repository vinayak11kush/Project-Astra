import { useEffect, useRef, useState } from 'react'
import { game as g, save, back, track, useGame } from './model'
import { tone } from './audio'
import { Arcade } from './arcade'
import { X, Play, Pause } from 'lucide-react'
const pages: [string, string, string][][] = [
  [
    ['Welcome aboard', 'Mira · Flight deck · 06:12', 'Your bunk faces the work desk. I left a handheld there for the long watches. The observation corridor has the best view of Eldoria.'],
    ['Coffee rotation', 'Ivo · Engineering · 08:40', 'The orange mug is mine, but anyone can borrow it. The mess dispenser has a new dark roast setting. Please rinse the filter afterward.'],
    ['A sky full of auroras', 'Sana · Navigation · 09:21', 'The northern ice fields are reflecting green auroras. I saved the latest orbital plots in the survey archive.'],
    ['Gym playlist', 'Jae · Crew services · 10:05', 'The radio now carries the quiet NeoAstra channel. The bench in the gym is ready for use.'],
  ],
  [
    ['Orbit insertion', 'Flight log · 17 Dec 2187 · 06:20', 'Project Astra entered stable orbit above Eldoria. Attitude control is nominal and all decks are pressurized.'],
    ['Aurora watch', 'Navigation log · 09:15', 'Green arcs crossed the northern ice fields twice this morning. The NeoAstra star map is calibrated to the orbital plane.'],
    ['Reactor telemetry', 'Engineering log · 10:30', 'Core temperature and coolant circulation remain within normal limits. The glass observation partition is sealed.'],
    ['Cargo inventory', 'Deck log · 11:05', 'Survey equipment is secured in the cargo bay. Crates and shelf restraints passed the morning inspection.'],
  ],
  [],
  [
    ['Survey brief', 'Archive · Survey vessel 01', 'Project Astra is a civilian survey vessel studying Eldoria in the NeoAstra system. The archive records orbital observations, atmospheric spectra and crew notes.'],
    ['Eldoria atmosphere', 'Archived survey · 16 Dec 2187', 'Remote readings show broad cloud bands over dark oceans and ochre landmasses. Polar ice remains visible along the day-night boundary.'],
    ['Orbital survey report', 'Archived survey · 17 Dec 2187', 'The ship completed its first observation pass. Navigation recorded a stable orbit and mapped the northern auroral region.'],
    ['Crew manifest', 'Personnel archive · 17 Dec 2187', 'Mira — flight operations. Ivo — engineering. Sana — navigation. Jae — crew services. All crew stations are accounted for.'],
  ],
]
export function Laptop() {
  const [tab, T] = useState(0)
  const [index, I] = useState(0)
  const song = useGame((s) => s.track)
  const entry = pages[tab]?.[index]
  useEffect(() => {
    if (entry && !g.p.read.includes(entry[0])) {g.p.read.push(entry[0]); save()}
  }, [entry])
  return <div className="overlay"><section className="laptop">
    <div className="flex items-center justify-between"><label>Project Astra / Crew terminal</label><button className="icon" onClick={back} aria-label="Close"><X /></button></div>
    <div className="flex gap-2 my-5 laptop-tabs">{['Crew Emails','Ship Logs','Music Player','Survey Archive'].map((n,i) =>
      <button className={i === tab ? 'primary' : ''} key={n} onClick={() => {T(i); I(0); tone(640)}}>{n}</button>)}</div>
    {tab === 2 ? ['First Light Particles · Yoiyami','Safe Space · Airos'].map((n,i) =>
      <button key={n} className="w-full mb-2" onClick={() => track(song === i ? -1 : i)}>{song === i ? <Pause/> : <Play/>}{n}</button>) :
    <><div className="terminal-list">{pages[tab].map(([n],i) =>
      <button key={n} className={i === index ? 'primary' : ''} onClick={() => {I(i); tone(620)}}>{g.p.read.includes(n) ? '✓' : '●'} {n}</button>)}</div>
    {entry && <article className="terminal-article"><label>{entry[1]}</label><h3>{entry[0]}</h3><p>{entry[2]}</p></article>}</>}
  </section></div>
}
export function Pad() { return <Arcade paddle={<Paddle/>}/> }
function Paddle() {
  const ref = useRef<HTMLCanvasElement>(null!)
  useEffect(() => {
    const canvas = ref.current!,
      c = canvas.getContext('2d')!,
      keys = new Set<string>()
    let x = 120,
      y = 60,
      v = 81,
      w = 96,
      bar = 120,
      score = 0,
      last = performance.now(),
      id = 0
    const down = (e: KeyboardEvent) => keys.add(e.code),
      up = (e: KeyboardEvent) => keys.delete(e.code)
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    canvas.onpointermove = canvas.onpointerdown = (e) => {
      bar =
        ((e.clientX - canvas.getBoundingClientRect().left) * 240) /
        canvas.clientWidth
    }
    function frame(t: number) {
      const d = document.hidden ? 0 : Math.min(0.04, (t - last) / 1000)
      last = t
      bar +=
        d *
        202 *
        (+(keys.has('KeyD') || keys.has('ArrowRight')) -
          +(keys.has('KeyA') || keys.has('ArrowLeft')))
      bar = Math.max(26, Math.min(214, bar))
      x += v * d
      y += w * d
      if (x < 4 || x > 236) {
        v *= -1
        x = Math.max(4, Math.min(236, x))
        tone(450)
      }
      if (y < 29) {
        y = 29
        w = Math.abs(w)
        tone(600)
      }
      if (y >= 146 && y - w * d < 146 && w > 0 && Math.abs(x - bar) < 29) {
        w = -Math.min(220, w + 7)
        v += (x - bar) * 1.4
        score++
        tone(870)
        if (score > g.p.score) {
          g.p.score = score
          save()
        }
      }
      if (y > 171) {
        score = 0
        x = 120
        y = 62
        v = 81
        w = 96
        tone(165, 0.33, 0.1, 55)
      }
      const bg = c.createLinearGradient(0,0,240,174)
      bg.addColorStop(0,'#101d3c'); bg.addColorStop(1,'#07536a')
      c.fillStyle=bg; c.fillRect(0,0,240,174)
      c.strokeStyle='#2c718080'; c.lineWidth=1
      for(let gx=0;gx<240;gx+=12){c.beginPath();c.moveTo(gx,24);c.lineTo(gx,174);c.stroke()}
      for(let gy=24;gy<174;gy+=12){c.beginPath();c.moveTo(0,gy);c.lineTo(240,gy);c.stroke()}
      c.fillStyle='#101e32'; c.fillRect(0,0,240,24)
      c.fillStyle='#9bffe7'; c.font='bold 11px monospace'
      c.fillText('ORBIT / PADDLE',8,15); c.fillText(score+'  ·  '+g.p.score,174,15)
      c.shadowColor='#4ffff0'; c.shadowBlur=10
      c.fillStyle='#65f8e0'; c.fillRect(bar-26,150,52,6)
      c.shadowColor='#ffae63'; c.fillStyle='#ffd49b'
      c.beginPath(); c.arc(x,y,4.5,0,Math.PI*2); c.fill()
      c.shadowBlur=0
      id = requestAnimationFrame(frame)
    }
    id = requestAnimationFrame(frame)
    return () => {
      cancelAnimationFrame(id)
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
    }
  }, [])
  return (
    <div className="overlay flex-col">
      <div className="pad handheld-shell">
        <div className="handheld-brand"><strong>ASTRA / NITENDO</strong><span>● LINK</span></div>
        <canvas ref={ref} width="240" height="174" />
        <div className="handheld-controls">
          ✚ <span>● ●</span>
        </div>
      </div>
      <p>A / D, arrows or drag to play</p>
      <button onClick={back}>Esc · Put down</button>
    </div>
  )
}



