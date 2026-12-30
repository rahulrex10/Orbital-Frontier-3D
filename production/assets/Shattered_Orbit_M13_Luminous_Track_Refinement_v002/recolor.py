"""Material-only M13 color variant. Exact nonmaterial GLB topology, pivots, vertices and binary data kept."""
import json,struct,hashlib,pathlib,copy
BASE=pathlib.Path(__file__).parent/'assets'
def lin(h):
 c=[int(h[i:i+2],16)/255 for i in (0,2,4)];return [x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in c]
def read(p):
 b=p.read_bytes();jlen,kind=struct.unpack_from('<II',b,12);assert kind==0x4e4f534a;return json.loads(b[20:20+jlen]),b[20+jlen:]
def write(p,j,tail):
 raw=json.dumps(j,separators=(',',':')).encode();raw+=b' '*(-len(raw)%4)
 p.write_bytes(struct.pack('<III',0x46546c67,2,20+len(raw)+len(tail))+struct.pack('<II',len(raw),0x4e4f534a)+raw+tail)
def modify(file,changes):
 baseline=BASE/(file[:-4]+'_baseline.glb');target=BASE/file;j,tail=read(baseline);original=copy.deepcopy(j)
 for m in j['materials']:
  if m['name'] not in changes:continue
  color,rough,emit=changes[m['name']]
  p=m['pbrMetallicRoughness'];p['baseColorFactor']=[*lin(color),p.get('baseColorFactor',[1,1,1,1])[3]]
  if rough is not None:p['roughnessFactor']=rough
  if emit is not None:m['emissiveFactor']=emit
 assert set(changes)<=set(m['name'] for m in j['materials'])
 write(target,j,tail);j2,t2=read(target);assert t2==tail;assert {k:v for k,v in original.items() if k!='materials'}=={k:v for k,v in j2.items() if k!='materials'}
 for a,b in zip(original['materials'],j2['materials']):assert a['name']==b['name']
 return {'unchangedBinarySha256':hashlib.sha256(tail).hexdigest(),'materialsChanged':list(changes),'materialSlots':len(j['materials']),'meshDefinitions':len(j['meshes']),'exactNonMaterialJSON':True}
# Track: amber edge guidance inspired by own M13 artwork; warm ivory short center markings.
# Original geometry has only straight center marks (not fake curve markings). Cool slate deck.
track=modify('meridian_modular_kit.glb',{
 'iron':('1C2731',.83,None),'slate':('34434D',.86,None),'steel':('44535B',.80,None),'dust':('515B5C',.86,None),
 'bronze':('705641',.76,None),'cyan':('FFAF56',.76,[.95,.32,.065]),'amber_dim':('E0D6B6',.88,[.18,.16,.105]),'dark':('182128',.92,None)})
# Car: ivory ceramic body + cooler teal instrument/rotor highlights, rich matte bronze.
car=modify('AethelGravCar_base.glb',{
 'ivory':('D9CDB5',.78,None),'ivory_shadow':('A69B86',.87,None),'ink':('252D32',.92,None),'glass':('203E46',.72,None),
 'signal':('75D7C2',.84,[.14,.65,.52]),'amber':('E0B478',.83,[.24,.13,.045]),'bronze_dark':('5E4534',.87,None),'bronze':('9C7650',.8,None)})
pathlib.Path(__file__).with_name('material_parity.json').write_text(json.dumps({'status':'PASS','track':track,'car':car,'scope':'all mesh/node/geometry and binary data byte-identical; only existing material metadata changed, no new slots or primitives'},indent=2)+'\n')
