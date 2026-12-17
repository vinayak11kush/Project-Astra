/** Seamless procedural galactic dust panorama. Runs off the render thread. */
let seed=73191
function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const grid=Float32Array.from({length:65536},random)
function noise(x:number,y:number){
  const ix=Math.floor(x),iy=Math.floor(y)
  let u=x-ix,v=y-iy
  u=u*u*(3-2*u);v=v*v*(3-2*v)
  const a=(iy&255)*256,b=((iy+1)&255)*256,l=ix&255,r=(ix+1)&255
  return (grid[a+l]*(1-u)+grid[a+r]*u)*(1-v)+(grid[b+l]*(1-u)+grid[b+r]*u)*v
}
// Frequencies are integral multiples of the longitude period.
function fractal(x:number,y:number){
  let sum=0,amp=.53
  for(let i=0;i<6;i++){
    sum+=amp*noise(x,y)
    x=x*2+19.3;y=y*2+7.8;amp*=.5
  }
  return sum
}
const sat=(x:number)=>Math.max(0,Math.min(1,x))
onmessage=({data:[w,h]}:MessageEvent<number[]>)=>{
  const pixels=new Uint8Array(w*h*4)
  for(let j=0;j<h;j++){
    const v=j/h,lat=(v-.5)*Math.PI,cl=Math.cos(lat),sy=Math.sin(lat)
    for(let i=0;i<w;i++){
      const u=i/w,lon=u*Math.PI*2
      // A tilted great circle defines the galactic plane.
      const band=sy*.91+cl*(Math.sin(lon)*.33+Math.cos(lon)*.24)
      const x=u*256,y=v*110
      const warp=noise(x*.25,y*.25)*2+noise(x*.5+31,y*.5)*.8
      const broad=Math.exp(-Math.abs(band)*8)
      const core=.4+.6*Math.pow(Math.max(0,Math.cos(lon-1.3)),8)
      const dust=fractal(x+warp*2,y+warp*3)
      const fine=noise(x*8+warp*5,y*8)
      const lane=Math.exp(-Math.abs(band+(warp-1.4)*.045)*28)
      const filament=sat((dust-.31)*2.1)*(.64+.36*fine)
      const glow=broad*core*filament*(1-lane*.77)
      const haze=Math.pow(noise(x*.125+12,y*.125+25),3)*Math.exp(-Math.abs(band-.19)*9)
      const warm=core*broad
      const k=(j*w+i)*4,grain=(random()-.5)*2
      pixels[k]=Math.min(255,2+glow*(105+95*warm)+haze*31+grain)
      pixels[k+1]=Math.min(255,5+glow*(117+45*warm)+haze*35+grain)
      pixels[k+2]=Math.min(255,13+glow*(205-48*warm)+haze*85+grain)
      pixels[k+3]=255
    }
  }
  ;(self as unknown as {postMessage:(data:unknown,transfer:Transferable[])=>void}).postMessage({pixels,w,h},[pixels.buffer])
}
export {}
