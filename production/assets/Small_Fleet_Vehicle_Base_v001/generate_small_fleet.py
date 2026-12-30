"""Deterministic stylized fictional vehicle art only. Blender +X nose, +Z up, metres. No functional weapons."""
import bpy, json, os, math
from mathutils import Vector
from mathutils.geometry import tessellate_polygon
from math import sin,cos,pi
P=os.path.dirname(os.path.abspath(__file__))
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
sc.unit_settings.system='METRIC'
M={}
def lin(v):return v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4
def mat(n,h,rough=.68,metal=.15,emit=0):
 m=bpy.data.materials.new(n);m.use_nodes=True;bs=m.node_tree.nodes.get('Principled BSDF');rgb=tuple(lin(int(h[i:i+2],16)/255) for i in (0,2,4))+(1,)
 m.diffuse_color=rgb;bs.inputs['Base Color'].default_value=rgb;bs.inputs['Roughness'].default_value=rough;bs.inputs['Metallic'].default_value=metal;bs.inputs['Emission Color'].default_value=rgb;bs.inputs['Emission Strength'].default_value=emit;M[n]=m
for q in [('Ivory','DED9CD'),('IvoryShadow','B6B5AA'),('SignalRed','B44E40'),('FireRed','A73A33'),('FireShadow','6F2828'),('Copper','BB835D'),('NightSlate','34434D'),('NightPanel','465B63'),('Jade','77B3AA'),('WispSilver','949DA6'),('WispBlue','667A84'),('Carbon','30383F'),('Panel','3E474B'),('Steel','7A8387'),('Canopy','142A37',.27,.28),('CanopyEdge','8C9BA0',.55,.25),('Amber','E6A450',.56,.14,.45),('Ion','75B8C4',.57,.1,.45),('Collision','92B2AB',.8,0)]:
 mat(*q)
class Mesh:
 def __init__(self):self.v=[];self.f=[];self.m=[];self.s=[];self.paint_indices=set()
 def add(self,v,f,c,s=False):
  a=len(self.v);self.v.extend(v);self.f.extend([tuple(a+i for i in k) for k in f]);self.m.extend([c]*len(f) if isinstance(c,str) else c);self.s.extend([s]*len(f))
 def hull(self,stations,c,n=10,s=True):
  # station x, radius across y, radius z, center z, center y
  vs=[]
  for x,w,h,z,y in stations:
   for j in range(n):
    a=2*pi*j/n;vs.append((x,y+w*cos(a),z+h*sin(a)))
  f=[tuple(reversed(range(n)))]
  for k in range(len(stations)-1):
   for i in range(n):j=(i+1)%n;f.append((k*n+i,k*n+j,(k+1)*n+j,(k+1)*n+i))
  f.append(tuple(range((len(stations)-1)*n,len(stations)*n)))
  self.add(vs,f,c,s)
 def slab(self,pts,depth,c,edge=None):
  n=len(pts);v=[(x,y,z-depth) for x,y,z in pts]+list(pts)
  # correction outward normals independent mirrored wing orientation
  area=sum(pts[i][0]*pts[(i+1)%n][1]-pts[(i+1)%n][0]*pts[i][1] for i in range(n))
  if area<0:v=v[:n][::-1]+v[n:][::-1]
  f=[tuple(reversed(range(n))),tuple(range(n,2*n))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
  self.add(v,f,[edge or c,c]+[edge or c]*n)
 def box(self,center,size,c):
  x,y,z=center;dx,dy,dz=[a/2 for a in size]
  self.slab([(x-dx,y-dy,z+dz),(x+dx,y-dy,z+dz),(x+dx,y+dy,z+dz),(x-dx,y+dy,z+dz)],2*dz,c)
 def plate(self,pts,c):
  # Project paint-only stripes/panel inlays onto real top triangles, clipping to surface.
  # This avoids floating decals or partially buried geometry. Small offset avoids z-fighting.
  def cross(a,b,p):return (b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0])
  def clip(poly,a,b):
   out=[]
   for i,p in enumerate(poly):
    prev=poly[i-1];u,v=cross(a,b,prev),cross(a,b,p)
    if (u>=-1e-9)!=(v>=-1e-9):
     t=u/(u-v);out.append((prev[0]+t*(p[0]-prev[0]),prev[1]+t*(p[1]-prev[1])))
    if v>=-1e-9:out.append(p)
   return out
  def tris(verts):
   return [tuple(verts[i] if isinstance(i,int) else i for i in t) for t in tessellate_polygon([verts])]
  decaltri=tris([Vector((x,y,0)) for x,y,z in pts])
  intended=sum(p[2] for p in pts)/len(pts);vout=[];fout=[]
  for idx,f in enumerate(self.f):
   if idx in self.paint_indices:continue
   if len(f)<3:continue
   for tri in tris([Vector(self.v[i]) for i in f]):
    a,b,d=[tuple(v) for v in tri];area=cross(a,b,d)
    if area<1e-6:continue
    if abs(sum(v[2] for v in (a,b,d))/3-intended)>.22:continue
    for dt in decaltri:
     poly=[(v.x,v.y) for v in dt]
     for a0,b0 in [(a,b),(b,d),(d,a)]:
      if poly:poly=clip(poly,a0,b0)
     if len(poly)<3:continue
     if abs(sum(poly[i][0]*poly[(i+1)%len(poly)][1]-poly[(i+1)%len(poly)][0]*poly[i][1] for i in range(len(poly))))<1e-6:continue
     offset=len(vout)
     for x,y in poly:
      wa=cross(b,d,(x,y))/area;wb=cross(d,a,(x,y))/area;wd=1-wa-wb
      vout.append((x,y,a[2]*wa+b[2]*wb+d[2]*wd+.006))
     if sum(poly[i][0]*poly[(i+1)%len(poly)][1]-poly[(i+1)%len(poly)][0]*poly[i][1] for i in range(len(poly)))<0:fout.append(tuple(reversed(range(offset,offset+len(poly)))))
     else:fout.append(tuple(range(offset,offset+len(poly))))
  if fout:
   start=len(self.f);self.add(vout,fout,c,False);self.paint_indices.update(range(start,len(self.f)))
 def tube(self,x1,x2,y,z,r1,r2,c,n=14,s=True):self.hull([(x1,r1,r1,z,y),(x2,r2,r2,z,y)],c,n,s)
 def fin(self,coords,y,thick,c,edge=None):
  n=len(coords);v=[(x,y-thick/2,z) for x,z in coords]+[(x,y+thick/2,z) for x,z in coords]
  f=[tuple(range(n)),tuple(reversed(range(n,2*n)))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
  self.add(v,f,[c,c]+[edge or c]*n)
 def make(self,name,col,parent=None):
  d=bpy.data.meshes.new(name);d.from_pydata(self.v,[],self.f);d.update()
  used=list(dict.fromkeys(self.m))
  for m in used:d.materials.append(M[m])
  for p,m,s in zip(d.polygons,self.m,self.s):p.material_index=used.index(m);p.use_smooth=s
  o=bpy.data.objects.new(name,d);col.objects.link(o);o.parent=parent;d.calc_loop_triangles()
  return o
def collection(n):c=bpy.data.collections.new(n);sc.collection.children.link(c);return c
def empty(n,col,parent=None,p=(0,0,0)):
 o=bpy.data.objects.new(n,None);col.objects.link(o);o.parent=parent;o.location=p;o.empty_display_type='PLAIN_AXES';o.empty_display_size=.18;return o
def mirror(pts,s):return [(x,y*s,z) for x,y,z in pts]
def shell(b,x,y,z,r,accent,body='Panel'):
 # Solid ornamental end cap and colored disk, no internal mechanism.
 b.hull([(x-.64*r,.68*r,.68*r,z,y),(x-.33*r,.94*r,.94*r,z,y),(x+.06*r,r,r,z,y),(x+.63*r,.87*r,.87*r,z,y),(x+.90*r,.79*r,.79*r,z,y)],body,16,False)
 b.tube(x-.70*r,x-.60*r,y,z,.67*r,.72*r,'Copper' if accent=='Amber' else 'Steel',16,False)
 b.tube(x-.728*r,x-.71*r,y,z,.48*r,.50*r,accent,16)
 # decorative band spacing, no propulsion engineering detail
 b.tube(x+.05*r,x+.17*r,y,z,1.015*r,1.015*r,'Carbon',16,False)
def canopy(b,variant='Kestrel'):
 data={'Kestrel':[(-.94,.12,.06,.43,0),(-.67,.35,.14,.53,0),(-.21,.41,.24,.53,0),(.43,.36,.20,.45,0),(1.10,.21,.10,.30,0),(1.37,.04,.025,.20,0)],
 'Firewing':[(-.92,.17,.04,.40,0),(-.40,.32,.19,.47,0),(.14,.31,.22,.45,0),(.71,.23,.13,.34,0),(1.44,.04,.026,.13,0)],
 'Nightjar':[(-.80,.15,.025,.32,0),(-.39,.31,.15,.35,0),(.26,.29,.15,.31,0),(.84,.19,.085,.24,0),(1.30,.04,.02,.16,0)]}[variant]
 b.hull(data,'Canopy',14,True)
 # joins along ring sections (decorative visible frame). avoid overlap by slight scale.
 for k in (1,):
  x,w,h,z,y=data[k];b.hull([(x-.023,w*1.015,h*1.02,z,y),(x+.025,w*1.015,h*1.02,z,y)],'CanopyEdge',14,False)
def kestrel():
 b=Mesh();b.hull([(-2.48,.48,.35,0,0),(-2.01,.65,.48,0,0),(-.70,.68,.47,.015,0),(.72,.51,.35,.0,0),(1.68,.34,.23,-.03,0),(3.10,.065,.05,-.09,0)],'Ivory',12,False)
 for s in [-1,1]:
  wing=[(.96,.39,.16),(-1.27,2.38,.10),(-2.25,3.26,.0),(-2.61,3.24,-.02),(-1.93,.63,.15)]
  b.slab(mirror(wing,s),.18,'Ivory','IvoryShadow')
  # unique muted racing chevron, local top surface
  b.plate(mirror([(-.13,.98,.156),(-.43,1.25,.148),(-1.84,2.70,.064),(-2.05,2.99,.035),(-1.72,2.97,.059),(.06,1.12,.158)],s),'SignalRed')
  b.plate(mirror([(-1.84,1.01,.159),(-2.04,2.16,.092),(-2.20,2.43,.078),(-2.28,2.37,.074),(-2.10,.94,.158)],s),'IvoryShadow')
  b.plate(mirror([(-1.92,2.53,.061),(-2.25,3.12,.025),(-2.43,3.13,.017),(-2.21,2.65,.049)],s),'Panel')
  b.box((-2.16,s*.91,-.23),(.54,.24,.16),'Panel')
  b.box((-2.50,s*3.12,.005),(.12,.13,.07),'SignalRed')
 b.plate([(2.23,-.19,.124),(2.23,.19,.124),(2.46,.15,.092),(2.46,-.15,.092)],'SignalRed')
 b.plate([(-1.94,-.14,.492),(-1.02,-.14,.491),(-1.02,.14,.491),(-1.94,.14,.492)],'IvoryShadow')
 b.box((-1.15,0,.489),(.18,.15,.025),'Panel')
 shell(b,-2.53,0,0,.51,'Amber','Carbon');return b,[(-2.91,0,0)],(0.12,0,.55)
def firewing():
 b=Mesh();b.hull([(-2.36,.47,.32,0,0),(-1.70,.71,.43,.025,0),(-.18,.64,.36,.015,0),(1.12,.40,.26,-.025,0),(3.04,.045,.055,-.095,0)],'FireRed',10,False)
 for s in [-1,1]:
  # stepped arrow wing and separated canard silhouette
  b.slab(mirror([(.85,.45,.17),(.13,1.05,.14),(-.94,2.11,.09),(-1.67,3.18,-.015),(-2.40,3.26,-.05),(-1.68,1.43,.07),(-2.16,.70,.14)],s),.17,'FireRed','FireShadow')
  b.slab(mirror([(1.68,.25,.11),(.93,1.18,.055),(.57,1.41,.02),(.70,.40,.10)],s),.10,'FireShadow','Carbon')
  b.plate(mirror([(-.75,1.72,.122),(-1.54,2.99,.018),(-1.87,3.16,-.003),(-1.31,2.89,.036),(-.44,1.53,.132)],s),'Copper')
  b.plate(mirror([(-1.68,1.45,.099),(-1.83,2.46,.047),(-2.13,2.77,.015),(-2.32,2.76,.012),(-1.94,1.40,.112)],s),'FireShadow')
  b.hull([(-2.45,.35,.26,.02,s*.62),(-1.75,.39,.36,.10,s*.62),(-.68,.25,.18,.14,s*.57)],'FireShadow',8,False)
  shell(b,-2.46,s*.63,.03,.38,'Ion','Carbon')
  b.fin([(-2.02,.25),(-1.85,1.11),(-1.35,1.16),(-.91,.37)],s*.65,.13,'FireRed','FireShadow')
  b.box((-1.35,s*.96,.235),(.48,.24,.11),'Carbon')
  b.box((-1.38,s*.96,.297),(.11,.19,.017),'Copper')
  b.box((-2.31,s*3.12,-.012),(.16,.12,.07),'Copper')
 return b,[(-2.75,-.63,.03),(-2.75,.63,.03)],(.12,0,.5)
def nightjar():
 b=Mesh();b.hull([(-2.50,.40,.31,-.03,0),(-1.78,.63,.42,0,0),(-.28,.55,.37,0,0),(1.13,.38,.24,-.06,0),(3.14,.045,.044,-.10,0)],'NightSlate',10,False)
 for s in [-1,1]:
  # cropped broad angular kite, truncated trailing lobes; restrained jade edging
  b.slab(mirror([(1.35,.35,.13),(.35,1.44,.10),(-.75,2.69,.03),(-1.53,3.26,-.04),(-2.19,2.60,-.06),(-1.88,1.55,.03),(-2.43,.88,.10),(-1.9,.5,.14)],s),.16,'NightSlate','Carbon')
  b.slab(mirror([(-.29,1.04,.135),(-1.1,1.72,.09),(-2.02,1.59,.07),(-1.68,.75,.16)],s),.1,'NightPanel','Panel')
  b.plate(mirror([(.19,1.53,.109),(-.79,2.71,.045),(-1.48,3.23,-.018),(-1.73,3.01,-.020),(-.90,2.44,.052),(.05,1.32,.120)],s),'Jade')
  b.plate(mirror([(-1.70,1.83,.063),(-2.10,2.51,-.032),(-2.15,2.40,-.018),(-1.81,1.72,.076)],s),'NightPanel')
  b.hull([(-2.62,.33,.29,.02,s*.67),(-1.66,.38,.37,.08,s*.67),(-.65,.26,.18,.10,s*.63)],'NightPanel',8,False)
  shell(b,-2.59,s*.67,.0,.38,'Ion','Carbon')
  b.fin([(-2.15,.31),(-1.93,.96),(-1.54,.99),(-1.12,.34)],s*.70,.13,'NightPanel','Carbon')
  b.plate(mirror([(-1.92,.75,.963),(-1.59,.75,.986),(-1.58,.77,.951),(-1.93,.77,.936)],s),'Jade')
  b.box((-1.28,s*.93,.25),(.45,.17,.12),'Carbon')
  b.box((-1.31,s*.93,.319),(.25,.10,.012),'Jade')
 return b,[(-2.87,-.67,0),(-2.87,.67,0)],(.13,0,.35)
def wisp():
 b=Mesh();b.hull([(-.67,.22,.22,0,0),(-.38,.32,.33,0,0),(.24,.32,.32,0,0),(.49,.26,.23,0,0),(.58,.17,.13,0,0)],'WispSilver',12,False)
 for s in [-1,1]:
  b.slab(mirror([(.18,.22,.04),(-.15,.46,.03),(-.55,.50,-.03),(-.68,.36,-.03),(-.40,.20,.01)],s),.09,'WispBlue','Carbon')
  b.tube(-.49,.18,s*.33,-.04,.13,.12,'Panel',12,False)
  b.tube(-.53,-.48,s*.33,-.04,.09,.11,'Ion',12)
  b.fin([(-.51,.06),(-.34,.38),(-.20,.31),(-.16,.05)],s*.34,.052,'WispBlue','Panel')
  b.box((.04,s*.25,.27),(.18,.055,.045),'WispBlue')
 b.tube(.47,.605,0,0,.22,.18,'Carbon',16,False);b.tube(.605,.628,0,0,.13,.125,'Amber',16,True)
 b.hull([(-.20,.15,.03,.35,0),(.13,.19,.09,.325,0),(.36,.085,.025,.275,0)],'Canopy',12,True)
 return b,[(-.53,-.33,-.04),(-.53,.33,-.04)],(.628,0,0)
builders={'Kestrel':kestrel,'Firewing':firewing,'Nightjar':nightjar,'Wisp':wisp}
assets={};manifest={'schema':1,'coordinate':'Blender +X nose, +Z up, metres; standard glTF +X nose, +Y up. Source foundry +X orientation retained.','source':'tools/foundry.py, docs/manifest.json at cb443892f4c947bdf0bbefca613dbf1e9610ee4e, read-only','art':['171741.png (fleet reference)','171742.png (Kestrel reference)','S03_0_reference.jpg'],'status':'proposed original stylized vehicle art base only; no game integration, physics, performance claim or functional weapon design','assets':{}}
stock={'Kestrel':(9848,[5.9808,1.271,6.64]),'Firewing':(11008,[5.9808,1.8313,6.64]),'Nightjar':(11008,[5.9808,1.8313,6.64]),'Wisp':(1396,[1.484,.7891,.9979])}
for name,fn in builders.items():
 c=collection(name+'_Visual');r=empty(name+'_Root',c);r['asset_id']='VEH.'+name.upper()+'@v001';r['pivot']='center at origin; nose +X; Blender metres';m,eng,cam=fn()
 o=m.make(name+'_Hull',c,r)
 objs=[o]
 if name!='Wisp':
  b=Mesh();canopy(b,name);co=b.make(name+'_Canopy',c,r);objs.append(co)
 anchor=[empty(name+'_Anchor_Cockpit_or_Lens',c,r,cam)]
 for i,p in enumerate(eng):anchor.append(empty(name+'_Anchor_EngineEffect_'+str(i+1),c,r,p))
 anchor.append(empty(name+'_Anchor_RootPivot',c,r))
 # L/R decorative navigation markers. Coordinates derived from visual extents; no functionality.
 bounds=[[min(v.co[i] for obj in objs for v in obj.data.vertices),max(v.co[i] for obj in objs for v in obj.data.vertices)] for i in range(3)]
 for side,s in [('L',-1),('R',1)]:anchor.append(empty(name+'_Anchor_Nav_'+side,c,r,(-.2 if name=='Wisp' else -2.2,s*(bounds[1][1]*.94),.02)))
 # conservative, separately exported approximate visual colliders; simplified wings + hull.
 c2=collection(name+'_Collision');cr=empty(name+'_CollisionRoot',c2)
 q=Mesh()
 if name=='Wisp':
  q.hull([(-.69,.29,.30,0,0),(.06,.39,.40,0,0),(.645,.23,.22,0,0)],'Collision',8,False)
  for s in (-1,1):q.box((-.30,s*.36,0),(.76,.30,.25),'Collision')
 else:
  q.hull([(-3.00,.56,.42,0,0),(-1.50,.92,.60,.03,0),(.50,.62,.52,.05,0),(1.60,.38,.27,0,0),(3.16,.10,.09,-.08,0)],'Collision',8,False)
  for s in (-1,1):
   q.slab(mirror([(.95,.40,.32),(-.8,2.1,.22),(-1.55,3.3,.15),(-2.63,3.3,.15),(-2.35,.70,.32)],s),.58,'Collision')
   if name!='Kestrel':q.box((-1.60,s*.68,.54),(1.20,.22,1.20),'Collision')
 proxy=q.make(name+'_CollisionProxy',c2,cr);proxy.hide_render=True;proxy.display_type='WIRE';c2.hide_render=True
 assets[name]={'collection':c,'root':r,'objects':objs,'anchors':anchor,'collision_collection':c2,'collision_root':cr,'collision':proxy}
 def export(items,path):
  bpy.ops.object.select_all(action='DESELECT')
  for x in items:x.select_set(True)
  bpy.context.view_layer.objects.active=items[0];bpy.ops.export_scene.gltf(filepath=os.path.join(P,path),export_format='GLB',use_selection=True,export_yup=True,export_animations=False,export_extras=True)
 export([r]+objs+anchor,name+'_base_v001.glb');export([cr,proxy],name+'_collision_v001.glb')
 manifest['assets'][name]={'asset_id':r['asset_id'],'model':name+'_base_v001.glb','collision':name+'_collision_v001.glb','stock_current':{'triangle_count':stock[name][0],'gltf_size_xyz_m':stock[name][1]},'bounds_blender_m':bounds,'dimensions_blender_m':[b[1]-b[0] for b in bounds],'source_triangles':sum(len(obj.data.loop_triangles) for obj in objs),'source_materials':len({m.name for obj in objs for m in obj.data.materials}),'collision_triangles':len(proxy.data.loop_triangles),'anchors_blender':[{'name':a.name,'position':list(a.location)} for a in anchor],'notes':'collision approximate coarse geometry; not physics-validated; anchors are for game visual effects only'}
open(os.path.join(P,'vehicle_manifest.json'),'w').write(json.dumps(manifest,indent=2))
studio=collection('Studio_Render_Only')
def cam(n,loc,target,ortho):
 d=bpy.data.cameras.new(n);o=bpy.data.objects.new(n,d);studio.objects.link(o);o.location=loc;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler();d.type='ORTHO';d.ortho_scale=ortho;return o
def light(n,loc,color,power,size,tgt):
 d=bpy.data.lights.new(n,'AREA');o=bpy.data.objects.new(n,d);studio.objects.link(o);o.location=loc;d.color=color;d.energy=power;d.shape='DISK';d.size=size;o.rotation_euler=(Vector(tgt)-o.location).to_track_quat('-Z','Y').to_euler();return o
sc.render.engine='CYCLES';sc.cycles.samples=18;sc.cycles.use_denoising=False;sc.cycles.max_bounces=3;sc.render.resolution_x=700;sc.render.resolution_y=510;sc.render.resolution_percentage=100;sc.render.image_settings.file_format='PNG'
sc.view_settings.view_transform='AgX';sc.view_settings.look='AgX - Medium High Contrast'
sc.world=bpy.data.worlds.new('Cool_Studio');sc.world.use_nodes=True;sc.world.node_tree.nodes['Background'].inputs['Color'].default_value=(.10,.145,.19,1);sc.world.node_tree.nodes['Background'].inputs['Strength'].default_value=.68
def use(n):
 for k,a in assets.items():a['collection'].hide_render=k!=n
use('Kestrel');sc.camera=cam('StudioCamera',(7,-9,7),(0,0,0),8.6)
light('Key',(2,-5,8),(1,.88,.75),1200,6,(0,0,0));light('Fill',(2,5,4),(.66,.83,1),700,5,(0,0,0));light('Rim',(-4,0,7),(.8,.91,1),1000,5,(0,0,0))
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(P,'Small_Fleet_VehicleBase_v001.blend'))
for name in assets:
 if os.environ.get('RENDER_ASSETS') and name not in os.environ['RENDER_ASSETS'].split(','):continue
 use(name);s=.23 if name=='Wisp' else 1.0
 for v,d in [('threequarter',(7,-9,7)),('top',(0,-.001,10)),('side',(0,-11,.15))]:
  if os.environ.get('RENDER_VIEWS') and v not in os.environ['RENDER_VIEWS'].split(','):continue
  for x in list(studio.objects):bpy.data.objects.remove(x,do_unlink=True)
  target=(0,0,0);loc=tuple(x*s for x in d);sc.camera=cam(name+'_'+v,loc,target,(10.25 if v=='top' and name!='Wisp' else 8.45)*s)
  light('Key',(2*s,-5*s,8*s),(1,.88,.75),1200*s*s,6*s,target);light('Fill',(2*s,5*s,4*s),(.66,.83,1),700*s*s,5*s,target);light('Rim',(-4*s,0,7*s),(.8,.91,1),1000*s*s,5*s,target)
  sc.render.filepath=os.path.join(P,name+'_'+v+'.png');bpy.ops.render.render(write_still=True)
print('SMALL FLEET BASE COMPLETE',[(n,a['source_triangles']) for n,a in manifest['assets'].items()])
