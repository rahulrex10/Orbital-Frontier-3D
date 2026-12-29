import bpy,math,sys,os
from mathutils import Vector
folder=os.getcwd()
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=os.path.join(folder,'M02_Sunstone_Terraces_Exact_Geography.glb'))
scene=bpy.context.scene
scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=12;scene.cycles.use_denoising=False
scene.render.resolution_x=960;scene.render.resolution_y=540;scene.render.resolution_percentage=100
scene.world=bpy.data.worlds.new('Warm Sunstone sky');scene.world.use_nodes=True
scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.28,.18,.10,1)
scene.world.node_tree.nodes['Background'].inputs[1].default_value=.65
scene.view_settings.view_transform='AgX'
def light(name,location,power,color):
    data=bpy.data.lights.new(name,'AREA');data.energy=power;data.shape='DISK';data.size=30;data.color=color
    obj=bpy.data.objects.new(name,data);scene.collection.objects.link(obj);obj.location=location;obj.rotation_euler=(Vector((0,4,0))-obj.location).to_track_quat('-Z','Y').to_euler()
light('Blue sky fill',(12,-20,30),5500,(.95,.83,.66))
sun=bpy.data.lights.new('Pale orbital sunlight','SUN');sun.energy=2.4;sun.color=(.88,.93,1);obj=bpy.data.objects.new('Pale orbital sunlight',sun);scene.collection.objects.link(obj);obj.rotation_euler=(math.radians(28),math.radians(-24),math.radians(-20))
def conv(a):return (a[0],-a[2],a[1])
def render(name,loc,target):
    cd=bpy.data.cameras.new(name);c=bpy.data.objects.new(name,cd);scene.collection.objects.link(c);c.location=conv(loc);c.rotation_euler=(Vector(conv(target))-c.location).to_track_quat('-Z','Y').to_euler();cd.lens=30;scene.camera=c
    scene.render.filepath=os.path.join(folder,name+'.png');bpy.ops.render.render(write_still=True)
render('M02_Sunstone_Approach_Offline',(0,5.2,11),(26,2,20))
render('M02_Sunstone_Overview_Offline',(52,55,52),(0,-2,0))
render('M02_Sunstone_East_Offline',(16,3,20),(35,2,20))
