"""Shattered Orbit: original proposed M18 Harmonic Sovereign character base.
No external models, weapons, gameplay code or animation claims beyond tested gesture."""
import bpy, math, json, sys
from pathlib import Path
from mathutils import Vector, Quaternion
O=Path(__file__).resolve().parent
TAU=2*math.pi
bpy.ops.wm.read_factory_settings(use_empty=True)
s=bpy.context.scene;s.name="Harmonic_Sovereign";s.unit_settings.system="METRIC";s.unit_settings.scale_length=1
MATS={}
palette={"DeepIndigo":((.027,.054,.084),.90,0,0),"InkCloth":((.018,.028,.046),.93,0,0),"TealCloth":((.035,.153,.175),.90,0,0),"TealStone":((.099,.256,.255),.75,.18,0),"Slate":((.105,.143,.175),.78,.18,0),"Bronze":((.31,.19,.097),.67,.48,0),"GoldTrim":((.55,.35,.142),.65,.49,0),"Ivory":((.64,.76,.66),.86,.04,0),"IvoryShadow":((.23,.36,.34),.86,.05,0),"SkinJade":((.18,.34,.34),.87,.02,0),"Ink":((.025,.063,.078),.9,0,0),"VoiceLight":((.08,.68,.64),.58,.12,.55),"PaleVoice":((.47,.93,.78),.55,.05,.34),"AmberRune":((.80,.49,.13),.63,.15,.16)}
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
  ob["source_asset_id"]="CHAR.GUARDIAN.HARMONIC_SOVEREIGN@v001";ob["geometry_role"]=name
  return ob

# A gracious upright, long dress, narrow shoulders and distinct ancient-guardian proportions.
# Role map shares boss pivot concepts only. This is not a drop-in animation replacement.
bone_def=[]
def bn(n,h,t,p=None):bone_def.append((n,h,t,p))
bn("Root",(0,0,0),(0,0,.25))
bn("Hips",(0,0,2.15),(0,0,2.45),"Root")
bn("Torso",(0,0,2.45),(0,0,3.80),"Hips")
bn("Head",(0,0,3.8),(0,0,4.68),"Torso")
bn("Crown",(0,.10,4.55),(0,.10,5.10),"Head")
bn("Heart",(0,-.32,3.22),(0,-.32,3.45),"Torso")
for side,sgn in (("L",-1),("R",1)):
 bn("Arm"+side+"_Sh",(sgn*.65,0,3.63),(sgn*.89,-.01,2.96),"Torso")
 bn("Arm"+side+"_El",(sgn*.89,-.01,2.96),(sgn*1.04,-.07,2.30),"Arm"+side+"_Sh")
 bn("Hand"+side,(sgn*1.04,-.07,2.30),(sgn*1.10,-.12,2.0),"Arm"+side+"_El")
 bn("Leg"+side+"_Hip",(sgn*.24,0,2.15),(sgn*.26,0,1.16),"Hips")
 bn("Leg"+side+"_Knee",(sgn*.26,0,1.16),(sgn*.30,0,.22),"Leg"+side+"_Hip")
 bn("Foot"+side,(sgn*.30,0,.22),(sgn*.30,-.34,.08),"Leg"+side+"_Knee")
 bn("Mantle"+side,(sgn*.48,.10,3.65),(sgn*.70,.10,2.22),"Torso")
 bn("RobeFront"+side,(sgn*.20,-.27,2.30),(sgn*.40,-.60,.10),"Hips")
 bn("RobeSide"+side,(sgn*.45,0,2.30),(sgn*.95,.10,.10),"Hips")
 bn("RobeBack"+side,(sgn*.22,.30,2.30),(sgn*.54,.68,.10),"Hips")
for i,(x,y,z) in enumerate([(-1.80,.20,3.94),(1.80,.20,3.94),(-1.65,-.03,2.75),(1.65,-.03,2.75),(0,.64,5.0)]):
 bn(f"Voice_{i+1:02d}",(x,y,z),(x,y,z+.22),"Torso")
armdata=bpy.data.armatures.new("Harmonic_Sovereign_Rig");arm=bpy.data.objects.new("Harmonic_Sovereign_Rig",armdata);s.collection.objects.link(arm);bpy.context.view_layer.objects.active=arm;arm.select_set(True)
bpy.ops.object.mode_set(mode="EDIT")
for n,h,t,p in bone_def:
 eb=armdata.edit_bones.new(n);eb.head=h;eb.tail=t
 if p:eb.parent=armdata.edit_bones[p]
 eb.use_deform=True
bpy.ops.object.mode_set(mode="OBJECT");arm.show_in_front=True;arm["asset_id"]="CHAR.GUARDIAN.HARMONIC_SOVEREIGN@v001";arm["rig_note"]="original articulated priestess/ancient guardian, no runtime implementation"
body=B()
# Slender dark sculpted core and concealed long legs, no broad mech body.
body.hull([(2.09,.30,.24,0,0),(2.25,.43,.28,0,0),(2.45,.38,.25,0,0)],"DeepIndigo","Hips",10,"Bronze")
body.hull([(2.39,.35,.25,0,0),(2.72,.31,.22,0,0),(3.02,.47,.29,0,0),(3.36,.59,.32,0,0),(3.65,.58,.28,0,0),(3.79,.29,.20,0,0)],"DeepIndigo","Torso",10,"Slate",rot=math.pi/10)
body.plate([(-.37,2.50),(.37,2.50),(.44,2.35),(0,2.20),(-.44,2.35)],-.25,.14,"Bronze","Hips",.055,"GoldTrim")
body.gem((0,-.37,2.41),(.13,.07,.16),"TealStone","Hips")
# Layered front bronze collar and long tapering breast plate, jewel rather than Vayan orange reactor.
body.plate([(-.54,3.62),(-.37,3.74),(0,3.57),(.37,3.74),(.54,3.62),(.48,3.26),(.29,2.90),(0,2.61),(-.29,2.90),(-.48,3.26)],-.27,.18,"Bronze","Torso",.075,"GoldTrim")
body.plate([(-.43,3.57),(-.25,3.56),(0,3.43),(.25,3.56),(.43,3.57),(.34,3.16),(0,2.82),(-.34,3.16)],-.38,.085,"TealStone","Torso",.065,"GoldTrim")
body.plate([(-.23,3.40),(0,3.63),(.23,3.40),(0,3.12)],-.45,.08,"Slate","Torso",.04,"GoldTrim")
body.gem((0,-.50,3.40),(.162,.075,.205),"VoiceLight","Heart")
body.plate([(-.075,3.11),(.075,3.11),(.04,2.91),(0,2.84),(-.04,2.91)],-.443,.028,"PaleVoice","Torso",.015)
# Symmetric modest breast inlays, back reliquary rather than industrial reactor.
for side,sgn in (("L",-1),("R",1)):
 def pa(pts,y,t,mat,bone,bev=.045,trim=None):
  if sgn<0:pts=list(reversed(pts))
  body.plate([(sgn*x,z) for x,z in pts],y,t,mat,bone,bev,trim)
 pa([(.10,3.50),(.38,3.60),(.46,3.44),(.32,3.20)],-.425,.035,"GoldTrim","Torso",.035)
 pa([(.12,3.59),(.54,3.58),(.43,3.03),(.20,2.95)],.28,.18,"TealStone","Torso",.055,"Bronze")
 body.beam((sgn*.16,.43,3.50),(sgn*.07,.46,2.92),.032,.017,"PaleVoice","Torso",7,"GoldTrim")
body.plate([(-.12,3.70),(.12,3.70),(.17,3.32),(.14,2.89),(0,2.72),(-.14,2.89),(-.17,3.32)],.38,.14,"Bronze","Torso",.055,"GoldTrim")
body.gem((0,.46,3.40),(.10,.075,.18),"TealStone","Torso")
# Slender neck and sculpted non-human solemn face with no mechanical visor.
body.beam((0,0,3.70),(0,0,4.01),.16,.18,"SkinJade","Head",10)
body.hull([(3.88,.14,.13,0,-.015),(4.03,.24,.21,0,0),(4.23,.30,.25,0,.02),(4.48,.30,.25,0,.02),(4.67,.23,.20,0,.05),(4.78,.10,.11,0,.08)],"SkinJade","Head",10,"IvoryShadow",rot=math.pi/10)
body.plate([(-.26,4.45),(-.18,4.62),(0,4.66),(.18,4.62),(.26,4.45),(.22,4.19),(.13,4.00),(0,3.95),(-.13,4.00),(-.22,4.19)],-.20,.105,"Ivory","Head",.055,"IvoryShadow")
# Folded brow, almond sockets, luminous calm eyes. No borrowed human likeness.
for side,sgn in (("L",-1),("R",1)):
 def pa(pts,y,t,mat,bone,bev=.045,trim=None):
  if sgn<0:pts=list(reversed(pts))
  body.plate([(sgn*x,z) for x,z in pts],y,t,mat,bone,bev,trim)
 pa([(.045,4.41),(.17,4.47),(.224,4.43),(.18,4.36),(.06,4.37)],-.267,.047,"Ink","Head",.025)
 pa([(.055,4.414),(.17,4.448),(.202,4.422),(.17,4.392),(.064,4.388)],-.297,.026,"PaleVoice","Head",.02)
 pa([(.035,4.46),(.16,4.51),(.24,4.48),(.205,4.455),(.065,4.44)],-.270,.024,"IvoryShadow","Head",.03)
 pa([(.09,4.34),(.22,4.40),(.18,4.21),(.10,4.11)],-.266,.040,"IvoryShadow","Head",.04)
 pa([(.24,4.49),(.40,4.64),(.48,4.49),(.41,4.21),(.24,4.11)],.05,.22,"Bronze","Crown",.065,"GoldTrim")
 pa([(.29,4.44),(.40,4.58),(.42,4.35),(.31,4.23)],-.10,.045,"TealStone","Crown",.04,"GoldTrim")
# Narrow soft triangular nose and restrained closed mouth, solemn expression.
body.plate([(-.045,4.43),(.045,4.43),(.06,4.28),(0,4.245),(-.06,4.28)],-.303,.051,"Ivory","Head",.05,"IvoryShadow")
body.plate([(-.074,4.155),(0,4.172),(.074,4.155),(0,4.142)],-.268,.016,"Ink","Head",.01)
body.plate([(-.055,4.096),(0,4.085),(.055,4.096),(0,4.11)],-.268,.014,"IvoryShadow","Head",.02)
# Sculpted reliquary crown with leaf-like spires, no Vayan halo or industrial horns.
body.plate([(-.15,4.64),(-.22,4.90),(-.11,5.05),(0,5.35),(.11,5.05),(.22,4.90),(.15,4.64),(0,4.54)],.07,.19,"Bronze","Crown",.06,"GoldTrim")
body.plate([(-.085,4.67),(0,4.89),(.085,4.67),(0,4.57)],-.058,.055,"TealStone","Crown",.045,"GoldTrim")
body.gem((0,-.10,4.76),(.067,.04,.105),"VoiceLight","Crown")
for side,sgn in (("L",-1),("R",1)):
 def pa(pts,y,t,mat,bone,bev=.045,trim=None):
  if sgn<0:pts=list(reversed(pts))
  body.plate([(sgn*x,z) for x,z in pts],y,t,mat,bone,bev,trim)
 pa([(.09,4.70),(.27,4.83),(.44,5.02),(.42,4.86),(.64,4.92),(.57,4.70),(.34,4.54),(.20,4.55)],.12,.18,"Bronze","Crown",.055,"GoldTrim")
 pa([(.21,4.70),(.37,4.82),(.49,4.77),(.34,4.64)],.006,.045,"TealStone","Crown",.04,"GoldTrim")
# Robed mantle draws attention to elegant shape, not generic armored brute.
for side,sgn in (("L",-1),("R",1)):
 sh="Arm"+side+"_Sh";el="Arm"+side+"_El";hand="Hand"+side;ma="Mantle"+side
 def pa(pts,y,t,mat,bone,bev=.045,trim=None):
  if sgn<0:pts=list(reversed(pts))
  body.plate([(sgn*x,z) for x,z in pts],y,t,mat,bone,bev,trim)
 body.beam((sgn*.65,0,3.63),(sgn*.89,-.01,2.96),.18,.145,"DeepIndigo",sh,10,"TealStone")
 # modest gilded fan pauldron, long moving mantle plate attached to torso
 pa([(.47,3.65),(.90,3.91),(1.21,3.74),(1.04,3.43),(.69,3.45)],-.025,.31,"Bronze",sh,.065,"GoldTrim")
 pa([(.66,3.65),(.91,3.80),(1.08,3.72),(.94,3.54)],-.205,.045,"TealStone",sh,.045,"GoldTrim")
 pa([(.35,3.61),(.56,3.75),(.74,3.54),(.57,3.13),(.65,2.50),(.48,2.37),(.29,2.74)],.15,.105,"TealCloth",ma,.03,"GoldTrim")
 pa([(.38,3.60),(.52,3.62),(.54,3.30),(.41,2.82)],.228,.035,"Bronze",ma,.035,"GoldTrim")
 body.beam((sgn*.89,-.01,2.96),(sgn*1.04,-.07,2.30),.15,.19,"TealStone",el,9,"Bronze")
 pa([(.76,2.97),(1.03,3.02),(1.20,2.62),(1.19,2.30),(1.02,2.19),(.91,2.38)],-.065,.25,"Bronze",el,.065,"GoldTrim")
 pa([(.85,2.91),(1.00,2.94),(1.11,2.59),(1.10,2.43),(.98,2.36)],-.23,.045,"TealStone",el,.04,"GoldTrim")
 pa([(.991,2.72),(1.025,2.77),(1.079,2.55),(1.041,2.49)],-.258,.025,"PaleVoice",el,.015)
 body.hull([(2.02,.10,.12,sgn*1.10,-.12),(2.10,.15,.13,sgn*1.08,-.10),(2.27,.15,.115,sgn*1.04,-.07)],"SkinJade",hand,8,"IvoryShadow")
 for j in range(3):
  x=sgn*(1.02+.075*j)
  body.beam((x,-.135,2.08),(x+sgn*.012,-.16,1.96),.040,.026,"SkinJade",hand,6,"IvoryShadow")
  body.beam((x+sgn*.012,-.16,1.96),(x+sgn*.014,-.20,1.90),.025,.018,"SkinJade",hand,6)
 body.beam((sgn*.95,-.09,2.14),(sgn*.90,-.19,2.01),.047,.034,"SkinJade",hand,6,"IvoryShadow")
 # Foot articulation hidden by robe panels, slim stance and foot contact.
 hip="Leg"+side+"_Hip";knee="Leg"+side+"_Knee";foot="Foot"+side
 body.beam((sgn*.24,0,2.15),(sgn*.26,0,1.16),.17,.13,"DeepIndigo",hip,9)
 body.beam((sgn*.26,0,1.16),(sgn*.30,0,.22),.13,.10,"DeepIndigo",knee,9)
 body.hull([(0,.18,.36,sgn*.30,-.11),(.09,.18,.37,sgn*.30,-.12),(.20,.14,.24,sgn*.30,-.07),(.25,.10,.12,sgn*.30,0)],"Bronze",foot,8,"TealStone")
# Sculpted folded cloth sectors. Angles radiate around hip; each independent sector follows
# a specific joint and shares hem scale. Edges deliberately separated, avoiding coplanar overlap.
def robe_sector(b,id,a0,a1,mat,inside,trim,rng=0):
 # (z, rx, ry), tapered waist to wide long hem, outward facet fold
 levels=[(2.34,.40,.27),(2.06,.49,.34),(1.68,.55,.39),(1.10,.69,.47),(.60,.87,.55),(.10,1.05,.63)]
 n=4;v=[]
 for inset in (0,.025):
  for k,(z,rx,ry) in enumerate(levels):
   for i in range(n+1):
    a=a0+(a1-a0)*i/n
    wave=(1.0+(.055 if i in (1,3) else -.035 if i==2 else 0)*k/5)
    v.append(((rx*wave-inset)*math.cos(a),(ry*wave-inset)*math.sin(a),z+(0.055*(i==2) if k==5 else 0)))
 q=len(levels)*(n+1);f=[];ms=[]
 for k in range(len(levels)-1):
  for i in range(n):
   a=k*(n+1)+i;j=a+1;c=a+n+1;e=c+1
   f.extend([(a,c,e,j),(q+a,q+j,q+e,q+c)]);ms.extend([mat if i%2 else inside,inside])
 for k in range(len(levels)-1):
  for i in (0,n):
   a=k*(n+1)+i;c=a+n+1;f.append((a,q+a,q+c,c));ms.append(trim)
 for k in (0,len(levels)-1):
  for i in range(n):a=k*(n+1)+i;f.append((a,a+1,q+a+1,q+a));ms.append(trim)
 b.poly(v,f,ms,id)
 for k in range(len(levels)-1):
  for i in (0,n):
   a=k*(n+1)+i;c=a+n+1
   b.beam(v[a],v[c],.019,.018,trim,id,5)
 # bronze hem edge embossed, deliberately arcing.
 for i in range(n):
  a=(len(levels)-1)*(n+1)+i;b.beam(v[a],v[a+1],.025,.020,trim,id,5)
sectors=[("RobeFrontR",-math.pi/2+.035,-.56,"TealCloth","DeepIndigo"),("RobeSideR",-.50,.50,"DeepIndigo","InkCloth"),("RobeBackR",.56,math.pi/2-.035,"DeepIndigo","TealCloth"),("RobeBackL",math.pi/2+.035,2.58,"DeepIndigo","InkCloth"),("RobeSideL",2.64,3.71,"InkCloth","DeepIndigo"),("RobeFrontL",3.77,1.5*math.pi-.035,"TealCloth","DeepIndigo")]
for name,a,b,mat,ins in sectors:robe_sector(body,name,a,b,mat,ins,"GoldTrim")
# Long front visible tapered geomantic panels, one each side: distinct dark teal / bronze styling.
for side,sgn in (("L",-1),("R",1)):
 name="RobeFront"+side
 def pa(pts,y,t,mat,bone,bev=.045,trim=None):
  if sgn<0:pts=list(reversed(pts))
  body.plate([(sgn*x,z) for x,z in pts],y,t,mat,bone,bev,trim)
 pa([(.04,2.28),(.30,2.29),(.48,1.61),(.62,.77),(.45,.17),(.17,.90)],-.34,.065,"Bronze",name,.035,"GoldTrim")
 pa([(.105,2.20),(.245,2.20),(.41,1.58),(.52,.81),(.45,.37),(.26,.91)],-.399,.032,"TealStone",name,.025,"GoldTrim")
 pa([(.174,1.95),(.219,1.97),(.398,1.25),(.381,1.16)],-.429,.015,"VoiceLight",name,.015)
# separate relic-like voice shards: no Vayan rings; each diamond has a local rigged pivot.
voices=B()
for i,(x,y,z) in enumerate([(-1.80,.20,3.94),(1.80,.20,3.94),(-1.65,-.03,2.75),(1.65,-.03,2.75),(0,.64,5.0)]):
 name=f"Voice_{i+1:02d}";sz=.68 if i<2 else .52 if i<4 else .48;w=sz*.34
 voices.plate([(x,z+sz*.5),(x+w,z+.07),(x+w*.72,z-.13),(x,z-sz*.5),(x-w*.72,z-.13),(x-w,z+.07)],y,.11,"Bronze",name,.06,"GoldTrim")
 voices.plate([(x,z+sz*.35),(x+w*.63,z+.055),(x,z-sz*.33),(x-w*.63,z+.055)],y-.078,.043,"Slate",name,.04,"TealStone")
 voices.gem((x,y-.114,z),(.065,.048,sz*.20),"VoiceLight",name)
 for sgn in (-1,1):voices.beam((x+sgn*w*.65,y+.01,z+.08),(x+sgn*w*.46,y+.01,z-.14),.016,.012,"PaleVoice",name,5)
body_ob=body.mesh("Harmonic_Sovereign_Body",arm)
voice_ob=voices.mesh("Harmonic_Sovereign_Optional_Voice_Fragments",arm);voice_ob["visual_optional"]=True
# Source boss radius2 height5 capsule as comparison, not a replacement for live collider.
proxy_mesh=bpy.data.meshes.new("COL_Harmonic_Sovereign_Capsule")
vv=[(0,0,0.)];ff=[];N=12;profiles=[]
for k in range(1,6):
 t=(k/5)*math.pi/2;profiles.append((2*math.sin(t),2*(1-math.cos(t))))
profiles.append((2.,3.))
for k in range(1,5):
 t=(k/5)*math.pi/2;profiles.append((2*math.cos(t),3+2*math.sin(t)))
for rad,z in profiles:
 for i in range(N):
  a=TAU*i/N;vv.append((rad*math.cos(a),rad*math.sin(a),z))
top=len(vv);vv.append((0,0,5.))
for i in range(N):ff.append((0,1+(i+1)%N,1+i))
for k in range(len(profiles)-1):
 for i in range(N):
  j=(i+1)%N;ff.append((1+k*N+i,1+k*N+j,1+(k+1)*N+j,1+(k+1)*N+i))
for i in range(N):ff.append((1+(len(profiles)-1)*N+i,1+(len(profiles)-1)*N+(i+1)%N,top))
proxy_mesh.from_pydata(vv,[],ff);proxy_mesh.update();proxy_mesh.materials.append(MATS["Slate"])
proxy=bpy.data.objects.new("COL_Harmonic_Sovereign_Capsule",proxy_mesh);s.collection.objects.link(proxy);proxy["collision_kind"]="existing_boss_capsule_reference";proxy["radius_m"]=2;proxy["height_m"]=5.0
# A single 3 s original resonance invitation gesture. No fight timing/contact or magical effects.
s.render.fps=30;s.frame_start=1;s.frame_end=91
for pb in arm.pose.bones:pb.rotation_mode="QUATERNION"
def turn(name,axis,deg):
 pb=arm.pose.bones[name];local_axis=pb.bone.matrix_local.to_3x3().inverted()@Vector(axis);pb.rotation_quaternion=Quaternion(local_axis.normalized(),math.radians(deg))
def shift(name,vector):
 pb=arm.pose.bones[name];pb.location=pb.bone.matrix_local.to_3x3().inverted()@Vector(vector)
def pose(frame,amount):
 s.frame_set(frame)
 for pb in arm.pose.bones:pb.rotation_quaternion=(1,0,0,0);pb.location=(0,0,0)
 turn("Torso",(0,0,1),2.0*amount);turn("Head",(1,0,0),4*amount)
 turn("Crown",(0,0,1),-3*amount);turn("Heart",(0,1,0),14*amount)
 for side,sgn in (("L",-1),("R",1)):
  turn("Arm"+side+"_Sh",(0,1,0),-sgn*50*amount)
  turn("Arm"+side+"_El",(1,0,0),-23*amount)
  turn("Hand"+side,(0,0,1),sgn*9*amount)
  turn("Mantle"+side,(0,1,0),-sgn*4*amount)
  turn("RobeFront"+side,(0,1,0),-sgn*1.5*amount)
  turn("RobeSide"+side,(0,1,0),-sgn*2*amount)
  turn("RobeBack"+side,(1,0,0),2*amount)
 for i in range(5):
  name=f"Voice_{i+1:02d}";x=bone_def[-5+i][1][0]
  shift(name,((.12 if x>0 else -.12 if x<0 else 0)*amount,-.07*amount,.18*amount))
  turn(name,(0,1,0),(-1 if i%2 else 1)*11*amount)
 for pb in arm.pose.bones:pb.keyframe_insert(data_path="rotation_quaternion",frame=frame,group=pb.name);pb.keyframe_insert(data_path="location",frame=frame,group=pb.name)
for f,a in ((1,0),(21,.62),(46,1),(71,.62),(91,0)):pose(f,a)
arm.animation_data.action.name="Sovereign_Resonance_Base_3s"
def select(objs):
 bpy.ops.object.select_all(action="DESELECT")
 for o in objs:o.hide_set(False);o.select_set(True)
 bpy.context.view_layer.objects.active=objs[0]
def export(objs,name,anim=False):
 s.frame_set(1);select(objs)
 bpy.ops.export_scene.gltf(filepath=str(O/name),export_format="GLB",use_selection=True,use_active_scene=True,export_yup=True,export_extras=True,export_materials="EXPORT",export_animations=anim,export_skins=anim,export_anim_single_armature=True,export_anim_slide_to_zero=True)
export([arm,body_ob,voice_ob],"Harmonic_Sovereign_Base.glb",True)
export([proxy],"Harmonic_Sovereign_Collision.glb",False)
proxy.hide_render=True;proxy.hide_set(True);proxy.display_type="WIRE"
def eval_mesh(frame,obj):
 s.frame_set(frame);bpy.context.view_layer.update();dg=bpy.context.evaluated_depsgraph_get();eo=obj.evaluated_get(dg);em=eo.to_mesh();v=[tuple(eo.matrix_world @ q.co) for q in em.vertices];eo.to_mesh_clear();return v
rest=eval_mesh(1,body_ob);mid=eval_mesh(46,body_ob);end=eval_mesh(91,body_ob)
def bbox(v):return [[round(min(x[i] for x in v),5) for i in range(3)],[round(max(x[i] for x in v),5) for i in range(3)]]
def delta(a,b):return (Vector(a)-Vector(b)).length
max_delta=max(delta(a,b) for a,b in zip(rest,mid));loop_error=max(delta(a,b) for a,b in zip(rest,end));finite=all(math.isfinite(k)for v in rest+mid+end for k in v)
assert max_delta>.1 and loop_error<1e-5 and finite
counts={}
for ob in (body_ob,voice_ob,proxy):
 ob.data.calc_loop_triangles();counts[ob.name]={"triangles":len(ob.data.loop_triangles),"vertices":len(ob.data.vertices),"materials":[m.name for m in ob.data.materials]}
 if ob!=proxy:
  for v in ob.data.vertices:assert len(v.groups)==1 and abs(v.groups[0].weight-1.0)<1e-6
m={"schema":1,"asset_id":"CHAR.GUARDIAN.HARMONIC_SOVEREIGN@v001","title":"The Harmonic Sovereign","mission":"M18 proposed visual reinterpretation of existing Hollow Warden encounter; not extra implemented villain","identity_basis":"S02_4 original teal-gold elongated ancient figure, M18_0 bronze robed guardian, M18_1 nonhuman luminous wisps; original faceted expressive alien, cloth-sector articulated vestment, bronze inlay and independent voice shards. No Vayan or Masswright identity reuse.","sources":["game/src/story.js M18 Hollow Warden", "game/src/enemies.js buildBrute source shared enemy convention","game/src/game.js boss spawn","game/src/tuning.js boss radius 2.0 height 5.0","docs/manifest.json no dedicated Sovereign GLB","Stitch/S02_4.jpg","Stitch/M18_0.jpg","Stitch/M18_1.jpg","Stitch/S01_9.jpg"],"files":{"editable":"Harmonic_Sovereign_Base.blend","model":"Harmonic_Sovereign_Base.glb","collision":"Harmonic_Sovereign_Collision.glb"},"axis":"Blender -Y forward Z up; glTF +Z forward +Y up; transform (x,y,z)->(x,z,-y); meter scale","bounds_body_rest_blender_xyz_m":bbox(rest),"bounds_body_gesture_blender_xyz_m":bbox(mid),"counts":counts,"source_collision":{"radius_m":2.0,"height_m":5.0,"note":"separate source-boss scale reference; not a change to runtime hitbox"},"joints":[{"name":n,"parent":p,"head_blender_xyz_m":h,"tail_blender_xyz_m":t}for n,h,t,p in bone_def],"runtime_roles":{"hips":"Hips","torso":"Torso","head":"Head","armL.sh":"ArmL_Sh","armL.el":"ArmL_El","armR.sh":"ArmR_Sh","armR.el":"ArmR_El","legL.hip":"LegL_Hip","legL.knee":"LegL_Knee","legR.hip":"LegR_Hip","legR.knee":"LegR_Knee","core":"Heart","note":"role mapping only, no runtime adapter; cloth sectors rigid-bone articulation not cloth physics."},"animation":{"name":"Sovereign_Resonance_Base_3s","fps":30,"frames":[1,91],"duration_sec":3,"rigid_plate_weight":1.0,"body_eval_max_mid_displacement_m":round(max_delta,6),"body_eval_loop_error_m":round(loop_error,8),"finite_vertices":finite},"status":"original base proposal, no APK / gameplay integration, motion capture, battle or animation-combat logic."}
(O/"sovereign_asset_manifest.json").write_text(json.dumps(m,indent=2))
print("DEFORMATION_QA",max_delta,loop_error,finite,counts,flush=True)
# Actual rendered turnaround and expressive face portrait. Studio only, not in GLB.
s.frame_set(1);bpy.context.view_layer.update();voice_ob.hide_render=True
w=bpy.data.worlds.new("StudioWorld");w.use_nodes=True;w.node_tree.nodes["Background"].inputs["Color"].default_value=(.075,.12,.15,1);w.node_tree.nodes["Background"].inputs["Strength"].default_value=.72;s.world=w
studio=bpy.data.materials.new("StudioGround");studio.diffuse_color=(.055,.067,.075,1);studio.use_nodes=True;studio.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value=(.055,.067,.075,1);studio.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value=.95
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.025));floor=bpy.context.object;floor.name="Render_Only_Ground";floor.data.materials.append(studio)
def light(name,loc,target,power,col,size):
 d=bpy.data.lights.new(name,"AREA");d.energy=power;d.color=col;d.shape="DISK";d.size=size;o=bpy.data.objects.new(name,d);s.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector(target)-o.location).to_track_quat("-Z","Y").to_euler();return o
light("StudioKey",(-4,-7,9),(0,0,2.6),1700,(1,.83,.60),5)
light("StudioFill",(6,-5,6),(0,0,2.4),1100,(.64,.85,1),6)
light("StudioRim",(2,6,7),(0,0,3),1750,(.40,.79,1),5)
light("StudioWarmRear",(-5,6,4),(0,0,2.5),850,(1,.59,.32),4)
c=bpy.data.cameras.new("StudioCam");cam=bpy.data.objects.new("StudioCam",c);s.collection.objects.link(cam);s.camera=cam
s.render.engine="CYCLES";s.cycles.samples=24;s.cycles.use_denoising=False;s.cycles.max_bounces=3;s.render.threads_mode="FIXED";s.render.threads=2;s.render.resolution_x=600;s.render.resolution_y=740;s.render.resolution_percentage=100;s.render.image_settings.file_format="PNG";s.view_settings.view_transform="AgX"
def view(label,loc,target=(0,0,2.66),scale=6.2,frame=1,voices=False):
 s.frame_set(frame);voice_ob.hide_render=not voices;cam.location=loc;cam.rotation_euler=(Vector(target)-cam.location).to_track_quat("-Z","Y").to_euler();c.type="ORTHO";c.ortho_scale=scale;s.render.filepath=str(O/(label+".png"));bpy.context.view_layer.update();bpy.ops.render.render(write_still=True);print("RENDERED",label,flush=True)
cam.location=(0,-12,2.66);cam.rotation_euler=(Vector((0,0,2.66))-cam.location).to_track_quat("-Z","Y").to_euler();c.type="ORTHO";c.ortho_scale=6.2;s.frame_set(1);voice_ob.hide_render=True;select([arm,body_ob]);bpy.ops.wm.save_as_mainfile(filepath=str(O/"Harmonic_Sovereign_Base.blend"))
if "--skip-render" not in sys.argv:
 view("sovereign_front",(0,-12,2.66))
 view("sovereign_side",(12,0,2.66))
 view("sovereign_back",(0,12,2.66))
 view("sovereign_face_closeup",(2.0,-8,4.45),target=(0,0,4.51),scale=1.85)
 view("sovereign_resonance",(6,-11,5.0),target=(0,0,2.8),scale=6.6,frame=46,voices=True)
