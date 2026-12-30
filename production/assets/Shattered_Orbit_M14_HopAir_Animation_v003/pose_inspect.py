import bpy, math
rig=bpy.data.objects['Vanguard'];sc=bpy.context.scene
for name in ['Idle','Walk','LandContact']:
 rig.animation_data.action=bpy.data.actions[name];sc.frame_set(1);bpy.context.view_layer.update();print(name)
 for n in ['Hips','Spine','Spine1','Chest','ThighL','ShinL','FootL','ThighR','ShinR','FootR','UpperArmL','ForearmL','UpperArmR','ForearmR','Silk0','Silk1','Silk2','Silk3','Silk4']:
  b=rig.pose.bones.get(n)
  if b: print(n,tuple(round(math.degrees(x),1) for x in b.rotation_quaternion.to_euler()),tuple(round(x,4) for x in b.location))
