import test from 'node:test';
import assert from 'node:assert/strict';
import {MISSIONS} from '../src/story.js';
import {qaCheckpoints} from '../src/qaConsole.js';
import {qaPhasePlan} from '../src/qaMissionSelect.js';

test('all checkpoint options select real later groups and stable IDs',()=>{
  const choices=qaCheckpoints(MISSIONS);
  assert(choices.has('0.0.1'));assert.equal(choices.size,28);
  for(const [key,{mi,pi,group,label}] of choices){
    assert.equal(key,[mi,pi,group].join('.'));
    assert(group>0 && MISSIONS[mi].phases[pi].groups[group]);
    assert.match(label,/^M\d\d\.C\d\d/);
  }
});
test('presets only seed past choices for each of the 49 entries',()=>{
  for(const [mi,m] of MISSIONS.entries())for(const [pi] of m.phases.entries()){
    for(const branch of ['A','B']){
      const plan=qaPhasePlan(MISSIONS,mi,pi,branch);
      for(const [i,{choice:c}] of MISSIONS.entries())if(c){
        const past=i<mi||i===mi&&c.phaseIdx<pi;
        assert.equal(plan.choices[c.id],past?c['flag'+branch]:undefined);
      }
      if(plan.currentOutcome)assert.equal(plan.currentOutcome.reward,0);
    }
    assert.deepEqual(qaPhasePlan(MISSIONS,mi,pi,'?'),qaPhasePlan(MISSIONS,mi,pi));
  }
});
