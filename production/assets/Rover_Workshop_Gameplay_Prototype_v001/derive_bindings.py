from pathlib import Path
import hashlib,json,struct
P=Path(__file__).resolve().parent;Q=P.parent
def glb(rel):
 f=Q/rel;b=f.read_bytes();j=json.loads(b[20:20+struct.unpack_from('<I',b,12)[0]])
 return {'file':rel,'sha256':hashlib.sha256(b).hexdigest(),'nodes':{a['name']:a for a in j['nodes'] if 'name'in a}}
def anchor(d,n):
 a=d['nodes'][n];return {'node':n,'translation':a.get('translation',[0,0,0]),'rotation':a.get('rotation',[0,0,0,1]),'scale':a.get('scale',[1,1,1])}
def ref(d):return {k:d[k] for k in ('file','sha256')}
rv=glb('orbital_vehicle_base/BasinRescueRover_base.glb');rc=glb('orbital_vehicle_base/BasinRescueRover_collision.glb');ms=glb('meridian_prototype/meridian_assembled_scene.glb');mc=glb('meridian_prototype/meridian_collision_proxies.glb');ws=glb('sunstone_expansion/m15_restored_community_named_scene.glb');wc=glb('sunstone_expansion/m15_restored_community_collisions.glb');ks=glb('small_fleet_vehicle_base/Kestrel_base_v001.glb');fr=glb('large_fleet_vehicle_base/Freighter_ArtBase_v001.glb')
car=glb('orbital_vehicle_base/AethelGravCar_base.glb')
rnames=['RoverDriverSeat','RoverCopilotSeat','RoverRescueSeat_L1','RoverRescueSeat_L2','RoverRescueSeat_R1','RoverRescueSeat_R2']
boarding=['RoverBoard_Left','RoverBoard_Right','RampBoardEnd','RampCargoEntry','RoverRearRampPivot']
manifest=json.load(open(Q/'orbital_vehicle_base/orbital_vehicle_manifest.json'));rover=next(a for a in manifest['vehicles'] if a['mission']=='M10');assert rover['seats']==6
for n in [*rnames,*boarding]:assert n in [a['node'] for a in rover['anchors_and_pivots']]
qa=json.load(open(Q/'meridian_prototype/meridian_contact_validation.json'))
# Three floor-tested stage markers on the same actual pad, not three physical shelters or rover route proof.
stages=[]
for name,x in [('alpha',5.25),('bravo',7.35),('charlie',9.45)]:
 c=next(a for a in qa['checks'] if a['route']=='rescue_pad' and a['xy_m']==[x,12]);assert c['pass']
 stages.append({'id':name,'gltf_position':[x,c['visible_z'],-12],'source_floor_sample':c,'visual_node':'RescuePad_116','collision_node':'C_RescuePad'})
modules=[]
for n in ('FinKit','Plating','TwinBoost','FluxCell','Railguns_SocketCover','MissileRack_SocketCover'):
 d=glb('vx_rift_module_base/'+n+'_base_v001.glb'); pivot=n+'_VisualRootPivot';assert pivot in d['nodes']
 modules.append({'id':n,'art_only':True,'asset':ref(d),'pivot':anchor(d,pivot),'token_cost':1})
o={'scope':'actual named source assets; discrete state only; no runtime vehicle motion, physics, fit or real vehicle/weapon engineering','m10':{'environment':ref(ms),'collision':ref(mc),'rescue_pad':anchor(ms,'RescuePad_116'),'beacon':anchor(ms,'P_MeridianRescueBeacon_117'),'rescue_collision':anchor(mc,'C_RescuePad'),'loading_states':stages,'rover':ref(rv),'rover_collision':ref(rc),'driver_seat':anchor(rv,rnames[0]),'passenger_seats':[anchor(rv,n) for n in rnames[1:]],'boarding':[anchor(rv,n) for n in boarding],'seat_capacity_total':6,'passenger_capacity':5,'rover_dimensions_authoring_m':rover['dimensions_xyz_m'],'escort':{'legacy_phase':'M10.C01','mode':'crossing:escort','kestrel':ref(ks),'freighter':ref(fr)}},'m15':{'environment':ref(ws),'collision':ref(wc),'anchors':{n:anchor(ws,n) for n in ['MarketShade0','WorkshopRoof','Bench','ToolRack','RepairPlate','RestoredBridge']},'terrace_collision':anchor(wc,'COL_CommunityTerrace'),'rover':ref(rv),'kestrel_baseline':ref(ks),'cosmetics':modules,'car_handoff':{'proposed_phase':'M15.P_ORBITAL_CAR_CHASE','car':ref(car)}}}
(P/'asset_bindings.json').write_text(json.dumps(o,indent=2));(P/'asset_bindings.mjs').write_text('export const BINDINGS='+json.dumps(o,indent=2)+';\n')
print('verified 6 seats, ramp/boarding anchors, 3 actual floor-tested pad markers, 6 cosmetic GLBs, workshop, escort and car asset names')
