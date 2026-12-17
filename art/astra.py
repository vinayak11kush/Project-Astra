"""Run with Blender 4.5 in background mode. Coordinates use the game's Y-up frame."""
import bpy, math, json, random
from mathutils import Vector
from pathlib import Path
from math import sin, cos, pi, copysign
ROOT=Path(__file__).resolve().parents[1]
random.seed(2187)
bpy.ops.wm.read_factory_settings(use_empty=True)
V=Vector
tau=2*pi
materials=[]
for label,metal,rough in [('Porcelain',.32,.34),('Ballistic weave',.06,.74),('Titanium',.83,.29),('Photoluminescent',.12,.23),('Polarized visor',.75,.13)]:
    m=bpy.data.materials.new(label)
    m.use_nodes=True
    bs=m.node_tree.nodes['Principled BSDF']
    bs.inputs['Metallic'].default_value=metal
    bs.inputs['Roughness'].default_value=rough
    attr=m.node_tree.nodes.new('ShaderNodeVertexColor')
    attr.layer_name='Paint'
    m.node_tree.links.new(attr.outputs[0],bs.inputs['Base Color'])
    if label=='Photoluminescent':
        bs.inputs['Emission Color'].default_value=(.24,.87,1,1)
        bs.inputs['Emission Strength'].default_value=2.6
    materials.append(m)

def xyz(p):return (p[0],-p[2],p[1])
def tint(code):
    return tuple((int(code[i:i+2],16)/255)**2.2 for i in (0,2,4))+(1,)
W='c7cbd0';D='141e29';F='2c3d4c';M='758594';A='e67023';L='65ffff';B='0b1016';T='245166';I='ebe7db'
objects={}
def begin(name,pivot=(0,0,0),parent=None):
    global name_,origin,par,verts,faces,colors,indices
    name_=name;origin=V(pivot);par=parent
    verts=[];faces=[];colors=[];indices=[]
def finish():
    data=bpy.data.meshes.new(name_)
    data.from_pydata(verts,[],faces)
    used=sorted(set(indices))
    for m in used:data.materials.append(materials[m])
    for face,i in zip(data.polygons,indices):
        face.material_index=used.index(i)
        face.use_smooth=True
    ca=data.color_attributes.new(name='Paint',type='BYTE_COLOR',domain='POINT')
    for v,col in zip(ca.data,colors):v.color=col
    # Project in meters so brushed surfaces keep a consistent grain density.
    uv=data.uv_layers.new(name='Grain')
    for face in data.polygons:
        ax=max(range(3),key=lambda j:abs(face.normal[j]))
        for li in face.loop_indices:
            co=data.vertices[data.loops[li].vertex_index].co
            uv.data[li].uv=(co[(ax+1)%3]*2,co[(ax+2)%3]*2)
    data.update()
    obj=bpy.data.objects.new(name_,data)
    bpy.context.collection.objects.link(obj)
    if par:obj.parent=objects[par][0]
    obj.location=xyz(origin-(objects[par][1] if par else V((0,0,0))))
    objects[name_]=(obj,origin)
def surface(rows,color,mat=0,cap=True):
    first=len(verts);n=len(rows[0])
    for row in rows:
        for p in row:
            verts.append(xyz(V(p)-origin))
            colors.append(tint(color))
    for i in range(len(rows)-1):
        for j in range(n):
            u=first+i*n+j;v=first+i*n+(j+1)%n
            faces.append((u,u+n,v+n,v));indices.append(mat)
    if cap:
        last=len(verts)
        faces.extend([list(range(first,first+n)),list(range(last-1,last-n-1,-1))]);indices.extend([mat,mat])
def powr(x,s):return copysign(abs(x)**s,x)
def profile(p,rings,c,m=0,s=1,n=20,axis=None,warp=None):
    rows=[]
    for row in rings:
        h,w,d,*offset=row
        line=[]
        for j in range(n):
            t=tau*j/n
            pt=V((w*powr(cos(t),s),h,d*powr(sin(t),s)+(offset[0] if offset else 0)))
            if warp:pt=warp(pt,t)
            if axis:pt=axis@pt
            line.append(V(p)+pt)
        rows.append(line)
    surface(rows,c,m)
def shell(p,size,c,m=0,s=.32,b=.18,n=16,axis=None,warp=None):
    w,h,d=[i/2 for i in size]
    r=min(w,h,d)*b
    profile(p,[(-h,w-r,d-r),(-h+r*.31,w-.22*r,d-.22*r),(-h+r,w,d),(h-r,w,d),(h-.31*r,w-.22*r,d-.22*r),(h,w-r,d-r)],c,m,s,n,axis,warp)
def bulb(p,r,c,m=0,s=1,n=20):
    profile(p,[(r[1]*sin(i*pi/12),r[0]*cos(i*pi/12),r[2]*cos(i*pi/12)) for i in range(-5,6)],c,m,s,n)
def tube(path,r,c,m=2,n=8):
    path=list(map(V,path));rows=[]
    ref=V((0,0,1))
    for i,pt in enumerate(path):
        v=(path[min(i+1,len(path)-1)]-path[max(i-1,0)]).normalized()
        if abs(ref.dot(v))>.96:ref=V((1,0,0))
        a=v.cross(ref).normalized();ref=a.cross(v)
        rows.append([pt+r*(a*cos(j*tau/n)+ref*sin(j*tau/n)) for j in range(n)])
    surface(rows,c,m)
def rod(a,b,r,c,m=2,n=14):
    a=V(a);b=V(b)
    shell((a+b)*.5,(2*r,(b-a).length,2*r),c,m,1,.17,n,V((0,1,0)).rotation_difference((b-a).normalized()))
def rim(p,w,d,r,c,m=2,s=1):
    tube([(p[0]+w*powr(cos(i*tau/40),s),p[1],p[2]+d*powr(sin(i*tau/40),s)) for i in range(41)],r,c,m)
def pleats(p,w,d,count,dy):
    for j in range(count):
        shell((p[0],p[1]+j*dy,p[2]),(w+sin(j*4)*.006,dy*.79,d),F,1,.79,.8)
# Layered pressure suit with a load-bearing harness, air pack and hard-shell seals.
begin('Torso',(0,.93,0))
profile((0,0,0),[(.82,.154,.112),(.89,.202,.146),(.96,.197,.137),(1.05,.163,.117),(1.15,.172,.131),(1.29,.218,.147),(1.39,.248,.153),(1.46,.218,.123),(1.51,.129,.11)],F,1,.72)
pleats((0,1.024,0),.357,.256,6,.024)
shell((0,1.005,0),(.403,.081,.297),B,1,.68)
for j in range(10):
    a=j*tau/10
    shell((.188*cos(a),1.008,.143*sin(a)),(.076,.072,.057),M if j%3==0 else D,2,.41)
profile((0,0,-.005),[(1.168,.173,.139),(1.21,.19,.155),(1.37,.238,.175),(1.442,.228,.139),(1.475,.17,.115)],W,0,.65)
for y,r,c,m in [(1.465,.155,D,1),(1.489,.165,M,2),(1.514,.161,B,2),(1.529,.153,A,0)]:
    rod((0,y-.011,0),(0,y+.011,0),r,c,m,32)
shell((0,1.30,.164),(.342,.435,.169),D,2,.36,.53)
shell((0,1.317,.216),(.292,.363,.112),W,0,.32,.62)
shell((0,1.346,.271),(.209,.217,.024),F,2,.22,.62)
shell((0,1.419,.286),(.163,.018,.012),L,3)
for j in range(5):
    shell((0,1.272+j*.017,.29),(.14-.009*j,.008,.008),B,1)
shell((0,1.175,.275),(.172,.036,.015),A,0)
for i in [-1,1]:
    x=i*.165
    rod((x,1.135,.185),(x,1.398,.185),.037,M)
    for y in [1.155,1.305,1.386]:
        rod((x,y-.012,.185),(x,y+.012,.185),.04,D)
    tube([(i*.114,1.423,.205),(i*.151,1.472,.098),(i*.17,1.47,-.035),(i*.157,1.42,-.134),(i*.119,1.2,-.152),(i*.158,1.02,-.091)],.022,D,1)
    tube([(x,1.14,.216),(i*.18,1.08,.201),(i*.216,1.037,.136),(i*.219,1.03,.046),(i*.192,1.08,-.066)],.016,B,1)
    for y in [1.255,1.395]:
        rod((i*.091,y,.284),(i*.091,y,.294),.005,M,2,8)
finish()
begin('Helmet',(0,1.532,0),'Torso')
profile((0,1.53,0),[(0,.128,.136),(.033,.144,.159),(.122,.164,.184),(.21,.158,.171),(.267,.129,.144),(.303,.088,.099),(.318,.012,.023)],I,0,.85,36)
bulb((0,1.682,-.087),(.161,.13,.134),B,2,.86,32)
bulb((0,1.679,-.102),(.156,.117,.132),'344354',4,.87,32)
for i in [-1,1]:
    for x,r,c in [(.145,.078,D),(.159,.066,M),(.17,.056,W),(.177,.031,A)]:
        rod((i*x,1.659,0),(i*(x+.012),1.659,0),r,c,2 if c!=W else 0,24)
    tube([(i*.159,1.67,.035),(i*.135,1.67,.113),(i*.093,1.67,.164),(0,1.67,.188)],.012,D)
    tube([(i*.124,1.563,.101),(i*.079,1.574,.155),(0,1.574,.178)],.008,A)
shell((0,1.667,.182),(.141,.054,.028),D,2)
shell((0,1.667,.199),(.096,.013,.007),L,3)
finish()
for i in [-1,1]:
    side='L' if i<0 else 'R'
    x=.112*i
    begin('Hip'+side,(x,.915,0),'Torso')
    profile((x,0,0),[(.455,.079,.079),(.55,.089,.107),(.672,.105,.122),(.79,.108,.128),(.886,.104,.119),(.928,.075,.08)],F,1,.84)
    pleats((x,.493,0),.179,.204,4,.022)
    shell((x,.713,-.052),(.183,.259,.162),W,0,.67,.61)
    shell((x+i*.089,.733,.015),(.077,.176,.163),D,1,.44,.49)
    shell((x+i*.12,.75,.015),(.028,.102,.144),M,2)
    for y in [.645,.804]:rim((x,y,0),.111,.125,.013,D,1,.66)
    finish()
    begin('Knee'+side,(x,.483,0),'Hip'+side)
    bulb((x,.48,0),(.09,.097,.103),D,1)
    shell((x,.476,-.082),(.15,.15,.095),W,0,.61,.76)
    profile((x,0,0),[(.134,.075,.084),(.211,.081,.093),(.34,.094,.112,.011),(.419,.086,.097)],W,0,.71)
    shell((x,.311,.094),(.099,.197,.057),F,2,.56,.68)
    for y,c in [(.161,D),(.212,A),(.394,D)]:rim((x,y,0),.084,.103,.012,c,1,.75)
    pleats((x,.114,0),.171,.198,4,.017)
    shell((x,.052,-.051),(.184,.102,.328),B,1,.54,.57)
    shell((x,.101,-.059),(.175,.106,.309),F,1,.56,.68)
    shell((x,.085,-.153),(.181,.082,.149),D,2,.46,.69)
    for j in range(6):shell((x,.015,-.171+j*.049),(.181,.03,.029),B,1)
    finish()
    x=.264*i
    begin('Shoulder'+side,(x,1.39,0),'Torso')
    profile((x,0,0),[(1.062,.067,.075),(1.231,.085,.092),(1.37,.096,.109),(1.424,.073,.087)],D,1,.84)
    bulb((x,1.381,0),(.099,.104,.121),W,0,.86)
    shell((x,1.319,0),(.195,.056,.212),A,0,.82)
    pleats((x,1.14,0),.153,.169,6,.024)
    shell((x+i*.065,1.229,0),(.055,.132,.161),W,0,.54,.6)
    finish()
    begin('Elbow'+side,(x,1.078,0),'Shoulder'+side)
    bulb((x,1.077,0),(.078,.087,.081),B,1)
    profile((x,0,0),[(.814,.058,.059),(.91,.072,.076),(.996,.081,.084),(1.047,.069,.073)],I,0,.8)
    shell((x,.984,.066),(.087,.125,.038),F,2)
    for y,c in [(.819,D),(.851,A),(.882,M)]:rod((x,y-.013,0),(x,y+.013,0),.071,c)
    bulb((x,.758,0),(.059,.084,.066),D,1,.81)
    for j in range(4):
        rod((x,.756,.041-j*.026),(x-i*.018,.665,.041-j*.026),.016,F,1,8)
    bulb((x-i*.043,.752,-.048),(.029,.054,.033),B,1)
    finish()
# Fitted cabin furniture. Upholstery has deformed seam profiles.
def cloth(v,t):
    x,y,z=v
    return V((x,y+.014*sin(z*7+x)*cos(x*8)+.009*sin(x*19+z*3)*cos(z*7)+.004*cos(x*43-z),z+.017*sin(9*x)))
begin('Bunk')
x=-10.22
shell((x,.21,9.2),(1.73,.4,3.84),F,2,.26,.59,32)
shell((x,.398,9.2),(1.87,.123,3.99),M,2,.25,.39,32)
rim((x,.424,9.2),.934,1.995,.013,L,3,.25)
shell((x,.51,9.2),(1.82,.195,3.96),I,1,.23,.84,32)
shell((x,.633,9.56),(1.876,.2,3.26),T,1,.28,.92,56,warp=cloth)
for j in range(8):
    shell((x,.715,8.24+j*.371),(1.823,.114,.392),'346373',1,.33,.95,36,warp=cloth)
shell((x,.759,8.12),(1.851,.147,.43),'77979b',1,.24,.96,40,warp=cloth)
shell((x,.731,7.684),(1.389,.265,.76),I,1,.52,.94,48,warp=cloth)
for i in [-1,1]:
    tube([(x+i*.865,.461,7.34),(x+i*.865,.97,7.34),(x+i*.865,1.25,7.29),(x+i*.865,1.32,7.24)],.042,M)
for j in range(6):
    shell((x+(j-2.5)*.287,.914,7.27),(.283,.916,.178),D,1,.42,.95,24)
for i in [-1,1]:
    shell((x+i*.86,.26,10.08),(.064,.141,.62),D,1)
    for j in range(8):
        shell((x+i*.896,.26,9.83+j*.07),(.014,.109,.03),M)
finish()
for name,x,z,w,h,d in [('Laboratory',-7,5.78,4.6,.88,1.22),('Dining',6,7.4,3.4,.85,1.55),('Tea',-6,13.25,3,.85,1.45)]:
    begin(name)
    shape=.31 if name=='Laboratory' else .6
    shell((x,h-.091,z),(w-.04,.133,d-.034),D,2,shape,.54,44)
    rim((x,h-.087,z),w*.5-.014,d*.5-.01,.013,L,3,shape)
    shell((x,h-.032,z),(w,.064,d),W,0,shape,.39,48)
    for i in [-1,1]:
        a=x+i*w*.341
        shell((a,.051,z),(.71,.097,d*.83),D,2,.51,.85)
        profile((a,0,z),[(.082,.32,d*.36),(.16,.213,d*.25),(.45,.144,d*.17),(.58,.175,d*.21),(.74,.34,d*.38)],M,2,.51)
        for j in range(5):rim((a,.252+j*.046,z),.197-.012*j,d*(.23-.011*j),.016,D,2,.49)
    finish()
# A little greenery in a hydroponic cup.
for name,x,y,z in [('Fern',-5.095,.88,5.6),('Herbs',-7.05,.85,13.49),('Mint',5.96,.85,7.3)]:
    begin(name)
    profile((x,y,z),[(0,.099,.099),(.037,.119,.119),(.17,.153,.153),(.201,.15,.15),(.205,.139,.139)],I,0)
    rod((x,y+.203,z),(x,y+.21,z),.128,D,1)
    rim((x,y+.169,z),.152,.152,.008,A)
    for j in range(28):
        a=j*2.4
        length=random.uniform(.21,.48);out=random.uniform(.06,.265)
        path=[]
        for step in range(9):
            t=step/8
            reach=out*t**1.6
            center=V((x+cos(a)*reach,y+.192+length*t-.14*t**4,z+sin(a)*reach))
            side=V((-sin(a),0,cos(a)))*(.002+.036*sin(t*pi))
            path.append([center+side,center+V((0,.009,0)),center-side,center-V((0,.006,0))])
        surface(path,random.choice(['4d8c49','84ac54','246244','aabb63']),1)
    finish()
begin('Press')
shell((8.5,.498,12),(2.93,.16,.91),D,1,.26,.87,32)
rim((8.5,.506,12),1.462,.453,.009,A,1,.26)
shell((8.5,.36,12),(2.8,.104,.78),F,2)
for i in [-1,1]:
    x=8.5+i*1.17
    rod((x,.035,11.58),(x,.035,12.5),.062,D)
    rod((x,.035,12.4),(x,1.47,12.4),.055,M)
    rod((x,.035,11.61),(x,.35,12.33),.047,M)
    for j in range(3):
        a=8.5+i*(1.4+j*.12)
        rod((a-.052,1.5,12.4),(a+.052,1.5,12.4),.294-j*.023,D if j!=1 else A,1,32)
rod((6.53,1.5,12.4),(10.47,1.5,12.4),.034,M)
finish()
begin('PilotsSeat')
rod((0,0,-19.4),(0,.11,-19.4),.57,D,2,32)
rod((0,.08,-19.4),(0,.49,-19.4),.23,M)
for j in range(4):rim((0,.18+.055*j,-19.4),.24,.24,.023,F)
shell((0,.519,-19.4),(1.09,.161,1.22),M,2,.51,.47,32)
shell((0,.632,-19.4),(.99,.184,1.18),D,1,.59,.75,32)
profile((0,0,-19.05),[(.577,.514,.177),(.84,.462,.145,.042),(1.09,.372,.118,.091),(1.393,.493,.137,.12),(1.511,.351,.122,.136)],M,2,.53)
for j in range(6):
    shell((0,.762+.125*j,-19.195+.021*j),(.68+.1*cos(j),.144,.226),D,1,.4,.74)
shell((0,1.56,-18.99),(.59,.269,.328),D,1,.55,.81)
for i in [-1,1]:
    tube([(i*.4,.69,-19.81),(i*.44,.71,-19.25),(i*.45,1.36,-19.081),(i*.27,1.462,-19)],.042,A)
    rod((i*.529,.55,-19.4),(i*.529,.935,-19.4),.051,M)
    shell((i*.529,.934,-19.41),(.18,.117,.927),F,1,.53,.71)
finish()
# Architectural ribs. Each portal is a rounded chamfered pressure frame.
def arch(cx,cz,radius,top,side=False,wide=.11):
    for i in [-1,1]:
        def p(offset,height,depth=0):
            return (cx+depth,height,cz+offset*i) if side else (cx+offset*i,height,cz+depth)
        line=[(radius,0),(radius,top-.76),(radius-.038,top-.59),(radius-.13,top-.448),(radius-.51,top-.088),(radius-.68,top-.013),(radius-.812,top),(0,top)]
        tube([p(a,b) for a,b in line],wide,D,2,10)
        for sign in [-1,1]:
            tube([p(a,b,sign*wide*.83) for a,b in line],wide*.46,M,2,8)
            tube([p(a,b,sign*wide*1.24) for a,b in line[2:6]],wide*.092,L,3)
        tube([p(radius-.75*wide,y) for y in [.21,.56]],wide*.44,A,0)
for j,(x,z) in enumerate([(-2.5,10),(2.5,10),(-2.5,0),(-2.5,-10),(2.5,-10),(0,-15)]):
    begin('Lock'+str(j))
    arch(x,z,1.368,2.817,x!=0,.213)
    finish()
for j,z in enumerate([-13.64,-6.25,-3.56,3.56,6.25,13.64]):
    begin('Rib'+str(j))
    arch(0,z,2.29,3.5,False,.104)
    finish()
for j,(x,z) in enumerate([(-7,10),(7,10),(-7,0),(-7,-10),(7,-10),(0,-19)]):
    begin('Vault'+str(j))
    for sign in [-1,1]:
        arch(x,z+sign*(3.81 if x else 2.94),4.23 if x else 5.03,3.575,False,.097)
    finish()
begin('Astrograph')
for y,h,r,c,m in [(.085,.17,1.74,D,2),(.2,.12,1.62,M,2),(.407,.37,1.4,F,2),(.63,.21,1.59,M,2),(.758,.148,1.74,D,2),(.832,.023,1.52,T,4)]:
    rod((-7,y-h/2,0),(-7,y+h/2,0),r,c,m,56)
for h,r in [(.153,1.74),(.704,1.602),(.848,1.339),(.849,.58)]:rim((-7,h,0),r,r,.017,L,3)
for j in range(40):
    a=tau*j/40
    rod((-7+1.46*cos(a),.209,1.46*sin(a)),(-7+1.53*cos(a),.614,1.53*sin(a)),.049,D)
finish()
# Bridge and engineering stations have tapered plinths and exposed service tubing.
for j,(x,z,w,d) in enumerate([(-7,-4.15,5,1.2),(5.7,-14,3.7,1.3),(0,-21.5,6,1.25),(-4.45,-19,1.25,4),(4.45,-19,1.25,4)]):
    begin('Station'+str(j))
    h=1.17 if j==0 else 1.15
    shell((x,h-.091,z),(w,.166,d),F,2,.23,.74,40)
    rim((x,h-.056,z),w*.5,d*.5,.011,L,3,.23)
    shell((x,h-.019,z),(w-.055,.036,d-.042),D,2,.23,.53,40)
    for i in [-1,1]:
        u=x+i*w*.315 if w>d else x
        v=z+i*d*.315 if d>w else z
        profile((u,0,v),[(0,.45,.45),(.102,.461,.46),(.133,.388,.386),(.247,.312,.32),(.778,.241,.262),(.832,.284,.301),(.975,.462,.486)],M,2,.42,24)
        for a in range(6):
            r=.31-a*.011
            rim((u,.33+a*.064,v),r,r+.016,.025,F,2,.43)
        for k in [-1,1]:
            tube([(u+k*.31,.124,v+.239),(u+k*.273,.244,v+.26),(u+k*.266,.668,v+.29),(u+k*.301,.853,v+.281),(u+k*.314,1,v+.191)],.028,A if k==i else B)
    if w>d:
        shell((x,1.56,z-.445),(w*.795,.919,.157),D,2,.23,.54,40)
        for i in [-1,1]:
            rod((x+i*w*.384,1.211,z-.348),(x+i*w*.384,1.92,z-.348),.012,L,3)
    finish()
# Preserve an editable source as well as the runtime file.
bpy.context.scene.render.engine='CYCLES'
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'art'/'Astra.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(ROOT/'public'/'assets'/'astra.glb'),export_format='GLB',export_yup=True,export_vertex_color='ACTIVE',export_normals=True,export_materials='EXPORT')
print('Exported',len(objects),'assemblies')
