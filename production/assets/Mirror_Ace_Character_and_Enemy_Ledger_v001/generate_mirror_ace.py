"""Original Mirror Ace proposed pilot visual: original authored geometry with reusable humanoid rig framework.
No paid sources, no imported models. Blender Z-up, character forward +Y (glTF -Z).
"""
import bpy, os, json, math, random
from mathutils import Vector, Matrix, Quaternion
from math import cos,sin,pi
P=os.path.dirname(os.path.abspath(__file__))
random.seed(207)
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
def hand(b,side,s,alien=False):
 skin='Alien_Skin' if alien else 'Leather'; shade='Alien_Shade' if alien else 'LeatherShade'
 w=side+'Hand'
 # tapered palms and unmistakable four separate fingers
 b.ellipsoid((s*.383,.040,1.01),(.037,.024,.061),skin,w,16,9,rot=(.1,s*-.14,0))
 count=3 if alien else 4
 for i in range(count):
  x=s*(.365+.015*i);z=.964-.006*abs(i-(count-1)/2);length=.070+(.012 if alien else 0)-.011*abs(i-(count-1)/2)
  b.tube([(x,.043,z+.013),(x+s*.003,.053,z-length*.45),(x+s*.004,.061,z-length)], [.0087,.0080,.0058],skin,w,8)
 b.tube([(s*.356,.04,1.023),(s*.342,.065,.995),(s*.347,.077,.971)],[.012,.0097,.007],skin,w,8)
 if not alien:
  b.ellipsoid((s*.384,.061,1.014),(.026,.006,.038),'LeatherShade',w,12,7)
  b.ellipsoid((s*.376,.034,1.069),(.041,.034,.020),'LeatherShade',w,14,6)

for name,h,metal,em in [
 ('InkSuit','20252E',0,0),('Obsidian','373642',.11,0),('Garnet','563A4B',0,0),
 ('BronzeGold','AC9165',.22,0),('PaleMetal','D4CDB8',.25,0),('Glove','343B3F',0,0),
 ('Visor','253942',.3,0),('LensGlint','88B4AA',.15,.035),('CapeInterior','744452',0,0),('CapeExterior','352C39',0,0),
 ('Leather','343B3F',0,0),('LeatherShade','20252E',0,0)
]:mat(name,h,.77,metal,em)
def mirror_head(b):
 w='Head'
 b.loft([(1.57,0,.01,.052,.047),(1.61,0,.01,.076,.067),(1.66,0,.006,.102,.089),(1.72,0,0,.119,.110),(1.79,0,-.007,.117,.102),(1.84,0,-.015,.087,.081),(1.875,0,-.019,.039,.037)],12,'Obsidian',w,False)
 # restrained single dark reflective visor, angular brow and cheek plates; no generic scars
 b.patch([(-.104,.083,1.749),(0,.122,1.764),(.104,.083,1.749),(.078,.111,1.701),(0,.130,1.687),(-.078,.111,1.701)],'Visor',w,.012)
 for s in (-1,1):
  b.patch([(s*.106,.067,1.765),(s*.067,.105,1.739),(0,.132,1.762),(s*.032,.124,1.779),(s*.094,.066,1.807)],'PaleMetal',w,.009)
  b.patch([(s*.109,.071,1.706),(s*.066,.116,1.687),(s*.043,.108,1.625),(s*.086,.048,1.658)],'Garnet',w,.014)
  b.patch([(s*.075,.126,1.729),(s*.016,.138,1.72),(s*.028,.139,1.715),(s*.075,.131,1.721)],'LensGlint',w,.003)
  b.patch([(s*.099,-.038,1.775),(s*.115,-.036,1.846),(s*.095,-.045,1.925),(s*.057,-.031,1.839)],'BronzeGold',w,.019)
  b.ellipsoid((s*.118,-.004,1.705),(.015,.039,.047),'Obsidian',w,10,7,smooth=False)
 b.patch([(-.042,.107,1.644),(0,.127,1.655),(.042,.107,1.644),(.028,.09,1.615),(-.028,.09,1.615)],'PaleMetal',w,.009)
 b.patch([(-.022,.089,1.817),(0,.097,1.861),(.022,.089,1.817),(0,.115,1.79)],'BronzeGold',w,.008)
def mirror_body(b):
 W=torso_weight
 b.loft([(.91,0,0,.157,.095),(.99,0,0,.17,.102),(1.075,0,0,.149,.085),(1.2,0,0,.166,.098),(1.34,0,0,.197,.101),(1.43,0,0,.207,.092),(1.48,0,0,.13,.065)],16,'InkSuit',W,False)
 b.loft([(1.43,0,0,.119,.07),(1.505,0,0,.069,.057),(1.57,0,0,.054,.049)],12,'Obsidian','Neck',False)
 b.loft([(.947,0,0,.171,.106),(1.005,0,0,.172,.108)],16,'Obsidian','Hips',False)
 for s in (-1,1):
  b.patch([(s*.01,.12,1.42),(s*.18,.087,1.403),(s*.142,.106,1.257),(s*.04,.115,1.22)],'Obsidian','Spine2',.02)
  b.patch([(s*.01,.137,1.42),(s*.17,.108,1.403),(s*.089,.132,1.34),(0,.137,1.31)],'BronzeGold','Spine2',.007)
  b.patch([(s*.018,.133,1.33),(s*.082,.127,1.335),(s*.133,.112,1.284),(s*.039,.132,1.235)],'Garnet','Spine2',.011)
  b.patch([(s*.016,.107,1.18),(s*.126,.09,1.19),(s*.114,.10,1.13),(s*.019,.115,1.105)],'PaleMetal','Spine1',.011)
  # Coat tails mounted at hips, no cape cloth simulation; moving hips with clear arm clearance
  b.patch([(s*.07,-.095,1.36),(s*.185,-.095,1.39),(s*.216,-.115,1.06),(s*.265,-.185,.72),(s*.176,-.21,.62),(s*.075,-.135,.96)],'CapeExterior','Spine1',.023)
  b.patch([(s*.081,-.079,1.35),(s*.175,-.078,1.37),(s*.205,-.097,1.06),(s*.254,-.168,.73),(s*.179,-.193,.65),(s*.084,-.118,.97)],'CapeInterior','Spine1',.006)
  side='Left' if s<0 else 'Right'; aW=limb_weight(side,'arm');lW=limb_weight(side,'leg')
  b.tube([(s*.21,0,1.445),(s*.25,0,1.38),(s*.315,.015,1.26)],[.065,.07,.052],'InkSuit',aW,12,False,.9)
  b.patch([(s*.159,.018,1.47),(s*.235,.03,1.523),(s*.303,.025,1.46),(s*.284,.05,1.38),(s*.21,.07,1.405)],'Obsidian',side+'Arm',.06)
  b.patch([(s*.175,.058,1.469),(s*.235,.071,1.508),(s*.286,.057,1.459),(s*.275,.081,1.421),(s*.214,.091,1.43)],'BronzeGold',side+'Arm',.013)
  b.tube([(s*.315,.015,1.255),(s*.341,.026,1.18),(s*.375,.035,1.063)],[.05,.054,.034],'InkSuit',aW,12,False,.9)
  b.patch([(s*.299,.073,1.229),(s*.344,.08,1.219),(s*.383,.072,1.086),(s*.347,.078,1.078)],'Obsidian',side+'ForeArm',.013)
  b.patch([(s*.31,.082,1.22),(s*.344,.09,1.208),(s*.37,.08,1.11),(s*.351,.088,1.09)],'PaleMetal',side+'ForeArm',.007)
  hand(b,side,s)
  b.tube([(s*.105,0,.97),(s*.113,0,.785),(s*.118,0,.53)],[.084,.077,.054],'InkSuit',lW,12,False,.9)
  b.patch([(s*.046,.082,.928),(s*.17,.064,.925),(s*.17,.077,.735),(s*.112,.094,.667),(s*.053,.079,.753)],'Garnet',side+'UpLeg',.015)
  b.patch([(s*.05,.091,.916),(s*.164,.078,.916),(s*.153,.095,.807),(s*.108,.11,.78)],'Obsidian',side+'UpLeg',.01)
  b.ellipsoid((s*.118,.039,.53),(.063,.046,.072),'PaleMetal',side+'Leg',10,6)
  b.tube([(s*.118,0,.52),(s*.122,0,.34),(s*.122,0,.15)],[.058,.062,.045],'InkSuit',lW,12,False,.9)
  b.patch([(s*.073,.057,.49),(s*.165,.057,.49),(s*.16,.056,.177),(s*.089,.056,.177)],'Obsidian',side+'Leg',.016)
  b.patch([(s*.096,.069,.47),(s*.144,.069,.47),(s*.132,.07,.203),(s*.109,.07,.203)],'BronzeGold',side+'Leg',.008)
  b.loft([(.012,s*.122,.055,.066,.125),(.05,s*.122,.055,.067,.126),(.10,s*.122,.025,.058,.094),(.17,s*.122,0,.052,.058)],12,'Obsidian',side+'Foot',False)
  b.patch([(s*.077,.12,.092),(s*.167,.12,.092),(s*.155,.16,.056),(s*.089,.16,.056)],'PaleMetal',side+'Foot',.008)
 b.patch([(-.042,.132,1.02),(0,.142,1.047),(.042,.132,1.02),(0,.142,.986)],'BronzeGold','Hips',.009)
 b.patch([(-.03,-.101,1.42),(0,-.13,1.445),(.03,-.101,1.42),(0,-.13,1.36)],'PaleMetal','Spine2',.012)
actors={}
def create_actor(name,build_body,build_head,alien=False):
 collection=coll(name+'_Authoring');b=B()
 build_body(b);build_head(b)
 skeleton=actor_skeleton(alien)
 armdata=bpy.data.armatures.new(name+'_HumanoidRig');arm=bpy.data.objects.new(name+'_Rig',armdata);collection.objects.link(arm)
 bpy.context.view_layer.objects.active=arm;arm.select_set(True);bpy.ops.object.mode_set(mode='EDIT')
 for n,head,tail,parent in skeleton:
  eb=armdata.edit_bones.new(n);eb.head=head;eb.tail=tail
  if parent:eb.parent=armdata.edit_bones[parent]
 bpy.ops.object.mode_set(mode='OBJECT');arm.select_set(False);arm.show_in_front=True
 meshdata=bpy.data.meshes.new(name+'_SkinMesh');meshdata.from_pydata(b.v,[],b.f);meshdata.update()
 used=list(dict.fromkeys(b.m))
 for m in used:meshdata.materials.append(materials[m])
 for poly,m,s in zip(meshdata.polygons,b.m,b.s):poly.material_index=used.index(m);poly.use_smooth=s
 obj=bpy.data.objects.new(name+'_Skinned',meshdata);collection.objects.link(obj)
 for bone,_,_,_ in skeleton:obj.vertex_groups.new(name=bone)
 for i,weights in enumerate(b.w):
  for gn,val in weights.items():obj.vertex_groups[gn].add([i],val,'REPLACE')
 modifier=obj.modifiers.new('HumanoidSkin','ARMATURE');modifier.object=arm;obj.parent=arm
 obj['asset_id']='CHAR.'+name.upper()+'@v001';obj['origin']='feet on ground at 0; glTF faces -Z';arm['rig']='Custom labelled humanoid compatible candidate; not stock Vanguard'
 meshdata.calc_loop_triangles()
 actors[name]={'collection':collection,'rig':arm,'skin':obj,'skeleton':skeleton,'input_vertices':len(b.v),'triangles':len(meshdata.loop_triangles),'materials':len(used)}
 return arm,obj
# build actual meshes
create_actor('MirrorAce',mirror_body,mirror_head)
# two short original keyframed in-place pose clips on each independent rig.
def pose_zero(arm):
 for pb in arm.pose.bones:pb.rotation_mode='XYZ';pb.rotation_euler=(0,0,0);pb.location=(0,0,0);pb.scale=(1,1,1)
def action(name,actor,kind):
 rig=actor['rig'];rig.animation_data_create()
 act=bpy.data.actions.new(name+'_'+kind);rig.animation_data.action=act
 for k,frame in enumerate([1,13,25,37,49]):
  pose_zero(rig);t=k*pi/2
  if kind=='Idle':
   rig.pose.bones['Spine1'].rotation_euler=(math.radians(1.5*sin(t)),0,math.radians(.8*sin(t)))
   rig.pose.bones['Head'].rotation_euler=(math.radians(1.3*sin(t)),math.radians(1.1*sin(t)),math.radians(2*sin(t)))
  else:
   u=sin(k*pi/4)
   # forearm bends toward chest around local X/roll; keep elbow within human motion. 
   side='Right' if name=='MirrorAce' else 'Left'; sign=1 if side=='Right' else -1
   rig.pose.bones[side+'Arm'].rotation_euler=(math.radians(10*u),0,math.radians(sign*18*u))
   rig.pose.bones[side+'ForeArm'].rotation_euler=(math.radians(-42*u),0,math.radians(sign*6*u))
   rig.pose.bones[side+'Hand'].rotation_euler=(math.radians(-6*u),math.radians(5*u),0)
   rig.pose.bones['Head'].rotation_euler=(math.radians(-4*u),0,math.radians(sign*4*u))
  for pb in rig.pose.bones:pb.keyframe_insert(data_path='rotation_euler',frame=frame,group=pb.name)
 return act
for n,a in actors.items():
 rig=a['rig'];acts=[]
 for kind in ('Idle',):
  ac=action(n,a,kind);ac.name=n+'_'+kind;acts.append(ac)
 rig.animation_data.action=None;pose_zero(rig);a['actions']=acts
 for kind,ac in zip(('Idle',),acts):
  tr=rig.animation_data.nla_tracks.new();tr.name=kind;st=tr.strips.new(kind,1,ac);tr.mute=True
# validate weighted bind meshes, deform pose, return pose.
def evaluated_positions(o):
 deps=bpy.context.evaluated_depsgraph_get();me=o.evaluated_get(deps).to_mesh();v=[tuple(x.co) for x in me.vertices];o.evaluated_get(deps).to_mesh_clear();return v
qa={}
for n,a in actors.items():
 rig,o=a['rig'],a['skin'];pose_zero(rig);bpy.context.view_layer.update()
 bind=evaluated_positions(o);raw=[tuple(v.co) for v in o.data.vertices]
 max_bind=max(Vector(v1).distance if False else (Vector(v1)-Vector(v2)).length for v1,v2 in zip(bind,raw))
 # exercise moving upper limb and head with controlled pose angles
 chosen='Right' if n=='MirrorAce' else 'Left'
 rig.pose.bones[chosen+'Arm'].rotation_euler.x=math.radians(20)
 rig.pose.bones[chosen+'ForeArm'].rotation_euler.x=math.radians(-52)
 rig.pose.bones['Head'].rotation_euler.z=math.radians(15)
 bpy.context.view_layer.update()
 pose=evaluated_positions(o)
 moved=[(Vector(x)-Vector(y)).length for x,y in zip(bind,pose)]
 weights=[sum(g.weight for g in v.groups) for v in o.data.vertices]
 pose_zero(rig);bpy.context.view_layer.update()
 back=evaluated_positions(o)
 return_err=max((Vector(x)-Vector(y)).length for x,y in zip(bind,back))
 qa[n]={'vertex_weight_count':len(weights),'fully_weighted':all(abs(v-1)<1e-5 for v in weights),'max_weight_sum_error':max(abs(v-1) for v in weights),'bind_deformation_max_m':max_bind,'pose_displaced_vertices':sum(x>.005 for x in moved),'max_pose_displacement_m':max(moved),'rest_return_max_error_m':return_err,'finite_pose':all(math.isfinite(c) for vv in pose for c in vv),'bone_count':len(a['skeleton']),'status':'static weight and sampled deformation only; runtime retarget/action/contact tests pending'}
 assert qa[n]['fully_weighted'] and qa[n]['finite_pose'] and max_bind<1e-5 and return_err<1e-5 and max(moved)>.025,(n,qa[n])
# export independently via the original rig, preserve labelled parts and muted track clips
def use_actor(n):
 for key,a in actors.items():
  a['collection'].hide_render=key!=n
def export(n):
 a=actors[n];rig=a['rig'];o=a['skin']
 bpy.ops.object.select_all(action='DESELECT');rig.select_set(True);o.select_set(True)
 # unmute tracks for exporter; separate NLA tracks names mapped to individual animations
 for tr in rig.animation_data.nla_tracks:tr.mute=False
 bpy.ops.export_scene.gltf(filepath=os.path.join(P,n+'_base_v001.glb'),export_format='GLB',use_selection=True,export_extras=True,export_yup=True,export_apply=False,export_animations=True,export_animation_mode='NLA_TRACKS',export_force_sampling=True,export_anim_slide_to_zero=True)
 for tr in rig.animation_data.nla_tracks:tr.mute=True
 pose_zero(rig);bpy.context.view_layer.update()
for n in actors:export(n)
# scene manifest
manifest={'schema':1,'coordinate':'Blender +Z up / +Y forward; exported glTF +Y up / −Z forward; meters','source_art':['S02_4 (Mirror Ace rival pilot caption)'],'repo_reference':'docs/VANGUARD.md, docs/manifest.json, tools/wayfinder.py @ cb443892f4c947bdf0bbefca613dbf1e9610ee4e, read-only','rig_note':'Custom labelled humanoid, not stock 59-bone Vanguard; Blender GLB exports one custom idle clip. Full retargeting not validated; separate finger articulation/cloth dynamics pending. Mirror Ace is a proposed pilot visual, not a separate implemented enemy.','characters':{}}
for n,a in actors.items():
 me=a['skin'].data; bounds=[[round(min(v.co[i] for v in me.vertices),4),round(max(v.co[i] for v in me.vertices),4)] for i in range(3)]
 manifest['characters'][n]={'asset_id':'CHAR.'+n.upper()+'@v001','file':n+'_base_v001.glb','mesh':a['skin'].name,'rig':a['rig'].name,'bone_count':len(a['skeleton']),'vertex_count':a['input_vertices'],'triangles':a['triangles'],'material_count':a['materials'],'bounds_xyz_m_blender':bounds,'joints':[{'name':j,'head':list(h),'tail':list(t),'parent':p} for j,h,t,p in a['skeleton']],'animations':['Idle'],'validation':qa[n],'role':'Proposed Mirror Ace humanoid pilot per S02_4, possible M05/M16 generic Ace portrait; association not established in code','status':'base asset generated and pose tested; further art fidelity, runtime integration and Android playtest pending'}
open(os.path.join(P,'character_manifest.json'),'w').write(json.dumps(manifest,indent=2));open(os.path.join(P,'character_deformation_qa.json'),'w').write(json.dumps(qa,indent=2))
# studio lighting, actual render turnarounds. No camera, lights, or ground in exported GLBs.
lights=coll('StudioRenderOnly')
def light(n,loc,color,energy,size,target):
 d=bpy.data.lights.new(n,'AREA');o=bpy.data.objects.new(n,d);lights.objects.link(o);o.location=loc;d.color=color;d.energy=energy;d.shape='DISK';d.size=size;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler();return o
def camera(n,loc,target,ortho):
 d=bpy.data.cameras.new(n);o=bpy.data.objects.new(n,d);lights.objects.link(o);o.location=loc;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler();d.type='ORTHO';d.ortho_scale=ortho;return o
sc=bpy.context.scene;sc.unit_settings.system='METRIC';sc.render.engine='CYCLES';sc.cycles.samples=12;sc.cycles.use_denoising=False;sc.cycles.max_bounces=3;sc.cycles.diffuse_bounces=2;sc.cycles.glossy_bounces=1;sc.render.resolution_x=560;sc.render.resolution_y=760;sc.render.resolution_percentage=100;sc.render.image_settings.file_format='PNG';sc.render.film_transparent=False;sc.render.fps=24
sc.view_settings.view_transform='AgX';sc.view_settings.look='AgX - Medium High Contrast'
world=bpy.data.worlds.new('StudioWarmGray');sc.world=world;world.use_nodes=True;world.node_tree.nodes['Background'].inputs['Color'].default_value=(.18,.21,.23,1);world.node_tree.nodes['Background'].inputs['Strength'].default_value=.55
use_actor('MirrorAce');sc.camera=camera('Front',(0,5,1.04),(0,0,.97),2.13)
light('SoftKey',(-2,3,3.6),(1,.84,.70),260,3,(0,0,1.2));light('Fill',(2,3,2.5),(.69,.86,1),130,2.3,(0,0,1.2));light('Rim',(0,-2,3),(.87,.90,1),220,2.5,(0,0,1.2))
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(P,'Mirror_Ace_Character_Base.blend'))
for n,a in actors.items():
 if os.environ.get('RENDER_ACTORS') and n not in os.environ['RENDER_ACTORS'].split(','):continue
 use_actor(n)
 views=[('front',(0,5,1.03),(0,0,.965),2.13),('side',(5,0,1.03),(0,0,.965),2.13),('back',(0,-5,1.03),(0,0,.965),2.13),('face',(1.32,4.9,1.79),(0,.015,1.70),.64)]
 for v,loc,target,sz in views:
  # camera relative key lights so view stays readable
  for ob in list(lights.objects):bpy.data.objects.remove(ob,do_unlink=True)
  sc.camera=camera(n+'_'+v,loc,target,sz)
  direction=(Vector(loc)-Vector(target)).normalized();tgt=Vector(target);side=direction.cross(Vector((0,0,1))).normalized()
  light('Key',tgt+direction*2.7+side*1.5+Vector((0,0,1.65)),(1,.86,.75),260,2.5,tgt)
  light('Fill',tgt+direction*2.4-side*1.8+Vector((0,0,.95)),(.72,.86,1),130,2.4,tgt)
  light('Rim',tgt-direction*2+Vector((0,0,1.5)),(.80,.91,1),210,2.2,tgt)
  sc.render.filepath=os.path.join(P,n+'_'+v+'.png');bpy.ops.render.render(write_still=True)
print('CHARACTER BASE COMPLETE',[(n,a['triangles'],a['input_vertices'],len(a['skeleton'])) for n,a in actors.items()])
