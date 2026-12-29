"""Original non-character concept encounter mechanisms. Reuses verified environment asset geometries.
No real weapon, game runtime, or new encounter implementation."""
import math, sys, json
from pathlib import Path
import bpy
from mathutils import Vector
P=Path(__file__).resolve().parent
TAU=2*math.pi
KITS={'lumen':P.parent/'lumen_prototype/lumen_modular_kit.glb','vale':P.parent/'vale_prototype/vale_wayfinder_modular_kit.glb','sunstone':P.parent/'sunstone_expansion/sunstone_expansion_modular_kit.glb'}
pal={'Slate':((.098,.124,.17),.79,.12,0),'VioletDark':((.065,.035,.11),.77,.18,0),'VioletStone':((.24,.115,.38),.72,.18,0),'Amethyst':((.45,.27,.65),.67,.13,.10),'Lavender':((.58,.51,.75),.72,.06,.13),'Teal':((.12,.55,.53),.60,.10,.25),'Bronze':((.30,.19,.09),.72,.20,0),'Ivory':((.54,.48,.36),.84,.08,0),'Reference':((.2,.37,.38),.9,0,0)}
def setup(name):
 bpy.ops.wm.read_factory_settings(use_empty=True);s=bpy.context.scene;s.name=name;s.unit_settings.system='METRIC';s.render.fps=30;s.frame_start=1;s.frame_end=61
 mats={}
 for n,(rgb,rough,metal,em) in pal.items():
  m=bpy.data.materials.new(n);m.diffuse_color=(*rgb,1);m.use_nodes=True;bs=m.node_tree.nodes['Principled BSDF'];bs.inputs['Base Color'].default_value=(*rgb,1);bs.inputs['Roughness'].default_value=rough;bs.inputs['Metallic'].default_value=metal;bs.inputs['Emission Color'].default_value=(*rgb,1);bs.inputs['Emission Strength'].default_value=em;mats[n]=m
 return s,mats
def mesh(name,v,f,matnames,material_indices=None):
 m=bpy.data.meshes.new(name);m.from_pydata(v,[],f);m.update();m.validate()
 for n in matnames:m.materials.append(M[n])
 if material_indices:
  for q,i in zip(m.polygons,material_indices):q.material_index=i
 o=bpy.data.objects.new(name,m);S.collection.objects.link(o);return o
def box(name,c,size,mat):
 x,y,z=c;u,v,w=[x/2 for x in size];vs=[(x+a*u,y+b*v,z+d*w)for d in[-1,1]for b in[-1,1]for a in[-1,1]];fs=[(0,2,3,1),(4,5,7,6),(0,1,5,4),(2,6,7,3),(0,4,6,2),(1,3,7,5)]
 return mesh(name,vs,fs,[mat])
def gem(name,scale,matnames=('VioletStone','Amethyst','VioletDark','Lavender'),n=6):
 x,y,z=scale;vs=[(0,0,-z)]
 for k in range(2):
  zz=(-.33 if k==0 else .24)*z;factor=.80 if k==0 else 1
  for i in range(n):
   a=TAU*i/n+.18*k;vs.append((x*factor*math.cos(a),y*factor*math.sin(a),zz+.09*z*math.sin(2*a)))
 vs.append((.12*x,0,z));top=len(vs)-1;fs=[];mi=[]
 for i in range(n):
  j=(i+1)%n;fs.extend([(0,1+j,1+i),(1+i,1+j,1+n+j),(1+i,1+n+j,1+n+i),(1+n+i,1+n+j,top)]);mi.extend([2,(i+1)%len(matnames),i%len(matnames),3%len(matnames)])
 return mesh(name,vs,fs,list(matnames),mi)
def pivot(name,loc=(0,0,0),parent=None):
 o=bpy.data.objects.new(name,None);S.collection.objects.link(o);o.empty_display_type='PLAIN_AXES';o.location=loc;o.parent=parent;return o
def attach(o,parent,loc=(0,0,0),scale=(1,1,1),rot=(0,0,0)):
 o.parent=parent;o.location=loc;o.rotation_euler=rot;o.scale=scale;return o
def reuse(kit,requested):
 before=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=str(KITS[kit]));new=[x for x in bpy.data.objects if x not in before];keep={}
 for name in requested:
  ob=next(x for x in new if x.name==name and x.type=='MESH');ob.parent=None;ob.location=(0,0,0);ob.rotation_euler=(0,0,0);ob.scale=(1,1,1);keep[name]=ob
 for x in new:
  if x not in keep.values():bpy.data.objects.remove(x,do_unlink=True)
 for n,x in keep.items():x['reused_original_module']=n;x['source_kit']=KITS[kit].name
 return keep
def clone(o,name):
 n=o.copy();n.data=o.data;S.collection.objects.link(n);n.name=name;return n
def animate(o,frames,locs=None,rots=None):
 for i,f in enumerate(frames):
  S.frame_set(f)
  if locs:o.location=locs[i];o.keyframe_insert(data_path='location',frame=f)
  if rots:o.rotation_euler=rots[i];o.keyframe_insert(data_path='rotation_euler',frame=f)
 if o.animation_data and o.animation_data.action:o.animation_data.action.name=o.name+'_Loop'
FR=[1,16,31,46,61]
def anomaly():
 assets=reuse('lumen',['P_LumenMirrorSplinter']);root=pivot('Vale_Anomaly_Root');core=pivot('Anomaly_CorePivot',(0,0,2.1),root)
 attach(gem('Anomaly_Faceted_Core',(1.01,.72,1.17)),core)
 for i,(x,y,z) in enumerate([(-.8,-.28,.22),(.66,-.33,.49),(-.42,.42,-.69),(.35,.48,-.48),(.06,-.74,.00)]):
  o=gem('Anomaly_EmbeddedFacet_%02d'%i,(.36,.24,.48));attach(o,core,(x,y,z),rot=(.3*i,-.4*i,.38*i))
 animate(core,FR,[(0,0,2.1),(0,0,2.17),(0,0,2.25),(0,0,2.17),(0,0,2.1)],[(0,0,0),(.11,.08,.10),(.19,.13,.22),(.11,.08,.10),(0,0,0)])
 orig=assets['P_LumenMirrorSplinter'];pivots=[]
 for i,(x,y,z) in enumerate([(-1.32,.08,2.4),(1.26,.23,2.72),(-.95,-.26,1.25),(.89,-.20,1.18),(.05,.65,3.5)]):
  p=pivot('Anomaly_FloatingShard_Pivot%02d'%i,(x,y,z),root);pivots.append(p)
  if i in [0,1]:
   ob=orig if i==0 else clone(orig,'P_LumenMirrorSplinter_Reuse2')
   # shared actual existing geometry, palette unchanged; new original purple facets define aggregate.
   attach(ob,p,(0,0,-.48),(.17,.17,.17),(.30,-.35 if i==0 else .38,.16))
  else:attach(gem('Anomaly_Shard_%02d'%i,(.26,.16,.47)),p,rot=(.35,.4*i,.2*i))
  sign=-1 if i%2==0 else 1
  animate(p,FR,[(x,y,z),(x+sign*.05,y,z+.09),(x+sign*.13,y+.04,z+.19),(x+sign*.05,y,z+.09),(x,y,z)],[(0,0,0),(.07,.1*sign,0),(.15,.24*sign,.04),(.07,.1*sign,0),(0,0,0)])
 coll=[box('REF_Anomaly_OuterEnvelope',(0,0,2.25),(3.8,2.4,3.8),'Reference')]
 return root,[core]+pivots,coll,{'classification':'Vale Anomaly, S02_4 purple floating crystal aggregate. Proposed environmental visual hazard, no named source enemy or confirmed M17 binding.','reused':['lumen_modular_kit.glb:P_LumenMirrorSplinter two instances'], 'collision_scope':'Conservative separate visual reference envelope only. No collision activation or scripted exposure.'},(0,0,2.0),4.9
def choir():
 a=reuse('lumen',['P_LumenPrismGateRing']);v=reuse('vale',['P_ResonancePillar_KIT']);root=pivot('Hollow_Choir_Root')
 ring=a['P_LumenPrismGateRing'];attach(ring,root,(0,0,0),(.48,.48,.48))
 pillar=v['P_ResonancePillar_KIT'];attach(pillar,root,(-2.78,.06,0),(.51,.51,.59));attach(clone(pillar,'P_ResonancePillar_ReuseR'),root,(2.78,.06,0),(.51,.51,.59))
 pivots=[]
 for i,(x,y,z) in enumerate([(-.90,-.18,2.35),(0,-.21,2.90),(.90,-.18,2.35)]):
  p=pivot('Choir_VoicePivot_%02d'%i,(x,y,z),root);pivots.append(p)
  attach(gem('Choir_VoiceFragment_%02d'%i,(.27,.12,.47),('Bronze','Teal','Slate','Lavender')),p)
  attach(gem('Choir_InnerMarker_%02d'%i,(.09,.085,.22),('Teal','Lavender','Slate','Lavender')),p,(0,-.095,0))
  k=(-1,0,1)[i]
  animate(p,FR,[(x,y,z),(x+.08*k,y,z+.07),(x+.15*k,y-.06,z+.19),(x+.08*k,y,z+.07),(x,y,z)],[(0,0,0),(.12,.12*k,.12),(.24,.30*k,.22),(.12,.12*k,.12),(0,0,0)])
 coll=[box('REF_Choir_Frame_Left',(-2.28,0,2.45),(.55,.85,4.7),'Reference'),box('REF_Choir_Frame_Right',(2.28,0,2.45),(.55,.85,4.7),'Reference'),box('REF_Choir_Cap',(0,0,4.8),(3.7,.7,.47),'Reference')]
 return root,pivots,coll,{'classification':'M16 THE HOLLOW CHOIR source current boss (story.js line 403). Proposed resonance obstruction variant distinct from M14 Choir Warden; no new coded boss.','reused':['lumen_modular_kit.glb:P_LumenPrismGateRing','vale_wayfinder_modular_kit.glb:P_ResonancePillar_KIT two instances'],'collision_scope':'Reference frame boxes only. Central route remains clear. Floating voices decorative; no frequency puzzle or hit logic.'},(0,0,2.5),6.8
def road():
 a=reuse('sunstone',['P_RebuiltBridgeDeck','P_DamSluicePanel','P_DamPier']);root=pivot('Roadkeeper_Root')
 bridge=a['P_RebuiltBridgeDeck'];attach(bridge,root)
 left=a['P_DamPier'];attach(left,root,(0,-1.70,0),(.22,.22,.94));attach(clone(left,'P_DamPier_ReuseRight'),root,(0,1.70,0),(.22,.22,.94))
 gatep=pivot('Roadkeeper_LiftingPanel_Pivot',(0,0,0),root)
 panel=a['P_DamSluicePanel'];panel.rotation_mode='XYZ';attach(panel,gatep,(0,0,0),(.78,.85,.60),(0,0,math.pi/2))
 # Original visual latch emblem; keep source panel mesh unchanged.
 marker=gem('Roadkeeper_DiamondSeal',(.15,.18,.25),('Bronze','Ivory','Slate','Teal'));attach(marker,gatep,(-.26,0,1.95),rot=(0,0,math.pi/2))
 animate(gatep,FR,[(0,0,0),(0,0,1.2),(0,0,2.8),(0,0,1.2),(0,0,0)],None)
 coll=[box('REF_Roadkeeper_ClosedPanel',(-.30,0,1.4),(.40,2.72,2.8),'Reference'),box('REF_Roadkeeper_Deck',(0,0,-.13),(6.3,2.8,.26),'Reference'),box('REF_Roadkeeper_PostL',(0,-1.70,2.83),(.82,.82,5.67),'Reference'),box('REF_Roadkeeper_PostR',(0,1.70,2.83),(.82,.82,5.67),'Reference')]
 return root,[gatep],coll,{'classification':'M15 ROADKEEPER source current brute (story.js line 379); proposed physical bridge obstruction per Bible v3, not new character.','reused':['sunstone_expansion_modular_kit.glb:P_RebuiltBridgeDeck','sunstone_expansion_modular_kit.glb:P_DamSluicePanel','sunstone_expansion_modular_kit.glb:P_DamPier two instances'],'collision_scope':'Separate static closed-position reference boxes. Must be explicitly updated during gameplay integration. At maximum lift panel bottom 2.824m above deck, no actual navigation/player controller claim.'},(0,0,2.65),9.4

def select(objs):
 bpy.ops.object.select_all(action='DESELECT')
 for o in objs:o.hide_set(False);o.select_set(True)
 bpy.context.view_layer.objects.active=objs[0]
def export(objs,name,anim):
 S.frame_set(1);select(objs)
 bpy.ops.export_scene.gltf(filepath=str(P/name),export_format='GLB',use_selection=True,export_yup=True,export_extras=True,export_animations=anim,export_animation_mode='SCENE',export_anim_slide_to_zero=True)
def children(root):return [root]+list(root.children_recursive)
def worldpos(f,ob):
 S.frame_set(f);bpy.context.view_layer.update()
 return ob.matrix_world.translation.copy()
def run(name,builder):
 global S,M
 S,M=setup(name);root,pivots,coll,meta,target,scale=builder()
 obs=children(root)
 export(obs,name+'_Base.glb',True);export(coll,name+'_Collision_Reference.glb',False)
 for o in coll:o.hide_render=True;o.hide_set(True);o.display_type='WIRE'
 stats={}
 for p in pivots:
  a,b,c=[worldpos(f,p) for f in [1,31,61]];move=(b-a).length;err=(c-a).length;assert move>.02 and err<1e-6
  stats[p.name]={'mid_displacement_m':move,'loop_error_m':err}
 counts={}
 for o in obs+coll:
  if o.type=='MESH':
   o.data.calc_loop_triangles();counts[o.name]={'triangles':len(o.data.loop_triangles),'material_slots':len(o.data.materials),'reused_original_module':o.get('reused_original_module')}
 data={'asset_id':'ENV.ENCOUNTER.'+name.upper()+'@v001','proposal_only':True,'axis':'Blender Z up, glTF Y up, meters; X-route bridge','source':meta,'files':{'base':name+'_Base.glb','editable':name+'_Base.blend','collision_reference':name+'_Collision_Reference.glb'},'counts':counts,'pivots':stats,'animation':{'seconds':2,'frames':[1,61],'fps':30},'status':'Base visuals and pivot animation only; no gameplay, physics, APK or device performance claim.'}
 (P/(name+'_manifest.json')).write_text(json.dumps(data,indent=2));print('QA',name,stats,flush=True)
 S.frame_set(1);w=bpy.data.worlds.new('Studio');w.use_nodes=True;w.node_tree.nodes['Background'].inputs['Color'].default_value=(.08,.12,.15,1);w.node_tree.nodes['Background'].inputs['Strength'].default_value=.8;S.world=w
 mat=bpy.data.materials.new('StudioGround');mat.use_nodes=True;mat.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.055,.07,.085,1)
 bpy.ops.mesh.primitive_plane_add(size=100,location=(0,0,-.30));ground=bpy.context.object;ground.data.materials.append(mat)
 def light(n,l,e,col,size):
  d=bpy.data.lights.new(n,'AREA');d.energy=e;d.color=col;d.shape='DISK';d.size=size;o=bpy.data.objects.new(n,d);S.collection.objects.link(o);o.location=l;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
 light('Key',(-5,-8,9),1200,(1,.86,.75),6);light('Fill',(6,-5,5),700,(.66,.82,1),5);light('Rim',(2,6,7),1200,(.60,.79,1),5)
 d=bpy.data.cameras.new('StageCamera');cam=bpy.data.objects.new('StageCamera',d);S.collection.objects.link(cam);S.camera=cam;d.type='ORTHO';d.ortho_scale=scale
 S.render.engine='CYCLES';S.cycles.samples=8;S.cycles.use_denoising=False;S.cycles.max_bounces=3;S.render.threads_mode='FIXED';S.render.threads=2;S.render.resolution_x=650;S.render.resolution_y=520;S.render.resolution_percentage=100;S.render.image_settings.file_format='PNG';S.view_settings.view_transform='AgX'
 cam.location=(5,-9,5.3) if name!='Roadkeeper' else (7,-9,6.3);cam.rotation_euler=(Vector(target)-cam.location).to_track_quat('-Z','Y').to_euler()
 select(obs);bpy.ops.wm.save_as_mainfile(filepath=str(P/(name+'_Base.blend')))
 if '--skip-render' not in sys.argv and ('--render-road-only' not in sys.argv or name=='Roadkeeper_Bridge_Obstruction'):
  for frame,label in [(1,'rest'),(31,'tell')]:
   S.frame_set(frame);S.render.filepath=str(P/(name+'_'+label+'.png'));bpy.ops.render.render(write_still=True);print('RENDERED',name,label,flush=True)
for name,builder in [('Vale_Anomaly',anomaly),('Hollow_Choir_Obstruction',choir),('Roadkeeper_Bridge_Obstruction',road)]:run(name,builder)
