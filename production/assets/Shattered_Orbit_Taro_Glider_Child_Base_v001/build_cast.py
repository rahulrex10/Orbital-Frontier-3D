"""Original Lira and Alien Astronomer base meshes and labelled humanoid rigs.
No paid sources, no imported models. Blender Z-up, character forward +Y (glTF -Z).
"""
import bpy, os, json, math, random
from mathutils import Vector, Matrix, Quaternion
from math import cos,sin,pi
P=os.path.dirname(os.path.abspath(__file__))
random.seed(104)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
for c in list(bpy.data.collections):
 if c.name!='Collection':bpy.data.collections.remove(c)
root=bpy.context.scene.collection
def coll(n):
 c=bpy.data.collections.new(n);root.children.link(c);return c
def linear(x):return x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4
materials={}
def mat(n,h,rough=.78,metal=0,em=0):
 rgb=[linear(int(h[i:i+2],16)/255) for i in (0,2,4)]
 m=bpy.data.materials.new(n);m.use_nodes=True;m.diffuse_color=(*rgb,1)
 bs=m.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(*rgb,1);bs.inputs['Roughness'].default_value=rough;bs.inputs['Metallic'].default_value=metal
 bs.inputs['Emission Color'].default_value=(*rgb,1);bs.inputs['Emission Strength'].default_value=em
 materials[n]=m
def norm_weight(w):
 if isinstance(w,str):return {w:1.0}
 w={k:float(max(0,v)) for k,v in w.items() if v>1e-5};s=sum(w.values())
 return {k:v/s for k,v in w.items()} if s else {'Hips':1}
def mix(a,b,t):t=max(0,min(1,t));return {a:1-t,b:t}
class B:
 def __init__(self):self.v=[];self.f=[];self.m=[];self.w=[];self.s=[]
 def mesh(self,vs,fs,ma,w,smooth=False):
  offset=len(self.v);self.v.extend([tuple(v) for v in vs]);self.f.extend([tuple(i+offset for i in f) for f in fs]);self.m+=([ma]*len(fs) if isinstance(ma,str) else ma);self.s.extend([smooth]*len(fs));self.w.extend([norm_weight(w(v)) for v in vs] if callable(w) else [norm_weight(w)]*len(vs))
 def loft(self,rings,n,ma,w,smooth=True):
  # tuples z, center x,y, rx, ry. use front +Y, phi 0 front 
  vs=[]
  for z,x,y,rx,ry in rings:vs.extend([(x+rx*sin(i*2*pi/n),y+ry*cos(i*2*pi/n),z) for i in range(n)])
  fs=[tuple(range(n))] # clockwise from top of XY -> bottom outward
  for k in range(len(rings)-1):
   for i in range(n):
    j=(i+1)%n;fs.append((k*n+i,(k+1)*n+i,(k+1)*n+j,k*n+j))
  fs.append(tuple(reversed(range((len(rings)-1)*n,len(rings)*n))))
  self.mesh(vs,fs,ma,w,smooth)
 def ellipsoid(self,center,scale,ma,w,n=16,rows=10,rot=None,smooth=True):
  x,y,z=center;rx,ry,rz=scale; C=Vector(center);M=Matrix.Identity(3) if rot is None else Matrix.Rotation(rot[2],3,'Z')@Matrix.Rotation(rot[1],3,'Y')@Matrix.Rotation(rot[0],3,'X')
  vs=[M@Vector((0,0,-rz))+C];fs=[]
  for j in range(1,rows):
   phi=-pi/2+pi*j/rows
   for i in range(n):
    t=i*2*pi/n;vs.append(M@Vector((rx*cos(phi)*cos(t),ry*cos(phi)*sin(t),rz*sin(phi)))+C)
  vs.append(M@Vector((0,0,rz))+C); end=len(vs)-1
  for i in range(n):fs.append((0,1+(i+1)%n,1+i))
  for j in range(rows-2):
   for i in range(n):
    a=1+j*n+i;b=1+j*n+(i+1)%n;fs.append((a,b,b+n,a+n))
  for i in range(n):fs.append((end,1+(rows-2)*n+i,1+(rows-2)*n+(i+1)%n))
  self.mesh(vs,fs,ma,w,smooth)
 def tube(self,points,radii,ma,w,n=10,smooth=True,aspect=1.0):
  pts=[Vector(p) for p in points];vs=[]
  for k,(p,r) in enumerate(zip(pts,radii)):
   ax=(pts[min(len(pts)-1,k+1)]-pts[max(0,k-1)]).normalized();u=ax.cross(Vector((0,1,0)))
   if u.length<.001:u=ax.cross(Vector((1,0,0)))
   u.normalize();v=ax.cross(u).normalized()
   for i in range(n):
    th=i*2*pi/n;vs.append(p+r*cos(th)*u+r*aspect*sin(th)*v)
  fs=[tuple(reversed(range(n)))]
  for k in range(len(pts)-1):
   for i in range(n):
    j=(i+1)%n;fs.append((k*n+i,k*n+j,(k+1)*n+j,(k+1)*n+i))
  fs.append(tuple(range((len(pts)-1)*n,len(pts)*n)))
  self.mesh(vs,fs,ma,w,smooth)
 def box(self,c,size,ma,w,rot=None):
  C=Vector(c);a,b,d=[x/2 for x in size];M=Matrix.Identity(3) if rot is None else Matrix.Rotation(rot[2],3,'Z')@Matrix.Rotation(rot[1],3,'Y')@Matrix.Rotation(rot[0],3,'X')
  v=[M@Vector((i*a,j*b,k*d))+C for k in (-1,1) for j in (-1,1) for i in (-1,1)];f=[(0,2,3,1),(4,5,7,6),(0,1,5,4),(2,6,7,3),(0,4,6,2),(1,3,7,5)]
  self.mesh(v,f,ma,w)
 def patch(self,points,ma,w,thickness=.004,axis=(0,1,0)):
  a=Vector(axis)*thickness/2
  v=[Vector(p)+a for p in points]+[Vector(p)-a for p in points];n=len(points)
  f=[tuple(range(n)),tuple(reversed(range(n,n*2)))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
  self.mesh(v,f,ma,w)
 def ring(self,c,outer,inner,thick,axis,ma,w,n=24):
  x,y,z=c;v=[]
  for d in (-thick/2,thick/2):
   for r in (outer,inner):
    for i in range(n):
     a=2*pi*i/n
     v.append((x+r*cos(a),y+d,z+r*sin(a)) if axis=='Y' else (x+r*cos(a),y+r*sin(a),z+d))
  f=[]
  for i in range(n):
   j=(i+1)%n
   f.extend([(i,j,n+j,n+i),(2*n+i,3*n+i,3*n+j,2*n+j),(i,2*n+i,2*n+j,j),(n+i,n+j,3*n+j,3*n+i)])
  self.mesh(v,f,ma,w)
def actor_skeleton(alien=False):
 # exact named humanoid convention. Original proportional A-stance, not Vanguard 59-bone copy.
 sk=[('Root',(0,0,0),(0,0,.12),None),('Hips',(0,0,.94),(0,0,1.07),'Root'),('Spine',(0,0,1.07),(0,0,1.23),'Hips'),('Spine1',(0,0,1.23),(0,0,1.38),'Spine'),('Spine2',(0,0,1.38),(0,0,1.48),'Spine1'),('Neck',(0,0,1.48),(0,0,1.57),'Spine2'),('Head',(0,0,1.57),(0,0,1.88),'Neck')]
 for side,s in [('Left',-1),('Right',1)]:
  shoulder=(s*.220,0,1.46);elbow=(s*.315,.015,1.255);wrist=(s*.375,.035,1.06);hand=(s*.394,.052,.965); hip=(s*.111,0,.94);knee=(s*.118,0,.53);ankle=(s*.122,0,.15);toe=(s*.126,.14,.07)
  sk += [(side+'Shoulder',(0,0,1.45),shoulder,'Spine2'),(side+'Arm',shoulder,elbow,side+'Shoulder'),(side+'ForeArm',elbow,wrist,side+'Arm'),(side+'Hand',wrist,hand,side+'ForeArm'),(side+'UpLeg',hip,knee,'Hips'),(side+'Leg',knee,ankle,side+'UpLeg'),(side+'Foot',ankle,toe,side+'Leg'),(side+'ToeBase',toe,(s*.126,.21,.06),side+'Foot')]
 return sk
def torso_weight(v):
 z=v[2]
 if z<1.08:return mix('Hips','Spine',(z-.97)/.15)
 if z<1.23:return mix('Spine','Spine1',(z-1.08)/.16)
 if z<1.37:return mix('Spine1','Spine2',(z-1.23)/.15)
 return {'Spine2':1}
def limb_weight(side,kind):
 def f(v):
  z=v[2]
  if kind=='arm':
   if z>=1.27:return mix(side+'Arm',side+'Shoulder',(z-1.40)/.09) if z>1.40 else {side+'Arm':1}
   if z>1.18:return mix(side+'ForeArm',side+'Arm',(z-1.18)/.10)
   if z>1.08:return {side+'ForeArm':1}
   return mix(side+'Hand',side+'ForeArm',(z-1.025)/.075)
  if z>.61:return {side+'UpLeg':1}
  if z>.44:return mix(side+'Leg',side+'UpLeg',(z-.44)/.17)
  if z>.20:return {side+'Leg':1}
  return mix(side+'Foot',side+'Leg',(z-.105)/.12)
 return f
def line(b,pts,r,ma,w,n=8):b.tube(pts,[r]*len(pts),ma,w,n)
# Original Taro and child-specific palette, topology and silhouette; shared geometry utilities only.
for a in [('Skin','BA8156'),('SkinLight','DEA77A'),('SkinShadow','965D3F'),('Hair','3F2D22'),('HairLight','6A4B2D'),('Lip','8F4936'),('Eye','EFE3CA'),('Iris','6B5330'),('Pupil','232521'),('Glint','FFFFFF'),('SlateTeal','526E67'),('SlateDark','344C49'),('Khaki','9C7748'),('Ochre','C5A066'),('OchreDark','775635'),('Leather','493B2E'),('Sole','272B2A'),('Bronze','A4824E'),('Tin','7E8C86'),('Tunic','858275'),('TunicShadow','626258'),('Cream','C3B89D'),('Shorts','4A5149'),('Patch','B39D7A')]:mat(*a)
def make_head(b,child):
 w='Head';skin='SkinLight' if child else 'Skin';scl=1 if child else 1
 # Distinct rounded child's jaw, adult's more angular square jaw and brows.
 rings=[(1.588,0,.014,.040,.05),(1.616,0,.015,.071,.073),(1.651,0,.012,.093,.079),(1.694,0,.005,.112,.094),(1.737,0,0,.117,.097),(1.779,0,-.010,.110,.091),(1.817,0,-.018,.090,.078),(1.850,0,-.020,.046,.044),(1.864,0,-.02,.013,.014)] if child else [(1.585,0,.010,.068,.054),(1.618,0,.010,.089,.075),(1.654,0,.009,.103,.082),(1.694,0,0,.109,.093),(1.735,0,-.003,.110,.091),(1.780,0,-.010,.104,.088),(1.817,0,-.017,.083,.074),(1.850,0,-.02,.046,.045),(1.86,0,-.02,.010,.011)]
 b.loft(rings,24,skin,w)
 for s in (-1,1):
  b.ellipsoid((s*.112,-.004,1.686),(.024,.019,.034),skin,w,14,9);b.ellipsoid((s*.126,.008,1.684),(.009,.006,.019),'SkinShadow',w,12,7)
  x=s*.048;y=.089;z=1.718 if child else 1.720;eyeW=.029 if child else .025;eyeH=.015 if child else .010
  b.ellipsoid((x,y,z),(eyeW,.011,eyeH),'Eye',w,18,9);b.ellipsoid((x,y+.01,z),(.012 if child else .009,.004,.012 if child else .009),'Iris',w,14,8);b.ellipsoid((x,y+.014,z),(.0065 if child else .0045,.0025,.007 if child else .006),'Pupil',w,12,7);b.ellipsoid((x-.004,y+.016,z+.005),(.0025,.0012,.0025),'Glint',w,8,5)
  line(b,[(x-eyeW,y+.003,z+.002),(x-.011,y+.012,z+eyeH),(x+.010,y+.012,z+eyeH),(x+eyeW,y+.003,z+.001)],.0026,'Hair',w)
  line(b,[(x-.027,y+.002,z+.027),(x-.005,y+.013,z+.033),(x+.026,y+.002,z+.027)],.004 if child else .006,'Hair',w)
 b.tube([(0,.09,1.702),(0,.098,1.673),(0,.112,1.666)],[.008,.010,.009],skin,w,12);b.ellipsoid((0,.111,1.664),(.014,.013,.010),skin,w,16,7)
 if child:
  line(b,[(-.028,.082,1.64),(-.013,.089,1.634),(.009,.09,1.634),(.028,.082,1.642)],.003,'Lip',w)
 else:
  # Dark trimmed beard wrapping chin and side jaw; upper lip visible.
  b.loft([(1.577,0,.010,.059,.052),(1.585,0,.010,.073,.059),(1.618,0,.010,.094,.081),(1.646,0,.006,.109,.090)],24,'Hair',w)
  b.tube([(-.035,.092,1.65),(-.015,.097,1.651),(0,.099,1.65),(.015,.097,1.651),(.035,.092,1.65)],[.007,.006,.005,.006,.007],'Hair',w,9)
  line(b,[(-.025,.096,1.642),(0,.10,1.640),(.023,.095,1.641)],.003,'Lip',w)
 # sculpted cap: front hairline remains above eye, no disconnected spikes.
 vs=[];fs=[];N=32
 # Hair shell follows skull radii all the way from nape to crown, avoiding accidental skin bands.
 profile=[(1.64,.106,.092,.004),(1.68,.119,.106,.001),(1.72,.127,.109,-.003),(1.76,.124,.105,-.010),(1.80,.109,.094,-.016),(1.84,.088,.076,-.019),(1.875,.061,.054,-.022),(1.913,.003,.003,-.022)]
 def cap_profile(z):
  for i in range(len(profile)-1):
   a,c=profile[i],profile[i+1]
   if z<=c[0]:
    t=max(0,min(1,(z-a[0])/(c[0]-a[0])));return tuple(a[k]*(1-t)+c[k]*t for k in (1,2,3))
  return profile[-1][1:]
 for j in range(13):
  t=j/12
  for i in range(N):
   a=i*2*pi/N;front=max(0,cos(a));low=1.654+.131*front**1.4;z=low+(1.913-low)*t;rx,ry,cy=cap_profile(z);vs.append((rx*sin(a),cy+ry*cos(a),z))
 for j in range(12):
  for i in range(N):k=(i+1)%N;fs.append((j*N+i,j*N+k,(j+1)*N+k,(j+1)*N+i))
 fs.append(tuple(reversed(range(12*N,13*N))));b.mesh(vs,fs,'Hair',w,True)
 if child:
  # Rounded cap and low sweeping hair ridges, not isolated spikes.
  for i in range(4):
   x=-.075+i*.032
   b.tube([(x-.020,-.026,1.898),(x-.008,.037,1.898),(x+.025,.084,1.861),(x+.039,.096,1.795+.013*i)],[.018,.024,.018,.002],'HairLight' if i==1 else 'Hair',w,12,True,.8)
  for s in (-1,1):
   b.tube([(s*.072,-.02,1.875),(s*.112,-.018,1.809),(s*.128,-.035,1.746)],[.030,.025,.003],'Hair',w,12)
 else:
  # wrapped warm fabric headband, with layered folds around crown rather than helmet.
  b.loft([(1.782,0,-.011,.114,.103),(1.802,0,-.014,.125,.112),(1.831,0,-.018,.123,.107),(1.854,0,-.020,.106,.090)],28,'Ochre',w)
  b.loft([(1.808,0,-.014,.128,.114),(1.816,0,-.014,.129,.114),(1.822,0,-.016,.127,.112)],28,'Khaki',w)
  b.ellipsoid((0,-.019,1.851),(.11,.095,.070),'Ochre',w,24,12)
def hands(b,side,s,child):
 w=side+'Hand';skin='SkinLight' if child else 'Skin';b.ellipsoid((s*.378,.038,1.005),(.035,.023,.053),skin,w,16,8)
 for i in range(4):
  x=s*(.355+.015*i);z=.972-.005*abs(i-1.5);length=.051 if child else .066
  b.tube([(x,.038,z+.012),(x+s*.003,.048,z-length*.45),(x+s*.004,.057,z-length+.007*abs(i-1.5))],[.0085,.0078,.0055],skin,w,8)
 b.tube([(s*.349,.04,1.022),(s*.333,.059,.999),(s*.339,.069,.977)],[.012,.009,.0068],skin,w,8)
def body(b,child):
 cloth='Tunic' if child else 'SlateTeal';shade='TunicShadow' if child else 'SlateDark';leg='Shorts' if child else 'Khaki';skin='SkinLight' if child else 'Skin';b.loft([(.93,0,0,.13,.085),(1.00,0,0,.145,.093),(1.09,0,0,.152,.092),(1.19,0,0,.174,.104),(1.32,0,.005,.195,.111),(1.42,0,.006,.208,.108),(1.48,0,0,.174,.088),(1.51,0,0,.068,.058)],24,cloth,torso_weight)
 b.ellipsoid((0,0,1.515),(.064,.054,.074),skin,{'Neck':.72,'Spine2':.28},16,8)
 b.loft([(.89,0,0,.134,.089),(.95,0,0,.145,.095),(1.,0,0,.144,.094)],20,leg,'Hips')
 if child:
  b.loft([(.89,0,0,.155,.101),(.94,0,0,.157,.102),(.975,0,0,.155,.102)],20,shade,torso_weight)
  # simple cloth collar and patch, no military equipment
  line(b,[(-.067,.069,1.478),(0,.087,1.443),(.067,.069,1.478)],.010,'Cream','Spine2');b.patch([(-.11,.104,1.21),(-.06,.106,1.215),(-.055,.107,1.15),(-.106,.104,1.145)],'Patch','Spine1')
 else:
  # Basin-4 work harness, khaki scarf and rounded practical pouches.
  b.loft([(1.37,0,.0,.14,.12),(1.42,0,0,.133,.117),(1.49,0,0,.096,.085),(1.525,0,0,.075,.069)],24,'Ochre',torso_weight)
  for s in (-1,1):
   b.tube([(s*.12,.085,1.455),(s*.126,.121,1.35),(s*.10,.122,1.18),(s*.09,.117,1.07)],[.027,.025,.024,.022],'Leather',torso_weight,10,True,.38)
   b.ellipsoid((s*.139,-.006,1.02),(.050,.068,.089),'Leather','Hips',14,8)
   b.box((s*.125,.10,1.29),(.047,.019,.047),'Bronze','Spine2')
  b.ellipsoid((0,-.116,1.23),(.135,.068,.18),'SlateDark','Spine1',18,11);b.box((0,-.178,1.26),(.10,.025,.075),'Tin','Spine1')
  b.loft([(1.045,0,0,.151,.103),(1.08,0,0,.152,.103),(1.10,0,0,.144,.095)],24,'Leather','Hips');b.box((0,.106,1.068),(.058,.025,.043),'Bronze','Hips')
 for side,s in [('Left',-1),('Right',1)]:
  armw=limb_weight(side,'arm');legw=limb_weight(side,'leg')
  b.ellipsoid((s*.19,0,1.433),(.075,.075,.075),cloth,{side+'Shoulder':.55,side+'Arm':.45},14,8)
  b.tube([(s*.172,0,1.46),(s*.243,.004,1.40),(s*.292,.011,1.31),(s*.313,.016,1.255)],[.058,.068,.055,.046],cloth,armw,14)
  b.tube([(s*.313,.016,1.266),(s*.334,.021,1.211),(s*.357,.028,1.133),(s*.375,.033,1.062)],[.045,.043,.035,.027],skin if child else cloth,armw,14)
  if not child:
   b.tube([(s*.349,.024,1.17),(s*.365,.031,1.12),(s*.373,.033,1.076)],[.042,.041,.032],'Leather',armw,12)
  hands(b,side,s,child)
  b.tube([(s*.105,0,.985),(s*.111,0,.85),(s*.117,0,.68),(s*.118,0,.54)],[.075,.086,.071,.053],leg,legw,14)
  if child:
   b.tube([(s*.118,0,.55),(s*.119,0,.42),(s*.121,0,.24),(s*.122,0,.14)],[.046,.049,.037,.028],skin,legw,14)
  else:
   b.tube([(s*.118,0,.55),(s*.119,0,.42),(s*.121,0,.24),(s*.122,0,.16)],[.057,.065,.052,.048],leg,legw,14)
  b.tube([(s*.122,0,.25 if not child else .19),(s*.122,0,.13),(s*.122,.015,.07)],[.053,.058,.059],'Leather',legw,14)
  b.ellipsoid((s*.124,.057,.060),(.067,.127,.060),'Leather',side+'Foot',20,10);b.ellipsoid((s*.124,.06,.018),(.071,.133,.018),'Sole',side+'Foot',20,8)
  if not child:
   b.ellipsoid((s*.119,.058,.56),(.049,.014,.068),'SlateDark',side+'Leg',12,8)
def ptransform(p,child):
 x,y,z=p
 if not child:return (.91*x,.91*y,.902*z)
 # child: larger head proportional to shorter torso and shorter limbs. Piecewise continuous z.
 knots=[(0,0),(.55,.31),(.95,.55),(1.48,.86),(1.58,.91),(1.93,1.20)];lo,hi=knots[0],knots[1]
 for i in range(len(knots)-1):
  lo,hi=knots[i],knots[i+1]
  if z<=hi[0]:break
 zz=lo[1]+(z-lo[0])*(hi[1]-lo[1])/(hi[0]-lo[0]);f=.70+.13*max(0,min(1,(z-1.46)/.14));return (x*f,y*f,zz)
actors={}
def create(name,child):
 b=B();body(b,child);make_head(b,child);c=coll(name+'_Authoring');sk=[(n,ptransform(h,child),ptransform(t,child),pa) for n,h,t,pa in actor_skeleton()];armd=bpy.data.armatures.new(name+'_RigData');rig=bpy.data.objects.new(name+'_Rig',armd);c.objects.link(rig);bpy.context.view_layer.objects.active=rig;rig.select_set(True);bpy.ops.object.mode_set(mode='EDIT')
 for n,h,t,p in sk:
  eb=armd.edit_bones.new(n);eb.head=h;eb.tail=t
  if p:eb.parent=armd.edit_bones[p]
 bpy.ops.object.mode_set(mode='OBJECT');rig.select_set(False);rig.show_in_front=True
 md=bpy.data.meshes.new(name+'_Mesh');md.from_pydata([ptransform(v,child) for v in b.v],[],b.f);md.update();used=list(dict.fromkeys(b.m))
 for m in used:md.materials.append(materials[m])
 for po,m,s in zip(md.polygons,b.m,b.s):po.material_index=used.index(m);po.use_smooth=s
 ob=bpy.data.objects.new(name+'_Skinned',md);c.objects.link(ob)
 for n,*_ in sk:ob.vertex_groups.new(name=n)
 for i,ww in enumerate(b.w):
  for n,w in ww.items():ob.vertex_groups[n].add([i],w,'REPLACE')
 mo=ob.modifiers.new('HumanoidSkin','ARMATURE');mo.object=rig;ob.parent=rig;ob['asset_id']='CHAR.'+name.upper()+'@v001';ob['origin']='feet at ground zero; glTF faces -Z';md.calc_loop_triangles();actors[name]={'collection':c,'rig':rig,'skin':ob,'skeleton':sk,'input_vertices':len(b.v),'triangles':len(md.loop_triangles),'materials':len(used)}
create('TaroVance',False);create('GliderChild',True)
# Two independently keyed in-place clips (24 fps export). Target local rotation from desired armature-space direction.
def pose_zero(arm):
 for pb in arm.pose.bones:pb.rotation_mode='QUATERNION';pb.rotation_quaternion=(1,0,0,0);pb.location=(0,0,0);pb.scale=(1,1,1)
def aim(rig,name,direction):
 # current parent transform, rest bone relative to parent. Rotate rest longitudinal axis to desired direction.
 pb=rig.pose.bones[name];base=pb.parent.matrix.to_3x3() @ pb.parent.bone.matrix_local.to_3x3().inverted() @ pb.bone.matrix_local.to_3x3() if pb.parent else pb.bone.matrix_local.to_3x3();d=base.inverted()@Vector(direction);pb.rotation_quaternion=Vector((0,1,0)).rotation_difference(d.normalized());bpy.context.view_layer.update()
def set_pose(rig,kind,k):
 pose_zero(rig);t=k*pi/2
 if kind=='Idle':
  rig.pose.bones['Spine1'].rotation_quaternion=Quaternion((1,0,0),math.radians(1.5*sin(t)));rig.pose.bones['Head'].rotation_quaternion=Quaternion((0,0,1),math.radians(2*sin(t)))
 else:
  # shoulder stays at bind position; upper arm abducts, forearm raises hand into friendly wave.
  u=[0,.8,1,1,.8,0][k];swing=[0,-.12,.15,-.15,.12,0][k]
  if u:
   a=rig.pose.bones['RightArm'];rest=(a.bone.tail_local-a.bone.head_local).normalized();goal=Vector((.90,.12,.10)).normalized();aim(rig,'RightArm',rest.lerp(goal,u));b=rig.pose.bones['RightForeArm'];rest=(b.bone.tail_local-b.bone.head_local).normalized();goal=Vector((.10,.12+swing,.96)).normalized();aim(rig,'RightForeArm',rest.lerp(goal,u));rig.pose.bones['RightHand'].rotation_quaternion=Quaternion((0,0,1),swing)
 bpy.context.view_layer.update()
bpy.context.scene.render.fps=24
for n,a in actors.items():
 r=a['rig'];r.animation_data_create()
 for kind,frames in [('Idle',[1,16,31,46,61]),('Wave',[1,13,25,37,49,61])]:
  act=bpy.data.actions.new(n+'_'+kind);r.animation_data.action=act
  for k,f in enumerate(frames):
   set_pose(r,kind,k)
   for pb in r.pose.bones:pb.keyframe_insert(data_path='rotation_quaternion',frame=f,group=pb.name)
  r.animation_data.action=None;tr=r.animation_data.nla_tracks.new();tr.name=kind;tr.strips.new(kind,1,act);tr.mute=True
 pose_zero(r)
def evaluated_positions(o):
 deps=bpy.context.evaluated_depsgraph_get();eo=o.evaluated_get(deps);me=eo.to_mesh();v=[tuple(x.co) for x in me.vertices];eo.to_mesh_clear();return v
qa={}
for n,a in actors.items():
 r,o=a['rig'],a['skin'];pose_zero(r);bpy.context.view_layer.update();raw=[tuple(v.co) for v in o.data.vertices];bind=evaluated_positions(o);be=max((Vector(x)-Vector(y)).length for x,y in zip(raw,bind));ws=[sum(g.weight for g in v.groups) for v in o.data.vertices];set_pose(r,'Wave',2);posed=evaluated_positions(o);hand_height=r.pose.bones['RightHand'].head.z;shoulder_height=r.pose.bones['RightArm'].head.z;disp=[(Vector(x)-Vector(y)).length for x,y in zip(bind,posed)];set_pose(r,'Idle',1);idle=evaluated_positions(o);idlem=max((Vector(x)-Vector(y)).length for x,y in zip(bind,idle));pose_zero(r);bpy.context.view_layer.update();back=evaluated_positions(o);ret=max((Vector(x)-Vector(y)).length for x,y in zip(bind,back));q={'vertices':len(ws),'fully_weighted':all(abs(x-1)<1e-5 for x in ws),'max_weight_error':max(abs(x-1) for x in ws),'bind_max_m':be,'wave_max_displacement_m':max(disp),'wave_moved_vertices':sum(x>.005 for x in disp),'wave_hand_above_shoulder_m':hand_height-shoulder_height,'idle_max_displacement_m':idlem,'return_error_m':ret,'finite_pose':all(math.isfinite(x) for v in posed for x in v),'bone_count':len(a['skeleton'])};qa[n]=q;assert q['fully_weighted'] and q['finite_pose'] and be<1e-5 and ret<1e-5 and q['wave_hand_above_shoulder_m']>.05 and idlem>.001,(n,q)
 bpy.ops.object.select_all(action='DESELECT');r.select_set(True);o.select_set(True)
 for tr in r.animation_data.nla_tracks:tr.mute=False
 bpy.ops.export_scene.gltf(filepath=os.path.join(P,n+'_base_v001.glb'),export_format='GLB',use_selection=True,export_extras=True,export_yup=True,export_apply=False,export_animations=True,export_animation_mode='NLA_TRACKS',export_force_sampling=True)
 for tr in r.animation_data.nla_tracks:tr.mute=True
 pose_zero(r);bpy.context.view_layer.update()
manifest={'schema':'story-cast-base-v001','coordinate':'Blender Z-up, +Y forward; glTF Y-up, -Z forward; meters','status':'original proposed replacements, not integrated; no game repo changes','reference':'S02_1 portrait; Development Bible v3 recommends adult Taro Basin-4 crew 172cm, separate child for final paper glider; legacy docs/manifest.json Taro 1.9605m, 20,166 triangles, tools/wayfinder.py Taro khaki/teal, original static earlier cast. docs/VANGUARD.md recommends standing named humanoid, in-place clips. Individual build/parts/Taro.glb was not tracked/accessible; inspected source and manifest, not its binary.','characters':{}}
for n,a in actors.items():
 me=a['skin'].data;bounds=[[round(min(v.co[i] for v in me.vertices),4),round(max(v.co[i] for v in me.vertices),4)] for i in range(3)];manifest['characters'][n]={'asset_id':'CHAR.'+n.upper()+'@v001','file':n+'_base_v001.glb','rig':a['rig'].name,'bones':len(a['skeleton']),'vertices':a['input_vertices'],'triangles':a['triangles'],'materials':a['materials'],'bounds_xyz_m_blender':bounds,'collision_proxy_proposed':{'height_m':round(bounds[2][1]-bounds[2][0],3),'radius_m':.23 if n=='TaroVance' else .16,'note':'standing body capsule excludes moving arms; no collider or gameplay engine code'},'animations':['Idle','Wave'],'validation':qa[n],'role':'adult Basin-4 worker and family anchor' if n=='TaroVance' else 'distinct child; returns paper-glider motif in epilogue; noncombatant','joints':[{'name':j,'head':h,'tail':t,'parent':p} for j,h,t,p in a['skeleton']]}
open(os.path.join(P,'cast_manifest.json'),'w').write(json.dumps(manifest,indent=2));open(os.path.join(P,'deformation_qa.json'),'w').write(json.dumps(qa,indent=2))
sc=bpy.context.scene;sc.unit_settings.system='METRIC';sc.render.fps=24;sc.render.engine='CYCLES';sc.cycles.samples=28;sc.cycles.use_denoising=False;sc.cycles.max_bounces=3;sc.render.threads_mode='FIXED';sc.render.threads=4;sc.render.resolution_x=420;sc.render.resolution_y=600;sc.render.resolution_percentage=100;sc.render.image_settings.file_format='PNG';sc.view_settings.view_transform='AgX';sc.world.color=(.25,.25,.25)
studio=coll('StudioRenderOnly')
def lamp(n,loc,power,size,target,color):
 d=bpy.data.lights.new(n,'AREA');d.energy=power;d.shape='DISK';d.size=size;d.color=color;o=bpy.data.objects.new(n,d);studio.objects.link(o);o.location=loc;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
def cam(loc,tgt,size):
 d=bpy.data.cameras.new('Inspection');o=bpy.data.objects.new('Inspection',d);studio.objects.link(o);o.location=loc;o.rotation_euler=(Vector(tgt)-o.location).to_track_quat('-Z','Y').to_euler();d.type='ORTHO';d.ortho_scale=size;sc.camera=o
for i,(n,a) in enumerate(actors.items()):a['rig'].location.x=i*1.3
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(P,'Taro_GliderChild_Base_v001.blend'))
for n,a in actors.items():
 for k,ac in actors.items():ac['collection'].hide_render=k!=n
 a['rig'].location.x=0;bpy.context.view_layer.update();h=manifest['characters'][n]['bounds_xyz_m_blender'][2][1]
 for view,ang,close,wave in [('front',0,False,False),('side',90,False,False),('back',180,False,False),('face',12,True,False),('wave',-20,False,True)]:
  for o in list(studio.objects):bpy.data.objects.remove(o,do_unlink=True)
  pose_zero(a['rig']);
  if wave:set_pose(a['rig'],'Wave',2)
  target=Vector((0,0,h*(.88 if close else .50)));direction=Vector((sin(math.radians(ang)),cos(math.radians(ang)),.03));side=direction.cross(Vector((0,0,1))).normalized();cam(target+direction*4,target,h*(.37 if close else 1.13));lamp('Key',target+direction*2.7+side*1.4+Vector((0,0,1.6)),260,2.4,target,(1,.86,.78));lamp('Fill',target+direction*2-side*1.6+Vector((0,0,.7)),115,2,target,(.72,.86,1));lamp('Rim',target-direction*2+Vector((0,0,1.1)),160,2,target,(.86,.89,1));sc.render.filepath=os.path.join(P,n+'_'+view+'.png');bpy.ops.render.render(write_still=True)
print('COMPLETE',qa)
