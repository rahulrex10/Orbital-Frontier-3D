import bpy, math, json, sys
from pathlib import Path
from mathutils import Vector, Quaternion
O=Path(__file__).resolve().parent
TAU=2*math.pi
bpy.ops.wm.read_factory_settings(use_empty=True)
s=bpy.context.scene;s.name="Aegis_NullVeil";s.unit_settings.system="METRIC";s.unit_settings.scale_length=1
MATS={}
palette={"SlateBlue":((.080,.135,.20),.83,.28,0),"SteelBlue":((.16,.26,.35),.75,.30,0),"EdgePale":((.28,.39,.46),.72,.36,0),"Iron":((.038,.055,.080),.87,.34,0),"Indigo":((.029,.029,.055),.92,0,0),"Void":((.009,.012,.025),.92,0,0),"VioletCloth":((.065,.042,.096),.92,0,0),"VioletEdge":((.17,.107,.235),.87,.10,0),"Periwinkle":((.32,.37,.47),.72,.22,0),"Ice":((.15,.64,.63),.61,.05,.4),"DuskGem":((.33,.21,.54),.60,.14,.26),"PaleRune":((.52,.45,.69),.67,.05,.2),"Collider":((.3,.4,.5),.9,0,0)}
for name,(rgb,rough,metal,emit) in palette.items():
 m=bpy.data.materials.new(name);m.diffuse_color=(*rgb,1);m.use_nodes=True;n=m.node_tree.nodes.get("Principled BSDF");n.inputs["Base Color"].default_value=(*rgb,1);n.inputs["Roughness"].default_value=rough;n.inputs["Metallic"].default_value=metal
 if emit:n.inputs["Emission Color"].default_value=(*rgb,1);n.inputs["Emission Strength"].default_value=emit
 MATS[name]=m
class B:
 def __init__(self):self.v=[];self.f=[];self.mat=[];self.bones=[]
 def poly(self,verts,faces,mat,bone):
  off=len(self.v);self.v.extend(tuple(x) for x in verts);self.f.extend(tuple(off+i for i in f) for f in faces);self.mat.extend(mat if isinstance(mat,list) else [mat]*len(faces));self.bones.extend([bone]*len(verts))
 def plate(self,points,y,thick,mat,bone,bevel=.035,trim=None):
  # Polygon in front-view XZ, extruded y; bevel rings preserve silhouette.
  p=[Vector(q) for q in points];mid=sum(p,Vector((0,0)))/len(p);n=len(p)
  v=[]
  for yy,scale in [(y-thick/2,1-bevel),(y-thick/2+min(.06,thick*.24),1),(y+thick/2-min(.06,thick*.24),1),(y+thick/2,1-bevel)]:
   for a in p:
    a=mid+(a-mid)*scale;v.append((a.x,yy,a.y))
  f=[tuple(range(n)),tuple(reversed(range(3*n,4*n)))];m=[mat,mat]
  for k in range(3):
   for i in range(n):
    j=(i+1)%n;f.append((k*n+i,(k+1)*n+i,(k+1)*n+j,k*n+j));m.append(trim if trim and k!=1 else mat)
  self.poly(v,f,m,bone)
 def beam(self,p1,p2,r1,r2,mat,bone,n=10,edge=None):
  # Tapered faceted beam with hard seams.
  a=Vector(p1);b=Vector(p2);d=(b-a).normalized();p=d.cross(Vector((0,1,0)))
  if p.length<1e-5:p=d.cross(Vector((1,0,0)))
  p.normalize();q=d.cross(p).normalized()
  v=[]
  for w,r in [(a,r1),(b,r2)]:
   for i in range(n):
    t=TAU*i/n;v.append(tuple(w+r*(p*math.cos(t)+q*math.sin(t))))
  f=[tuple(reversed(range(n))),tuple(range(n,2*n))];m=[edge or mat,edge or mat]
  for i in range(n):j=(i+1)%n;f.append((i,j,j+n,i+n));m.append(edge if edge and i%4==0 else mat)
  self.poly(v,f,m,bone)
 def hull(self,levels,mat,bone,n=10,edge=None,rot=0):
  # Z levels (z, x radius, y radius, x center, y center).
  v=[]
  for z,sx,sy,x,y in levels:
   for i in range(n):a=TAU*i/n+rot;v.append((x+sx*math.cos(a),y+sy*math.sin(a),z))
  f=[tuple(reversed(range(n))),tuple(range((len(levels)-1)*n,len(levels)*n))];m=[mat,edge or mat]
  for k in range(len(levels)-1):
   for i in range(n):
    j=(i+1)%n;f.append((k*n+i,k*n+j,(k+1)*n+j,(k+1)*n+i));m.append(edge if edge and (i%5==0 or k==0) else mat)
  self.poly(v,f,m,bone)
 def box(self,c,d,mat,bone,trim=None):
  x,y,z=c;dx,dy,dz=(v*.5 for v in d)
  self.plate([(x-dx,z-dz),(x+dx,z-dz),(x+dx,z+dz),(x-dx,z+dz)],y,dy*2,mat,bone,.065,trim)
 def ring(self,c,r,thick,depth,begin,end,mat,bone,n=18,trim=None,angle=0):
  # Squared annular rim; local XZ plane as seen from front then tilt about X.
  x,y,z=c;v=[]
  for yy in (-depth*.5,depth*.5):
   for rad in (r-thick*.5,r+thick*.5):
    for i in range(n+1):
     a=begin+(end-begin)*i/n;xx=rad*math.cos(a);zz=rad*math.sin(a)
     v.append((x+xx,y+yy*math.cos(angle)-zz*math.sin(angle),z+yy*math.sin(angle)+zz*math.cos(angle)))
  q=n+1;f=[];m=[]
  for i in range(n):
   j=i+1;f.extend([(i,j,q+j,q+i),(2*q+i,3*q+i,3*q+j,2*q+j),(q+i,q+j,3*q+j,3*q+i),(i,2*q+i,2*q+j,j)]);m.extend([mat,mat,trim or mat,trim or mat])
  f.extend([(0,q,3*q,2*q),(q-1,2*q-1,4*q-1,3*q-1)]);m.extend([mat,mat])
  self.poly(v,f,m,bone)
 def gem(self,c,size,mat,bone):
  x,y,z=c;sx,sy,sz=size
  self.poly([(x,y-sy,z),(x,y+sy,z),(x-sx,y,z),(x+sx,y,z),(x,y,z-sz),(x,y,z+sz)],
            [(0,2,4),(0,4,3),(0,3,5),(0,5,2),(1,4,2),(1,3,4),(1,5,3),(1,2,5)],mat,bone)
 def mesh(self,name,arm):
  mesh=bpy.data.meshes.new(name);mesh.from_pydata(self.v,[],self.f);mesh.update();mesh.validate()
  mats=list(dict.fromkeys(self.mat))
  for m in mats:mesh.materials.append(MATS[m])
  ii={m:i for i,m in enumerate(mats)}
  for p,m in zip(mesh.polygons,self.mat):p.material_index=ii[m];p.use_smooth=False
  ob=bpy.data.objects.new(name,mesh);s.collection.objects.link(ob);ob.parent=arm
  for joint in sorted(set(self.bones)):
   g=ob.vertex_groups.new(name=joint);g.add([idx for idx,v in enumerate(self.bones) if v==joint],1.0,'REPLACE')
  mod=ob.modifiers.new("Rigid joint skin","ARMATURE");mod.object=arm;mod.use_vertex_groups=True
  ob["source_asset_id"]="ART.PROPOSED.ENTITY";ob["geometry_role"]=name
  return ob

def rig(name,defs):
 data=bpy.data.armatures.new(name+'_Rig');a=bpy.data.objects.new(name+'_Rig',data);s.collection.objects.link(a);bpy.context.view_layer.objects.active=a;a.select_set(True)
 bpy.ops.object.mode_set(mode='EDIT')
 for n,h,t,p in defs:
  b=data.edit_bones.new(n);b.head=h;b.tail=t
  if p:b.parent=data.edit_bones[p]
 bpy.ops.object.mode_set(mode='OBJECT');a.show_in_front=True
 for p in a.pose.bones:p.rotation_mode='QUATERNION'
 return a
def make_aegis():
 defs=[('Root',(0,0,0),(0,0,.25),None),('Hips',(0,0,1.4),(0,0,1.72),'Root'),('Torso',(0,0,1.72),(0,0,2.58),'Hips'),('Head',(0,0,2.58),(0,0,3.03),'Torso')]
 for side,sgn in [('L',-1),('R',1)]:
  defs.extend([(f'{side}Shoulder',(sgn*.64,0,2.36),(sgn*.89,0,1.82),'Torso'),(f'{side}Elbow',(sgn*.89,0,1.82),(sgn*.96,-.10,1.24),f'{side}Shoulder'),(f'{side}Hand',(sgn*.96,-.10,1.24),(sgn*.96,-.1,1.04),f'{side}Elbow'),(f'{side}Hip',(sgn*.28,0,1.42),(sgn*.32,.02,.80),'Hips'),(f'{side}Knee',(sgn*.32,.02,.80),(sgn*.35,0,.21),f'{side}Hip'),(f'{side}Foot',(sgn*.35,0,.21),(sgn*.35,-.30,.08),f'{side}Knee')])
 defs.append(('SlabPivot',(1.07,-.14,1.3),(1.07,-.14,2.15),'RHand'))
 a=rig('Aegis_One',defs);b=B();x=B()
 b.hull([(1.22,.40,.27,0,0),(1.38,.46,.3,0,0),(1.65,.39,.26,0,0)],'Iron','Hips',8,'SlateBlue')
 b.hull([(1.60,.38,.29,0,0),(1.86,.52,.35,0,0),(2.20,.66,.34,0,0),(2.46,.58,.27,0,0),(2.62,.38,.21,0,0)],'SlateBlue','Torso',8,'EdgePale')
 b.plate([(-.52,2.43),(.52,2.43),(.49,2.05),(.22,1.91),(-.22,1.91),(-.49,2.05)],-.30,.16,'SteelBlue','Torso',.11,'EdgePale')
 b.plate([(-.25,2.36),(.25,2.36),(.18,2.04),(-.18,2.04)],-.41,.12,'SlateBlue','Torso',.08)
 b.plate([(-.047,2.31),(.047,2.31),(.047,2.15),(-.047,2.15)],-.495,.025,'Ice','Torso',.04)
 b.box((0,.30,2.18),(.67,.23,.65),'Iron','Torso','SlateBlue')
 b.hull([(2.50,.19,.18,0,0),(2.59,.22,.2,0,0),(2.79,.24,.20,0,0),(2.98,.17,.17,0,.015),(3.09,.09,.12,0,.015)],'SteelBlue','Head',8,'SlateBlue')
 b.plate([(-.18,2.82),(.18,2.82),(.16,2.66),(-.16,2.66)],-.18,.055,'Iron','Head',.08)
 b.plate([(-.12,2.777),(.12,2.777),(.10,2.733),(-.10,2.733)],-.216,.02,'Ice','Head')
 b.plate([(-.11,2.64),(.11,2.64),(.11,2.59),(-.11,2.59)],-.205,.035,'SlateBlue','Head')
 for side,sgn in [('L',-1),('R',1)]:
  def pa(points,y,t,mat,bone,trim=None):
   if sgn<0:points=points[::-1]
   b.plate([(sgn*x,z) for x,z in points],y,t,mat,bone,.08,trim)
  sh=side+'Shoulder';el=side+'Elbow';ha=side+'Hand';hi=side+'Hip';kn=side+'Knee';ft=side+'Foot'
  b.beam((sgn*.64,0,2.36),(sgn*.89,0,1.82),.22,.18,'Iron',sh,8)
  pa([(.53,2.47),(.68,2.74),(1.02,2.63),(1.20,2.38),(1.02,2.12),(.76,2.09)],0,.54,'SteelBlue',sh,'EdgePale')
  pa([(.70,2.56),(1.02,2.52),(1.10,2.35),(.96,2.20),(.75,2.22)],-.305,.067,'SlateBlue',sh)
  b.beam((sgn*.89,0,1.82),(sgn*.96,-.10,1.24),.20,.22,'Iron',el,8)
  pa([(.68,1.84),(1.05,1.90),(1.22,1.71),(1.19,1.29),(.92,1.18),(.72,1.34)],-.06,.42,'SlateBlue',el,'SteelBlue')
  pa([(.79,1.78),(1.05,1.79),(1.09,1.4),(.90,1.34)],-.30,.06,'SteelBlue',el)
  b.box((sgn*.96,-.10,1.13),(.32,.30,.26),'Iron',ha,'SlateBlue')
  for k in range(3):
   b.box((sgn*(.86+.10*k),-.23,1.085),(.085,.16,.14),'SteelBlue',ha)
  b.beam((sgn*.28,0,1.42),(sgn*.32,.02,.80),.20,.17,'Iron',hi,8)
  pa([(.10,1.38),(.46,1.43),(.59,1.14),(.50,.85),(.23,.83),(.10,1.02)],-.035,.37,'SlateBlue',hi,'SteelBlue')
  b.beam((sgn*.32,.02,.80),(sgn*.35,0,.21),.17,.20,'Iron',kn,8)
  pa([(.11,.88),(.52,.88),(.58,.64),(.56,.24),(.18,.20),(.09,.46)],-.075,.36,'SteelBlue',kn,'EdgePale')
  pa([(.20,.77),(.45,.77),(.45,.62),(.20,.62)],-.286,.07,'SlateBlue',kn)
  b.hull([(0,.26,.43,sgn*.35,-.15),(.12,.26,.42,sgn*.35,-.15),(.28,.19,.26,sgn*.35,-.06)],'SlateBlue',ft,8,'SteelBlue')
 # Decorative external slab as separate hideable skinned mesh; silhouette only, no weapon engineering.
 x.plate([(.78,2.31),(.78,2.65),(.98,2.65),(.98,2.50),(1.20,2.50),(1.20,2.65),(1.40,2.65),(1.48,2.31),(1.48,.27),(1.13,.10),(.78,.26)],-.48,.23,'SlateBlue','SlabPivot',.07,'EdgePale')
 x.plate([(.89,2.31),(1.35,2.31),(1.35,.48),(1.12,.28),(.9,.48)],-.62,.075,'SteelBlue','SlabPivot',.07)
 x.plate([(1.04,2.20),(1.20,2.20),(1.20,.65),(1.12,.54),(1.04,.65)],-.68,.035,'Iron','SlabPivot')
 x.gem((1.12,-.72,1.57),(.10,.045,.16),'Ice','SlabPivot')
 return a,b.mesh('Aegis_One_Body',a),x.mesh('Aegis_One_Optional_Slab',a),defs
def make_null():
 defs=[('Root',(0,0,0),(0,0,.25),None),('FloatCore',(0,0,1.65),(0,0,2.30),'Root'),('Hood',(0,0,2.37),(0,0,3.23),'FloatCore'),('InnerVeil',(0,-.2,2.42),(0,-.2,1.0),'FloatCore')]
 for q in range(7):
  theta=TAU*q/7;cx=.44*math.cos(theta);cy=.34*math.sin(theta);defs.append((f'VeilSector{q}',(cx,cy,2.30),(cx*1.5,cy*1.5,.65),'FloatCore'))
 for q,(x,y,z) in enumerate([(-1.03,.06,2.76),(-1.19,.03,1.84),(.99,.1,2.85),(1.28,-.03,1.6),(0,.42,3.18),(-.57,.72,1.3)]):
  defs.append((f'Fragment{q}',(x,y,z),(x,y,z+.20),'FloatCore'))
 a=rig('Null_Veil_Carrier',defs);b=B();x=B()
 # No limbs or legs; suspended core with readable empty hood and overlapping folded cloth-like shell.
 b.hull([(1.1,.22,.19,0,0),(1.38,.33,.26,0,0),(1.85,.30,.24,0,0),(2.32,.40,.30,0,0),(2.50,.23,.20,0,0)],'Void','FloatCore',9,'Indigo')
 b.gem((0,-.35,2.02),(.15,.085,.23),'DuskGem','FloatCore')
 b.plate([(-.42,2.48),(-.38,2.78),(0,3.35),(.38,2.78),(.42,2.48),(.29,2.28),(-.29,2.28)],.06,.34,'Indigo','Hood',.07,'VioletEdge')
 b.plate([(-.26,2.63),(0,3.08),(.26,2.63),(.19,2.40),(-.19,2.40)],-.135,.095,'Void','Hood',.05)
 b.plate([(-.39,2.52),(-.26,2.63),(0,3.10),(-.04,3.27),(-.46,2.69)],-.22,.095,'VioletCloth','Hood',.05,'VioletEdge')
 b.plate([(.39,2.52),(.26,2.63),(0,3.10),(.04,3.27),(.46,2.69)],-.22,.095,'VioletCloth','Hood',.05,'VioletEdge')
 b.gem((0,-.21,2.62),(.045,.025,.072),'PaleRune','Hood')
 for q in range(7):
  # Individually jointed ribbons of thick geometric silk; asymmetrically jagged hems, not cloth simulation.
  a0=TAU*q/7+.026;a1=TAU*(q+1)/7-.026;levels=[(2.40,.37,.30),(2.08,.49,.40),(1.55,.55,.46),(.92,.73,.56),(.40+(q%3)*.075,.86,.65)]
  v=[];faces=[];ms=[];N=4
  for inset in [0,.045]:
   for j,(z,rx,ry) in enumerate(levels):
    for i in range(N+1):
     t=a0+(a1-a0)*i/N;fold=1+(.1 if i in (1,3) else -.045 if i==2 else 0)*j/4
     v.append(((rx*fold-inset)*math.cos(t),(ry*fold-inset)*math.sin(t),z+(.13 if i==2 and j==4 else 0)))
  k=len(levels)*(N+1)
  for j in range(len(levels)-1):
   for i in range(N):
    p=j*(N+1)+i;faces.extend([(p,p+1,p+N+2,p+N+1),(k+p,k+p+N+1,k+p+N+2,k+p+1)]);ms.extend(['VioletCloth' if i in (1,2) else 'Indigo','Void'])
  for j in range(len(levels)-1):
   for i in [0,N]:
    p=j*(N+1)+i;faces.append((p,p+N+1,k+p+N+1,k+p));ms.append('VioletEdge')
  for j in [0,len(levels)-1]:
   for i in range(N):
    p=j*(N+1)+i;faces.append((p,p+1,p+1+k,p+k));ms.append('VioletEdge')
  b.poly(v,faces,ms,f'VeilSector{q}')
 b.plate([(-.29,2.44),(0,2.28),(.29,2.44),(.42,1.43),(.27,.74),(0,1.12),(-.27,.74),(-.42,1.43)],-.31,.085,'VioletCloth','InnerVeil',.06,'VioletEdge')
 b.plate([(-.095,2.26),(0,2.32),(.095,2.26),(.075,1.50),(0,1.27),(-.075,1.5)],-.38,.035,'Indigo','InnerVeil')
 for q,(name,h,t,p) in enumerate([v for v in defs if v[0].startswith('Fragment')]):
  cx,cy,cz=h
  x.gem(h,(.20,.105,.31),'Indigo',name)
  x.gem((cx,cy-.095,cz),(.125,.055,.21),'DuskGem',name)
  x.beam((cx-.14,cy-.02,cz+.09),(cx+.09,cy-.09,cz+.24),.025,.018,'Periwinkle',name,5)
 return a,b.mesh('Null_Veil_Carrier_Body',a),x.mesh('Null_Veil_Carrier_Optional_Fragments',a),defs

def select(objs):
 bpy.ops.object.select_all(action='DESELECT')
 for o in objs:o.hide_set(False);o.select_set(True)
 bpy.context.view_layer.objects.active=objs[0]
def export(objs,name,anim=False):
 s.frame_set(1);select(objs)
 bpy.ops.export_scene.gltf(filepath=str(O/name),export_format='GLB',use_selection=True,use_active_scene=True,export_yup=True,export_extras=True,export_materials='EXPORT',export_animations=anim,export_skins=anim,export_anim_single_armature=True,export_anim_slide_to_zero=True)
def capsule(name,r,h,bottom):
 N=12;profiles=[];vv=[(0,0,bottom)];ff=[]
 for k in range(1,6):
  t=k*math.pi/10;profiles.append((r*math.sin(t),bottom+r*(1-math.cos(t))))
 profiles.append((r,bottom+h-r))
 for k in range(1,5):
  t=k*math.pi/10;profiles.append((r*math.cos(t),bottom+h-r+r*math.sin(t)))
 for rad,z in profiles:
  for i in range(N):a=TAU*i/N;vv.append((rad*math.cos(a),rad*math.sin(a),z))
 top=len(vv);vv.append((0,0,bottom+h))
 for i in range(N):ff.append((0,1+(i+1)%N,1+i))
 for k in range(len(profiles)-1):
  for i in range(N):
   j=(i+1)%N;ff.append((1+k*N+i,1+k*N+j,1+(k+1)*N+j,1+(k+1)*N+i))
 for i in range(N):ff.append((1+(len(profiles)-1)*N+i,1+(len(profiles)-1)*N+(i+1)%N,top))
 me=bpy.data.meshes.new(name);me.from_pydata(vv,[],ff);me.update();me.materials.append(MATS['Collider'])
 ob=bpy.data.objects.new(name,me);s.collection.objects.link(ob);return ob
def turn(a,name,axis,deg):
 pb=a.pose.bones[name];u=pb.bone.matrix_local.to_3x3().inverted()@Vector(axis);pb.rotation_quaternion=Quaternion(u.normalized(),math.radians(deg))
def shift(a,name,vec):pb=a.pose.bones[name];pb.location=pb.bone.matrix_local.to_3x3().inverted()@Vector(vec)
def eval_mesh(frame,obj):
 s.frame_set(frame);bpy.context.view_layer.update();dg=bpy.context.evaluated_depsgraph_get();ob=obj.evaluated_get(dg);me=ob.to_mesh();v=[tuple(ob.matrix_world@q.co) for q in me.vertices];ob.to_mesh_clear();return v
def bbox(v):return [[round(min(x[i] for x in v),5) for i in range(3)],[round(max(x[i] for x in v),5) for i in range(3)]]
def delta(a,b):return (Vector(a)-Vector(b)).length
def run(kind):
 # Each model independent scene and source. Same deterministic mesh primitives utility; distinct rig architecture.
 for ob in list(bpy.data.objects):bpy.data.objects.remove(ob,do_unlink=True)
 for ac in list(bpy.data.actions):bpy.data.actions.remove(ac,do_unlink=True)
 a,b,x,defs=make_aegis() if kind=='Aegis_One' else make_null()
 a['source_status']='proposal_only';b['source_asset_id']='ART.PROPOSED.'+kind.upper()
 r,h,bottom=(1.0,3.1,0) if kind=='Aegis_One' else (.76,2.96,.39)
 col=capsule('COL_'+kind,r,h,bottom)
 col['collision_scope']='visual prototype envelope reference, not source collider'
 s.render.fps=30;s.frame_start=1;s.frame_end=61
 for f,k in [(1,0),(16,.7),(31,1),(46,.7),(61,0)]:
  s.frame_set(f)
  for pb in a.pose.bones:pb.rotation_quaternion=(1,0,0,0);pb.location=(0,0,0)
  if kind=='Aegis_One':
   turn(a,'Torso',(0,0,1),4*k);turn(a,'Head',(0,0,1),-8*k);turn(a,'LShoulder',(0,1,0),-7*k);turn(a,'RShoulder',(0,1,0),8*k);turn(a,'RElbow',(1,0,0),-13*k);turn(a,'SlabPivot',(0,0,1),8*k)
  else:
   shift(a,'FloatCore',(0,0,.13*k));turn(a,'Hood',(0,0,1),-5*k);turn(a,'InnerVeil',(1,0,0),3*k)
   for q in range(7):
    theta=TAU*q/7;turn(a,f'VeilSector{q}',(math.sin(theta),-math.cos(theta),0),7*k)
   for q in range(6):
    turn(a,f'Fragment{q}',(0,1,0),(12 if q%2==0 else -12)*k)
    shift(a,f'Fragment{q}',((.045 if q>1 else -.045)*k,-.025*k,.09*k))
  for pb in a.pose.bones:pb.keyframe_insert(data_path='rotation_quaternion',frame=f,group=pb.name);pb.keyframe_insert(data_path='location',frame=f,group=pb.name)
 name='Aegis_Guard_Idle_2s' if kind=='Aegis_One' else 'NullVeil_Suspend_Tell_2s';a.animation_data.action.name=name
 export([a,b,x],kind+'_Base.glb',True);export([col],kind+'_Collision.glb',False);col.hide_render=True;col.hide_set(True);col.display_type='WIRE'
 counts={};stats={}
 for ob in [b,x,col]:
  ob.data.calc_loop_triangles();counts[ob.name]={'triangles':len(ob.data.loop_triangles),'vertices':len(ob.data.vertices),'materials':[i.name for i in ob.data.materials]}
  if ob==col:continue
  rest=eval_mesh(1,ob);mid=eval_mesh(31,ob);end=eval_mesh(61,ob)
  md=max(delta(v,w)for v,w in zip(rest,mid));le=max(delta(v,w)for v,w in zip(rest,end));assert md>.02 and le<1e-5 and all(math.isfinite(k)for v in rest+mid+end for k in v)
  assert all(len(v.groups)==1 and abs(v.groups[0].weight-1)<1e-6 for v in ob.data.vertices)
  stats[ob.name]={'maxMidDisplacementM':md,'loopErrorM':le,'boundsRestBlenderM':bbox(rest),'boundsMidBlenderM':bbox(mid)}
 manifest={'asset_id':'ART.PROPOSED.'+kind.upper()+'@v001','classification':'S02_3 concept blue slab-armored humanoid machine' if kind=='Aegis_One' else 'S02_3 concept dark-robed nonhumanoid floating apparition; not a ship','source_art':'Stitch/S02_3.jpg; master bible v3 atlas S02-04. No exact code mission assignment verified.','source_status':'proposed original visual, no existing named source model or new implemented foe','axis':'Blender -Y forward Z up; glTF +Z forward +Y up; meter scale','files':{'model':kind+'_Base.glb','editable':kind+'_Base.blend','collision':kind+'_Collision.glb'},'counts':counts,'joints':[{'name':n,'head_blender_xyz_m':he,'tail_blender_xyz_m':ta,'parent':p} for n,he,ta,p in defs],'animation':{'name':name,'duration_sec':2,'fps':30,'pose_statistics':stats},'collider':{'radius_m':r,'height_m':h,'base_y_m':bottom,'scope':'authored prototype envelope excluding external plate or floating fragments; not source hitbox'},'limitations':'rigid one-bone plate/robe sectors, not dynamic cloth, no game integration or Android performance claim'}
 (O/(kind+'_manifest.json')).write_text(json.dumps(manifest,indent=2));print('DEFORMATION_QA',kind,counts,stats,flush=True)
 s.frame_set(1);world=bpy.data.worlds.new('RenderWorld');world.use_nodes=True;world.node_tree.nodes['Background'].inputs['Color'].default_value=(.075,.12,.15,1);world.node_tree.nodes['Background'].inputs['Strength'].default_value=.7;s.world=world
 floor_mat=bpy.data.materials.new('StudioGround_'+kind);floor_mat.diffuse_color=(.055,.068,.085,1);floor_mat.use_nodes=True;floor_mat.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.055,.068,.085,1)
 bpy.ops.mesh.primitive_plane_add(size=100,location=(0,0,-.025));floor=bpy.context.object;floor.name='Render_Only_Ground';floor.data.materials.append(floor_mat)
 def light(n,loc,power,c,size):
  d=bpy.data.lights.new(n,'AREA');d.energy=power;d.color=c;d.shape='DISK';d.size=size;o=bpy.data.objects.new(n,d);s.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector((0,0,1.7))-o.location).to_track_quat('-Z','Y').to_euler()
 light('Key',(-4,-6,6),740,(1,.83,.67),4);light('Fill',(4,-4,4),500,(.65,.84,1),4);light('Rim',(1,5,5),1000,(.55,.75,1),4)
 d=bpy.data.cameras.new('StudioCamera');cam=bpy.data.objects.new('StudioCamera',d);s.collection.objects.link(cam);s.camera=cam
 s.render.engine='CYCLES';s.cycles.samples=12;s.cycles.use_denoising=False;s.cycles.max_bounces=3;s.render.threads_mode='FIXED';s.render.threads=2;s.render.resolution_x=560;s.render.resolution_y=680;s.render.resolution_percentage=100;s.render.image_settings.file_format='PNG';s.view_settings.view_transform='AgX'
 def view(label,loc,target,scale,frame=1):
  s.frame_set(frame);cam.location=loc;cam.rotation_euler=(Vector(target)-cam.location).to_track_quat('-Z','Y').to_euler();d.type='ORTHO';d.ortho_scale=scale;s.render.filepath=str(O/(kind+'_'+label+'.png'));bpy.context.view_layer.update()
  bpy.ops.render.render(write_still=True);print('RENDERED',kind,label,flush=True)
 cam.location=(0,-9,1.65);cam.rotation_euler=(Vector((0,0,1.65))-cam.location).to_track_quat('-Z','Y').to_euler();d.type='ORTHO';d.ortho_scale=4.1;select([a,b,x]);bpy.ops.wm.save_as_mainfile(filepath=str(O/(kind+'_Base.blend')))
 if '--skip-render' not in sys.argv:
  view('front',(0,-9,1.65),(0,0,1.65),4.15)
  view('side',(9,0,1.65),(0,0,1.65),4.15)
  view('back',(0,9,1.65),(0,0,1.65),4.15)
  view('tell',(4,-9,3.7),(0,0,1.75),4.25,31)
for kind in ['Aegis_One','Null_Veil_Carrier']:run(kind)
