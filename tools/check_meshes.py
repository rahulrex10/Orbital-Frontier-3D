"""Check the game asset contract without Blender or a GPU."""
import json
import struct
from pathlib import Path

binary = Path('web/frontier.glb').read_bytes()
magic, version, size, length, kind = struct.unpack_from('<4sIII4s', binary)
assert (magic, version, size, kind) == (b'glTF', 2, len(binary), b'JSON')
doc = json.loads(binary[20:20+length])
assert not doc.get('images') and not doc.get('textures')
names = {'Finch','Meridian','Pathfinder','Skiff','Atlas','Patrol','Moon','Guardian',
         'Sunstone','Nocturne','Lumen','Verrin','Jora','Cael','Lira','Astronomer','Taro'}
assert {node['name'] for node in doc['nodes']} == names
total = 0
for node in doc['nodes']:
    mesh = doc['meshes'][node['mesh']]
    assert mesh['primitives']
    for p in mesh['primitives']:
        assert {'POSITION','NORMAL'} <= p['attributes'].keys()
        assert p.get('mode',4)==4
        index = doc['accessors'][p['indices']]
        assert index['count'] % 3 == 0
        total += index['count']//3
print(f'{len(names)} models, {total:,} triangles, zero image textures')

# Every shipped pack must have non-empty geometry under each named root.
packs = {
    'frontier-v2': 'VXShip RiftShip OrbitalGate BlossomTree LanternPylon SkyTower',
    'wayfinder': 'Root Jora Lira Cael Taro Astronomer Citadel Lockbox Thorn',
    'foundry': ('Kestrel Firewing Nightjar Freighter Bulwark Dreadnought Shuttle Wisp '
                'Heart MeridianRing EquatorRing PolarRing FinKit Plating Railguns '
                'TwinBoost MissileRack FluxCell')
}
for pack, required in packs.items():
    binary = Path('web',pack+'.glb').read_bytes()
    magic, version, size, length, kind = struct.unpack_from('<4sIII4s',binary)
    assert (magic,version,size,kind) == (b'glTF',2,len(binary),b'JSON')
    doc=json.loads(binary[20:20+length])
    assert not doc.get('images')
    nodes=doc['nodes']
    roots={nodes[i]['name']:i for i in doc['scenes'][doc['scene']]['nodes']}
    assert set(roots)==set(required.split()), roots
    def descendants(node):
        yield nodes[node]
        for sub in nodes[node].get('children',[]):
            yield from descendants(sub)
    for name,index in roots.items():
        meshes=[doc['meshes'][n['mesh']] for n in descendants(index) if 'mesh' in n]
        assert meshes and all(m['primitives'] for m in meshes),name
        if name=='Root':
            bones={n['name'] for n in descendants(index)}
            for part in ('Hip','Knee','Shoulder','Elbow'):
                assert {part+'L',part+'R'}<=bones
            assert {'Head','Torso','Sidearm','Sabre',*(f'Tail{i}' for i in range(5))}<=bones
    print(pack,len(roots),'drawable roots')

# The suit is one continuous surface. glTF duplicates vertices on UV seams,
# so weld matching positions for the connectivity check only.
binary = Path('web/vanguard.glb').read_bytes()
magic, version, size, length, kind = struct.unpack_from('<4sIII4s', binary)
assert (magic, version, size, kind) == (b'glTF', 2, len(binary), b'JSON')
doc = json.loads(binary[20:20+length])
nodes = {node['name']: node for node in doc['nodes']}
skin = doc['skins'][nodes['FlightSuit']['skin']]
bones = {doc['nodes'][i]['name'] for i in skin['joints']}
assert len(bones) == 59
assert {'Hips', 'ClavicleL', 'ClavicleR', 'Spine1', 'Head', 'Silk4', 'FringeL', 'FringeR'} <= bones
assert {'Helmet', 'Unmasked', 'Crown', 'Sidearm', 'Sabre', 'Mantle'} <= nodes.keys()
assert all('bufferView' in image for image in doc['images'])
suit, = doc['meshes'][nodes['FlightSuit']['mesh']]['primitives']
material = doc['materials'][suit['material']]
assert {'normalTexture', 'occlusionTexture'} <= material.keys()
assert 'metallicRoughnessTexture' in material['pbrMetallicRoughness']

def rows(index):
    acc = doc['accessors'][index]
    view = doc['bufferViews'][acc['bufferView']]
    start = 28 + length + view.get('byteOffset', 0) + acc.get('byteOffset', 0)
    count = {'SCALAR': 1, 'VEC3': 3, 'VEC4': 4}[acc['type']]
    fmt = struct.Struct('<' + str(count) + {5121:'B', 5123:'H', 5125:'I', 5126:'f'}[acc['componentType']])
    for i in range(acc['count']):
        yield fmt.unpack_from(binary, start + i * view.get('byteStride', fmt.size))

attributes = suit['attributes']
points = list(rows(attributes['POSITION']))
for weights, joints in zip(rows(attributes['WEIGHTS_0']), rows(attributes['JOINTS_0']), strict=True):
    assert min(weights) >= 0 and abs(sum(weights) - 1) < 1e-5 and max(joints) < len(bones)
neighbors = {p: set() for p in points}
indices = iter(rows(suit['indices']))
for (a,), (b,), (c,) in zip(indices, indices, indices, strict=True):
    neighbors[points[a]].update((points[b], points[c]))
    neighbors[points[b]].add(points[a])
    neighbors[points[c]].add(points[a])
pending = [points[0]]
while pending:
    pending.extend(neighbors.pop(pending.pop(), ()))
assert not neighbors, 'disconnected suit'
triangles = doc['accessors'][suit['indices']]['count'] // 3
assert 8000 <= triangles <= 14000
print(f'Vanguard, {len(bones)} bones, continuous {triangles:,}-triangle suit, embedded PBR maps')
