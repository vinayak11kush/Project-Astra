import { useEffect, useRef, useState } from 'react'
import { back, game as g, save } from './model'
import { tone } from './audio'
import { CreatureQuest } from './CreatureQuest'

const creatures = [
  { name: 'Lumipod', icon: '✦', color: '#77e9d1', move: 'Prism pulse' },
  { name: 'Emberfin', icon: '♨', color: '#ffa36a', move: 'Solar flare' },
  { name: 'Voltwing', icon: 'ϟ', color: '#b5a0ff', move: 'Ion strike' },
]
function CreatureArt({kind}: {kind:number}) {
  const id='critter'+kind
  const color=creatures[kind].color
  return <svg viewBox="0 0 150 110" role="img" aria-label={creatures[kind].name} className="creature-art">
    <defs>
      <radialGradient id={id} cx="34%" cy="25%" r="75%">
        <stop offset="0" stopColor="#f3ffec"/><stop offset=".3" stopColor={color}/><stop offset="1" stopColor="#20354e"/>
      </radialGradient>
    </defs>
    <ellipse cx="75" cy="98" rx="43" ry="6" fill="#07121e" opacity=".6"/>
    {kind===0 ? <>
      <path d="M45 46 Q28 15 48 10 Q63 21 61 42 M90 40 Q101 10 116 15 Q120 35 101 51" fill={color}/>
      <ellipse cx="76" cy="68" rx="37" ry="29" fill={'url(#'+id+')'}/>
    </> : kind===1 ? <>
      <path d="M99 67 Q141 32 136 62 Q137 83 102 85 M55 45 Q45 20 68 9 Q60 30 83 43" fill={color}/>
      <ellipse cx="74" cy="66" rx="39" ry="28" fill={'url(#'+id+')'}/>
    </> : <>
      <path d="M51 58 L12 22 27 69 52 78 M100 55 L139 22 124 69 98 78" fill={color}/>
      <path d="M62 39 L71 10 80 30 94 17 91 46" fill={color}/>
      <ellipse cx="76" cy="66" rx="32" ry="30" fill={'url(#'+id+')'}/>
    </>}
    <ellipse cx="58" cy="91" rx="14" ry="6" fill={color}/>
    <ellipse cx="94" cy="91" rx="14" ry="6" fill={color}/>
    {[60,88].map(x=><g key={x}><ellipse cx={x} cy="62" rx="9" ry="12" fill="#142336"/><circle cx={x-3} cy="57" r="3" fill="white"/></g>)}
    <path d="M68 78 Q76 85 84 78" fill="none" stroke="#20354e" strokeWidth="2" strokeLinecap="round"/>
  </svg>
}
function Critters() {
  const [choice, choose] = useState(0)
  const [hp, health] = useState(100)
  const [enemy, damage] = useState(100)
  const [round, next] = useState(1)
  const [message, say] = useState('Choose a creature and begin a friendly battle.')
  const [started, start] = useState(false)
  const rival = (choice + round) % 3
  function attack(guard: boolean) {
    const hit = guard ? 8 : 23 + Math.floor(Math.random() * 12)
    const remaining = Math.max(0, enemy - hit)
    damage(remaining)
    tone(guard ? 440 : 740, .15, .06, 980)
    if (!remaining) {
      say('Victory! Your creature earned a star badge.')
      if (round >= 3) { start(false); next(1); health(100) }
      return
    }
    const incoming = guard ? 5 : 12 + Math.floor(Math.random() * 12)
    health(Math.max(0, hp - incoming))
    say((guard ? 'Guard absorbed the attack' : 'Pulse hit for ' + hit) + '. Rival dealt ' + incoming + '.')
    if (hp <= incoming) { start(false); say('Battle over. Choose a creature to try again.') }
  }
  return <div className="arc-game">
    <label>ASTRA CREATURE CLUB · BATTLE SIM</label>
    <div className="creature-stage">
      <div style={{color: creatures[choice].color}}><CreatureArt kind={choice}/><span>{creatures[choice].name} · {hp} HP</span></div>
      <div style={{color: creatures[rival].color}}><CreatureArt kind={rival}/><span>{creatures[rival].name} · {enemy} HP</span></div>
    </div>
    <p>{message}</p>
    {!started ? <>
      <div className="arc-buttons">{creatures.map((c,i) => <button key={c.name} className={choice === i ? 'primary' : ''} onClick={() => {choose(i); tone(580)}}>{c.name}</button>)}</div>
      <button onClick={() => {health(100); damage(100); next(1); start(true); say('Battle started.')}}>Start battle</button>
    </> : enemy === 0 ? <button onClick={() => {next(round + 1); damage(100); say('A new rival appears.')}}>Next rival</button> :
    <div className="arc-buttons"><button onClick={() => attack(false)}>{creatures[choice].move}</button><button onClick={() => attack(true)}>Guard</button></div>}
  </div>
}
function Snake() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [running, run] = useState(false)
  const [score, setScore] = useState(0)
  const [over, end] = useState(false)
  const dir = useRef([1,0])
  const pending = useRef([1,0])
  function turn(x: number, y: number) {
    if (x !== -dir.current[0] || y !== -dir.current[1]) pending.current = [x,y]
  }
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const keys: Record<string, number[]> = {ArrowUp:[0,-1],KeyW:[0,-1],ArrowDown:[0,1],KeyS:[0,1],ArrowLeft:[-1,0],KeyA:[-1,0],ArrowRight:[1,0],KeyD:[1,0]}
      if (keys[e.code]) { e.preventDefault(); turn(...keys[e.code] as [number,number]) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  useEffect(() => {
    if (!running) return
    const c = canvas.current!.getContext('2d')!
    let body = [[5,5],[4,5],[3,5]], food = [10,5], points = 0
    dir.current = [1,0]; pending.current = [1,0]
    function draw() {
      const bg=c.createLinearGradient(0,0,240,160); bg.addColorStop(0,'#102044'); bg.addColorStop(1,'#075364'); c.fillStyle=bg; c.fillRect(0,0,240,160)
      c.strokeStyle='#5ac6d52b'; for(let x=0;x<240;x+=16){c.beginPath();c.moveTo(x,0);c.lineTo(x,160);c.stroke()}
      c.fillStyle='#ffb36b'; c.fillRect(food[0]*16+3,food[1]*16+3,10,10)
      c.fillStyle='#72ffe1'
      body.forEach(([x,y],i) => { c.fillStyle=i===0?'#b5ffe3':'#36bcae'; c.beginPath(); c.roundRect(x*16+1,y*16+1,14,14,5); c.fill() })
    }
    draw()
    const timer = window.setInterval(() => {
      if (document.hidden) return
      dir.current = pending.current
      const head = [body[0][0]+dir.current[0],body[0][1]+dir.current[1]]
      const eating = head[0] === food[0] && head[1] === food[1]
      if (head[0]<0 || head[0]>=15 || head[1]<0 || head[1]>=10 || (eating ? body : body.slice(0,-1)).some(([x,y]) => x===head[0] && y===head[1])) {
        end(true); run(false); tone(180,.3); return
      }
      body.unshift(head)
      if (eating) {
        points++; setScore(points); tone(820)
        if (points > g.p.score) {g.p.score = points; save()}
        const free: number[][] = []
        for(let y=0;y<10;y++) for(let x=0;x<15;x++) if(!body.some(([a,b]) => a===x && b===y)) free.push([x,y])
        if (!free.length) {end(true); run(false); return}
        food=free[Math.floor(Math.random()*free.length)]
      } else body.pop()
      draw()
    }, 155)
    return () => clearInterval(timer)
  }, [running])
  return <div className="arc-game"><label>ORBIT SNAKE · {score} POINTS</label>
    <canvas ref={canvas} width="240" height="160" />
    <div className="arc-buttons">{[[0,-1,'↑'],[-1,0,'←'],[0,1,'↓'],[1,0,'→']].map(([x,y,s]) => <button key={String(s)} onClick={() => turn(Number(x),Number(y))}>{s}</button>)}</div>
    {!running && <button onClick={() => {setScore(0); end(false); run(true)}}>{over ? 'Play again' : 'Start snake'}</button>}
  </div>
}
export function Arcade({ paddle }: { paddle: React.ReactNode }) {
  const [game, select] = useState(-1)
  if (game === 0) return <><div className="arc-switch"><button onClick={() => select(-1)}>Game library</button></div>{paddle}</>
  return <div className="overlay flex-col"><section className="handheld-shell arcade">
    <div className="handheld-brand"><strong>ASTRA / NITENDO</strong><span>● LINK</span></div>
    {game === -1 ? <><h2>Game library</h2>{['Paddle Orbit','Orbit Snake','Creature Quest'].map((n,i) => <button className="w-full mb-2" key={n} onClick={() => {select(i); tone(650)}}>{n} →</button>)}</> :
      <>{game === 1 ? <Snake/> : <CreatureQuest/>}<button onClick={() => select(-1)}>Game library</button></>}
    <button onClick={back}>Esc · Put down</button>
  </section></div>
}



