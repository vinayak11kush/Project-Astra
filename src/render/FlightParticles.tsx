import { useEffect, useMemo, useRef } from 'react'
import * as T from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { game, useGame } from '../model'

export function FlightParticles({count, reduced}:{count:number;reduced:boolean}) {
  const {camera}=useThree()
  const line=useRef<T.LineSegments>(null!)
  const geometry=useMemo(()=>{
    let seed=1947
    const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
    const positions=new Float32Array(count*6)
    const ends=new Float32Array(count*2), brightness=new Float32Array(count*2)
    for(let i=0;i<count;i++){
      const x=(random()-.5)*1400,y=(random()-.5)*900,z=(random()-.5)*1500
      const b=.4+random()*.6
      positions.set([x,y,z,x,y,z],i*6)
      ends[i*2]=0;ends[i*2+1]=1
      brightness[i*2]=b;brightness[i*2+1]=b
    }
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.BufferAttribute(positions,3))
    geo.setAttribute('aEnd',new T.BufferAttribute(ends,1))
    geo.setAttribute('aBrightness',new T.BufferAttribute(brightness,1))
    return geo
  },[count])
  const material=useMemo(()=>new T.ShaderMaterial({
    uniforms:{uTravel:{value:0},uPower:{value:0}},
    transparent:true,depthWrite:false,depthTest:true,toneMapped:false,
    vertexShader:[
      'attribute float aEnd; attribute float aBrightness;',
      'uniform float uTravel; uniform float uPower; varying float vAlpha;',
      'void main(){',
      'vec3 p=position; p.z=mod(p.z+uTravel*120.+750.,1500.)-750.;',
      'float dist=length(p);',
      'float fade=smoothstep(65.,100.,dist)*(1.-smoothstep(420.,700.,dist));',
      'p.z-=aEnd*(.12+uPower*6.);',
      'vAlpha=fade*aBrightness*min(uPower,1.)*(1.-aEnd*.75)*.62;',
      'gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }'
    ].join('\n'),
    fragmentShader:[
      'varying float vAlpha; void main(){',
      'gl_FragColor=vec4(.56,.84,1.,vAlpha);',
      '#include <colorspace_fragment>',
      '}'
    ].join('\n'),
  }),[])
  useEffect(()=>()=>geometry.dispose(),[geometry])
  useEffect(()=>()=>material.dispose(),[material])
  useFrame(()=>{
    line.current.visible=!reduced && !useGame.getState().exterior && game.drivePower>.005 && !document.hidden
    line.current.position.copy(camera.position)
    material.uniforms.uTravel.value=game.p.travel
    material.uniforms.uPower.value=game.drivePower
  })
  return <lineSegments ref={line} geometry={geometry} material={material} frustumCulled={false} renderOrder={-990}/>
}
