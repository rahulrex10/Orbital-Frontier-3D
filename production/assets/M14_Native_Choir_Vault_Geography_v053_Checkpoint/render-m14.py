import bpy, math, os
from mathutils import Vector
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
bpy.ops.import_scene.gltf(filepath=os.path.abspath('M14_actual_native_vault_geometry.glb'))
scene=bpy.context.scene
scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=12;scene.cycles.use_denoising=False
scene.world.use_nodes=True
scene.world.node_tree.nodes.get('Background').inputs[0].default_value=(.22,.24,.29,1);scene.world.node_tree.nodes.get('Background').inputs[1].default_value=.7
def area(name,pos,target,energy,color,size):
 bpy.ops.object.light_add(type='AREA',location=pos)
 o=bpy.context.object;o.name=name;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler();o.data.energy=energy;o.data.color=color;o.data.shape='DISK';o.data.size=size
# Interior offline lighting only; source game uses its native scene lights.
area('Vault Entry',(0,-20,10),(0,-3,2),3000,(.70,.91,1),12)
area('Choir North',(0,17,11),(0,3,5),3500,(1,.81,.57),13)
area('Lower West',(-17,-7,6),(-21,-10,1),2200,(.65,.91,1),8)
area('Lower East',(12,-27,8),(6,-27,1),1800,(1,.88,.68),7)
area('Central fill',(0,0,8),(0,0,0),2600,(.8,.83,1),10)
area('Accessible north ramp',(13,16,8),(0,16.7,2.6),2600,(.8,.91,1),10)
area('Warden lower forecourt',(4,26,2.8),(0,29,1.3),2800,(.79,.89,1),5)
scene.view_settings.view_transform='AgX';scene.render.resolution_x=1000;scene.render.resolution_y=562;scene.render.resolution_percentage=100
def render(name,pos,target,lens):
 bpy.ops.object.camera_add(location=pos);c=bpy.context.object;c.rotation_euler=(Vector(target)-c.location).to_track_quat('-Z','Y').to_euler();c.data.lens=lens;scene.camera=c;scene.render.filepath=os.path.abspath(name);bpy.ops.render.render(write_still=True)
# glTF x,y,z maps to Blender x,-z,y.
render('M14_native_vault_upper_entry_offline.png',(0,-14.7,6.2),(0,15,6.4),30)
render('M14_native_vault_accessible_ramp_offline.png',(13.2,16.7,2.2),(0,16.7,4.1),30)
render('M14_native_vault_archive_relay_offline.png',(-16,-8,2.7),(-20,-10,2.2),20)
render('M14_native_vault_original_stairs_offline.png',(11,-31,6.8),(6.5,-27,2.8),34)
render('M14_native_vault_warden_forecourt_offline.png',(0,24.5,1.8),(0,29,2.1),29)
