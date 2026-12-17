import * as T from 'three'
import { game as g } from './model'

export function prepareModel(scene: T.Group, maps: T.Texture[], civilianScene: T.Group) {
  const normal = maps[3].clone(),
    rough = maps[5].clone()
  for (const t of [normal, rough]) {
    t.wrapS = t.wrapT = T.RepeatWrapping
    t.needsUpdate = true
  }
  let pilot!: T.Object3D
  scene.traverse((obj) => {
    if (obj.name === 'Torso') pilot = obj
    if (!(obj instanceof T.Mesh)) return
    obj.castShadow = true
    obj.receiveShadow = true
    const material = obj.material as T.MeshStandardMaterial
    if (
      material.name === 'Photoluminescent' ||
      material.name === 'Polarized visor'
    )
      return
    material.normalMap = normal
    material.roughnessMap = rough
    material.normalScale.setScalar(
      material.name === 'Ballistic weave' ? 0.84 : 0.21,
    )
    material.needsUpdate = true
  })
  if (!pilot) throw new Error('Missing astronaut root')
  scene.getObjectByName('Bunk')?.removeFromParent()
  const desk=scene.getObjectByName('Laboratory')
  if(desk) desk.position.x-=2.1
  scene.getObjectByName('Tea')?.removeFromParent()
  for(const name of ['Fern','Herbs']) scene.getObjectByName(name)?.removeFromParent()
  const suitMeshes: T.Mesh[] = []
  const suitFinishes = new Map<T.Material, T.MeshStandardMaterial>()
  pilot.traverse(o => {
    if (!(o instanceof T.Mesh) || Array.isArray(o.material)) return
    const original = o.material as T.MeshStandardMaterial
    let finish = suitFinishes.get(original)
    if (!finish) {
      finish = original.clone()
      // Keep the suit's shape and paint while removing glossy and glowing finishes.
      finish.metalness = 0
      finish.roughness = 1
      finish.roughnessMap = null
      finish.metalnessMap = null
      finish.envMapIntensity = 0
      if (finish instanceof T.MeshPhysicalMaterial) {
        finish.clearcoat = 0
        finish.sheen = 0
        finish.specularIntensity = 0
        finish.transmission = 0
      }
      finish.emissive.set(0x000000)
      finish.emissiveIntensity = 0
      finish.emissiveMap = null
      finish.normalScale.setScalar(.08)
      finish.needsUpdate = true
      suitFinishes.set(original, finish)
    }
    o.material = finish
  })
  pilot.traverse(o => { if (o instanceof T.Mesh) suitMeshes.push(o) })
  let last = 0
  const civilian = civilianScene.getObjectByName('CivTorso')
  if (!civilian) throw new Error('Missing civilian outfit')
  const joints = ['Helmet','ShoulderL','ShoulderR','ElbowL','ElbowR','HipL','HipR','KneeL','KneeR']
  const jointPairs = joints.map(name => [pilot.getObjectByName(name), civilian.getObjectByName('Civ'+name)] as const)
  const jacketMaterials = new Set<T.MeshStandardMaterial>()
  civilian.traverse(o => {
    if (!(o instanceof T.Mesh)) return
    o.castShadow = true
    o.receiveShadow = true
    const m = o.material as T.MeshStandardMaterial
    if (m.name === 'Flight jacket') jacketMaterials.add(m)
  })
  civilian.position.set(0,0,0)
  civilian.quaternion.identity()
  pilot.add(civilian)
  civilian.visible = false
  function syncCivilian() {
    if (!civilian!.visible) return
    for (const [source, target] of jointPairs) {
      if (source && target) target.quaternion.copy(source.quaternion)
    }
  }
  function outfit(value: number) {
    if (value === last) return
    last = value
    suitMeshes.forEach(o => {
      const materials = Array.isArray(o.material) ? o.material : [o.material]
      materials.forEach(m => { m.visible = value === 0 })
    })
    civilian!.visible = value !== 0
    jacketMaterials.forEach(m => m.color.set(value === 2 ? '#ac7849' : '#39767b'))
  }
  // An articulated index finger follows the right wrist during a spinner flick.
  const finger = new T.Group()
  finger.name = 'FlickIndex'
  const glove = new T.MeshStandardMaterial({color:'#344957',roughness:.72})
  const segment = (parent:T.Group, y:number, length:number) => {
    const mesh=new T.Mesh(new T.CapsuleGeometry(.012,length,4,10),glove)
    mesh.position.y=y
    mesh.castShadow=true
    parent.add(mesh)
  }
  finger.position.set(.026,-.315,-.022)
  segment(finger,-.022,.025)
  const tip = new T.Group()
  tip.position.y=-.043
  finger.add(tip)
  segment(tip,-.018,.019)
  pilot.getObjectByName('ElbowR')?.add(finger)
  finger.visible=false
  function animateFlick() {
    const t=Math.max(0,Math.min(1,(g.time-g.flickAt)/.48))
    const pulse=Math.sin(Math.PI*t)
    finger.visible=g.p.carried==='spinner'
    finger.rotation.x=-.35 + pulse*1.25
    tip.rotation.x=-.45 + pulse*.7
  }
  scene.remove(pilot)
  return { pilot, interior: scene, outfit, syncCivilian, animateFlick }
}

type Joints = Record<string, T.Object3D>
export function animateSuit() {
  let strength=0, run=0, forward=1, sideways=0
  return (o:Joints, sitting:number, dt:number, reduced:boolean, _position:T.Vector3, yaw:number) => {
    const damp=1-Math.exp(-Math.min(dt,.05)*14)
    const speed=Math.hypot(g.velocityX,g.velocityZ)
    const c=Math.cos(yaw), s=Math.sin(yaw)
    const localX=c*g.velocityX-s*g.velocityZ
    const localZ=s*g.velocityX+c*g.velocityZ
    strength=T.MathUtils.lerp(strength,Math.min(1,speed/1.65),damp)
    run=T.MathUtils.lerp(run,Math.max(0,Math.min(1,(speed-1.8)/2.85)),damp)
    forward=T.MathUtils.lerp(forward,speed>.05?-localZ/speed:0,damp)
    sideways=T.MathUtils.lerp(sideways,speed>.05?localX/speed:0,damp)
    const phase=T.MathUtils.lerp(g.prevWalk,g.walk,g.alpha)
    const fraction=.5-run*.14, sit=sitting?1:0
    const body=o.Torso
    const drop=.048*Math.cos(phase)**2*strength*(1-sit)
    body.position.y=.93-drop
    body.position.x=0
    body.rotation.set(-strength*(.018+run*.095)*(1-sit),
      Math.cos(phase)*.035*strength*(1-sit),-sideways*.018*strength*(1-sit))
    o.Helmet.rotation.set(T.MathUtils.clamp(-g.p.pitch*.48,-.38,.33),-body.rotation.y*.7,-body.rotation.z*.5)
    for(const sign of [-1,1]) {
      const side=sign<0?'L':'R'
      const cycle=((phase/(2*Math.PI)+(sign<0?.5:0))%1+1)%1
      const stance=cycle<fraction
      const u=stance?cycle/fraction:(cycle-fraction)/(1-fraction)
      const sweep=stance?2*u-1:1-2*u*u*(3-2*u)
      const lift=stance?0:Math.sin(Math.PI*u)**2
      const reach=Math.PI*fraction/g.gaitRate*strength
      const z=sweep*reach*forward
      // Keep feet on parallel tracks during forward walking.
      const x=-sweep*reach*sideways*.6
      const down=.894-drop-lift*strength*(.13+run*.12)
      const vertical=Math.hypot(down,x)
      const l1=.43,l2=.465,d=Math.min(l1+l2-.001,Math.hypot(vertical,z))
      const bend=-Math.acos(T.MathUtils.clamp((d*d-l1*l1-l2*l2)/(2*l1*l2),-1,1))
      const hip=Math.atan2(-z,vertical)-Math.atan2(l2*Math.sin(bend),l1+l2*Math.cos(bend))
      const thigh=o['Hip'+side],shin=o['Knee'+side]
      thigh.rotation.set(sit?1.49:hip,0,sit?sign*.025:Math.atan2(x,down))
      shin.rotation.set(sit?-1.46:bend,0,0)
      const arm=o['Shoulder'+side],elbow=o['Elbow'+side]
      const grip=g.p.held && sign===1
      const flickT=Math.max(0,Math.min(1,(g.time-g.flickAt)/.48))
      const pulse=g.p.carried==='spinner' && sign===1?Math.sin(Math.PI*flickT):0
      arm.rotation.set(grip?.26-pulse*.38:-.10+sweep*strength*forward*(.34+run*.36)*(1-sit),
        0,sign*(grip?.24:.10))
      elbow.rotation.set(grip?1.135+pulse*.18:.22+strength*(.10+run*.65),0,0)
    }
  }
}
