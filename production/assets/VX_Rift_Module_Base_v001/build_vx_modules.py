import bpy, math, json, hashlib
from pathlib import Path
from mathutils import Vector,Matrix
P=Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene
def mat(n,col,rough=.76,metal=.12):
 m=bpy.data.materials.new(n);m.diffuse_color=(*col,1);m.use_nodes=True;bs=m.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(*col,1);bs.inputs['Roughness'].default_value=rough;bs.inputs['Metallic'].default_value=metal;return m
m_ivory=mat('Painted_Ivory',(.77,.71,.56));m_orange=mat('Muted_Burnt_Orange',(.48,.16,.061));m_dark=mat('Graphite_Matte',(.055,.071,.083));m_bronze=mat('Warm_Bronze',(.32,.20,.10));m_blue=mat('Slate_Blue',(.07,.16,.22));m_violet=mat('Mineral_Violet',(.27,.15,.40),.54,.05);m_lilac=mat('Mineral_Light_Plane',(.43,.31,.57),.58,.04)
spec={'FinKit':{'carbon':(.74,.68,.54),'gunmetal':(.43,.13,.045)},'Plating':{'copper':(.38,.25,.10),'gunmetal':(.16,.24,.22)},'TwinBoost':{'gunmetal':(.07,.13,.17),'copper':(.46,.17,.065),'carbon':(.035,.043,.048),'amber':(.52,.25,.07),'titanium':(.26,.3,.29)},'FluxCell':{'gunmetal':(.09,.12,.15),'copper':(.24,.15,.09),'carbon':(.045,.052,.062),'ion':(.27,.15,.42),'titanium':(.38,.41,.41)},'VXShip':{'VX Signal Orange':(.53,.18,.065),'VX Ivory Paint':(.79,.74,.61),'Cockpit Glass':(.027,.05,.06),'VX Navy':(.064,.10,.15),'Gate Gold Trim':(.32,.21,.11),'Engine Cyan':(.09,.32,.32)},'RiftShip':{'Rift Crimson':(.24,.13,.37),'Rift Gunmetal':(.065,.06,.13),'Rift Eye':(.29,.21,.49)}}
assets={}
def root(n):
 r=bpy.data.objects.new(n,None);sc.collection.objects.link(r);return r
def mesh(n,vs,fs,material,r):
 d=bpy.data.meshes.new(n);d.from_pydata(vs,[],fs);d.update();o=bpy.data.objects.new(n,d);sc.collection.objects.link(o);o.data.materials.append(material);o.parent=r;return o
def box(n,center,dim,material,r,bevel=.025):
 bpy.ops.mesh.primitive_cube_add(size=1,location=center);o=bpy.context.object;o.name=n;o.scale=dim;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.data.materials.append(material);o.parent=r
 if bevel:
  mod=o.modifiers.new('Visual chamfer','BEVEL');mod.width=bevel;mod.segments=1;bpy.context.view_layer.objects.active=o;bpy.ops.object.modifier_apply(modifier=mod.name)
 return o
def recolor(m,name,col):
 c=m.copy();c.name=name;m=c
 if not m.use_nodes:m.use_nodes=True
 b=m.node_tree.nodes.get('Principled BSDF')
 if b:
  b.inputs['Base Color'].default_value=(*col,1);b.inputs['Roughness'].default_value=.76;b.inputs['Metallic'].default_value=.10
  if 'Emission Strength' in b.inputs:b.inputs['Emission Strength'].default_value=.12 if 'Eye' in name or 'ion' in name or 'Cyan' in name else 0
 m.diffuse_color=(*col,1);return m
# Source selected object groups only; other pack objects deleted immediately (nothing new from weapon geometries).
for f,names in [('foundry.glb',['FinKit','Plating','TwinBoost','FluxCell']),('frontier-v2.glb',['VXShip','RiftShip'])]:
 before=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=str(P/'source'/f));added=set(bpy.data.objects)-before
 for n in names:
  top=next(o for o in added if o.name==n);top.location=(0,0,0);bpy.context.view_layer.update()
  keep=[o for o in [top,*top.children_recursive] if o.type=='MESH']
  r=root(n+'_AssetRoot')
  for o in keep:
   w=o.matrix_world.copy();o.parent=r;o.matrix_world=w;o.name=n+'_StockHull' if len(keep)==1 else n+'_'+o.name
   for i,m in enumerate(o.data.materials):
    col=spec[n].get(m.name)
    if col:o.data.materials[i]=recolor(m,n+'_'+m.name,col)
  assets[n]={'root':r,'source':f,'source_geometry':True,'source_meshes':len(keep),'source_triangles':sum(sum(len(p.vertices)-2 for p in o.data.polygons) for o in keep)}
  added-=set(keep)
 for o in list(added):bpy.data.objects.remove(o,do_unlink=True)
# Nonfunctional ornamental covers only. No gun, missile, launch tube, aim or functional part.
for n,accent in [('Railguns_SocketCover',m_blue),('MissileRack_SocketCover',m_orange)]:
 r=root(n+'_AssetRoot');box(n+'_BlankShell',(0,0,0),(.83,.60,.23),m_dark,r,.065);box(n+'_DecorativeFace',(0,0,.126),(.66,.46,.07),accent,r,.045);box(n+'_Crest',(0,0,.169),(.20,.21,.025),m_ivory,r,.018)
 assets[n]={'root':r,'source':'original decorative shell; no source weapon geometry','source_geometry':False,'source_meshes':0,'source_triangles':0}
# Art accents, placed only on generic visual surfaces.
def bounds(r):
 b=[o.matrix_world@Vector(c) for o in r.children_recursive if o.type=='MESH' for c in o.bound_box]
 return [(min(v[i] for v in b),max(v[i] for v in b)) for i in range(3)]
def anchor(r,n,xyz):
 a=bpy.data.objects.new(n,None);a.empty_display_type='PLAIN_AXES';a.empty_display_size=.12;sc.collection.objects.link(a);a.parent=r;a.location=xyz;return a
for n in ('FinKit','Plating','TwinBoost','FluxCell','VXShip','RiftShip'):
 r=assets[n]['root'];bpy.context.view_layer.update();bb=bounds(r)
 # Graceful design cue: Source VX remains ivory-orange; Rift has decorative faceted mineral shard.
 if n=='VXShip':
  # Decorative triangular silhouette overlay over source stock fuselage; aesthetic only.
  for sign in (-1,1):
   vs=[(2.48,sign*.10,1.57),( .72,sign*.72,1.84),(-1.70,sign*2.28,1.39),(-1.72,sign*.79,1.60),(2.48,sign*.10,1.46)]
   mesh('VX_Ivory_Sweep_'+str(sign),vs,[(0,1,2,3),(0,4,3),(3,4,2)],m_ivory,r)
   mesh('VX_Orange_Trim_'+str(sign),[(1.78,sign*.28,1.65),(.65,sign*.77,1.86),(.34,sign*.84,1.80),(1.53,sign*.31,1.66)],[(0,1,2,3)],m_orange,r)
 if n=='RiftShip':
  x0=sum(bb[0])/2;y0=sum(bb[1])/2;z0=bb[2][1]-.25
  vs=[(x0,y0,z0+.51),(x0+.31,y0+.07,z0),(x0,y0+.27,z0-.03),(x0-.24,y0,z0),(x0,y0-.27,z0-.03),(x0,y0,z0-.29)]
  o=mesh('Rift_Visual_Crystal_Crest',vs,[(0,1,2),(0,2,3),(0,3,4),(0,4,1),(5,2,1),(5,3,2),(5,4,3),(5,1,4)],m_violet,r);o.data.materials.append(m_lilac)
  for j,p in enumerate(o.data.polygons):p.material_index=j%2
  for j,(cx,cy,cz,rad,height) in enumerate([(-.20,0,2.05,.52,1.37),(-.55,.72,1.80,.34,.84),(-.68,-.60,1.82,.31,.77),(.12,0,.63,.39,.64)]):
   if j==3:height=-height
   vs=[(cx,cy,cz+height),(cx+rad,cy,cz),(cx,cy+rad,cz+.05),(cx-rad,cy,cz),(cx,cy-rad,cz-.06),(cx,cy,cz-height*.35)]
   o=mesh('Rift_Mineral_Cluster_'+str(j),vs,[(0,1,2),(0,2,3),(0,3,4),(0,4,1),(5,2,1),(5,3,2),(5,4,3),(5,1,4)],m_violet,r);o.data.materials.append(m_lilac)
   for i,poly in enumerate(o.data.polygons):poly.material_index=(i+j)%2
 if n=='Plating':
  # Matte graphic tiles on one existing display surface; ornamental panel only.
  x0=sum(bb[0])/2;z0=bb[2][1]+.018
  for s in (-1,1):box('Plating_VisualTile_'+str(s),(x0,s*.32,z0),(.25,.24,.035),m_bronze,r,.025)
manifest={'source_commit':'cb443892f4c947bdf0bbefca613dbf1e9610ee4e','foundry_git_blob':'391c10f4eeffcd3555346eac94244cf9025a9d0e','frontier_v2_git_blob':'0b6460190f909d8be85ba2703db5f97469448dd6','coordinate':'Blender +X nose, +Z up (inherited origin and orientation from source), GLB +Y up. Source metre units retained for six assets; decorative covers arbitrary art scale. No functional module engineering.','assets':{}}
def select(objects,act):
 bpy.ops.object.select_all(action='DESELECT')
 for o in objects:o.hide_set(False);o.select_set(True)
 bpy.context.view_layer.objects.active=act
for n,d in assets.items():
 r=d['root'];bpy.context.view_layer.update();bb=bounds(r);dim=[q[1]-q[0] for q in bb];ctr=tuple(sum(q)/2 for q in bb)
 a=anchor(r,n+'_VisualRootPivot',(0,0,0));c=anchor(r,n+'_VisualCenter',ctr)
 # Named centers only; no targeting, weapon or attachment engineering.
 select([r,*r.children_recursive],r);bpy.ops.export_scene.gltf(filepath=str(P/(n+'_base_v001.glb')),use_selection=True,export_animations=False)
 cr=root(n+'_CollisionRoot');proxy=box('COL_'+n+'_VisualBounds',ctr,dim,m_dark,cr,0)
 select([cr,proxy],cr);bpy.ops.export_scene.gltf(filepath=str(P/(n+'_collision_v001.glb')),use_selection=True,export_animations=False)
 cr.hide_render=True;proxy.hide_render=True;cr.hide_set(True);proxy.hide_set(True);d['collision']=cr
 tris=sum(sum(len(p.vertices)-2 for p in o.data.polygons) for o in r.children_recursive if o.type=='MESH')
 manifest['assets'][n]={'source':d['source'],'source_geometry':d['source_geometry'],'source_triangle_count':d['source_triangles'],'render_triangles':tris,'bounds_blender_m':bb,'dimensions_blender_m':dim,'pivot':a.name,'pivot_position':[0,0,0],'visual_center':list(ctr),'collision':'separate coarse box artist proxy; not tested game physics'}
# Preserve a real combined editable source separated by root and arranged in an atlas only inside .blend.
for i,(n,d) in enumerate(assets.items()):
 d['root'].location=(i%4*10, -(i//4)*10,0);d['collision'].location=d['root'].location
bpy.data.orphans_purge(do_recursive=True)
bpy.ops.wm.save_as_mainfile(filepath=str(P/'VX_Rift_Modules_Base_v001.blend'),compress=True)
(P/'asset_manifest.json').write_text(json.dumps(manifest,indent=2))
# Render each asset in an actual studio; move selected root back to its authored origin temporarily.
sc.world=bpy.data.worlds.new('Studio');sc.world.color=(.028,.034,.041);sc.render.engine='CYCLES';sc.cycles.samples=16;sc.cycles.use_denoising=False;sc.view_settings.view_transform='AgX';sc.render.resolution_x=730;sc.render.resolution_y=540;sc.render.resolution_percentage=100
def light(name,loc,pow,size,color):
 b=bpy.data.lights.new(name,'AREA');b.energy=pow;b.size=size;b.color=color;o=bpy.data.objects.new(name,b);sc.collection.objects.link(o);o.location=loc;o.rotation_euler=(-o.location).to_track_quat('-Z','Y').to_euler()
light('Key',(5,-5,8),950,7,(1,.88,.72));light('Fill',(-4,4,6),680,6,(.75,.87,1));light('Rim',(0,4,3),410,4,(.9,.96,1))
cd=bpy.data.cameras.new('StudioCam');cam=bpy.data.objects.new('StudioCam',cd);sc.collection.objects.link(cam);sc.camera=cam;cd.type='ORTHO'
for n,d in assets.items():
 r=d['root'];r.location=(0,0,0)
 for k,e in assets.items():
  for o in [e['root'],*e['root'].children_recursive]:o.hide_render=k!=n
 bpy.context.view_layer.update();bb=bounds(r);dim=[q[1]-q[0] for q in bb];ctr=Vector([sum(q)/2 for q in bb])
 scale=max(dim)*1.66;cd.ortho_scale=max(scale,1.0);cam.location=ctr+Vector((5,-7,6)).normalized()*max(dim)*2.5;cam.rotation_euler=(ctr-cam.location).to_track_quat('-Z','Y').to_euler()
 sc.render.filepath=str(P/(n+'_Preview.png'));bpy.ops.render.render(write_still=True)
