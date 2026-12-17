"""Machined crew locker door, pivot at the upper-left jamb in game space."""
exec(open(str(__import__('pathlib').Path(__file__).with_name('props_upgrade.py'))).read().split('shell=mat(')[0])
body=mat('Titanium slate','#465e6b',.63,.35)
inset=mat('Inset graphite','#263943',.42,.47)
edge=mat('Satin alloy','#93a6ac',.79,.26)
amber=mat('Amber markings','#cc8750',.45,.35)
led=mat('Latch indicator','#69ddc4',.15,.3,1.5)
# glTF axes: Blender X = runtime X, Blender Y = -runtime Z, Blender Z = runtime Y
cube((0,-1.11,0),(.13,2.22,2.7),body,.055)
cube((.072,-1.11,0),(.04,2.05,2.5),inset,.045)
cube((.097,-1.11,-.05),(.026,1.88,2.19),body,.035)
for z in [-1.15,1.15]:
    cube((.115,-1.11,z),(.025,1.76,.032),edge,.01)
for i in range(5):
    cube((.119,-.36,.82-i*.065),(.02,.39,.025),inset,.008)
cube((.15,-1.91,.02),(.12,.082,.39),edge,.035)
cube((.214,-1.91,.20),(.025,.066,.045),led,.012)
cube((.119,-1.2,-.98),(.025,1.65,.025),amber,.01)
for y in [-.18,-2.04]:
    for z in [-1.18,1.18]:
        ball((.105,y,z),(.025,.025,.025),edge)
# Engraved crew designation faces the aisle (+X).
bpy.ops.object.text_add(location=(.126,-.65,.49))
t=bpy.context.object
t.data.body='CREW / 01';t.data.size=.13;t.data.extrude=.001
t.rotation_euler=Vector((1,0,0)).to_track_quat('Z','Y').to_euler()
t.data.materials.append(edge)
bpy.ops.object.convert(target='MESH')
bpy.ops.wm.save_as_mainfile(filepath=str(root/'art/Crew-locker.blend'),compress=True)
export('crew-locker.glb')
