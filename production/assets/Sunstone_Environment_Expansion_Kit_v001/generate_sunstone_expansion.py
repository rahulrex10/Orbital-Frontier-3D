"""Shattered Orbit / Sunstone expansion v001. Original modular environment asset geometry.
Blender 4.3.2. Uses existing M02 named geometry (dependency) but expansion kit exports NEW meshes only.
Set SUNSTONE_BASE_KIT to base modular kit GLB when not in sibling m02_prototype.
Set SUNSTONE_RENDER=0 to regenerate exports without renders.
"""
import bpy, random, math, os, json, bmesh, pathlib, sys
from math import sin,cos,pi
from mathutils import Vector
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parent))
from mesh_core import Mesh
ROOT=pathlib.Path(__file__).resolve().parent
BASE=pathlib.Path(os.environ.get('SUNSTONE_BASE_KIT',str(ROOT.parent/'m02_prototype/m02_sunstone_modular_kit.glb')))
if not BASE.exists():raise FileNotFoundError('Missing M02 base kit dependency: '+str(BASE))
rng=random.Random(122806)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
# Preserve only current initial scene; make kit and sample scenes separate.
kit_scene=bpy.context.scene;kit_scene.name='SUNSTONE_EXPANSION_KIT'
def col(scene,n):
 c=bpy.data.collections.new(n);scene.collection.children.link(c);return c
KIT=col(kit_scene,'NewAssetKit')
DEP=col(kit_scene,'M02_BASE_DEPENDENCY_ONLY')
bpy.ops.import_scene.gltf(filepath=str(BASE))
P0={}
for ob in list(bpy.context.selected_objects):
 if ob.type!='MESH':continue
 n=ob.get('asset_id',ob.name)
 if n.startswith('P_'):
  for c in list(ob.users_collection):c.objects.unlink(ob)
  DEP.objects.link(ob); ob.name='BASE_'+n;P0[n]=ob
assert len(P0)==17, list(P0)
# Reuse exact base palette materials on new geometry.
M={}
for ma in bpy.data.materials:
 M[ma.name]=ma
def lin(h):
 return tuple((u/12.92 if u<=.04045 else ((u+.055)/1.055)**2.4) for u in [int(h[i:i+2],16)/255 for i in (0,2,4)])
def mat(n,h,rough=.91,metal=0,emit=0):
 if n in M:return M[n]
 q=bpy.data.materials.new(n);q.diffuse_color=(*lin(h),1);q.use_nodes=True
 b=q.node_tree.nodes.get('Principled BSDF');b.inputs['Base Color'].default_value=(*lin(h),1);b.inputs['Roughness'].default_value=rough;b.inputs['Metallic'].default_value=metal
 if emit:b.inputs['Emission Color'].default_value=(*lin(h),1);b.inputs['Emission Strength'].default_value=emit
 M[n]=q;return q
base={'ochre':'C88B5D','russet':'A66843','buff':'D9A16A','sienna':'9C6547','pale':'E5B581','shade':'765144','strata':'9D6849','ink':'5A4538','wood':'7F5C3D','bronze':'B48A54','sage':'687950','olive':'849361','dry':'AC9665','cloth':'A88B5D','water':'4B9B9F','deep':'307480','shallow':'74B6B3','foam':'B6D7CE','distant':'B89384','guidecream':'E6D7BD','guideblue':'596F75','proxy':'CF5C55','lantern':'EDC785'}
for k,v in base.items():mat(k,v,.38 if k in ['water','deep','shallow','foam'] else .91,emit=.45 if k=='lantern' else 0)
for k,v in {'iron':'58656B','darkmetal':'364951','rust':'8B6049','rivets':'B29673','shelterblue':'667D81','dampstone':'686B68','dampink':'3F4B50','fieldjade':'648A6D','grass':'879D63','fielddark':'566F51','bloom':'C99D9F','bloomlight':'E0C0B8','drybed':'B69367','markivory':'D6D7BE','tealcore':'8EBDB8','cargo':'B6A285','speck':'887D65'}.items():mat(k,v,.72 if k in ['iron','darkmetal','rust','rivets'] else .89,.12 if k in ['iron','darkmetal','rust','rivets'] else 0,.22 if k=='tealcore' else 0)
# Mesh helper shares material dictionary. All output is authored clay-like faceted geometry.
import mesh_core
mesh_core.M=M
P={}
CAT=[]
def mk(n,m,category,desc,collision='dressing',pivot='base center'):
 o=m.make(n,KIT);o['asset_id']=n;o['collision_hint']=collision;o['description']=desc;P[n]=o
 CAT.append(dict(id='ENV.SUNSTONE.'+category+'.'+n[2:].upper()+'@v001',node=n,category=category,description=desc,collision_hint=collision,pivot=pivot))
 return o
def torus_segment(m,R,w,depth,a,b,z,mt,steps=5,cx=0):
 # XZ planar annular sector, extruded along the Y axis, origin at rotation center.
 vv=[]
 for i in range(steps+1):
  t=a+(b-a)*i/steps
  for rr in [R,R+w]:
   for y in [-depth/2,depth/2]:vv.append((cx+rr*cos(t),y,z+rr*sin(t)))
 q=m.addv(vv)
 for i in range(steps):
  n=q+i*4;n2=n+4
  m.face([n,n2,n2+2,n+2],mt);m.face([n+1,n+3,n2+3,n2+1],mt);m.face([n,n+1,n2+1,n2],'shade');m.face([n+2,n2+2,n2+3,n+3],'bronze' if i%2 else mt)
 m.face([q,q+2,q+3,q+1],'strata');q2=q+4*steps;m.face([q2,q2+1,q2+3,q2+2],'strata')
# M03 convoy route — scale-conscious monumental landmarks, no ships or weapons.
m=Mesh()
for s in [-1,1]:
 for i in range(4):
  m.rock(s*5.2,0,i*1.35,3.3,3.7,1.5,220+i*11+s,flat=(i==3))
m.arch(10.1,3.3,5.0,4.6,1.30,337)
mk('P_ConvoyCanyonGate',m,'ARCH','Convoy landmark: weathered sandstone portal with large readable open lane','pillars')
m=Mesh();m.box(0,0,0,9.8,8.0,.88,'ochre',.28,top='buff')
for s in [-1,1]:
 m.box(s*4.55,0,.88,.34,8,.16,'ink',.05,top='markivory')
 for y in [-3.5,0,3.5]:m.box(s*4.2,y,.90,.28,.36,.08,'markivory',.03)
for y in [-2.2,0,2.2]:m.box(0,y,.89,2.7,.11,.018,'markivory',.02)
mk('P_ConvoyServiceDeck',m,'ARCH','Large sandstone-backed cargo/service landing pad','walkable deck')
m=Mesh();m.box(0,0,0,2.5,2.5,.45,'shade',.18)
for s in [-1,1]:
 for t in [-1,1]:
  m.beam((s*.95,t*.95,.45),(s*.55,t*.55,5.2),.11,'darkmetal',5)
for z in [1.25,2.85,4.45]:
 for s in [-1,1]:m.beam((-0.68,s*.7,z),(.68,s*.7,z+1.25),.07,'rust',5)
m.box(0,0,4.9,1.5,1.5,.35,'iron',.10);m.box(0,0,5.25,1.12,1.12,.48,'bronze',.09)
m.box(0,0,5.75,.66,.66,.21,'tealcore',.06)
mk('P_ConvoyRelayTower',m,'PROP','Tall service relay beacon and physical maintenance lattice','static')
m=Mesh();m.box(0,0,0,1.25,1.2,.22,'shade',.1);m.box(0,0,.22,.38,.38,1.0,'rust',.05);m.box(0,-.15,1.12,.95,.70,.32,'iron',.1)
m.box(0,-.5,1.22,.66,.025,.17,'tealcore',.01)
mk('P_RelayTerminal',m,'INTERACT','Low service terminal with restrained teal panel','interaction')
m=Mesh()
for i in range(3):
 m.box(0,(i-1)*.60,0,1.65,.48,.31,['cargo','rust','buff'][i],.04)
 for s in [-1,1]:m.box(s*.48,(i-1)*.60,.30,.11,.48,.03,'darkmetal',.01)
mk('P_FreightBundle',m,'PROP','Repair freight cases with visible reusable lash bands','static')
m=Mesh();m.box(0,0,0,.38,.08,.26,'wood',.025);m.box(0,-.045,.02,.33,.013,.22,'guidecream',.015)
for i in range(5):m.box(0,-.056,.056+.032*i,.24,.007,.005,'speck',.001)
mk('P_ManifestLedger',m,'INTERACT','Durable paper manifest board with blank original linework','interaction')
# M06 rain-dark industrial underbelly. Actual supporting structure, walkway and shelters.
m=Mesh()
m.box(0,0,-.31,3.4,5.9,.31,'darkmetal',.05,top='iron')
for j in range(8):m.box(0,-2.58+j*.74,.006,3.15,.075,.035,'rust',.01)
for s in [-1,1]:
 m.box(s*1.55,0,-.10,.17,5.9,.11,'rust',.02)
mk('P_UnderbellyCatwalk',m,'ARCH','Five-point-nine metre wet-looking metal catwalk bay','walkable deck','floor level')
m=Mesh()
for s in [-1,1]:
 for y in [-2.85,2.85]:
  m.beam((s*2.0,y,0),(s*2.0,y,5.8),.16,'darkmetal',4)
  m.box(s*2.0,y,0,.48,.48,.24,'rust',.04)
 for z in [1.5,3.5,5.7]:
  m.beam((s*2,-2.85,z),(s*2,2.85,z),.13,'rust',5)
 m.beam((s*2,-2.85,1.5),(s*2,2.85,3.5),.11,'iron');m.beam((s*2,2.85,3.5),(s*2,-2.85,5.7),.11,'iron')
for y in [-2.85,2.85]:m.beam((-2,y,5.7),(2,y,5.7),.16,'iron',4)
mk('P_IndustrialTrussBay',m,'ARCH','Rusted lattice substructure below traversable platforms','static structure')
m=Mesh()
for s in [-1,1]:
 for y in [-1.40,1.4]:m.beam((s*.95,y,0),(s*.95,y,1.05),.055,'rust',5)
 for z in [.38,.84]:m.beam((s*.95,-1.40,z),(s*.95,1.4,z),.052,'iron',5)
mk('P_IndustrialRailBay',m,'ARCH','Twin metal catwalk barriers, 2.8m modules','barrier')
m=Mesh()
# Floor-z 0, route crossing X, slatted repair plank.
m.box(0,0,-.22,5.6,2.9,.22,'iron',.05,top='dampstone')
for s in [-1,1]:
 for l in [-2.5,0,2.5]:m.box(l,s*1.31,0,.11,.10,.91,'rust',.03)
 for z in [.3,.76]:m.beam((-2.5,s*1.31,z),(2.5,s*1.31,z),.065,'darkmetal')
mk('P_UnderbellySpur',m,'ARCH','Side spur bridge leading to refuge shelter','walkable deck','floor level')
m=Mesh()
for j in range(3):
 x=-.65+.65*j
 m.beam((x,-2.5,.48+j*.62),(x,1.2,.48+j*.62),.20,'rust' if j else 'iron',10)
 m.beam((x,1.2,.48+j*.62),(x,1.75,1.03+j*.62),.20,'iron',10)
 m.beam((x,1.75,1.03+j*.62),(x,1.75,2.1+j*.62),.20,'rust',10)
 for y in [-2,-.3,1.1]:m.beam((x,y-.075,.48+j*.62),(x,y+.075,.48+j*.62),.24,'darkmetal',10)
mk('P_ServicePipeRun',m,'ARCH','Three connected large industrial pipe segments and collars','static')
m=Mesh()
m.box(0,0,-.32,4.6,3.8,.32,'darkmetal',.12,top='dampstone')
for s in [-1,1]:m.box(s*2.12,0,0,.24,3.5,2.9,'rust',.05)
m.box(0,1.65,0,4.45,.28,2.9,'shelterblue',.03)
for x in [-1.75,0,1.75]:m.beam((x,-1.83,.05),(x,-1.83,2.8),.075,'darkmetal')
m.box(0,0,2.83,4.7,4.0,.21,'iron',.10,top='dampink')
m.box(0,1.40,1.25,2.1,.18,.76,'cargo',.07)
mk('P_RefugeShelter',m,'ARCH','Open rescue refuge with metal roof, recessed walls and bench','walkable shelter','floor level')
m=Mesh()
for s in [-1,1]:
 m.box(s*.46,0,0,.14,.2,1.84,'darkmetal',.02)
m.box(0,0,1.30,1.03,.21,.52,'iron',.04)
m.box(0,-.12,1.42,.90,.035,.27,'tealcore',.025)
m.box(0,-.144,1.5,.13,.01,.09,'markivory',.01)
mk('P_ShelterSignal',m,'INTERACT','Refuge identifier with small mint light','interact/marker')
m=Mesh()
for i in range(3):
 z=.38*i;m.box(i*.08,-i*.16,z,1.50,.91,.36,'rust' if i%2 else 'cargo',.07)
 for s in [-1,1]:m.box(s*.5+i*.08,-i*.16,z+.35,.11,.92,.035,'darkmetal',.02)
mk('P_ShelterCargoStack',m,'PROP','Reusable supplies with corrosion-toned cladding','static')
m=Mesh();m.beam((0,-1.9,.2),(0,-.32,1.6),.14,'rust',4);m.beam((0,-.32,1.6),(.6,.56,.57),.14,'darkmetal',4);m.beam((.6,.56,.57),(.85,1.68,.15),.11,'rust',4)
for x,y,z in [(0,-.32,1.6),(.6,.56,.57)]:m.box(x,y,z-.1,.40,.38,.21,'rivets',.03)
mk('P_DamagedGantryBeam',m,'PROP','Bent nontraversable beam, no hidden moving mechanism','static dressing')
m=Mesh()
for s in [-1,1]:
 m.beam((s*.42,0,0),(s*.42,0,.82),.09,'rust');m.box(s*.42,0,.78,.24,.24,.18,'iron',.04)
m.box(0,0,.95,1.05,.20,.34,'darkmetal',.04);m.box(0,-.13,1.02,.84,.08,.20,'lantern',.02)
mk('P_UnderbellyUtilityLight',m,'PROP','Compact ambient amber guide light','dressing')
# M12 ring dam — dry or restored, same authored core placements and proxies.
m=Mesh()
for i in range(5):
 m.box(0,0,i*1.12,3.15-i*.14,3.6-i*.08,1.10,['sienna','ochre','russet','ochre','buff'][i],.19,top='buff')
m.box(0,0,5.60,3.20,3.65,.42,'shade',.13,top='buff')
mk('P_DamPier',m,'ARCH','Tall masonry buttress with layered stone courses','static pillar')
m=Mesh()
m.box(-2.10,0,0,.75,2.2,5.76,'russet',.11);m.box(2.10,0,0,.75,2.2,5.76,'russet',.11)
m.box(0,0,5.30,4.80,2.25,.53,'ochre',.10,top='pale')
for y in [-.68,.68]:m.beam((-1.75,y,.35),(1.75,y,.35),.10,'iron',6)
mk('P_DamSluice',m,'ARCH','Stone flood-control frame with independent movable shutter','static')
m=Mesh();m.box(0,.44,.04,3.46,.16,4.48,'darkmetal',.03)
for i in range(4):m.box(0,.33,.60+i*.94,3.32,.29,.11,'rust',.03)
mk('P_DamSluicePanel',m,'ARCH','Independent raised/closed shutter component; local bottom origin','static, animated later')
m=Mesh()
for i in range(3):
 torus_segment(m,5.10,1.08,1.3,math.radians(1+i*15),math.radians(14+i*15),0,['ochre','bronze','buff'][i],4)
 torus_segment(m,5.48,.17,1.42,math.radians(1+i*15),math.radians(14+i*15),0,'darkmetal',4)
mk('P_DamBrokenRingSector',m,'ORBIT','Weathered forty-five-degree annular stone-metal sector; compose seven sectors to leave broken gap','nonwalkable structure','ring center')
m=Mesh();m.box(0,0,0,1.45,1.42,.25,'shade',.12);m.box(0,0,.25,.95,.88,.90,'bronze',.10);m.box(0,-.13,1.12,1.12,.79,.17,'iron',.08)
m.box(0,-.38,1.24,.68,.025,.14,'tealcore',.02)
for x in [-.27,0,.27]:m.box(x,-.403,1.11,.07,.03,.07,'markivory',.01)
mk('P_ResonanceConsole',m,'INTERACT','Independent three-route restoration control','interaction')
m=Mesh()
for s in [-1,1]:
 m.box(s*.65,0,0,.31,3.95,.47,'shade',.07)
m.box(0,0,0,1.15,4.05,.19,'rust',.04)
for y in [-1.35,0,1.35]:
 m.box(0,y,.19,1.25,.22,.36,'bronze',.03);m.box(0,y,.44,.90,.12,.09,'tealcore',.02)
mk('P_ResonanceConduit',m,'ARCH','Visible enclosed fictional conduit with repeated signal collars','static')
m=Mesh()
# Authored sloped surface/falls path; same rock bed can show dry state independently.
for s in [-1,1]:
 m.box(s*1.84,0,.02,.35,5.7,.61,'sienna',.09)
for i in range(8):
 y=-2.65+i*.72
 m.box(0,y,0,3.35,.70,.13+.22*i,'drybed',.04,top='buff')
mk('P_SteppedSpillway',m,'WATER','Channelbed gradient as actual stepped terrain','nonwalkable channel')
m=Mesh()
# Fictional three-band waterfall sheet: opaque geometric flow with foam ribbons.
profile=[(-3.3,.15),(-2.1,.29),(-.68,.85),(.0,1.32),(.23,2.75),(.55,5.38),(1.25,5.43)]
for j in range(len(profile)-1):
 y,z=profile[j];y2,z2=profile[j+1]
 for a,b,n in [(-1.58,-1.18,'shallow'),(-1.18,-.30,'water'),(-.30,.68,'deep'),(.68,1.18,'water'),(1.18,1.58,'shallow')]:
  m.poly([(a,y,z),(b,y,z),(b,y2,z2),(a,y2,z2)],n)
for j in range(7):
 x=-1.4+.4*j
 for i in range(len(profile)-1):
  y,z=profile[i];y2,z2=profile[i+1];m.poly([(x,y,z+.025),(x+.035,y,z+.025),(x+.02,y2,z2+.025),(x-.035,y2,z2+.025)],'foam')
mk('P_RestoredWaterCascade',m,'WATER','Opaque turquoise restored water surface, geometric falling bands','nonwalkable; wet state only')
m=Mesh()
for x in [-1.5,1.5]:m.box(x,0,0,.45,6,.40,'sienna',.08)
m.box(0,0,0,2.7,6,.11,'drybed',.09)
for j in range(6):m.box(0,-2.5+j,.11,2.55,.06,.025,'strata',.01)
mk('P_DryCanalBed',m,'WATER','Dry cracked bed strip matching restored canal width','nonwalkable')
# M15 community rehabilitation — shared structures, original complementary workshop and market.
m=Mesh()
for x in [-2.35,2.35]:
 for y in [-2.25,2.25]:m.beam((x,y,0),(x,y,3.15),.125,'wood',6)
for y in [-2.4,2.4]:
 m.beam((-2.54,y,3.12),(0,y,4.04),.125,'wood',5);m.beam((0,y,4.04),(2.54,y,3.12),.125,'wood',5)
for s in [-1,1]:
 m.poly([(0,-2.6,4.10),(0,2.60,4.10),(s*2.66,2.6,3.1),(s*2.66,-2.6,3.1)],'cloth')
 for i in range(4):m.beam((s*.7*i,-2.4,4.04-.26*i),(s*.7*i,2.4,4.04-.26*i),.07,'wood',5)
mk('P_WorkshopCanopy',m,'ARCH','Wide open repair shelter with warm cloth gable and timber frame','static posts')
m=Mesh()
for x in [-1.32,1.32]:
 for y in [-.58,.58]:m.box(x,y,0,.18,.18,.86,'wood',.02)
m.box(0,0,.82,3.0,1.45,.17,'wood',.07,top='buff')
m.box(-.78,0,.99,.51,.62,.18,'rust',.03);m.box(.31,.2,.99,.38,.39,.12,'iron',.04)
m.box(.96,-.13,.99,.31,.39,.22,'cargo',.05)
mk('P_WorkshopBench',m,'PROP','Original workbench and abstract repair components','barrier/dressing')
m=Mesh()
for s in [-1,1]:
 m.box(s*1.12,0,0,.11,.45,2.12,'wood',.015)
for z in [.27,.91,1.55]:m.box(0,0,z,2.45,.60,.10,'wood',.03,top='buff')
for i,(x,y,z) in enumerate([(-.6,0,.37),(.12,0,.37),(.6,0,1.01),(-.62,0,1.01),(0,0,1.65)]):m.box(x,y,z,.35,.37,.24,'iron' if i%2 else 'cargo',.04)
mk('P_WorkshopRack',m,'PROP','Open shelves for salvaged repair parts','dressing')
m=Mesh()
m.box(0,0,0,3.9,5.9,.14,'shade',.12)
for s in [-1,1]:
 m.box(s*.76,0,.14,.45,4.65,.23,'iron',.05,top='rust')
 for y in [-1.9,1.9]:m.box(s*.76,y,.37,.72,.22,.09,'markivory',.02)
mk('P_RepairLiftPlatform',m,'ARCH','Grounded vehicle maintenance plate, no implemented lift motion','static plate')
m=Mesh()
for x in [-1.2,1.2]:
 for y in [-.6,.6]:m.box(x,y,0,.15,.16,.91,'wood',.02)
m.box(0,0,.87,2.78,1.43,.13,'wood',.07,top='buff')
for i in range(3):
 m.box(-.78+i*.78,.17,1.0,.64,.58,.14,'clay' if 'clay' in M else 'cargo',.04)
 for k in range(4):m.rock(-.96+i*.78+(k%2)*.22,.03+(k//2)*.20,1.14,.16,.15,.13,772+i*10+k)
mk('P_MarketProduceCounter',m,'PROP','Community market table with original baskets and simple produce shapes','dressing')
m=Mesh()
m.box(0,0,-.26,6.30,2.8,.26,'wood',.06,top='buff')
for i in range(12):m.box(-2.9+i*.52,0,.006,.44,2.7,.07,'wood',.025,top='buff')
for s in [-1,1]:
 for x in [-2.85,0,2.85]:m.box(x,s*1.29,.07,.13,.12,1.02,'wood',.02)
 for z in [.40,.82]:m.beam((-2.85,s*1.29,z),(2.85,s*1.29,z),.065,'wood')
mk('P_RebuiltBridgeDeck',m,'ARCH','Locally repaired timber bridge deck and replacement rails','walkable','floor level')
m=Mesh()
m.box(0,0,0,4.4,3.0,.18,'fielddark',.08,top='grass')
for s in [-1,1]:
 m.box(s*2.13,0,.18,.19,3.0,.17,'sienna',.04)
for x in [-1.65,-.95,-.25,.45,1.15,1.85]:
 m.box(x,0,.18,.30,2.72,.08,'fieldjade',.06)
mk('P_RestoredGardenPlot',m,'FOLIAGE','Small irrigation-backed green agricultural terrace bed','ground dressing')
m=Mesh();m.beam((0,0,0),(0,0,2.8),.15,'wood',7)
rr=random.Random(85)
for j in range(10):
 a=j*2*pi/10;d=rr.uniform(.58,1.15);z=rr.uniform(2.25,3.38)
 m.beam((0,0,1.3),(cos(a)*d,sin(a)*d,z),.067,'wood',5)
 x,y=cos(a)*d,sin(a)*d;k=rr.uniform(.55,.85)
 q=m.addv([(x-k,y,z),(x,y-k,z),(x+k,y,z),(x,y+k,z),(x,y,z+k),(x,y,z-k*.60)])
 for i in range(4):
  m.face([q+i,q+(i+1)%4,q+4],rr.choice(['bloom','bloomlight','olive']));m.face([q+(i+1)%4,q+i,q+5],rr.choice(['bloom','sage']))
mk('P_RestorationBlossomTree',m,'FOLIAGE','Original flowering community tree variant, faceted silhouette','dressing')
# Scene helper. No mesh duplication in standalone new modular kit; scene layouts embed referenced old meshes so they open independently.
S={}
def make_scene(id):
 sc=bpy.data.scenes.new(id);sc.unit_settings.system='METRIC';G=col(sc,'Visible_'+id);C=col(sc,'Collision_'+id);L=col(sc,'Render_'+id);S[id]={'scene':sc,'geo':G,'col':C,'light':L,'proxies':[],'uses':[]};return S[id]
def add(s,a,n,loc,scale=(1,1,1),rot=0,tilt=0):
 p=P.get(a,P0.get(a));assert p,a
 o=bpy.data.objects.new(n,p.data);s['geo'].objects.link(o);o.location=loc;o.scale=scale;o.rotation_euler=(0,tilt,rot);o['asset_id']=a;o['collision_hint']=p.get('collision_hint','static');s['uses'].append(a);return o
def box(s,n,loc,dx,dy,dz,mt,top=None):
 m=Mesh();m.box(0,0,0,dx,dy,dz,mt,.10,top=top);o=m.make(n,s['geo']);o.location=loc;return o
def proxy(s,n,loc,sz,kind,rot=0):
 m=Mesh();m.box(0,0,-sz[2]/2,*sz,'proxy',.001);o=m.make('COL_'+n,s['col']);o.location=loc;o.rotation_euler[2]=rot;o['collision_type']=kind
 x,y,z=loc;dx,dy,dz=sz;s['proxies'].append(dict(name=o.name,kind=kind,blender_center=list(loc),blender_size=list(sz),gltf_center=[x,z,-y],gltf_size=[dx,dz,dy],rotation_about_y=rot))
def route(s,n,x,y,z,dx,dy,rot=0):proxy(s,n,(x,y,z-.18),(dx,dy,.36),'walkable',rot)
def wallbanks(s,seed,depth=70,spacing=9,height=20,dark=False,spread=13):
 rr=random.Random(seed)
 for i,y in enumerate(range(-28,depth,spacing)):
  for ss in [-1,1]:
   x=ss*(spread+rr.uniform(-1.2,1.7));h=(height+rr.uniform(-4,7))*(1+max(0,y)*.004)
   a='P_CanyonCliff_B'
   ob=add(s,a,f'Cliff_{ss}_{i}',(x,y,-1),(1.4,spacing/5.8*1.21,h/9.8),rr.uniform(-.10,.10))
   add(s,'P_CanyonCliff_A',f'FarCliff_{ss}_{i}',(x+ss*8,y+2,h*.25),(1.7,1.8,h*.15),rr.uniform(-.13,.13))
def river(s,name,x0,y0,count,width=5,mt='water'):
 m=Mesh()
 for i in range(count):
  y=y0+i*4;a=x0+1.2*sin(y*.085);b=x0+1.2*sin((y+4)*.085)
  for l,u,c in [(-1,-.72,'shallow' if mt=='water' else mt),(-.72,.36,mt),(.36,.72,'deep' if mt=='water' else mt),(.72,1,'shallow' if mt=='water' else mt)]:
   m.poly([(a+l*width*.5,y,.05),(a+u*width*.5,y,.05),(b+u*width*.5,y+4,.05),(b+l*width*.5,y+4,.05)],c)
 o=m.make(name,s['geo']);o['asset_id']='P_CanalWaterStrip' if mt=='water' else 'P_DryCanalBed'
def camera(s,loc,target,lens,sky,energy=2.3,amb=.64,sun=(-10,-15,35)):
 sc=s['scene'];w=bpy.data.worlds.new(sc.name+'_World');w.use_nodes=True;sc.world=w
 nt=w.node_tree;bg=nt.nodes.get('Background');bg.inputs['Color'].default_value=(*lin(sky),1);bg.inputs['Strength'].default_value=amb
 cd=bpy.data.cameras.new(sc.name+'_Camera');cd.lens=lens;ob=bpy.data.objects.new(cd.name,cd);s['light'].objects.link(ob);ob.location=loc;ob.rotation_euler=(Vector(target)-ob.location).to_track_quat('-Z','Y').to_euler();sc.camera=ob
 sd=bpy.data.lights.new(sc.name+'_Sun','SUN');sd.energy=energy;sd.color=lin('FBD4AC' if sc.name!='M06_UNDERBELLY' else 'A5C1DC');sd.angle=math.radians(12)
 so=bpy.data.objects.new(sd.name,sd);s['light'].objects.link(so);so.location=sun;so.rotation_euler=(Vector((0,0,0))-so.location).to_track_quat('-Z','Y').to_euler()
 sc.render.engine='CYCLES';sc.cycles.device='CPU';sc.cycles.samples=22;sc.cycles.use_denoising=False;sc.cycles.max_bounces=4;sc.cycles.diffuse_bounces=2;sc.cycles.glossy_bounces=1
 sc.render.resolution_x=960;sc.render.resolution_y=540;sc.render.resolution_percentage=100;sc.render.image_settings.file_format='PNG';sc.view_settings.view_transform='AgX';sc.view_settings.look='AgX - Medium High Contrast';sc.view_settings.exposure=.25
# M03 broad convoy canyon, service deck, arch and river.
s=make_scene('M03_CONVOY')
box(s,'CanyonFoundation',(0,24,-2.25),72,140,2.02,'drybed',top='strata')
wallbanks(s,313,78,9,19,spread=18);river(s,'CanyonRiver',0,-36,31,7)
for i,y in enumerate(range(-25,60,7)):
 for ss in [-1,1]:
  add(s,'P_TerraceBlock',f'BankShelf{ss}_{i}',(ss*(7.6+1.4*sin(y*.08)),y,-.45),(2.1,1.85,1.1),.07*ss)
add(s,'P_ConvoyCanyonGate','ConvoyGate_Hero',(0,20,.15),(1.45,1.35,1.42))
add(s,'P_CanyonArch','SecondaryArch',(0,46,-.1),(2.2,2.0,2.25))
add(s,'P_ConvoyServiceDeck','CargoLanding',(10.2,-1,3.0),(1.02,1.05,1))
route(s,'CargoLanding',10.2,-1,3.88,9.7,8.4)
add(s,'P_ConvoyRelayTower','ConvoyTower',(13.2,2.0,3.88),(1.1,1.1,1.25))
add(s,'P_RelayTerminal','Terminal',(8.5,2.0,3.88))
add(s,'P_ManifestLedger','Manifest',(8.5,1.84,5.16),(.75,.75,.75))
for i in range(4):add(s,'P_FreightBundle',f'Cargo{i}',(13.0,-3.6+i*1.21,3.88),(.75,.75,.8),pi/2)
for i in range(6):add(s,'P_CanalEdge',f'CanalEdge{i}',(-5,-8+i*7,.0),(1.3,1.2,1))
for i in range(16):add(s,'P_RubbleScatter',f'Rock{i}',((-1 if i%2 else 1)*(5+rng.random()*3),-24+i*4.4,.4),(1.2,1.5,1.3),rng.random()*pi)
proxy(s,'GateLeft',(-8.5,20,4.1),(4.3,5.2,9),'barrier')
proxy(s,'GateRight',(8.5,20,4.1),(4.3,5.2,9),'barrier')
camera(s,(10,-27,14),(0,24,5.8),31,'D4DCD0',2.7,.76)
# M06 dark industrial ravine. Three refuge bays accessible by spurs from continuous deck.
s=make_scene('M06_UNDERBELLY')
box(s,'UnderbellyFoundation',(0,12,-10),45,85,.4,'dampink')
# Dark rugged physical walls made from base cliffs, selected default base geometry then apply scene-local blue-gray values.
wallbanks(s,606,45,8,21,spread=10)
# Dark inner retaining wall masses with architectural windows, corridor depth.
for i,y in enumerate(range(-17,36,7)):
 for ss in [-1,1]:
  box(s,f'UnderbellyWall{ss}_{i}',(ss*10.9,y,-6),3.4,7.0,13,'dampink',top='dampstone')
  add(s,'P_TerraceDoor',f'AncientInset{ss}_{i}',(ss*8.91,y,6.0),(1.05,1.0,1.45),pi/2)
for i in range(6):
 y=-15+i*5.90
 add(s,'P_UnderbellyCatwalk',f'Walk{i}',(0,y,5.0))
 route(s,f'Walk{i}',0,y,5.0,3.4,5.90)
 add(s,'P_IndustrialTrussBay',f'UnderTruss{i}',(0,y,-.8))
 add(s,'P_IndustrialTrussBay',f'OverTruss{i}',(0,y,6.1),(1.4,1,1.18))
 for ss in [-1,1]:
  # leave a gap opposite each actual side spur
  if (i in (1,3,5) and ss==(1 if i%3 else -1)):continue
  add(s,'P_IndustrialRailBay',f'Rail_{ss}_{i}',(ss*2.45,y,5.0),(1,1.92,1))
  proxy(s,f'Barrier{ss}_{i}',(ss*1.47,y,5.5),(.16,5.85,1.0),'barrier')
for j,(ss,y) in enumerate([(1,-9.1),(-1,2.7),(1,14.5)]):
 add(s,'P_UnderbellySpur',f'RescueSpur{j}',(ss*3.15,y,5))
 route(s,f'RescueSpur{j}',ss*3.15,y,5,5.6,2.9)
 add(s,'P_RefugeShelter',f'Refuge{j}',(ss*7.1,y,5),(.92,1.10,1.0),0)
 route(s,f'Refuge{j}',ss*7.1,y,5,4.1,4.0)
 add(s,'P_ShelterSignal',f'Signal{j}',(ss*6.0,y-1.7,5))
 add(s,'P_ShelterCargoStack',f'Cargo{j}',(ss*8.15,y+1.15,5),(.80,.80,.75))
for i,y in enumerate([-15,-7,1,9,17]):
 for ss in [-1,1]:
  add(s,'P_ServicePipeRun',f'Pipe{ss}_{i}',(ss*5.3,y,1.3),(1.0,1.48,1),0)
 add(s,'P_UnderbellyUtilityLight',f'Light{i}',(1.37,y,5),(.6,.8,.8),0)
for i in range(6):add(s,'P_DamagedGantryBeam',f'OldBeam{i}',((-1 if i%2 else 1)*5.0,-12+i*5.0,-2.0),(1.6,1.5,1.3),rng.random()*pi)
# Reset region below the authored platform network; no fake claim gravity physics.
proxy(s,'UnderbellyFall',(0,0,-3),(20,38,.4),'reset_volume')
camera(s,(2.8,-23,8.8),(0,10,5.6),29,'8FA4B5',1.85,.48,sun=(-5,-6,29))
# M12 dry/wet exact same underlying scene layout. No art change by replacing dam geometry.
def dam(wet):
 id='M12_DAM_WET' if wet else 'M12_DAM_DRY';s=make_scene(id)
 box(s,'DamValleyFoundation',(0,25,-2.15),75,140,1.92,'drybed',top='strata')
 wallbanks(s,1212,65,10,19,spread=22);river(s,'DamCanal',0,-36,20,6,'water' if wet else 'drybed')
 for i,x in enumerate([-11.7,-7.8,-3.9,0,3.9,7.8,11.7]):
  add(s,'P_DamPier',f'DamPier{i}',(x,12,.0),(1,1.07,1.18))
  if i in (1,3,5):
   add(s,'P_DamSluice',f'Sluice{i}',(x,8.0,.0),(1.02,1.05,1.05))
   add(s,'P_DamSluicePanel',f'SluicePanel{i}',(x,8.0,4.75 if wet else .66),(1.02,1.05,1.05))
   add(s,'P_SteppedSpillway',f'Bed{i}',(x,3.22,.0),(1,1.6,1))
   if wet:
    add(s,'P_RestoredWaterCascade',f'Cascade{i}',(x,5.16,-.04),(1,1.55,1.03))
    add(s,'P_CanalWaterStrip',f'Stream{i}',(x,-2.1,.13),(.62,.86,1))
  else:
   add(s,'P_TerraceBlock',f'WallBase{i}',(x,7.5,.0),(.95,1.3,1.0))
 # broken ring in center, open wedge near upper-right silhouette.
 for i in [0,2,3,4,5,6,7]:
  add(s,'P_DamBrokenRingSector',f'RingSector{i}',(0,10.0,11.3),(1.30,1.45,1.30),0,-i*pi/4)
 # Independent operator terraces and three consoles docked at dam foot.
 for i,x in enumerate([-12.2,0,12.2]):
  deck=add(s,'P_ConvoyServiceDeck',f'OperatorDeck{i}',(x,-9.9,2.3),(.75,.82,1))
  route(s,f'OperatorDeck{i}',x,-9.9,3.18,7.2,6.4)
  add(s,'P_ResonanceConsole',f'Console{i}',(x,-9.8,3.18))
  add(s,'P_ResonanceConduit',f'Conduit{i}',(x,-4.9,2.3),(1,1.2,1))
  add(s,'P_RetainingWall',f'OperatorWall{i}',(x,-13.15,3.18),(2.0,1,.55))
 # two links span between decks, remain present in both states
 for i,x in enumerate([-6.1,6.1]):
  add(s,'P_RebuiltBridgeDeck',f'WalkBridge{i}',(x,-10,3.18),(1.0,1.0,1))
  route(s,f'WalkBridge{i}',x,-10,3.256,6.30,2.60)
 if wet:
  for x in [-7.8,0,7.8]:
   for y in [15,20,25]:add(s,'P_CanalWaterStrip',f'ReservoirWater{x}_{y}',(x,y,6.15),(.8,.88,1))
 else:
  for x in [-7.8,0,7.8]:
   for y in [15,20,25]:add(s,'P_DryCanalBed',f'DryBed{x}_{y}',(x,y,6.15),(1.2,.9,1))
 for i in range(12):
  for ss in [-1,1]:
   add(s,'P_TerraceBlock',f'DamBank{ss}_{i}',(ss*(8+3*(i%2)),i*4-28,-.8),(2.3,1.70,.70),ss*.1)
 camera(s,(9,-31,16),(0,9,9),31,'9DAFC0' if wet else 'DFCCB1',2.3 if wet else 2.8,.68 if wet else .80)
 return s
dam(False);dam(True)
# M15 restored market: repaired roads, irrigation, workshop and physical modular bridge deck.
s=make_scene('M15_RESTORED_COMMUNITY')
box(s,'ValleyRestoredFoundation',(0,26,-2.30),75,155,2.27,'sienna',top='fielddark')
for ss in [-1,1]:
 box(s,f'ValleyGreenUnderfill{ss}',(ss*9.1,29,-.045),10.3,100,.065,'fielddark',top='grass')
 for i,y in enumerate([45,52,59,66]):
  add(s,'P_RestoredGardenPlot',f'FarPlot{ss}_{i}',(ss*7.8,y,.025),(1.6,1.65,.7))
  add(s,'P_RestorationBlossomTree',f'FarTree{ss}_{i}',(ss*11.5,y,.08),(1.3,1.3,1.2))
wallbanks(s,1515,75,11,12,spread=24);river(s,'IrrigationCanal',0,-30,28,5)
for i,y in enumerate(range(-23,47,6)):
 for ss in [-1,1]:
  add(s,'P_TerraceBlock',f'CommunityBank{ss}_{i}',(ss*6.5,y,-.10),(2.40,1.65,.78))
  add(s,'P_CanalEdge',f'IrrigationEdge{ss}_{i}',(ss*3.5,y,.05),(1.1,1.3,.65))
# paved shop/workshop platform right.
box(s,'CommunityTerrace',(9.1,-7.0,1.40),12.0,15.0,.48,'ochre',top='buff');route(s,'CommunityTerrace',9.1,-7,1.88,12,15)
add(s,'P_WorkshopCanopy','WorkshopRoof',(11.1,-4.2,1.88),(1.20,1.25,1.05))
add(s,'P_WorkshopBench','Bench',(10.8,-4.6,1.88),(.95,1,1))
add(s,'P_WorkshopRack','ToolRack',(12.9,-3.8,1.88),(.75,.75,1),pi/2)
add(s,'P_RepairLiftPlatform','RepairPlate',(7.0,-6.9,1.88),(.95,1,1))
for i,(x,y) in enumerate([(12.5,-12.2),(8.4,-12.2),(13.8,1.4)]):
 add(s,'P_MarketCanopy',f'MarketShade{i}',(x,y,1.88),(1,1.1,1),0)
 add(s,'P_MarketProduceCounter',f'Counter{i}',(x,y,1.88),(.9,.9,1))
# Opposite community garden terrace and repaired crossing connecting both.
box(s,'GardenTerrace',(-7.0,5.8,1.38),10.1,13,.50,'ochre',top='buff');route(s,'GardenTerrace',-7,5.8,1.88,10.1,13)
box(s,'CommunityLink',(5.5,1.12,1.40),4.3,2.8,.48,'ochre',top='buff');route(s,'CommunityLink',5.5,1.12,1.88,4.3,2.8)
box(s,'BridgeLandingRight',(5.5,3.5,1.40),4.3,3.3,.48,'ochre',top='buff');route(s,'BridgeLandingRight',5.5,3.5,1.88,4.3,3.3)
box(s,'BridgeLandingLeft',(-4.9,3.5,1.40),4.2,3.3,.48,'ochre',top='buff');route(s,'BridgeLandingLeft',-4.9,3.5,1.88,4.2,3.3)
add(s,'P_RebuiltBridgeDeck','RestoredBridge',(0,3.5,1.88),(1.12,1.05,1.0));route(s,'RestoredBridge',0,3.5,1.95,7.05,2.94)
for j,(x,y) in enumerate([(-8,1),(-8,5),(-8,9),(11,8),(11,13),(11,18)]):
 z=1.88 if x<0 else 1.55
 add(s,'P_RestoredGardenPlot',f'GardenPlot{j}',(x,y,z),(1,1.05,1))
for j,(x,y,z) in enumerate([(-10.8,-.3,1.88),(-11,10,1.88),(-4.0,11.4,1.88),(14,-10,1.88),(14,-.4,1.88),(10,12,1.5),(9,20,1.5),(-8,23,1.5),(-11,29,1.5)]):
 add(s,'P_RestorationBlossomTree',f'RestoredTree{j}',(x,y,z),(1.24,1.24,1.2),rng.random()*pi)
for j in range(18):
 y=-17+j*3.5;ss=(-1 if j%2 else 1);add(s,'P_Shrub',f'GardenShrub{j}',(ss*4.4,y,1.35),(1.4,1.4,1.25),rng.random()*pi)
for i in range(3):add(s,'P_TerraceLantern',f'Lamp{i}',(4.2,-12+i*5.2,1.88))
camera(s,(12,-23,13),(0,10,3),34,'CFE0D1',2.75,.78)
# Metrics/export. All scenes self-contained; original base assets are only referenced in authored collections, not duplicated in new kit.
def tris(o):o.data.calc_loop_triangles();return len(o.data.loop_triangles)
def export(sc,collection,filename):
 bpy.context.window.scene=sc
 bpy.ops.object.select_all(action='DESELECT')
 collection.hide_render=False; collection.hide_viewport=False
 for ob in collection.objects:ob.hide_set(False);ob.select_set(True)
 bpy.context.view_layer.objects.active=next(iter(collection.objects),None)
 bpy.ops.export_scene.gltf(filepath=str(ROOT/filename),export_format='GLB',use_selection=True,export_extras=True,export_apply=False,export_yup=True,export_animations=False)
 bpy.ops.object.select_all(action='DESELECT')
for i,o in enumerate(P.values()):o.location=((i%5)*12,(i//5)*12,0)
for ob in DEP.objects:ob.hide_set(True)
bpy.context.window.scene=kit_scene;bpy.context.view_layer.update()
for a in CAT:
 o=P[a['node']];a.update(triangles=tris(o),dimensions_xyz_m=[round(d,3) for d in o.dimensions],materials=[m.name for m in o.data.materials],status='original exported geometry; playability not asserted')
export(kit_scene,KIT,'sunstone_expansion_modular_kit.glb')
def make_batches(s):
 sc=s['scene'];g=s['geo']; bcol=col(sc,'RuntimeBatches_'+sc.name)
 bpy.context.window.scene=sc;bpy.context.view_layer.update()
 groups={};manifest=[]
 interactive={'P_RelayTerminal','P_ManifestLedger','P_ShelterSignal','P_ResonanceConsole','P_DamSluicePanel'}
 for ob in g.objects:
  aid=ob.get('asset_id','')
  if aid in interactive:
   q=bpy.data.objects.new(ob.name+'_Interactable',ob.data);bcol.objects.link(q);q.matrix_world=ob.matrix_world.copy();q['asset_id']=aid;q['interaction']=True if aid!='P_DamSluicePanel' else False;continue
  cx=math.floor(ob.location.x/30);cy=math.floor(ob.location.y/30)
  for poly in ob.data.polygons:
   mm=ob.data.materials[poly.material_index];key=(cx,cy,mm.name)
   if key not in groups:groups[key]=Mesh()
   mesh=groups[key];pts=[tuple(ob.matrix_world@ob.data.vertices[i].co) for i in poly.vertices]
   mesh.poly(pts,mm.name)
  manifest.append(dict(name=ob.name,asset_id=aid,blender_matrix_world=[[round(x,6) for x in row] for row in ob.matrix_world]))
 for (cx,cy,mt),m in sorted(groups.items()):
  ob=m.make(f'BATCH_{cx}_{cy}_{mt}',bcol);ob['spatial_cell_m']=30;ob['material']=mt
 return bcol,manifest
details=[]
for id,s in S.items():
 sc=s['scene'];g=s['geo'];c=s['col'];fname=id.lower()
 export(sc,g,fname+'_named_scene.glb');export(sc,c,fname+'_collisions.glb');bcol,layout=make_batches(s);export(sc,bcol,fname+'_scene.glb');(ROOT/(fname+'_layout.json')).write_text(json.dumps(layout,indent=2));bcol.hide_render=True
 for ob in bcol.objects:ob.hide_set(True)
 details.append(dict(id=id,scene_file=fname+'_scene.glb',named_scene_file=fname+'_named_scene.glb',layout_file=fname+'_layout.json',runtime_batch_nodes=len(bcol.objects),runtime_batch_triangles=sum(tris(o) for o in bcol.objects),collision_file=fname+'_collisions.glb',objects=len(g.objects),triangles=sum(tris(o) for o in g.objects),unique_new_nodes=sorted(set(s['uses'])&P.keys()),reused_m02_asset_ids=sorted(set(s['uses'])&P0.keys()),collision_count=len(c.objects),collision_triangles=sum(tris(o) for o in c.objects),proxies=s['proxies'],render=fname+'_preview.png'))
 c.hide_render=True
 for ob in c.objects:ob.hide_set(True)
manifest=dict(name='Sunstone complementary environment expansion v001',base_dependency=str(BASE.name),base_dependency_status='M02 base geometry reused, not duplicated in expansion modular kit. Assembled scenes embed reused mesh instances for standalone inspection.',coordinate='metres; Blender Z-up -> glTF Y-up via (x,z,-y)',new_asset_count=len(CAT),assets=CAT,scenes=details,refs=['M03_0-3','M06_0-3','M12_0-3','S01_10','S04_3'],notes=['All meshes original procedural and deterministic. No rigged actors, game code, vehicles, combat or music. Runtime scene GLB batches static geometry by spatial zone and material; separate named scene remains for artist edits. Interactables retained as named nodes. No Android FPS claimed.','Collision proxies separate; static environment physics and actual gameplay must be integrated and playtested.','Dry and wet M12 scenes share same dam placements, new water is explicitly state geometry.','Previews are actual geometry render, not AI images or fake gameplay.'])
(ROOT/'sunstone_expansion_manifest.json').write_text(json.dumps(manifest,indent=2))
bpy.context.window.scene=S['M15_RESTORED_COMMUNITY']['scene']
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'sunstone_expansion.blend'))
print('SUNSTONE_EXPORT_DONE',len(P),[(x['id'],x['triangles']) for x in details],flush=True)
if os.environ.get('SUNSTONE_RENDER','1')=='1':
 for id,s in S.items():
  bpy.context.window.scene=s['scene'];s['scene'].render.filepath=str(ROOT/(id.lower()+'_preview.png'))
  bpy.ops.render.render(write_still=True)
  print('SUNSTONE_RENDER_DONE',id,flush=True)

