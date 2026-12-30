import bpy, math, os, sys
from mathutils import Vector
from pathlib import Path
root=Path.cwd();web=root/'../../v038_release/source/web'
def glb(name):
 before=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=str(web/name));return list(set(bpy.data.objects)-before)
def look(o,target): o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
def light(name,loc,power,color,size):
 d=bpy.data.lights.new(name,'AREA');d.energy=power;d.color=color;d.shape='DISK';d.size=size;o=bpy.data.objects.new(name,d);bpy.context.collection.objects.link(o);o.location=loc;look(o,(0,0,2))
for mode in ['dry','wet']:
 bpy.ops.wm.read_factory_settings(use_empty=True);s=bpy.context.scene
 glb('m12_dam_'+mode+'_named_scene.glb')
 actor=glb('Verrin_v002_PosePreview.glb')
 roots=[o for o in actor if o.parent not in actor]
 # Exact static actor placement at central station, actual source pose, not animated foot-contact proof.
 for o in roots: o.location+=Vector((0,-11.55,3.18))
 camera=bpy.data.cameras.new('Matched_Proof_Camera');co=bpy.data.objects.new('Matched_Proof_Camera',camera);bpy.context.collection.objects.link(co);co.location=(9,-25,14);look(co,(0,-1,4.8));camera.lens=29;s.camera=co
 s.world=bpy.data.worlds.new('Slate sky');s.world.use_nodes=True;s.world.node_tree.nodes['Background'].inputs[0].default_value=(.34,.40,.47,1);s.world.node_tree.nodes['Background'].inputs[1].default_value=.65
 light('Warm key',(12,-18,28),2500,(1,.86,.7),15);light('Cool fill',(-16,14,22),1800,(.66,.8,1),18)
 s.render.engine='CYCLES';s.cycles.samples=20;s.cycles.use_denoising=False;s.render.resolution_x=840;s.render.resolution_y=620;s.render.resolution_percentage=100
 s.render.image_settings.file_format='PNG';s.render.filepath=str(root/('M12_'+mode+'_actual.png'));bpy.ops.render.render(write_still=True)
