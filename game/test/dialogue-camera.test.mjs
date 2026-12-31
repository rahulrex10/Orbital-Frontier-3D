import test from 'node:test';
import assert from 'node:assert/strict';
import {PerspectiveCamera,Vector3} from 'three';
import {dialogueShot} from '../src/dialogueCamera.js';

const hero = new Vector3(31,2,-4);
const guest = scale => ({position:new Vector3(32.54,2,-4), scale:{y:scale}});
function project(shot,aspect,point){
  const camera=new PerspectiveCamera(shot.fov,aspect,.1,100);
  camera.position.set(...shot.position);
  camera.lookAt(...shot.target);
  camera.updateMatrixWorld();
  return point.project(camera);
}

test('Two-shot and reverses retain the eyeline, hair and chin above the subtitles',()=>{
  for(const aspect of [1,4/3,16/9,21/9]){
    for(const scale of [.79,1,1.14]){
      const actor=guest(scale);
      for(const time of [0,1.3,2.6,20]){
        for(const [index,speaker] of [[0,'JORA'],[1,'VERRIN'],[2,'JORA'],[3,'JORA']]){
          const shot=dialogueShot({aspect,hero,guest:actor,speaker,index,time,last:index===3});
          assert.ok(shot.position[2]>hero.z);
          for(const [pos,size,name] of [[hero,1,'VERRIN'],[actor.position,scale,'JORA']]){
            if(index && speaker!==name)continue;
            for(const dx of [-.16,.16])for(const y of [1.44,1.96]){
              const p=project(shot,aspect,pos.clone().add(new Vector3(dx*size,y*size,0)));
              assert.ok(Math.abs(p.x)<.86 && p.y<.87 && p.y>-.32,
                JSON.stringify({aspect,index,scale,time,p}));
            }
            const eyes=project(shot,aspect,pos.clone().add(new Vector3(0,1.65*size,0)));
            assert.ok(name==='VERRIN'?eyes.x<0:eyes.x>0);
          }
        }
      }
    }
  }
});

test('No phantom second subject, radio holds on listener and reduced motion removes dolly',()=>{
  for(const aspect of [.46,1,16/9]){
    const opts={hero,aspect,index:0,speaker:'VERRIN',time:0,reduced:true};
    assert.equal(dialogueShot(opts).target[0],hero.x);
    const radio={...opts,guest:guest(.79),speaker:'LIRA / RADIO'};
    assert.deepEqual(dialogueShot(radio),dialogueShot({...radio,time:8}));
    assert.ok(Math.abs(dialogueShot(radio).target[0]-hero.x)<.4);
    assert.notDeepEqual(dialogueShot(radio).position,dialogueShot({...radio,time:8,reduced:false}).position);
  }
});
