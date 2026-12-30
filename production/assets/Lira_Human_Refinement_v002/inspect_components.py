import bpy,json
from pathlib import Path
o=bpy.data.objects['Lira_Skinned'];d=o.data
adj=[[]for v in d.vertices]
for e in d.edges:a,b=e.vertices;adj[a].append(b);adj[b].append(a)
seen=set();cs=[]
for i in range(len(adj)):
 if i in seen:continue
 stack=[i];seen.add(i);v=[]
 while stack:
  j=stack.pop();v.append(j)
  for k in adj[j]:
   if k not in seen:seen.add(k);stack.append(k)
 mi={p.material_index for p in d.polygons if p.vertices[0] in set(v)} # small
 p=[d.vertices[k].co for k in v];lo=[round(min(q[a] for q in p),4)for a in range(3)];hi=[round(max(q[a]for q in p),4)for a in range(3)]
 cs.append({'first':min(v),'last':max(v),'count':len(v),'mat':[d.materials[m].name for m in mi],'lo':lo,'hi':hi})
Path(__file__).with_name('components.json').write_text(json.dumps(cs,indent=2))
for j,c in enumerate(cs):print(j,c)
