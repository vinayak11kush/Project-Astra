import { useState } from 'react'
import { joinRoom, makeRoomCode, savedServer, useMultiplayer } from './multiplayer'

export function MultiplayerMenu({close}:{close:()=>void}) {
  const [server,setServer]=useState(savedServer)
  const [name,setName]=useState('Crew')
  const [room,setRoom]=useState('')
  const [error,setError]=useState('')
  const [busy,setBusy]=useState(false)
  async function enter(create:boolean) {
    setError('');setBusy(true)
    const code=create?makeRoomCode():room
    if(create) setRoom(code)
    try {await joinRoom(server,code,name);close()}
    catch(e) {setError(e instanceof Error?e.message:'Unable to connect to the server.');setBusy(false)}
  }
  return <div className="overlay" role="dialog" aria-modal="true" aria-label="Multiplayer">
    <section>
      <label>Project Astra / Crew network</label>
      <h2>Multiplayer</h2>
      <form className="multiplayer-form" onSubmit={e=>{e.preventDefault();void enter(false)}} style={{display:'grid',gap:12}}>
        <label>Crew name<input value={name} maxLength={20} onChange={e=>setName(e.target.value)} /></label>
        <label>Server URL<input value={server} required placeholder="https://your-relay.example" onChange={e=>setServer(e.target.value)} /></label>
        <label>Room code<input value={room} maxLength={24} placeholder="Enter a crew room code" onChange={e=>setRoom(e.target.value.toUpperCase())} /></label>
        {error && <p role="alert">{error}</p>}
        <nav>
          <button type="submit" className="primary" disabled={busy || !room.trim()}>Join room</button>
          <button type="button" disabled={busy} onClick={()=>void enter(true)}>Create room</button>
          <button type="button" disabled={busy} onClick={close}>Back</button>
        </nav>
      </form>
      <p>Share the room code and server URL with your crew. Up to 8 players.</p>
    </section>
  </div>
}
export function NetworkStatus() {
  const {status,room,ids,error}=useMultiplayer()
  if(status==='offline') return error?<div role="status" className="room notice">{error}</div>:null
  return <div style={{position:'absolute',top:16,right:16,zIndex:4,padding:'6px 10px',background:'rgba(10,27,39,.85)',color:'#8ee7de',font:'12px monospace',borderRadius:5}}>
    {status==='online'?`CREW ${room} · ${ids.length+1}/8`:'Reconnecting to crew…'}
  </div>
}
