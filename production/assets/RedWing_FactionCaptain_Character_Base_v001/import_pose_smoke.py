"""Re-import each exported GLB into Blender and sample both action tracks in a fresh scene."""
import bpy,os,json,math
from mathutils import Vector
P=os.path.dirname(os.path.abspath(__file__))
out={}
for name in ['RedWingPilot','FactionCaptain']:
 bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
 for a in list(bpy.data.actions):bpy.data.actions.remove(a)
 bpy.ops.import_scene.gltf(filepath=os.path.join(P,name+'_base_v001.glb'))
 rig=next(o for o in bpy.context.scene.objects if o.type=='ARMATURE');skin=next(o for o in bpy.context.scene.objects if o.type=='MESH' and any(m.type=='ARMATURE' for m in o.modifiers))
 tracks=list(rig.animation_data.nla_tracks);actions=[(t.name,t.strips[0].action) for t in tracks if len(t.strips)>0]
 if rig.animation_data.action:actions.append((rig.animation_data.action.name,rig.animation_data.action))
 unique={}
 for n,a in actions:
  key='Idle' if 'Idle' in n or 'Idle' in a.name else 'Gesture' if 'Gesture' in n or 'Gesture' in a.name else n
  unique[key]=a
 assert 'Idle' in unique and 'Gesture' in unique, [(n,a.name) for n,a in actions]
 for t in tracks:t.mute=True
 results={}
 def coords():
  deps=bpy.context.evaluated_depsgraph_get();o=skin.evaluated_get(deps);me=o.to_mesh();v=[Vector(x.co) for x in me.vertices];o.to_mesh_clear();return v
 for clip in ['Idle','Gesture']:
  a=unique[clip];rig.animation_data.action=a
  start,end=a.frame_range
  bpy.context.scene.frame_set(round(start));bpy.context.view_layer.update();v0=coords()
  sample=start+(end-start)*(.25 if clip=='Idle' else .5)
  bpy.context.scene.frame_set(round(sample));bpy.context.view_layer.update();v1=coords()
  drift=[(x-y).length for x,y in zip(v0,v1)]
  r={'sample_frame_range':[round(start,3),round(end,3)],'sample_frame':sample,'imported_vertices':len(v0),'changed_vertices':sum(x>.0001 for x in drift),'max_displacement_m':max(drift),'finite':all(math.isfinite(k) for x in v1 for k in x)}
  assert r['finite'] and r['changed_vertices']>0 and r['max_displacement_m']>.0005,(name,clip,r)
  results[clip]=r
 out[name]={'joint_count':len(rig.data.bones),'imported_mesh':skin.name,'actions':results,'status':'Blender exported GLB re-imported with rig/skin; both action samples move mesh. Runtime and artistic full-motion review still pending.'}
 print(name,out[name])
open(os.path.join(P,'character_reimport_qa.json'),'w').write(json.dumps(out,indent=2))
