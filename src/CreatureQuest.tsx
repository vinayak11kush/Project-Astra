import { useEffect, useRef, useState } from 'react'
import { tone } from './audio'

const names=['Lumipod','Emberfin','Voltwing']
const colors=['#70d8b5','#f39759','#a89aef']
function terrain(x:number,y:number) {
  if(x<1||y<1||x>14||y>10)return 'tree'
  if(x>=12&&y>=6)return 'water'
  if(x>=2&&x<=5&&y>=1&&y<=3)return 'house'
  if(x===10&&y===3)return 'npc'
  if(x>=6&&x<=10&&y>=6&&y<=9)return 'grass'
  return 'path'
}
function creature(c:CanvasRenderingContext2D,x:number,y:number,k:number,s:number){
  c.save();c.translate(x,y);c.scale(s,s)
  const rect=(a:number,b:number,w:number,h:number,col:string)=>{c.fillStyle=col;c.fillRect(a,b,w,h)}
  const col=colors[k]
  rect(-8,10,19,3,'#26394a88')
  rect(-7,-4,16,13,'#253646');rect(-6,-5,14,12,col)
  rect(-6,-10,4,7,col);rect(3,-11,4,8,col)
  if(k===1){rect(8,-2,5,5,'#ef7045');rect(11,-6,3,5,'#ffd273')}
  if(k===2){rect(-12,-5,5,3,col);rect(8,-7,5,4,col)}
  rect(-4,-2,3,4,'#203042');rect(3,-2,3,4,'#203042')
  rect(-4,-2,1,1,'#fff1ce');rect(3,-2,1,1,'#fff1ce')
  rect(-2,4,5,1,'#40505a');rect(-7,8,5,3,col);rect(4,8,5,3,col)
  c.restore()
}
export function CreatureQuest(){
  const [starter,choose]=useState(0)
  const [pos,move]=useState([7,4])
  const [battle,setBattle]=useState(false)
  const [hp,H]=useState(100),[enemy,E]=useState(100)
  const [rival,R]=useState(1),[xp,X]=useState(0)
  const [message,M]=useState('Explore the valley. Walk through tall grass to meet creatures.')
  const [started,S]=useState(false)
  const steps=useRef(0),canvas=useRef<HTMLCanvasElement>(null)
  function step(dx:number,dy:number) {
    if(!started||battle)return
    const x=pos[0]+dx,y=pos[1]+dy,t=terrain(x,y)
    if(['tree','water','house','npc'].includes(t))return
    move([x,y]);steps.current++
    if(t==='grass'&&steps.current%3===0){
      R((starter+1+Math.floor(steps.current/3))%3);E(100);setBattle(true)
      M('A wild creature appeared!');tone(760,.18)
    } else if(x===3&&y===4){H(100);M('Clinic: your creature is fully rested.')}
  }
  function talk(){
    if(!started||battle)return
    if(Math.abs(pos[0]-10)+Math.abs(pos[1]-3)<=2)M('Ranger: the tall grass is full of friendly creatures.')
    else if(Math.abs(pos[0]-3)+Math.abs(pos[1]-4)<=2){H(100);M('Clinic: HP restored.')}
    else M('Explore the valley and visit the clinic.')
  }
  function attack(moveId:number){
    const power=[27,19,8,0][moveId]+(moveId===0&&((starter+1)%3===rival)?7:0)
    const remaining=Math.max(0,enemy-power)
    E(remaining);tone(480+moveId*130,.12)
    if(!remaining){X(xp+1);H(Math.min(100,hp+12));M('Victory! Experience gained.');return}
    const next=Math.max(0,Math.min(100,hp+(moveId===3?22:0)-(moveId===2?5:15)))
    H(next);M(moveId===2?'Guard reduced the hit.':moveId===3?'Restored some HP.':'The wild creature counterattacked.')
    if(!next){H(100);setBattle(false);move([3,4]);M('Your creature recovered at the clinic.')}
  }
  useEffect(()=>{
    const onKey=(e:KeyboardEvent)=>{
      const d:Record<string,number[]>={ArrowUp:[0,-1],KeyW:[0,-1],ArrowDown:[0,1],KeyS:[0,1],ArrowLeft:[-1,0],KeyA:[-1,0],ArrowRight:[1,0],KeyD:[1,0]}
      if(d[e.code]){e.preventDefault();step(d[e.code][0],d[e.code][1])}
      if(e.code==='KeyE')talk()
    }
    window.addEventListener('keydown',onKey);return()=>window.removeEventListener('keydown',onKey)
  })
  useEffect(()=>{
    const c=canvas.current!.getContext('2d')!
    c.imageSmoothingEnabled=false
    const box=(x:number,y:number,w:number,h:number,col:string)=>{c.fillStyle=col;c.fillRect(x,y,w,h)}
    if(battle){
      box(0,0,320,240,'#c3dbb0');box(0,96,320,144,'#91b889')
      box(174,78,125,10,'#709c74');box(17,165,147,12,'#709c74')
      creature(c,234,58,rival,3.2);creature(c,86,139,starter,4)
      box(7,8,123,29,'#29404a');box(13,25,104,5,'#567366');box(13,25,104*enemy/100,5,'#82e9a4')
      box(188,124,125,29,'#29404a');box(194,141,110,5,'#567366');box(194,141,110*hp/100,5,'#82e9a4')
      c.fillStyle='#e8f0d8';c.font='bold 10px monospace';c.fillText(names[rival],15,20);c.fillText(names[starter],195,137)
      box(0,190,320,50,'#29404a');c.fillStyle='#e8f0d8';c.fillText(message.slice(0,48),9,211)
      return
    }
    for(let y=0;y<12;y++)for(let x=0;x<16;x++){
      const a=x*20,b=y*20,t=terrain(x,y)
      box(a,b,20,20,t==='water'?'#438ca2':t==='path'?'#c0ad83':'#80a874')
      if(t==='tree'){box(a+8,b+11,4,8,'#674c38');box(a+2,b+3,16,11,'#315c4b');box(a+5,b,10,10,'#4a7855')}
      if(t==='grass'){for(let j=0;j<4;j++){box(a+2+j*4,b+7+(j%2)*5,2,6,'#4f845a');box(a+3+j*4,b+5+(j%2)*5,1,4,'#648d61')}}
      if(t==='water'){box(a+3,b+6,10,2,'#77b4bd');box(a+9,b+15,8,1,'#77b4bd')}
      if(t==='path'){box(a+4,b+8,2,2,'#a99771');box(a+14,b+15,2,1,'#d2bd92')}
    }
    box(38,23,84,53,'#56484b');box(41,34,78,39,'#e4d0a1')
    box(36,21,88,15,'#a3544b');box(43,16,74,10,'#b96351')
    box(64,47,15,26,'#52616a');box(91,44,17,13,'#688b9b')
    box(70,30,17,13,'#f0d7a5');box(76,31,5,11,'#b34d42');box(73,34,11,5,'#b34d42')
    function person(x:number,y:number,col:string){
      box(x-5,y-8,10,6,'#503c34');box(x-4,y-3,8,6,'#d5a17b')
      box(x-5,y+3,10,8,col);box(x-4,y+11,3,4,'#374052');box(x+1,y+11,3,4,'#374052')
    }
    person(210,68,'#77669f');person(pos[0]*20+10,pos[1]*20+8,'#b65143')
  },[pos,battle,hp,enemy,rival,starter,message])
  return <div className="arc-game">
    <label>ASTRA CREATURE QUEST · VALLEY · XP {xp}</label>
    <canvas ref={canvas} width="320" height="240" style={{imageRendering:'pixelated'}}/>
    <p>{message}</p>
    {!started ? <><div className="arc-buttons">{names.map((n,i)=><button key={n} className={i===starter?'primary':''} onClick={()=>choose(i)}>{n}</button>)}</div>
      <button onClick={()=>S(true)}>Enter valley</button></> :
      battle ? enemy===0 ? <button onClick={()=>{setBattle(false);M('Back in the valley.')}}>Continue exploring</button> :
      <div className="arc-buttons">{['Strike','Quick hit','Guard','Rest'].map((n,i)=><button key={n} onClick={()=>attack(i)}>{n}</button>)}</div> :
      <><div className="arc-buttons">{[[0,-1,'↑'],[-1,0,'←'],[0,1,'↓'],[1,0,'→']].map(([x,y,n])=><button key={String(n)} onClick={()=>step(Number(x),Number(y))}>{n}</button>)}</div><button onClick={talk}>Talk / use clinic</button></>}
  </div>
}

