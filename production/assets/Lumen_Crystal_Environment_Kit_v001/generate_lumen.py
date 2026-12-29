"""Original modular Lumen world kit: deterministic Blender 4.3, no external models."""
import bpy, math, os, json, random
from mathutils import Vector, Matrix
from math import sin,cos,pi,sqrt
BASE=os.path.dirname(os.path.abspath(__file__))
random.seed(1411)
bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete(use_global=False)
for col in list(bpy.data.collections):
    if col.name!='Collection': bpy.data.collections.remove(col)
root=bpy.context.scene.collection
def coll(n):
    c=bpy.data.collections.new(n);root.children.link(c);return c
kit=coll('Kit_ENV_LUMEN_CRYSTAL_v001')
collections={}
instances={}
assets={}
# display palette, deliberately restrained (linear conversion for authored sRGB)
def srgb(a): return a/12.92 if a<=0.04045 else ((a+0.055)/1.055)**2.4
def mat(n,h,rough=.78,metal=0,em=0):
    c=[srgb(int(h[i:i+2],16)/255) for i in (0,2,4)]
    m=bpy.data.materials.new(n);m.diffuse_color=(*c,1);m.use_nodes=True
    bs=m.node_tree.nodes.get('Principled BSDF')
    bs.inputs['Base Color'].default_value=(*c,1);bs.inputs['Roughness'].default_value=rough
    bs.inputs['Metallic'].default_value=metal
    bs.inputs['Emission Color'].default_value=(*c,1);bs.inputs['Emission Strength'].default_value=em
    return m
materials={}
for n,h,r,m,e in [
 ('SlateDeep','263240',.85,0,0),('SlateFace','3A4D5B',.82,0,0),('SlateRim','607181',.76,0,0),
 ('BasaltBlue','202633',.87,0,0),('CrystalDark','315D79',.52,.12,0),
 ('CrystalMid','4F8CA3',.48,.12,0),('CrystalLight','89B8C6',.44,.10,0),
 ('CrystalSnow','CEE8E6',.53,.04,0),('IceFloor','8CB5BA',.72,0,0),
 ('IceVein','C2E2D9',.67,0,.04),('TealTint','46888D',.6,.05,0),
 ('BronzeDeep','73523C',.61,.4,0),('Bronze','AC8152',.51,.34,0),('BronzeRim','D4B778',.48,.32,0),
 ('GoldLine','DFC486',.55,.24,.1),('PrismLine','7ECFC0',.42,.08,.30),
 ('PortalCore','558EA4',.55,.05,.50),('MirrorDeep','242938',.42,.20,0),('MirrorFace','4F5D76',.40,.20,0),
 ('MirrorSilver','ABBACB',.35,.19,0),('MoonCream','BBA789',.96,0,0),('MoonLight','E1D1AB',.95,0,0),
 ('MoonBlue','B5CBD6',.96,0,0),('MoonStone','7C98A7',.92,0,0),
 ('DarkMetal','384552',.56,.3,0),('BeaconCore','B2DCD4',.35,0,.65)]:
 materials[n]=mat(n,h,r,m,e)
class B:
    def __init__(self): self.v=[];self.f=[];self.m=[]
    def mesh(self,v,f,m):
        offset=len(self.v);self.v.extend([tuple(a) for a in v]);self.f.extend([tuple(i+offset for i in x) for x in f]);self.m+=([m]*len(f) if isinstance(m,str) else m)
    def box(self,center,size,material):
        x,y,z=center; a,b,c=[k/2 for k in size]
        v=[(x+i*a,y+j*b,z+k*c) for k in (-1,1) for j in (-1,1) for i in (-1,1)]
        self.mesh(v,[(0,2,3,1),(4,5,7,6),(0,1,5,4),(2,6,7,3),(0,4,6,2),(1,3,7,5)],material)
    def beam(self,start,end,r,material,sides=8,r2=None):
        a,b=Vector(start),Vector(end); axis=(b-a).normalized()
        t=axis.cross(Vector((0,0,1)))
        if t.length<.001: t=axis.cross(Vector((0,1,0)))
        t.normalize();u=axis.cross(t).normalized();r2=r if r2 is None else r2
        v=[a+r*(cos(i*2*pi/sides)*t+sin(i*2*pi/sides)*u) for i in range(sides)]+[b+r2*(cos(i*2*pi/sides)*t+sin(i*2*pi/sides)*u) for i in range(sides)]
        f=[tuple(reversed(range(sides))),tuple(range(sides,sides*2))]+[(i,(i+1)%sides,(i+1)%sides+sides,i+sides) for i in range(sides)]
        self.mesh(v,f,material)
    def chamfer(self,center,sx,sy,height,bevel,side,top):
        x,y,z=center;a=sx/2;b=sy/2;t=min(bevel,a*.49,b*.49)
        pts=[(-a+t,-b),(a-t,-b),(a,-b+t),(a,b-t),(a-t,b),(-a+t,b),(-a,b-t),(-a,-b+t)]
        v=[(x+i,y+j,z+k) for k in (0,height) for i,j in pts];f=[tuple(reversed(range(8))),tuple(range(8,16))]+[(i,(i+1)%8,(i+1)%8+8,i+8) for i in range(8)]
        self.mesh(v,f,[side,top]+[side]*8)
    def ring(self,center,outer,inner,thick,axis,base,face,seg=32,start=0,end=2*pi):
        # four rows along outer/inner radii; authored axis Y or Z.
        closed=abs(end-start-2*pi)<1e-5;count=seg if closed else seg+1
        def p(theta,r,d):
            x,y,z=center
            if axis=='Y':return (x+r*cos(theta),y+d,z+r*sin(theta))
            return (x+r*cos(theta),y+r*sin(theta),z+d)
        v=[]
        for d in (-thick/2,thick/2):
            for r in (outer,inner):v += [p(start+(end-start)*i/seg,r,d) for i in range(count)]
        f=[];ma=[]
        for i in range(seg):
            j=(i+1)%count
            f += [(i,j,count+j,count+i),(2*count+i,3*count+i,3*count+j,2*count+j),(i,2*count+i,2*count+j,j),(count+i,count+j,3*count+j,3*count+i)]
            ma += [face,face,base,base]
        if not closed:
            f += [(0,count,3*count,2*count),(seg,2*count+seg,3*count+seg,count+seg)];ma += [base,base]
        self.mesh(v,f,ma)
    def round_disc(self,center,r,h,side,top,sides=16):
        x,y,z=center;v=[(x+r*cos(i*2*pi/sides),y+r*sin(i*2*pi/sides),z+k) for k in (0,h) for i in range(sides)]
        f=[tuple(reversed(range(sides))),tuple(range(sides,2*sides))]+[(i,(i+1)%sides,(i+1)%sides+sides,i+sides) for i in range(sides)]
        self.mesh(v,f,[side,top]+[side]*sides)
    def rock(self,center,rx,ry,h,seed,colors,tip=False,sides=7,tilt=(0,0)):
        rr=random.Random(seed);x,y,z=center;angles=[2*pi*i/sides+rr.uniform(-.1,.1) for i in range(sides)]
        base=[rr.uniform(.78,1.10) for i in range(sides)]
        rows=[(0,1.0),(.18,.94),(.53,.83),(.80,.63),(1,.05 if tip else .45)]
        v=[]
        for zz,r in rows:
            for i,a in enumerate(angles):
                sc=base[i]*r*rr.uniform(.92,1.08)
                v.append((x+rx*cos(a)*sc+tilt[0]*zz,y+ry*sin(a)*sc+tilt[1]*zz,z+h*zz+rr.uniform(-.03,.03)*h*(0 if zz in (0,1) else 1)))
        f=[tuple(reversed(range(sides))),tuple(range((len(rows)-1)*sides,len(rows)*sides))];ma=[colors[0],colors[-1]]
        for k in range(len(rows)-1):
            for i in range(sides):
                j=(i+1)%sides;a=k*sides+i;b=k*sides+j;c=(k+1)*sides+j;d=(k+1)*sides+i
                f.extend([(a,b,c),(a,c,d)])
                idx=min(len(colors)-1,max(0,k+(i%3==0)-1))
                ma += [colors[idx],colors[min(len(colors)-1,idx+(i%3==1))]]
        self.mesh(v,f,ma)
    def crystal(self,start,top,r,seed,mirror=False,sides=6):
        a,b=Vector(start),Vector(top);axis=(b-a).normalized();t=axis.cross(Vector((0,0,1)))
        if t.length<.001:t=axis.cross(Vector((0,1,0)))
        t.normalize();u=axis.cross(t).normalized(); rr=random.Random(seed);n=sides
        offsets=[rr.uniform(.8,1.2) for i in range(n)];angles=[2*pi*i/n+rr.uniform(-.12,.12) for i in range(n)]
        v=[]
        for k,fac in [(0,.62),(.10,1),(.76,.90)]:
            for i in range(n):v.append(a+(b-a)*k+r*fac*offsets[i]*(cos(angles[i])*t+sin(angles[i])*u))
        v.append(b)
        colors=['MirrorDeep','MirrorFace','MirrorSilver'] if mirror else ['CrystalDark','CrystalMid','CrystalLight','CrystalSnow']
        f=[tuple(reversed(range(n)))];ma=[colors[0]]
        for j in range(2):
            for i in range(n):
                k=(i+1)%n; f.extend([(j*n+i,j*n+k,(j+1)*n+k),(j*n+i,(j+1)*n+k,(j+1)*n+i)]); ma += [colors[i%len(colors)],colors[(i+(j==1))%len(colors)]]
        for i in range(n): f.append((2*n+i,2*n+(i+1)%n,3*n));ma.append(colors[(i+1)%len(colors)])
        self.mesh(v,f,ma)
    def sphere(self,center,r,colors,seed=0,sub=2):
        # lat-long faceted triangular mesh with deterministic material distribution
        rr=random.Random(seed);x,y,z=center;n=12 if sub==1 else 20;m=8 if sub==1 else 12
        v=[(x,y,z-r)];f=[];ma=[]
        for j in range(1,m):
            ph=-pi/2+pi*j/m
            for i in range(n):
                a=2*pi*i/n;rad=r*(.965+rr.random()*.07)
                v.append((x+rad*cos(ph)*cos(a),y+rad*cos(ph)*sin(a),z+rad*sin(ph)))
        v.append((x,y,z+r));last=len(v)-1
        for i in range(n):f.append((0,1+(i+1)%n,1+i));ma.append(colors[i%len(colors)])
        for j in range(m-2):
            for i in range(n):
                a=1+j*n+i;b=1+j*n+(i+1)%n;c=b+n;d=a+n;f.extend([(a,b,c),(a,c,d)]);ma.extend([colors[rr.randrange(len(colors))] for _ in range(2)])
        for i in range(n):f.append((last,1+(m-2)*n+i,1+(m-2)*n+(i+1)%n));ma.append(colors[(i+j)%len(colors)])
        self.mesh(v,f,ma)
def create_mesh(name,b,collection):
    m=bpy.data.meshes.new(name+'_mesh');m.from_pydata(b.v,[],b.f); m.update()
    # all polygon orientation is explicitly modeled, verify normals; use flat faceted geometry.
    used=list(dict.fromkeys(b.m))
    for k in used:m.materials.append(materials[k])
    for poly,k in zip(m.polygons,b.m):poly.material_index=used.index(k)
    obj=bpy.data.objects.new(name,m);collection.objects.link(obj)
    m.calc_loop_triangles()
    return obj
def define(code,node,b,collision,missions):
    ident='ENV.LUMEN_CRYSTAL.'+code+'@v001';o=create_mesh(node,b,kit)
    o['asset_id']=ident;o['collision']=collision
    dims=[round(v,3) for v in (max(v[0] for v in b.v)-min(v[0] for v in b.v),max(v[1] for v in b.v)-min(v[1] for v in b.v),max(v[2] for v in b.v)-min(v[2] for v in b.v))]
    assets[node]={'id':ident,'version':'v001','node':node,'file':'lumen_modular_kit.glb','dimensions_xyz_m':dims,'triangles':len(o.data.loop_triangles),'coordinate':'Blender Z-up authoring; glTF +Y up; meters','origin':'local base center; kit grid translation reset when cloning','collision':collision,'missions':missions,'source':'Original local procedural geometry; approved Lumen references','status':'exported/QA candidate; no game integration'}
    return o
def put(name,node,loc,scale=1,rot=(0,0,0)):
    c=collections[name];src=bpy.data.objects[node];o=bpy.data.objects.new(node+'_%03d'%len(instances[name]),src.data);c.objects.link(o);o.location=loc;o.scale=(scale,)*3 if isinstance(scale,(float,int)) else scale;o.rotation_euler=rot;o['asset_id']=assets[node]['id'];instances[name].append(o);return o
# 20+ distinct reusable assets (no character/vehicle models)
b=B();b.crystal((0,0,0),(.20,-.2,3.4),.56,2);define('CRYSTAL.SPIRE','P_LumenCrystalSpire',b,'static cylinder/hull',['M09','M16'])
b=B();b.crystal((0,0,0),(0,.2,2.7),.52,3)
for i in range(5):
 a=i*2*pi/5;b.crystal((.38*cos(a),.38*sin(a),0),(.85*cos(a),.8*sin(a),1.2+.4*(i%3)),.28,10+i)
define('CRYSTAL.CLUSTER','P_LumenCrystalCluster',b,'static hull',['M09','M04','M16'])
b=B(); b.crystal((0,0,0),(.9,.15,5.8),1.15,40,True,5); b.crystal((.24,-.44,.3),(-1.7,-.70,3.0),.43,32,True,5);define('CRYSTAL.MIRROR_SPLINTER','P_LumenMirrorSplinter',b,'obstacle hull',['M16'])
b=B();b.rock((0,0,0),4.0,3.4,10.2,61,['BasaltBlue','SlateDeep','SlateFace','SlateRim'],False,8,(.6,-.4));define('TERRAIN.CLIFF_SPIRE','P_LumenCliffSpire',b,'static hull',['M04','M09','M16'])
b=B();b.rock((0,0,0),3.2,3.4,4.1,22,['BasaltBlue','SlateDeep','SlateFace','SlateRim'],False,8,(.5,.3));define('TERRAIN.LEDGE_ROCK','P_LumenLedgeRock',b,'static hull',['M04','M09'])
b=B();b.chamfer((0,0,0),4,4,.5,.18,'CrystalDark','IceFloor')
b.box((0,0,.505),(3.63,.035,.009),'IceVein');b.box((0,0,.505),(.035,3.63,.009),'IceVein')
for x in [-1.82,1.82]:b.box((x,0,.44),(.12,3.64,.06),'CrystalLight')
define('ARCH.CRYSTAL_TERRACE','P_LumenCrystalTerrace',b,'walkable top',['M09'])
b=B()
# rising stair in +Y, origin bottom edge toward center by -2.1. y range -2.1..2.1; top 1.68
for i in range(8):
 y=-2.1+(i+.5)*.525; h=(i+1)*.21
 b.box((0,y,h/2),(3.6,.525,h),'IceFloor' if i%2 else 'CrystalLight')
 b.box((0,y-.23,h+.003),(3.55,.045,.008),'IceVein')
define('ARCH.CRYSTAL_STAIRS','P_LumenCrystalStairs',b,'8 individual walkable steps',['M09'])
b=B();b.chamfer((0,0,0),4,6,.45,.10,'SlateDeep','IceFloor')
for x in (-1.76,1.76): b.box((x,0,.455),(.14,5.85,.012),'PrismLine')
for y in (-2,0,2): b.box((0,y,.452),(3.52,.025,.008),'CrystalLight')
define('ARCH.BRIDGE_DECK','P_LumenBridgeDeck',b,'walkable top',['M04','M09'])
b=B()
for x in (-1.95,0,1.95):
 b.box((x,0,.42),(.16,.19,.84),'BronzeDeep')
 b.box((x,0,.85),(.25,.23,.12),'BronzeRim')
b.beam((-2,0,.82),(2,0,.82),.075,'BronzeRim',6); b.beam((-2,0,.38),(2,0,.38),.05,'Bronze',6)
define('ARCH.GUARDRAIL','P_LumenGuardrail',b,'barrier',['M04','M09'])
b=B();b.round_disc((0,0,0),5,.45,'BronzeDeep','SlateFace',26); b.ring((0,0,.452),4.90,4.65,.018,'Z','Bronze','BronzeRim',32); b.ring((0,0,.452),3.9,3.84,.018,'Z','BronzeDeep','GoldLine',32)
for i in range(8):
 a=2*pi*i/8;b.beam((.7*cos(a),.7*sin(a),.459),(4.6*cos(a),4.6*sin(a),.459),.025,'GoldLine',4)
define('ARCH.OBSERVATORY_DISK','P_LumenObservatoryDisk',b,'walkable top',['M09'])
b=B();b.round_disc((0,0,0),1.1,.32,'BronzeDeep','Bronze',12);b.beam((0,0,.32),(0,0,1.8),.42,'BronzeDeep',8,.3);b.round_disc((0,0,1.79),.75,.25,'Bronze','BronzeRim',12)
# armillary rings around luminous central poly
b.ring((0,0,3.8),1.66,1.52,.08,'Y','BronzeDeep','BronzeRim',40);b.ring((0,0,3.8),1.32,1.24,.08,'Z','BronzeDeep','Bronze',32)
# second ring in XZ angled via transform subgroup
tmp=B();tmp.ring((0,0,0),1.49,1.4,.075,'Y','Bronze','BronzeRim',32)
M=Matrix.Rotation(math.radians(67),3,'X')@Matrix.Rotation(math.radians(30),3,'Z');b.mesh([M@Vector(v)+Vector((0,0,3.8)) for v in tmp.v],tmp.f,tmp.m)
b.crystal((0,0,3.25),(0,0,4.38),.46,42);define('OBSERVATORY.ARMILLARY','P_LumenArmillary',b,'static pedestal',['M09'])
b=B()
# round vertical gate with substantial bronze and azurite rings, aperture empty
b.ring((0,0,5.55),5.05,4.4,.68,'Y','SlateDeep','BronzeDeep',32)
b.ring((0,-.37,5.55),4.91,4.76,.18,'Y','Bronze','BronzeRim',32)
b.ring((0,-.46,5.55),4.53,4.43,.12,'Y','PrismLine','PrismLine',40)
b.ring((0,.39,5.55),4.97,4.83,.15,'Y','BronzeDeep','Bronze',32)
for i in range(8):
 a=i*pi/4;x=4.88*cos(a);z=5.55+4.88*sin(a)
 b.chamfer((x,0,z-.25),.45,.95,.5,.10,'DarkMetal','BronzeRim')
 for k in (-1,1): b.box((x,k*.50,z),(.30,.17,.30),'PrismLine')
define('MECHANISM.PRISM_GATE_RING','P_LumenPrismGateRing',b,'annulus; colliders near frame, aperture clear',['M04','M18'])
b=B();b.chamfer((0,0,0),2.4,2.3,.32,.16,'SlateDeep','SlateRim');b.chamfer((0,0,.32),1.9,1.9,4.7,.22,'SlateFace','SlateRim')
for y in (-.98,.98):
 b.box((0,y,2.75),(.32,.16,4.2),'BronzeDeep'); b.box((0,y+(1 if y>0 else -1)*.10,2.75),(.06,.10,3.70),'PrismLine')
b.chamfer((0,0,5.02),2.2,2.2,.38,.15,'BronzeDeep','BronzeRim');define('ARCH.GATE_BUTTRESS','P_LumenGateButtress',b,'static box',['M04'])
b=B();b.chamfer((0,0,0),1.4,1.4,.22,.14,'SlateDeep','Bronze')
b.chamfer((0,0,.22),1.05,1.05,.5,.1,'BronzeDeep','BronzeRim')
b.crystal((0,0,.72),(.10,0,2.7),.43,28);b.ring((0,0,.85),.55,.43,.14,'Z','BronzeDeep','BronzeRim',12)
define('PROP.PRISM_PYLON','P_LumenPrismPylon',b,'static base',['M04','M09','M16'])
b=B();b.round_disc((0,0,0),3.5,.40,'SlateDeep','SlateFace',16);b.ring((0,0,.403),3.30,3.16,.015,'Z','TealTint','PrismLine',24)
b.ring((0,0,.404),2.55,2.48,.012,'Z','BronzeDeep','BronzeRim',24)
for i in range(4):
 a=pi/2*i;b.beam((2.8*cos(a),2.8*sin(a),.412),(3.12*cos(a),3.12*sin(a),.412),.08,'PrismLine',6)
define('ARCH.LANDING_PAD','P_LumenLandingPad',b,'walkable disk',['M09','M13'])
b=B();b.rock((0,0,0),2,1.7,2.8,20,['MoonStone','MoonBlue','IceFloor','CrystalSnow'],False,7,(.18,.03));define('TERRAIN.CRYSTAL_MOON_ROCK','P_LumenMoonRock',b,'static hull',['M09','M13'])
b=B();b.sphere((0,0,2),2,['MoonStone','MoonBlue','MoonBlue','CrystalSnow'],25,2);define('ORBIT.COLD_MOON','P_LumenColdMoon',b,'far celestial scenery',['M13','M16'])
b=B();b.sphere((0,0,2),2,['BronzeDeep','MoonCream','MoonCream','MoonLight'],26,2);define('ORBIT.WARM_MOON','P_LumenWarmMoon',b,'far celestial scenery',['M13','M16'])
b=B();b.round_disc((0,0,0),.9,.17,'BronzeDeep','Bronze',12);b.ring((0,0,.175),.78,.71,.03,'Z','Bronze','GoldLine',24)
for i in range(6):
 a=2*pi*i/6; b.beam((.15*cos(a),.15*sin(a),.183),(.65*cos(a),.65*sin(a),.183),.017,'GoldLine',4)
b.crystal((0,0,.17),(0,0,.58),.13,19);define('PROP.STAR_MAP','P_LumenStarMap',b,'interaction marker',['M09'])
b=B()
# open observatory arch with jambs; inside is empty, use repeated trimesh supports
for x in (-2.25,2.25):
 b.chamfer((x,0,0),.63,.86,3.25,.1,'SlateDeep','BronzeDeep')
 b.box((x,-.44,1.66),(.13,.05,2.8),'BronzeRim')
b.ring((0,0,3.15),2.56,1.94,.66,'Y','SlateDeep','BronzeDeep',20,0,pi)
b.ring((0,-.38,3.15),2.49,2.34,.11,'Y','Bronze','BronzeRim',20,0,pi)
define('ARCH.OBSERVATORY_APERTURE','P_LumenObservatoryAperture',b,'pillar/frame only',['M09'])
b=B();b.chamfer((0,0,0),4,1.10,.85,.15,'SlateDeep','SlateRim')
for x in (-1.7,0,1.7):b.chamfer((x,0,.85),.31,1.2,.52,.05,'BronzeDeep','Bronze')
b.box((0,0,1.02),(3.7,.18,.11),'BronzeRim');define('ARCH.OBSERVATORY_WALL','P_LumenObservatoryWall',b,'barrier',['M09','M04'])
b=B();b.chamfer((0,0,0),2,2,.45,.18,'SlateDeep','SlateFace');b.beam((0,0,.45),(0,0,3.15),.25,'DarkMetal',8,.13)
b.ring((0,0,2.68),.78,.68,.11,'Y','BronzeDeep','BronzeRim',18); b.crystal((0,0,2.30),(0,0,3.18),.22,11)
for x in [-.64,.64]:b.beam((x,0,.45),(0,0,2),.07,'Bronze',4)
define('PROP.ORBIT_RELAY','P_LumenOrbitRelay',b,'static hull',['M13','M16'])
b=B();b.chamfer((0,0,0),3.9,3.9,.3,.3,'SlateDeep','SlateFace')
for x in [-1.55,1.55]:b.box((x,0,.304),(.055,3.22,.012),'PrismLine')
b.box((0,0,.304),(.04,3.22,.012),'BronzeRim')
define('ARCH.PRISM_CAUSEWAY','P_LumenPrismCauseway',b,'walkable top',['M04','M13'])
b=B();b.chamfer((0,0,0),2.4,2.4,.36,.13,'SlateDeep','SlateFace');b.chamfer((0,0,.36),1.6,1.6,3.8,.21,'SlateDeep','SlateRim');b.chamfer((0,0,4.16),2.3,2.3,.40,.15,'SlateFace','BronzeDeep')
define('ARCH.BRIDGE_SUPPORT','P_LumenBridgeSupport',b,'static hull',['M04','M09'])
# build grid
for i,(node,a) in enumerate(assets.items()):
    o=bpy.data.objects[node];o.location=((i%6)*13,(i//6)*15,0);o['kit_layout']='reset transform for placement'
# create scene collections & proxies
proxy_coll={}
proxies={}
def scene(name):
 collections[name]=coll(name+'_Beauty');proxy_coll[name]=coll(name+'_Collisions');instances[name]=[];proxies[name]=[]
def proxy(n,name,c,size,typ,rot=0):
 b=B();b.box((0,0,0),size,'SlateRim');o=create_mesh(name,b,proxy_coll[n]);o.location=c;o.rotation_euler.z=rot
 o['collision_type']=typ
 proxies[n].append({'node':name,'type':typ,'blender_center':list(c),'blender_size_xyz':list(size),'gltf_center':[c[0],c[2],-c[1]],'gltf_size_xyz':[size[0],size[2],size[1]],'rotation_about_y':rot,'source':'authored conservative proxy'})
 return o
# Lumen observatory. Walk path from south to north with continuous slab and 8 steps
scene('M09_Observatory')
N='M09_Observatory'
# path Y centers -14,-10,-6 then stairs from -4 to .2; disk near +5.2. 
for i,y in enumerate([-14,-10,-6]):
 put(N,'P_LumenCrystalTerrace',(0,y,1.7))
 proxy(N,f'COL_M09_Terrace_{i}',(0,y,1.95),(3.92,4,.5),'walkable')
 # rocks beneath terrace sides, not intersect walking surface
 for x in [-3.3,3.3]: put(N,'P_LumenLedgeRock',(x,y-.2,-3.15),(.72,.75,1.0),rot=(0,0,.4*i))
stair_origin=(-0.0,-1.9,2.20)
put(N,'P_LumenCrystalStairs',stair_origin)
for i in range(8):
 y=stair_origin[1]-2.1+(i+.5)*.525;h=(i+1)*.21
 proxy(N,f'COL_M09_Stair_{i}',(0,y,2.2+h/2),(3.60,.525,h),'walkable')
# top terrace at center +2.2, extends .2 to 4.2. bottom=3.38 top=3.88. stair last top 3.88.
put(N,'P_LumenCrystalTerrace',(0,2.2,3.38))
proxy(N,'COL_M09_UpperTerrace',(0,2.2,3.63),(3.92,4,.50),'walkable')
# disk extends y=4.0..14.0, top continuous 3.88
put(N,'P_LumenCrystalTerrace',(0,4.45,3.38),(1,.25,1))
proxy(N,'COL_M09_DiskConnector',(0,4.45,3.63),(3.92,1.0,.5),'walkable')
put(N,'P_LumenObservatoryDisk',(0,9,3.43))
# disk proxy approximate safe landing central rectangle, no unwalkable circle overreach
proxy(N,'COL_M09_DiskEntry',(0,5.85,3.655),(3.50,3.45,.45),'walkable')
proxy(N,'COL_M09_DiskInner',(0,9.3,3.655),(6.25,4.0,.45),'walkable')
put(N,'P_LumenArmillary',(0,10.05,3.88));proxy(N,'COL_M09_Armillary',(0,10.05,4.53),(2.08,2.08,1.3),'static')
put(N,'P_LumenStarMap',(-2.20,8.45,3.88));proxy(N,'COL_M09_StarMap',(-2.2,8.45,4.12),(1.7,1.7,.48),'interact')
# Observatory arch backdrop behind armillary not over route
for i,x in enumerate([-6,-0.,6]):
 put(N,'P_LumenObservatoryAperture',(x,14.2,3.88),1.12)
 for off in [-2.25,2.25]:
  proxy(N,f'COL_M09_Aperture_{i}_{off}',(x+off*1.12,14.2,5.5),(.72,.98,3.24),'static')
for x in (-5.2,5.2):
 put(N,'P_LumenObservatoryWall',(x,10.3,3.88),1,(0,0,pi/2))
 proxy(N,f'COL_M09_Wall_{x}',(x,10.3,4.5),(1.1,4,1.24),'barrier')
 for y in [6.7,13.3]:
  put(N,'P_LumenPrismPylon',(x*.86,y,3.88))
  proxy(N,f'COL_M09_Pylon_{x}_{y}',(x*.86,y,4.7),(1.35,1.35,1.65),'static')
for y in [-14,-10,-6]:
 for x in [-1.95,1.95]:
  put(N,'P_LumenGuardrail',(x,y,2.20),1,(0,0,pi/2));proxy(N,f'COL_M09_Rail_{x}_{y}',(x,y,2.63),(.22,4,.86),'barrier')
# separate non-walkable cliffs & crystals frame foreground, icy faceted volumes
for xside in [-1,1]:
 for j,y in enumerate([2.7,8.3,13.9]):
  put(N,'P_LumenCrystalSpire',(xside*(5.0+(.7*j)),y,1.6),(1.45,1.45,1.8+j*.18),(0,0,.8*j))
  put(N,'P_LumenCrystalCluster',(xside*(4.4+.6*j),y-.7,1.8),1.27,(0,0,.45*j))
 for i,y in enumerate(range(-19,19,5)):
  x=xside*(6.8+random.uniform(.35,2.8))
  put(N,'P_LumenCliffSpire',(x,y,-3.4),(.8+random.random()*.40,.9,random.uniform(.70,1.25)),(0,0,random.uniform(0,pi)))
  if i%2==0: put(N,'P_LumenCrystalCluster',(xside*5.4,y+1,-.65),random.uniform(1.0,1.6),(0,0,random.random()*pi))
 for i in range(6):
  y=-14+i*5; put(N,'P_LumenMoonRock',(xside*(4.65+random.random()*.6),y,-2.3),random.uniform(.5,.85),(0,0,random.random()*pi))
# Build visually complete supporting mountainous observatory base and a layered rear skyline.
for sx in (-1,1):
 for j in range(4):
  put(N,'P_LumenLedgeRock',(sx*(2.15+j*.90),8.6+j*.28,-1.4),(.75,.84,1.25),(0,0,.33*j))
 for j in range(5):
  put(N,'P_LumenCliffSpire',(sx*(3.3+j*3.9),21+((j%2)*2.8),-4.0),(.96,.73,1.20+j*.10),(0,0,.6*j))
  put(N,'P_LumenCrystalSpire',(sx*(3.9+j*3.5),18.7+j*.8,2.4),(2.0,1.7,2.55+j*.12),(0,0,.37*j))
# floor terrain foundation lower below route
bb=B();bb.box((0,2,-4.25),(37,51,.65),'BasaltBlue');o=create_mesh('M09_FloorBed',bb,collections[N]); instances[N].append(o)
proxy(N,'COL_M09_ResetVolume',(0,1,-6.0),(37,50,1.0),'reset_volume')
# M04 Gate: straight landing causeway, branch ledges at tall ring
scene('M04_PrismGate');N='M04_PrismGate'
for i,y in enumerate([-14,-10.1,-6.2,-2.3,1.6]):
 put(N,'P_LumenPrismCauseway',(0,y,4.0))
 proxy(N,f'COL_M04_Causeway_{i}',(0,y,4.15),(3.80,3.90,.30),'walkable')
 if i%2==0: put(N,'P_LumenBridgeSupport',(0,y,-.46),(1,1,.98))
for y in [-10.10,-6.20,-2.30,1.60]:
 for side in [-1,1]:
  put(N,'P_LumenGuardrail',(side*1.94,y,4.30),.96,(0,0,pi/2))
  proxy(N,f'COL_M04_Rail_{side}_{y}',(side*1.94,y,4.7),(.20,3.86,.8),'barrier')
# gate ring base must align aperture with causeway; base +0.9? center 5.55+3.0=8.55, inside lowest 4.15.
# center aperture 8.85, inner bottom 4.45, walkway 4.3 (0.15 lip); set base 2.95 -> 8.5; inner bottom 4.1.
put(N,'P_LumenPrismGateRing',(0,2.0,2.95))
# gate columns outside route each side; model puts support to floor to cliff
for x in (-5.15,5.15):
 put(N,'P_LumenGateButtress',(x,2.20,2.7),1.2)
 proxy(N,f'COL_M04_Buttress_{x}',(x,2.2,5.8),(2.8,2.7,6.0),'static')
 put(N,'P_LumenPrismPylon',(x*.64,-2.5,2.3),1.2)
# frame colliders near side columns and high cap; design aperture flight clear
proxy(N,'COL_M04_Gate_Left',(-4.85,2.0,8.5),(1.1,.86,5.0),'static')
proxy(N,'COL_M04_Gate_Right',(4.85,2.0,8.5),(1.1,.86,5.0),'static')
proxy(N,'COL_M04_Gate_Upper',(0,2.0,13.14),(5.0,.85,.95),'static')
for xside in [-1,1]:
 for i,y in enumerate(range(-19,15,6)):
  x=xside*(8.1+random.random()*3.5)
  put(N,'P_LumenCliffSpire',(x,y,-5), (1.2,.95,1.18+random.random()*.3), (0,0,random.random()*pi))
  if i%2==0:put(N,'P_LumenCrystalCluster',(xside*6.4,y,-.2),random.uniform(1.1,1.8))
# Gate is flanked by rocky monoliths and explicit stone footings under side terraces.
for side in (-1,1):
 for j in range(5):
  put(N,'P_LumenCliffSpire',(side*(8+j*2.6),15+(j%2)*4,-5),(.74,.95,1.25+j*.05),(0,0,.52*j))
  put(N,'P_LumenCrystalSpire',(side*(7.4+j*2.3),10+(j%2)*3,2.4),(1.3,1.3,1.2+j*.04),(0,0,j*.33))
# gate side scenic refuge ledges
for x in [-5.9,5.9]:
 put(N,'P_LumenLedgeRock',(x,0,-1),(1.18,1.45,1.38))
 put(N,'P_LumenCrystalTerrace',(x,-1.0,4.3),1)
# route continuation through gate onto final pad; last causeway y=1.60 ends at3.55; next y=5.5 starts3.55
for i,y in enumerate([5.50,9.40]):
 put(N,'P_LumenPrismCauseway',(0,y,4.0)); proxy(N,f'COL_M04_BeyondGate_{i}',(0,y,4.15),(3.80,3.90,.30),'walkable')
put(N,'P_LumenLandingPad',(0,13.9,3.90))
proxy(N,'COL_M04_LandingPad',(0,13.25,4.10),(3.50,3.8,.40),'walkable')
proxy(N,'COL_M04_Reset',(0,1,-7.5),(38,45,1),'reset_volume')
# M13 / M16 cosmic flight-only environment. open corridor + far binary moons. Debris stays off a 6m wide corridor.
scene('M13_M16_OrbitalCrystals');N='M13_M16_OrbitalCrystals'
# drift asteroids at sides, clear center, random orientations. Flight axis +Y. no player or vehicles.
for side in (-1,1):
 for i,y in enumerate(range(-18,31,7)):
  x=side*(8+random.random()*6);z=random.uniform(-3,3)
  s=random.uniform(.70,1.45)
  put(N,'P_LumenMirrorSplinter',(x,y,z),s,(random.uniform(-.45,.45),random.uniform(-.45,.45),random.uniform(-pi,pi)))
  # conservative solid AABB cover; no center lane overlap
  proxy(N,f'COL_FLIGHT_Shard_{side}_{i}',(x,y,z+2.2*s),(3.6*s,3.6*s,6.8*s),'obstacle')
  put(N,'P_LumenLedgeRock',(x+side*2,y+.6,z-2.1),(.85,.7,.55),(0,0,random.random()*pi))
  if i%2==0:
   put(N,'P_LumenCrystalCluster',(x+side*2,y+1.8,z-.7),1.2,(.15,0,random.random()*pi))
# sparse drifting shards near perimeter never within corridor
for i in range(20):
 side=-1 if i%2 else 1;x=side*random.uniform(15,26);y=random.uniform(-24,39);z=random.uniform(-11,14)
 put(N,'P_LumenMirrorSplinter',(x,y,z),random.uniform(.25,.75),(random.uniform(-1.6,1.6),random.uniform(-1,1),random.uniform(-pi,pi)))
# relay staging rocks on far side
for i,(x,y,z) in enumerate([(-10,18,-5),(12,22,-3)]):
 put(N,'P_LumenOrbitRelay',(x,y,z+2.1),1.15,(0,0,.3*i)); put(N,'P_LumenLandingPad',(x,y,z+1.8),1.10)
 proxy(N,f'COL_FLIGHT_Relay_{i}',(x,y,z+3),(3.2,3.2,3.5),'obstacle')
# twin distant moons, scaled in scene, no colliders; position relative camera
put(N,'P_LumenColdMoon',(-14,72,12),5.2)
put(N,'P_LumenWarmMoon',(20,82,10),6.8)
# orbit lines intentionally scene decoration, sparse thin matte metal-blue ribbons far away
bb=B();tmp=B();tmp.ring((0,0,0),21,20.82,.045,'Z','MirrorFace','CrystalLight',96);tmp.ring((0,0,0),18,17.88,.045,'Z','CrystalDark','PrismLine',96); M=Matrix.Rotation(math.radians(22),3,'X')@Matrix.Rotation(math.radians(-10),3,'Z');bb.mesh([M@Vector(v)+Vector((0,58,4.5)) for v in tmp.v],tmp.f,tmp.m)
o=create_mesh('M13_OrbitGuideDecor',bb,collections[N]);instances[N].append(o);o['collision']='none; visual route marker'
# Sparse far-field star geometry, not a flat sky image.
bb=B();rr=random.Random(241)
for i in range(92):
 x=rr.uniform(-88,88);z=rr.uniform(-24,72);sz=rr.uniform(.055,.19);y=rr.uniform(138,186)
 bb.mesh([(x,y,z+sz),(x-sz,y,z),(x,y+sz,z),(x+sz,y,z),(x,y-sz,z),(x,y,z-sz)],[(0,1,2),(0,2,3),(0,3,4),(0,4,1),(5,2,1),(5,3,2),(5,4,3),(5,1,4)],'BeaconCore')
o=create_mesh('M13_StarsFar',bb,collections[N]);instances[N].append(o);o['collision']='none'
# export selection
def export(path,objs):
 bpy.ops.object.select_all(action='DESELECT')
 for o in objs: o.select_set(True)
 bpy.ops.export_scene.gltf(filepath=os.path.join(BASE,path),export_format='GLB',use_selection=True,export_extras=True,export_apply=False,export_yup=True)
def arrange_visibility(which):
 for name,c in collections.items():c.hide_render=(name!=which)
 for c in proxy_coll.values():c.hide_render=True
 kit.hide_render=True
# export all real geometry and standalone collisions
export('lumen_modular_kit.glb',[bpy.data.objects[n] for n in assets])
files={}
for name,c in collections.items():
 stem={'M09_Observatory':'m09_lumen_observatory','M04_PrismGate':'m04_prism_gate','M13_M16_OrbitalCrystals':'m13_m16_orbital_crystals'}[name]
 export(stem+'_scene.glb',instances[name])
 export(stem+'_collisions.glb',list(proxy_coll[name].objects))
 files[name]={'scene':stem+'_scene.glb','collision':stem+'_collisions.glb','render':stem+'_preview.png','objects':len(instances[name]),'triangles':sum(len(o.data.loop_triangles) for o in instances[name]),'collision_nodes':len(proxies[name]),'collision_proxies':proxies[name]}
# save manifest before render
manifest={'schema':1,'pack':'ENV.LUMEN_CRYSTAL@v001','coordinate':'Blender Z-up, glTF +Y up; meters','assets':list(assets.values()),'scenes':files,
 'source_art':['M04_0','M09_0','M09_2','M09_3','M13_3','M16_0','M16_1','M16_2','S01_4','S01_6'],
 'routes':{'M09_Observatory':{'spawn_gltf':[0,2.20,14],'walk_target_gltf':[-1.6,3.88,-9],'stair_rise_m':.21,'stair_run_m':.525,'armillary_gltf':[0,3.88,-10.05],'star_map_gltf':[-2.2,3.88,-8.45]},
'M04_PrismGate':{'spawn_gltf':[0,4.3,14],'flight_aperture_center_gltf':[0,8.5,-2],'clear_inner_radius_m':4.4,'walk_target_gltf':[0,4.3,-13.4]},
'M13_M16_OrbitalCrystals':{'flight_spawn_gltf':[0,0,18],'flight_target_gltf':[0,0,-32],'lane_clear_half_width_m':4.5}},
 'notes':['Actual Blender-authored environment geometry, not user-supplied art planes.','M09 and M04 walkable centerline is a production blockout; full capsule/input/physics/device tests pending. M13/M16 corridor is flight-only scenery and proxy geometry.','Terrain dressing outside authored pathways is not walkable by design.']}
open(os.path.join(BASE,'lumen_asset_manifest.json'),'w').write(json.dumps(manifest,indent=2))
open(os.path.join(BASE,'lumen_environment_catalog.json'),'w').write(json.dumps({'schema':1,'completed_packs':['ENV.LUMEN_CRYSTAL@v001'],'asset_count':len(assets),'assets':list(assets.values())},indent=2))
# real Blender render camera and lights; no included dummies or vehicles.
light_col=coll('RenderOnly_Lights')
def light(name,type,loc,color,energy,size=5,target=(0,0,0)):
 d=bpy.data.lights.new(name,type);o=bpy.data.objects.new(name,d);light_col.objects.link(o);o.location=loc;d.color=color; d.energy=energy
 if type=='AREA': d.shape='DISK';d.size=size
 if type=='SUN':d.angle=.25
 o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
 return o
def camera(name,loc,target,lens):
 d=bpy.data.cameras.new(name);o=bpy.data.objects.new(name,d);light_col.objects.link(o);o.location=loc;d.lens=lens;d.clip_end=300;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler();return o
scene=bpy.context.scene;scene.unit_settings.system='METRIC';scene.render.engine='CYCLES'
scene.cycles.samples=40;scene.cycles.use_denoising=False;scene.cycles.max_bounces=3;scene.cycles.diffuse_bounces=2;scene.cycles.glossy_bounces=1
scene.render.resolution_x=1100;scene.render.resolution_y=660;scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG';scene.render.film_transparent=False
scene.view_settings.view_transform='AgX';scene.view_settings.look='AgX - Medium High Contrast'
world=bpy.data.worlds.new('Lumen_Indigo_Atmosphere');scene.world=world;world.use_nodes=True
bg=world.node_tree.nodes.get('Background')
render_configs={
'M09_Observatory':{'camera':((6.2,-23.5,9.8),(0.2,7.0,6.1),39),'bg':(.061,.09,.17),'strength':.50,'lights':[('Key','AREA',(-5,-4,17),(.70,.90,1),2900,9,(0,5,3)),('Soft Gold','AREA',(4,12,12),(1,.71,.42),1450,7,(0,8,4)),('Ice Edge','AREA',(10,-13,8),(.51,.85,1),800,5,(0,-2,3))]},
'M04_PrismGate':{'camera':((6.3,-27,14.0),(0,1.9,7.9),37),'bg':(.18,.24,.30),'strength':.66,'lights':[('Sun','SUN',(-9,-13,18),(1,.83,.62),1.85,3,(0,0,4)),('Cyan fill','AREA',(4,3,11),(.57,.95,1),650,4,(0,1,6))]},
'M13_M16_OrbitalCrystals':{'camera':((0,-28,3.8),(0,34,7.8),30),'bg':(.012,.018,.035),'strength':.18,'lights':[('Sun','SUN',(-17,-17,19),(.65,.83,1),2.1,4,(0,5,0)),('Warm rim','AREA',(10,15,6),(1,.65,.40),1600,9,(8,10,0)),('Icy key','AREA',(-8,-6,10),(.58,.89,1),1700,10,(-9,6,3))]}}
# save one editable source containing all three scenes in collections and kit.
arrange_visibility('M09_Observatory')
c=camera('M09_Render_Camera',*render_configs['M09_Observatory']['camera']);scene.camera=c
bg.inputs['Color'].default_value=(*render_configs['M09_Observatory']['bg'],1);bg.inputs['Strength'].default_value=render_configs['M09_Observatory']['strength']
for args in render_configs['M09_Observatory']['lights']:light(*args)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(BASE,'lumen_environment.blend'))
# render selected scenes; camera/light collections are not exported to any GLB
for name,conf in render_configs.items():
 arrange_visibility(name)
 for obj in list(light_col.objects):bpy.data.objects.remove(obj,do_unlink=True)
 scene.camera=camera(name+'_Camera',*conf['camera']);bg.inputs['Color'].default_value=(*conf['bg'],1);bg.inputs['Strength'].default_value=conf['strength']
 for args in conf['lights']:light(*args)
 scene.render.filepath=os.path.join(BASE,files[name]['render']);bpy.ops.render.render(write_still=True)
print('LUMEN EXPORT COMPLETE',len(assets),sum(a['triangles'] for a in assets.values()))
