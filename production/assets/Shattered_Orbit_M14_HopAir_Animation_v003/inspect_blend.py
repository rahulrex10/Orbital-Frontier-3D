import bpy
from mathutils import Vector
print('FPS',bpy.context.scene.render.fps)
r=next(x for x in bpy.data.objects if x.type=='ARMATURE');print('ARM',r.name,tuple(r.location),tuple(r.rotation_euler),tuple(r.scale));print('actions',[(a.name,tuple(a.frame_range),len(a.fcurves)) for a in bpy.data.actions])
for n in ['Hips','Spine','Spine1','Chest','Head','ThighL','ShinL','FootL','ToeL','ThighR','ShinR','FootR','UpperArmL','ForearmL','HandL','UpperArmR','ForearmR','HandR','Mantle1']:
 b=r.data.bones.get(n)
 if b:print(n,tuple(round(x,4) for x in b.head_local),tuple(round(x,4) for x in b.tail_local), [tuple(round(x,3) for x in row) for row in b.matrix_local.to_3x3()])
print('mesh',[(o.name,o.hide_render) for o in bpy.data.objects if o.type=='MESH'][:60]);print('scene',bpy.context.scene.camera)
