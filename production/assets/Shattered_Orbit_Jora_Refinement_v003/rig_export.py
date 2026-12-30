import bpy,json
r=bpy.data.objects['Jora_Rig']
d=[{'name':b.name,'parent':b.parent.name if b.parent else None,'head':list(b.head_local),'tail':list(b.tail_local)} for b in r.data.bones]
assert len(d)==22;json.dump(d,open('actual_rig_rest.json','w'),indent=2)
