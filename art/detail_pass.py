"""Build separate editable ship detailing and game GLB in Blender."""
import bpy, math
from pathlib import Path
from mathutils import Vector
ROOT = Path(__file__).resolve().parents[1]
bpy.ops.wm.open_mainfile(filepath=str(ROOT/'art/Astra.blend'))
collection = bpy.data.collections.new('Astra | Crew surface details')
bpy.context.scene.collection.children.link(collection)
def material(name, color, metallic, rough):
    m=bpy.data.materials.new(name); m.diffuse_color=(*color,1); m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF'); p.inputs['Base Color'].default_value=(*color,1)
    p.inputs['Metallic'].default_value=metallic; p.inputs['Roughness'].default_value=rough
    return m
metal=material('Brushed titanium',(.22,.30,.36),.83,.3)
dark=material('Graphite seals',(.025,.038,.048),.35,.58)
warm=material('Safety enamel',(.8,.24,.045),.4,.38)
def place(obj, name, pos, mat):
    obj.name=name
    for c in list(obj.users_collection): c.objects.unlink(obj)
    collection.objects.link(obj)
    obj.location=(pos[0],-pos[2],pos[1]); obj.data.materials.append(mat)
def block(name,pos,size,mat):
    bpy.ops.mesh.primitive_cube_add(size=1)
    o=bpy.context.object; place(o,name,pos,mat); o.scale=(size[0],size[2],size[1])
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    mod=o.modifiers.new('Machined edges','BEVEL'); mod.width=min(size)*.22; mod.segments=3
    o.modifiers.new('Surface normals','WEIGHTED_NORMAL')
def bolt(pos):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=12,ring_count=8,radius=1)
    o=bpy.context.object; place(o,'Recessed fastener',pos,metal); o.scale=(.019,.019,.019)
# Bunk side rails and individual frame fasteners
for z in [7.5,8.2,9,9.8,10.6,11]:
    bolt((-9.275,.57,z))
    block('Rail inset',(-9.281,.37,z),(.025,.11,.19),dark)
for z in [8.1,10.3]:
    block('Bunk grab rail',(-9.22,.83,z),(.055,.055,.49),metal)
    for d in [-.22,.22]: block('Rail mount',(-9.26,.79,z+d),(.12,.09,.07),metal)
# Fine seams and safety markings on the closet frame
for z in [12.59,14.81]:
    block('Closet edge trim',(-9.89,1.48,z),(.09,2.77,.09),metal)
    for y in [.3,1.4,2.65]: bolt((-9.83,y,z))
for i in range(7):
    block('Threshold markers',(-9.85,.13,13.26+i*.14),(.075,.035,.07),warm)
# Closet interior shelves, hanging rail, folded fabric and storage cases.
block('Closet hanging rail',(-10.55,2.42,13.7),(.07,.07,1.95),metal)
block('Closet upper shelf',(-10.62,2.65,13.7),(1.13,.08,2.04),metal)
block('Closet lower shelf',(-10.62,.47,13.7),(1.13,.08,2.04),metal)
for j in range(3):
    z=13.03+j*.64
    block('Stowage case',(-10.62,.73,z),(.77,.43,.51),dark)
    block('Case latch',(-10.22,.76,z),(.055,.11,.16),warm)
    block('Folded uniform',(-10.72,1.46,z),(.29,.82,.4),metal)
    block('Uniform stripe',(-10.558,1.52,z),(.025,.08,.37),warm)
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'art/Astra-detailed.blend'),compress=True)
bpy.ops.object.select_all(action='DESELECT')
for o in collection.objects: o.select_set(True)
bpy.ops.export_scene.gltf(filepath=str(ROOT/'public/assets/crew-details.glb'),export_format='GLB',use_selection=True,export_apply=True)


