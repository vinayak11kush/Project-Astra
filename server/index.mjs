import http from 'node:http'
import { randomBytes, randomUUID } from 'node:crypto'

const port = Number(process.env.PORT || 3001)
const origins = (process.env.ALLOWED_ORIGINS || '*').split(',').map(s => s.trim())
const rooms = new Map()
const bools = new Set(['window','locker','closet2','closet3','panel','radio','board','map','bridge','navLights','flightScan'])
const nums = new Set(['lights','core','heading','throttle','travel'])
const validVector = (v, n) => Array.isArray(v) && v.length === n && v.every(x => typeof x === 'number' && Number.isFinite(x) && Math.abs(x) < 1e8)
function cleanPatch(input) {
  const out = {}
  if (!input || typeof input !== 'object') return out
  for (const [key, value] of Object.entries(input)) {
    if (bools.has(key) && typeof value === 'boolean') out[key] = value
    else if (nums.has(key) && Number.isFinite(value)) {
      if (key === 'throttle') out[key] = Math.max(0, Math.min(1, value))
      else if (key === 'lights') out[key] = Math.max(0, Math.min(7, Math.floor(value)))
      else if (key === 'core') out[key] = Math.max(0, Math.min(2, Math.floor(value)))
      else out[key] = Math.max(-1e7, Math.min(1e7, value))
    } else if ((key === 'mug' || key === 'spinner') && validVector(value, 3)) out[key] = value
    else if (key === 'reactors' && Array.isArray(value) && value.length === 3 && value.every(x => typeof x === 'boolean')) out[key] = value
  }
  return out
}
function cleanPose(p) {
  if (!p || !validVector([p.x,p.y,p.z,p.yaw],4)) return null
  return {x:Math.max(-15,Math.min(15,p.x)),y:Math.max(-.35,Math.min(4,p.y)),z:Math.max(-26,Math.min(18,p.z)),
    yaw:p.yaw,uniform:[0,1,2].includes(p.uniform)?p.uniform:0,seated:!!p.seated,piloting:!!p.piloting,carried:['mug','spinner'].includes(p.carried)?p.carried:null}
}
function send(res, status, body) {
  res.writeHead(status, {'Content-Type':'application/json','Cache-Control':'no-store'})
  res.end(JSON.stringify(body))
}
function broadcast(room, event, data, except) {
  const msg = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`
  for (const peer of room.peers.values()) if (peer.id !== except && peer.stream && !peer.stream.destroyed) {
    if (peer.stream.writableLength > 65536) peer.stream.destroy()
    else peer.stream.write(msg)
  }
}
async function body(req) {
  let data = ''
  for await (const chunk of req) {
    data += chunk
    if (data.length > 8192) throw new Error('Request too large')
  }
  return JSON.parse(data || '{}')
}
const server = http.createServer(async (req, res) => {
  const origin = req.headers.origin
  if (origin && !origins.includes('*') && !origins.includes(origin)) return send(res,403,{error:'Origin not allowed'})
  res.setHeader('Access-Control-Allow-Origin', origins.includes('*') ? '*' : (origin || origins[0] || 'null'))
  res.setHeader('Access-Control-Allow-Methods','GET, POST, OPTIONS')
  res.setHeader('Access-Control-Allow-Headers','Content-Type, Authorization')
  res.setHeader('Vary','Origin')
  if (req.method === 'OPTIONS') {res.writeHead(204); return res.end()}
  const url = new URL(req.url || '/', 'http://localhost')
  if (url.pathname === '/health') return send(res,200,{ok:true})
  const match = /^\/api\/rooms\/([A-Z0-9-]{4,24})\/(join|events|state|leave)$/.exec(url.pathname)
  if (!match) return send(res,404,{error:'Not found'})
  const [, code, route] = match
  try {
    let room = rooms.get(code)
    if (route === 'join' && req.method === 'POST') {
      const input = await body(req)
      room = rooms.get(code)
      if (!room) {
        if (rooms.size >= 200) return send(res,503,{error:'Server is full'})
        room = {peers:new Map(), shared:{}}
        rooms.set(code,room)
      }
      if (room.peers.size >= 8) return send(res,409,{error:'Room is full'})
      const id = randomUUID(), token = randomBytes(24).toString('hex')
      const name = String(input.name || 'Crew').replace(/[^a-zA-Z0-9 _-]/g,'').trim().slice(0,20) || 'Crew'
      room.peers.set(id,{id,token,name,seen:Date.now(),stream:null,pose:null,lastPost:0})
      return send(res,200,{id,token,shared:room.shared,peers:[...room.peers.values()].filter(p=>p.id!==id && p.pose).map(p=>({id:p.id,name:p.name,pose:p.pose}))})
    }
    const token = route === 'events' ? url.searchParams.get('token') : (req.headers.authorization || '').replace(/^Bearer /,'')
    const peer = room && [...room.peers.values()].find(p => p.token === token)
    if (!peer) return send(res,401,{error:'Session expired'})
    if (route === 'events' && req.method === 'GET') {
      peer.stream?.end()
      peer.stream = res
      peer.seen = Date.now()
      res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-cache, no-transform','Connection':'keep-alive','X-Accel-Buffering':'no'})
      res.write(': connected\n\n')
      const snapshot={shared:room.shared,peers:[...room.peers.values()].filter(p=>p.id!==peer.id && p.pose).map(p=>({id:p.id,name:p.name,pose:p.pose}))}
      res.write(`event: snapshot\ndata: ${JSON.stringify(snapshot)}\n\n`)
      req.on('close',()=>{if(peer.stream===res) peer.stream=null})
      return
    }
    if (route === 'state' && req.method === 'POST') {
      const input = await body(req), now = Date.now()
      if (now-peer.lastPost < 55) return send(res,429,{error:'Slow down'})
      peer.lastPost=now; peer.seen=now
      const pose=cleanPose(input.pose), patch=cleanPatch(input.patch)
      if (pose) {
        if (pose.piloting && room.pilot && room.pilot!==peer.id) return send(res,409,{error:'Pilot seat is occupied'})
        if (pose.carried && [...room.peers.values()].some(p=>p.id!==peer.id && p.pose?.carried===pose.carried))
          return send(res,409,{error:'Item is already held'})
        if (pose.piloting) room.pilot=peer.id
        else if (room.pilot===peer.id) room.pilot=null
        peer.pose=pose
        broadcast(room,'peer',{id:peer.id,name:peer.name,pose},peer.id)
      }
      if (room.pilot!==peer.id && Object.keys(room.shared).length) {
        for (const key of ['heading','throttle','travel','navLights','flightScan']) delete patch[key]
      }
      if (Object.keys(patch).length) {
        if (patch.reactors && room.shared.reactors) patch.reactors=patch.reactors.map((v,i)=>v || room.shared.reactors[i])
        Object.assign(room.shared,patch)
        broadcast(room,'shared',patch,peer.id)
      }
      return send(res,200,{ok:true})
    }
    if (route === 'leave' && req.method === 'POST') {
      peer.stream?.end();room.peers.delete(peer.id);if(room.pilot===peer.id) room.pilot=null;broadcast(room,'leave',{id:peer.id})
      if (!room.peers.size) rooms.delete(code)
      return send(res,200,{ok:true})
    }
    return send(res,405,{error:'Method not allowed'})
  } catch { if (!res.headersSent) send(res,400,{error:'Invalid request'}) }
})
const cleanup = setInterval(() => {
  const now=Date.now()
  for (const [code,room] of rooms) {
    for (const [id,peer] of room.peers) {
      if (now-peer.seen>45000) {
        peer.stream?.end();room.peers.delete(id);if(room.pilot===id) room.pilot=null;broadcast(room,'leave',{id})
      } else peer.stream?.write(': heartbeat\n\n')
    }
    if (!room.peers.size) rooms.delete(code)
  }
},15000)
cleanup.unref()
server.listen(port,'0.0.0.0',()=>console.log(`Project Astra relay listening on ${server.address().port}`))
