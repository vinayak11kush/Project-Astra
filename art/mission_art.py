"""Render an original widescreen NeoAstra mission illustration."""
import bpy, random, math
from pathlib import Path
from mathutils import Vector
root=Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
random.seed(18)
def material(name,col,metal=0,rough=.5,emit=0):
 m=bpy.data.materials.new(name);m.diffuse_color=(*col,1);m.use_nodes=True
 p=m.node_tree.nodes.get('Principled BSDF')
 p.inputs['Base Color'].default_value=(*col,1);p.inputs['Metallic'].default_value=metal;p.inputs['Roughness'].default_value=rough
 if emit:
  p.inputs['Emission Color'].default_value=(*col,1);p.inputs['Emission Strength'].default_value=emit
 return m
hull=material('Ceramic hull',(.52,.62,.66),.65,.34)
dark=material('Graphite',(.025,.043,.065),.72,.32)
gold=material('Thermal foil',(.63,.29,.065),.75,.32)
solar=material('Photovoltaic panels',(.035,.09,.23),.66,.28)
glow=material('Ion drive',(.11,.62,1),.1,.3,5)
def finish(o,m):
 o.data.materials.append(m);return o
def cube(loc,scale,m):
 bpy.ops.mesh.primitive_cube_add(size=1,location=loc);o=bpy.context.object;o.scale=scale
 bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
 finish(o,m);b=o.modifiers.new('Edge bevel','BEVEL');b.width=.06;b.segments=3
 o.modifiers.new('Normals','WEIGHTED_NORMAL');return o
def sphere(loc,r,m):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=48,ring_count=32,radius=r,location=loc)
 o=finish(bpy.context.object,m)
 for p in o.data.polygons:p.use_smooth=True
 return o
def rod(a,b,r,m):
 d=Vector(b)-Vector(a)
 bpy.ops.mesh.primitive_cylinder_add(vertices=20,radius=r,depth=d.length,location=(Vector(a)+Vector(b))/2)
 o=bpy.context.object;o.rotation_euler=d.to_track_quat('Z','Y').to_euler();finish(o,m)
# Ship assembled in local coordinates, then tilted as a single formation.
before=set(bpy.data.objects)
cube((0,0,0),(4.8,1.05,.9),hull)
cube((1.75,0,.08),(1.25,.92,.71),hull)
cube((2.28,0,.21),(.38,.78,.31),dark)
cube((2.48,0,.23),(.035,.59,.13),glow)
for x in [-1.8,-.9,0,.9]:
 cube((x,0,.48),(.65,.86,.12),dark)
 cube((x,0,.55),(.52,.73,.045),hull)
for s in [-1,1]:
 rod((-1.8,s*.37,0),(-1.8,s*.8,0),.24,dark)
 rod((-2.7,s*.8,0),(-1.75,s*.8,0),.29,hull)
 rod((-2.76,s*.8,0),(-2.68,s*.8,0),.22,glow)
 rod((-.5,s*.45,0),(-.5,s*2.5,0),.09,gold)
 cube((-.5,s*2.0,0),(2.25,2.4,.09),dark)
 for i in range(6):
  for j in range(5):
   cube((-1.39+i*.355,s*(1.05+j*.46),.061),(.32,.417,.032),solar)
 rod((.55,0,.4),(.7,0,1.05),.035,hull)
 sphere((.7,0,1.06),.13,gold)
ship=[o for o in bpy.data.objects if o not in before]
bpy.ops.object.empty_add(type='PLAIN_AXES');parent=bpy.context.object
for o in ship:o.parent=parent
parent.rotation_euler=(.35,-.25,.38);parent.location=(.9,0,.5)
# A distant violet gas giant and its illuminated atmospheric edge.
planet=material('Violet gas giant',(.14,.08,.28),.18,.72)
n=planet.node_tree.nodes;l=planet.node_tree.links
tex=n.new('ShaderNodeTexNoise');tex.inputs['Scale'].default_value=3.8;tex.inputs['Detail'].default_value=5
r=n.new('ShaderNodeValToRGB');r.color_ramp.elements[0].color=(.022,.025,.095,1);r.color_ramp.elements[1].color=(.46,.19,.29,1)
l.new(tex.outputs['Fac'],r.inputs[0]);l.new(r.outputs[0],n.get('Principled BSDF').inputs['Base Color'])
sphere((-7,7,-8),8,planet)
stars=material('Distant starlight',(.65,.78,1),0,.5,4)
for i in range(210):
 x=random.uniform(-22,22);y=random.uniform(11,19);z=random.uniform(-12,12)
 sphere((x,y,z),random.uniform(.009,.035),stars)
def aim(o,pt):o.rotation_euler=(Vector(pt)-o.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(1,-13,6));cam=bpy.context.object;aim(cam,(0,0,0));cam.data.lens=43
bpy.context.scene.camera=cam
bpy.ops.object.light_add(type='AREA',location=(-5,-3,7));o=bpy.context.object;o.data.energy=1700;o.data.shape='DISK';o.data.size=5;o.data.color=(.73,.84,1);aim(o,(0,0,0))
bpy.ops.object.light_add(type='SUN',location=(5,4,7));o=bpy.context.object;o.data.energy=3;o.data.color=(1,.72,.46);aim(o,(0,0,0))
sc=bpy.context.scene;sc.render.engine='CYCLES';sc.cycles.samples=16;sc.cycles.use_denoising=True
sc.render.resolution_x=1024;sc.render.resolution_y=576;sc.render.resolution_percentage=100
world=bpy.data.worlds.new('Deep space');world.use_nodes=True;world.node_tree.nodes['Background'].inputs[0].default_value=(.009,.014,.035,1);world.node_tree.nodes['Background'].inputs[1].default_value=.22;sc.world=world
sc.view_settings.view_transform='AgX'
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(root/'art/NeoAstra-mission.blend'),compress=True)
sc.render.image_settings.file_format='PNG';sc.render.filepath=str(root/'public/assets/neoastra-mission.png')
bpy.ops.render.render(write_still=True)
print('MISSION_RENDER_COMPLETE')
