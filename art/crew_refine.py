"""Create a detailed, articulated Astra pressure suit from the editable scene."""
import bpy, math
from pathlib import Path
from mathutils import Matrix
root=Path(__file__).resolve().parents[1]
bpy.ops.wm.open_mainfile(filepath=str(root/'art/Astra.blend'))
bpy.context.view_layer.update()
torso=bpy.data.objects['Torso']
helmet=bpy.data.objects['Helmet']
def finish(name,col,metal,rough,emission=0):
 m=bpy.data.materials.new(name); m.diffuse_color=(*col,1);m.use_nodes=True
 p=m.node_tree.nodes.get('Principled BSDF')
 p.inputs['Base Color'].default_value=(*col,1)
 p.inputs['Metallic'].default_value=metal;p.inputs['Roughness'].default_value=rough
 if emission:
  p.inputs['Emission Color'].default_value=(*col,1)
  p.inputs['Emission Strength'].default_value=emission
 return m
alloy=finish('Astra / satin alloy',(.19,.26,.31),.75,.32)
seal=finish('Astra / graphite seals',(.024,.039,.052),.18,.72)
amber=finish('Astra / safety enamel',(.75,.25,.055),.38,.4)
ice=finish('Astra / instrument light',(.09,.63,.72),.25,.24,1.1)
def parent_world(o,parent):
 bpy.context.view_layer.update()
 mat=o.matrix_world.copy()
 o.parent=parent
 o.matrix_parent_inverse=parent.matrix_world.inverted()
 o.matrix_world=mat
def plate(name,xyz,dims,mat,parent):
 bpy.ops.mesh.primitive_cube_add(size=1,location=xyz)
 o=bpy.context.object;o.name=name
 o.scale=dims
 bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
 o.data.materials.append(mat)
 b=o.modifiers.new('Machined edge radius','BEVEL');b.width=min(dims)*.32;b.segments=3
 o.modifiers.new('Weighted normals','WEIGHTED_NORMAL')
 parent_world(o,parent)
 return o
# Blender coordinates: front of the suit is negative Y.
plate('Chest status housing',(0,-.162,1.355),(.19,.035,.115),seal,torso)
plate('Chest status glass',(0,-.183,1.372),(.15,.012,.055),alloy,torso)
for i in range(5):
 plate('Telemetry segment',(-.052+i*.026,-.191,1.374),(.015,.006,.027 if i<4 else .018),ice if i<4 else amber,torso)
for side in [-1,1]:
 x=side*.155
 plate('Harness buckle',(x,-.123,1.235),(.056,.035,.082),alloy,torso)
 plate('Buckle release',(x,-.144,1.235),(.025,.012,.032),amber,torso)
 plate('Shoulder identification',(side*.247,-.055,1.411),(.063,.105,.037),amber,torso)
 for j in range(3):
  plate('Cooling vent',(side*.092,-.148,1.16+j*.017),(.064,.012,.006),seal,torso)
 # recessed helmet side fittings follow the helmet joint
 plate('Helmet communications rail',(side*.168,.018,1.686),(.026,.128,.044),alloy,helmet)
 plate('Helmet signal',(side*.184,.022,1.686),(.008,.052,.014),ice,helmet)
plate('Backpack service plate',(0,.29,1.30),(.22,.036,.25),alloy,torso)
for i in range(6):
 plate('Backpack radiator fin',(0,.315,1.21+i*.034),(.18,.018,.009),seal,torso)
bpy.ops.object.select_all(action='DESELECT')
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(root/'art/Astra-crew-refined.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(root/'public/assets/astra-refined.glb'),export_format='GLB',export_yup=True,export_apply=True,export_vertex_color='ACTIVE',export_normals=True,export_materials='EXPORT')
print('ASTRA_REFINED_EXPORT_COMPLETE')
