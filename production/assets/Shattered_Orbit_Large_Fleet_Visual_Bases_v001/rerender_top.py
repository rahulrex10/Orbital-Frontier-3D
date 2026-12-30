import bpy,os
root=os.path.dirname(os.path.abspath(__file__))
bpy.ops.wm.open_mainfile(filepath=os.path.join(root,'large_fleet_visual_bases.blend'))
sc=bpy.context.scene;cam=sc.camera;cam.location=(0,0,60);cam.rotation_euler=(0,0,0);cam.data.ortho_scale=65;sc.render.filepath=os.path.join(root,'fleet_top.png');bpy.ops.render.render(write_still=True)
