"""Split the production packs into origin-centred GLBs for other engines."""
from pathlib import Path
import bpy
import json
from mathutils import Vector

out=Path('build/parts').resolve()
out.mkdir(parents=True,exist_ok=True)
manifest={}
for pack in ('foundry','wayfinder','frontier-v2'):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(Path('web',pack+'.glb').resolve()))
    for top in [o for o in bpy.context.scene.objects if o.parent is None]:
        bpy.ops.object.select_all(action='DESELECT')
        top.location=(0,0,0)
        for o in [top,*top.children_recursive]:
            o.select_set(True)
        bpy.context.view_layer.update()
        meshes=[o for o in bpy.context.selected_objects if o.type=='MESH']
        corners=[o.matrix_world@Vector(c) for o in meshes for c in o.bound_box]
        assert corners,top.name
        size=[round(max(p[i] for p in corners)-min(p[i] for p in corners),4) for i in (0,2,1)]
        name='Verrin' if top.name=='Root' else top.name
        filename=name+'.glb'
        manifest[name]={'source':pack,'file':filename,'sizeXYZ_m':size,'triangles':sum(len(p.vertices)-2 for o in meshes for p in o.data.polygons)}
        bpy.ops.export_scene.gltf(filepath=str(out/filename),export_format='GLB',use_selection=True,export_animations=False)
(out/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
print('Exported',len(manifest),'individual assets')
