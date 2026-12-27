"""After node tools/pose_library.mjs, run blender -b -t 4 -P tools/bake_actions.py."""
from pathlib import Path
import json
import bpy as b

root=Path(__file__).resolve().parents[1]
work=root/'build'/'vanguard'
b.ops.wm.open_mainfile(filepath=str(root/'blender'/'Vanguard.blend'))
pilot=b.data.objects['Vanguard']
pilot.animation_data_create()
library=json.loads((work/'actions.json').read_text())
s=b.context.scene
s.render.fps=library['fps']
for name,tracks in library['library'].items():
    action=b.data.actions.new(name)
    action.use_fake_user=True
    for path,samples in tracks.items():
        joint,prop=path.split('.')
        bone=pilot.pose.bones[joint]
        bone.rotation_mode='QUATERNION'
        for axis,series in enumerate(zip(*samples)):
            curve=action.fcurves.new(bone.path_from_id(prop),index=axis,action_group=joint)
            curve.keyframe_points.add(len(series))
            curve.keyframe_points.foreach_set('co',[value for i,x in enumerate(series,1) for value in (i,x)])
            for p in curve.keyframe_points:p.interpolation='LINEAR'
            curve.update()
    if name!='Guard':
        track=pilot.animation_data.nla_tracks.new()
        track.name=name
        track.strips.new(name,1,action)
        track.mute=True
pilot.animation_data.action=b.data.actions['Guard']
s.frame_start=1;s.frame_end=76;s.frame_set(1)
# Keep the unmasked face clear in generic viewers without a kit switch.
b.data.objects['Helmet'].hide_set(True)
b.ops.export_scene.gltf(use_visible=True,filepath=str(work/'Verrin-animated.glb'),export_format='GLB',
    export_animations=True,export_anim_single_armature=True,export_animation_mode='ACTIONS',export_frame_range=False,export_tangents=True)
# A clear default editor view. Keep the helmet available in the Blender file.
for name in ('Helmet','Sabre'):
    b.data.objects[name].hide_set(True)
    b.data.objects[name].hide_render=True
pilot.show_in_front=False
pilot.data.display_type='STICK'
b.ops.object.select_all(action='DESELECT')
b.ops.wm.save_as_mainfile(filepath=str(work/'Verrin-animated.blend'),compress=True)
