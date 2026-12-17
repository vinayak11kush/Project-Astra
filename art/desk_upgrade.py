"""Small articulated desk lamp and bound field notebooks for the crew cabin."""
exec(open(str(__import__('pathlib').Path(__file__).with_name('props_upgrade.py'))).read().split('shell=mat(')[0])
from mathutils import Vector
brass=mat('Aged brass','#ae8251',.74,.31)
paint=mat('Lamp enamel','#315e62',.45,.33)
paper=mat('Ivory paper','#ddd0ac',0,.84)
book=mat('Burgundy cloth','#803f3b',.06,.85)
glow=mat('Warm diffuser','#ffcc85',.1,.35,2.2)
def rod(a,b,r,m):
    v=Vector(b)-Vector(a)
    bpy.ops.mesh.primitive_cylinder_add(vertices=20,radius=r,depth=v.length,location=(Vector(a)+Vector(b))/2)
    o=bpy.context.object;o.rotation_euler=v.to_track_quat('Z','Y').to_euler();finish(o,m)
# Blender coordinates X, -runtime Z, runtime Y
x,y=-9.0,-6.02
cyl((x,y,.92),.18,.07,paint)
cyl((x,y,.965),.13,.025,brass)
rod((x,y,.97),(x-.08,y,1.36),.025,brass)
rod((x-.08,y,1.36),(x+.2,y,1.62),.022,brass)
for p in [(x-.08,y,1.36),(x+.2,y,1.62)]: ball(p,(.05,.05,.05),brass)
bpy.ops.mesh.primitive_cone_add(vertices=40,radius1=.18,radius2=.075,depth=.15,location=(x+.22,y,1.55))
finish(bpy.context.object,paint)
cyl((x+.22,y,1.47),.145,.015,glow)
for i in range(2):
    z=.91+i*.095
    cube((-5.93,-5.68,z),(.36,.29,.025),book,.012)
    cube((-5.93,-5.68,z+.045),(.335,.265,.065),paper,.008)
    cube((-5.93,-5.68,z+.085),(.36,.29,.02),book,.009)
    for j in range(3): cube((-5.93,-5.819,z+.025+j*.014),(.29,.006,.003),brass,.001)
bpy.ops.wm.save_as_mainfile(filepath=str(root/'art/Crew-desk.blend'),compress=True)
export('crew-desk.glb')
