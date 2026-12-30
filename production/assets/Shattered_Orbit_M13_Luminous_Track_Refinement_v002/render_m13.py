import bpy,os,json,math
from mathutils import Vector
ROOT=os.path.dirname(os.path.abspath(__file__))
route=json.load(open(os.path.join(ROOT,'render_route.json')))
def load(n):bpy.ops.import_scene.gltf(filepath=os.path.join(ROOT,'assets',n))
def render(variant):
 bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene
 suffix='_baseline' if variant=='before' else ''
 load('meridian_modular_kit'+suffix+'.glb')
 templates={n:bpy.data.objects[n] for n in ['P_MeridianStraightTrack','P_MeridianCurvedTrack15']}
 for o in list(bpy.data.objects):
  if o not in templates.values():bpy.data.objects.remove(o,do_unlink=True)
 for i,p in enumerate(route['modules']):
  t=templates['P_MeridianCurvedTrack15' if p['curved'] else 'P_MeridianStraightTrack'];o=t.copy();o.data=t.data;sc.collection.objects.link(o);o.name='ActualRoadModule_%02d'%i
  o.location=(p['x'],-p['z'],0);o.rotation_euler=(0,0,-p['heading']);o.scale.x=-1 if p['mirror'] else 1
 for o in templates.values():bpy.data.objects.remove(o,do_unlink=True)
 load('AethelGravCar_base'+suffix+'.glb')
 car=bpy.data.objects['AethelGravCarRoot'];p=route['car'];car.location=(p['x'],-p['z'],p['y']-.0085);car.rotation_euler=(0,0,-p['heading'])
 forward=Vector((math.sin(p['heading']),math.cos(p['heading']),0));side=Vector((math.cos(p['heading']),-math.sin(p['heading']),0));center=Vector(car.location)
 # Same chase camera, direct actual GLB meshes, no visual overlays/post-glow.
 d=bpy.data.cameras.new('M13_Cinematic_Preview');cam=bpy.data.objects.new('M13_Cinematic_Preview',d);sc.collection.objects.link(cam);sc.camera=cam
 cam.location=center-forward*8.6-side*4+Vector((0,0,4.7));target=center+forward*6+Vector((0,0,.9));cam.rotation_euler=(target-cam.location).to_track_quat('-Z','Y').to_euler();d.lens=28;d.clip_end=320
 w=bpy.data.worlds.new('Nearspace');w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.028,.045,.075,1);w.node_tree.nodes['Background'].inputs[1].default_value=.45;sc.world=w
 def sun(n,energy,color,vec):
  l=bpy.data.lights.new(n,'SUN');l.energy=energy;l.color=color;l.angle=.12;o=bpy.data.objects.new(n,l);sc.collection.objects.link(o);o.rotation_euler=Vector(vec).to_track_quat('-Z','Y').to_euler()
 sun('WarmSun',2.0,(1,.80,.62),(0.7,.2,-1));sun('CoolFill',1.35,(.55,.74,1),(-.4,-.6,-1));sun('Rim',.9,(.65,.84,1),(.5,.6,-.2))
 sc.render.engine='CYCLES';sc.cycles.samples=32;sc.cycles.use_denoising=False;sc.render.resolution_x=1080;sc.render.resolution_y=660;sc.render.resolution_percentage=100;sc.render.threads_mode='FIXED';sc.render.threads=4
 sc.render.image_settings.file_format='PNG';sc.render.filepath=os.path.join(ROOT,variant+'.png')
 if variant=='after':bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT,'M13_Luminous_Track_Editable_Preview_v002.blend'))
 bpy.ops.render.render(write_still=True)
render('before');render('after')
