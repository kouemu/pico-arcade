'use strict';
// All docks face local -Z. The fixed runway, the pilot's launch and the
// approach corridor are measured from that same reference frame.
const BAY_LIP=1150,BAY_SEAT=158,OUTER_FIX=5250;
let rail=null;
function bakePanels(root){
  // Opaque blocks with per-instance paint. Keep moving lights, labels and
  // turret heads outside these batches. Fleet meshes can reuse the result.
  root.updateMatrixWorld(true);
  const buckets=new Map(),local=new T.Matrix4().copy(root.matrixWorld).invert();
  root.traverse(m=>{
    if(!m.isMesh||!m.material.color||m.material.map||m.material.transparent)return;
    const key=m.geometry.uuid+Number(!!m.material.isMeshBasicMaterial);
    if(!buckets.has(key))buckets.set(key,[]);
    buckets.get(key).push(m);
  });
  for(const list of buckets.values()){
    if(list.length<2)continue;
    const mat=list[0].material.isMeshBasicMaterial?unlitWhite():litWhite();
    const set=new T.InstancedMesh(list[0].geometry,mat,list.length);
    const matrix=new T.Matrix4();
    list.forEach((m,i)=>{
      set.setMatrixAt(i,matrix.multiplyMatrices(local,m.matrixWorld));
      set.setColorAt(i,m.material.color);m.removeFromParent();
    });
    root.add(set);
  }
}
let panelMat,lightMat;
function litWhite(){return panelMat??=new T.MeshStandardMaterial({roughness:.49,metalness:.29})}
function unlitWhite(){return lightMat??=new T.MeshBasicMaterial()}
function baySign(g,s,at,turn,width,text){
  const c=document.createElement('canvas');c.width=1024;c.height=176;
  const ctx=c.getContext('2d');
  ctx.fillStyle='#060f1e';ctx.fillRect(0,0,c.width,c.height);
  ctx.fillStyle='#'+s.color.toString(16).padStart(6,'0');ctx.fillRect(0,0,22,176);
  ctx.fillRect(1002,0,22,176);ctx.fillRect(30,168,964,8);
  ctx.font='900 109px Arial';ctx.textAlign='center';ctx.fillText(text,512,128,915);
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  const plane=new T.Mesh(new T.PlaneGeometry(width,width*176/1024),new T.MeshBasicMaterial({map:tex}));
  plane.position.copy(at);plane.rotation.y=turn;g.add(plane);
}
function stationHull(s,g){
  const {sector:id,color:c}=s,paint=[0xc3e5f9,0xf6a14f,0xc7bbff][id];
  const dark=[0x182c49,0x352f3a,0x242546][id],metal=[0x527995,0x847773,0x6d6292][id];
  const lamp=0xfff8d2;
  function solid(m){
    m.updateWorldMatrix(true,false);
    const origin=V(),q=new T.Quaternion(),size=V();
    m.matrixWorld.decompose(origin,q,size);
    s.walls.push({origin,q,inv:q.clone().invert(),half:size.multiplyScalar(.5)});
    return m;
  }
  function strut(g,a,b,width,col,lit=true){
    const d=b.clone().sub(a);
    const m=mesh(g,cube,col,a.clone().lerp(b,.5),V(width,width,d.length()),lit);
    m.quaternion.setFromUnitVectors(forward,d.normalize());return m;
  }
  function spoke(n,i,z){
    const a=group(g);a.rotation.z=i*Math.PI*2/n;a.position.z=z;return a;
  }
  function ring(radius,thick,z,paint,lit){
    return mesh(g,new T.TorusGeometry(radius,thick,8,96),paint,V(0,0,z),V(1,1,1),lit);
  }
  function rows(parent,x,y,z,span,count,col){
    for(let j=0;j<count;j++)box(parent,col,x+span*((j+.5)/count-.5),y,z,span/count*.71,9,5,false);
  }
  // The pressure hull starts behind the berth, leaving the forward volume open.
  solid(box(g,dark,0,16,257,890,708,566));
  for(const k of [-1,1]){
    solid(box(g,metal,k*361,0,-438,289,493,972));
    box(g,paint,k*357,14,-937,224,462,30);
    for(let j=0;j<9;j++){
      box(g,dark,k*361,-158+j*43,-955,201,29,17);
      rows(g,k*361,-158+j*43,-965,166,5,j%3?lamp:c);
    }
  }
  if(id===0){
    // NEXUS — radial habitat, glass observation wheel and city blocks.
    ring(1490,155,123,metal,true);ring(1328,21,120,c,false);
    ring(1864,31,90,paint,true);ring(1865,11,56,c,false);
    for(let i=0;i<48;i++){
      const p=spoke(48,i,55),major=i%4===0;
      solid(box(p,major?paint:dark,0,1510,0,188,382,major?630:395));
      box(p,metal,0,1510,-207,151,342,39);
      const z=major?-323:-231;
      for(let j=0;j<5;j++)box(p,j===3?lamp:c,0,1382+j*61,z,153,20,12,false);
      box(p,paint,0,1769,0,41,193,50);
      if(major){
        solid(box(p,metal,0,883,52,107,950,176));
        box(p,c,0,940,-42,21,671,12,false);
        for(const k of [-1,1])strut(p,V(0,705,15),V(308*k,1380,29),35,paint);
        for(let j=0;j<3;j++){
          const h=245+((i*17+j*113)%293);
          box(p,paint,(j-1)*92,1745+h/2,45,77,h,128);
          box(p,c,(j-1)*92,1750+h,45,48,27,121,false);
          box(p,dark,(j-1)*92,1772+h/2,-22,41,h*.82,12);
        }
        halo(p,c,0,1890,-77,185);
      }
    }
  }else if(id===1){
    // HELIX — two offset foundry spines and suspended photovoltaic docks.
    for(const k of [-1,1]){
      const x=770*k;
      solid(box(g,dark,x,150*k,39,430,3690,668));
      solid(box(g,metal,476*k,0,145,610,370,390));
      for(let j=-5;j<=5;j++){
        const y=j*317+150*k,z=-321-(j%3===0?134:0);
        box(g,(j+k)%3?paint:metal,x,y,z,483,272,226);
        box(g,dark,x,y,z-118,399,193,22);
        for(let m=-2;m<=2;m++)box(g,m===0?lamp:c,x,y+33*m,z-137,331,12,9,false);
        box(g,metal,x+220*k,y,z-26,26,224,257);
      }
      for(const band of [-1,0,1]){
        const y=band*1030+269*k;
        solid(box(g,metal,1580*k,y,86,1220,696,68));
        for(let i=0;i<6;i++)for(let j=0;j<3;j++){
          const x=k*(1091+i*198);
          box(g,0x143865,x,y+(j-1)*222,44,188,207,19);
          box(g,0x437bbc,x,y+(j-1)*222,30,8,202,10);
        }
        for(const a of [-1,1]){
          strut(g,V(956*k,y,-124),V(2210*k,y+a*360,24),39,paint);
          box(g,c,1592*k,y+a*360,55,1231,17,63,false);
        }
      }
      for(let j=0;j<3;j++){
        const y=2010*k+j*42*k,dx=(j-1)*136;
        box(g,paint,x+dx,y,78,94,635,113);
        box(g,lamp,x+dx,y+323*k,78,80,10,91,false);
      }
    }
    for(const k of [-1,1]){
      solid(box(g,metal,0,862*k,130,1392,184,233));
      for(let j=0;j<8;j++)strut(g,V(-550+j*140,k*968,70),V(-410+j*140,k*1250,70),48,paint);
      box(g,c,0,k*1250,70,1273,25,45,false);
    }
  }else{
    // SOLIS — six faceted lavender sails with a luminous radial spine.
    const petal=loft('solisPetal',[[-91,184,120],[670,553,215],[1240,392,133],[1840,7,32]]);
    for(let i=0;i<6;i++){
      const p=spoke(6,i+.52,0);
      const blade=mesh(p,petal,metal,V(0,409,0));
      blade.rotation.x=-1.43;
      for(let j=0;j<5;j++){
        const y=556+333*j,width=[555,877,962,668,325][j];
        const structure=box(p,dark,0,y,32+j*49,width,320,250);solid(structure);
        for(const k of [-1,1]){
          const tile=box(p,paint,k*width*.26,y,-192+j*57,width*.45,296,83);
          tile.rotation.y=k*.26;
          box(p,c,k*width*.32,y,-268+j*57,width*.22,15,23,false);
          box(p,0xffffff,k*width*.32,y-30,-268+j*57,width*.18,5,23,false);
        }
        box(p,c,0,y,-291+j*57,27,337,20,false);
      }
      for(const k of [-1,1]){
        strut(p,V(k*212,415,-96),V(k*565,1088,-113),51,paint);
        strut(p,V(k*565,1088,-113),V(0,2225,205),31,c,false);
      }
      const spire=spoke(6,i,0);
      solid(box(spire,metal,0,927,192,142,963,120));
      mesh(spire,sphere,c,V(0,1400,194),V(89,212,89),false);
      halo(spire,c,0,1410,68,403);
    }
  }
  // Recessed bay. Floor, lintel and side walls are also flight colliders.
  solid(box(g,metal,0,-47,-594,466,58,1132));
  solid(box(g,dark,0,153,-594,466,64,1132));
  for(const k of [-1,1]){
    solid(box(g,dark,190*k,48,-594,61,207,1132));
    box(g,paint,190*k,47,-1157,89,262,34);
    box(g,c,166*k,47,-1180,22,247,14,false);
    box(g,paint,0,48+k*121,-1157,429,29,36);
    box(g,c,0,48+k*111,-1183,339,13,14,false);
    box(g,c,12*k,-17.6,-592,1.55,.7,1092,false);
    box(g,paint,40*k,-17.6,-592,4,.7,1092);
    for(let j=0;j<17;j++){
      const z=-74-j*65;
      box(g,paint,k*152,52,z,15,135,51);
      box(g,metal,k*129,79,z,18,95,29).rotation.z=-k*.51;
      box(g,dark,k*143,38,z,7,44,47);
      box(g,c,k*139,48,z,6,8,44,false);
      box(g,metal,k*75,111,z,148,16,19);
      box(g,lamp,k*53,101,z,81,5,9,false);
      box(g,dark,k*78,-17.35,z,99,1,54);
      box(g,c,k*83,-16.6,z,85,.6,2,false);
      box(g,lamp,k*23,-16,z,4,1,12,false);
      box(g,j%2?c:lamp,k*5.9,-17.16,z,1,.64,14,false).rotation.y=-k*.83;
      if(j%2===1){
        box(g,metal,k*155,72,z,20,143,7);
        box(g,paint,k*88,-7,z,42,20,33);
        box(g,dark,k*88,5,z,31,7,23);
        box(g,lamp,k*71,-6,z,12,2,27,false);
      }
    }
    for(let j=0;j<5;j++){
      const z=-1250-j*171;
      box(g,metal,k*183,-23,z,55,25,92);
      box(g,c,k*183,-8,z,43,13,65,false);
      halo(g,c,k*183,1,z,89);
    }
  }
  box(g,dark,0,44,-32,331,156,21);
  for(const k of [-1,1]){
    box(g,c,114*k,39,-47,4,114,6,false);
    for(let j=0;j<7;j++)box(g,metal,0,42+k*(24+j*5),-47,190,3,12);
  }
  baySign(g,s,V(0,43,-51),Math.PI,191,s.name+'  /  0'+(id+1));
  baySign(g,s,V(0,220,-1176),Math.PI,590,s.name+'   //   IN');
  baySign(g,s,V(0,85,-1094),0,207,'LAUNCH  0'+(id+1));
  bakePanels(g);
}
function buildStations(){
  return sectors.map((d,sector)=>{
    // Build colliders in unrotated station space, before moving it into orbit.
    const obj=group(scene),s={name:d.name,color:d.color,sector,obj,walls:[],r:0};
    stationHull(s,obj);
    obj.position.copy(spacePoint(d.at));obj.rotation.set([0,-.22,.28][sector],[0,.58,-.52][sector],0,'YXZ');
    s.center=obj.position;s.inv=obj.quaternion.clone().invert();
    s.exit=forward.clone().applyQuaternion(obj.quaternion);
    s.mouth=portPoint(s,BAY_LIP);s.approach=portPoint(s,OUTER_FIX);
    const lights=group(obj);
    for(const side of [-1,1]){
      for(let j=0;j<6;j++){
        const z=-212-j*167;
        halo(lights,s.color,side*23,-14,z,12);
        halo(lights,s.color,side*142,73,z,56);
      }
      halo(obj,s.color,side*171,48,-1189,105);
    }
    s.lights=lights;
    return s;
  });
}
function portPoint(s,d){return s.center.clone().addScaledVector(s.exit,d)}
function portLocal(s,pt){return pt.clone().sub(s.center).applyQuaternion(s.inv)}
function renderStations(t,home){
  for(const s of stations){
    s.obj.visible=!home&&pos().distanceToSquared(s.center)<115000**2;
    if(s.obj.visible)s.lights.position.z=(t*135)%166;
  }
}
function portWall(pt,r){
  for(const s of stations){
    if(pt.distanceToSquared(s.center)>2900**2)continue;
    const local=portLocal(s,pt);
    for(const b of s.walls){
      const point=local.clone().sub(b.origin).applyQuaternion(b.inv);
      const x=b.half.x+r-Math.abs(point.x),y=b.half.y+r-Math.abs(point.y),z=b.half.z+r-Math.abs(point.z);
      if(x<=0||y<=0||z<=0)continue;
      const n=x<y&&x<z?V(Math.sign(point.x)||1,0,0):y<z?V(0,Math.sign(point.y)||1,0):V(0,0,Math.sign(point.z)||1);
      return n.applyQuaternion(b.q).applyQuaternion(s.obj.quaternion);
    }
  }
}
function beginLaunch(s){
  clearMotion();speed=0;
  pos().copy(portPoint(s,BAY_SEAT));
  player.quaternion.copy(s.obj.quaternion);chase.copy(player.quaternion);
  rail={s,kind:'out',age:0,duration:1.94};
  tone(100,510,.46);message(s.name+'　発進スタンバイ');
}
function enterBay(s,automatic){
  const local=portLocal(s,pos());
  if(!automatic){
    // Passing the back of a station, grazing the outside of the bay, or
    // flying out through the opening must never activate docking.
    if(-local.z>BAY_LIP||-local.z<BAY_LIP-165||Math.abs(local.x)>134||local.y< -9||local.y>97)return false;
    if(velocity.dot(s.exit)>=0||facing().dot(s.exit)>-.2)return false;
  }
  const inward=s.obj.quaternion.clone().multiply(new T.Quaternion().setFromAxisAngle(up,Math.PI));
  rail={s,kind:'in',age:0,duration:automatic?6.4:2.55,local,initial:player.quaternion.clone(),inward};
  assist=false;itinerary=null;keys={};fall.setScalar(0);angular.setScalar(0);shock.until=-1;
  tone(530,190,.61);return true;
}
function checkDock(){
  for(const s of stations)if(pos().distanceToSquared(s.mouth)<300**2&&enterBay(s,false))break;
}
function railStep(dt){
  const r=rail,s=r.s,out=r.kind==='out';
  r.age+=dt;
  const t=clamp(r.age/r.duration),before=pos().clone();
  if(out){
    const a=clamp((r.age-.41)/(r.duration-.41));
    const distance=BAY_SEAT+1360*a*a;
    if(!r.fired&&a>0){tone(80,1070,.76,.082);r.fired=true}
    pos().copy(portPoint(s,distance));
    shake=.25*Math.sin(a*Math.PI);
    zoom=1.55*Math.sqrt(a);throttle=.57;
    if(a>.01)profile.fuel=Math.max(0,profile.fuel-.19*dt);
  }else{
    const u=1-(1-t)**1.65;
    const d=T.MathUtils.lerp(-r.local.z,BAY_SEAT,u);
    const a=T.MathUtils.smoothstep(t,0,.42);
    const local=V(r.local.x*(1-a),r.local.y*(1-a),-d);
    pos().copy(local.applyQuaternion(s.obj.quaternion)).add(s.center);
    player.quaternion.slerpQuaternions(r.initial,r.inward,a);
    zoom=T.MathUtils.damp(zoom,.65*(1-t),6,dt);throttle=.3*(1-t);bank*=Math.exp(-dt*9);
  }
  velocity.copy(pos()).sub(before).divideScalar(dt);speed=velocity.length();
  for(const j of player.userData.jets){j.visible=true;j.scale.z=.8+Math.min(speed/225,6)}
  chase.copy(player.quaternion);addTrail(0,dt);
  if(t<1)return;
  rail=null;
  if(out){
    velocity.multiplyScalar(Math.min(speed,spec.speed*1.55)/Math.max(speed,1));speed=velocity.length();
    message(s.name+'　発進完了');
  }else{
    arriveAt(s);dock(s.name+' に着艦しました',s);
  }
}
function railHUD(mini){
  const {s,kind,age,duration}=rail;
  const labelText=kind==='in'?'着艦誘導中':age>.41?'カタパルト発進':'発進準備';
  const x=w/2,y=h*(mini?.15:.135),ww=mini?205:306;
  ctx.fillStyle='#051525d8';ctx.fillRect(x-ww/2,y-23,ww,33);
  label(s.name+'　/　'+labelText,x,y,cyan,mini?13:17,'center');
  ctx.fillStyle=cyan;ctx.fillRect(x-ww/2,y+7,ww*age/duration,3);
  label(Math.round(speed)+' m/s',x,h*.86,'#fff',mini?13:16,'center');
}
function bayMarkers(target,mini){
  let marked=false;
  for(const s of stations){
    const range=pos().distanceTo(s.mouth);
    if(range>32000||s!==target&&range>9000)continue;
    const local=portLocal(s,pos());
    const inFront=-local.z>BAY_LIP;
    if(range<9800){
      if(s===target&&!assist)marked=true;
      if(inFront){
        marker(s.mouth,s.name+' 着艦口',green,clamp(53000/(range+1),9,30),s===target&&!assist);
        if(range<6500&&s===target){
          if(Math.hypot(local.x,local.y)>220)
            for(let d=1700;d<5000&&d< -local.z-300;d+=820)marker(portPoint(s,d),'',cyan,4);
        }
      }else if(s===target)marker(s.approach,'正面へ回り込む',cyan,10,true);
    }else if(s!==target)marker(s.mouth,s.name+' '+(range/1000).toFixed(1)+' km',cyan,9);
  }
  return marked;
}
