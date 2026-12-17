"""Build the articulated civilian crew outfit in Blender."""
import bpy, math, random
from mathutils import Vector
from pathlib import Path
from math import sin,cos,pi
root=Path(__file__).resolve().parents[1]
bpy.ops.wm.open_mainfile(filepath=str(root/'art/Astra.blend'))
names=['Torso','Helmet','ShoulderL','ShoulderR','ElbowL','ElbowR','HipL','HipR','KneeL','KneeR']
bpy.context.view_layer.update()
piv={n:bpy.data.objects[n].matrix_world.translation.copy() for n in names}
bpy.ops.wm.read_factory_settings(use_empty=True)
random.seed(42)
def mat(n,c,r=.7,m=0):
 a=bpy.data.materials.new(n);a.diffuse_color=(*c,1);a.use_nodes=True
 p=a.node_tree.nodes.get('Principled BSDF')
 p.inputs['Base Color'].default_value=(*c,1);p.inputs['Roughness'].default_value=r;p.inputs['Metallic'].default_value=m
 return a
skin=mat('Skin / warm',(.47,.245,.145))
lip=mat('Lips',(.29,.115,.09))
hair=mat('Hair',(.029,.019,.016),.85)
eye=mat('Iris',(.04,.065,.061),.28)
white=mat('Sclera',(.62,.53,.43))
jacket=mat('Flight jacket',(.075,.22,.24),.77)
rib=mat('Jacket rib knit',(.032,.075,.08),.9)
shirt=mat('Undershirt',(.32,.34,.32))
pants=mat('Cargo twill',(.064,.086,.11),.92)
seam=mat('Stitching',(.19,.24,.23))
boot=mat('Boot leather',(.035,.041,.045),.48)
zipper=mat('Hardware',(.42,.44,.43),.3,.78)
joints={}
parents={'Torso':None,'Helmet':'Torso','ShoulderL':'Torso','ShoulderR':'Torso','ElbowL':'ShoulderL','ElbowR':'ShoulderR','HipL':'Torso','HipR':'Torso','KneeL':'HipL','KneeR':'HipR'}
for n in names:
 o=bpy.data.objects.new('Civ'+n,None);bpy.context.collection.objects.link(o)
 o.empty_display_size=.025
 if parents[n]:
  o.parent=joints[parents[n]]
  o.location=piv[n]-piv[parents[n]]
 else:o.location=piv[n]
 joints[n]=o
def attach(o,n,material):
 o.data.materials.append(material)
 bpy.context.view_layer.update()
 world=o.matrix_world.copy()
 o.parent=joints[n]
 o.matrix_parent_inverse=joints[n].matrix_world.inverted()
 o.matrix_world=world
 if o.type=='MESH':
  for f in o.data.polygons:f.use_smooth=True
 return o
def blob(n,loc,scale,material):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=24,ring_count=16,location=loc)
 o=bpy.context.object;o.scale=scale
 return attach(o,n,material)
def box(n,loc,dim,material):
 bpy.ops.mesh.primitive_cube_add(size=1,location=loc)
 o=bpy.context.object;o.scale=dim
 bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
 b=o.modifiers.new('Soft sewn edges','BEVEL');b.width=min(dim)*.3;b.segments=3
 bpy.ops.object.modifier_apply(modifier=b.name)
 return attach(o,n,material)
def tube(n,points,r,material):
 c=bpy.data.curves.new('Seam','CURVE');c.dimensions='3D';c.resolution_u=12;c.bevel_depth=r;c.bevel_resolution=3
 s=c.splines.new('BEZIER');s.bezier_points.add(len(points)-1)
 for p,co in zip(s.bezier_points,points):
  p.co=co;p.handle_left_type='AUTO';p.handle_right_type='AUTO'
 o=bpy.data.objects.new('Piping',c);bpy.context.collection.objects.link(o)
 bpy.context.view_layer.objects.active=o;o.select_set(True)
 bpy.ops.object.convert(target='MESH');o=bpy.context.object
 return attach(o,n,material)
def loft(n,rows,material):
 verts=[];faces=[];N=32
 for z,rx,ry,cy in rows:
  for i in range(N):
   a=2*pi*i/N
   verts.append((rx*cos(a),cy+ry*sin(a),z))
 for j in range(len(rows)-1):
  for i in range(N):
   a=j*N+i;b=j*N+(i+1)%N
   faces.append((a,b,b+N,a+N))
 data=bpy.data.meshes.new('Tailored surface');data.from_pydata(verts,[],faces);data.update()
 o=bpy.data.objects.new('Tailored surface',data);bpy.context.collection.objects.link(o)
 return attach(o,n,material)
loft('Torso',[(.82,.17,.115,0),(.9,.20,.14,0),(1.04,.165,.118,0)],pants)
loft('Torso',[(1.0,.176,.129,0),(1.08,.174,.13,0),(1.23,.198,.144,0),(1.38,.246,.151,0),(1.45,.19,.122,0),(1.49,.105,.09,0)],jacket)
loft('Torso',[(.99,.177,.131,0),(1.035,.177,.131,0)],rib)
blob('Torso',(0,0,1.51),(.071,.075,.105),skin)
loft('Torso',[(1.44,.107,.102,0),(1.51,.105,.098,0)],rib)
tube('Torso',[(0,-.132,1.04),(0,-.145,1.23),(0,-.155,1.37),(0,-.096,1.48)],.005,zipper)
box('Torso',(0,-.106,1.463),(.018,.015,.027),zipper)
for s in [-1,1]:
 box('Torso',(s*.126,-.124,1.23),(.11,.03,.12),jacket)
 tube('Torso',[(s*.073,-.144,1.28),(s*.13,-.148,1.29),(s*.177,-.12,1.28)],.003,seam)
 tube('Torso',[(s*.08,-.08,1.49),(s*.14,-.105,1.44),(s*.21,-.09,1.40)],.004,seam)
 side='L' if s<0 else 'R'
 sh='Shoulder'+side;el='Elbow'+side
 # Sleeve lofts use centered geometry shifted sideways.
 blob(sh,(s*.245,0,1.386),(.089,.106,.09),jacket)
 o=loft(sh,[(1.078,.063,.072,0),(1.22,.077,.084,0),(1.38,.085,.095,0)],jacket);o.location.x+=s*.264
 blob(el,(s*.264,0,1.078),(.064,.072,.07),jacket)
 o=loft(el,[(.822,.042,.048,0),(.88,.053,.059,0),(.99,.063,.068,0),(1.09,.062,.07,0)],jacket);o.location.x+=s*.264
 blob(el,(s*.264,0,.834),(.048,.052,.038),rib)
 blob(el,(s*.264,-.002,.78),(.043,.04,.066),skin)
 for k in range(4):
  blob(el,(s*.264+(k-1.5)*.016,-.012,.736- .008*sin(k*pi/3)),(.009,.018,.037),skin)
 blob(el,(s*.224,-.018,.777),(.016,.025,.044),skin)
 hip='Hip'+side;knee='Knee'+side;x=s*.11
 o=loft(hip,[(.46,.07,.077,0),(.57,.082,.093,0),(.73,.096,.119,0),(.89,.1,.12,0)],pants);o.location.x+=x
 box(hip,(x+s*.084,.005,.72),(.042,.16,.19),pants)
 tube(hip,[(x+s*.107,-.06,.80),(x+s*.11,.07,.80)],.003,seam)
 blob(knee,(x,0,.46),(.068,.077,.075),pants)
 o=loft(knee,[(.095,.052,.061,0),(.23,.061,.079,0),(.37,.07,.085,0),(.47,.067,.075,0)],pants);o.location.x+=x
 blob(knee,(x,-.058,.065),(.074,.151,.066),boot)
 box(knee,(x,-.056,.025),(.142,.278,.038),rib)
 for j in range(3):
  tube(knee,[(x-.037,-.08-j*.025,.112-j*.006),(x+.037,-.08-j*.025,.112-j*.006)],.003,seam)
# Sculpted head, with cheekbones, brow and eye sockets in the surface.
rows=[(1.565,.053,.074),(1.59,.08,.096),(1.63,.097,.105),(1.68,.108,.109),(1.73,.107,.105),(1.78,.09,.092),(1.81,.047,.056),(1.817,.008,.012)]
loft('Helmet',[(z,x,y,0) for z,x,y in rows],skin)
for s in [-1,1]:
 blob('Helmet',(s*.104,.006,1.674),(.018,.026,.038),skin)
 blob('Helmet',(s*.051,-.091,1.651),(.047,.022,.028),skin)
 blob('Helmet',(s*.043,-.101,1.687),(.029,.011,.013),white)
 blob('Helmet',(s*.043,-.111,1.688),(.011,.006,.011),eye)
 tube('Helmet',[(s*.018,-.105,1.711),(s*.043,-.108,1.72),(s*.073,-.096,1.713)],.006,hair)
blob('Helmet',(0,-.109,1.672),(.019,.032,.032),skin)
tube('Helmet',[(-.03,-.099,1.624),(0,-.11,1.621),(.03,-.099,1.624)],.004,lip)
blob('Helmet',(0,.021,1.765),(.11,.105,.075),hair)
blob('Helmet',(0,.082,1.705),(.094,.052,.094),hair)
for i in range(38):
 a=2*pi*i/38
 x=.092*cos(a);y=.025+.081*sin(a)
 z=1.786+random.uniform(-.012,.012)
 tube('Helmet',[(x*.52,y*.65,z+.031),(x,y,z),(x*1.05,y*1.05,z-.034)],.008+random.random()*.004,hair)
# Consolidate each joint's surfaces by material for runtime draw calls.
for joint in joints.values():
 groups={}
 for child in list(joint.children):
  if child.type=='MESH' and child.data.materials:
   groups.setdefault(child.data.materials[0].name,[]).append(child)
 for label,objects in groups.items():
  if len(objects)<2: continue
  bpy.ops.object.select_all(action='DESELECT')
  for obj in objects: obj.select_set(True)
  bpy.context.view_layer.objects.active=objects[0]
  bpy.ops.object.join()
  objects[0].name=joint.name+' / '+label
bpy.ops.object.select_all(action='DESELECT')
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(root/'art/Astra-civilian.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(root/'public/assets/crew-civilian.glb'),export_format='GLB',export_yup=True,export_apply=True)
print('CIVILIAN_EXPORT_COMPLETE')
