import { useEffect, useMemo, useRef } from 'react'
import * as T from 'three'
import { useFrame } from '@react-three/fiber'
import { remotePeers, useMultiplayer } from './multiplayer'

function RemoteAvatar({id,pilot}:{id:string;pilot:T.Object3D}) {
  const root=useRef<T.Group>(null!)
  const phase=useRef(0)
  const lastOutfit=useRef(-1)
  const avatar=useMemo(()=>{
    const model=pilot.clone(true)
    const suit=new Set<T.Material>(), clothes=new Set<T.Material>(), joints:Record<string,T.Object3D>={}
    const copies=new Map<T.Material,T.Material>()
    const civilian=model.getObjectByName('CivTorso')
    model.traverse(o=>{
      if(o.name) joints[o.name]=o
      if(!(o instanceof T.Mesh)) return
      let parent:T.Object3D|null=o, isCivil=false
      while(parent) {if(parent===civilian) {isCivil=true;break};parent=parent.parent}
      const copy=(m:T.Material)=>{
        let c=copies.get(m)
        if(!c) {c=m.clone();c.visible=true;copies.set(m,c)}
        ;(isCivil?clothes:suit).add(c)
        return c
      }
      o.material=Array.isArray(o.material)?o.material.map(copy):copy(o.material)
    })
    if(joints.FlickIndex) joints.FlickIndex.visible=false
    const held=new T.Group(), mug=new T.Group(), spinner=new T.Group()
    held.position.set(0,-.33,0)
    const cupMat=new T.MeshStandardMaterial({color:'#d09250',roughness:.7})
    const metal=new T.MeshStandardMaterial({color:'#55767d',roughness:.55,metalness:.35})
    const cup=new T.Mesh(new T.CylinderGeometry(.11,.10,.24,20),cupMat)
    cup.position.y=.12;mug.add(cup)
    const handle=new T.Mesh(new T.TorusGeometry(.065,.017,6,20),cupMat)
    handle.position.set(.11,.13,0);mug.add(handle)
    for(let i=0;i<3;i++) {
      const arm=new T.Mesh(new T.BoxGeometry(.055,.035,.20),metal)
      arm.position.set(Math.sin(i*Math.PI*2/3)*.09,0,Math.cos(i*Math.PI*2/3)*.09)
      arm.rotation.y=i*Math.PI*2/3;spinner.add(arm)
    }
    held.add(mug,spinner);joints.ElbowR?.add(held)
    model.position.set(0,.93,0);model.rotation.set(0,0,0)
    return {model,suit,clothes,joints,civilian,mug,spinner,extraGeo:[cup.geometry,handle.geometry,...spinner.children.map(o=>(o as T.Mesh).geometry)],
      extraMat:[cupMat,metal],materials:[...copies.values()]}
  },[pilot])
  const label=useMemo(()=>{
    const canvas=document.createElement('canvas');canvas.width=256;canvas.height=64
    const c=canvas.getContext('2d')!
    c.fillStyle='rgba(12,29,39,.88)';c.fillRect(2,2,252,60)
    c.fillStyle='#8ce4e1';c.font='bold 24px monospace';c.textAlign='center'
    c.fillText(remotePeers.get(id)?.name || 'Crew',128,40,238)
    const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace
    const material=new T.SpriteMaterial({map:texture,depthTest:true,transparent:true})
    return {texture,material}
  },[id])
  useEffect(()=>()=>{avatar.materials.forEach(m=>m.dispose());avatar.extraGeo.forEach(g=>g.dispose());avatar.extraMat.forEach(m=>m.dispose());label.texture.dispose();label.material.dispose()},[avatar,label])
  useFrame((_,delta)=>{
    const peer=remotePeers.get(id)
    if(!peer || !root.current) return
    const p=peer.pose, group=root.current, a=1-Math.exp(-Math.min(delta,.1)*13)
    avatar.mug.visible=p.carried==='mug';avatar.spinner.visible=p.carried==='spinner'
    const distance=Math.hypot(p.x-group.position.x,p.z-group.position.z)
    if(distance>4) group.position.set(p.x,p.y,p.z)
    else {group.position.x+= (p.x-group.position.x)*a;group.position.y+=(p.y-group.position.y)*a;group.position.z+=(p.z-group.position.z)*a}
    const diff=Math.atan2(Math.sin(p.yaw-group.rotation.y),Math.cos(p.yaw-group.rotation.y))
    group.rotation.y+=diff*a
    phase.current+=delta*Math.min(12,distance*70)
    const strength=Math.min(1,distance*12), joints=avatar.joints
    if(lastOutfit.current!==p.uniform) {
      lastOutfit.current=p.uniform
      avatar.suit.forEach(m=>m.visible=p.uniform===0)
      if(avatar.civilian) avatar.civilian.visible=p.uniform!==0
      avatar.clothes.forEach(m=>{m.visible=true})
    }
    for(const sign of [-1,1]) {
      const side=sign<0?'L':'R', swing=Math.sin(phase.current+(sign<0?0:Math.PI))*strength
      joints['Hip'+side]?.rotation.set(p.seated?1.49:swing*.48,0,0)
      joints['Knee'+side]?.rotation.set(p.seated?-1.46:-Math.max(0,swing)*.55,0,0)
      joints['Shoulder'+side]?.rotation.set(-swing*.36,0,sign*.10)
      joints['Elbow'+side]?.rotation.set(.3,0,0)
    }
    if(avatar.civilian) for(const joint of ['Helmet','ShoulderL','ShoulderR','ElbowL','ElbowR','HipL','HipR','KneeL','KneeR']) {
      if(joints['Civ'+joint] && joints[joint]) joints['Civ'+joint].quaternion.copy(joints[joint].quaternion)
    }
  })
  const p=remotePeers.get(id)?.pose
  return <group ref={root} position={p?[p.x,p.y,p.z]:[0,0,0]}>
    <primitive object={avatar.model}/>
    <sprite position={[0,2.17,0]} scale={[1.25,.31,1]} material={label.material}/>
  </group>
}
export function RemoteCrew({pilot}:{pilot:T.Object3D}) {
  const ids=useMultiplayer(s=>s.ids)
  return <group>{ids.map(id=><RemoteAvatar key={id} id={id} pilot={pilot}/>)}</group>
}
