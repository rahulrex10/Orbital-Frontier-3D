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
def eyes(b,alien,z):
 w='Head';skin='Alien_Shade' if alien else 'Lira_Brow';iris='Alien_Iris' if alien else 'Lira_Iris'
 for s in (-1,1):
  x=s*(.049 if not alien else .052)
  # almond volume on frontal eye sockets, modest protrusion
  eye_y=.090 if not alien else .086
  b.ellipsoid((x,eye_y,z),(.031 if not alien else .036,.011,.015 if not alien else .012),'EyeCream',w,20,10,rot=(0,s*.09,0))
  b.ellipsoid((x,eye_y+.010,z),(.0128,.005,.0128 if not alien else .0105),iris,w,16,8)
  b.ellipsoid((x,eye_y+.014,z),(.0064,.0028,.008),'Pupil',w,12,7)
  b.ellipsoid((x-.004,eye_y+.017,z+.005),(.0030,.0013,.0030),'Glint',w,10,5)
  # modeled lid curves top/bottom and brows, expressive tilt
  line(b,[(x-.030,eye_y+.004,z-.002),(x-.019,eye_y+.014,z+.012),(x,eye_y+.017,z+.016),(x+.021,eye_y+.010,z+.009),(x+.032,eye_y+.004,z-.001)],.0028,skin,w)
  line(b,[(x-.027,eye_y+.008,z-.007),(x,eye_y+.014,z-.014),(x+.026,eye_y+.007,z-.008)],.0018,'Alien_Shade' if alien else 'Lira_SkinShade',w)
  if alien:
   line(b,[(x-.031,eye_y+.004,z+.032),(x,eye_y+.008,z+.025),(x+.031,eye_y+.003,z+.037)],.0065,'Alien_Crest',w)
  else:
   line(b,[(x-.029,eye_y+.004,z+.030),(x-.008,eye_y+.013,z+.041),(x+.020,eye_y+.009,z+.035),(x+.031,eye_y+.002,z+.029)],.0045,'Lira_Brow',w)
def lira_head(b):
 w='Head'
 # stylized human head: shaped bottom jaw, raised cheeks, tapered brow and forehead
 b.loft([(1.588,0,0,.040,.043),(1.614,0,.017,.071,.072),(1.653,0,.004,.098,.086),(1.690,0,.003,.114,.098),(1.732,0,0,.116,.095),(1.770,0,-.010,.109,.096),(1.813,0,-.016,.091,.084),(1.844,0,-.019,.048,.052),(1.853,0,-.020,.012,.014)],24,'Lira_Skin',w)
 for s in (-1,1):
  b.ellipsoid((s*.115,-.005,1.679),(.027,.021,.043),'Lira_Skin',w,16,9,rot=(0,s*.2,0))
  b.ellipsoid((s*.128,.012,1.68),(.010,.007,.021),'Lira_SkinShade',w,12,7)
  b.ellipsoid((s*.135,.001,1.649),(.008,.008,.010),'BronzeRim',w,12,7)
  # cheek colour integrated into face palette; no raised cosmetic blobs
 eyes(b,False,1.715)
 # nose built from tapered bridge, tip and subtle wings, not a mask
 b.tube([(0,.089,1.705),(0,.101,1.673),(0,.106,1.664)],[.009,.011,.010],'Lira_Skin',w,12)
 b.ellipsoid((0,.105,1.665),(.017,.014,.011),'Lira_Skin',w,18,9)
 for s in [-1,1]:b.ellipsoid((s*.010,.099,1.657),(.005,.006,.004),'Lira_SkinShade',w,12,6)
 # relaxed asymmetric smile
 line(b,[(-.033,.084,1.636),(-.013,.090,1.631),(.010,.091,1.632),(.034,.082,1.64)],.0033,'Lira_Lip',w)
 b.ellipsoid((0,.086,1.626),(.021,.004,.005),'Lira_Cheek',w,12,6)
 # sculpted hair cap with a cut-away face region; lower front is above eyebrows
 n=24;vs=[];fs=[]
 for k in range(6):
  t=k/5
  for i in range(n):
   a=i*2*pi/n;front=max(0,cos(a));low=1.60+.178*front**1.6
   rr=cos(t*pi*.49)
   vs.append((.137*rr*sin(a),-.020+.113*rr*cos(a),low+(1.925-low)*t))
 # open scalloped hair lower rim, held around modeled head
 for k in range(5):
  for i in range(n):
   j=(i+1)%n;fs.append((k*n+i,k*n+j,(k+1)*n+j,(k+1)*n+i))
 fs.append(tuple(reversed(range(5*n,6*n))))
 b.mesh(vs,fs,'Lira_HairDeep',w,True)
 # side layer locks, curved and tapered rather than spiky mechanical plates
 for s in (-1,1):
  for j in range(4):
   a=j/3;x=s*(.085+.018*a);y=-.040+.055*a
   b.tube([(x*.55,y-.037,1.875),(x,y-.010,1.825),(s*(.142+.008*a),y+.006,1.733),(s*(.145+.007*a),y-.006,1.625+.055*a)], [.037,.042,.031,.004], 'Lira_Hair' if j%2 else 'Lira_HairDeep',w,10,True,.70)
  # sweeping bang falls off brow to each temple rather than covering eyes
  for j in range(3):
   x=s*(.018+.021*j)
   b.tube([(x,-.005,1.908),(s*(.052+.015*j),.075,1.864),(s*(.092+.012*j),.102,1.807),(s*(.121+.008*j),.069,1.753)], [.025,.034,.025,.003], 'Lira_HairTip' if j==0 else 'Lira_Hair',w,10,True,.68)
 # back short tapered tufts
 for j in range(5):
  x=-.086+.043*j
  b.tube([(x*.6,-.045,1.87),(x,-.118,1.79),(x*1.1,-.128,1.66),(x*.92,-.106,1.59)], [.033,.033,.024,.003],'Lira_Hair' if j%2 else 'Lira_HairDeep',w,10,True,.86)
 # goggles on brow keep the eyes unobstructed, brass lens rims + muted teal glass
 for s in (-1,1):
  x=s*.049
  b.ring((x,.126,1.826),.041,.032,.023,'Y','Bronze',w,24);b.ellipsoid((x,.145,1.826),(.031,.011,.030),'TealLens',w,20,9)
  b.ellipsoid((x-.010,.153,1.838),(.010,.003,.004),'TealGlint',w,12,6)
 b.tube([(-.012,.135,1.827),(0,.139,1.833),(.012,.135,1.827)],[.009,.010,.009],'BronzeRim',w,8)
 pts=[(.127*sin(i*2*pi/24),-.014+.109*cos(i*2*pi/24),1.826-.005*cos(i*2*pi/24)) for i in range(25)]
 line(b,pts,.010,'LeatherShade',w,10)
def lira_body(b):
 W=torso_weight
 b.loft([(.91,0,0,.175,.100),(.99,0,0,.174,.109),(1.075,0,0,.151,.093),(1.20,0,0,.165,.099),(1.34,0,.009,.204,.111),(1.43,0,.001,.213,.090),(1.48,0,-.005,.137,.062)],20,'Lira_Teal',W)
 b.loft([(1.453,0,0,.054,.049),(1.515,0,0,.057,.051),(1.572,0,.004,.046,.047),(1.622,0,.011,.043,.043),(1.641,0,.012,.035,.037)],20,'Lira_Skin',lambda v:mix('Neck','Head',(v[2]-1.565)/.07))
 # collar, work jacket seam, two chest pockets, rolled seams and badge
 b.loft([(1.43,0,0,.136,.067),(1.484,0,0,.083,.057),(1.52,0,0,.066,.051)],16,'Lira_TealShade',W)
 for s in (-1,1):
  b.patch([(s*.06,.105,1.445),(s*.141,.089,1.411),(s*.112,.112,1.372),(s*.047,.121,1.413)],'Lira_TealLight','Spine2')
  b.patch([(s*.060,.118,1.338),(s*.156,.094,1.338),(s*.153,.098,1.245),(s*.066,.115,1.245)],'Lira_TealShade','Spine1')
  b.patch([(s*.052,.122,1.342),(s*.160,.099,1.342),(s*.148,.107,1.319),(s*.062,.122,1.314)],'Lira_TealLight','Spine1')
  b.ellipsoid((s*.105,.116,1.322),(.009,.007,.009),'Bronze','Spine1',12,6)
 # front zipper + seams, belt and pouches
 line(b,[(0,.113,.995),(0,.100,1.13),(0,.111,1.26),(0,.118,1.42)],.0048,'Lira_TealShade',W)
 for s in [-1,1]:
  line(b,[(s*.143,.064,.985),(s*.128,.058,1.122),(s*.143,.075,1.26)],.0035,'Lira_Thread',W)
 b.loft([(.946,0,0,.184,.113),(1.008,0,0,.178,.114)],20,'Leather','Hips')
 b.box((0,.122,.978),(.080,.030,.055),'BronzeRim','Hips')
 b.box((0,.142,.978),(.045,.011,.029),'LeatherShade','Hips')
 for s in (-1,1):
  x=s*.143
  b.ellipsoid((x,.090,.920),(.051,.040,.070),'Leather','Hips',12,8)
  b.box((x,.126,.96),(.079,.014,.024),'LeatherShade','Hips');b.ellipsoid((x,.135,.95),(.008,.006,.008),'Bronze','Hips',10,6)
  b.box((s*.143,-.090,.940),(.077,.044,.112),'LeatherShade','Hips')
 # compact open-end spanner strapped to left hip; a mechanic's hand tool
 b.tube([(-.205,.022,.96),(-.223,.035,.85),(-.225,.045,.805)],[.016,.014,.016],'ToolMetal','Hips',10)
 for x in [-.244,-.205]:
  b.tube([(x,.045,.815),(x,.045,.778)],[.013,.011],'ToolMetal','Hips',8)
 for side,s in [('Left',-1),('Right',1)]:
  aW=limb_weight(side,'arm');legW=limb_weight(side,'leg')
  # cloth sleeve rounded broad shoulders and realistic roll
  b.ellipsoid((s*.205,0,1.441),(.070,.074,.070),'Lira_Teal',aW,16,10)
  b.tube([(s*.185,0,1.445),(s*.231,0,1.408),(s*.273,.006,1.342),(s*.314,.014,1.272)],[.071,.083,.073,.060],'Lira_Teal',aW,16,True,.92)
  b.tube([(s*.298,.012,1.296),(s*.319,.019,1.258)],[.067,.065],'Lira_TealShade',aW,16,True,.93)
  b.tube([(s*.306,.015,1.287),(s*.323,.021,1.257)],[.066,.064],'Lira_TealLight',aW,16,True,.92)
  b.tube([(s*.315,.018,1.257),(s*.337,.028,1.193),(s*.365,.034,1.103),(s*.375,.035,1.063)],[.044,.050,.034,.031],'Lira_Skin',aW,16,True,.88)
  # elbow seam and a single strap cuff 
  b.tube([(s*.365,.033,1.112),(s*.374,.034,1.082)],[.037,.037],'Leather',aW,12)
  hand(b,side,s)
  # baggy work trousers; tapered leg silhouette, folds via skinned cuffs/panels
  b.loft([(.24,s*.122,0,.066,.073),(.34,s*.121,0,.079,.084),(.48,s*.118,.007,.090,.095),(.55,s*.118,.005,.078,.087),(.67,s*.113,0,.091,.093),(.79,s*.11,0,.111,.106),(.90,s*.101,0,.107,.102),(.965,s*.093,0,.101,.095)],18,'Lira_Teal',legW)
  b.patch([(s*.118-.050,.098,.57),(s*.118+.049,.098,.57),(s*.118+.052,.101,.47),(s*.118-.047,.101,.47)],'Lira_TealShade',legW)
  # small tan patch on one leg, contrast sewn stitch; no matching generic robot plating
  if s==-1:
   b.patch([(-.16,.10,.695),(-.079,.105,.69),(-.086,.10,.605),(-.158,.11,.615)],'Lira_Patch',legW)
   for j in range(4):
    y=.113;z=.62+j*.017;line(b,[(-.161,y,z),(-.151,y,z+.005)],.0018,'Lira_Thread',legW,6)
  # boots use shape, sole, laced front and two ankle wraps
  fw=side+'Foot';b.loft([(.022,s*.124,.056,.086,.151),(.057,s*.124,.060,.085,.145),(.112,s*.124,.040,.074,.112),(.158,s*.122,.004,.071,.077),(.245,s*.121,0,.074,.077),(.296,s*.121,0,.083,.090)],16,'Leather',legW)
  b.loft([(.007,s*.125,.062,.089,.151),(.038,s*.125,.062,.091,.153)],16,'Sole',fw)
  for z in (.17,.242):b.loft([(z-.014,s*.121,.001,.078,.084),(z+.011,s*.121,.001,.079,.085)],16,'LeatherShade',legW)
  for j in range(3):
   z=.115+j*.023;line(b,[(s*.122-.023,.119-j*.013,z),(s*.122+.023,.119-j*.013,z+.004)],.0037,'BronzeRim',legW)
def alien_head(b):
 w='Head'
 b.loft([(1.59,0,.005,.035,.038),(1.620,0,.018,.058,.068),(1.66,0,.004,.087,.078),(1.709,0,0,.105,.090),(1.755,0,-.006,.118,.090),(1.798,0,-.013,.109,.085),(1.84,0,-.021,.065,.066),(1.853,0,-.025,.015,.024)],24,'Alien_Skin',w)
 # angular cheekbone planes, sharp but non-threatening
 for s in [-1,1]:
  # sculpted cheek planes are part of face loft, avoiding floating face plates
  # original lateral ear: developed 3D shell, face and inner ridge
  vs=[(s*.095,-.011,1.722),(s*.158,.006,1.744),(s*.222,.012,1.756),(s*.171,.021,1.705),(s*.103,.012,1.675),(s*.153,.028,1.717),(s*.147,-.024,1.719)]
  faces=[(0,1,5),(1,2,5),(2,3,5),(3,4,5),(4,0,5),(0,6,1),(1,6,2),(2,6,3),(3,6,4),(4,6,0)]
  b.mesh(vs,faces,['Alien_Skin','Alien_Light','Alien_Skin','Alien_Shade','Alien_Shade']+['Alien_Skin']*5,w,False)
  b.patch([(s*.115,.021,1.712),(s*.168,.023,1.737),(s*.200,.018,1.748),(s*.151,.029,1.710)],'Alien_Shade',w,.0018)
 eyes(b,True,1.724)
 # flatter nose ridge and small symmetric nostrils
 b.tube([(0,.088,1.741),(0,.097,1.699),(0,.108,1.672)],[.009,.013,.011],'Alien_Light',w,12,True,.8)
 b.ellipsoid((0,.104,1.672),(.021,.010,.012),'Alien_Skin',w,14,8)
 for s in (-1,1):b.ellipsoid((s*.011,.107,1.665),(.005,.003,.004),'Alien_Shade',w,10,6)
 line(b,[(-.026,.084,1.644),(0,.091,1.640),(.026,.084,1.644)],.003,'Alien_Lip',w,10)
 # swept cranial crest in three asymmetric lilac ridges, designed as scholarly nonhuman anatomy
 for j,x in enumerate([-.067,0,.064]):
  h=[.034,.058,.029][j]
  b.tube([(x*.75,.045,1.797),(x,-.009,1.849),(x*1.08,-.052,1.862+h*.46),(x*.90,-.145,1.865+h)], [.023,.028,.020,.002],'Alien_Crest' if j==1 else 'Alien_Light',w,10,True,.78)
 b.ellipsoid((0,-.04,1.763),(.109,.077,.102),'Alien_Crest',w,20,10)
 # thin forehead chevron distinguishing original alien face
 for s in [-1,1]:
  line(b,[(s*.052,.072,1.778),(s*.033,.087,1.790),(0,.084,1.800)],.003,'Alien_Shade',w,8)
def star(b,x,y,z,r,ma,w,back=False):
 # little four-rayed diamond embroidery, true surface geometry
 pts=[(x,y,z+r),(x+r*.22,y,z+r*.24),(x+r*.68,y,z),(x+r*.22,y,z-r*.24),(x,y,z-r),(x-r*.22,y,z-r*.24),(x-r*.68,y,z),(x-r*.22,y,z+r*.24)]
 b.patch(pts,ma,w,.0014,axis=(0,-1 if back else 1,0))
def alien_body(b):
 W=torso_weight
 # robe torso, flared robe skirt remains hip-bound; later leg animation needs cloth retarget.
 b.loft([(.17,0,0,.274,.174),(.22,0,0,.282,.176),(.40,0,0,.255,.151),(.61,0,0,.227,.136),(.80,0,0,.184,.124),(.965,0,0,.162,.102)],28,'RobeNavy','Hips')
 b.loft([(.94,0,0,.168,.108),(1.073,0,0,.141,.093),(1.22,0,.002,.157,.097),(1.35,0,0,.189,.094),(1.43,0,0,.194,.079),(1.485,0,0,.090,.055)],22,'RobeNavy',W)
 b.loft([(1.456,0,0,.051,.046),(1.525,0,0,.053,.048),(1.576,0,.003,.043,.045),(1.627,0,.012,.037,.042),(1.647,0,.013,.032,.036)],20,'Alien_Skin',lambda v:mix('Neck','Head',(v[2]-1.565)/.07))
 # contrasting panels front and back, long sweeping hem
 b.patch([(-.076,.115,.94),(.076,.115,.94),(.137,.180,.20),(-.137,.180,.20)],'RobePanel','Hips',.008)
 b.patch([(-.102,-.107,.94),(.102,-.107,.94),(.147,-.177,.21),(-.147,-.177,.21)],'RobeDeep','Hips',.006,axis=(0,-1,0))
 for s in (-1,1):
  line(b,[(s*.075,.12,.94),(s*.096,.139,.61),(s*.127,.178,.20)],.004,'RobeGoldShade','Hips',8)
  line(b,[(s*.103,-.111,.94),(s*.125,-.143,.56),(s*.147,-.182,.21)],.003,'RobeGoldShade','Hips',8)
 b.loft([(.175,0,0,.276,.175),(.198,0,0,.277,.176)],28,'RobeGoldShade','Hips')
 # soft sculpted torso mantle/capelet, collar and trim. Broad shoulder silhouette
 b.loft([(1.275,0,-.006,.235,.125),(1.34,0,-.005,.267,.130),(1.414,0,-.003,.242,.103),(1.49,0,-.003,.102,.065)],24,'RobeMantle',W)
 b.loft([(1.285,0,-.006,.238,.129),(1.302,0,-.006,.245,.132)],24,'RobeGold',W)
 b.loft([(1.46,0,0,.093,.063),(1.517,0,0,.071,.052)],16,'RobeDeep','Neck')
 for s in (-1,1):
  # conform the sewn lapel to the curved mantle instead of floating flat patches.
  def mantle_y(x,z):
   rs=[(1.275,-.006,.235,.125),(1.34,-.005,.267,.130),(1.414,-.003,.242,.103),(1.49,-.003,.102,.065)]
   for a,c in zip(rs,rs[1:]):
    if a[0]<=z<=c[0]:
     t=(z-a[0])/(c[0]-a[0]);cy=a[1]*(1-t)+c[1]*t;rx=a[2]*(1-t)+c[2]*t;ry=a[3]*(1-t)+c[3]*t
     return cy+ry*math.sqrt(max(.01,1-(x/rx)**2))
   return .1
  points=[(0,1.475),(s*.118,1.414),(s*.073,1.285),(s*.018,1.343)]
  vs=[];fs=[];sub=6
  for j in range(sub+1):
   t=j/sub
   for i in range(sub+1):
    u=i/sub;x=(1-t)*((1-u)*points[0][0]+u*points[1][0])+t*((1-u)*points[3][0]+u*points[2][0]);z=(1-t)*((1-u)*points[0][1]+u*points[1][1])+t*((1-u)*points[3][1]+u*points[2][1])
    vs.append((x,mantle_y(x,z)+.006,z))
  for j in range(sub):
   for i in range(sub):
    a=j*(sub+1)+i;fs.append((a,a+1,a+sub+2,a+sub+1))
  b.mesh(vs,fs,'RobeDeep',W,True)
  for a,c in zip(points[:2],points[1:3]):
   pts=[]
   for j in range(9):
    t=j/8;x=a[0]*(1-t)+c[0]*t;z=a[1]*(1-t)+c[1]*t;pts.append((x,mantle_y(x,z)+.009,z))
   line(b,pts,.0035,'RobeGold',W)
  # small starfield embroidery in organized original constellation motif
  for j,(x,y,z,r) in enumerate([(.133,.107,1.397,.017),(.185,.084,1.356,.015),(.128,.128,1.316,.012),(.073,.131,1.359,.010)]):
   star(b,s*x,y,z,r,'RobeGold',W)
  line(b,[(s*.133,.11,1.397),(s*.185,.087,1.356),(s*.128,.13,1.316)],.0018,'RobeGoldShade',W,6)
  # rear capelet embroidery visible in back turn
  for x,y,z,r in [(.073,-.126,1.37,.014),(.137,-.107,1.41,.017),(.175,-.100,1.34,.012)]:
   star(b,s*x,y,z,r,'RobeGold',W,True)
 # braided sash and central circular astrolabe clasp
 b.loft([(.941,0,0,.172,.111),(.997,0,0,.170,.112)],20,'RobeSash','Hips')
 b.ring((0,.127,.971),.039,.028,.018,'Y','RobeGold','Hips',24)
 b.ellipsoid((0,.129,.971),(.024,.008,.025),'InstrumentCrystal','Hips',14,8)
 for s in [-1,1]:
  b.patch([(s*.115,.080,.968),(s*.15,.078,.967),(s*.18,.125,.74),(s*.135,.130,.74)],'RobeSash','Hips')
  line(b,[(s*.151,.082,.953),(s*.179,.131,.74)],.0035,'RobeGoldShade','Hips')
 for side,s in [('Left',-1),('Right',1)]:
  aW=limb_weight(side,'arm')
  b.tube([(s*.194,0,1.42),(s*.235,.005,1.366),(s*.278,.012,1.295),(s*.315,.018,1.255)],[.061,.075,.059,.052],'RobeNavy',aW,16,True,.86)
  b.tube([(s*.311,.018,1.261),(s*.341,.025,1.196),(s*.367,.035,1.103)],[.049,.063,.043],'RobePanel',aW,16,True,.86)
  b.tube([(s*.36,.033,1.125),(s*.368,.035,1.103)],[.048,.048],'RobeGold',aW,12)
  b.tube([(s*.367,.035,1.103),(s*.375,.036,1.061)],[.031,.030],'Alien_Skin',aW,16)
  hand(b,side,s,True)
  # bare original three-toed alien feet under robe
  b.loft([(.02,s*.122,.041,.065,.087),(.075,s*.122,.037,.063,.085),(.126,s*.122,.002,.046,.049),(.25,s*.121,0,.044,.046)],14,'Alien_Skin',side+'Foot')
  for i in range(3):
   x=s*(.089+.032*i);b.ellipsoid((x,.122+.009*(i==1),.038),(.019,.052,.019),'Alien_Light',side+'ToeBase',12,6)
 # removable wrist/hand astronomer's instrument, weighted to left hand so gestures carry it.
 w='LeftHand'; c=(-.445,.115,.985)
 b.ring(c,.125,.114,.015,'Y','RobeGold',w,28);b.ring(c,.093,.084,.012,'Z','Bronze',w,24)
 b.ellipsoid(c,(.032,.031,.040),'InstrumentCrystal',w,14,9)
 for a in range(4):
  x=c[0]+.116*cos(a*pi/2);z=c[2]+.116*sin(a*pi/2)
  b.ellipsoid((x,c[1],z),(.013,.013,.013),'BronzeRim',w,10,6)
 b.tube([(-.413,.091,.96),(-.386,.069,.94)],[.013,.011],'InstrumentDark',w,8)
# create actor geometry skin and hierarchy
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
create_actor('Lira',lira_body,lira_head)
create_actor('AlienAstronomer',alien_body,alien_head,True)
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
   side='Right' if name=='Lira' else 'Left'; sign=1 if side=='Right' else -1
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
 chosen='Right' if n=='Lira' else 'Left'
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
manifest={'schema':1,'coordinate':'Blender +Z up / +Y forward; exported glTF +Y up / −Z forward; meters','source_art':['S02_1','M09_3'],'repo_reference':'docs/VANGUARD.md, docs/manifest.json, tools/wayfinder.py @ cb443892f4c947bdf0bbefca613dbf1e9610ee4e, read-only','rig_note':'Custom labelled humanoid, not stock 59-bone Vanguard; Blender GLB exports with Idle/Gesture custom clips. Full retargeting not validated; robe stays Hips-bound for base poses; separate finger articulation/cloth dynamics pending.','characters':{}}
for n,a in actors.items():
 me=a['skin'].data; bounds=[[round(min(v.co[i] for v in me.vertices),4),round(max(v.co[i] for v in me.vertices),4)] for i in range(3)]
 manifest['characters'][n]={'asset_id':'CHAR.'+n.upper()+'@v001','file':n+'_base_v001.glb','mesh':a['skin'].name,'rig':a['rig'].name,'bone_count':len(a['skeleton']),'vertex_count':a['input_vertices'],'triangles':a['triangles'],'material_count':a['materials'],'bounds_xyz_m_blender':bounds,'joints':[{'name':j,'head':list(h),'tail':list(t),'parent':p} for j,h,t,p in a['skeleton']],'animations':['Idle','Gesture'],'validation':qa[n],'role':'human mechanic' if n=='Lira' else 'original nonhuman astronomer','status':'base asset generated and pose tested; further art fidelity, runtime integration and Android playtest pending'}
open(os.path.join(P,'character_manifest.json'),'w').write(json.dumps(manifest,indent=2));open(os.path.join(P,'character_deformation_qa.json'),'w').write(json.dumps(qa,indent=2))
# studio lighting, actual render turnarounds. No camera, lights, or ground in exported GLBs.
lights=coll('StudioRenderOnly')
def light(n,loc,color,energy,size,target):
 d=bpy.data.lights.new(n,'AREA');o=bpy.data.objects.new(n,d);lights.objects.link(o);o.location=loc;d.color=color;d.energy=energy;d.shape='DISK';d.size=size;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler();return o
def camera(n,loc,target,ortho):
 d=bpy.data.cameras.new(n);o=bpy.data.objects.new(n,d);lights.objects.link(o);o.location=loc;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler();d.type='ORTHO';d.ortho_scale=ortho;return o
sc=bpy.context.scene;sc.unit_settings.system='METRIC';sc.render.engine='CYCLES';sc.cycles.samples=36;sc.cycles.use_denoising=False;sc.cycles.max_bounces=3;sc.cycles.diffuse_bounces=2;sc.cycles.glossy_bounces=1;sc.render.resolution_x=560;sc.render.resolution_y=760;sc.render.resolution_percentage=100;sc.render.image_settings.file_format='PNG';sc.render.film_transparent=False;sc.render.fps=24
sc.view_settings.view_transform='AgX';sc.view_settings.look='AgX - Medium High Contrast'
world=bpy.data.worlds.new('StudioWarmGray');sc.world=world;world.use_nodes=True;world.node_tree.nodes['Background'].inputs['Color'].default_value=(.18,.21,.23,1);world.node_tree.nodes['Background'].inputs['Strength'].default_value=.55
use_actor('Lira');sc.camera=camera('Front',(0,5,1.04),(0,0,.97),2.13)
light('SoftKey',(-2,3,3.6),(1,.84,.70),260,3,(0,0,1.2));light('Fill',(2,3,2.5),(.69,.86,1),130,2.3,(0,0,1.2));light('Rim',(0,-2,3),(.87,.90,1),220,2.5,(0,0,1.2))
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(P,'Lira_Astronomer_CharacterBase_v001.blend'))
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
