"""Original Red-Wing and faction captain base meshes and labelled humanoid rigs.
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
for args in [
 ('Lira_Skin','E6AB7D',.83,0,0),('Lira_SkinShade','BB7657',.85,0,0),('Lira_Cheek','D68C69',.85,0,0),('Lira_Lip','A9574B',.8,0,0),('Lira_Brow','783522',.89,0,0),('Lira_HairDeep','642B20',.82,0,0),('Lira_Hair','9E4029',.82,0,0),('Lira_HairTip','C36738',.75,0,0),
 ('Lira_Teal','496E68',.93,0,0),('Lira_TealShade','354D4A',.94,0,0),('Lira_TealLight','7C9D91',.9,0,0),('Lira_Patch','AE855E',.91,0,0),('Lira_Thread','B8BCA0',.92,0,0),('Leather','57443A',.89,0,0),('LeatherShade','39342D',.95,0,0),('Sole','292B2A',.96,0,0),('Bronze','A27A50',.65,.25,0),('BronzeRim','D3AE73',.57,.28,0),('ToolMetal','8D9892',.56,.3,0),('TealLens','477E80',.4,.22,0),('TealGlint','A0C6BB',.55,0,.06),
 ('EyeCream','F0E4D5',.62,0,0),('Lira_Iris','4E826D',.56,0,0),('Pupil','182D2F',.66,0,0),('Glint','FFFFFF',.45,0,.1),
 ('Alien_Skin','AE99BE',.84,0,0),('Alien_Shade','7E729C',.86,0,0),('Alien_Light','C7B5D2',.81,0,0),('Alien_Crest','7E7095',.88,0,0),('Alien_Brow','4E456A',.85,0,0),('Alien_Iris','DBB779',.6,0,0),('Alien_Lip','695C82',.83,0,0),
 ('RobeNavy','293C58',.95,0,0),('RobeDeep','243347',.96,0,0),('RobePanel','465C77',.89,0,0),('RobeMantle','445573',.88,0,0),('RobeGold','CAA464',.83,.12,0),('RobeGoldShade','93734B',.89,0,0),('RobeSash','6B5D73',.95,0,0),('InstrumentDark','4E514D',.7,.20,0),('InstrumentCrystal','78A9BB',.43,.10,.10)
]:mat(*args)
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
# original material palette anchored in S02_2 flight jacket and S02_3 bronze armor
for n,h in [('PilotSkin','C79A78'),('PilotShade','97684E'),('CaptainSkin','9C6A4D'),('CaptainShade','69442F'),('Lip','784C3D'),('Brow','45382F'),('Hair','3C332B'),('Eye','B7A18A'),('Iris','596E68'),('FlightRed','984E3E'),('FlightDark','683D33'),('FlightTrim','C18762'),('Collar','C2B69C'),('Trousers','4D4842'),('Harness','6D6B5A'),('HarnessMetal','AAA18C'),('Cap','555A54'),('CapRim','343E3F'),('Lens','2A484F'),('Armor','796349'),('ArmorEdge','C4A277'),('ArmorDark','4D443A'),('UnderArmor','383F40'),('CaptainCloth','4D3C30'),('Emblem','B8754C')]:
 mat(n,h,.83,.1 if n in ['Armor','ArmorEdge','HarnessMetal'] else 0)
def human_face(b,capt=False):
 w='Head';skin='CaptainSkin' if capt else 'PilotSkin';shade='CaptainShade' if capt else 'PilotShade'
 rx=1.045 if capt else 1.0
 b.loft([(1.58,0,-.005,.044,.046),(1.611,0,.011,.072*rx,.075),(1.65,0,.009,.095*rx,.086),(1.69,0,.002,.107*rx,.096),(1.731,0,.0,.108*rx,.095),(1.77,0,-.014,.102*rx,.091),(1.81,0,-.02,.077,.071),(1.84,0,-.018,.035,.039)],24,skin,w)
 for s in (-1,1):
  b.ellipsoid((s*.11*rx,-.003,1.68),(.021,.018,.035),skin,w,14,8)
  x=s*.045
  b.ellipsoid((x,.088,1.711),(.029,.012,.013),'EyeCream',w,16,8)
  b.ellipsoid((x,.099,1.711),(.010,.004,.011),'Iris',w,14,7)
  b.ellipsoid((x,.103,1.711),(.0055,.0024,.007),'Pupil',w,10,6)
  b.ellipsoid((x-.003,.105,1.715),(.0024,.0012,.0024),'Glint',w,8,5)
  line(b,[(x-.027,.092,1.715),(x-.014,.101,1.723),(x,.105,1.724),(x+.015,.100,1.722),(x+.027,.091,1.713)],.0024,shade,w)
  line(b,[(x-.026,.089,1.736),(x-.012,.101,1.742),(x+.008,.103,1.740),(x+.030,.087,1.733)],.004 if capt else .003,'Brow',w)
 b.tube([(0,.089,1.707),(0,.105,1.683),(0,.113,1.666)],[.009,.011,.010],skin,w,12)
 b.ellipsoid((0,.109,1.667),(.016,.013,.010),skin,w,14,8)
 for s in (-1,1):b.ellipsoid((s*.010,.106,1.656),(.005,.004,.003),shade,w,10,5)
 line(b,[(-.031,.084,1.633),(-.012,.091,1.631),(.012,.091,1.630),(.030,.085,1.634)],.0028,'Lip',w)
 if capt:
  # dark short beard across jaw; leave cheeks/eyes visible
  for s in (-1,1):
   b.tube([(s*.085,.049,1.666),(s*.071,.069,1.632),(s*.041,.083,1.603)],[.017,.015,.006],'Hair',w,10,True,.68)
  b.patch([(-.041,.078,1.620),(.041,.078,1.620),(.029,.066,1.596),(-.028,.066,1.596)],'Hair',w)
  # weathered scar lower left cheek
  line(b,[(-.074,.073,1.687),(-.063,.082,1.674),(-.057,.084,1.659)],.0019,'CaptainShade',w,6)
def head_cap(b,capt=False):
 w='Head';cap='ArmorDark' if capt else 'Cap';rim='ArmorEdge' if capt else 'CapRim'
 n=32;vs=[];fs=[]
 for k in range(7):
  t=k/6
  for i in range(n):
   a=i*2*pi/n;f=max(0,cos(a));lo=1.625+.14*f**2;rr=max(.045,(1-t**3.3)**.5)
   vs.append((.137*rr*sin(a),-.014+.120*rr*cos(a),lo+(1.881-lo)*t))
 for k in range(6):
  for i in range(n):j=(i+1)%n;fs.append((k*n+i,k*n+j,(k+1)*n+j,(k+1)*n+i))
 fs.append(tuple(reversed(range(6*n,7*n))))
 b.mesh(vs,fs,cap,w,True)
 # seam and inset ear protection
 for s in (-1,1):
  b.ellipsoid((s*.119,-.008,1.681),(.027,.037,.055),rim,w,16,8)
  b.ellipsoid((s*.137,-.010,1.682),(.011,.026,.031),cap,w,12,7)
  line(b,[(s*.106,.049,1.722),(s*.116,.028,1.685),(s*.095,.015,1.623)],.007,rim,w,8)
 if not capt:
  for s in (-1,1):
   x=s*.048;b.ring((x,.114,1.794),.039,.029,.018,'Y','HarnessMetal',w,24)
   b.ellipsoid((x,.128,1.794),(.029,.008,.028),'Lens',w,18,8)
   b.tube([(x-.012,.136,1.806),(x+.003,.136,1.812)],[.0025,.0025],'TealGlint',w,6)
  line(b,[(.118*sin(i*2*pi/28),-.013+.110*cos(i*2*pi/28),1.792) for i in range(29)],.006,'CapRim',w,10)
  line(b,[(-.010,.122,1.797),(0,.127,1.80),(.010,.122,1.797)],.006,'HarnessMetal',w,8)
 else:
  # original medieval-futuristic helmet: low crest, bronze brow flange, exposed face
  b.patch([(-.105,.075,1.777),(0,.125,1.804),(.105,.075,1.777),(.077,.087,1.757),(0,.106,1.771),(-.077,.087,1.757)],'ArmorEdge',w,.013)
  b.loft([(1.844,0,-.035,.031,.073),(1.882,0,-.025,.022,.068),(1.905,0,-.019,.007,.028)],12,'Armor',w,False)
  for s in (-1,1):
   b.patch([(s*.113,.049,1.713),(s*.103,.061,1.662),(s*.089,.064,1.625),(s*.071,.070,1.647),(s*.09,.065,1.696)],'Armor',w,.013)
def pilot_head(b):human_face(b);head_cap(b)
def captain_head(b):human_face(b,True);head_cap(b,True)
def suit(b,capt=False):
 W=torso_weight; top='UnderArmor' if capt else 'FlightRed';dark='ArmorDark' if capt else 'FlightDark'; pants='CaptainCloth' if capt else 'Trousers';skin='CaptainSkin' if capt else 'PilotSkin'
 b.loft([(.91,0,0,.175,.110),(.99,0,0,.181,.110),(1.075,0,0,.164,.100),(1.20,0,0,.184,.110),(1.34,0,.009,.212,.119),(1.43,0,.001,.232,.10),(1.48,0,-.005,.142,.067)],20,top,W)
 b.loft([(1.45,0,0,.061,.053),(1.53,0,0,.055,.048),(1.58,0,.004,.045,.045),(1.635,0,.011,.040,.038)],18,skin,lambda v:mix('Neck','Head',(v[2]-1.56)/.075))
 b.loft([(1.43,0,0,.139,.072),(1.49,0,0,.089,.064),(1.525,0,0,.068,.056)],16,'ArmorEdge' if capt else 'Collar',W)
 # jacket/captain plates and harness
 for s in (-1,1):
  if capt:
   b.patch([(s*.015,.135,1.414),(s*.191,.094,1.396),(s*.169,.116,1.282),(s*.039,.137,1.218),(s*.012,.128,1.29)],'Armor','Spine2',.026)
   line(b,[(s*.015,.153,1.414),(s*.191,.112,1.396),(s*.169,.134,1.282),(s*.039,.155,1.218)],.008,'ArmorEdge','Spine2')
   for z in (1.10,1.16):b.patch([(s*.008,.129,z+.041),(s*.142,.095,z+.041),(s*.129,.105,z),(s*.010,.124,z)],'Armor','Spine1',.022)
   # cloak-free split tab: silhouette remains functional for animation
   b.patch([(s*.072,.115,.99),(s*.175,.080,.99),(s*.162,.087,.745),(s*.087,.104,.724)],'CaptainCloth','Hips',.025)
  else:
   b.patch([(s*.053,.124,1.358),(s*.159,.095,1.358),(s*.156,.103,1.255),(s*.059,.126,1.255)],'FlightDark','Spine1',.011)
   b.patch([(s*.051,.133,1.36),(s*.163,.105,1.36),(s*.153,.113,1.329),(s*.061,.134,1.329)],'FlightTrim','Spine1',.009)
   b.patch([(s*.106,.107,1.473),(s*.151,.096,1.457),(s*.126,.128,1.29),(s*.096,.118,1.00),(s*.059,.118,1.00),(s*.094,.129,1.31)],'Harness',W,.010)
   b.patch([(s*.107,-.087,1.475),(s*.151,-.090,1.451),(s*.143,-.111,1.18),(s*.079,-.108,1.03),(s*.055,-.110,1.07),(s*.100,-.116,1.23)],'Harness',W,.013)
  # waist and legs
 line(b,[(0,.116,1.011),(0,.112,1.13),(0,.131,1.31),(0,.121,1.447)],.006,dark,W)
 b.loft([(.946,0,0,.186,.118),(1.008,0,0,.184,.118)],20,'Leather','Hips')
 b.box((0,.135,.978),(.090,.027,.054),'ArmorEdge' if capt else 'HarnessMetal','Hips');b.box((0,.151,.978),(.044,.009,.029),'ArmorDark' if capt else 'Harness','Hips')
 if not capt:
  b.box((0,.144,1.31),(.194,.017,.035),'Harness','Spine1');b.box((0,.155,1.31),(.071,.022,.040),'HarnessMetal','Spine1');b.box((0,.170,1.31),(.038,.007,.022),'Harness','Spine1')
  b.patch([(-.070,.148,1.43),(-.015,.152,1.42),(-.055,.149,1.390)],'Emblem','Spine2',.008)
 else:
  # central badge, no franchise icon
  b.patch([(0,.161,1.39),(-.022,.160,1.36),(0,.163,1.335),(.022,.160,1.36)],'Emblem','Spine2',.012)
  b.box((0,-.122,1.31),(.18,.032,.26),'ArmorDark','Spine2')
 for side,s in [('Left',-1),('Right',1)]:
  aW=limb_weight(side,'arm');legW=limb_weight(side,'leg')
  b.ellipsoid((s*.206,0,1.443),(.082,.082,.078),top,aW,16,9)
  b.tube([(s*.198,0,1.444),(s*.248,0,1.38),(s*.278,.008,1.33),(s*.315,.015,1.26)],[.078,.086,.073,.061],top,aW,16,True,.91)
  b.tube([(s*.315,.018,1.257),(s*.337,.028,1.193),(s*.365,.034,1.103),(s*.375,.035,1.063)],[.061,.064,.045,.038],top,aW,16,True,.87)
  if capt:
   b.ellipsoid((s*.239,.0,1.449),(.112,.094,.081),'Armor',side+'Arm',12,7,smooth=False)
   b.tube([(s*.225,.083,1.479),(s*.281,.080,1.446),(s*.313,.057,1.400)],[.012,.011,.006],'ArmorEdge',side+'Arm',8,False)
   b.ellipsoid((s*.345,.054,1.164),(.066,.036,.083),'Armor',side+'ForeArm',12,7,smooth=False)
   b.patch([(s*.32,.078,1.22),(s*.38,.078,1.17),(s*.384,.066,1.101),(s*.349,.069,1.14)],'ArmorEdge',side+'ForeArm',.007)
  else:
   b.tube([(s*.286,.011,1.31),(s*.299,.015,1.29)],[.074,.069],'FlightDark',aW,12)
   b.tube([(s*.365,.034,1.097),(s*.375,.035,1.065)],[.045,.046],'Collar',aW,12)
  hand(b,side,s)
  b.loft([(.24,s*.122,0,.068,.074),(.34,s*.121,0,.083,.085),(.48,s*.118,.007,.092,.098),(.55,s*.118,.005,.083,.089),(.67,s*.113,0,.096,.098),(.79,s*.11,0,.111,.108),(.90,s*.101,0,.108,.105),(.965,s*.093,0,.103,.098)],18,pants,legW)
  if capt:
   b.ellipsoid((s*.118,.087,.538),(.080,.042,.088),'Armor',side+'Leg',12,8,smooth=False)
   b.patch([(s*.118-.051,.118,.58),(s*.118+.051,.118,.58),(s*.118+.05,.123,.512),(s*.118-.046,.123,.512)],'ArmorEdge',side+'Leg',.009)
   b.patch([(s*.122-.058,.086,.45),(s*.122+.057,.086,.45),(s*.122+.046,.09,.25),(s*.122-.046,.09,.25)],'Armor',side+'Leg',.02)
  else:
   b.box((s*.165,.073,.694),(.072,.056,.105),'FlightDark',side+'UpLeg',rot=(0,s*.06,s*-.24))
   b.box((s*.165,.103,.737),(.075,.010,.023),'FlightTrim',side+'UpLeg',rot=(0,s*.06,s*-.24))
   b.tube([(s*.118,.005,.592),(s*.118,.005,.565)],[.102,.099],'Harness',legW,12)
  fw=side+'Foot';b.loft([(.022,s*.124,.057,.087,.149),(.057,s*.124,.06,.085,.145),(.112,s*.124,.040,.074,.111),(.158,s*.122,.004,.071,.078),(.245,s*.121,0,.074,.077),(.31,s*.121,0,.084,.091)],16,'Leather',legW)
  b.loft([(.007,s*.125,.062,.089,.151),(.038,s*.125,.062,.091,.153)],16,'Sole',fw)
  for z in (.17,.27):b.loft([(z-.016,s*.121,.001,.08,.086),(z+.014,s*.121,.001,.080,.086)],16,'ArmorDark' if capt else 'LeatherShade',legW)
  if not capt:
   for j in range(3):line(b,[(s*.122-.023,.119-j*.013,.115+j*.023),(s*.122+.023,.119-j*.013,.12+j*.023)],.003,'HarnessMetal',legW,6)
def pilot_body(b):suit(b)
def captain_body(b):suit(b,True)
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
create_actor('RedWingPilot',pilot_body,pilot_head)
create_actor('FactionCaptain',captain_body,captain_head)
# two short original keyframed in-place pose clips on each independent rig.
def pose_zero(arm):
 for pb in arm.pose.bones:pb.rotation_mode='XYZ';pb.rotation_euler=(0,0,0);pb.location=(0,0,0);pb.scale=(1,1,1)
def action(name,actor,kind):
 rig=actor['rig'];rig.animation_data_create()
 act=bpy.data.actions.new(name+'_'+kind);rig.animation_data.action=act
 for k,frame in enumerate([1,16,31,46,61]):
  pose_zero(rig);t=k*pi/2
  if kind=='Idle':
   rig.pose.bones['Spine1'].rotation_euler=(math.radians(1.5*sin(t)),0,math.radians(.8*cos(t)))
   rig.pose.bones['Head'].rotation_euler=(math.radians(1.3*cos(t)),math.radians(1.1*sin(t)),math.radians(2*sin(t)))
  else:
   u=sin(k*pi/4)
   # forearm bends toward chest around local X/roll; keep elbow within human motion. 
   side='Right' if name=='RedWingPilot' else 'Left'; sign=1 if side=='Right' else -1
   rig.pose.bones[side+'Arm'].rotation_euler=(math.radians(10*u),0,math.radians(sign*18*u))
   rig.pose.bones[side+'ForeArm'].rotation_euler=(math.radians(-42*u),0,math.radians(sign*6*u))
   rig.pose.bones[side+'Hand'].rotation_euler=(math.radians(-6*u),math.radians(5*u),0)
   rig.pose.bones['Head'].rotation_euler=(math.radians(-4*u),0,math.radians(sign*4*u))
  for pb in rig.pose.bones:pb.keyframe_insert(data_path='rotation_euler',frame=frame,group=pb.name)
 return act
for n,a in actors.items():
 rig=a['rig'];acts=[]
 for kind in ('Idle','Gesture'):
  ac=action(n,a,kind);ac.name=n+'_'+kind;acts.append(ac)
 rig.animation_data.action=None;pose_zero(rig);a['actions']=acts
 for kind,ac in zip(('Idle','Gesture'),acts):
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
 chosen='Right' if n=='RedWingPilot' else 'Left'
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
 bpy.ops.export_scene.gltf(filepath=os.path.join(P,n+'_base_v001.glb'),export_format='GLB',use_selection=True,export_extras=True,export_yup=True,export_apply=False,export_animations=True,export_animation_mode='NLA_TRACKS',export_force_sampling=True)
 for tr in rig.animation_data.nla_tracks:tr.mute=True
 pose_zero(rig);bpy.context.view_layer.update()
for n in actors:export(n)
# scene manifest
manifest={'schema':1,'coordinate':'Blender +Z up / +Y forward; exported glTF +Y up / −Z forward; meters','source_art':['S02_2','S02_3'],'repo_reference':'docs/VANGUARD.md, docs/manifest.json, tools/wayfinder.py @ cb443892f4c947bdf0bbefca613dbf1e9610ee4e, read-only','rig_note':'Custom labelled humanoid, not stock 59-bone Vanguard; Blender GLB exports with Idle/Gesture custom clips. Full retargeting not validated; separate finger articulation/cloth dynamics pending. Thorn is a distinct repo mechanism, deferred.','characters':{}}
for n,a in actors.items():
 me=a['skin'].data; bounds=[[round(min(v.co[i] for v in me.vertices),4),round(max(v.co[i] for v in me.vertices),4)] for i in range(3)]
 manifest['characters'][n]={'asset_id':'CHAR.'+n.upper()+'@v001','file':n+'_base_v001.glb','mesh':a['skin'].name,'rig':a['rig'].name,'bone_count':len(a['skeleton']),'vertex_count':a['input_vertices'],'triangles':a['triangles'],'material_count':a['materials'],'bounds_xyz_m_blender':bounds,'joints':[{'name':j,'head':list(h),'tail':list(t),'parent':p} for j,h,t,p in a['skeleton']],'animations':['Idle','Gesture'],'validation':qa[n],'role':'Red-Wing opposing faction human pilot (S02_2)' if n=='RedWingPilot' else 'proposed original human faction captain variant; not Thorn','status':'base asset generated and pose tested; further art fidelity, runtime integration and Android playtest pending'}
open(os.path.join(P,'character_manifest.json'),'w').write(json.dumps(manifest,indent=2));open(os.path.join(P,'character_deformation_qa.json'),'w').write(json.dumps(qa,indent=2))
# studio lighting, actual render turnarounds. No camera, lights, or ground in exported GLBs.
lights=coll('StudioRenderOnly')
def light(n,loc,color,energy,size,target):
 d=bpy.data.lights.new(n,'AREA');o=bpy.data.objects.new(n,d);lights.objects.link(o);o.location=loc;d.color=color;d.energy=energy;d.shape='DISK';d.size=size;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler();return o
def camera(n,loc,target,ortho):
 d=bpy.data.cameras.new(n);o=bpy.data.objects.new(n,d);lights.objects.link(o);o.location=loc;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler();d.type='ORTHO';d.ortho_scale=ortho;return o
sc=bpy.context.scene;sc.unit_settings.system='METRIC';sc.render.engine='CYCLES';sc.cycles.samples=22;sc.cycles.use_denoising=False;sc.cycles.max_bounces=3;sc.cycles.diffuse_bounces=2;sc.cycles.glossy_bounces=1;sc.render.resolution_x=560;sc.render.resolution_y=760;sc.render.resolution_percentage=100;sc.render.image_settings.file_format='PNG';sc.render.film_transparent=False;sc.render.fps=24
sc.view_settings.view_transform='AgX';sc.view_settings.look='AgX - Medium High Contrast'
world=bpy.data.worlds.new('StudioWarmGray');sc.world=world;world.use_nodes=True;world.node_tree.nodes['Background'].inputs['Color'].default_value=(.18,.21,.23,1);world.node_tree.nodes['Background'].inputs['Strength'].default_value=.55
use_actor('RedWingPilot');sc.camera=camera('Front',(0,5,1.04),(0,0,.97),2.13)
light('SoftKey',(-2,3,3.6),(1,.84,.70),260,3,(0,0,1.2));light('Fill',(2,3,2.5),(.69,.86,1),130,2.3,(0,0,1.2));light('Rim',(0,-2,3),(.87,.90,1),220,2.5,(0,0,1.2))
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(P,'RedWing_FactionCaptain_CharacterBase_v001.blend'))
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
