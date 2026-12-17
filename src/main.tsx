import { ShipLightingMenu } from './ShipLightingMenu'
import { FlightPanel } from './FlightPanel'
import { MultiplayerMenu, NetworkStatus } from './MultiplayerMenu'
import { disconnect } from './multiplayer'
import { BedMenu } from './BedMenu'
import { WardrobeMenu } from './WardrobeMenu'
import { createRoot } from 'react-dom/client'
import { Suspense, useEffect, useRef, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import {
  ArrowRight,
  Play,
  Keyboard,
  Settings2,
  RotateCcw,
  Pause,
  X,
  Orbit,
  Volume2,
  VolumeX,
  Lightbulb,
} from 'lucide-react'
import Scene from './Scene'
import {
  useGame,
  action,
  back,
  start,
  configure,
  mode,
  quit,
  touch,
  inputs,
  look,
  game as g,
} from './model'
import { props } from './layout'
import { unlock, tone, disposeAudio } from './audio'
import { Laptop, Pad } from './devices'
import { Mixer } from './Mixer'
import { LightControls } from './LightControls'
import './style.css'
const sky = document.createElement('canvas'),
  worker = new Worker(new URL('./sky.worker.ts', import.meta.url), {
    type: 'module',
  })
const ready = new Promise<void>((resolve) => {
  worker.onmessage = ({ data: { w, h, pixels } }) => {
    sky.width = w
    sky.height = h
    const ctx = sky.getContext('2d')!
    ctx.putImageData(new ImageData(pixels, w, h), 0, 0)
    for (const [x, y] of [
      [0.15, 0.22],
      [0.56, 0.27],
      [0.69, 0.076],
      [0.38, 0.81],
      [0.89, 0.09],
      [0.46, 0.49],
      [0.052, 0.62],
    ]) {
      ctx.fillStyle = '#eaffff'
      ctx.shadowColor = '#72cfff'
      ctx.shadowBlur = 8
      ctx.fillRect(w * x - 1, h * y - 1, 3, 3)
      ctx.fillStyle = '#ccedff88'
      ctx.fillRect(w * x - 6, h * y, 13, 1)
      ctx.fillRect(w * x, h * y - 6, 1, 13)
    }
    worker.terminate()
    resolve()
  }
  worker.postMessage([1920, 1120])
})
function Title() {
  const { has, config } = useGame()
  const [multiplayerOpen,setMultiplayerOpen]=useState(false)
  useEffect(() => {
    ready.then(() => document.getElementById('space')?.append(sky))
  }, [])
  return (
    <div className="menu absolute inset-0">
      <div id="space" />
      <div className="shade" />
      <header>
        <div className="flex items-center gap-4">
          <svg width="42" height="40" viewBox="0 0 44 40" fill="currentColor">
            <path d="M22 0 42 37 25 29 32 30 22 11 12 30 19 29 2 37Z" />
            <path fill="#67ffeb" d="M22 18 27 28 22 25 17 28Z" />
          </svg>
          <span>Survey vessel 01</span>
        </div>
        <div className="flex items-center gap-5">
          <span className="status">
            <i /> Systems online
          </span>
          <button
            aria-label="Toggle sound"
            className="icon"
            onClick={() => configure({ sound: !config.sound })}
          >
            {config.sound ? <Volume2 /> : <VolumeX />}
          </button>
        </div>
      </header>
      <main>
        <h1 aria-label="Project Astra">
          <span>PROJECT</span>
          <svg viewBox="0 0 532 80" fill="currentColor">
            <path
              id="a"
              d="M0 78 43 2H58L102 78H82L50 20 29 59H63L71 73H21L18 78Z"
            />
            <path
              d="M201 2H134Q111 2 111 24T134 47H179Q187 47 187 55T179 63H112V78H180Q205 78 205 55T181 32H136Q129 32 129 24T137 17H201Z M215 2H310V18H272V78H253V18H215Z M324 78V2H390C423 2 426 44 399 51L423 78H399L377 53H342V78Z M342 17V38H386C402 38 402 17 386 17Z"
              fillRule="evenodd"
            />
            <use href="#a" x="430" />
          </svg>
        </h1>
        <p>
          NeoAstra System <span>—</span> Target: Eldoria
        </p>
        <nav>
          {has && (
            <button className="primary" onClick={() => start(true)}>
              <RotateCcw />
              Continue
              <ArrowRight />
            </button>
          )}
          <button className={has ? '' : 'primary'} onClick={() => start(false)}>
            <Play fill="currentColor" />
            Play
            <ArrowRight />
          </button>
          <button onClick={() => mode('controls')}>
            <Keyboard />
            Controls
          </button>
          <button onClick={()=>setMultiplayerOpen(true)}>Multiplayer</button>
          <button onClick={() => mode('settings')}>
            <Settings2 />
            Settings
          </button>
        </nav>
      </main>
      <aside>
        <b />
        Eldoria<small>NeoAstra system</small>
      </aside>
      <footer>
        <span>
          <em /> 2187 &nbsp; / &nbsp; NEOASTRA SYSTEM
        </span>
        <span>V.1.0.0</span>
      </footer>
      {multiplayerOpen && <MultiplayerMenu close={()=>setMultiplayerOpen(false)} />}
    </div>
  )
}
function Dialog() {
  const { mode: m, config: c } = useGame()
  return (
    <div className="overlay">
      <section>
        <div className="flex items-center justify-between">
          <label>Project Astra / 2187</label>
          <button aria-label="Close" className="icon" onClick={back}>
            <X />
          </button>
        </div>
        <h2>{m === 'pause' ? 'Paused' : m}</h2>
        {m === 'pause' ? (
          <nav>
            <button className="primary" onClick={back}>
              Resume
            </button>
            <button onClick={() => mode('controls')}>Controls</button>
            <button onClick={() => mode('settings')}>Settings</button>
            <button onClick={quit}>Save & exit</button>
          </nav>
        ) : m === 'controls' ? (
          <>
            {[
              'W A S D|Move',
              'Mouse|Look',
              'Shift|Sprint',
              'Space|Jump',
              'E|Interact / rest / hide',
              'G|Drop held item',
              'V|Switch first / third person',
              'C|View character from front',
              'M|Sound and visual mixer',
              'L|Ship lighting',
              'Esc|Pause / close device',
            ].map((row) => (
              <div className="row" key={row}>
                <kbd>{row.split('|')[0]}</kbd>
                {row.split('|')[1]}
              </div>
            ))}
            <p className="mt-4 text-sm text-slate-300">
              On touch screens, drag left to walk and right to look. Drag
              farther to sprint.
            </p>
          </>
        ) : (
          <>
            <label className="row">
              Mouse sensitivity
              <input
                type="range"
                min=".2"
                max="3"
                step=".1"
                value={c.sensitivity}
                onChange={(e) => configure({ sensitivity: +e.target.value })}
              />
            </label>
            <label className="row">
              Look smoothing · {c.smoothing}
              <input
                type="range"
                min="0"
                max="100"
                value={c.smoothing}
                onChange={(e) => configure({ smoothing: +e.target.value })}
              />
            </label>
            <label className="row">
              First person
              <input
                type="checkbox"
                checked={c.first}
                onChange={(e) => configure({ first: e.target.checked })}
              />
            </label>
            <label className="row">
              Sound {c.sound ? 'on' : 'off'}
              <input
                aria-label="Sound"
                type="checkbox"
                checked={c.sound}
                onChange={(e) => configure({ sound: e.target.checked })}
              />
            </label>
            {(['volume', 'music', 'sfx', 'ambient'] as const).map((key, i) => (
              <label className="row" key={key}>
                {['Master volume', 'Music', 'SFX', 'Ambience'][i]} ·{' '}
                {Math.round(c[key] * 100)}%
                <input
                  type="range"
                  min="0"
                  max="1"
                  step=".01"
                  value={c[key]}
                  onChange={(e) => configure({ [key]: +e.target.value })}
                />
              </label>
            ))}
            <label className="row">
              Quality
              <select
                value={c.quality}
                onChange={(e) => configure({ quality: e.target.value })}
              >
                {['Low', 'Medium', 'High'].map((q) => (
                  <option key={q}>{q}</option>
                ))}
              </select>
            </label>
            <label className="row">
              Reduced motion
              <input
                type="checkbox"
                checked={c.reduced}
                onChange={(e) => configure({ reduced: e.target.checked })}
              />
            </label>
          </>
        )}
      </section>
    </div>
  )
}
function Touch() {
  const drag = (left: boolean) => (e: React.PointerEvent<HTMLDivElement>) => {
    const el = e.currentTarget
    el.setPointerCapture(e.pointerId)
    let x = e.clientX,
      y = e.clientY
    el.onpointermove = (a) => {
      if (left) {
        const knob = el.querySelector('span')!
        knob.style.transform =
          'translate(' +
          Math.max(-27, Math.min(27, (a.clientX - x) * 0.45)) +
          'px,' +
          Math.max(-27, Math.min(27, (a.clientY - y) * 0.45)) +
          'px)'
        g.sx = (a.clientX - x) / 45
        g.sz = (a.clientY - y) / 45
        if (Math.hypot(g.sx, g.sz) > 1.55) g.keys.add('ShiftLeft')
        else g.keys.delete('ShiftLeft')
      } else {
        look((a.clientX - x) * 2, (a.clientY - y) * 2)
        x = a.clientX
        y = a.clientY
      }
    }
    el.onlostpointercapture = () => {
      el.onpointermove = null
      if (left) {
        el.querySelector('span')!.style.transform = ''
        g.sx = g.sz = 0
        g.keys.delete('ShiftLeft')
      }
    }
  }
  return (
    <>
      <div
        className="absolute inset-y-0 left-0 w-2/5"
        onPointerDown={drag(true)}
      >
        <span className="stick">✥</span>
      </div>
      <div
        className="absolute inset-y-0 right-0 w-3/5"
        onPointerDown={drag(false)}
      />
      <button
        className="absolute left-4 bottom-4"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          g.keys.add('ShiftRight')
        }}
        onLostPointerCapture={() => g.keys.delete('ShiftRight')}
      >
        Sprint
      </button>
      <button
        aria-label="Pause"
        className="absolute top-4 right-4"
        onClick={back}
      >
        <Pause />
      </button>
      <button
        className="absolute right-4 bottom-4"
        onClick={() => action('Space')}
      >
        Jump
      </button>
    </>
  )
}
function ExteriorTouch() {
  const last=useRef<{x:number;y:number}|null>(null)
  return <div style={{position:'absolute',inset:0,touchAction:'none'}}
    onPointerDown={e=>{
      if ((e.target as Element).closest('button')) return
      last.current={x:e.clientX,y:e.clientY}
      e.currentTarget.setPointerCapture(e.pointerId)
    }}
    onPointerMove={e=>{
      if (!last.current) return
      look((e.clientX-last.current.x)*2,(e.clientY-last.current.y)*2)
      last.current={x:e.clientX,y:e.clientY}
    }}
    onPointerUp={()=>{last.current=null}} onPointerCancel={()=>{last.current=null}}>
    <button style={{position:'absolute',right:16,bottom:16,padding:'8px 12px',background:'#142c38',color:'#d1edf1',borderRadius:6}}
      onClick={()=>action('KeyC')}>Cockpit</button>
  </div>
}
function Hud() {
  const {
    stamp,
    room,
    held,
    prompt,
    seated,
    sleeping,
    hidden,
    exterior,
    config,
    feedback,
    event,
  } = useGame()
  if (exterior) return touch() ? <ExteriorTouch /> : null
  return (
    <div
      className="absolute inset-0 hud"
      onClick={(e) => {
        if (
          !touch() &&
          !document.pointerLockElement &&
          e.target === e.currentTarget
        )
          mode('play')
      }}
    >
      <div className="room" key={stamp}>
        {room}
      </div>
      <div className="aim" />
      <FlightPanel />
      <NetworkStatus />
      {touch() && <Touch />}
      <button
        className="icon absolute top-4 left-4"
        aria-label="Toggle sound"
        title="Sound mixer (M)"
        onClick={() => mode('mixer')}
      >
        {config.sound ? <Volume2 /> : <VolumeX />}
        {!touch() && 'M'}
      </button>
      <button className="icon absolute top-4 left-20" aria-label="Ship lighting"
        title="Ship lighting (L)" onClick={()=>mode('shipLighting')}>
        <Lightbulb /> {!touch() && 'L'}
      </button>
      {feedback && (
        <div key={event} className="room notice" role="status">
          {feedback}
        </div>
      )}
      <div className="actions">
        {prompt && (
          <button onClick={() => action('KeyE')}>
            <kbd>E</kbd>
            {hidden
              ? 'Leave closet'
              : sleeping || seated
                ? (g.p && prompt === 'pilotSeat' ? 'Leave pilot seat' : 'Get up')
                : prompt === 'locker' && g.p.locker ? 'Close wardrobe 01'
                  : prompt === 'closet2' && g.p.closet2 ? 'Close wardrobe 02'
                  : prompt === 'closet3' && g.p.closet3 ? 'Close wardrobe 03'
                  : prompt === 'spinner' && g.p.carried === 'spinner'
                    ? 'Spin held spinner'
                  : prompt === 'bridge' && g.p.bridge
                    ? 'Close scanner'
                    : props[prompt][0]}
          </button>
        )}
        {held && !seated && !sleeping && !hidden && (
          <button onClick={() => action('KeyG')}>
            <kbd>G</kbd>Drop {g.p.carried === 'spinner' ? 'spinner' : 'mug'}
          </button>
        )}
      </div>
    </div>
  )
}
function SleepVeil() {
  const sleeping=useGame(s=>s.sleeping && s.mode==='play')
  return <div className={'sleep-veil'+(sleeping?' sleeping':'')} aria-hidden={!sleeping}>
    {sleeping && <button onClick={()=>action('KeyE')}><kbd>E</kbd> Wake up</button>}
  </div>
}

function App() {
  const { mode: m, config } = useGame(),
    [loaded, setLoaded] = useState(false)
  useEffect(() => {
    const off = inputs()
    ready.then(() => setLoaded(true))
    return () => {
      off()
      disposeAudio()
    }
  }, [])
  const menu = m === 'menu'
  useEffect(()=>{if(menu) disconnect()},[menu])
  useEffect(()=>{
    window.addEventListener('pagehide',disconnect)
    return ()=>window.removeEventListener('pagehide',disconnect)
  },[])
  useEffect(() => {
    const canvas = document.querySelector('canvas')
    if (!canvas) return
    const locked = () => {
      if (document.pointerLockElement && m !== 'play' && m !== 'loading')
        document.exitPointerLock()
    }
    locked()
  }, [m])
  return (
    <div
      className="absolute inset-0"
      data-reduced={config.reduced}
      onClickCapture={(e) => {
        if ((e.target as Element).closest('button')) {
          unlock(config)
          tone(510, 0.055, 0.06, 770)
        }
      }}
    >
      <Canvas
        shadows="soft"
        frameloop={
          menu
            ? 'never'
            : m === 'shipLighting' ||
                m === 'bed' ||
                m === 'wardrobe' ||
                m === 'mixer' ||
                m === 'pad' ||
                m === 'pause' ||
                m === 'controls' ||
                m === 'settings'
              ? 'demand'
              : 'always'
        }
        camera={{ near: 0.035, far: 18000 }}
        gl={{ antialias: false, alpha: false }}
        dpr={Math.min(
          devicePixelRatio,
          { High: 1.6, Medium: 1, Low: 0.75 }[config.quality] ?? 1,
        )}
      >
        <Suspense fallback={null}>{loaded && <Scene sky={sky} />}</Suspense>
      </Canvas>
      {menu ? (
        <Title />
      ) : m === 'loading' ? (
        <div className="overlay">
          <Orbit /> Building Project Astra…
        </div>
      ) : m === 'play' ? (
        <Hud />
      ) : m === 'pad' ? (
        <Pad />
      ) : m === 'shipLighting' ? (
        <ShipLightingMenu />
      ) : m === 'bed' ? (
        <BedMenu />
      ) : m === 'wardrobe' ? (
        <WardrobeMenu />
      ) : m === 'mixer' ? (
        <Mixer />
      ) : m === 'lighting' ? (
        <LightControls />
      ) : m === 'laptop' ? (
        <Laptop />
      ) : (
        <Dialog />
      )}
      <SleepVeil />
    </div>
  )
}
createRoot(document.getElementById('root')!).render(<App />)






