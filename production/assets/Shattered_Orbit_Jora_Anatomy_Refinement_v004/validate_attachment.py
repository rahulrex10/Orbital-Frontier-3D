import bpy,bmesh,json,math
from pathlib import Path
from collections import defaultdict
P=Path(__file__).resolve().parent
def load(p):
 bpy.ops.wm.open_mainfile(filepath=str(p));return bpy.data.objects['Jora_Body'],bpy.context.scene
def evaluate(o,s,f):
 s.frame_set(f);bpy.context.view_layer.update();deps=bpy.context.evaluated_depsgraph_get();e=o.evaluated_get(deps);a=e.to_mesh();v=[q.co.copy()for q in a.vertices];e.to_mesh_clear();return v
frames=[1,15,31,45,61]
def soles(o,s):
 inds=[v.index for v in o.data.vertices if v.co.z<.030]
 return {f:sorted(tuple(round(x,7)for x in v)for i,v in enumerate(evaluate(o,s,f))if i in set(inds))for f in frames}
o,s=load(P/'v003/source_v002/jora_character_v002.blend');p=soles(o,s)
o,s=load(P/'jora_character_v004.blend');q=soles(o,s)
assert p==q
m=o.data;adj=defaultdict(list)
for e in m.edges:a,b=e.vertices;adj[a].append(b);adj[b].append(a)
seen=set();comps=[]
for v in m.vertices:
 if v.index in seen:continue
 todo=[v.index];seen.add(v.index);c=[]
 while todo:
  i=todo.pop();c.append(i)
  for j in adj[i]:
   if j not in seen:seen.add(j);todo.append(j)
 comps.append(c)
hands=[x for x in comps if len(x)==501 and min(m.vertices[i].co.z for i in x)>.8 and max(m.vertices[i].co.z for i in x)<1.0]
assert len(hands)==2
bm=bmesh.new();bm.from_mesh(m);bm.verts.ensure_lookup_table();res=[]
for h in hands:
 idx=set(h);solid_edges=[e for e in bm.edges if all(v.index in idx for v in e.verts)]
 # both hands are watertight manifold, not floating fingers
 assert all(e.is_manifold for e in solid_edges)
 c=[m.vertices[i].co for i in h];side='L'if sum(v.x for v in c)<0 else 'R'
 cuff=[x for x in comps if len(x)==28 and all(.94<m.vertices[i].co.z<1.0 for i in x) and (sum(m.vertices[i].co.x for i in x)<0)==(side=='L')]
 assert len(cuff)==1
 wrist=[i for i in h if m.vertices[i].co.z>.943]
 ratios=[]
 for f in frames:
  v=evaluate(o,s,f);wv=[v[i]for i in wrist];cv=[v[i]for i in cuff[0]]
  wb=[[min(x[k]for x in wv),max(x[k]for x in wv)]for k in range(3)];cb=[[min(x[k]for x in cv),max(x[k]for x in cv)]for k in range(3)]
  overlap=[min(a[1],b[1])-max(a[0],b[0])for a,b in zip(wb,cb)];assert min(overlap)>.005
  ratios.append({'frame':f,'wrist_cuff_aabb_overlap_m':overlap})
 res.append({'side':side,'connected_vertices':len(h),'manifold_edges':len(solid_edges),'nonmanifold_edges':0,'proximal_wrist_vertices':len(wrist),'sampled_cuff_overlap':ratios})
bm.free()
out={'status':'PASS','scope':'5 actual native Idle evaluations; watertight connected hands with proximal wrist overlapping source cuff envelope (not full cloth simulation), exact source foot contact vertices unchanged','source_sole_vertex_samples':sum(len(x)for x in p.values()),'source_candidate_sole_coordinates_exact_at_1e7':True,'hands':res}
(P/'attachment_qa.json').write_text(json.dumps(out,indent=2));print(out)
