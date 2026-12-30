import bpy
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath='assets/meridian_modular_kit.glb')
for n in ['P_MeridianStraightTrack','P_MeridianCurvedTrack15']:
 o=bpy.data.objects[n];print(n,o.type,tuple(o.location),tuple(o.rotation_euler),tuple(o.scale),o.parent,[c.name for c in o.children])
bpy.ops.import_scene.gltf(filepath='assets/AethelGravCar_base.glb')
o=bpy.data.objects['AethelGravCarRoot'];print(o.name,o.type,tuple(o.location),tuple(o.rotation_euler),tuple(o.scale),o.parent,[c.name for c in o.children])
