import bpy, math, json, os
from mathutils import Vector
from math import sin,cos,pi
ROOT=os.path.dirname(os.path.abspath(__file__))
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
sc=bpy.context.scene;sc.unit_settings.system='METRIC';sc.unit_settings.scale_length=1
M={}
def mat(k,c,metal=0,rough=.75):
 m=bpy.data.materials.new(k);m.diffuse_color=(*c,1);m.use_nodes=True;p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*c,1);p.inputs['Metallic'].default_value=metal;p.inputs['Roughness'].default_value=rough;M[k]=m;return m
for a in [('Copper',(.36,.15,.07),.65,.58),('CopperEdge',(.62,.33,.15),.55,.49),('Patina',(.10,.25,.22),.28,.8),('Ink',(.045,.055,.05),0,.8),('Cream',(.68,.59,.40),0,.83),('RustRed',(.46,.12,.075),0,.8),('Stone',(.30,.26,.20),0,.88),('StoneFace',(.43,.38,.29),0,.85),('StoneEdge',(.19,.16,.13),0,.9),('Canvas',(.13,.29,.27),0,.95),('Thread',(.72,.54,.29),0,.94),('Steel',(.17,.20,.21),.48,.63),('Teal',(.12,.36,.34),.1,.65)]:mat(*a)
parts=[];records=[];roots=[]
def mesh(n,v,f,material,idxs=None):
 me=bpy.data.meshes.new(n);me.from_pydata(v,[],f);me.update();o=bpy.data.objects.new(n,me);sc.collection.objects.link(o)
 for mn in (material if isinstance(material,list) else [material]):me.materials.append(M[mn])
 if idxs:
  for p,i in zip(me.polygons,idxs):p.material_index=i
 parts.append(o);return o
def box(n,center,dims,material,rot=0):
 bpy.ops.mesh.primitive_cube_add(size=1,location=center);o=bpy.context.object;o.name=n;o.dimensions=dims;o.rotation_euler.z=rot;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.data.materials.append(M[material]);parts.append(o);return o
def cyl(n,r,d,z,material,xy=(0,0),N=40):
 bpy.ops.mesh.primitive_cylinder_add(vertices=N,radius=r,depth=d,location=(*xy,z));o=bpy.context.object;o.name=n;o.data.materials.append(M[material]);parts.append(o);return o
def ann(n,angles,ri,ro,z0,z1,material,notches=None,irregular=False):
 vs=[];L=len(angles)
 for i,a in enumerate(angles):
  q=ro*(1+.045*sin(i*2.7)) if irregular else ro
  q-=notches.get(i,0) if notches else 0
  p=ri*(1+.04*cos(i*3.2)) if irregular else ri
  zz=z1+(.002*sin(i*2.1) if irregular else 0)
  vs.extend([(p*cos(a),p*sin(a),z0),(q*cos(a),q*sin(a),z0),(p*cos(a),p*sin(a),zz),(q*cos(a),q*sin(a),zz)])
 f=[];ids=[]
 for i in range(L-1):
  a=4*i;b=a+4; f.extend([(a,b,b+1,a+1),(a+2,a+3,b+3,b+2),(a,a+2,b+2,b),(a+1,b+1,b+3,a+3)]);ids.extend([2,0 if (not irregular or i%3) else 1,2,1])
 f.extend([(0,1,3,2),(4*(L-1),4*(L-1)+2,4*(L-1)+3,4*(L-1)+1)]);ids.extend([2,2]);return mesh(n,vs,f,material,ids)
def finish(id,name,desc,missions,pivot):
 global parts
 bpy.ops.object.select_all(action='DESELECT');
 for o in parts:o.select_set(True)
 bpy.context.view_layer.objects.active=parts[0];bpy.ops.object.join();o=bpy.context.object;o.name=name;o.data.name=name+'_Mesh';sc.cursor.location=(0,0,0);bpy.ops.object.origin_set(type='ORIGIN_CURSOR');o['asset_id']=id;o['version']='v001';o['description']=desc;o['source_reference']='Stitch/S04_1.jpg; master bible (motif ledger); original geometry';o['pivot']=pivot
 bpy.ops.export_scene.gltf(filepath=os.path.join(ROOT,name+'.glb'),export_format='GLB',use_selection=True,export_extras=True,export_yup=True)
 o.data.calc_loop_triangles();records.append(dict(id=id,node=name,file=name+'.glb',description=desc,missions=missions,pivot=pivot,dimensions_xyz_m=[round(x,5) for x in o.dimensions],blender_triangles=len(o.data.loop_triangles),material_names=[m.name for m in o.data.materials],collision='handheld interaction only; no static world collision' if 'FLAG' not in id else 'visual dressing; cloth not simulated'))
 roots.append(o);parts=[];return o
# Copper compass: closed base, warm metal face, crescent inlay, precisely 3 keyed rim recesses.
cyl('body',.046,.014,.007,'Copper');cyl('dial',.039,.0015,.015,'Cream');
angles=[2*pi*i/72 for i in range(73)];notches={12:.005,36:.005,60:.005}
ann('three_notched_bezel',angles,.039,.049,.010,.019,['CopperEdge','Copper','Patina'],notches)
for i in range(0,12):
 a=2*pi*i/12;box('tick',(0.034*cos(a),.034*sin(a),.0165),(.005,.001,.001),'Ink',a)
# crescent is a flat inlay ring sector, explicitly independent of three bezel notches
ann('crescent',[math.radians(35+14*i) for i in range(19)],.015,.019,.016,.017,['Patina','Patina','Patina'])
mesh('needle',[(0,.032,.019),(-.004,0,.019),(0,-.024,.019),(.004,0,.019)],[(0,1,3),(1,2,3)],['RustRed','Ink'],[0,1]);cyl('pin',.003,.002,.020,'CopperEdge',N=16)
# Small lanyard eye above dial, a real opening; not a fourth notch.
a=[2*pi*i/24 for i in range(25)];eye=ann('eye',a,.004,.008,.005,.011,['CopperEdge','Copper','Patina']);eye.location.y=.052
finish('PROP.STORY.COPPER_COMPASS@v001','P_CopperCompass','Palm-size copper dial with three distinct rim recesses and crescent inlay; static needle; one lanyard eye.', ['M02','M03','M07','M11','M18'],'base center; dial +Z; keyed recesses at 60/180/300 degrees')
# Hand-held broken stone ring. Open end fractures and chipped top, no giant world geometry duplicate.
shard=ann('stone_shard',[math.radians(25+19*i) for i in range(18)],.034,.057,0,.020,['StoneFace','Stone','StoneEdge'],irregular=True)
# Copper-toned mineral streak on selected top faces, no floating geometry.
shard.data.materials.append(M['Copper']);
for k in (3,4,6):shard.data.polygons[4*k+1].material_index=3
finish('PROP.STORY.BROKEN_RING_HANDHELD@v001','P_BrokenRingHandheld','Handheld faceted stone annulus with open fracture, warm mineral seam; distinct from monumental orbital fragments.', ['M03','M07','M11','M18'],'base center of original annulus')
# Flag lying on XY plane with authored static ragged/corrugated edge; not dynamic simulation.
x=[0,.10,.22,.34,.45,.56,.65];ys=[-.18,-.09,0,.09,.18];v=[]
for i,u in enumerate(x):
 for j,y in enumerate(ys):
  yy=y*(1-.15*u/.65); xx=u- .045*(u/.65)**3*(1-abs(y)/.18);v.append((xx,yy,.014*sin(2*pi*u/.38)*(.3+u)+.008*cos(y*14)))
f=[]
for i in range(6):
 for j in range(4):a=i*5+j;f.append((a,a+5,a+6,a+1))
flag=mesh('woven_flag',v,f,'Canvas');s=flag.modifiers.new('canvas thickness','SOLIDIFY');s.thickness=.002;bpy.context.view_layer.objects.active=flag;bpy.ops.object.modifier_apply(modifier=s.name)
# Geometric original three open roads mark; placement is on cloth display face, not copied brand.
def stitch(n,xx,yy,length,width,angle):
 vv=[];ff=[]
 for i in range(13):
  u=(i/12-.5)*length
  for q in (-width/2,width/2):
   x=xx+u*cos(angle)-q*sin(angle);y=yy+u*sin(angle)+q*cos(angle);hit,p,_,_=flag.ray_cast(Vector((x,y,.2)),Vector((0,0,-1)));assert hit,(n,x,y);vv.append((x,y,p.z+.002))
 for i in range(12):ff.append((2*i,2*i+2,2*i+3,2*i+1))
 mesh(n,vv,ff,'Thread')
for i,(xx,yy,rr) in enumerate([(.21,.045,.31),(.31,0,0),(.41,-.045,-.31)]):stitch('woven_road',xx,yy,.095,.015,rr)
box('hoist',(-.009,0,0),(.024,.365,.015),'StoneEdge');stitch('edge_top',.29,.145,.54,.008,0);stitch('edge_bottom',.29,-.145,.54,.008,0)
finish('PROP.STORY.THREE_ROADS_FLAG@v001','P_ThreeRoadsFlag','Original cloth faction banner concept; three open roads mark, subdued woven teal and thread edging; static cloth only.', ['M02','M06','M12','M18'],'hoist center, local X fly, local Y height when mounted')
# Palm-size data seal, ledger board already exists in Sunstone; separate data-token object with keyed silhouette.
mesh('seal_shell',[(-.037,-.025,0),(.023,-.025,0),(.039,-.009,0),(.039,.025,0),(-.037,.025,0),(-.037,-.025,.012),(.023,-.025,.012),(.039,-.009,.012),(.039,.025,.012),(-.037,.025,.012)],[(0,4,3,2,1),(5,6,7,8,9),(0,1,6,5),(1,2,7,6),(2,3,8,7),(3,4,9,8),(4,0,5,9)],'Steel')
box('ceramic_face',(-.004,0,.013),(.057,.038,.003),'Patina');
for i in range(3):box('signature_witness',(i*.014-.017,.005,.015),(.006,.017,.001),'CopperEdge')
for i in range(4):box('read_contacts',(i*.009-.017,-.017,.015),(.004,.006,.001),'CopperEdge')
box('serial_bar',(-.005,.017,.015),(.035,.003,.001),'Ink')
finish('PROP.STORY.ARCHIVE_DATA_SEAL@v001','P_ArchiveDataSeal','Keyed palm-size archive evidence token, three witness bars; no actual electronic or security functionality.', ['M07','M09','M10','M18'],'base center; witness face +Z')
# Keep all four objects in source file at separate positions, clean source no camera props.
for i,o in enumerate(roots):o.location=(i*.85,0,0)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT,'story_props.blend'))
with open(os.path.join(ROOT,'story_props_manifest.json'),'w') as f:json.dump({'schema':'story-props-v001','units':'meters','coordinate':'Blender Z-up; glTF Y-up','assets':records,'reuse':[{'id':'ENV.SUNSTONE.INTERACT.PAPER_GLIDER@v001','reason':'existing approved paper glider, no duplicate'},{'id':'ENV.SUNSTONE.INTERACT.MANIFESTLEDGER@v001','reason':'existing physical ledger; new data seal is separate'}]},f,indent=2)
# Two renders per prop with identical relative camera offsets, individual framing. No visual scaling in export.
sc.render.engine='CYCLES';sc.cycles.device='CPU';sc.cycles.samples=32;sc.cycles.use_denoising=False;sc.render.threads_mode='FIXED';sc.render.threads=4;sc.render.resolution_x=480;sc.render.resolution_y=340;sc.render.resolution_percentage=100;sc.render.image_settings.file_format='PNG';sc.world.color=(.22,.22,.22);sc.view_settings.view_transform='AgX'
def area(n,pos,power,size,target):
 d=bpy.data.lights.new(n,'AREA');d.energy=power;d.shape='DISK';d.size=size;o=bpy.data.objects.new(n,d);sc.collection.objects.link(o);o.location=pos;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler();return o
camd=bpy.data.cameras.new('Inspection');cam=bpy.data.objects.new('Inspection',camd);sc.collection.objects.link(cam);sc.camera=cam;camd.type='ORTHO'
for i,o in enumerate(roots):
 for x in roots:x.hide_render=x!=o
 o.location=(0,0,0);bpy.context.view_layer.update();center=sum((o.matrix_world@Vector(c) for c in o.bound_box),Vector())/8;size=max(o.dimensions);lights=[]
 for n,p,e,ss in [('key',(-2,-3,4),180,2),('fill',(3,-1,2),55,2),('rim',(1,3,3),95,2)]:lights.append(area(n,center+Vector(p)*size,e*size*size,ss*size,center))
 for j,angle in enumerate([(.25,-.7,1.8),(1.1,.55,.55)]):
  cam.location=center+Vector(angle)*size*3;cam.rotation_euler=(center-cam.location).to_track_quat('-Z','Y').to_euler();camd.ortho_scale=size*1.55;sc.render.filepath=os.path.join(ROOT,f'preview_{i}_{j}.png');bpy.ops.render.render(write_still=True)
 for l in lights:bpy.data.objects.remove(l,do_unlink=True)
