"""Procedural Blender assets for Project Astra's handheld, spinner and crew photograph."""
import bpy, math, random
from pathlib import Path
from mathutils import Vector
root=Path(__file__).resolve().parents[1]
random.seed(18)
bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete(use_global=False)
def rgb(h):
    h=h.lstrip('#')
    def lin(v):
        v=v/255
        return v/12.92 if v<.04045 else ((v+.055)/1.055)**2.4
    return tuple(lin(int(h[i:i+2],16)) for i in (0,2,4))
def mat(n,h,metal=0,rough=.45,emit=0):
    m=bpy.data.materials.new(n); m.diffuse_color=(*rgb(h),1); m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value=(*rgb(h),1)
    p.inputs['Metallic'].default_value=metal; p.inputs['Roughness'].default_value=rough
    p.inputs['Emission Color'].default_value=(*rgb(h),1); p.inputs['Emission Strength'].default_value=emit
    return m
def finish(o,m):
    o.data.materials.append(m)
    if o.type=='MESH':
        for p in o.data.polygons:p.use_smooth=True
    return o
def cube(pos,dim,m,bevel=.03):
    bpy.ops.mesh.primitive_cube_add(size=1,location=pos); o=bpy.context.object
    o.scale=dim; bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    finish(o,m)
    if bevel:
        b=o.modifiers.new('Machined radii','BEVEL'); b.width=bevel; b.segments=3
        o.modifiers.new('Normals','WEIGHTED_NORMAL')
    return o
def ball(pos,scale,m):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24,ring_count=16,location=pos)
    o=bpy.context.object; o.scale=scale; return finish(o,m)
def cyl(pos,r,depth,m):
    bpy.ops.mesh.primitive_cylinder_add(vertices=40,radius=r,depth=depth,location=pos)
    o=bpy.context.object; finish(o,m)
    b=o.modifiers.new('Edge radius','BEVEL'); b.width=min(.01,depth*.2); b.segments=3
    o.modifiers.new('Normals','WEIGHTED_NORMAL')
    return o
def ring(pos,r,t,m):
    bpy.ops.mesh.primitive_torus_add(major_radius=r,minor_radius=t,major_segments=40,minor_segments=10,location=pos)
    return finish(bpy.context.object,m)
def export(name):
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.export_scene.gltf(filepath=str(root/'public/assets'/name),export_format='GLB',use_selection=True,export_apply=True)
shell=mat('Ceramic teal','#267f91',.48,.28)
rubber=mat('Soft grip','#182735',.1,.72)
silver=mat('Titanium','#abbac7',.82,.23)
orange=mat('Amber','#f2864c',.4,.28)
glass=mat('OLED glass','#12363e',.4,.12,.18)
led=mat('Status light','#66efdc',.2,.25,2)
# Blender XY is runtime X,-Z; top is +Z.
cube((0,0,0),(.76,.4,.115),shell,.072)
cube((0,0,-.045),(.73,.38,.035),rubber,.055)
cube((0,0,.059),(.43,.326,.025),rubber,.035)
cube((0,0,.074),(.367,.272,.012),glass,.02)
for x in [-.299]:
    cyl((x,0,.069),.069,.022,rubber)
    cube((x,0,.085),(.092,.026,.017),silver,.009)
    cube((x,0,.086),(.026,.092,.017),silver,.009)
for x,y in [(.28,.043),(.325,-.012)]:
    cyl((x,y,.075),.03,.025,orange)
for x in [-.15,-.09,-.03,.03,.09,.15]:
    cube((x,-.177,.06),(.029,.009,.009),rubber,.003)
for x in [-.17,.17]: cyl((x,.165,.061),.009,.008,silver)
ball((.22,.155,.063),(.012,.012,.009),led)
bpy.ops.wm.save_as_mainfile(filepath=str(root/'art/Nitendo.blend'),compress=True)
export('nitendo.glb')
bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete(use_global=False)
cyl((0,0,0),.108,.068,silver)
ring((0,0,.034),.082,.012,rubber)
cyl((0,0,.042),.06,.024,orange)
ring((0,0,.057),.039,.006,silver)
for i in range(3):
    a=i*math.tau/3
    x,y=math.cos(a),math.sin(a)
    o=cube((x*.173,y*.173,0),(.27,.112,.065),shell,.048); o.rotation_euler.z=a
    cyl((x*.286,y*.286,0),.093,.075,rubber)
    ring((x*.286,y*.286,.037),.076,.015,silver)
    cyl((x*.286,y*.286,.043),.05,.018,shell)
    cyl((x*.286,y*.286,.055),.022,.014,orange)
bpy.ops.wm.save_as_mainfile(filepath=str(root/'art/Spinner.blend'),compress=True)
export('spinner.glb')

