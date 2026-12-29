# Rebuilt from exact archived v001 Blender source and v002 adapter, not lost workspace.
import bpy, math, os
from mathutils import Vector
ROOT=os.path.dirname(os.path.abspath(__file__))
bpy.ops.wm.open_mainfile(filepath=os.path.join(ROOT,'source/orbital_environment.blend'))
sc=bpy.context.scene;geo=bpy.data.collections['Orbital_BeautyScene']
for o in geo.objects:
 n=o.name;o.hide_render=n.startswith(('Traverse_Bridge_','OrbitalTrack_','TrackSupport_','DistantLanding_')) or (n.startswith('Debris_') and int(n.split('_')[1])%4!=0);o.hide_set(False)
for coll in ['Orbital_ModularKit','Orbital_CollisionProxies','ExportOnly_StaticZoneBatches']:
 for o in bpy.data.collections[coll].objects:o.hide_render=True;o.hide_set(True)
cam=sc.camera;cam.location=(18,-29,13.5);cam.rotation_euler=(Vector((-.2,4,-1))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.lens=29
bpy.data.objects['Warm_Key'].data.energy=2.7;bpy.data.objects['Soft_Blue_Fill'].data.energy=1.2
sc.render.engine='CYCLES';sc.cycles.samples=24;sc.cycles.use_denoising=False;sc.render.resolution_x=960;sc.render.resolution_y=610;sc.render.resolution_percentage=100;sc.render.threads_mode='FIXED';sc.render.threads=4
sc.render.image_settings.file_format='PNG';sc.render.filepath=os.path.join(ROOT,'before.png');bpy.ops.render.render(write_still=True)
for i in range(4):
 o=geo.objects[f'Playable_Ledge_{i:02}'];o.data=o.data.copy();d=min(v.co.z for v in o.data.vertices);dy=[-.65,.35,-.35,1.1][i];dx=[.65,-.7,.4,.85][i];deep=[1.8,1.46,1.65,2.08][i]
 for v in o.data.vertices:
  z=v.co.z
  if z<-.38:
   f=min(1,(-z-.38)/(-d-.38))**1.25;v.co.x=v.co.x*(1-.29*f)+dx*f;v.co.y=v.co.y*(1-.22*f)+dy*f;v.co.z=z-(deep-1)*(-d)*f
 slots={m.name:k for k,m in enumerate(o.data.materials)}
 for p in o.data.polygons:
  if max(o.data.vertices[j].co.z for j in p.vertices)<-.38:
   frac=-sum(o.data.vertices[j].co.z for j in p.vertices)/len(p.vertices)/(-d*deep)
   k=('darkrock' if p.index%4 else 'shadow') if frac>.64 else ('slate' if p.index%3 else 'rock') if frac>.43 else ('strata' if p.index%3 else 'rock')
   if k in slots:p.material_index=slots[k]
 # Same boundary, flat contour inset for intentionally art-directed surface. No raised geometry.
 old=o.data;verts=[tuple(v.co) for v in old.vertices];faces=[];mids=[]
 for p in old.polygons:
  ids=list(p.vertices)
  if len(ids)>=8 and all(abs(old.vertices[k].co.z)<1e-7 for k in ids):
   ctr=sum((old.vertices[k].co for k in ids),Vector())/len(ids);inner=[]
   for j,k in enumerate(ids):
    v=old.vertices[k].co;pos=ctr+(v-ctr)*(.72+.10*math.sin(j*2.13+i));pos.z=0;inner.append(len(verts));verts.append(tuple(pos))
   faces.append(inner);mids.append(p.material_index)
   for j,k in enumerate(ids):
    nxt=(j+1)%len(ids);faces.append([k,ids[nxt],inner[nxt],inner[j]])
    shade='strata' if j in (1,2,7) else 'dust' if j in (4,5) else 'buff';mids.append(slots.get(shade,p.material_index))
  else:faces.append(ids);mids.append(p.material_index)
 if len(verts)>len(old.vertices):
  mesh=bpy.data.meshes.new(o.name+'_v003');mesh.from_pydata(verts,[],faces)
  for m in old.materials:mesh.materials.append(m)
  for p,mid in zip(mesh.polygons,mids):p.material_index=mid;p.use_smooth=False
  mesh.update();o.data=mesh
 o.data.update()
for name in ['Debris_008','Debris_020','Debris_036','Debris_048','Debris_068']:
 o=geo.objects.get(name)
 if not o or o.hide_render:continue
 if abs(o.location.x)<11:o.location.x=math.copysign(11.8,o.location.x)
 o.location.z=min(o.location.z,-.5)-1.0;o.scale*=1.75
def lin(h):return tuple((x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4) for x in [int(h[i:i+2],16)/255 for i in (0,2,4)])
for name,h in {'buff':'B1A28A','dust':'89765F','rock':'7D756B','strata':'A18768','darkrock':'2E3544','slate':'49596B','shadow':'273241','bronze':'8C6B47','copper':'AF895C','edge':'C0A984'}.items():
 m=bpy.data.materials.get(name)
 if m:m.diffuse_color=(*lin(h),1);m.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=(*lin(h),1)
bpy.context.view_layer.update();bpy.ops.object.select_all(action='DESELECT')
for o in geo.objects:o.hide_set(False);o.select_set(True)
bpy.context.view_layer.objects.active=geo.objects[0]
bpy.ops.export_scene.gltf(filepath=os.path.join(ROOT,'assets','orbital_sample_scene.glb'),export_format='GLB',use_selection=True,export_extras=True,export_animations=False,export_yup=True)
bpy.ops.object.select_all(action='DESELECT');sc.render.filepath=os.path.join(ROOT,'after.png')
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT,'M11_Orbital_Visual_Refinement_v003.blend'));bpy.ops.render.render(write_still=True)
