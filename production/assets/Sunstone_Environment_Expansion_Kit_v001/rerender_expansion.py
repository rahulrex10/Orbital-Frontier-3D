import bpy,pathlib
from mathutils import Vector
ROOT=pathlib.Path(__file__).resolve().parent
cams={'M03_CONVOY':((10,-27,14),(0,24,5.8)),'M06_UNDERBELLY':((2.8,-23,8.8),(0,10,5.6)),'M12_DAM_DRY':((9,-31,16),(0,9,9)),'M12_DAM_WET':((9,-31,16),(0,9,9)),'M15_RESTORED_COMMUNITY':((12,-23,13),(0,10,3))}
for id,(loc,aim) in cams.items():
 s=bpy.data.scenes[id];cam=s.camera;cam.location=loc;cam.rotation_euler=(Vector(aim)-cam.location).to_track_quat('-Z','Y').to_euler();s.render.filepath=str(ROOT/(id.lower()+'_preview.png'))
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'sunstone_expansion.blend'))
for id in cams:
 bpy.context.window.scene=bpy.data.scenes[id]
 bpy.ops.render.render(write_still=True)
 print('RENDER_VERIFIED_VIEW',id,flush=True)
