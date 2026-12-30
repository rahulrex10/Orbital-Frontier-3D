import bpy, math
from pathlib import Path
from mathutils import Vector
P=Path(__file__).resolve().parent; rig=bpy.data.objects["Vanguard"]; sc=bpy.context.scene; walk=bpy.data.actions["Walk"]
# render-only studio; not present in GLBs/blend.
for n in ['Helmet','Sabre','Sidearm']:bpy.data.objects[n].hide_render=True
sc.render.engine='CYCLES';sc.cycles.samples=32;sc.cycles.use_denoising=False
sc.render.resolution_percentage=100
if sc.world is None: sc.world=bpy.data.worlds.new("StudioWorld")
sc.world.color=(.06,.065,.075)
sc.view_settings.view_transform='AgX'
def light(name,loc,power,size,color):
 d=bpy.data.lights.new(name,'AREA');d.energy=power;d.shape='DISK';d.size=size;d.color=color;o=bpy.data.objects.new(name,d);sc.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector((0,0,1))-o.location).to_track_quat('-Z','Y').to_euler()
light('StudioKey',(3,4,5),400,4,(1,.88,.72));light('StudioFill',(-3,2,3),260,3,(.70,.88,1));light('StudioRim',(0,-4,3),420,3,(.9,.96,1))
floor_mat=bpy.data.materials.new('StudioMat');floor_mat.diffuse_color=(.045,.055,.065,1)
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.015));bpy.context.object.data.materials.append(floor_mat)
camd=bpy.data.cameras.new('StudioCamera');cam=bpy.data.objects.new('StudioCamera',camd);sc.collection.objects.link(cam);sc.camera=cam;camd.type='ORTHO'
def render(name,pos,target,scale,w,h):
 cam.location=pos;cam.rotation_euler=(Vector(target)-cam.location).to_track_quat('-Z','Y').to_euler();camd.ortho_scale=scale
 sc.render.resolution_x=w;sc.render.resolution_y=h;sc.render.filepath=str(P/(name+'.png'));bpy.ops.render.render(write_still=True)
render('Front_Final',(0,4,1.03),(0,0,.92),2.05,640,920)
render('Side_Final',(4,0,1.03),(0,-.43,.92),2.35,840,920)
render('Back_Final',(0,-4,1.03),(0,0,.92),2.05,640,920)
render('Face_Final',(0,4,1.72),(0,0,1.60),.83,680,680)
bpy.data.objects['Helmet'].hide_render=False;bpy.data.objects['Crown'].hide_render=True;bpy.data.objects['Unmasked'].hide_render=True
render('Helmet_Final',(2,4,1.70),(0,0,1.60),.83,680,680)
bpy.data.objects['Helmet'].hide_render=True;bpy.data.objects['Crown'].hide_render=False;bpy.data.objects['Unmasked'].hide_render=False
rig.animation_data.action=walk;sc.frame_set(1)
render('Walk_Final',(2,4,1.15),(0,0,.90),2.05,640,920)
