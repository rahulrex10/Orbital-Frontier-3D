"""Original Shattered Orbit M11 Masswright character base, v001.
No franchise reuse, external model, generative 3D service or paid dependency.
Blender 4.3.2. Meter scale. Front +Y in Blender / -Z glTF.
59 documented Vanguard joint names and +Z edit-bone axis; altered proportions
require retargeting. Armor rigid-bound, underlying cloth/body weighted blends.
"""
import bpy, math, random, bmesh, os, json
from mathutils import Vector,Quaternion,Matrix
from math import sin,cos,pi
ROOT=os.path.dirname(os.path.abspath(__file__))
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
for c in list(bpy.data.collections):bpy.data.collections.remove(c)
sc=bpy.context.scene;sc.unit_settings.system='METRIC';sc.unit_settings.scale_length=1
def coll(n):
 c=bpy.data.collections.new(n);sc.collection.children.link(c);return c
CAST=coll('M11_Masswright_Skinned_Base');STONE=coll('M11_Separate_Orbit_Stones');COLL=coll('M11_Separate_Collision');RENDER=coll('Render_Only')
def lin(h):
 return tuple((x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4) for x in [int(h[i:i+2],16)/255 for i in (0,2,4)])
M={}
def mat(n,h,rough=.83,metal=0,emit=0):
 m=bpy.data.materials.new(n);m.diffuse_color=(*lin(h),1);m.use_nodes=True
 p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*lin(h),1);p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal
 if emit:p.inputs['Emission Color'].default_value=(*lin(h),1);p.inputs['Emission Strength'].default_value=emit
 M[n]=m
for n,h in {'under':'30383A','underlight':'45494A','leather':'493B36','brown':'746050','darkbronze':'5B4A3C','bronze':'886847','copper':'A47B52','edge':'BB986D','ivory':'D4C4A4','ivoryshade':'AC9D80','seam':'302F32','iron':'5E6363','cloth':'364B50','clothfold':'485E60','clothshadow':'293C40','trim':'987D53','skin':'AF8062','skinlight':'C19577','skinshade':'8D654E','skinwarm':'A8765C','hair':'292D2D','hairsilver':'777978','hairdark':'3A4140','eye':'BAB9AA','iris':'6E9693','pupil':'192B30','lip':'75554D','rock':'827467','darkrock':'464954','rocklight':'BB9C78','strata':'776755','proxy':'BF4E4A','backdrop':'39414C'}.items():mat(n,h,.73 if n in ('bronze','copper','edge','ivory','ivoryshade','iron') else .89,.27 if n in ('bronze','copper','edge','iron') else .0)
mat('tealstone','568F90',.54,.1,.27);mat('tealrim','8AB0A8',.70,0,.16)
bones={}
def bone(n,parent,p):bones[n]=(parent,Vector(p))
bone('Hips',None,(0,0,1.045));bone('Spine','Hips',(0,0,1.185));bone('Spine1','Spine',(0,0,1.38));bone('Chest','Spine1',(0,0,1.58));bone('Neck','Chest',(0,.006,1.94));bone('Head','Neck',(0,.008,2.018))
for k,s in [(-1,'L'),(1,'R')]:
 for n,parent,p in [('Clavicle','Chest',(k*.105,0,1.81)),('UpperArm','Clavicle'+s,(k*.325,-.005,1.79)),('Forearm','UpperArm'+s,(k*.448,.005,1.43)),('Hand','Forearm'+s,(k*.566,.025,1.15)),('Thigh','Hips',(k*.176,0,1.035)),('Shin','Thigh'+s,(k*.193,.025,.58)),('Foot','Shin'+s,(k*.205,.008,.132)),('Toe','Foot'+s,(k*.205,.165,.077))]:bone(n+s,parent,p)
 for j,f in enumerate(['Thumb','Index','Middle','Ring','Little']):
  last='Hand'+s
  for i in range(3):
   name=f+str(i+1)+s
   if j==0:p=(k*(.54-.025*i),.065+.017*i,1.095-.028*i)
   else:p=(k*(.56+.026*(j-1)+.010*i),.026+.008*i,1.076-.039*i-.008*abs(j-2))
   bone(name,last,p);last=name
 bone('Fringe'+s,'Head',(k*.14,-.012,2.18))
for i in range(5):bone('Silk'+str(i),'Silk'+str(i-1) if i else 'Chest',(0,-.18-.012*i,1.74-.30*i))
assert len(bones)==59
ad=bpy.data.armatures.new('Pilot');arm=bpy.data.objects.new('Masswright_Rig',ad);CAST.objects.link(arm);bpy.context.view_layer.objects.active=arm;arm.select_set(True)
bpy.ops.object.mode_set(mode='EDIT')
for n,(pa,p) in bones.items():
 b=ad.edit_bones.new(n);b.head=p;b.tail=p+Vector((0,0,.014 if pa and len(n)>6 else .047));b.use_deform=True
 if pa:b.parent=ad.edit_bones[pa]
bpy.ops.object.mode_set(mode='OBJECT');arm.show_in_front=True
class Mesh:
 def __init__(self):self.v=[];self.f=[];self.m=[];self.w=[];self.smooth=[]
 def addv(self,vs,w):
  q=len(self.v);self.v+=list(vs)
  for v in vs:self.w.append(w(v) if callable(w) else ({w:1.} if isinstance(w,str) else w.copy()))
  return q
 def face(self,ids,m,s=False):self.f.append(tuple(ids));self.m.append(m);self.smooth.append(s)
 def poly(self,vs,m,w,s=False):q=self.addv(vs,w);self.face([q+i for i in range(len(vs))],m,s)
 def rings(self,rows,mat,w,n=16,smooth=False,side=None,cap=True):
  # rows: (cx,cy,z,x radius,y radius)
  vs=[(cx+rx*cos(i*2*pi/n),cy+ry*sin(i*2*pi/n),z) for cx,cy,z,rx,ry in rows for i in range(n)];q=self.addv(vs,w)
  for j in range(len(rows)-1):
   for i in range(n):
    ids=[q+j*n+i,q+j*n+(i+1)%n,q+(j+1)*n+(i+1)%n,q+(j+1)*n+i];m=side(j,i) if side else mat;self.face(ids,m,smooth)
  if cap:self.face([q+i for i in reversed(range(n))],mat,smooth);self.face([q+(len(rows)-1)*n+i for i in range(n)],mat,smooth)
 def segment(self,a,b,rows,mat,w,n=12,smooth=False,side=None):
  # rows: (fraction along axis, radius perpendicular x plane, radius front/back)
  a,b=Vector(a),Vector(b);u=(b-a).normalized();v=Vector((0,1,0));v=v-u*u.dot(v)
  if v.length<.001:v=Vector((1,0,0))-u*u.x
  v.normalize();t=v.cross(u).normalized();vs=[]
  for frac,r1,r2 in rows:
   center=a.lerp(b,frac)
   for i in range(n):vs.append(tuple(center+t*(r1*cos(i*2*pi/n))+v*(r2*sin(i*2*pi/n))))
  q=self.addv(vs,w)
  for j in range(len(rows)-1):
   for i in range(n):self.face([q+j*n+i,q+j*n+(i+1)%n,q+(j+1)*n+(i+1)%n,q+(j+1)*n+i],side(j,i) if side else mat,smooth)
  self.face([q+i for i in reversed(range(n))],mat,smooth);self.face([q+(len(rows)-1)*n+i for i in range(n)],mat,smooth)
 def plate(self,pts,depth,mat,w,edge='darkbronze',bevel=.007):
  # front x/z polygon; each (x,y,z) on front. Back depth is -Y.
  n=len(pts);p=[Vector(x) for x in pts];cent=sum(p,Vector())/n
  # bevel inset front outline, retains silhouette and actual rim.
  inset=[tuple(v.lerp(cent,min(.11,bevel/max(.01,(v-cent).length)))+Vector((0,bevel*.65,0))) for v in p]
  outer=[tuple(v) for v in p];back=[tuple(v-Vector((0,depth,0))) for v in p]
  q=self.addv(inset+outer+back,w)
  self.face([q+i for i in range(n)],mat)
  self.face([q+2*n+i for i in reversed(range(n))],edge)
  for i in range(n):
   ii=(i+1)%n;self.face([q+i,q+n+i,q+n+ii,q+ii],edge);self.face([q+n+i,q+2*n+i,q+2*n+ii,q+n+ii],edge)
 def ellipsoid(self,p,r,m,w,n=16,lat=10,smooth=True):
  x,y,z=p;rx,ry,rz=r;rows=[]
  for j in range(1,lat):
   a=-pi/2+j*pi/lat;rows.append((x,y,z+rz*sin(a),rx*cos(a),ry*cos(a)))
  self.rings(rows,m,w,n,smooth)
  # cap ends tiny planar rings, avoid high pole valence; fine in low-poly stylised render
 def beam(self,a,b,r,m,w,n=7):
  self.segment(a,b,[(0,r,r),(1,r,r)],m,w,n)
 def ellipse_segment(self,a,b,r1,r2,m,w,n=8):
  self.segment(a,b,[(0,r1,r1),(1,r2,r2)],m,w,n)
 def make(self,name,col,skin=True):
  d=bpy.data.meshes.new(name+'_Mesh');d.from_pydata(self.v,[],self.f);d.update()
  o=bpy.data.objects.new(name,d);col.objects.link(o);mats=list(dict.fromkeys(self.m));ix={n:i for i,n in enumerate(mats)}
  for n in mats:d.materials.append(M[n])
  for p,m,s in zip(d.polygons,self.m,self.smooth):p.material_index=ix[m];p.use_smooth=s
  bm=bmesh.new();bm.from_mesh(d);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(d);bm.free();d.update()
  if skin:
   groups={}
   for i,w in enumerate(self.w):
    total=sum(w.values());assert total>0
    for name,weight in w.items():
     if weight<.0001:continue
     if name not in groups:groups[name]=o.vertex_groups.new(name=name)
     groups[name].add([i],weight/total,'REPLACE')
   o.parent=arm;mod=o.modifiers.new('Masswright_Skin','ARMATURE');mod.object=arm;mod.use_deform_preserve_volume=True
  return o
def smooth(t):t=max(0,min(1,t));return t*t*(3-2*t)
def blendz(v,pairs):
 z=v[2]
 for lo,hi,a,b in pairs:
  if z<=hi:p=smooth((z-lo)/(hi-lo));return {a:1-p,b:p}
 return {pairs[-1][3]:1.}
body=Mesh()
# Anatomical core silhouette, charcoal garment, broad shoulder/chest, narrower waist.
body.rings([(0,0,.93,.245,.16),(0,0,1.04,.29,.188),(0,0,1.17,.253,.171),(0,0,1.28,.251,.174),(0,0,1.43,.28,.192),(0,.006,1.59,.325,.211),(0,.002,1.74,.353,.198),(0,0,1.85,.28,.145),(0,0,1.92,.105,.088)],'under',lambda v:blendz(v,[(1.08,1.24,'Hips','Spine'),(1.29,1.47,'Spine','Spine1'),(1.46,1.65,'Spine1','Chest'),(1.84,1.93,'Chest','Neck')]),24,True)
body.rings([(0,0,1.88,.110,.086),(0,.013,1.99,.100,.083),(0,.017,2.035,.089,.079)],'skinshade','Neck',16,True)
# Neck collar leather rim + bronze asym segments.
body.rings([(0,0,1.81,.143,.111),(0,0,1.86,.16,.131),(0,0,1.93,.13,.11)],'darkbronze','Chest',16,False,side=lambda j,i:'bronze' if j==1 else 'darkbronze')
# Continuous skin-weighted under sleeves and legs; segmented separate rigid armor.
for k,s in [(-1,'L'),(1,'R')]:
 sh,el,wr=[bones[x+s][1] for x in ('UpperArm','Forearm','Hand')]
 def armweight(v,s=s,sh=sh,el=el,wr=wr):
  z=v[2];return blendz(v,[(1.10,1.20,'Hand'+s,'Forearm'+s),(1.37,1.49,'Forearm'+s,'UpperArm'+s),(1.725,1.84,'UpperArm'+s,'Clavicle'+s)])
 body.segment(sh,el,[(-.09,.124,.133),(0,.140,.132),(.36,.123,.127),(.86,.101,.103),(1.09,.095,.100)],'under',armweight,14,True)
 body.segment(el,wr,[(-.09,.097,.10),(.10,.108,.112),(.40,.111,.106),(.82,.081,.085),(1.07,.069,.076)],'underlight',armweight,14,True)
 hip,knee,ank=[bones[x+s][1] for x in ('Thigh','Shin','Foot')]
 def legweight(v,s=s):return blendz(v,[(.08,.19,'Foot'+s,'Shin'+s),(.51,.65,'Shin'+s,'Thigh'+s),(.98,1.10,'Thigh'+s,'Hips')])
 body.segment(hip,knee,[(-.09,.132,.153),(.0,.146,.158),(.30,.137,.145),(.82,.105,.116),(1.10,.099,.111)],'under',legweight,14,True)
 body.segment(knee,ank,[(-.09,.103,.11),(.10,.115,.117),(.35,.115,.112),(.78,.080,.082),(1.05,.072,.084)],'underlight',legweight,14,True)
 # Stocky boot, heel/toe shape; front is +Y. Toe weights bend forefoot.
 x=k*.205
 def bootweight(v,s=s):
  t=smooth((v[1]-.115)/.095);return {'Foot'+s:1-t,'Toe'+s:t}
 body.rings([(x,.08,.03,.106,.204),(x,.092,.063,.119,.218),(x,.078,.112,.116,.194),(x,.04,.18,.098,.134),(x,.004,.255,.086,.093)],'darkbronze',bootweight,16,False,side=lambda j,i:'leather' if j==0 else ('bronze' if j==2 else 'darkbronze'))
 body.rings([(x,.082,.022,.108,.204),(x,.09,.043,.120,.22),(x,.089,.067,.12,.22)],'seam',bootweight,14,False)
 body.plate([(x-.085,.209,.103),(x+.085,.209,.103),(x+.078,.215,.158),(x+.044,.194,.202),(x-.055,.194,.197)],.045,'ivoryshade',{'Foot'+s:.85,'Toe'+s:.15},'bronze',.011)
 # Shin cuirass with worn central ivory, segmented copper, angular edges.
 body.plate([(x-.105,.103,.20),(x+.103,.105,.20),(x+.127,.128,.44),(x+.116,.15,.53),(x,.177,.566),(x-.115,.142,.52),(x-.122,.123,.40)],.07,'ivoryshade','Shin'+s,'bronze',.016)
 body.plate([(x-.054,.151,.23),(x+.05,.153,.23),(x+.067,.173,.42),(x,.188,.512),(x-.07,.169,.43)],.022,'ivory','Shin'+s,'edge',.007)
 for zz in (.265,.324):body.beam((x-.098,.14,zz),(x+.095,.141,zz),.011,'darkbronze','Shin'+s,5)
 # Knee layered dished guard.
 xk=k*.193
 body.plate([(xk-.122,.157,.57),(xk-.088,.173,.674),(xk,.205,.706),(xk+.10,.173,.667),(xk+.124,.155,.577),(xk+.035,.178,.515),(xk-.065,.175,.526)],.066,'bronze','Shin'+s,'darkbronze',.013)
 body.plate([(xk-.063,.188,.584),(xk,.225,.65),(xk+.062,.190,.584),(xk,.205,.548)],.03,'ivoryshade','Shin'+s,'edge',.008)
 # Thigh angular plate and leather strapping.
 xh=k*.178
 body.plate([(xh-.119,.139,.718),(xh-.106,.157,.974),(xh+.081,.164,.986),(xh+.133,.145,.91),(xh+.11,.145,.727),(xh+.033,.19,.679),(xh-.04,.177,.684)],.055,'darkbronze','Thigh'+s,'leather',.014)
 body.plate([(xh-.075,.18,.742),(xh-.072,.184,.94),(xh+.071,.189,.949),(xh+.091,.174,.806),(xh+.028,.204,.722)],.02,'ivoryshade' if s=='R' else 'bronze','Thigh'+s,'edge',.014)
 # Heavy asymmetric shoulder plates: left broad high ivory/bronze slabs, right narrower smooth layered copper.
 xsh=k*.35;big=s=='L'
 shoulder=Mesh()
 for j in range(3):
  a=Vector((xsh+k*.014*j,-.015,1.84-.045*j));b=Vector((xsh+k*.048*j,0,1.69-.075*j))
  rr=.168-.013*j if big else .145-.010*j
  body.segment(a,b,[(0,rr*.83,rr*.82),(.2,rr,rr),(.75,rr*.95,rr*.93),(1,rr*.71,rr*.79)],['bronze','ivoryshade','bronze'][j] if big else ['ivoryshade','bronze','copper'][j],'UpperArm'+s,10,False)
 # Outer shoulder shoulder pauldrons shaped facets, no franchise spikes.
 pts=[(xsh-k*.135,.09,1.848),(xsh+k*.10,.111,1.885),(xsh+k*(.20 if big else .165),.08,1.805),(xsh+k*.163,.134,1.705),(xsh-k*.048,.172,1.694)]
 body.plate(pts,.11,'ivory' if big else 'bronze','UpperArm'+s,'darkbronze',.016)
 # Shoulder disk pin, muted bronze inset, no logo.
 body.segment((xsh-k*.024,.143,1.755),(xsh-k*.024,.183,1.755),[(0,.061,.061),(1,.053,.053)],'copper','UpperArm'+s,10)
 body.segment((xsh-k*.024,.181,1.755),(xsh-k*.024,.195,1.755),[(0,.031,.031),(1,.026,.026)],'darkbronze','UpperArm'+s,10)
 # Upper arm plate rings and exposed flexible elbow.
 body.segment(sh,el,[(.35,.131,.135),(.44,.139,.136),(.65,.122,.122),(.72,.115,.12)],'bronze','UpperArm'+s,10,False)
 body.segment(sh,el,[(.71,.118,.12),(.735,.121,.123),(.79,.117,.115)],'darkbronze','UpperArm'+s,10)
 # Armored forearm flared gauntlet shell with distinct front plate.
 body.segment(el,wr,[(.13,.113,.124),(.24,.142,.13),(.62,.115,.117),(.93,.081,.086)],'bronze','Forearm'+s,12,False,side=lambda j,i:'bronze' if i%3 else 'darkbronze')
 for f in (.24,.52,.78):
  c=el.lerp(wr,f);body.segment(el.lerp(wr,f-.035),el.lerp(wr,f+.035),[(0,.126-(f-.24)*.046,.127-(f-.24)*.042),(1,.12-(f-.24)*.04,.126-(f-.24)*.042)],'darkbronze','Forearm'+s,10)
 e=el;w=wr
 body.plate([(e.x-k*.094,.127,e.z-.06),(e.x+k*.112,.112,e.z-.04),(w.x+k*.081,.112,w.z+.01),(w.x,.148,w.z-.015),(w.x-k*.083,.147,w.z+.07)],.048,'ivoryshade' if big else 'copper','Forearm'+s,'bronze',.014)
 # Actual glove palm and each 3-joint digit, with sculpted knuckle plates.
 body.ellipsoid((k*.594,.034,1.108),(.093,.075,.091),'leather','Hand'+s,12,8,True)
 body.plate([(k*.514,.105,1.156),(k*.661,.085,1.149),(k*.674,.107,1.072),(k*.546,.119,1.064)],.037,'bronze','Hand'+s,'darkbronze',.012)
 for j,f in enumerate(['Thumb','Index','Middle','Ring','Little']):
  joints=[bones[f+str(i+1)+s][1] for i in range(3)]
  for i,a in enumerate(joints):
   b=joints[i+1] if i<2 else a+Vector((k*.006,.005,-.032 if j else -.023))
   r=(.022 if j!=0 else .027)*(1-.15*i);body.segment(a,b,[(-.10,r,r),(.24,r*1.05,r),(.82,r*.90,r*.86),(1.07,r*.82,r*.8)],'leather',f+str(i+1)+s,7,True)
   if i==0:body.ellipsoid((a.x,a.y+.018,a.z),(.018,.010,.014),'bronze',f+str(i+1)+s,8,5,False)
# Main chest cuirass: angular split chest plates, pale highlight, layered abdominal lamellae.
body.plate([(-.285,.155,1.72),(-.246,.177,1.836),(0,.218,1.79),(.25,.178,1.835),(.304,.153,1.716),(.232,.224,1.56),(0,.239,1.48),(-.233,.219,1.558)],.06,'darkbronze','Chest','leather',.014)
for k,s in [(-1,'L'),(1,'R')]:
 body.plate([(k*.025,.234,1.755),(k*.254,.195,1.805),(k*.31,.13,1.724),(k*.238,.244,1.611),(k*.039,.269,1.537)],.044,'ivoryshade' if s=='L' else 'bronze','Chest','edge',.014)
 body.plate([(k*.048,.267,1.734),(k*.245,.207,1.766),(k*.259,.208,1.715),(k*.189,.259,1.644),(k*.062,.273,1.612)],.02,'ivory' if s=='L' else 'copper','Chest','darkbronze',.007)
 body.beam((k*.075,.277,1.714),(k*.196,.246,1.727),.009,'edge','Chest',5)
 # Curved rib flanges and banded side torso.
 for j in range(3):
  z=1.52-j*.088;bx=.23-j*.009
  body.plate([(k*.020,.251-j*.014,z+.068),(k*bx,.207-j*.005,z+.084),(k*(bx+.028),.171,z+.034),(k*(bx-.045),.209,z-.012),(k*.033,.252-j*.014,z-.026)],.045,'ivoryshade' if j%2==0 else 'bronze','Spine1' if j<2 else 'Spine','darkbronze',.011)
# Lower abdomen leather lamellae with a bronze central seam.
for j in range(2):
 zz=1.26-j*.063
 body.plate([(-.186,.18,zz+.049),(0,.206,zz+.058),(.186,.18,zz+.049),(.159,.197,zz-.008),(0,.229,zz-.024),(-.159,.197,zz-.008)],.034,'darkbronze' if j else 'bronze','Spine','leather',.010)
# Angular chest talisman with restrained green stone; unique geometric mark (no franchise).
body.plate([(-.083,.258,1.776),(0,.281,1.81),(.088,.257,1.774),(.055,.285,1.671),(0,.29,1.63),(-.056,.281,1.674)],.029,'bronze','Chest','darkbronze',.012)
body.plate([(-.039,.286,1.746),(0,.307,1.771),(.039,.287,1.747),(0,.308,1.683)],.013,'tealstone','Chest','edge',.006)
# Back cuirass segments.
body.rings([(0,-.003,1.55,.326,.17),(0,-.01,1.67,.325,.181),(0,-.01,1.76,.30,.156)],'darkbronze','Chest',20,False,side=lambda j,i:'darkbronze' if sin(i*2*pi/20)>0 else ('bronze' if i%3 else 'copper'))
# Diagonal leather harness crossing rear/front; subtle bronze fasteners.
for k in (-1,1):
 body.beam((k*.22,-.17,1.82),(k*.085,-.212,1.46),.033,'leather','Chest',6)
 body.beam((k*.085,-.212,1.46),(k*.19,-.157,1.19),.027,'leather','Spine1',6)
# Waist girdle, tapering leather at hips, heavy belt buckle and layered fauld.
body.rings([(0,0,1.088,.271,.192),(0,0,1.13,.286,.20),(0,0,1.175,.28,.194),(0,0,1.199,.268,.189)],'leather','Hips',24,False,side=lambda j,i:'bronze' if j==0 or j==2 else 'darkbronze')
body.plate([(-.105,.199,1.139),(-.086,.221,1.193),(.092,.22,1.191),(.105,.205,1.136),(.052,.244,1.099),(-.051,.244,1.099)],.035,'copper','Hips','darkbronze',.012)
body.plate([(-.045,.246,1.15),(0,.257,1.18),(.045,.246,1.15),(0,.263,1.118)],.018,'darkbronze','Hips','edge',.006)
# Coat front panels and tails: draped segmented folds, bronze trim with skinned edges.
def panel(rows,materials,weight,edge_mat='trim',thick=.016):
 # rows list of [(x,y,z)...] folding across width
 n=len(rows[0]);q=body.addv([v for row in rows for v in row],weight)
 for j in range(len(rows)-1):
  for i in range(n-1):
   ids=[q+j*n+i,q+j*n+i+1,q+(j+1)*n+i+1,q+(j+1)*n+i];body.face(ids,materials[i%len(materials)],True)
 for i in (0,n-1):
  for j in range(len(rows)-1):
   a=rows[j][i];b=rows[j+1][i];body.beam(a,b,thick,edge_mat,weight,5)
 for i in range(n-1):body.beam(rows[-1][i],rows[-1][i+1],thick,edge_mat,weight,5)
for k,s in [(-1,'L'),(1,'R')]:
 rows=[]
 for j,(z,near,far,y) in enumerate([(1.13,.045,.237,.19),(1.01,.046,.265,.234),(.85,.058,.276,.237),(.67,.083,.276,.214),(.43,.155,.193,.165)]):
  rows.append([(k*(near+(far-near)*i/4),y+(.026 if i%2 else 0),z+(.022 if j==4 and i in (0,4) else 0)) for i in range(5)])
 def coatweight(v,s=s):
  w=smooth((1.08-v[2])/.30);return {'Hips':1-w,'Thigh'+s:w}
 panel(rows,['clothshadow','cloth','clothfold','clothshadow'],coatweight,thick=.010)
 # Lateral armor fauld hanging over the panel upper part.
 for j in range(2):
  z=1.095-j*.095
  body.plate([(k*.22,.157,z+.045),(k*.308,.123,z+.012),(k*.30,.168,z-.080),(k*.25,.207,z-.116),(k*.171,.214,z-.064)],.04,'bronze' if s=='L' else 'ivoryshade','Hips' if j==0 else 'Thigh'+s,'darkbronze',.014)
# Long back drape split into two tails, lower hem bevel and broad folds. Genuine Silk0..4 weighting.
def silkweights(v):
 z=v[2];t=(1.74-z)/.30;u=max(0,min(4,t));i=min(3,int(u));f=u-i;return {'Silk'+str(i):1-f,'Silk'+str(i+1):f}
for k in (-1,1):
 rows=[]
 for j,(z,near,far,y) in enumerate([(1.83,.007,.205,-.16),(1.63,.015,.235,-.203),(1.37,.023,.285,-.236),(1.10,.035,.311,-.23),(.80,.039,.305,-.276),(.52,.04,.32,-.278),(.35,.075,.266,-.29)]):
  rows.append([(k*(near+(far-near)*i/5),y-(.032 if i%2==0 else 0),z+(.045 if j==6 and i in (0,5) else 0)) for i in range(6)])
 panel(rows,['cloth','clothfold','clothshadow','clothfold','cloth'],silkweights,thick=.012)
# ===== Original sculpted human face =====
# Smooth low-poly cranial contour with narrower chin and flattened forehead.
body.rings([(0,.029,1.970,.080,.075),(0,.019,1.991,.115,.104),(0,.010,2.030,.137,.118),(0,.006,2.082,.146,.119),(0,.0,2.129,.155,.126),(0,-.005,2.169,.150,.131),(0,-.011,2.215,.139,.126),(0,-.018,2.253,.113,.106),(0,-.023,2.274,.070,.068)],'skin','Head',28,True,side=lambda j,i:'skinwarm' if j==0 else ('skinshade' if sin(i*2*pi/28)<-.70 else 'skin'))
# Ear shape and inner cartilage, partially exposed.
for k in (-1,1):
 body.ellipsoid((k*.149,.004,2.108),(.024,.048,.052),'skinwarm','Head',12,7,True)
 body.ellipsoid((k*.164,.024,2.112),(.011,.021,.032),'skinshade','Head',10,6,True)
# Narrow deep-set eyes, gently angular brow; avoid floating eyeball geometry.
for k in (-1,1):
 x=k*.064
 def P(dx,y,z):return (x+k*dx,y,z)
 body.plate([P(-.039,.116,2.143),P(-.012,.128,2.151),P(.034,.105,2.155),P(.043,.096,2.133),P(.008,.126,2.122),P(-.037,.122,2.129)],.012,'skinshade','Head','skinwarm',.003)
 body.plate([P(-.032,.126,2.139),P(-.008,.134,2.147),P(.024,.121,2.145),P(.032,.110,2.139),P(.007,.134,2.130),P(-.028,.131,2.132)],.010,'eye','Head','hairdark',.0018)
 body.ellipsoid((x,.136,2.138),(.0087,.0033,.0084),'iris','Head',12,6,True)
 body.ellipsoid((x,.139,2.138),(.0044,.0018,.0048),'pupil','Head',10,5,True)
 # Inward lower brow yields focus, outer brow and temples recede.
 body.plate([P(-.043,.119,2.151),P(-.020,.134,2.159),P(.025,.117,2.175),P(.044,.103,2.171),P(.024,.123,2.160),P(-.020,.137,2.146)],.01,'hairdark','Head','hair',.0035)
 body.beam(P(-.03,.127,2.132),P(.022,.127,2.128),.0027,'skinwarm','Head',5)
# Sculpt nose bridge and angular tip, surface polygon mesh with actual depth.
nose=[(-.018,.123,2.168),(.018,.123,2.168),(-.025,.136,2.095),(.025,.136,2.095),(0,.167,2.087),(-.014,.153,2.075),(.014,.153,2.075),(-.029,.126,2.08),(.029,.126,2.08)]
q=body.addv(nose,'Head')
for ids,m in [((0,1,4),'skinlight'),((0,4,2),'skin'),((1,3,4),'skinwarm'),((2,4,5,7),'skin'),((4,3,8,6),'skinwarm'),((5,4,6),'skinshade'),((7,5,6,8),'skinshade')]:body.face([q+i for i in ids],m,True)
# Small nostril shadows and mouth geometry.
for k in (-1,1):body.ellipsoid((k*.019,.15,2.076),(.007,.005,.004),'skinshade','Head',8,5,True)
body.plate([(-.052,.125,2.047),(-.018,.143,2.05),(0,.153,2.046),(.02,.143,2.05),(.052,.125,2.047),(.032,.138,2.039),(-.031,.14,2.039)],.008,'lip','Head','skinshade',.003)
body.plate([(-.032,.134,2.034),(.035,.134,2.035),(.019,.143,2.025),(-.016,.145,2.025)],.008,'skinwarm','Head','lip',.003)
# Continuous cropped beard hugs the cranium, not discrete jaw plates. Top rises at sideburns
# and falls beneath the closed mouth; the face remains uncovered.
cranial=[(1.970,.080,.075,.029),(1.991,.115,.104,.019),(2.030,.137,.118,.010),(2.082,.146,.119,.006),(2.129,.155,.126,0),(2.169,.150,.131,-.005)]
def facial_profile(z):
 for a,b in zip(cranial,cranial[1:]):
  if z<=b[0]:
   t=max(0,min(1,(z-a[0])/(b[0]-a[0])));return tuple(a[j]*(1-t)+b[j]*t for j in (1,2,3))
 return cranial[-1][1:]
beard_verts=[]
for j in range(5):
 for i in range(19):
  ang=pi*i/18
  top=2.021+.098*abs(cos(ang))**2.3
  zz=1.972+(top-1.972)*j/4
  xrad,yrad,cy=facial_profile(zz)
  beard_verts.append(((xrad+.0035)*cos(ang),cy+(yrad+.005)*sin(ang),zz))
q=body.addv(beard_verts,'Head')
for j in range(4):
 for i in range(18):
  ids=[q+j*19+i,q+j*19+i+1,q+(j+1)*19+i+1,q+(j+1)*19+i]
  body.face(ids,'hairdark' if (i+j)%7 else 'hair',True)
# Small moustache blended from lip centre into cheeks.
for k in (-1,1):
 body.plate([(k*.004,.151,2.053),(k*.015,.148,2.060),(k*.035,.136,2.052),(k*.048,.128,2.042),(k*.025,.142,2.041),(k*.008,.15,2.047)],.008,'hairdark','Head','hair',.002)
 # Temple locks shaped close to skull instead of rounded side pads.
 body.ellipsoid((k*.138,-.019,2.184),(.016,.066,.051),'hairsilver','Fringe'+('L' if k<0 else 'R'),12,7,True)
# Cropped swept dark hair volume follows top head with irregular angular outline.
body.rings([(0,-.018,2.188,.149,.128),(0,-.025,2.227,.146,.134),(0,-.026,2.269,.129,.124),(0,-.038,2.302,.092,.093),(0,-.042,2.317,.051,.051)],'hair','Head',22,True,side=lambda j,i:'hairdark' if (i+j*3)%5==0 else 'hair')
# Tapered short cropped crest; tiny tapered pieces merge into scalp.
for i in range(7):
 x=-.108+i*.036;y=.072+.031*(1-abs(x)/.15);z=2.243+.013*sin(i*.57)
 body.plate([(x-.015,y,z-.006),(x+.008,y+.007,z-.016),(x+.023,y-.01,z+.019),(x-.009,y-.018,z+.027)],.015,'hairdark' if i%3==0 else 'hair','Head','hair',.003)
# Subtle original beard strands, no texture required.
for k in (-1,1):
 for i in range(4):
  x=k*(.047+.017*i);body.beam((x,.121-.006*i,2.018),(x*.86,.12-.006*i,1.993+.004*i),.0019,'hairsilver','Head',4)

char=body.make('Masswright_Skinned_Mesh',CAST,True);char['asset_id']='CHAR.MASSWRIGHT.BASE@v001';char['mission']='M11';char['rig']='59 stock Vanguard joint names; custom proportions and A pose';char['facing']='Blender +Y / glTF -Z'
# Separate nondeforming sockets parented to actual bones. Named offsets in rest-world coordinates.
socket_specs={
 'OrbitSocket_LowL':('Hips',(-.95,-.08,1.12)),
 'OrbitSocket_LowR':('Hips',(.95,-.08,1.12)),
 'OrbitSocket_UpperL':('Chest',(-1.10,-.04,1.90)),
 'OrbitSocket_UpperR':('Chest',(1.10,-.04,1.90)),
 'OrbitSocket_Crown':('Head',(0,-.22,2.64)),
 'FieldSocket_HandL':('HandL',(-.59,.12,1.10)),
 'FieldSocket_HandR':('HandR',(.59,.12,1.10))
}
sockets=[]
bpy.context.view_layer.update()
for n,(target,pos) in socket_specs.items():
 o=bpy.data.objects.new(n,None);CAST.objects.link(o);o.empty_display_type='PLAIN_AXES';o.empty_display_size=.12;o.parent=arm;o.parent_type='BONE';o.parent_bone=target
 o.matrix_world=Matrix.Translation(Vector(pos));o['socket_role']='orbit stone anchor or gesture origin; gameplay not implemented';o['bone']=target;sockets.append(o)
# Distinct individual rock fragments; render instance placements show concept only.
r=random.Random(111)
stones=[]
for j in range(5):
 m=Mesh();n=9;rr=[r.uniform(.65,1.15) for i in range(n)];base=.18+j*.032;vs=[]
 for h,scale in [(-.72,.33),(-.32,.86),(.34,1.0),(.67,.55)]:
  for i in range(n):
   a=2*pi*i/n;vs.append((base*cos(a)*rr[i]*scale,base*.7*sin(a)*rr[i]*scale,base*h+r.uniform(-.019,.019)))
 q=m.addv(vs,{})
 m.face([q+i for i in reversed(range(n))],'darkrock');m.face([q+(len(vs)-n)+i for i in range(n)],'rocklight')
 for h in range(3):
  for i in range(n):
   ids=[q+h*n+i,q+h*n+(i+1)%n,q+(h+1)*n+(i+1)%n,q+(h+1)*n+i]
   m.face(ids[:3],r.choice(['rock','strata','rocklight','darkrock']));m.face([ids[0],ids[2],ids[3]],r.choice(['rock','rocklight','strata']))
 o=m.make('P_MasswrightOrbitStone_'+str(j+1).zfill(2),STONE,False);o['asset_id']='CHAR.MASSWRIGHT.ORBIT.STONE_'+str(j+1).zfill(2)+'@v001';o.location=(j*.7,0,0);stones.append(o)
# Collision proxy capsule in its own file (human-scale root at foot plane).
m=Mesh();rows=[(0,0,.035,.055,.055),(0,0,.09,.21,.21),(0,0,.20,.337,.337),(0,0,.365,.365,.365),(0,0,1.985,.365,.365),(0,0,2.15,.337,.337),(0,0,2.27,.21,.21),(0,0,2.32,.055,.055)]
m.rings(rows,'proxy',{},20,False);cap=m.make('COL_Masswright_BodyCapsule',COLL,False);cap['shape']='coarse character capsule, no combat hitboxes';cap['radius_m']=.365;cap['height_m']=2.285
# ===== In-place animation actions. Use local axes converted from rest world axes. =====
def quat(name,axis,deg):
 b=ad.bones[name];loc=b.matrix_local.to_quaternion().inverted()@Vector(axis);return Quaternion(loc,math.radians(deg))
def pose_at(frame,rot):
 sc.frame_set(frame)
 for p in arm.pose.bones:
  p.rotation_mode='QUATERNION';p.rotation_quaternion=Quaternion();p.location=(0,0,0)
  for axis,deg in rot.get(p.name,[]):p.rotation_quaternion=p.rotation_quaternion@quat(p.name,axis,deg)
  # All named joints bound; in-place, no movement gameplay root.
  p.keyframe_insert('rotation_quaternion',frame=frame,group=p.name);p.keyframe_insert('location',frame=frame,group=p.name)
 bpy.context.view_layer.update()
arm.animation_data_create()
def action(n,fs):
 a=bpy.data.actions.new(n);arm.animation_data.action=a
 for f,rot in fs:pose_at(f,rot)
 for fc in a.fcurves:
  for k in fc.keyframe_points:k.interpolation='BEZIER'
 a.use_fake_user=True
 return a
def breath(amount):
 d={'Chest':[((1,0,0),amount)],'Spine1':[((1,0,0),amount*.35)],'Head':[((0,0,1),amount*.7)],'ForearmL':[((0,1,0),-amount*.5)],'ForearmR':[((0,1,0),amount*.5)]}
 for i in range(5):d['Silk'+str(i)]=[((1,0,0),amount*.35*(i+1))]
 return d
idle=action('Idle',[(1,breath(0)),(24,breath(2.2)),(48,breath(0)),(60,breath(0))])
def field(t):
 d={'Chest':[((1,0,0),-4*t),((0,0,1),-4*t)],'Head':[((0,0,1),5*t),((1,0,0),-5*t)],'Spine1':[((1,0,0),-2*t)]}
 for k,s in [(-1,'L'),(1,'R')]:
  d['Clavicle'+s]=[((0,1,0),-k*8*t)]
  d['UpperArm'+s]=[((0,1,0),-k*55*t),((1,0,0),13*t)]
  d['Forearm'+s]=[((1,0,0),28*t),((0,1,0),-k*9*t)]
  d['Hand'+s]=[((1,0,0),-14*t),((0,1,0),k*10*t)]
  for f in ['Index','Middle','Ring','Little']:
   for i in range(3):d[f+str(i+1)+s]=[((1,0,0),-5*t)]
 for i in range(5):d['Silk'+str(i)]=[((1,0,0),2.5*i*t),((0,1,0),-2*t)]
 return d
gesture=action('FieldGesture',[(1,field(0)),(18,field(.78)),(28,field(1)),(38,field(.94)),(60,field(0))])
# Store separate selectable actions in muted NLA tracks, preserve animation data slots.
arm.animation_data.action=None
for a in (idle,gesture):
 tr=arm.animation_data.nla_tracks.new();tr.name=a.name;st=tr.strips.new(a.name,1,a);tr.mute=True
arm.animation_data.action=idle
sc.render.fps=30;sc.frame_start=1;sc.frame_end=60;sc.frame_set(1);bpy.context.view_layer.update()
# deformation checks actual evaluated skin at rest / gesture peak via comparison.
def evalverts(action,frame):
 arm.animation_data.action=action;sc.frame_set(frame);bpy.context.view_layer.update();eo=char.evaluated_get(bpy.context.evaluated_depsgraph_get());me=eo.to_mesh();pts=[tuple(v.co) for v in me.vertices];eo.to_mesh_clear();return pts
rest=evalverts(idle,1);g=evalverts(gesture,28);assert len(rest)==len(g)==len(char.data.vertices)
d=[(Vector(a)-Vector(b)).length for a,b in zip(rest,g)];nonfinite=sum(not all(math.isfinite(x) for x in pt) for pt in rest+g)
# Check individual region deformation anchored feet and active forearms; no claim of all-pose mesh clipping.
wcounts=[len(v.groups) for v in char.data.vertices];werr=max(abs(sum(x.weight for x in v.groups)-1) for v in char.data.vertices);assert max(wcounts)<=4 and min(wcounts)>=1 and werr<.001 and nonfinite==0
region={}
for n in ('FootL','FootR','UpperArmL','ForearmL','HandR','Silk4'):
 group=char.vertex_groups.get(n);ids=[v.index for v in char.data.vertices if group and any(a.group==group.index and a.weight>.6 for a in v.groups)]
 region[n]={'vertices':len(ids),'mean_move_m':round(sum(d[i] for i in ids)/max(1,len(ids)),5),'max_move_m':round(max([d[i] for i in ids] or [0]),5)}
assert region['ForearmL']['mean_move_m']>.1 and region['FootL']['max_move_m']<.01 and region['FootR']['max_move_m']<.01
qa={'skin_mesh':char.name,'bones':len(ad.bones),'weighted_vertices':len(rest),'min_influences':min(wcounts),'max_influences':max(wcounts),'weight_sum_error_max':werr,'nonfinite_positions':nonfinite,'moved_vertices_gt_5mm':sum(x>.005 for x in d),'max_deformation_m':max(d),'region_deformation':region,'status':'PASS','tested':'evaluated Blender Armature modifier rest vs FieldGesture frame 28; planted feet, active upper-body/cloth; no runtime or intersection claim'}
json.dump(qa,open(os.path.join(ROOT,'masswright_skin_validation.json'),'w'),indent=2)
# Save exports at frame1 bind-compatible idle. Only character, skeleton and named sockets.
arm.animation_data.action=idle;sc.frame_set(1);bpy.context.view_layer.update()
def export(filename,objs,animated=False):
 bpy.ops.object.select_all(action='DESELECT')
 for o in objs:o.hide_set(False);o.hide_render=False;o.select_set(True)
 bpy.context.view_layer.objects.active=objs[0]
 args=dict(filepath=os.path.join(ROOT,filename),export_format='GLB',use_selection=True,export_materials='EXPORT',export_extras=True,export_yup=True,export_animations=animated)
 if animated:args.update(export_animation_mode='ACTIONS',export_force_sampling=True,export_skins=True,export_all_influences=False,export_frame_range=False)
 bpy.ops.export_scene.gltf(**args)
 bpy.ops.object.select_all(action='DESELECT')
export('masswright_character_base.glb',[arm,char]+sockets,True)
export('masswright_orbit_stones.glb',stones)
export('masswright_collision_capsule.glb',[cap])
for o in STONE.objects:o.hide_set(True);o.hide_render=True
cap.hide_render=True;cap.hide_set(True)
char.data.calc_loop_triangles()
manifest={'schema':1,'asset_id':'CHAR.MASSWRIGHT.BASE@v001','mission':'M11 (not M17 Vayan)','identity':'Original stern human-faced Masswright, approved bronze/ivory layered asym armor and teal cloth. No franchise costume, no weapons. Original geometry only.','coordinate':'Blender Z-up metres, forward +Y; glTF Y-up, forward -Z. Origin foot plane.','references':['S06_0.jpg','S06_1.jpg']+['M11_MASSWRIGHT_'+str(i)+'.jpg' for i in range(5)],'height_m':round(max(v.co.z for v in char.data.vertices),4),'bounds_xyz_m':[round(float(v),4) for v in char.dimensions],'mesh_vertices':len(char.data.vertices),'mesh_triangles':len(char.data.loop_triangles),'material_count':len(char.data.materials),'bone_count':len(bones),'joint_map':[{'name':n,'parent':p,'rest_blender_xyz_m':[round(x,5) for x in xyz],'rest_gltf_xyz_m':[round(xyz.x,5),round(xyz.z,5),round(-xyz.y,5)],'edit_axis_blender':'+Z'} for n,(p,xyz) in bones.items()],'sockets':[{'name':n,'bone':v[0],'rest_blender_xyz_m':list(v[1]),'rest_gltf_xyz_m':[v[1][0],v[1][2],-v[1][1]]} for n,v in socket_specs.items()],'clips':[{'name':'Idle','fps':30,'frames':[1,60],'loop':True,'motion':'in-place subtle posture breathing/cloth'},{'name':'FieldGesture','fps':30,'frames':[1,60],'loop':False,'motion':'noncombat original upper-body field flourish; returns to rest; no actual field physics'}],'files':{'skin':'masswright_character_base.glb','stones':'masswright_orbit_stones.glb','collision':'masswright_collision_capsule.glb'},'capsule':{'radius_m':.365,'height_m':2.285,'centre_from_floor_m':1.1775,'purpose':'coarse collision suggestion; final controller and per-limb hit volumes pending'},'retarget_status':'Exact 59 stock joint names, parent graph, Blender +Z axis convention from tools/vanguard.py. Custom proportions & A-pose, cloth/finger placement; no runtime stock pose solver compatibility claimed. Retarget existing animation library and validate before shipping.','validation':qa,'limitations':['No animation library beyond Idle and FieldGesture; no boss combat behaviour, physics, LOD, textures, device test or engine integration','Separate orbit stone asset GLB not bound to the character skin; use named attachment empties for visual choreography later','Capsule collision coarse body only; no physics/hitbox integration','Visual pass is base mesh art, future sculpt/UV/texture/shading polish']};json.dump(manifest,open(os.path.join(ROOT,'masswright_character_manifest.json'),'w'),indent=2)
# ===== Render previews of actual geometry =====
world=bpy.data.worlds.new('Masswright_Studio');world.use_nodes=True;world.node_tree.nodes['Background'].inputs[0].default_value=(*lin('41495A'),1);world.node_tree.nodes['Background'].inputs[1].default_value=.5;sc.world=world
def light(name,energy,color,loc,target,size=3):
 d=bpy.data.lights.new(name,'AREA');o=bpy.data.objects.new(name,d);RENDER.objects.link(o);o.location=loc;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler();d.energy=energy;d.color=color;d.shape='DISK';d.size=size
light('Warm_Key',450,(1,.84,.65),(2,3.5,4.0),(0,0,1.4),3)
light('Cool_Fill',220,(.66,.81,1.0),(-2.7,2.0,2.5),(0,0,1.5),3)
light('Rim',420,(.73,.89,1),(-.6,-3.5,3.3),(0,0,1.45),2)
gm=Mesh();gm.poly([(-20,-20,-.003),(20,-20,-.003),(20,20,-.003),(-20,20,-.003)],'backdrop',{});ground=gm.make('RenderOnly_StudioFloor',RENDER,False)
camd=bpy.data.cameras.new('OrthographicCamera');cam=bpy.data.objects.new('OrthographicCamera',camd);RENDER.objects.link(cam);camd.type='ORTHO';sc.camera=cam
def camera(loc,target,scale):
 cam.location=loc;cam.rotation_euler=(Vector(target)-cam.location).to_track_quat('-Z','Y').to_euler();camd.ortho_scale=scale
sc.render.engine='CYCLES';sc.cycles.samples=18;sc.cycles.use_denoising=False;sc.render.image_settings.file_format='PNG';sc.render.threads_mode='FIXED';sc.render.threads=2
sc.view_settings.view_transform='AgX';sc.view_settings.look='AgX - Medium High Contrast';sc.render.resolution_percentage=100
def render(name,act,frame,loc,target,scale,w,h):
 arm.animation_data.action=act;sc.frame_set(frame);camera(loc,target,scale);sc.render.resolution_x=w;sc.render.resolution_y=h;sc.render.filepath=os.path.join(ROOT,name);bpy.context.view_layer.update();bpy.ops.render.render(write_still=True)
# Save editable .blend at rest including render lighting and all separate collections.
camera((3.1,6.0,2.85),(0,0,1.19),2.62);sc.render.resolution_x=780;sc.render.resolution_y=920
arm.animation_data.action=idle;sc.frame_set(1);sc.render.filepath=os.path.join(ROOT,'masswright_front.png')
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT,'masswright_character_base.blend'))
print('MASSWRIGHT build',len(bones),'bones',len(char.data.vertices),'verts',len(char.data.loop_triangles),'tris',qa['moved_vertices_gt_5mm'],'deformed',flush=True)
render('masswright_front.png',idle,1,(0,6,1.22),(0,0,1.17),2.60,780,920)
render('masswright_side.png',idle,1,(6,0,1.22),(0,0,1.17),2.60,670,920)
render('masswright_face.png',idle,1,(-.62,3.8,2.35),(0,.025,2.075),.63,720,720)
# Gesture render includes orbit stones repositioned from separate GLB geometry; no baked skin or claimed physics.
for o,pos,rot in zip(stones,[(-1.36,-.09,1.68),(1.36,.03,1.68),(-.92,-.05,2.34),(.97,-.17,2.42),(0,-.38,2.64)],[(.3,.7,1.3),(.5,1,.2),(-.6,.8,.4),(.9,-.4,-.8),(.2,-.7,.9)]):
 o.location=pos;o.rotation_euler=rot;o.hide_set(False);o.hide_render=False
render('masswright_field_pose.png',gesture,28,(-2.6,6,2.75),(0,0,1.52),3.48,940,940)
