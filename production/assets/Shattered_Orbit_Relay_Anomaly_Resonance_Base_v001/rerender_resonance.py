import bpy,os
root=os.path.dirname(os.path.abspath(__file__))
bpy.ops.wm.open_mainfile(filepath=os.path.join(root,'relay_anomaly_base.blend'))
s=bpy.context.scene
for c in (bpy.data.collections['M05_BrokenRelay_Anomaly_M17_Echo'],bpy.data.collections['M07_Resonance_Assembly']):
 for o in c.objects:o.hide_render=c.name.startswith('M05');o.hide_set(o.hide_render)
cam=s.camera;cam.location=(11,-18,12);cam.rotation_euler=(-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.ortho_scale=17.5
s.render.filepath=os.path.join(root,'resonance_crystal_preview.png');bpy.ops.render.render(write_still=True)
