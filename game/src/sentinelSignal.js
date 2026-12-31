import * as T from 'three';

// One reusable set per encounter. The outer stroke is the damage boundary,
// the inner stroke counts down. Use a lane instead of a disc for Gate.
export function sentinelSignal(scene){
  const root=new T.Group();
  root.name='Sentinel warning';root.visible=false;
  scene.add(root);
  function mesh(geometry,opacity){
    const item=new T.Mesh(geometry,new T.MeshBasicMaterial({
      side:T.DoubleSide,transparent:true,opacity,depthWrite:false,toneMapped:false
    }));
    item.rotation.x=-Math.PI/2;
    item.renderOrder=6;
    root.add(item);
    return item;
  }
  const outer=mesh(new T.RingGeometry(.943,1,64),.97);
  const timer=mesh(new T.RingGeometry(.954,1,64),.86);
  const field=mesh(new T.CircleGeometry(1,64),.12);
  const lane=mesh(new T.PlaneGeometry(1,1),.17);
  const borders=[-1,1].map(()=>mesh(new T.PlaneGeometry(1,1),.96));
  const bar=mesh(new T.PlaneGeometry(1,1),.85);
  let disposed=false;
  return {
    draw(b,reduced){
      const d=b.sentinelDuel;
      root.visible=!disposed&&!b.dead&&!!d.move;
      if(!root.visible)return;
      const rush=d.move.move==='rush',r=d.move.radius;
      const progress=b.state==='charging'?1:1-T.MathUtils.clamp(b.stateT/d.duration,0,1);
      outer.visible=field.visible=!rush;
      timer.visible=!rush&&!reduced;
      lane.visible=borders[0].visible=borders[1].visible=rush;
      bar.visible=rush&&!reduced&&b.state!=='charging';
      for(const child of root.children)child.material.color.setHex(d.move.tint);
      timer.material.color.setHex(0xfff8e3);bar.material.color.setHex(0xfff8e3);
      root.position.copy(rush?d.start:d.mark);
      root.position.y+=.12;
      if(rush){
        root.rotation.y=Math.atan2(d.dir.x,d.dir.z);
        lane.position.z=d.length*.5;
        lane.scale.set(r*2,d.length,1);
        borders.forEach((rail,i)=>{
          rail.position.set((i?1:-1)*r,.01,d.length*.5);
          rail.scale.set(.14,d.length,1);
        });
        bar.position.set(0,.015,progress*d.length);
        bar.scale.set(r*2,.24,1);
      }else{
        outer.scale.setScalar(r);field.scale.setScalar(r);
        timer.scale.setScalar(r*(.92-.82*progress));
      }
    },
    dispose(){
      if(disposed)return;
      disposed=true;root.removeFromParent();
      for(const child of root.children){child.geometry.dispose();child.material.dispose();}
    }
  };
}
