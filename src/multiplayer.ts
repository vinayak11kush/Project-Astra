import { create } from 'zustand'
import { action, game, start, useGame } from './model'

type Pose = {x:number;y:number;z:number;yaw:number;uniform:number;seated:boolean;piloting:boolean;carried:'mug'|'spinner'|null}
export type Peer = {id:string;name:string;pose:Pose}
const sharedKeys = ['window','locker','closet2','closet3','panel','radio','board','map','bridge','core','lights','reactors','heading','throttle','travel','navLights','flightScan','mug','spinner'] as const
const flightKeys = new Set<string>(['heading','throttle','travel','navLights','flightScan'])
export const remotePeers = new Map<string, Peer>()
export const useMultiplayer = create(()=>({status:'offline' as 'offline'|'connecting'|'online'|'reconnecting',room:'',ids:[] as string[],error:''}))
let session: {base:string;room:string;id:string;token:string;events:EventSource;timer:number;posting:boolean}|null = null
let lastShared: Record<string,string> = {}
const updateIds=()=>useMultiplayer.setState({ids:[...remotePeers.keys()]})
function updateHeld() {
  game.remoteHeld.clear()
  for(const peer of remotePeers.values()) if(peer.pose.carried) game.remoteHeld.add(peer.pose.carried)
}
function putPeer(peer:Peer) {
  if (!peer || typeof peer.id!=='string' || !peer.pose || !Number.isFinite(peer.pose.x)) return
  const existing=remotePeers.get(peer.id)
  if(existing) { Object.assign(existing.pose,peer.pose); existing.name=peer.name }
  else { remotePeers.set(peer.id,peer); updateIds() }
  updateHeld()
}
function applyShared(shared:Record<string,unknown>) {
  if(!shared || typeof shared!=='object') return
  for(const key of sharedKeys) if(key in shared) {
    Object.assign(game.p,{[key]:shared[key]})
    lastShared[key]=JSON.stringify(shared[key])
  }
}
function endpoint(base:string,room:string,route:string) { return `${base}/api/rooms/${room}/${route}` }
export function defaultServer() {
  return import.meta.env.VITE_MULTIPLAYER_URL || (import.meta.env.DEV ? 'http://localhost:3001' : '')
}
export function savedServer() {
  try {return localStorage.getItem('astra.multiplayerServer') || defaultServer()} catch {return defaultServer()}
}
function validBase(raw:string) {
  const url=new URL(raw.trim())
  if(url.protocol!=='https:' && !(url.protocol==='http:' && ['localhost','127.0.0.1'].includes(url.hostname)))
    throw new Error('Use HTTPS for a public multiplayer server.')
  if(url.search || url.hash || url.username || url.password) throw new Error('Enter a server URL without credentials or query parameters.')
  return url.href.replace(/\/$/,'')
}
function pose():Pose {
  const p=game.p, s=useGame.getState()
  return {x:s.piloting?0:s.bedSitting?-9.1:s.seated?8.5:p.x,
    y:s.seated?(s.piloting?-.22:s.bedSitting?-.16:-.297):p.y,
    z:s.piloting?-19.4:s.bedSitting?10.67:s.seated?11.62:p.z,
    yaw:s.seated?0:p.yaw,uniform:p.uniform,seated:s.seated,piloting:s.piloting,carried:p.carried}
}
async function publish() {
  const s=session
  if(!s || s.posting) return
  const patch:Record<string,unknown>={}
  for(const key of sharedKeys) {
    if(flightKeys.has(key) && !useGame.getState().piloting && key in lastShared) continue
    const value=game.p[key], encoded=JSON.stringify(value)
    if(lastShared[key]!==encoded) patch[key]=value
  }
  s.posting=true
  const sent=Object.fromEntries(Object.entries(patch).map(([key,value])=>[key,JSON.stringify(value)]))
  try {
    const res=await fetch(endpoint(s.base,s.room,'state'),{method:'POST',headers:{'Content-Type':'application/json',Authorization:`Bearer ${s.token}`},body:JSON.stringify({pose:pose(),patch})})
    if(session!==s) return
    if(res.status===409) {
      const conflict=await res.json()
      if(conflict.error==='Item is already held') {
        game.p.carried=null;game.p.held=false
        useGame.setState({held:false,feedback:'Item already held by another crew member',event:Date.now()})
      } else {
        if(useGame.getState().piloting) action('KeyE')
        useGame.setState({feedback:'Pilot seat occupied',event:Date.now()})
      }
      return
    }
    if(res.status===401) {disconnect();useMultiplayer.setState({error:'Room session expired'});return}
    if(!res.ok) throw new Error('Connection interrupted')
    for(const [key,value] of Object.entries(sent)) lastShared[key]=value
    if(useMultiplayer.getState().status==='reconnecting') useMultiplayer.setState({status:'online',room:s.room})
  } catch { if(session===s) useMultiplayer.setState({status:'reconnecting'}) }
  finally {s.posting=false}
}
async function pump(s:NonNullable<typeof session>) {
  await publish()
  if(session===s) s.timer=window.setTimeout(()=>void pump(s),100)
}
export async function joinRoom(rawBase:string,rawRoom:string,name:string) {
  const base=validBase(rawBase), room=rawRoom.trim().toUpperCase()
  if(!/^[A-Z0-9-]{4,24}$/.test(room)) throw new Error('Room code must be 4–24 letters, numbers or hyphens.')
  useMultiplayer.setState({status:'connecting',error:''})
  try {
    const res=await fetch(endpoint(base,room,'join'),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name}),signal:AbortSignal.timeout(10000)})
    const data=await res.json()
    if(!res.ok) throw new Error(data.error || 'Could not join room')
    try {localStorage.setItem('astra.multiplayerServer',base)} catch {}
    remotePeers.clear();lastShared={}
    for(const peer of data.peers as Peer[]) putPeer(peer)
    const events=new EventSource(endpoint(base,room,'events')+'?token='+encodeURIComponent(data.token))
    session={base,room,id:data.id,token:data.token,events,timer:0,posting:false}
    start(false)
    applyShared(data.shared)
    events.addEventListener('snapshot',e=>{
      const snapshot=JSON.parse((e as MessageEvent).data)
      remotePeers.clear();game.remoteHeld.clear()
      for(const peer of snapshot.peers as Peer[]) putPeer(peer)
      updateIds();applyShared(snapshot.shared)
      useMultiplayer.setState({status:'online',room})
    })
    events.addEventListener('peer',e=>putPeer(JSON.parse((e as MessageEvent).data)))
    events.addEventListener('shared',e=>applyShared(JSON.parse((e as MessageEvent).data)))
    events.addEventListener('leave',e=>{remotePeers.delete(JSON.parse((e as MessageEvent).data).id);updateIds();updateHeld()})
    events.onerror=()=>{if(session) useMultiplayer.setState({status:'reconnecting'})}
    void pump(session)
  } catch(error) {
    useMultiplayer.setState({status:'offline'})
    throw error
  }
}
export function disconnect() {
  const s=session
  if(s) {
    session=null;window.clearTimeout(s.timer);s.events.close()
    void fetch(endpoint(s.base,s.room,'leave'),{method:'POST',headers:{Authorization:`Bearer ${s.token}`},keepalive:true}).catch(()=>{})
  }
  remotePeers.clear();game.remoteHeld.clear();lastShared={}
  useMultiplayer.setState({status:'offline',room:'',ids:[]})
}
export function makeRoomCode() {
  const bytes=crypto.getRandomValues(new Uint8Array(6))
  return [...bytes].map(n=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[n%32]).join('')
}
