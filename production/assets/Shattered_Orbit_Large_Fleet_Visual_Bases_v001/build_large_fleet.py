"""Original large fleet visual variants of verified Foundry class dimensions;
all geometry decorative fictional spacecraft, no functional systems or real weapons.
Stock convention +X nose, Z-up authoring/Y-up glTF, center pivot.
"""
import bpy,math,os,json,bmesh
from mathutils import Vector,Euler,Matrix
from math import sin,cos,pi
ROOT=os.path.dirname(os.path.abspath(__file__))
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
for c in list(bpy.data.collections):bpy.data.collections.remove(c)
sc=bpy.context.scene;sc.unit_settings.system='METRIC';sc.unit_settings.scale_length=1
def coll(n):
 c=bpy.data.collections.new(n);sc.collection.children.link(c);return c
AS=coll('Large_Fleet_Asset_Sources');CO=coll('Rest_Bounds_Proxies');RE=coll('Render_Only')
def lin(h):return tuple(v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4 for v in (int(h[i:i+2],16)/255 for i in (0,2,4)))
M={}
def mat(n,h,met=.10,rough=.74,emit=0):
 m=bpy.data.materials.new(n);m.use_nodes=True;m.diffuse_color=(*lin(h),1);p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=m.diffuse_color;p.inputs['Metallic'].default_value=met;p.inputs['Roughness'].default_value=rough
 if emit:p.inputs['Emission Color'].default_value=m.diffuse_color;p.inputs['Emission Strength'].default_value=emit
 M[n]=m
for n,h in {'seam':'303640','gun':'49535D','slate':'646F76','slate_hi':'848E8B','light':'C4C3B5','ivory':'D5CFC0','steel':'9A9D97','rust':'9A5947','rust_hi':'BD7D57','amber':'D5AA73','brass':'927856','dark':'333E49','darkhi':'4B5761','teal':'638C8C','tealhi':'88A8A2','tealdark':'3C696B','window':'1D4050','nav':'9DBDB6','proxy':'B76551'}.items():mat(n,h,.17 if n in ('steel','gun','brass','slate') else .07)
mat('warm_marker','CFB58A',.08,.8,.18);mat('cool_marker','91BEBB',.02,.78,.22);mat('red_marker','C87358',.02,.8,.14)
class Craft:
 def __init__(self):self.v=[];self.f=[];self.c=[]
 def loft(self,n,p,rows,rotation=(0,0,0),bevel=.20):
  # Cross section clipped rectangle in YZ, loft along X. Exact contour dimensions via source-style stations.
  R=Euler(rotation).to_matrix();start=len(self.v)
  for x,w,h,*off in rows:
   wo,ho=(off+[0,0])[:2] if isinstance(off,list) else (0,0)
   yz=[(-w*(1-bevel),-h),(w*(1-bevel),-h),(w,-h*(1-bevel)),(w,h*(1-bevel)),(w*(1-bevel),h),(-w*(1-bevel),h),(-w,h*(1-bevel)),(-w,-h*(1-bevel))]
   self.v += [tuple(Vector(p)+R@Vector((x,y+wo,z+ho))) for y,z in yz]
  self.f.append(tuple(start+i for i in reversed(range(8))));self.c.append(n)
  for j in range(len(rows)-1):
   for i in range(8):self.f.append((start+j*8+i,start+j*8+(i+1)%8,start+(j+1)*8+(i+1)%8,start+(j+1)*8+i));self.c.append(n)
  self.f.append(tuple(start+8*(len(rows)-1)+i for i in range(8)));self.c.append(n)
 def box(self,n,x,y,z,l,w,h,rotation=(0,0,0),bevel=.2):
  # Box with tapered end bevels; no hidden ultra-high-poly modifier.
  d=min(l*.12,w*.08,h*.14)
  self.loft(n,(x,y,z),[(-l/2,w*.45,h*.45),(-l/2+d,w*.5,h*.5),(l/2-d,w*.5,h*.5),(l/2,w*.45,h*.45)],rotation,bevel)
 def strip(self,n,x,y,z,l,w,h=.035,rotation=(0,0,0)):self.box(n,x,y,z,l,w,h,rotation,.05)
 def cap(self,n,x,y,z,l,r,N=12):
  # Exterior painted visual endcap; no engine internals or functional engineering.
  q=len(self.v);self.v.extend((x+t*l/2,y+r*cos(2*pi*i/N),z+r*sin(2*pi*i/N)) for t in [-1,1] for i in range(N))
  self.f.append([q+i for i in reversed(range(N))]);self.c.append(n)
  for i in range(N):self.f.append([q+i,q+(i+1)%N,q+N+(i+1)%N,q+N+i]);self.c.append(n)
  self.f.append([q+N+i for i in range(N)]);self.c.append(n)
 def pods(self,x,y,z,r,n='gun',accent='warm_marker'):
  self.cap(n,x,y,z,.64,r);self.cap('seam',x-.36,y,z,.17,r*.85);self.cap('brass',x-.44,y,z,.035,r*.76);self.cap(accent,x-.465,y,z,.018,r*.64)
 def finish(self,name,source_dims):
  # Existing source documented glTF extents X length, Y height, Z beam. Recenter mesh and fit dimensions.
  dims=(source_dims[0],source_dims[2],source_dims[1]);lo=[min(v[i] for v in self.v) for i in range(3)];hi=[max(v[i] for v in self.v) for i in range(3)]
  center=[(a+b)/2 for a,b in zip(lo,hi)];scale=[d/(b-a) for a,b,d in zip(lo,hi,dims)]
  verts=[tuple((v[i]-center[i])*scale[i] for i in range(3)) for v in self.v]
  d=bpy.data.meshes.new(name+'_VisualMesh');d.from_pydata(verts,[],self.f);d.update();mats=list(dict.fromkeys(self.c));ix={n:i for i,n in enumerate(mats)}
  for n in mats:d.materials.append(M[n])
  for p,n in zip(d.polygons,self.c):p.material_index=ix[n]
  bm=bmesh.new();bm.from_mesh(d);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(d);bm.free();d.update()
  o=bpy.data.objects.new(name+'_ArtBase_v001',d);AS.objects.link(o);o['asset_id']='VEHICLE.LARGE_FLEET.'+name.upper()+'.ART_BASE@v001';o['stock_template_name']=name;o['source_commit']='cb443892f4c947bdf0bbefca613dbf1e9610ee4e';o['forward_axis']='+X';o['status']='proposed original art variant, not runtime stock replacement'
  return o,center,scale
stock={'Freighter':[8.8996,2.608,3.78],'Bulwark':[7.1596,2.83,3.78],'Dreadnought':[13.6296,3.3514,5.46],'Shuttle':[5.8996,2.5695,3.78]}
oldtri={'Freighter':22172,'Bulwark':15788,'Dreadnought':16804,'Shuttle':14396}
roles={'Freighter':'cargo transport / Atlas convoy; stacked removable-case silhouette','Bulwark':'defense corvette; blunt reinforced hull, external panel language only','Dreadnought':'capital command vessel; long tapered split prow and stacked dorsal command bridge, no weapon internals','Shuttle':'civilian passenger/courier and rescue; enclosed boxy teal cabin'}
ships={};proxy={};sockets={};manifest=[]
for name in stock:
 c=Craft()
 if name=='Freighter':
  c.loft('gun',(0,0,0),[(-4.3,1.1,.67),(-3.75,1.64,.87),(-3.0,1.55,.73),(2.90,1.42,.73),(3.8,1.18,.69),(4.25,.84,.52)])
  c.box('rust',-3.46,0,.0,1.35,3.5,2.08)
  c.loft('slate',(3.18,0,.03),[(-.63,1.38,.75),(.35,1.14,.69),(1.0,.90,.55)])
  # Stacked industrial cargo blocks with thin amber/red belts; meaningful separate silhouette by row.
  for k in (-1,1):
   for j in range(4):
    x=-2.15+j*1.34
    for z in (-.56,.56):
     c.box('steel',x,k*.97,z,1.22,1.24,1.02)
     c.box('rust',x-.40,k*.97,z, .11,1.28,1.06)
     c.box('gun',x,k*1.61,z,.46,.045,.40)
     c.strip('rust_hi',x,k*1.66,z,.27,.043,.17)
     c.box('slate_hi',x+.18,k*.97,z+.515 if z>0 else z-.515,.49,.78,.055)
   c.pods(-4.05,k*.93,.02,.56,'gun','warm_marker')
   c.box('slate',-3.58,k*1.55,.02,.83,.36,.92)
  c.box('dark',2.98,0,1.05,.90,1.21,.59);c.strip('window',3.36,0,1.06,.05,1.05,.22)
  for k in(-1,1):c.strip('window',3.06,k*.645,1.10,.42,.035,.17)
  c.box('rust_hi',-3.24,0,1.14,1.01,.93,.20)
  raw={'FX_AftL':(-4.55,-.93,0),'FX_AftR':(-4.55,.93,0),'Socket_Dock':(3.4,0,-.70),'Socket_Cargo':(0,0,1.1),'Socket_RelayBeacon':(3.0,0,1.41)}
 elif name=='Bulwark':
  c.loft('slate',(0,0,0),[(-3.55,1.15,.63),(-2.7,1.64,.95),(-1.12,1.83,1.0),(1.15,1.68,.88),(2.35,1.18,.74),(3.25,.84,.58)])
  c.loft('gun',(0,0,.37),[(-2.25,1.32,.43),(-.4,1.48,.43),(1.5,1.03,.36),(2.58,.65,.24)])
  for k in (-1,1):
   c.box('brass',.27,k*1.42,.05,2.65,.65,1.25)
   c.box('slate_hi',.42,k*1.70,.06,2.30,.25,1.06)
   for j in range(3):c.box('gun',-.30+j*.69,k*1.86,.06,.48,.12,.83)
   c.box('rust_hi',-2.17,k*1.14,.85,.88,.68,.27)
   c.box('seam',.18,k*1.04,1.08,1.37,.39,.07)
   c.box('brass',.18,k*1.04,1.12,1.12,.30,.055)
   c.box('slate_hi',1.48,k*1.12,.78,1.31,.41,.08,rotation=(0,.13,k*.19))
   c.pods(-3.31,k*.91,0,.59,'gun','warm_marker')
   c.box('steel',2.72,k*.54,.00,.75,.56,.94)
   c.box('rust',3.05,k*.56,.035,.16,.58,.92)
   c.strip('warm_marker',3.15,k*.56,.18,.045,.37,.19)
  c.loft('dark',(0,0,1.0),[(-1.8,.73,.18),(-1.16,.83,.40),(.11,.69,.37),(.67,.43,.15)])
  c.box('window',.05,0,1.23,.46,.93,.20)
  c.box('brass',-1.18,0,1.48,.69,.71,.12)
  raw={'FX_AftL':(-3.80,-.91,0),'FX_AftR':(-3.80,.91,0),'Socket_Dock':(0,0,-.96),'FX_VisualBarrierOrigin':(3.35,0,0),'Socket_RelayBeacon':(-1.15,0,1.59)}
 elif name=='Dreadnought':
  c.loft('dark',(0,0,0),[(-5.7,2.06,.78),(-4.5,2.22,1.02),(-2.35,2.55,1.00),(0.4,1.97,.84),(3.1,1.28,.53),(5.1,.44,.29),(5.7,.16,.15)])
  c.loft('slate',(0,0,.41),[(-4.6,1.52,.44),(-2.14,1.75,.59),(0,1.35,.51),(2.8,.87,.31),(4.6,.22,.10)])
  for k in(-1,1):
   # Twin tapered visual hull extensions along the silhouette, not weapons.
   c.loft('gun',(0,k*1.03,-.10),[(-4.55,.91,.55),(-2.83,1.37,.81),(-.66,1.23,.69),(2.16,.74,.45),(5.84,.31,.19),(6.20,.21,.11)])
   c.loft('slate',(0,k*1.16,.33),[(-3.42,.8,.32),(-1.4,.88,.38),(1.87,.48,.24),(5.72,.19,.08)])
   c.box('dark',-4.39,k*1.58,.06,1.75,.82,1.25)
   c.pods(-5.31,k*1.51,0,.63,'gun','warm_marker')
   c.pods(-5.31,k*.49,0,.46,'gun','warm_marker')
   for j in range(6):
    x=-2.51+j*.72;y=k*(2.22-.18*j)
    c.strip('amber',x,y,.24,.32,.055,.057)
    c.box('seam',x,y*.9,.75-.053*j,.53,.50,.08)
   c.box('rust',-2.5,k*1.48,1.04,1.24,.55,.10)
   for j in range(3):
    c.box('seam',-3.25+j*.72,k*2.258,.21,.51,.08,.62)
    c.box('slate_hi',-3.25+j*.72,k*2.31,.21,.38,.05,.43)
   c.box('rust',-.64,k*1.45,.91,1.10,.52,.10)
   c.strip('brass',1.44,k*1.10,.72,1.62,.095,.035,rotation=(0,.085,k*.20))
  c.loft('darkhi',(0,0,.98),[(-3.08,1.05,.28),(-2.18,1.17,.50),(-.70,.79,.47),(.10,.42,.20)])
  c.loft('slate',(0,0,1.39),[(-2.58,.54,.29),(-2.01,.66,.45),(-1.03,.38,.25)])
  c.strip('window',-1.02,0,1.57,.045,.72,.16)
  for k in(-1,1):c.strip('window',-1.70,k*.62,1.53,.64,.045,.12)
  c.box('dark',-2.52,0,1.88,.57,.44,.18)
  c.box('rust_hi',-2.52,0,1.995,.33,.26,.055)
  raw={'FX_AftL':(-5.82,-1.51,0),'FX_AftR':(-5.82,1.51,0),'Socket_Dock':(-.6,0,-1.0),'Socket_Command':(-2.1,0,2.08),'Socket_RelayBeacon':(3.3,0,.55)}
 else:
  c.loft('tealdark',(0,0,0),[(-2.53,1.01,.63),(-1.92,1.5,.94),(1.32,1.49,.94),(2.18,1.20,.75),(2.6,.99,.52)])
  c.loft('teal',(0,0,.14),[(-1.9,1.34,.77),(-1.15,1.53,.88),(1.22,1.52,.87),(1.95,1.10,.71),(2.54,.82,.43)])
  # Enclosed forward cabin/windscreen and side passenger windows.
  c.loft('window',(0,0,.45),[(1.70,1.04,.35),(2.35,.91,.30),(2.55,.83,.17)])
  c.box('tealhi',1.97,0,.95,.55,1.74,.17)
  for k in(-1,1):
   c.box('steel',-1.70,k*1.12,.56,.79,.55,.27)
   c.pods(-2.27,k*.79,0,.46,'gun','cool_marker')
   for j in range(3):c.box('window',-.92+j*.65,k*1.56,.44,.39,.075,.28)
   c.box('tealhi',-.18,k*1.55,-.31,.73,.08,.94)
   c.box('rust_hi',-.18,k*1.575,-.12,.075,.035,.76)
   c.strip('warm_marker',2.41,k*.63,-.36,.045,.28,.14)
   c.box('gun',-.98,k*1.26,-.89,.65,.40,.20)
  c.box('tealhi',-1.3,0,1.07,1.33,1.0,.18)
  c.box('ivory',.23,0,1.05,.54,.68,.14)
  c.strip('rust_hi',.23,0,1.13,.63,.114,.029)
  c.strip('rust_hi',.23,0,1.13,.105,.71,.029)
  raw={'FX_AftL':(-2.79,-.79,0),'FX_AftR':(-2.79,.79,0),'Socket_Dock':(0,0,-1.07),'Socket_PassengerDoor':(-.18,1.60,-.08),'Socket_RescueMarker':(.23,0,1.20)}
 o,center,scale=c.finish(name,stock[name]);ships[name]=o
 # Distinct pivot at center; actual named empties mark only attachment/FX/docking visual origins.
 ls=[]
 for n,p in raw.items():
  q=tuple((p[i]-center[i])*scale[i] for i in range(3));e=bpy.data.objects.new(name+'_'+n,None);AS.objects.link(e);e.parent=o;e.location=q;e.empty_display_size=.16;e['purpose']='decorative/interaction anchor only, no real system'
  ls.append(e)
 sockets[name]=ls
 # Rest hull AABB proxy, no dynamic flight interaction.
 b=Craft();dx,dy,dz=stock[name][0],stock[name][2],stock[name][1]
 # Exact box, no decorative bevel, separate collision.
 vs=[(k*dx/2,j*dy/2,i*dz/2) for i in (-1,1) for j in (-1,1) for k in(-1,1)]
 fs=[(0,2,3,1),(4,5,7,6),(0,1,5,4),(2,6,7,3),(0,4,6,2),(1,3,7,5)]
 d=bpy.data.meshes.new('COL_'+name+'_AABB_Mesh');d.from_pydata(vs,[],fs);d.update();p=bpy.data.objects.new('COL_'+name+'_AABB',d);CO.objects.link(p);p.data.materials.append(M['proxy']);p['purpose']='coarse rest visual envelope only';proxy[name]=p
 o.data.calc_loop_triangles()
 bounds=[max(v.co[i] for v in o.data.vertices)-min(v.co[i] for v in o.data.vertices) for i in range(3)]
 assert all(abs(a-b)<.0001 for a,b in zip(bounds,(dx,dy,dz)))
 assert all(math.isfinite(a) for v in o.data.vertices for a in v.co)
 manifest.append(dict(asset_id=o['asset_id'],name=name,stock_role=roles[name],stock_manifest_glTF_XYZ_m=stock[name],stock_triangles=oldtri[name],new_triangles=len(o.data.loop_triangles),material_primitives=len(set(p.material_index for p in o.data.polygons)),source_commit=o['source_commit'],source_path='tools/foundry.py + docs/manifest.json + docs/MESHES.md',visual_file=name+'_ArtBase_v001.glb',collision_file=name+'_BoundsProxy_v001.glb',coordinates='meters, +X nose stock convention, centered pivot, Blender Z-up / glTF Y-up',sockets=[{'name':e.name,'local_blender_xyz_m':list(e.location),'local_gltf_xyz_m':[e.location.x,e.location.z,-e.location.y]} for e in ls]))
def export(filename,objs):
 bpy.ops.object.select_all(action='DESELECT')
 for o in objs:o.hide_set(False);o.hide_render=False;o.select_set(True)
 bpy.context.view_layer.objects.active=objs[0]
 bpy.ops.export_scene.gltf(filepath=os.path.join(ROOT,filename),export_format='GLB',use_selection=True,export_yup=True,export_extras=True,export_animations=False,export_materials='EXPORT');bpy.ops.object.select_all(action='DESELECT')
for name,o in ships.items():
 export(name+'_ArtBase_v001.glb',[o]+sockets[name]);export(name+'_BoundsProxy_v001.glb',[proxy[name]])
 proxy[name].hide_render=True;proxy[name].hide_set(True)
# Editable blend at centered origins with source collections preserved; show layout via separate preview clones.
for o in AS.objects:o.hide_render=True;o.hide_set(True)
positions=[-24,-8,8,24];preview=[]
for (name,o),x in zip(ships.items(),positions):
 d=o.copy();d.data=o.data;d.name='Preview_'+name;RE.objects.link(d);d.hide_render=False;d.hide_set(False);d.location=(x,0,0);preview.append(d)
world=bpy.data.worlds.new('Fleet_Studio');world.use_nodes=True;world.node_tree.nodes['Background'].inputs[0].default_value=(*lin('263342'),1);world.node_tree.nodes['Background'].inputs[1].default_value=.60;sc.world=world
def light(n,e,c,pos,size):
 d=bpy.data.lights.new(n,'AREA');o=bpy.data.objects.new(n,d);RE.objects.link(o);o.location=pos;o.rotation_euler=(-o.location).to_track_quat('-Z','Y').to_euler();d.energy=e;d.color=c;d.shape='DISK';d.size=size
light('Warm_Key',52000,(1,.83,.65),(6,-24,28),45);light('Cool_Fill',30000,(.67,.83,1),(-8,24,18),43);light('Rim',24000,(.83,.91,1),(0,-7,-22),33)
cd=bpy.data.cameras.new('Camera');cam=bpy.data.objects.new('Camera',cd);RE.objects.link(cam);sc.camera=cam;cd.type='ORTHO';cd.ortho_scale=65
sc.render.engine='CYCLES';sc.cycles.samples=14;sc.cycles.use_denoising=False;sc.render.threads_mode='FIXED';sc.render.threads=2;sc.render.image_settings.file_format='PNG';sc.render.resolution_x=1760;sc.render.resolution_y=440;sc.view_settings.view_transform='AgX';sc.view_settings.look='AgX - Medium High Contrast'
def render(n,camloc,rotation=None,scale=65):
 for x,o in zip(positions,preview):
  o.location=(x,0,0);o.rotation_euler=rotation or (0,0,0)
 cam.location=camloc;cam.rotation_euler=(0,0,0) if n=='fleet_top.png' else (-cam.location).to_track_quat('-Z','Y').to_euler();cd.ortho_scale=scale
 sc.render.filepath=os.path.join(ROOT,n);bpy.context.view_layer.update();bpy.ops.render.render(write_still=True)
json.dump({'schema':1,'status':'original art variants / preproduction asset base; runtime stock unchanged','references':['171741.png','S03_1.jpg','S03_2.jpg'],'source_asset_manifest':'docs/manifest.json cb443892f4c947bdf0bbefca613dbf1e9610ee4e','assets':manifest,'constraints':'No functional weapons, physics internals, vehicle controller, flight performance or game logic; visual decorative hull descriptors and anchor transforms only. Fit exact original stock dimensions; not physical-scale astronomy.'},open(os.path.join(ROOT,'large_fleet_manifest.json'),'w'),indent=2)
cam.location=(0,-50,35);cam.rotation_euler=(-cam.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT,'large_fleet_visual_bases.blend'))
render('fleet_top.png',(0,0,60));render('fleet_side.png',(0,-60,0));render('fleet_front.png',(0,-60,0),rotation=(0,0,-pi/2));render('fleet_threequarter.png',(0,-60,32),rotation=(0,0,-pi/9))
# Individual larger hero views, actual geometry; same source and material.
sc.render.resolution_x=740;sc.render.resolution_y=540;sc.cycles.samples=18
for name,o in zip(ships,preview):
 for p in preview:p.hide_render=(p!=o)
 o.location=(0,0,0);o.rotation_euler=(0,0,0)
 cam.location=(11,-15,11);cam.rotation_euler=(-cam.location).to_track_quat('-Z','Y').to_euler();cd.ortho_scale=stock[name][0]*1.26
 sc.render.filepath=os.path.join(ROOT,name+'_hero.png');bpy.context.view_layer.update();bpy.ops.render.render(write_still=True)
print('DONE',[(a['name'],a['new_triangles'],a['material_primitives']) for a in manifest],flush=True)
