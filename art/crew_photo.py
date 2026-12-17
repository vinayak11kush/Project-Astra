"""Render an original fictional crew vacation photograph on Earth."""
exec(open(str(__import__('pathlib').Path(__file__).with_name('props_upgrade.py'))).read().split("shell=mat(")[0])
import math
from mathutils import Vector
sky=mat('Lake water','#4a8894',.42,.24)
grass=mat('Alpine grass','#65875e')
mount=mat('Distant slate','#526c79')
snow=mat('Snow','#e0e4dc')
tree=mat('Pine','#305746')
cube((0,12,-.14),(65,55,.2),sky,.04)
cube((0,-1,-.06),(18,5,.18),grass,.12)
for i in range(23):
    x=-26+i*2.4; y=random.uniform(20,30); h=random.uniform(4,11)
    ball((x,y,h*.16),(random.uniform(3,6),4,h*.78),mount)
    ball((x,y,h*.68),(2.4,2.7,h*.22),snow)
for i in range(65):
    x=random.uniform(-16,16); y=random.uniform(4,14); h=random.uniform(.5,2.3)
    bpy.ops.mesh.primitive_cone_add(vertices=9,radius1=h*.29,radius2=0,depth=h,location=(x,y,h/2))
    finish(bpy.context.object,tree)
skins=[mat('Skin '+str(i),v) for i,v in enumerate(['#c88f70','#9e684d','#e4ad89','#ad795d'])]
shirts=[mat('Jacket '+str(i),v) for i,v in enumerate(['#d07d48','#436b80','#667c58','#a35146'])]
hair=mat('Hair','#342827')
eye=mat('Eyes','#292322')
for i,x in enumerate([-1.26,-.43,.43,1.26]):
    y=0 if i in [1,2] else .14
    z=[1.48,1.58,1.52,1.46][i]
    ball((x,y,.59),(.43,.24,.72),shirts[i])
    ball((x,y,z-.29),(.13,.13,.19),skins[i])
    ball((x,y,z),(.25,.23,.32),skins[i])
    ball((x,y+.045,z+.16),(.264,.235,.205),hair)
    for sign in [-1,1]:
        ball((x+sign*.245,y,z),(.052,.05,.08),skins[i])
        ball((x+sign*.095,y-.209,z+.036),(.039,.027,.023),eye)
        ball((x+sign*.33,y-.01,.69),(.15,.21,.53),shirts[i])
    ball((x,y-.23,z-.025),(.045,.056,.055),skins[i])
    ball((x,y-.204,z-.14),(.082,.025,.018),hair)
def aim(o,p): o.rotation_euler=(Vector(p)-o.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(0,-6.2,2.0)); cam=bpy.context.object; aim(cam,(0,0,1.05))
cam.data.type='ORTHO'; cam.data.ortho_scale=4.25; bpy.context.scene.camera=cam
bpy.ops.object.light_add(type='AREA',location=(-4,-4,7)); l=bpy.context.object; l.data.energy=800; l.data.shape='DISK'; l.data.size=5; aim(l,(0,0,1))
bpy.ops.object.light_add(type='SUN',location=(2,4,7)); l=bpy.context.object; l.data.energy=2.2; l.data.color=(1,.78,.53); aim(l,(0,0,0))
world=bpy.context.scene.world; world.color=(.35,.5,.65)
sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.samples=16; sc.cycles.use_denoising=True
sc.render.resolution_x=900; sc.render.resolution_y=600; sc.render.resolution_percentage=100
sc.view_settings.view_transform='AgX'
sc.render.image_settings.file_format='PNG'; sc.render.filepath=str(root/'art/crew-earth-study.png')
bpy.ops.wm.save_as_mainfile(filepath=str(root/'art/Crew-earth.blend'),compress=True)
bpy.ops.render.render(write_still=True)

