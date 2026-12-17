import { assetUrl } from './assets'

let ctx: AudioContext,
  master: GainNode,
  hum: GainNode,
  spin: OscillatorNode,
  sg: GainNode,
  buffer: AudioBuffer
type Mix = {
  sound: boolean
  volume: number
  sfx: number
  music: number
  ambient: number
}
let driveTone: OscillatorNode, driveLevel: GainNode
let effects: GainNode,
  music: GainNode,
  ambient: GainNode,
  pad: GainNode,
  melodyTimer: ReturnType<typeof setInterval> | undefined,
  melodyActive = false,
  melodyStep = 0,
  voices = 0
const melody = [
  659.25, 0, 587.33, 523.25, 0, 440, 523.25, 0,
  587.33, 0, 659.25, 783.99, 0, 659.25, 587.33, 0,
  523.25, 0, 440, 392, 0, 440, 523.25, 0,
  587.33, 523.25, 440, 392, 0, 0, 0, 0,
]
function playMelody() {
  if (!ctx || !melodyActive || ctx.state !== 'running') return
  const note = melody[melodyStep++ % melody.length]
  if (!note) return
  // Soft bell with a rounded attack and a long release.
  for (const [ratio, level] of [[1, 0.025], [2, 0.005], [3, 0.002]]) {
    const o = ctx.createOscillator(), gain = ctx.createGain(), t = ctx.currentTime
    o.type = 'sine'
    o.frequency.value = note * ratio
    gain.gain.setValueAtTime(0, t)
    gain.gain.linearRampToValueAtTime(level, t + 0.075)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.35)
    o.connect(gain).connect(music)
    release(o, gain)
    o.start(t)
    o.stop(t + 1.36)
  }
}
function release(source: AudioScheduledSourceNode, ...nodes: AudioNode[]) {
  voices++
  source.onended = () => {
    voices--
    source.disconnect()
    for (const node of nodes) node.disconnect()
  }
}
export function mix(c: Mix) {
  if (!ctx) return
  for (const [node, value] of [
    [master, c.sound ? c.volume * 0.65 : 0],
    [effects, c.sfx],
    [music, c.music],
    [ambient, c.ambient],
  ] as const) {
    const t = ctx.currentTime
    node.gain.cancelScheduledValues(t)
    node.gain.setValueAtTime(node.gain.value, t)
    node.gain.linearRampToValueAtTime(value, t + 0.014)
  }
}
export function unlock(config: Mix) {
  if (!ctx) {
    ctx = new AudioContext()
    master = ctx.createGain()
    master.gain.value = 0
    master.connect(ctx.destination)
    effects = ctx.createGain()
    music = ctx.createGain()
    ambient = ctx.createGain()
    for (const node of [effects, music, ambient]) node.connect(master)
    // A quiet, slowly breathing chord bed for the ship's ambient score.
    pad = ctx.createGain()
    pad.gain.value = 0
    pad.connect(music)
    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = 620
    filter.Q.value = 0.35
    filter.connect(pad)
    for (const f of [130.81, 164.81, 196, 246.94, 261.62]) {
      const voice = ctx.createOscillator()
      const level = ctx.createGain()
      voice.type = 'sine'
      voice.frequency.value = f
      level.gain.value = 0.18
      voice.connect(level).connect(filter)
      voice.start()
    }
    const breath = ctx.createOscillator()
    const depth = ctx.createGain()
    breath.frequency.value = 0.075
    depth.gain.value = 110
    breath.connect(depth).connect(filter.frequency)
    breath.start()
    melodyTimer = setInterval(playMelody, 430)
    buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
    const samples = buffer.getChannelData(0)
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
    hum = ctx.createGain()
    hum.gain.value = 0
    hum.connect(ambient)
    for (const f of [47, 48.1, 94, 142]) {
      const o = ctx.createOscillator()
      o.frequency.value = f
      o.connect(hum)
      o.start()
    }
    // Low motor fundamental follows the flight throttle.
    driveTone = ctx.createOscillator()
    driveTone.type = 'triangle'
    driveTone.frequency.value = 38
    driveLevel = ctx.createGain()
    driveLevel.gain.value = 0
    const driveFilter = ctx.createBiquadFilter()
    driveFilter.type = 'lowpass'
    driveFilter.frequency.value = 180
    driveTone.connect(driveFilter).connect(driveLevel).connect(ambient)
    driveTone.start()
    spin = ctx.createOscillator()
    spin.type = 'triangle'
    sg = ctx.createGain()
    sg.gain.value = 0
    spin.connect(sg).connect(effects)
    spin.start()
  }
  ctx.resume()
  mix(config)
}
export function tone(
  f = 640,
  d = 0.08,
  v = 0.08,
  end = f,
  type: OscillatorType = 'sine',
  song = false,
) {
  if (!ctx || voices >= 28) return
  const o = ctx.createOscillator(),
    g = ctx.createGain(),
    t = ctx.currentTime
  o.type = type
  o.frequency.setValueAtTime(f, t)
  o.frequency.exponentialRampToValueAtTime(end, t + d)
  g.gain.setValueAtTime(0, t)
  g.gain.linearRampToValueAtTime(v * (song ? 0.35 : 0.3), t + Math.min(d * 0.3, 0.035))
  g.gain.exponentialRampToValueAtTime(0.0001, t + d)
  o.connect(g).connect(song ? music : effects)
  release(o, g)
  o.start()
  o.stop(t + d)
}
export function hiss(freq = 1800, d = 0.5, v = 0.14) {
  if (!ctx || voices >= 28) return
  const n = ctx.createBufferSource(),
    g = ctx.createGain(),
    filter = ctx.createBiquadFilter(),
    t = ctx.currentTime
  n.buffer = buffer
  filter.type = 'bandpass'
  filter.frequency.value = freq
  g.gain.setValueAtTime(0, t)
  g.gain.linearRampToValueAtTime(v * 0.065, t + Math.min(d * 0.4, 0.06))
  g.gain.exponentialRampToValueAtTime(0.001, t + d)
  n.connect(filter).connect(g).connect(effects)
  release(n, g, filter)
  n.start()
  n.stop(t + d)
}
export function ambience(active: boolean, speed: number, boosted = false, thrust = 0) {
  if (!ctx) return
  melodyActive = active
  const power = active ? Math.max(0, Math.min(1, thrust)) : 0
  driveTone.frequency.setTargetAtTime(38 + power * 58, ctx.currentTime, .18)
  driveLevel.gain.setTargetAtTime(power * .035, ctx.currentTime, .18)
  pad.gain.setTargetAtTime(active ? 0.085 : 0, ctx.currentTime, 1.8)
  hum.gain.setTargetAtTime(
    active ? (boosted ? 0.019 : 0.012) : 0,
    ctx.currentTime,
    0.1,
  )
  spin.frequency.value = 48 + speed * 8
  sg.gain.setTargetAtTime(active ? speed * 0.00045 : 0, ctx.currentTime, 0.06)
}
export function suspend(hidden: boolean) {
  if (ctx) hidden ? ctx.suspend() : ctx.resume()
}
export function disposeAudio() {
  if (melodyTimer) clearInterval(melodyTimer)
  melodyTimer = undefined
  melodyActive = false
  ctx?.close()
  ctx = undefined!
}

let radio: HTMLAudioElement | undefined
let radioGain: GainNode | undefined
let radioKey = -1
let radioIndex = 0
let lastRadioLevel = -1
const recordings = [assetUrl('audio/first-light.ogg'),assetUrl('audio/safe-space.ogg')]
export function radioPlayback(key: number, level=1) {
  if(!ctx) return
  if(key < 0) {
    radio?.pause()
    radioKey=-1
    lastRadioLevel=-1
    return
  }
  if(!radio) {
    radio=new Audio()
    radio.preload='none'
    radioGain=ctx.createGain()
    ctx.createMediaElementSource(radio).connect(radioGain).connect(music)
    radio.onended=()=>{
      if(radioKey===2 && radio) {
        radioIndex=1-radioIndex
        radio.src=recordings[radioIndex]
        void radio.play().catch(()=>{})
      }
    }
  }
  if(radioKey!==key) {
    radioKey=key
    radioIndex=key===2?0:key
    radio.src=recordings[radioIndex]
    radio.loop=key!==2
    void radio.play().catch(()=>{})
  }
  if(Math.abs(level-lastRadioLevel)>.015 || lastRadioLevel<0) {
    lastRadioLevel=level
    radioGain!.gain.setTargetAtTime(level*.72,ctx.currentTime,.12)
  }
}


