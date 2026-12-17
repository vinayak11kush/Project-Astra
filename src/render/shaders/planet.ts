export const noise3 = `
vec3 mod289(vec3 x){return x-floor(x*(1./289.))*289.;}
vec4 mod289(vec4 x){return x-floor(x*(1./289.))*289.;}
vec4 permute(vec4 x){return mod289(((x*34.)+1.)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-.85373472095314*r;}
float snoise(vec3 v){
 const vec2 C=vec2(1./6.,1./3.); const vec4 D=vec4(0.,.5,1.,2.);
 vec3 i=floor(v+dot(v,C.yyy));vec3 x0=v-i+dot(i,C.xxx);
 vec3 g=step(x0.yzx,x0.xyz),l=1.-g;vec3 i1=min(g.xyz,l.zxy),i2=max(g.xyz,l.zxy);
 vec3 x1=x0-i1+C.xxx,x2=x0-i2+C.yyy,x3=x0-D.yyy;
 i=mod289(i);vec4 p=permute(permute(permute(i.z+vec4(0.,i1.z,i2.z,1.))+i.y+vec4(0.,i1.y,i2.y,1.))+i.x+vec4(0.,i1.x,i2.x,1.));
 float n_=1./7.;vec3 ns=n_*D.wyz-D.xzx;
 vec4 j=p-49.*floor(p*ns.z*ns.z);vec4 x_=floor(j*ns.z),y_=floor(j-7.*x_);
 vec4 x=x_*ns.x+ns.yyyy,y=y_*ns.x+ns.yyyy,h=1.-abs(x)-abs(y);
 vec4 b0=vec4(x.xy,y.xy),b1=vec4(x.zw,y.zw),s0=floor(b0)*2.+1.,s1=floor(b1)*2.+1.,sh=-step(h,vec4(0.));
 vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy,a1=b1.xzyw+s1.xzyw*sh.zzww;
 vec3 p0=vec3(a0.xy,h.x),p1=vec3(a0.zw,h.y),p2=vec3(a1.xy,h.z),p3=vec3(a1.zw,h.w);
 vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
 p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;
 vec4 m=max(.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.);
 m=m*m;return 42.*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}
float fbm(vec3 p){float s=0.,a=.52;for(int i=0;i<5;i++){s+=a*snoise(p);p=p*2.013+vec3(17.1,9.2,13.7);a*=.5;}return s;}
`

export const planetFragment = `${noise3}
uniform vec3 uSun;uniform float uTime;uniform float uSeed;
varying vec3 vNormal;varying vec3 vPosition;varying vec3 vView;
void main(){
 vec3 n=normalize(vNormal),p=normalize(vPosition);
 float continents=fbm(p*3.15+vec3(uSeed,0.,0.))+.24*fbm(p*8.4+vec3(4.));
 float land=smoothstep(-.085,.095,continents);
 float relief=fbm(p*19.+continents*2.6);
 float latitude=abs(p.y),alt=smoothstep(.28,.83,relief+land*.23);
 vec3 forest=mix(vec3(.035,.13,.108),vec3(.09,.29,.16),smoothstep(-.3,.4,relief));
 vec3 desert=mix(vec3(.36,.20,.085),vec3(.65,.40,.18),smoothstep(-.4,.42,relief));
 vec3 mountain=mix(vec3(.24,.30,.30),vec3(.55,.58,.55),smoothstep(-.45,.38,relief));
 float dry=smoothstep(.08,.46,fbm(p*5.3+vec3(7.,1.,0.)));
 vec3 landColor=mix(forest,desert,dry*.68);
 landColor=mix(landColor,mountain,smoothstep(.12,.57,relief)*.58);
 float ice=max(smoothstep(.79,.94,latitude),smoothstep(.43,.88,alt)*smoothstep(.4,.95,latitude));
 landColor=mix(landColor,vec3(.79,.87,.91),ice*.94);
 float oceanNoise=fbm(p*92.)*.022;
 vec3 ocean=mix(vec3(.006,.052,.11),vec3(.025,.205,.33),smoothstep(-.8,.8,fbm(p*4.+vec3(2.))));
 vec3 color=mix(ocean,landColor,land);
 vec3 L=normalize(uSun),V=normalize(vView);
 float ndl=dot(n,L),day=smoothstep(-.18,.15,ndl);
 float clouds=0.;
 #ifdef CLOUDS_ON
 vec3 warped=p*13.+vec3(fbm(p*4.),fbm(p*4.+7.),fbm(p*4.+13.))*1.5+vec3(uTime*.0018,0.,uTime*.0007);
 clouds=smoothstep(.37,.62,fbm(warped)+.12*fbm(warped*2.4));
 #endif
 float spec=pow(max(dot(reflect(-L,n),V),0.),mix(145.,13.,land))*smoothstep(.0,.12,ndl);
 float fresnel=pow(1.-max(dot(n,V),0.),4.);
 vec3 night=vec3(.0018,.006,.019)+ocean*.13;
 float cities=smoothstep(.77,.93,fbm(p*245.+fbm(p*38.)*3.))*land*(1.-day)*step(.32,fbm(p*56.));
 vec3 city=vec3(1.,.39,.105)*cities*.85;
 vec3 diffuse=color*(.115+day*(.31+.76*max(ndl,0.)))*(1.-clouds*.33);
 vec3 lit=mix(night+city,diffuse,day);
 lit+=vec3(.27,.53,.79)*fresnel*.13;
 lit+=vec3(1.,.79,.55)*spec*(1.-clouds)*.9;
 lit=mix(lit,vec3(.61,.76,.85)*(1.-max(ndl,0.)*.4),clouds*day*.56);
 gl_FragColor=vec4(lit,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`

export const cloudFragment = `${noise3}
uniform vec3 uSun;uniform float uTime;varying vec3 vNormal;varying vec3 vPosition;varying vec3 vView;
void main(){vec3 n=normalize(vNormal);vec3 p=normalize(vPosition);vec3 q=p*13.+vec3(fbm(p*4.),fbm(p*4.+7.),fbm(p*4.+13.))*1.35+vec3(uTime*.002,0.,uTime*.0008);float c=smoothstep(.38,.66,fbm(q)+.13*fbm(q*2.2));if(c<.025)discard;float ndl=dot(n,normalize(uSun));float light=.012+.988*smoothstep(-.10,.18,ndl)*max(ndl,.0);float fres=pow(1.-max(dot(n,normalize(vView)),0.),2.);gl_FragColor=vec4(vec3(.64,.79,.91)*(light+fres*.2),c*.72);}`

export const atmosphereFragment = `uniform vec3 uSun;varying vec3 vNormal;varying vec3 vView;void main(){vec3 n=normalize(vNormal),v=normalize(vView);float rim=pow(1.-abs(dot(n,v)),3.2);float day=dot(n,normalize(uSun));vec3 cool=vec3(.12,.42,1.);vec3 warm=vec3(1.,.36,.105);float terminator=exp(-abs(day)*7.);vec3 tint=mix(cool,warm,terminator*.82);float shell=smoothstep(-.1,.9,dot(n,normalize(uSun)));float alpha=(.16*rim+.31*rim*shell)*smoothstep(-.58,.08,day)+.11*rim*terminator;gl_FragColor=vec4(tint,alpha);}`

export const sunFragment = `varying vec2 vUv;
void main(){
 vec2 p=(vUv-.5)*2.; float r=length(p);
 float disk=1.-smoothstep(.49,.55,r);
 float corona=exp(-r*5.)*.7;
 vec3 col=mix(vec3(1.,.67,.32),vec3(1.,.95,.78),disk);
 float alpha=max(disk,corona);
 if(alpha<.005)discard;
 gl_FragColor=vec4(col*(1.+disk*1.5),alpha);
}`
export const haloFragment = `varying vec2 vUv;
void main(){
 vec2 p=(vUv-.5)*2.;float r=length(p);
 float halo=exp(-r*4.5)*.22;
 float rays=(exp(-abs(p.y)*90.)*exp(-abs(p.x)*4.)+
             exp(-abs(p.x)*90.)*exp(-abs(p.y)*5.))*.055;
 float a=(halo+rays)*(1.-smoothstep(.7,1.,r));
 if(a<.002)discard;
 gl_FragColor=vec4(1.,.56,.24,a);
}`

export const starsVertex = `attribute float aPhase;attribute float aMagnitude;attribute float aSeed;varying vec3 vColor;varying float vPhase;varying float vMag;varying float vSeed;void main(){vColor=color;vPhase=aPhase;vMag=aMagnitude;vSeed=aSeed;vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;gl_PointSize=clamp(aMagnitude*(22000./-mv.z),.7,5.2);}`
export const starsFragment = `uniform float uTime;uniform float uMotion;varying vec3 vColor;varying float vPhase;varying float vMag;varying float vSeed;void main(){vec2 p=gl_PointCoord-.5;float d=length(p);float twinkle=.78+.22*sin(uTime*(.7+vSeed*1.7)+vPhase)*uMotion;float disk=1.-smoothstep(.03,.46,d);float glow=exp(-d*d*24.)*.28;float a=(disk*.76+glow)*twinkle;if(a<.012)discard;gl_FragColor=vec4(vColor*(.56+vMag*.62),a);}`
