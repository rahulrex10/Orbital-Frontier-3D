import bpy
from pathlib import Path
from mathutils import Vector
P=Path(__file__).resolve().parent
bpy.ops.wm.open_mainfile(filepath=str(P/'v003/source_v002/jora_character_v002.blend'));sc=bpy.context.scene;sc.frame_set(1)
cam=sc.camera;sc.render.engine='CYCLES';sc.cycles.samples=16;sc.cycles.use_denoising=False;sc.cycles.use_adaptive_sampling=True;sc.cycles.adaptive_threshold=.12
sc.render.resolution_percentage=100;sc.render.image_settings.file_format='PNG'
for name,pos,target,scale,w,h in [('upper',(.95,3.0,1.42),(0,0,1.27),.94,640,740),('hand',(.75,.7,.95),(.304,.0,.9),.20,500,600),('face',(.95,1.9,1.74*.94),(0,0,1.74*.916),1.74*.232,600,600)]:
 cam.location=pos;cam.rotation_euler=(Vector(target)-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.ortho_scale=scale
 sc.render.resolution_x=w;sc.render.resolution_y=h;sc.render.filepath=str(P/f'jora_v002_{name}.png');bpy.ops.render.render(write_still=True)
