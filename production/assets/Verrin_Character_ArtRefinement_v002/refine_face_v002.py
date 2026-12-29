import bpy, math, json
from mathutils import Vector,Quaternion
from pathlib import Path
P=Path(__file__).resolve().parent;sc=bpy.context.scene;rig=bpy.data.objects['Vanguard'];face=bpy.data.objects['Unmasked'];hair=bpy.data.objects['Crown']
meshes=[o for o in bpy.data.objects if o.type=='MESH']
bone_snap=[(b.name,b.parent.name if b.parent else None,[list(r) for r in b.matrix_local]) for b in rig.data.bones]
def geom(o):return [tuple(v.co) for v in o.data.vertices]
def weights(o):return [[(g.group,round(g.weight,8)) for g in v.groups] for v in o.data.vertices]
oldface,oldhair=geom(face),geom(hair);weight_snap={o.name:weights(o) for o in meshes}
# Distinct original adult pilot face. Deliberate contour not artificial scar or copied likeness.
# Maskless face already has physical eye, iris, brow, mouth geometry. Transform all face elements
# consistently by shared spatial coordinates, maintaining attached eye layers and exact rig groups.
for v in face.data.vertices:
 x,y,z=v.co
 jaw=max(0,min(1,(1.686-z)/.105))
 cheek=math.exp(-((z-1.665)/.043)**2)
 v.co.x=x*(1+.09*jaw+.018*cheek)
 if y>0:
  # gentle nose and lips, avoid harsh exaggerated profile.
  central=math.exp(-(x/.039)**2)
  if 1.63<z<1.69:v.co.y=y-.006*central
  v.co.z=z+.004*jaw
# eyebrows/eye socket relief: soften angular midnight brow above eyes while retaining upper eye outline.
brows=set()
for poly in face.data.polygons:
 if face.data.materials[poly.material_index].name=='Midnight' and poly.center.z>1.705 and poly.center.y>.08:
  brows.update(poly.vertices)
for i in brows:
 v=face.data.vertices[i];x,y,z=v.co
 # Brow tails slightly lower and less stark; blend only existing brow geometry.
 v.co.z=1.707+(z-1.707)*.68+.002
# shorter swept quiff: preserve mesh topology, skin weights and recognizable asymmetric silhouette.
for v in hair.data.vertices:
 x,y,z=v.co
 over=max(0,z-1.79)
 v.co.z=z-over*.48
 # Compress outward spike tips, retain side-swept fringe and temple silhouette.
 v.co.x=x*(.92 if abs(x)>.12 else .98)
 if y<-.10:v.co.y=-.10+(y+.10)*.66
 if y>.115:v.co.y=.115+(y-.115)*.66
# Raised crown and a dark scalp base close the small exposed scalp discovered in render QA.
 if z>1.79 and abs(x)<.13 and abs(y)<.13:
  v.co.z=max(v.co.z,1.839-.035*((x/.13)**2+(y/.14)**2))
hair.data.update();face.data.update()
for poly in face.data.polygons:
 if face.data.materials[poly.material_index].name=='Skin' and poly.center.z>1.803:
  poly.material_index=3
face.data.update()
# No scars, tattoos, or generated skin imagery. Restrained warm skin and matte dark hair.
pal={'Skin':(.64,.32,.195),'Shade':(.36,.145,.10),'Parchment':(.86,.81,.67),'Midnight':(.022,.022,.028),'Iris':(.025,.22,.22),'Ink':(.009,.009,.012),'Pearl':(.71,.70,.64),'Gleam':(.064,.06,.08),'Indigo':(.028,.033,.046),'Fabric':(.035,.09,.105),'Hem':(.09,.21,.23),'Violet':(.03,.051,.065),'Porcelain':(.78,.735,.64),'Copper':(.39,.185,.064)}
changes={}
for n,c in pal.items():
 m=bpy.data.materials[n];b=m.node_tree.nodes.get('Principled BSDF')
 changes[n]={'old':list(b.inputs['Base Color'].default_value),'new':list(c)}
 b.inputs['Base Color'].default_value=(*c,1);m.diffuse_color=(*c,1)
 if not b.inputs['Roughness'].is_linked:b.inputs['Roughness'].default_value=.82 if n in ('Skin','Shade','Midnight','Gleam','Indigo','Fabric','Hem','Violet') else .74
 if not b.inputs['Metallic'].is_linked:b.inputs['Metallic'].default_value=.18 if n=='Copper' else 0
for n in ('Ice','Ember'):
 b=bpy.data.materials[n].node_tree.nodes.get('Principled BSDF')
 if not b.inputs['Emission Strength'].is_linked:b.inputs['Emission Strength'].default_value=min(.45,b.inputs['Emission Strength'].default_value)
assert len(rig.data.bones)==59 and bone_snap==[(b.name,b.parent.name if b.parent else None,[list(r) for r in b.matrix_local]) for b in rig.data.bones]
assert all(weights(o)==weight_snap[o.name] for o in meshes)
assert len(oldface)==len(face.data.vertices) and len(oldhair)==len(hair.data.vertices)
def reset():
 for b in rig.pose.bones:
  b.rotation_mode='QUATERNION';b.rotation_quaternion=(1,0,0,0);b.location=(0,0,0);b.scale=(1,1,1)
rig.animation_data.action=None;reset();sc.frame_set(1);bpy.context.view_layer.update()
def coords(o):
 d=bpy.context.evaluated_depsgraph_get();q=o.evaluated_get(d);return [q.matrix_world@v.co for v in q.data.vertices]
rest={o.name:coords(o) for o in [face,hair]};samples=[]
for a in bpy.data.actions:
 rig.animation_data.action=a
 for fr in [1,8,16,24]:
  sc.frame_set(fr);bpy.context.view_layer.update()
  for o in [face,hair]:
   p=coords(o);samples.append({'clip':a.name,'frame':fr,'mesh':o.name,'finite':all(math.isfinite(v) for q in p for v in q),'max_displacement_m':round(max((q-r).length for q,r in zip(p,rest[o.name])),6)})
assert all(x['finite'] for x in samples)
rig.animation_data.action=None;reset();sc.frame_set(1)
bpy.ops.object.select_all(action='DESELECT')
for o in meshes+[rig]:o.hide_set(False);o.hide_render=False;o.hide_viewport=False;o.select_set(True)
bpy.context.view_layer.objects.active=rig
bpy.ops.export_scene.gltf(filepath=str(P/'Verrin_v002_Base.glb'),use_selection=True,export_animations=False)
rig.animation_data.action=bpy.data.actions['Idle']
bpy.ops.export_scene.gltf(filepath=str(P/'Verrin_v002_PosePreview.glb'),use_selection=True,export_animations=True,export_animation_mode='ACTIONS')
rig.animation_data.action=None;reset();sc.frame_set(1)
bpy.ops.wm.save_as_mainfile(filepath=str(P/'Verrin_v002.blend'),compress=True)
(P/'face_refinement_manifest.json').write_text(json.dumps({'source':'verified Verrin v001 derivative, Vanguard commit cb443892','bone_rest_and_skin_weights_unchanged':True,'no_scars_default':True,'changed_meshes':{'Unmasked':{'vertices':len(oldface),'brow_vertices_adjusted':len(brows),'max_displacement_m':max((Vector(a)-b.co).length for a,b in zip(oldface,face.data.vertices))},'Crown':{'vertices':len(oldhair),'max_displacement_m':max((Vector(a)-b.co).length for a,b in zip(oldhair,hair.data.vertices))}},'material_changes':changes,'samples':samples,'notes':'Same source topology, eyes and skin mesh; only deliberate silhouette/shape/material edits; no new scars or tattoos. Existing clips are demonstrations.'},indent=2))
# Real geometry studio previews. Render-only scarf pose bends the mantle gently down rather than showing extended bind tail.
for n in ['Helmet','Sabre','Sidearm']:bpy.data.objects[n].hide_render=True
sc.render.engine='CYCLES';sc.cycles.samples=24;sc.cycles.use_denoising=False;sc.render.resolution_percentage=100
sc.world=bpy.data.worlds.new('StudioWorld');sc.world.color=(.05,.055,.065);sc.view_settings.view_transform='AgX'
def light(name,loc,power,size,col):
 d=bpy.data.lights.new(name,'AREA');d.energy=power;d.size=size;d.color=col;o=bpy.data.objects.new(name,d);sc.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector((0,0,1))-o.location).to_track_quat('-Z','Y').to_euler()
light('Key',(3,4,5),500,4,(1,.92,.82));light('Fill',(-3,3,3),350,3,(.81,.92,1));light('Rim',(0,-4,3),400,3,(.96,.98,1))
floor=bpy.data.materials.new('StudioFloor');floor.diffuse_color=(.035,.047,.055,1)
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.02));bpy.context.object.data.materials.append(floor)
cd=bpy.data.cameras.new('StudioCamera');cam=bpy.data.objects.new('StudioCamera',cd);sc.collection.objects.link(cam);sc.camera=cam;cd.type='ORTHO'
def draw(name,pos,target,scale,w,h):
 cam.location=pos;cam.rotation_euler=(Vector(target)-cam.location).to_track_quat('-Z','Y').to_euler();cd.ortho_scale=scale;sc.render.resolution_x=w;sc.render.resolution_y=h;sc.render.filepath=str(P/(name+'.png'));bpy.ops.render.render(write_still=True)
# The original silk rest chain retains exact bone transforms; only studio pose adjusted.
for n,d in [('Silk0',55),('Silk1',10),('Silk2',5),('Silk3',7),('Silk4',3)]:
 b=rig.pose.bones[n];axis=b.bone.matrix_local.to_quaternion().inverted()@Vector((1,0,0));b.rotation_quaternion=Quaternion(axis,math.radians(d))
bpy.context.view_layer.update()
draw('Face_Front',(0,4,1.72),(0,0,1.60),.77,760,760)
draw('Face_ThreeQuarter',(2.4,4,1.73),(0,0,1.60),.81,760,760)
draw('Full_ThreeQuarter',(2,4,1.12),(0,0,.92),2.08,680,920)
bpy.data.objects['Helmet'].hide_render=False;bpy.data.objects['Unmasked'].hide_render=True;bpy.data.objects['Crown'].hide_render=True
draw('Helmet_ThreeQuarter',(2.4,4,1.72),(0,0,1.60),.81,760,760)
