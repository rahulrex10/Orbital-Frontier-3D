// Each stationary set of plates is batched per joint. Local axes face +Z.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {toCelMaterial,addInkOutlines} from './toon.js';

const standard={iron:0x27304a,red:0xa52b38,gold:0xe7a55d,clay:0xf2dbc0,light:0xff5239};

// Armour and flight surfaces are baked into the existing joint batches.
// The center lens stays visible and remains the damage and muzzle reference.
const alloys={
  dart:[0xb63b2d,0xffb247],sail:[0x147b91,0x8dfbff],
  anchor:[0xe1c7a0,0xf98435],fork:[0x644eb2,0xe6baff],
  vanguard:[0x9c3528,0xff853e],sentry:[0x377579,0xc3ffc6],
  tracker:[0x62396e,0xffabdf],fan:[0x2b7392,0x92d8ff]
};
export function dressEnemy(model,kind,role){
  const palette=alloys[role];
  const colors=palette?{...standard,red:palette[0],gold:palette[1]}:standard;
  if(role)model.group.name='Patrol:'+role;
  const {body,head,torso,armL,armR,legL,legR,legs}=model.parts;
  const groups=new Map();
  const extra=kind==='siege'||kind==='hunter'||kind==='boss';
  function add(parent,geometry,paint,x,y,z,rx=0,ry=0,rz=0){
    const g=geometry.index?geometry.toNonIndexed():geometry;
    g.deleteAttribute('uv');
    g.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x,y,z);
    const tint=new T.Color(colors[paint]),rgb=new T.BufferAttribute(new Float32Array(g.attributes.position.count*3),3);
    for(let i=0;i<rgb.count;i++)rgb.setXYZ(i,tint.r,tint.g,tint.b);
    g.setAttribute('color',rgb);
    if(!groups.has(parent))groups.set(parent,[[],[]]);
    groups.get(parent)[paint==='light'?1:0].push(g);
  }
  function panel(parent,c,outline,depth,x,y,z,rx=0,ry=0,rz=0){
    const shape=new T.Shape(outline.map(([u,v])=>new T.Vector2(u,v)));
    const bevel=Math.min(.023,depth*.16);
    const geo=new T.ExtrudeGeometry(shape,{depth,bevelThickness:bevel,bevelSize:bevel,bevelSegments:1});
    add(parent,geo,c,x,y,z,rx,ry,rz);
  }
  function rim(parent,c,x,y,z,r,thick,rx=0,ry=0){
    add(parent,new T.TorusGeometry(r,thick,6,24),c,x,y,z,rx,ry);
  }
  function spar(parent,c,a,b,r,end=r){
    const axis=new T.Vector3(...b).sub(new T.Vector3(...a));
    const geo=new T.CylinderGeometry(end,r,axis.length(),8);
    geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),axis.normalize()));
    add(parent,geo,c,...a.map((v,i)=>(v+b[i])*.5));
  }
  for(const k of [-1,1]){
    if(legs){
      if(role==='sentry'){
        panel(body,'red',[[0,-.14],[k*.06,.69],[k*.24,.88],[k*.26,.08]],.16,k*.29,.48,-.5,0,k*.34,-k*.12);
        spar(body,'gold',[k*.31,.48,-.47],[k*.52,1.28,-.57],.031);
      }else if(role==='vanguard'){
        panel(head,'red',[[0,.32],[k*.31,.23],[k*.44,-.21],[k*.22,-.38],[0,-.13]],.11,k*.18,0,.33,0,k*.23);
        spar(head,'gold',[k*.41,-.25,.49],[k*.52,-.12,.91],.074,.006);
      }
      // Canted brow, swept ears, forked mandibles and overlapping spine vents.
      panel(head,'red',[[0,.08],[k*.24,.1],[k*.405,.31],[k*.34,.027],[k*.115,-.014]],.093,
        .009*k,.131,.41,0,k*.24,0);
      spar(head,'gold',[.13*k,.184,.508],[.326*k,.24,.46],.016);
      spar(head,'clay',[.235*k,.19,.03],[k*.419,extra?.89:.62,-.39],.091,.004);
      spar(head,'iron',[.214*k,-.15,.38],[k*.31,-.26,.615],.081,.047);
      spar(head,'gold',[.31*k,-.26,.615],[k*.215,-.428,.702],.048,.004);
      for(let i=0;i<4;i++){
        const z=.29-i*.284;
        panel(body,i===1?'gold':'red',[[-.17,-.18],[.078,-.31],[.187,.095],[.065,.28],[-.193,.14]],
          .065,k*.424,.106,z,0,k*1.43,-k*.26);
        spar(body,'light',[k*.501,.083,z],[k*.467,.261,z-.066],.012);
      }
      for(const {knee,hip} of legs){
        if(Math.sign(hip.position.x)!==k)continue;
        rim(hip,'gold',k*.355,0,0,.097,.02,0,Math.PI/2);
        spar(knee,'gold',[k*.084,-.019,.08],[k*.09,-.51,.081],.026);
        for(const off of [-.068,.068])spar(knee,'clay',[off,-.617,.18],[off,-.731,.374],.05,.007);
      }
    }else if(body){
      // Mirrored airfoils are part of the hull and bank with the rotors.
      const foil=(paint,points,z,tilt=0)=>panel(body,paint,
        points.map(([x,y])=>[k*x,y]),.074,0,0,z,tilt,k*.24);
      if(role==='dart'){
        foil('red',[[.28,.2],[.45,.49],[1.14,.93],[.82,.23],[.48,-.16]],-.22);
        spar(body,'gold',[k*.43,.3,-.31],[k*1.09,.87,-.47],.042,.009);
        spar(body,'red',[k*.39,-.08,.18],[k*.57,-.32,.94],.112,.01);
      }else if(role==='sail'){
        foil('red',[[.36,.23],[1.12,.25],[1.65,.56],[1.43,-.12],[.6,-.31]],-.12,.24);
        foil('gold',[[.61,-.15],[1.45,.04],[1.39,-.08],[.65,-.24]],-.036,.24);
        foil('iron',[[.68,-.19],[1.34,-.12],[1.14,-.34],[.73,-.39]],-.22,.24);
      }else if(role==='anchor'){
        foil('red',[[.33,.27],[.5,.51],[.9,.42],[.93,-.29],[.66,-.72],[.42,-.44]],.28);
        foil('iron',[[.48,.26],[.8,.31],[.82,-.22],[.66,-.52],[.52,-.36]],.38);
        for(let j=0;j<3;j++)spar(body,'gold',[k*.56,.14-j*.125,.35],[k*.76,.18-j*.125,.3],.025);
      }else if(role==='fork'){
        for(const dir of [-1,1]){
          foil('red',[[.34,0],[.5,dir*.42],[.94,dir*1.03],[.87,dir*.39],[.56,0]],-.24);
          spar(body,'gold',[k*.55,dir*.23,-.33],[k*.91,dir*.92,-.39],.041,.011);
        }
      }
      // Paired turbine shrouds, wing tips and striped cooling fins.
      rim(body,'red',k*.68,.297,0,.331,.043,Math.PI/2);
      rim(body,'gold',k*.68,.321,0,.31,.012,Math.PI/2);
      panel(body,extra?'gold':'red',[[-.17,.08],[0,.3],[.23,.12],[.18,-.11],[.04,-.22]],.1,k*.343,.053,.345,0,k*.49);
      spar(body,'iron',[.47*k,.07,-.24],[k*(extra?1.4:.98),.175,-.81],.121,.007);
      for(let j=0;j<3;j++)spar(body,'gold',[k*.302,.026+j*.05,.481],[k*.404,.074+j*.05,.424],.011);
    }else if(torso){
      const arm=k<0?armL:armR,leg=k<0?legL:legR;
      panel(torso,'red',[[-.42,.38],[.02,.56],[.531,.27],[.421,-.24],[0,-.399],[-.4,-.08]],
        .21,k*.553,.9,.405,0,k*.17,-k*.13);
      spar(torso,'gold',[k*.09,1.15,.722],[k*.79,1.39,.614],.047);
      spar(torso,'light',[k*.37,.647,.706],[k*.871,.859,.604],.023);
      for(let j=0;j<3;j++){
        const y=.084-.216*j;
        panel(arm.sh,j===0?'red':'iron',[[-.371,.206],[.084,.354],[.401,.085],[.435,-.325],[0,-.19],[-.34,-.27]],
          .8,k*.205,y,-.37,0,k*.09,-k*.24);
        spar(arm.sh,'gold',[k*.152,y-.193,.457],[k*.581,y-.381,.399],.029);
        spar(arm.el,'clay',[k*.157,-.987,.17-j*.156],[k*.193,-1.341,.27-j*.156],.089,.019);
      }
      spar(arm.sh,'clay',[k*.341,.17,-.11],[k*.69,extra?1.38:.854,-.458],.159,.008);
      panel(leg.knee,'red',[[-.292,.16],[0,.341],[.287,.18],[.184,-.241],[0,-.53],[-.192,-.293]],.094,0,0,.211);
      spar(leg.knee,'gold',[0,.242,.331],[0,-.391,.332],.026);
      spar(head,'gold',[k*.102,.218,.35],[k*.494,.416,.129],.055,.029);
      spar(head,'red',[k*.242,.153,.334],[k*.089,-.239,.401],.087,.027);
      if(extra)for(let i=0;i<4;i++){
        const a=.26+i*.37;
        spar(head,'gold',[k*.732*Math.sin(a),.26+.732*Math.cos(a),-.21],
          [k*1.114*Math.sin(a),.26+1.114*Math.cos(a),-.21],.081,.007);
      }
    }else{
      if(role==='fan'){
        panel(head,'red',[[0,.2],[k*.52,.37],[k*.45,-.16],[0,-.29]],.18,k*.24,.02,-.07,0,k*.2);
        spar(head,'gold',[k*.29,.2,.17],[k*.68,.32,.07],.033);
      }else if(role==='tracker'){
        spar(head,'red',[k*.24,.16,-.1],[k*.23,.79,-.28],.09,.036);
        rim(head,'gold',k*.23,.67,-.21,.118,.022);
      }
      panel(head,'red',[[-.119,.241],[.118,.137],[.17,-.246],[-.159,-.13]],.62,k*.327,.053,-.327,0,k*.091);
      for(const z of [.39,.55,.674])rim(head,'gold',k*.16,-.05,z,.061,.016);
      spar(head,'iron',[k*.236,.142,-.199],[k*.42,.576,-.377],.08,.007);
    }
  }
  if(torso){
    rim(torso,'gold',0,.78,.677,.44,.039);
    if(extra)rim(head,'red',0,.26,-.209,.736,.052);
  }else if(!legs)rim(body||head,'gold',0,body?.025:.064,body?.507:.327,body?.237:.165,.018);
  else rim(body,'gold',0,.62,.1,.33,.032);
  for(const [parent,byGlow] of groups)byGlow.forEach((list,lit)=>{
    if(!list.length)return;
    const mat=toCelMaterial(new T.MeshStandardMaterial({vertexColors:true,metalness:.59,roughness:.41,
      emissive:lit?0xfc4218:0,emissiveIntensity:lit?1.75:1}),{
        rimColor:lit?0xff9455:0xff6a48,rimStrength:lit?.18:.36,halftone:!lit
      });
    const part=new T.Mesh(mergeGeometries(list),mat);
    part.name=kind+'Plating';part.castShadow=!lit;parent.add(part);
  });
  const skipMats=new Set([model.parts.core?.material,model.parts.eye?.material].filter(Boolean));
  addInkOutlines(model.group,kind==='boss'||kind==='brute'?.028:.021,0x0b0d14,
    o=>!skipMats.has(o.material)&&!(o.material?.emissiveIntensity>1.5));
}

// Restore the base pose before each update, including rigs that only write
// one rotation axis. Reactions must never accumulate into permanent tilt.
export function react(e,dt){
  const p=e.model.parts;
  const joint=p.torso||p.body||p.head;
  if(e.basePose)joint.quaternion.copy(e.basePose);
  e.model.animate(dt,e.animState);
  e.basePose=joint.quaternion.clone();
  if(!e.impulse)return;
  const hit=e.impulse;
  hit.t+=dt;
  const u=Math.min(1,hit.t/hit.duration);
  const envelope=Math.sin(Math.sqrt(u)*Math.PI)*(1-u)*1.55;
  const yaw=e.yaw;
  joint.rotateX((hit.z*Math.cos(yaw)+hit.x*Math.sin(yaw))*envelope);
  joint.rotateZ((hit.z*Math.sin(yaw)-hit.x*Math.cos(yaw))*envelope);
  if(u>=1)e.impulse=null;
}
