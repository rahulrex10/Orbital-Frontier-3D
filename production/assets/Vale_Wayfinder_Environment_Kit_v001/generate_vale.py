"""Original environment assets for Choir Below / Vale Prime / Wayfinder.
Runs Blender 4.3.2 headlessly; produces a packed editable .blend, independent GLB
kits/scenes/collision exports, per-asset catalog, preview cameras and QA.
No downloaded models, textures or third-party geometry.
"""
import bpy, math, random, json, os, sys
from pathlib import Path
from mathutils import Vector
from mathutils.bvhtree import BVHTree

OUT=Path(__file__).resolve().parent
R=random.Random(7314)
TAU=2*math.pi
bpy.ops.wm.read_factory_settings(use_empty=True)
# Stable matte palette, warm stone / cold volcanic stone / aged metal, no bloom.
PALETTE={
 "Sandstone":(.27,.145,.071),"HoneyTrim":(.54,.317,.145),"Limestone":(.42,.30,.19),"SandJoint":(.135,.085,.052),
 "DarkVault":(.115,.085,.071),"Bronze":(.27,.13,.061),"Copper":(.43,.22,.09),"Steel":(.076,.09,.10),
 "Basalt":(.061,.068,.083),"BasaltFace":(.102,.107,.118),"SlateEdge":(.172,.175,.184),"BasaltJoint":(.032,.034,.046),
 "Teal":(.07,.35,.33),"TealGuide":(.04,.56,.50),"OrangeGuide":(.74,.255,.052),"GoldRune":(.60,.32,.08),
 "Magma":(.64,.14,.025),"MagmaDark":(.24,.028,.009),"PaleSand":(.42,.295,.15),"DryRock":(.19,.136,.08),
 "Dust":(.13,.12,.095),"Void":(.014,.02,.026),"AmberStone":(.35,.185,.076),"FarMountain":(.16,.27,.29),"FarPeak":(.22,.36,.38)
}
MATS={}
for name,c in PALETTE.items():
    m=bpy.data.materials.new(name)
    m.diffuse_color=(*c,1)
    m.use_nodes=True
    bs=m.node_tree.nodes.get("Principled BSDF")
    bs.inputs["Base Color"].default_value=(*c,1)
    bs.inputs["Roughness"].default_value=.84 if "Guide" not in name else .55
    if name in {"Copper","Bronze","Steel"}: bs.inputs["Metallic"].default_value=.30
    emission={"TealGuide":0.6,"OrangeGuide":0.65,"GoldRune":0.22,"Magma":1.0,"MagmaDark":0.12}.get(name,0)
    if emission:
        bs.inputs["Emission Color"].default_value=(*c,1);bs.inputs["Emission Strength"].default_value=emission
    MATS[name]=m

class MeshBuilder:
    def __init__(self): self.v=[]; self.f=[]; self.m=[]
    def poly(self,verts,faces,materials):
        o=len(self.v);self.v.extend(verts)
        self.f.extend([tuple(i+o for i in f) for f in faces])
        self.m.extend(materials if isinstance(materials,list) else [materials]*len(faces))
    def box(self,c,s,m,b=0.,edge=None):
        x,y,z=c; dx,dy,dz=[a/2 for a in s]; b=min(b,dx*.28,dy*.28,dz*.45)
        if b<1e-6:
            v=[(x+i*dx,y+j*dy,z+k*dz) for k in [-1,1] for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]]
            self.poly(v,[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],m);return
        verts=[]
        for l,zz in enumerate([z-dz,z-dz+b,z+dz-b,z+dz]):
            X=dx-(b if l in (0,3) else 0);Y=dy-(b if l in (0,3) else 0)
            q=max(b*.65,.001)
            for a,d in [(-X+q,-Y),(X-q,-Y),(X,-Y+q),(X,Y-q),(X-q,Y),(-X+q,Y),(-X,Y-q),(-X,-Y+q)]:verts.append((x+a,y+d,zz))
        f=[tuple(reversed(range(8))),tuple(range(24,32))]; ms=[m,m]
        for l in range(3):
            for a in range(8):
                k=(a+1)%8; f.append((l*8+a,l*8+k,(l+1)*8+k,(l+1)*8+a));ms.append(edge if edge and (l!=1 or a%2) else m)
        self.poly(verts,f,ms)
    def tube(self,c,r,zlen,m,n=10,r2=None,edge=None):
        x,y,z=c; r2=r if r2 is None else r2; v=[]
        for zz,rr in [(z,r),(z+zlen,r2)]:
            for i in range(n):
                a=TAU*i/n;v.append((x+rr*math.cos(a),y+rr*math.sin(a),zz))
        f=[tuple(reversed(range(n))),tuple(range(n,n*2))]; ms=[m,edge or m]
        for i in range(n):f.append((i,(i+1)%n,(i+1)%n+n,i+n));ms.append(edge if edge and i%4==0 else m)
        self.poly(v,f,ms)
    def wedge(self,center,rin,rout,lo,hi,depth,m,accent=None,segments=3):
        # XZ plane extruded along Y. Ring is front-to-back readable.
        x,y,z=center; v=[]
        for yy in (-depth/2,depth/2):
            for rr in (rin,rout):
                for i in range(segments+1):
                    a=lo+(hi-lo)*i/segments
                    v.append((x+math.cos(a)*rr,y+yy,z+math.sin(a)*rr))
        q=segments+1;f=[];ms=[]
        for i in range(segments):
            j=i+1
            for face,mm in [((i,j,q+j,q+i),m),((2*q+i,3*q+i,3*q+j,2*q+j),m),((q+i,q+j,3*q+j,3*q+i),accent or m),((i,2*q+i,2*q+j,j),m)]:
                f.append(face);ms.append(mm)
        f.extend([(0,q,3*q,2*q),(q-1,2*q-1,4*q-1,3*q-1)]);ms.extend([m,m])
        self.poly(v,f,ms)
    def rock(self,c,s,mat,edge=None,n=8,rings=4,seed=0):
        rng=random.Random(seed);x,y,z=c; sx,sy,sz=s;v=[]
        for k in range(rings):
            t=k/(rings-1);radius=(.78 if k==0 else (.70 if k==rings-1 else 1.0))
            for i in range(n):
                a=TAU*i/n + (.10*(k%2)); rr=radius*rng.uniform(.88,1.13)
                v.append((x+math.cos(a)*sx*.5*rr,y+math.sin(a)*sy*.5*rr,z+t*sz+(rng.uniform(-.04,.04)*sz if k not in (0,rings-1) else 0)))
        f=[tuple(reversed(range(n))),tuple(range((rings-1)*n,rings*n))];ms=[mat,edge or mat]
        for k in range(rings-1):
            for i in range(n):
                a=k*n+i;b=k*n+(i+1)%n;cc=b+n;d=a+n
                f.extend([(a,b,cc),(a,cc,d)]);ms.extend([mat,edge if edge and rng.random()<.36 else mat])
        self.poly(v,f,ms)
    def beam(self,p1,p2,w,d,m,edge=None):
        # rectangular beam along arbitrary 3D line
        p=Vector(p1);q=Vector(p2);v=q-p
        if v.length<1e-6:return
        n=v.normalized();a=n.cross(Vector((0,0,1)))
        if a.length<1e-6:a=n.cross(Vector((0,1,0)))
        a.normalize();b=n.cross(a).normalized()
        vs=[tuple(k+a*(i*w/2)+b*(j*d/2)) for k in (p,q) for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]]
        self.poly(vs,[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],[m,m,m,edge or m,m,m])
    def mesh(self,name):
        mesh=bpy.data.meshes.new(name);mesh.from_pydata(self.v,[],self.f);mesh.update()
        unique=list(dict.fromkeys(self.m))
        for mm in unique:mesh.materials.append(MATS[mm])
        idx={v:i for i,v in enumerate(unique)}
        for p,mm in zip(mesh.polygons,self.m):p.material_index=idx[mm];p.use_smooth=False
        mesh.validate(verbose=False)
        return mesh

ASSETS={}; META={}
def asset(name,category,b,style,collision,variants=""):
    mesh=b.mesh(name)
    # Mesh validation uses actual triangle count, and keeps object pivot local.
    mesh.calc_loop_triangles()
    mins=[min(v.co[i] for v in mesh.vertices) for i in range(3)];maxs=[max(v.co[i] for v in mesh.vertices) for i in range(3)]
    id=f"ENV.VALE_WAYFINDER.{category}.{name.upper()}@v001"
    ASSETS[name]=mesh;META[name]={"id":id,"node":name,"version":"v001","style":style,"collision":collision,"triangles":len(mesh.loop_triangles),"materials":[m.name for m in mesh.materials],"dimensions_xyz_m":[round(b-a,3) for a,b in zip(mins,maxs)],"aabb_local_m":[[round(k,3) for k in mins],[round(k,3) for k in maxs]],"coordinate":"Blender Z-up; glTF +Y up; meters","origin":"local authored origin; inspect local AABB before snapping","variants":variants,"source":"Original authored procedural geometry from approved concept references","status":"prototype export; not game integrated"}
def A(name,cat,style,collision,fn,variants=""):
    b=MeshBuilder();fn(b);asset(name,cat,b,style,collision,variants)
# Choir: clean exact module dimensions 3.6 x 6 m. Visual top at z=.50.
def deck(b,base,edge,detail,w=3.6,L=6):
    b.box((0,0,.25),(w,L,.5),base,0)
    b.box((0,0,.035),(w+.14,L,.07),edge,.02)
    for side in (-1,1):
        b.box((side*(w/2-.11),0,.54),(.22,L,.09),detail,.018)
        for y in (-2.25,-.75,.75,2.25):b.box((side*(w/2-.25),y,.515),(.045,.55,.035),edge,.004)
    for y in (-1.5,0,1.5):
        b.box((0,y,.503),(w-.55,.035,.006),edge)
def choir_deck(b):deck(b,"Limestone","SandJoint","HoneyTrim")
A("P_ChoirDeck","CHOIR","warm vaulted stone","walkable top z=.50",choir_deck)
def choir_bridge(b):
    choir_deck(b)
    for side in (-1,1):
        for y in (-2.4,-.8,.8,2.4):
            b.box((side*1.64,y,.91),(.18,.24,.76),"Sandstone",.035,"HoneyTrim")
            b.box((side*1.64,y,1.30),(.30,.34,.14),"HoneyTrim",.025)
        b.box((side*1.64,0,1.18),(.20,6,.16),"HoneyTrim",.04)
        b.beam((side*1.57,-2.9,-.2),(side*1.57,2.9,-.2),.24,.26,"Bronze")
    for y in (-2,0,2): b.box((0,y,-.13),(3.3,.38,.5),"Sandstone",.035,"SandJoint")
A("P_ChoirBridge","CHOIR","warm","walkable top and side rails",choir_bridge)
def pillar(b,base="Sandstone"):
    for z,s in [(0.15,(1.85,1.85,.30)),(.45,(1.48,1.48,.3)),(1.0,(1.22,1.22,.8)),(5.8,(1.4,1.4,.32)),(6.08,(1.8,1.8,.28))]:b.box((0,0,z),s,base,.06,"HoneyTrim")
    b.box((0,0,3.42),(1.10,1.10,4.1),base,.10,"HoneyTrim")
    for side in (-1,1):
        b.box((side*.56,0,3.3),(.09,.3,3.7),"DarkVault",.01)
        b.box((0,side*.56,3.3),(.30,.09,3.7),"DarkVault",.01)
    b.box((0,0,1.5),(1.28,1.28,.16),"Bronze",.025)
    b.box((0,0,5.35),(1.28,1.28,.16),"Bronze",.025)
A("P_ChoirPillar","CHOIR","warm","static base/pillar",pillar)
def arch(b,stone="Sandstone",trim="HoneyTrim",metal="Bronze",r=3.1,thick=.66,spring=3.2):
    for side in (-1,1):
        x=side*(r+thick/2)
        b.box((x,0,spring/2),(thick,1.15,spring),stone,.10,trim)
        b.box((x,0,.23),(thick+.38,1.42,.46),trim,.08)
        b.box((x,0,spring-.07),(thick+.30,1.42,.26),metal,.06)
    for i in range(13):
        lo=math.pi*i/13+.015;hi=math.pi*(i+1)/13-.015
        b.wedge((0,0,spring),r,r+thick,lo,hi,1.16,stone,trim,2)
        b.wedge((0,-.62,spring),r+.10,r+.26,lo,hi,.16,trim,None,2)
        b.wedge((0,.62,spring),r+.45,r+.59,lo,hi,.12,metal,None,2)
A("P_ChoirVaultArch","CHOIR","warm","pillar proxies; arch open",arch)
def inverted(b):
    for z,r in [(0,.8),(-.35,.66),(-.7,.5),(-1.1,.38),(-1.7,.23)]:
        b.tube((0,0,z-.40),r,.4,"Sandstone",8,r2=r*.88,edge="HoneyTrim")
    b.tube((0,0,-2.35),.10,.65,"Bronze",8,r2=.22)
    b.tube((0,0,-2.57),.06,.25,"GoldRune",8,r2=.13)
A("P_InvertedVaultFinial","CHOIR","warm","overhead static",inverted)
def resonance(b):
    b.box((0,0,.16),(1.5,1.5,.32),"DarkVault",.08,"Bronze")
    b.tube((0,0,.32),.62,.33,"Bronze",8,r2=.48,edge="Copper")
    b.tube((0,0,.65),.42,2.28,"DarkVault",8,r2=.42,edge="Steel")
    b.tube((0,0,2.93),.50,.18,"Bronze",8,r2=.45,edge="Copper")
    b.tube((0,0,3.11),.36,.7,"HoneyTrim",6,r2=.10,edge="GoldRune")
    for a in range(4):
        ang=TAU*a/4;x=.40*math.cos(ang);y=.40*math.sin(ang)
        b.box((x,y,1.68),(.10,.10,1.7),"TealGuide",.012)
    b.tube((0,0,2.68),.48,.11,"GoldRune",8)
A("P_ResonancePillar","CHOIR","warm stone / teal cues","static pedestal",resonance)
def balcony(b):
    for i in range(5):
        lo=i*math.pi/10+.005;hi=(i+1)*math.pi/10-.005
        b.wedge((0,0,0),4.0,6.3,lo,hi,1.0,"Sandstone","HoneyTrim",2)
        b.wedge((0,-.54,0),4.0,4.18,lo,hi,.25,"HoneyTrim","Bronze",2)
A("P_VaultCurvedBalcony","CHOIR","warm","arc ledge; place bespoke deck proxy if used",balcony)
def choir_wall(b):
    b.box((0,0,3.3),(6,1.6,6.6),"DarkVault",.16,"Sandstone")
    for row in range(5):
        zz=.76+row*1.26
        for k in range(4):
            xx=(k-1.5)*1.48+(0.12 if row%2 else 0)
            b.box((xx,-.83,zz),(1.38,.20,1.14),"Sandstone",.06,"HoneyTrim")
    for x in (-2.84,2.84): b.box((x,-1.03,3.30),(.30,.40,6.6),"HoneyTrim",.045)
A("P_ChoirWallPanel","CHOIR","warm","static wall",choir_wall)
def altar(b):
    b.box((0,0,.2),(2.4,1.7,.4),"SandJoint",.06,"HoneyTrim")
    b.box((0,0,.62),(1.9,1.3,.55),"Limestone",.12,"HoneyTrim")
    b.box((0,0,.97),(2.14,1.5,.16),"Bronze",.04,"Copper")
    b.box((0,-.01,1.08),(.9,.67,.08),"TealGuide",.02)
A("P_ResonanceConsole","CHOIR","warm","interactive prop; no scripted state",altar)
def rail(b):
    b.box((0,0,.17),(.24,2.95,.34),"HoneyTrim",.04)
    for y in (-1.15,0,1.15): b.box((0,y,.56),(.20,.22,.75),"Sandstone",.035,"HoneyTrim")
    b.box((0,0,.96),(.28,2.95,.19),"HoneyTrim",.035)
A("P_VaultRail","CHOIR","warm","barrier",rail)
# Vale: volcanic ledges, ribs, mechanical rings and independent destructible fragments.
def basalt_ledge(b):
    b.rock((0,0,-3.5),(3.7,5.8,3.75),"Basalt","BasaltFace",n=8,rings=5,seed=102)
    deck(b,"BasaltFace","BasaltJoint","SlateEdge")
    for y in (-2.15,2.15):b.box((0,y,.09),(3.5,.18,.12),"Steel",.025)
A("P_ValeRescueLedge","VALE","cool volcanic stone","walkable top z=.50",basalt_ledge)
def basalt_bridge(b):
    deck(b,"BasaltFace","Steel","SlateEdge")
    for side in (-1,1):
        b.box((side*1.59,0,.76),(.20,5.9,.44),"Steel",.04,"SlateEdge")
        for y in (-2.4,-.9,.9,2.4):b.box((side*1.59,y,.91),(.24,.31,.67),"Steel",.04,"Copper")
        b.box((side*1.59,0,1.235),(.22,5.9,.15),"Steel",.03,"Copper")
    for y in (-2.4,0,2.4):b.box((0,y,-.17),(3.7,.30,.4),"Steel",.04)
A("P_ValeMaintenanceBridge","VALE","cool steel and slate","walkable top and barrier",basalt_bridge)
def cave(b,seed=10,scale=(7,6,12)):
    b.rock((0,0,0),scale,"Basalt","BasaltFace",n=8,rings=6,seed=seed)
    for k in range(3):
        z=scale[2]*(.2+.25*k)
        b.rock((.8*(k-1),-.71,z),(scale[0]*.76,scale[1]*.73,scale[2]*.22),"BasaltFace","SlateEdge",n=7,rings=3,seed=seed+k+3)
A("P_ValeCliffA","VALE","dark","static terrain",lambda b:cave(b,12))
A("P_ValeCliffB","VALE","dark","static terrain",lambda b:cave(b,53,(6.2,7.5,15.5)))
def ceiling(b):
    b.rock((0,0,0),(8.8,8.6,4.2),"Basalt","BasaltFace",n=9,rings=4,seed=116)
    b.rock((-.6,-1.2,3.1),(4.5,3.1,1.6),"BasaltFace","SlateEdge",n=7,rings=3,seed=225)
A("P_ValeCeilingSlab","VALE","dark overhead jagged rock","static roof; no gameplay collider yet",ceiling)
def rib(b):
    # Center origin of vertical ring at z=7.0, radius 8.2. Open flight lane.
    for i in range(12):
        a0=i*TAU/12+.022;a1=(i+1)*TAU/12-.022
        b.wedge((0,0,0),8.12,8.73,a0,a1,1.5,"BasaltJoint","SlateEdge",3)
        b.wedge((0,-.83,0),8.22,8.44,a0,a1,.14,"Steel","Copper",3)
    for i in (1,4,7,10):
        a=i*TAU/12
        b.wedge((0,-.93,0),8.04,8.64,a-.06,a+.06,.32,"Copper","Bronze",2)
A("P_ValeShaftRib","VALE","dark metallic rib","static annular opening; flight lane center clear",rib)
def ringsegment(b):
    for interval in range(3):
        lo=(interval)*math.pi/9+.018;hi=(interval+1)*math.pi/9-.018
        b.wedge((0,0,0),7.15,8.19,lo,hi,1.12,"BasaltFace","SlateEdge",3)
        b.wedge((0,-.64,0),7.36,7.68,lo,hi,.15,"Bronze","Copper",3)
        b.wedge((0,-.76,0),7.44,7.52,lo+.028,hi-.028,.065,"TealGuide",None,3)
        b.wedge((0,.64,0),7.70,7.96,lo,hi,.15,"Steel","Copper",3)
A("P_ValeCoreRingSector","VALE","bronze/blackstone, limited teal","static annular sector; repeat 6x at 60 degrees","" if False else ringsegment,"six sectors around local Y axis")
def core_marker(b):
    b.box((0,0,.24),(1.1,1.1,.48),"Steel",.05,"Copper")
    b.box((0,0,.57),(.72,.72,.20),"Bronze",.05)
    b.tube((0,0,.67),.26,1.35,"Steel",6,r2=.19,edge="SlateEdge")
    b.tube((0,0,2.02),.28,.28,"OrangeGuide",6,r2=.12)
    for d in (-1,1):b.box((d*.23,0,1.44),(.08,.17,1.10),"Copper",.014)
A("P_ValeExitBeacon","VALE","orange navigation cue","interactive marker; no scripted state",core_marker)
def broken_panel(b):
    b.poly([(-1.4,-.7,0),(1.30,-.6,0),(1.0,.33,0),(.67,.8,0),(-.74,.6,0),(-1.45,.32,0),(-1.4,-.7,.26),(1.1,-.61,.31),(1.0,.33,.13),(.67,.8,.34),(-.74,.6,.23),(-1.45,.32,.18)],
           [(5,4,3,2,1,0),(6,7,8,9,10,11),(0,1,7,6),(1,2,8,7),(2,3,9,8),(3,4,10,9),(4,5,11,10),(5,0,6,11)],["Steel","BasaltFace","Steel","Copper","Steel","Steel","Copper","Steel"])
    b.beam((-1.10,-.1,.36),(.72,.12,.40),.075,.14,"Copper")
A("P_ValeBrokenPanel","VALE","detached broken panel","dressing / future breakable collider",broken_panel)
def broken_rock(b):b.rock((0,0,0),(2.4,2.2,1.8),"Basalt","SlateEdge",n=7,rings=3,seed=887)
A("P_ValeBrokenRock","VALE","faceted rubble","static/dressing or breakable",broken_rock)
def escape_arch(b):arch(b,"BasaltFace","SlateEdge","Copper",r=5.9,thick=.8,spring=2.1)
A("P_ValeEscapeArch","VALE","blackstone portal","side pillar proxies; center clear",escape_arch)
def hatch(b):
    b.box((0,0,.28),(3.4,2.9,.56),"Steel",.07,"Copper")
    for side in (-1,1):
        b.box((side*1.48,0,.65),(.35,2.7,.18),"Bronze",.04)
        b.box((side*1.30,0,.59),(.09,2.1,.025),"OrangeGuide")
    b.box((0,0,.57),(2.20,1.88,.013),"BasaltFace")
A("P_ValePlatformHatch","VALE","matte metal hatch","interactive lid; no script",hatch)
def magma(b):
    b.poly([(-4,-3,0),(4,-3,0),(4,3,0),(-4,3,0)],[(0,1,2,3)],"MagmaDark")
    for i in range(4):
        y=-2.8+i*1.65
        b.poly([(-3.8,y,.03),(-.4,y+.18,.03),(1.1,y+.65,.03),(3.8,y+.28,.03),(3.7,y+.53,.03),(.7,y+.86,.03),(-.45,y+.52,.03),(-3.8,y+.25,.03)],[tuple(range(8))],"Magma")
A("P_ValeMagmaStrip","VALE","restrained molten basal plane","nonwalkable hazard proxy later",magma)
# Wayfinder: intentionally reused silhouette, warm stone, broad arch.
def wayfinder_sector(b):
    for i in range(3):
        lo=i*math.pi/9+.022;hi=(i+1)*math.pi/9-.022
        b.wedge((0,0,0),4.50,5.61,lo,hi,1.22,"PaleSand","HoneyTrim",3)
        b.wedge((0,-.70,0),4.58,4.87,lo,hi,.17,"HoneyTrim","Bronze",3)
        b.wedge((0,-.82,0),4.67,4.76,lo+.04,hi-.04,.055,"GoldRune",None,2)
        if i==1:b.wedge((0,-.84,0),5.04,5.66,lo+.02,hi-.02,.40,"Sandstone","HoneyTrim",3)
A("P_WayfinderGateSector","WAYFINDER","warm ancient rubble gate","static annular",wayfinder_sector,"repeat six sectors")
def way_deck(b):deck(b,"PaleSand","SandJoint","HoneyTrim")
A("P_WayfinderDeck","WAYFINDER","warm desert ruin","walkable top z=.50",way_deck)
def way_pier(b):
    b.box((0,0,.3),(3.8,3.0,.6),"DryRock",.10,"PaleSand")
    b.box((0,0,1.12),(3.05,2.22,1.05),"Sandstone",.10,"HoneyTrim")
    b.box((0,0,1.92),(3.45,2.6,.55),"PaleSand",.07,"HoneyTrim")
A("P_WayfinderPier","WAYFINDER","warm desert stone","static structural base",way_pier)
def way_rubble(b):
    for i,(x,y) in enumerate([(-.66,-.55),(.3,.58),(.70,-.36),(-.5,.4)]):b.rock((x,y,0),(1.0,.85,.45+i*.11),"PaleSand","Sandstone",n=6,rings=3,seed=i+56)
A("P_WayfinderRubble","WAYFINDER","warm ruins","dressing",way_rubble)

def newscene(name):
    s=bpy.data.scenes.new(name)
    s.unit_settings.system='METRIC';s.unit_settings.scale_length=1
    w=bpy.data.worlds.new(name+"_World");w.use_nodes=True;s.world=w
    return s
def coll(scene,name):
    c=bpy.data.collections.new(name);scene.collection.children.link(c);return c
def put(c,name,loc=(0,0,0),rot=(0,0,0),scale=(1,1,1),tag=""):
    o=bpy.data.objects.new(f"{name}_{tag}" if tag else name,ASSETS[name])
    c.objects.link(o);o.location=loc;o.rotation_euler=rot;o.scale=scale;o["asset_id"]=META[name]["id"]
    return o
def pbox(c,name,loc,dims,m="Basalt",kind="static"):
    b=MeshBuilder();b.box((0,0,0),dims,m)
    o=bpy.data.objects.new(name,b.mesh(name));c.objects.link(o);o.location=loc;o["collision_kind"]=kind
    return o
def ring_proxy(c,name,center,rin,rout,depth):
    b=MeshBuilder()
    for i in range(24):b.wedge((0,0,0),rin,rout,TAU*i/24,TAU*(i+1)/24,depth,"Basalt",None,1)
    o=bpy.data.objects.new(name,b.mesh(name));c.objects.link(o);o.location=center;o["collision_kind"]="static";return o
def route(s,c,proxy,name,ys,x,z,assetlist):
    path=[]
    for i,(y,an) in enumerate(zip(ys,assetlist)):
        put(c,an,(x,y,z-.50),tag=f"{name}_{i:02d}")
        pbox(proxy,f"COL_{name}_Walk_{i:02d}",(x,y,z-.25),(3.6,6.0,.50),kind="walkable")
        if an.endswith("Bridge"):
            for side in (-1,1):pbox(proxy,f"COL_{name}_Rail_{i}_{side}",(x+side*1.64,y,z+.42),(.28,6.0,.84),kind="barrier")
        path.append({"asset":an,"center_blender_xyz_m":[x,y,z],"half_width":1.8,"half_length":3.0,"proxy":f"COL_{name}_Walk_{i:02d}"})
    return path
def light(s,name,typ,loc,energy,color,size,target=None):
    data=bpy.data.lights.new(name,typ);o=bpy.data.objects.new(name,data);s.collection.objects.link(o);o.location=loc
    data.energy=energy;data.color=color
    if typ=="AREA":data.shape='DISK';data.size=size
    if typ=="POINT":data.shadow_soft_size=size
    if target is not None:o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
    return o
def camera(s,loc,target,lens=30):
    d=bpy.data.cameras.new(s.name+"_Camera");o=bpy.data.objects.new(d.name,d);s.collection.objects.link(o);o.location=loc
    o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler();d.lens=lens;d.clip_end=300;s.camera=o
def setup(s,ambient,color):
    bg=s.world.node_tree.nodes.get("Background");bg.inputs["Color"].default_value=(*color,1);bg.inputs["Strength"].default_value=ambient
    s.render.engine='CYCLES';s.cycles.samples=24;s.cycles.use_denoising=False
    s.cycles.max_bounces=3;s.cycles.diffuse_bounces=2;s.cycles.glossy_bounces=1
    s.render.threads_mode='FIXED';s.render.threads=2
    s.render.resolution_x=960;s.render.resolution_y=600;s.render.resolution_percentage=100
    s.view_settings.view_transform='AgX'
    s.render.image_settings.file_format='PNG'
def scenery_box(c,name,loc,dims,mat):
    b=MeshBuilder();b.box((0,0,0),dims,mat,.05)
    o=bpy.data.objects.new(name,b.mesh(name));c.objects.link(o);o.location=loc
    return o

# Choir cavern: central path spans shaft, radial court side galleries, hung finials,
# arches, warm masonry and deliberate turquoise resonance cue.
choir=newscene("M14_ChoirBelow")
cv=coll(choir,"CHOIR_VISUAL");cc=coll(choir,"CHOIR_COLLISION")
cp=route(choir,cv,cc,"Choir",[-15,-9,-3,3,9,15],0,2.0,["P_ChoirDeck","P_ChoirBridge","P_ChoirBridge","P_ChoirDeck","P_ChoirBridge","P_ChoirDeck"])
# Deep shaft behind left and right of center, not covered by a falsely walkable floor.
for side in (-1,1):
    for j,y in enumerate([-15,-9,-3,3,9,15,21]):
        put(cv,"P_ChoirWallPanel",(side*9.8,y,0),(0,0,math.pi/2),tag=f"{side}_{j}")
        put(cv,"P_ChoirWallPanel",(side*9.8,y,-6.55),(0,0,math.pi/2),tag=f"lower_{side}_{j}")
        put(cv,"P_ChoirWallPanel",(side*9.8,y,6.6),(0,0,math.pi/2),tag=f"upper_{side}_{j}")
        put(cv,"P_ChoirPillar",(side*6.1,y,1.5),tag=f"{side}_{j}")
        put(cv,"P_ChoirPillar",(side*6.1,y,-5.0),tag=f"low_{side}_{j}")
        pbox(cc,f"COL_CHOIR_PIL_{side}_{j}",(side*6.1,y,4.4),(1.82,1.82,6.1),kind="static")
        put(cv,"P_ChoirPillar",(side*6.1,y,8.1),tag=f"up_{side}_{j}")
        if j in (1,3,5):
            put(cv,"P_ResonancePillar",(side*2.8,y,1.5),tag=f"{side}_{j}")
            pbox(cc,f"COL_CHOIR_RES_{side}_{j}",(side*2.8,y,2.0),(1.5,1.5,1.0),kind="static")
        if j%2==0:
            put(cv,"P_InvertedVaultFinial",(side*4.3,y,10.9),tag=f"{side}_{j}")
    for j,y in enumerate((-12,0,12)):
        put(cv,"P_ChoirDeck",(side*6.0,y,1.5),tag=f"gallery_{side}_{j}")
        put(cv,"P_VaultRail",(side*4.2,y-1.5,2.0),tag=f"gallery_{side}_{j}a")
        put(cv,"P_VaultRail",(side*4.2,y+1.5,2.0),tag=f"gallery_{side}_{j}b")
    scenery_box(cv,f"Choir_sideWallCap{side}",(side*9.8,3,13),(1.8,42,1.2),"DarkVault")
for j,y in enumerate((-9,3,15,21)):
    put(cv,"P_ChoirVaultArch",(0,y,2.0),tag=f"arch_{j}")
    put(cv,"P_ChoirVaultArch",(0,y,-5.8),tag=f"lower_arch_{j}")
    for side in (-1,1):pbox(cc,f"COL_ChoirVaultLeg_{side}_{j}",(side*3.43,y,3.61),(1.05,1.45,3.22),"DarkVault","static")
# Decorative arc wall shapes under the gallery.
for i,a in enumerate((0,math.pi/2,math.pi,1.5*math.pi)):
    put(cv,"P_VaultCurvedBalcony",(0,3,-2),rot=(math.pi/2,0,a),tag=f"shaft_arch_{i}")
# Back wall + entrance arch silhouette.
for x in (-6,0,6):
    put(cv,"P_ChoirWallPanel",(x,24,1.5),tag=f"terminal_{x}")
    put(cv,"P_ChoirWallPanel",(x,24,8.1),tag=f"terminal_hi_{x}")
    put(cv,"P_ChoirWallPanel",(x,24,-5.1),tag=f"terminal_low_{x}")
for j,y in enumerate((3,15)):
    put(cv,"P_ChoirVaultArch",(0,y,8.50),tag=f"upper_vault_{j}")
for i in range(6):
    put(cv,"P_WayfinderGateSector",(0,22.3,6.4),rot=(0,-i*TAU/6,0),tag=f"choir_ornamental_ring_{i}")
ring_proxy(cc,"COL_Choir_OrnamentalRing",(0,22.3,6.4),4.50,5.66,1.70)
put(cv,"P_ResonanceConsole",(3.2,15.7,2.0),tag="exit_console")
scenery_box(cv,"ChoirDeepFloor",(0,3,-13.3),(20,43,.5),"Void")
setup(choir,.45,(.25,.19,.13))
camera(choir,(3.65,-20.9,7.45),(0.0,8.5,2.2),31)
light(choir,"ChoirKey","AREA",(0,-8,13),1800,(1,.7,.42),10,(0,4,1))
light(choir,"ChoirGateRim","AREA",(-2,20,9.6),1700,(1,.63,.30),8,(0,0,3))
light(choir,"ChoirDepth","POINT",(0,2,-5.5),230,(.13,.52,.47),2.5)
for i,y in enumerate((-9,3,15)):
    light(choir,"ChoirPillarPool_"+str(i),"POINT",(2.8,y,4.0),63,(.31,.88,.79),.45)
light(choir,"ChoirFill","AREA",(7,-14,7),750,(.75,.55,.42),8,(0,2,2))

# Vale incursion: blackstone broken terrain, usable parallel rescue ledges, segmented core ring,
# successive ribs and clean escape opening; lava in deep channel, not on travel route.
vale=newscene("M17_ValePrime")
vv=coll(vale,"VALE_VISUAL");vc=coll(vale,"VALE_COLLISION")
vp=route(vale,vv,vc,"ValeRescue",[-18,-12,-6,0,6,12,18,24],4.25,2.0,["P_ValeRescueLedge","P_ValeMaintenanceBridge","P_ValeRescueLedge","P_ValeMaintenanceBridge","P_ValeRescueLedge","P_ValeMaintenanceBridge","P_ValeRescueLedge","P_ValeMaintenanceBridge"])
for side in (-1,1):
    for i,y in enumerate([-18,-12,-6,0,6,12,18,24,30]):
        x=side*(10.2+R.uniform(0,.65))
        ang=R.uniform(-.30,.30)
        put(vv,"P_ValeCliffA" if i%2 else "P_ValeCliffB",(x,y,-4.8),(0,0,ang),tag=f"{side}_{i}")
        pbox(vc,f"COL_VALE_Cliff_{side}_{i}",(side*10.8,y,1.2),(5.7,5.6,12),"Basalt","static")
        if i%2==0:
            put(vv,"P_ValeBrokenPanel",(side*7.1,y,-1.6),(R.uniform(-.6,.6),R.uniform(-.4,.4),R.uniform(0,TAU)),tag=f"wallbroken_{side}_{i}")
for j,y in enumerate((-15,-7,1,9,17,25)):
    for i,x in enumerate((-5.7,0,5.7)):
        # top anchoring, hanging natural facets; bottom stays above the 1.9m walkable clearance and central lane.
        ang=.1*(-1 if (i+j)%2 else 1)
        put(vv,"P_ValeCeilingSlab",(x,y,15.7),rot=(math.pi,0,ang),tag=f"ceiling_{j}_{i}")
for i,y in enumerate((-15,3,21)):
    put(vv,"P_ValeShaftRib",(0,y,6.65),tag=f"rib_{i}")
    ring_proxy(vc,f"COL_ValeShaftRib_{i}",(0,y,6.65),8.04,8.73,1.90)
for i in range(6):
    put(vv,"P_ValeCoreRingSector",(0,12.0,6.65),rot=(0,-i*TAU/6,0),tag=f"core_{i}")
ring_proxy(vc,"COL_ValeCoreRing",(0,12,6.65),7.15,8.19,1.50)
# Beacon stations to right of ledge, kept off path.
for i,y in enumerate((-18,-6,6,18,26)):
    put(vv,"P_ValeExitBeacon",(6.6,y,2.0),tag=f"path_{i}")
    pbox(vc,f"COL_VALE_BEACON_{i}",(6.6,y,2.55),(1.1,1.1,1.1),"Steel","static")
for i,y in enumerate(range(-18,32,6)):
    put(vv,"P_ValeMagmaStrip",(0,y,-5.9),tag=str(i))
# Suspended pieces near walls, above the constrained clear lane; not exported as physics bodies.
for i in range(25):
    x=(-1 if i%3 else 1)*R.uniform(7.3,8.7)
    y=R.uniform(-14,28);z=R.uniform(7.8,12.4);s=R.uniform(.34,.84)
    an="P_ValeBrokenRock" if i%2 else "P_ValeBrokenPanel"
    put(vv,an,(x,y,z),(R.uniform(-.6,.6),R.uniform(-.7,.7),R.uniform(0,TAU)),(s,s,s),tag=f"debris_{i}")
put(vv,"P_ValeEscapeArch",(0,32,1.2),tag="exit")
for side in (-1,1):pbox(vc,f"COL_ValeEscapeLeg_{side}",(side*6.3,32,2.25),(1.18,1.42,2.1),"Basalt","static")
# Far-end viewport needs actual open geometry; back side walls don't obscure the gap.
for x in (-7.6,7.6):
    put(vv,"P_ValeCliffB",(x,33,-2.5),tag=f"exit_cliff_{x}")
scenery_box(vv,"ValeBedrock",(0,6,-6.3),(26,60,.7),"BasaltJoint")
setup(vale,.40,(.12,.16,.20))
camera(vale,(1.95,-23.8,7.15),(1.0,13,5.3),31)
light(vale,"ValeKey","AREA",(2,-5,14),1500,(.80,.85,1),9,(0,9,4))
light(vale,"ValeExit","AREA",(0,38,8),2650,(.46,.78,1),7,(0,0,5))
light(vale,"ValeMagma","AREA",(0,5,-4.6),2100,(1,.28,.04),10,(0,7,6))
light(vale,"ValeWarmRim","POINT",(-5,8,1),230,(1,.37,.08),1.0)
light(vale,"ValeFissure","POINT",(-4,-5,-1.2),280,(1,.32,.045),1.20)
for j,y in enumerate((-8,7,15,23)):
    light(vale,f"ValeTeal{j}","POINT",(0,y,9),125,(.14,.78,.68),1.2)
light(vale,"ValeFill","AREA",(9,-19,10),1000,(.85,.72,.60),8,(1,12,5))

# Wayfinder ruins: gate sector reuse, physical causeway and dawn silhouette.
way=newscene("M18_Wayfinder")
wv=coll(way,"WAYFINDER_VISUAL");wc=coll(way,"WAYFINDER_COLLISION")
wp=route(way,wv,wc,"Wayfinder",[-15,-9,-3,3,9],0,1.0,["P_WayfinderDeck"]*5)
for i in range(6):put(wv,"P_WayfinderGateSector",(0,7,4.82),rot=(0,-i*TAU/6,0),tag=f"gate_{i}")
ring_proxy(wc,"COL_WayfinderGate",(0,7,4.82),4.50,5.66,1.70)
for side in (-1,1):
    put(wv,"P_WayfinderPier",(side*4.6,7,0),tag=f"pier_{side}")
    pbox(wc,f"COL_WAY_PIER_{side}",(side*4.6,7,1.2),(3.35,2.7,2.2),"DryRock","static")
    for i,y in enumerate([-15,-9,-3,3,9]):
        put(wv,"P_WayfinderRubble",(side*3.3,y,0),(0,0,R.uniform(-.8,.8)),tag=f"{side}_{i}")
        put(wv,"P_WayfinderPier",(side*6.5,y,-1.8),tag=f"support_{side}_{i}")
# Terrain original broad rocky lowlands. Note dressing not included in walkable route.
terrain=MeshBuilder()
for j in range(8):
    for i in range(9):
        x=(i-4)*9.0+R.uniform(-1.8,1.8);y=j*9.2-10+R.uniform(-1.2,1.2)
        if abs(x)<10 and y<15:continue
        far=j>=5
        terrain.rock((x,y,-5.1),(10.0,10.0,3.0+R.uniform(.4,5.2) if not far else R.uniform(7,15)),"FarMountain" if far else "DryRock","FarPeak" if far else "PaleSand",n=8,rings=5,seed=i+31*j)
o=bpy.data.objects.new("Wayfinder_DistantTerrain",terrain.mesh("Wayfinder_DistantTerrain"));wv.objects.link(o)
scenery_box(wv,"WayfinderGround",(0,10,-3.55),(72,70,.7),"DryRock")
setup(way,.78,(.38,.53,.63))
camera(way,(9.8,-21.2,7.8),(0,7,5.4),33)
sun=light(way,"DawnSun","SUN",(0,0,20),2.7,(1,.75,.46),1)
sun.rotation_euler=(math.radians(34),math.radians(-24),math.radians(-40))
light(way,"DawnBounce","AREA",(2,-13,10),850,(.81,.84,.88),9,(0,7,3))
light(way,"DawnGateEdge","AREA",(-9,11,10),950,(1,.69,.34),7,(0,7,4))

# Hollow Gate (M07), a separate triple-ring orbital ruin chamber sample.
hollow=newscene("M07_HollowGate")
hv=coll(hollow,"HOLLOW_VISUAL");hc=coll(hollow,"HOLLOW_COLLISION")
hp=route(hollow,hv,hc,"HollowGate",[-15,-9,-3,3,9,15],0,1.0,["P_WayfinderDeck","P_ChoirBridge","P_ChoirBridge","P_WayfinderDeck","P_ChoirBridge","P_WayfinderDeck"])
# Three concentric nested physical gates with different radial widths and material identities.
for i in range(6):
    put(hv,"P_WayfinderGateSector",(0,8.5,4.82),rot=(0,-i*TAU/6,0),tag=f"inner_{i}")
    put(hv,"P_ValeCoreRingSector",(0,9.25,4.82),rot=(0,-i*TAU/6,0),scale=(.83,.87,.83),tag=f"middle_{i}")
put(hv,"P_ValeShaftRib",(0,10.2,4.82),tag="outer")
ring_proxy(hc,"COL_Hollow_InnerRing",(0,8.5,4.82),4.50,5.66,1.70)
ring_proxy(hc,"COL_Hollow_MiddleRing",(0,9.25,4.82),7.15*.83,8.19*.83,1.50*.87)
ring_proxy(hc,"COL_Hollow_OuterRing",(0,10.2,4.82),8.04,8.73,1.90)
rng=random.Random(707)
for side in (-1,1):
    for j,y in enumerate((-15,-9,-3,3,9,15)):
        put(hv,"P_WayfinderPier",(side*3.9,y,-2.3),tag=f"side_{side}_{j}")
        if j%2==0:
            put(hv,"P_ResonancePillar",(side*2.85,y,.5),tag=f"side_res_{side}_{j}")
            pbox(hc,f"COL_Hollow_Res_{side}_{j}",(side*2.85,y,1.05),(1.5,1.5,1.1),"Bronze","static")
    for j in range(16):
        x=side*rng.uniform(6.9,14.9);y=rng.uniform(-6,21);z=rng.uniform(-3,10);scale=rng.uniform(.32,.8)
        put(hv,"P_ValeBrokenRock" if j%3 else "P_ValeBrokenPanel",(x,y,z),rot=(rng.uniform(-1,1),rng.uniform(-1,1),rng.uniform(0,TAU)),scale=(scale,scale,scale),tag=f"debris_{side}_{j}")
    put(hv,"P_ChoirPillar",(side*6.5,12,-2.0),tag=f"terminal_{side}")
# Purposefully physical route stays navigable; distant void is not a collider.
setup(hollow,.48,(.10,.14,.20))
camera(hollow,(7.1,-24,7.7),(0,8.6,4.6),30)
light(hollow,"HollowKey","AREA",(3,-7,15),1750,(.56,.70,1),9,(0,7,4))
light(hollow,"HollowAmberGate","AREA",(0,18,7),2700,(1,.59,.20),8,(0,4,4))
light(hollow,"HollowWarmRim","AREA",(-7,7,10),1100,(1,.63,.28),7,(0,8,4))
light(hollow,"HollowUnderlight","AREA",(0,2,-6),850,(.19,.58,.54),7,(0,6,4))
light(hollow,"HollowFill","AREA",(8,-16,8),850,(.87,.77,.65),8,(0,8,3))

# A single editable file contains all source assets and authored independent scenes.
kit=newscene("VALE_MODULAR_KIT")
kv=coll(kit,"VALE_KIT")
for i,(name,mesh) in enumerate(ASSETS.items()):
    x=(i%6)*21;y=(i//6)*20; put(kv,name,(x,y,0),tag="KIT")
setup(kit,.85,(.33,.35,.40))
camera(kit,(94,-81,93),(49,31,2),40)
light(kit,"KitKey","AREA",(30,5,35),3000,(1,.83,.66),22,(40,28,0))
light(kit,"KitFill","AREA",(-10,40,26),2400,(.64,.79,1),22,(45,30,2))
# Scene selection helpers.
def set_scene(s):
    bpy.context.window.scene=s
    bpy.context.view_layer.update()
def select_objs(s,objects):
    set_scene(s)
    for o in s.objects: o.select_set(False)
    for o in objects:o.hide_set(False);o.select_set(True)
    if objects:bpy.context.view_layer.objects.active=objects[0]
def export(s,objs,name):
    select_objs(s,list(objs))
    bpy.ops.export_scene.gltf(filepath=str(OUT/name),export_format="GLB",use_selection=True,use_active_scene=True,export_extras=True,export_yup=True,export_materials="EXPORT",export_cameras=False,export_lights=False,export_apply=False)
def batch_export(source,visual,slug):
    # One primitive per material per 12m longitudinal rendering zone.
    # Source stays completely editable. Batches deliberately avoid material duplication.
    set_scene(source)
    groups={}
    for obj in visual.objects:
        if obj.type!="MESH":continue
        zone=int(math.floor((obj.location.y+6)/12))
        world=obj.matrix_world
        for p in obj.data.polygons:
            mat=obj.data.materials[p.material_index].name
            key=(zone,mat)
            group=groups.setdefault(key,{"verts":[],"faces":[]})
            n=len(group["verts"]);group["verts"].extend([tuple(world@obj.data.vertices[i].co) for i in p.vertices])
            group["faces"].append(tuple(range(n,n+len(p.vertices))))
    s=newscene(source.name+"_BATCH_EXPORT");c=coll(s,"BATCH_EXPORT")
    for (zone,mat),data in sorted(groups.items()):
        mesh=bpy.data.meshes.new(f"Zone_{zone:02d}_{mat}")
        mesh.from_pydata(data["verts"],[],data["faces"]);mesh.materials.append(MATS[mat]);mesh.update();mesh.validate()
        o=bpy.data.objects.new(mesh.name,mesh);c.objects.link(o);o["batch_zone_y_m"]=float(zone*12);o["asset_class"]="batched_render_only"
    export(s,c.objects,slug+"_batched_scene.glb")
    info=counts(c.objects)
    set_scene(source);bpy.data.scenes.remove(s)
    for o in list(c.objects):bpy.data.objects.remove(o,do_unlink=True)
    bpy.data.collections.remove(c)
    return info
def counts(objs):
    meshes=[o for o in objs if o.type=="MESH"]; uniques={o.data for o in meshes}
    for m in uniques:m.calc_loop_triangles()
    return {"mesh_nodes":len(meshes),"unique_meshes":len(uniques),"instanced_triangle_sum":sum(len(o.data.loop_triangles) for o in meshes),"unique_triangles":sum(len(m.loop_triangles) for m in uniques),"materials":len({m for o in meshes for m in o.data.materials})}

def bvh(objs):
    vs=[];fs=[]
    for o in objs:
        if o.type!='MESH':continue
        n=len(vs);vs.extend([o.matrix_world@v.co for v in o.data.vertices])
        fs.extend([tuple(n+i for i in p.vertices) for p in o.data.polygons])
    return BVHTree.FromPolygons(vs,fs,all_triangles=False)
def qa(s,vis,proxies,path):
    set_scene(s)
    visual=bvh(vis.objects);walk_objs=[o for o in proxies.objects if o.get("collision_kind")=="walkable"]
    proxy=bvh(walk_objs)
    obstacles=bvh([o for o in proxies.objects if o.get("collision_kind")!="walkable"])
    tests=[]
    # 7 longitudinal sample points per module, including seams, across 3 lateral positions.
    for row in path:
        x,y,z=row["center_blender_xyz_m"]
        for off_y in (-2.98,-2.25,-1.5,0,1.5,2.25,2.98):
            for off_x in (-1.1,0,1.1):
                start=Vector((x+off_x,y+off_y,z+1.0))
                v=visual.ray_cast(start,Vector((0,0,-1)),2.0)
                p=proxy.ray_cast(start,Vector((0,0,-1)),2.0)
                vh=v[0].z if v[0] is not None else None;ph=p[0].z if p[0] is not None else None
                delta=abs(vh-ph) if vh is not None and ph is not None else None
                # Roof clear from just above walkable surface up to 2m.
                overhead=visual.ray_cast(Vector((start.x,start.y,z+.10)),Vector((0,0,1)),1.9)
                clearance=overhead[0] is None and obstacles.ray_cast(Vector((start.x,start.y,z+.10)),Vector((0,0,1)),1.9)[0] is None
                passed=delta is not None and delta<=.055 and abs(ph-z)<.001 and clearance
                tests.append({"position":[round(start.x,3),round(start.y,3),z],"mesh_height":round(vh,4) if vh is not None else None,"proxy_height":round(ph,4) if ph is not None else None,"height_difference":round(delta,4) if delta is not None else None,"clearance_1_9m":clearance,"pass":passed})
    continuous=[]
    for a,b in zip(path,path[1:]):
        _,ya,za=a["center_blender_xyz_m"];_,yb,zb=b["center_blender_xyz_m"]
        continuous.append({"seam_y":(ya+yb)/2,"gap_m":round(yb-ya-6,4),"height_delta_m":round(zb-za,4),"pass":abs(yb-ya-6)<.0001 and abs(zb-za)<.0001})
    return {"scene":s.name,"sample_count":len(tests),"pass_count":sum(t["pass"] for t in tests),"collision_path_continuity":continuous,"tests":tests,"all_pass":all(t["pass"] for t in tests) and all(t["pass"] for t in continuous)}

packs=[(hollow,hv,hc,hp,"m07_hollow_gate"),(choir,cv,cc,cp,"m14_choir_below"),(vale,vv,vc,vp,"m17_vale_prime"),(way,wv,wc,wp,"m18_wayfinder")]
export(kit,kv.objects,"vale_wayfinder_modular_kit.glb")
qa_reports=[];scene_manifest=[]
for s,vis,proxies,path,slug in packs:
    export(s,vis.objects,slug+"_scene.glb")
    export(s,proxies.objects,slug+"_collisions.glb")
    result=qa(s,vis,proxies,path);qa_reports.append(result)
    batch_counts=batch_export(s,vis,slug)
    print("QA",slug,result["pass_count"],"/",result["sample_count"],result["all_pass"],flush=True)
    for o in proxies.objects:o.hide_render=True;o.hide_set(True);o.display_type="WIRE"
    scene_manifest.append({"scene":s.name,"render":slug+"_preview.png","visual":slug+"_scene.glb","collision":slug+"_collisions.glb","visual_counts":counts(vis.objects),"batched_visual":slug+"_batched_scene.glb","batched_counts":batch_counts,"batch_note":"12 m longitudinal zones; one mesh primitive per material per zone; static render only; collision remains separate.","collision_counts":counts(proxies.objects),"authoring_coordinate":"Blender XYZ meters; +Z up","runtime_coordinate":"glTF meters; transform Blender (x,y,z) -> glTF (x,z,-y)","walkable_route":path,"collision_note":"Only designated route and nearby support/obstacle proxies validated; decorative galleries, flight steering, physics break effects, and game integration pending."})
# Reset file to useful main Vale preview with collision hidden.
set_scene(vale)
for o in vale.objects:o.select_set(False)
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/"vale_wayfinder_environment.blend"))
(OUT/"environment_catalog.json").write_text(json.dumps({"schema":1,"pack":"ENV.VALE_WAYFINDER@v001","completed_packs":["ENV.VALE_WAYFINDER@v001"],"asset_count":len(ASSETS),"assets":[dict(x,file="vale_wayfinder_modular_kit.glb") for x in META.values()],"kit_counts":counts(kv.objects),"sample_scenes":scene_manifest},indent=2))
(OUT/"collision_path_qa.json").write_text(json.dumps({"method":"BVH raycast actual visible mesh and separate walkable collision surfaces; 3 lateral positions × 7 longitudinal positions per module, comparison to authored height and 1.9m overhead clearance; adjacent exact deck extent continuity.", "all_pass":all(t["all_pass"] for t in qa_reports),"scenes":qa_reports},indent=2))
for s,vis,proxies,path,slug in packs:
    set_scene(s);s.render.filepath=str(OUT/(slug+"_preview.png"))
    if "--skip-render" in sys.argv or ("--render-hollow-only" in sys.argv and slug!="m07_hollow_gate"):continue
    bpy.ops.render.render(write_still=True)
    print("RENDERED",slug,flush=True)
