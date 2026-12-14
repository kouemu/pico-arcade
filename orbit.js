'use strict';
const $=id=>document.getElementById(id), T=THREE, V=(...a)=>new T.Vector3(...a);
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)), rad=Math.PI/180, rng=Math.random;
const menu=$('menu'), hud=$('hud'), ctx=hud.getContext('2d'), scene=new T.Scene(), cam=new T.PerspectiveCamera(65,1,.25,80000);
let renderer;
try{renderer=new T.WebGLRenderer({canvas:$('world'),antialias:true})}
catch(e){menu.textContent='WebGL 2 を有効にして再読み込みしてください。';throw e}
let w,h;
function resize(){
  w=innerWidth;h=innerHeight;
  const d=Math.min(matchMedia('(pointer:coarse)').matches?1.2:1.6,devicePixelRatio,Math.sqrt(2400000/(w*h)));
  renderer.setPixelRatio(d);renderer.setSize(w,h,false);
  hud.width=w*d;hud.height=h*d;ctx.setTransform(d,0,0,d,0,0);
  cam.aspect=w/h;cam.updateProjectionMatrix();
}
onresize=resize;resize();
const categories=['機体','主翼','尾翼','コックピット','主砲','エンジン'];
const parts=[
  [{name:'Swift',hp:95,hold:24,fuel:180,speed:165},{name:'Atlas',hp:150,hold:45,fuel:245,speed:120},{name:'Needle',hp:72,hold:16,fuel:145,speed:218}],
  [{name:'Delta',hp:28,pitch:49,roll:118,speed:26},{name:'Scythe',hp:15,pitch:62,roll:158,speed:41},{name:'Fort',hp:54,pitch:34,roll:89,speed:10}],
  [{name:'Vector',hp:17,pitch:25,yaw:65},{name:'Twin',hp:11,pitch:34,yaw:86},{name:'Bastion',hp:37,pitch:18,yaw:52}],
  [{name:'Aegis',skill:'バリア'},{name:'Medic',skill:'応急修理'},{name:'Salvager',skill:'広域回収'}],
  [{name:'パルス',damage:21,interval:.135,skill:'連射'},{name:'レール',damage:88,interval:.58,skill:'貫通弾'},{name:'スプレー',damage:12,interval:.21,skill:'衝撃波'}],
  [{name:'Ion',speed:74,skill:'加速'},{name:'Flux',speed:52,skill:'燃料再生'},{name:'Nova',speed:107,skill:'急制動'}]
];
const skills={
  'バリア':[14,'5秒間ダメージ無効'],'応急修理':[20,'耐久を45回復'],'広域回収':[9,'半径800mの破片を回収'],
  '連射':[13,'5秒間発射間隔を半減'],'貫通弾':[8,'正面の機体を貫通する強化弾'],'衝撃波':[12,'周囲450mの機体に90ダメージ'],
  '加速':[10,'4秒間推力強化'],'燃料再生':[25,'燃料を25回復'],'急制動':[6,'即時停止・スロットル解除']
};
function stats(load){
  const out={skills:[]};
  load.forEach((id,i)=>{
    const p=parts[i][id];
    for(const k in p)if(typeof p[k]==='number')out[k]=(out[k]||0)+p[k];
    if(p.skill)out.skills.push(p.skill);
    if(i===4)out.gun=p.name;
  });
  return out;
}
const saveKey='pico.orbit.v1';
let profile={load:[0,0,0,0,0,0],slots:['バリア','加速'],credits:700,cargo:0,hp:140,fuel:180,kills:0};
try{
  const p=JSON.parse(localStorage.getItem(saveKey));
  if(p?.load.length===6&&p.load.every(x=>[0,1,2].includes(x))&&p.slots.length===2&&p.slots.every(x=>stats(p.load).skills.includes(x))&&
    ['credits','cargo','hp','fuel','kills'].every(k=>Number.isFinite(p[k])&&p[k]>=0))profile=p;
}catch{}
let spec=stats(profile.load), saveOK=true;
function save(){try{localStorage.setItem(saveKey,JSON.stringify(profile))}catch{saveOK=false}}
const materials=new Map(), cube=new T.BoxGeometry(), sphere=new T.IcosahedronGeometry(1,1);
function mesh(parent,geo,color,pos=V(),size=V(1,1,1),lit=true){
  const key=color+'-'+lit;
  if(!materials.has(key))materials.set(key,new (lit?T.MeshStandardMaterial:T.MeshBasicMaterial)({color}));
  const m=new T.Mesh(geo,materials.get(key));m.position.copy(pos);m.scale.copy(size);parent.add(m);return m;
}
function box(g,c,x,y,z,a,b,d,lit=true){return mesh(g,cube,c,V(x,y,z),V(a,b,d),lit)}
function group(parent){const g=new T.Group();parent.add(g);return g}
function glowTexture(){
  const c=document.createElement('canvas');c.width=c.height=128;
  const x=c.getContext('2d'),grad=x.createRadialGradient(64,64,0,64,64,64);
  ['#ffffffff','#ffffff88','#ffffff30','#ffffff09','#ffffff00'].forEach((s,i)=>grad.addColorStop(i/4,s));
  x.fillStyle=grad;x.fillRect(0,0,128,128);return new T.CanvasTexture(c);
}
const glow=glowTexture(),sprites={};
function halo(g,c,x,y,z,r){
  const mat=sprites[c]??=new T.SpriteMaterial({map:glow,color:c,blending:T.AdditiveBlending,depthWrite:false});
  const s=new T.Sprite(mat);s.position.set(x,y,z);s.scale.setScalar(r);g.add(s);return s;
}
// Cross sections form the tapered hull and swept, mirrored wings.
const shapes={};
function loft(key,sections,axis=false){
  if(shapes[key])return shapes[key];
  const vertices=[],idx=[];
  sections.forEach(([z,a,b,y=0],i)=>{
    for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]])
      vertices.push(...(axis?[z,y+b*v,-a*u]:[a*u,y+b*v,z]));
    if(i)for(let j=0;j<4;j++){
      const k=4*i+j,n=4*i+(j+1)%4;idx.push(k-4,n-4,k,n-4,n,k);
    }
  });
  const l=sections.length*4-4;idx.push(0,2,1,0,3,2,l,l+1,l+2,l,l+2,l+3);
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.setIndex(idx);
  const result=geo.toNonIndexed();result.computeVertexNormals();return shapes[key]=result;
}
function fighter(load,tint=0xff5428){
  const [body,wing,tail,glass,gun,engine]=load,g=group(scene),ivory=0xdeeaff,dark=0x202e4b;
  const hull=mesh(g,loft('h',[[-8,.06,.05],[-2,1,.72],[2,1.48,1],[4,1,.55]]),ivory);
  hull.scale.x=[1,1.32,.83][body];
  mesh(g,loft('top',[[-4,.08,.06,.5],[-.6,.74,.56,1],[2,.58,.1,1]]),[0x12699c,0xffb142,0x2ef3bf][glass]);
  box(g,tint,0,1.13,2,.72,.18,2);
  g.userData.jets=[];
  for(const sign of [-1,1]){
    const side=group(g);side.scale.x=sign;
    const span=[7.8,6.3,9.2][wing];
    mesh(side,loft('w'+wing,[[.7,3.5,.32],[span-1.4,1.2,.16],[span,.4,.09]],true),ivory).rotation.y=-.45;
    const stripe=box(side,tint,3.95,.216,2.05,4.8,.09,.84);stripe.rotation.y=-.49;
    box(side,dark,span*.84,0,span*.43,.38,.39,3+gun);
    box(side,tint,span*.84,0,span*.43-1.6-gun/2,.4,.42,.65);
    box(side,dark,1.68,0,1.3,1.34,1.38,6.7);
    box(side,ivory,1.68,.69,1.2,1.19,.28,5.6);
    box(side,tint,1.68,.86,1.65,.48,.09,4.7);
    const fin=box(side,tint,2.06,1.5,3.4,.24,2.65,1.53);
    fin.rotation.set(.54,0,-[.39,.85,.11][tail]);
    box(side,dark,2.45,.1,2.8,.34,.55,3.6);
    box(side,0xffffee,1.68,0,4.7,1.12,.87,.15,false);
    const c=[0x31cfff,0x64ffd8,0xff954f][engine];
    const jet=mesh(side,sphere,c,V(1.68,0,4.8),V(.53,.42,2),false);
    g.userData.jets.push(jet);halo(side,c,1.68,0,5.25,5);
    halo(side,0x52eeff,span*.84,0,span*.43+1.5,1.55);
  }
  return g;
}

scene.add(new T.HemisphereLight(0xd5eeff,0x9295e4,1.62));
const sun=new T.DirectionalLight(0xffefdd,2.65);sun.position.set(5,6,3);scene.add(sun);
let seed=1441;
function rand(){seed=seed*16807%2147483647;return seed/2147483647}
function direction(){return V().setFromSphericalCoords(1,Math.acos(2*rand()-1),rand()*Math.PI*2)}
const sky=group(scene),stars=[],colors=[];
for(let i=0;i<7500;i++){
  stars.push(...direction().multiplyScalar(42000).toArray());
  const a=.2+rand()*.8;colors.push(a*.8,a*.88,a);
}
const cloud=new T.BufferGeometry();
cloud.setAttribute('position',new T.Float32BufferAttribute(stars,3));
cloud.setAttribute('color',new T.Float32BufferAttribute(colors,3));
const stardust=new T.Points(cloud,new T.PointsMaterial({size:1.65,sizeAttenuation:false,vertexColors:true,transparent:true,fog:false}));
sky.add(stardust);
for(let i=0;i<90;i++){
  const d=direction().multiplyScalar(39000);
  halo(sky,0x87caff,d.x,d.y,d.z,100+rand()*360);
}
// Broad additive dust bands behind the flight volume.
for(let i=0;i<45;i++){
  const x=(i-22)*1700,z=-30500,y=x*.43+5300+Math.cos(i*.62)*2200;
  const s=halo(sky,i%3?0x162052:0x381746,x,y,z,10000+5800*Math.sin(i*.38));
  s.material.fog=false;
}
const base=new T.Color(0x04091e);
scene.background=base.clone();scene.fog=new T.FogExp2(base,0);
const planets=[],solids=[],up=V(0,1,0),forward=V(0,0,-1);
function relief(p,n){
  const {x,y,z}=n;
  return p.rough*Math.max(-.1,.17+.32*Math.sin(x*18+z*6)*Math.sin(y*17-z*13)+.17*Math.cos(z*31+x*13)+.12*Math.sin(y*60+z*41)+.06*Math.cos(x*98-y*35));
}
function planet(name,center,r,g,rough,air,palette){
  const p={name,center,r,g,rough,air:new T.Color(air)};planets.push(p);
  const geo=new T.IcosahedronGeometry(r,matchMedia('(pointer:coarse)').matches?45:66),a=geo.attributes.position,cols=[];
  const swatches=palette.map(c=>new T.Color(c));
  for(let i=0;i<a.count;i+=3){
    let height=0;
    for(let j=i;j<i+3;j++){
      const n=V().fromBufferAttribute(a,j).normalize(),v=relief(p,n);
      height+=v/rough/3;n.multiplyScalar(r+v);a.setXYZ(j,n.x,n.y,n.z);
    }
    const c=swatches[height<-.07?0:height<.02?1:height<.25?2:height<.46?3:4].clone().multiplyScalar(.86+.23*rand());
    for(let k=0;k<3;k++)cols.push(...c.toArray());
  }
  geo.setAttribute('color',new T.Float32BufferAttribute(cols,3));geo.computeVertexNormals();
  p.mesh=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,flatShading:true,side:T.DoubleSide}));
  p.mesh.position.copy(center);scene.add(p.mesh);
  // Hash nearby surface triangles for exact radial terrain contact at low altitude.
  const cells=new Map(),cell=220,hash=(x,y,z)=>x*10000+y*100+z;
  for(let i=0;i<a.count;i+=3){
    const tri=new T.Triangle(...[i,i+1,i+2].map(j=>V().fromBufferAttribute(a,j)));
    const mid=tri.getMidpoint(V()).divideScalar(cell).floor();
    const k=hash(mid.x,mid.y,mid.z);
    if(!cells.has(k))cells.set(k,[]);
    cells.get(k).push(tri);
  }
  p.surface=n=>{
    const approx=relief(p,n);
    const mid=n.clone().multiplyScalar((r+approx)/cell).floor();
    const ray=new T.Ray(V(),n),hit=V();
    for(let x=-1;x<=1;x++)for(let y=-1;y<=1;y++)for(let z=-1;z<=1;z++){
      const tris=cells.get(hash(mid.x+x,mid.y+y,mid.z+z));
      if(tris)for(const t of tris)if(ray.intersectTriangle(t.a,t.b,t.c,false,hit))return hit.length()-r;
    }
    return approx;
  };
  const atm=new T.Mesh(new T.SphereGeometry(r*1.055,96,64),new T.ShaderMaterial({
    uniforms:{tint:{value:p.air},strength:{value:1}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:'varying float f;void main(){vec4 a=modelViewMatrix*vec4(position,1.); f=abs(dot(normalize(-a.xyz),normalMatrix*normal));gl_Position=projectionMatrix*a;}',
    fragmentShader:'varying float f;uniform vec3 tint;uniform float strength;void main(){gl_FragColor=vec4(tint,strength*pow(1.-f,2.)*smoothstep(0.,.21,f));}'
  }));atm.position.copy(center);scene.add(atm);p.atm=atm;
  // Cities are oriented along each local surface normal.
  const blocks=[],lights=[],matrix=new T.Matrix4();
  for(let i=0;i<78;i++){
    const main=i<5?V(.1*(i-2),1,-.32-i*.11).normalize():direction();
    for(let j=0;j<8;j++){
      const n=main.clone().addScaledVector(direction(),rand()*.064).normalize();
      const height=60+rand()*240,width=30+rand()*58;
      const pos=center.clone().addScaledVector(n,r+p.surface(n)+height/2-20);
      const rot=new T.Quaternion().setFromUnitVectors(up,n);
      blocks.push(matrix.compose(pos,rot,V(width,height,width)).clone());
      lights.push(matrix.compose(pos.clone().addScaledVector(n,height*.39),rot,V(width+2,7,width+2)).clone());
      solids.push({pos,n,half:height/2,width:width*.6,planet:p});
    }
  }
  for(const [list,mat] of [[blocks,new T.MeshStandardMaterial({color:0x465374})],[lights,new T.MeshBasicMaterial({color:0xffce68})]]){
    const batch=new T.InstancedMesh(cube,mat,list.length);list.forEach((m,i)=>batch.setMatrixAt(i,m));scene.add(batch);
  }
}
planet('AQUA',V(0,-4000,-6200),3600,14,320,0x64bdff,[0x1252ac,0x258fc0,0x329f91,0x42628b,0xe3fcff]);
planet('EMBER',V(-10800,1800,-13200),2880,26,510,0xff9466,[0xf74a1d,0x671b37,0xab4437,0xdb7349,0xffc578]);
planet('RIME',V(10900,3700,-15400),3040,6,395,0x998afc,[0x323d91,0x5374c7,0x7a95de,0x99d6ff,0xf3faff]);
const port=group(scene);
for(const r of [86,101,129]){
  mesh(port,new T.TorusGeometry(r,r===101?13:3,8,64),r===101?0x909cba:0x3bf6ff,V(),V(1,1,1),r===101);
}
for(let i=0;i<12;i++){
  const arm=group(port);arm.rotation.z=i*Math.PI/6;
  box(arm,0x334465,0,121,0,21,69,25);
  box(arm,0xff9638,0,137,0,23,13,27,false);
  halo(arm,0x33eeff,0,89,14,36);
}
const rockGroup=group(scene),rocks=new T.DodecahedronGeometry(1,0);
for(let i=0;i<430;i++){
  const pos=i<100?direction().multiplyScalar(650+rand()*4300):V(rand()*27500-13750,rand()*10500-4500,-rand()*19000);
  if(planets.some(p=>pos.distanceTo(p.center)<p.r+1250)||Math.hypot(pos.x,pos.y)<330)continue;
  const r=8+rand()**2*114,junk=i%4===0;
  const m=mesh(rockGroup,junk?cube:rocks,junk?0x8394ab:0x796981,pos,V(r,r*(junk?.36:.86),r*.78));
  m.rotation.set(rand()*3,rand()*3,rand()*3);
  if(junk)box(m,0xff862f,0,0,0,.35,2.06,2.06);
  solids.push({pos,r});
}
// Batch static obstacles to keep mobile draw calls low.
rockGroup.updateMatrixWorld();
const batches=new Map();
rockGroup.traverse(m=>{
  if(!m.isMesh)return;
  if(!batches.has(m.material))batches.set(m.material,[]);
  batches.get(m.material).push(m);
});
for(const [mat,list] of batches){
  const batch=new T.InstancedMesh(list[0].geometry,mat,list.length);
  list.forEach((m,i)=>batch.setMatrixAt(i,m.matrixWorld));scene.add(batch);
}
scene.remove(rockGroup);rockGroup.clear();batches.clear();
function environment(pos){
  let p,alt=Infinity;
  for(const b of planets){
    const d=pos.distanceTo(b.center)-b.r;
    if(d<alt){alt=d;p=b}
  }
  const n=pos.clone().sub(p.center).normalize(),air=1-T.MathUtils.smoothstep(alt,200,1650);
  return {p,n,alt,clearance:alt-(alt<650?p.surface(n):relief(p,n)),air,gravity:p.g*air};
}
function atmosphere(){
  const {air,p}=environment(cam.position);
  scene.background.copy(base).lerp(p.air,air);scene.fog.color.copy(scene.background);scene.fog.density=.00032*air;
  sky.position.copy(cam.position);sky.visible=air<.999;stardust.material.opacity=1-air;
  for(const c of [0x162052,0x381746,0x87caff])sprites[c].opacity=1-air;
  for(const b of planets)b.atm.material.uniforms.strength.value=b===p?1-air:1;
}

const sparkMat=new T.MeshBasicMaterial({color:0xff5628});
let player=fighter(profile.load),mode='title',speed=0,throttle=0,fall=V(),clock=0,fireAt=0,hitAt=-10,notice='',until=0,nav=0;
let enemies=[],shots=[],scraps=[],sparks=[],waveAt=0,keys={},cool={},effect={},sound=true,audio;
const pos=()=>player.position, facing=()=>forward.clone().applyQuaternion(player.quaternion);
function tone(freq,end,duration,volume=.035){
  if(!audio||!sound)return;
  const o=audio.createOscillator(),a=audio.createGain(),t=audio.currentTime;
  o.type='triangle';o.frequency.value=freq;o.frequency.exponentialRampToValueAtTime(end,t+duration);
  a.gain.value=volume;a.gain.exponentialRampToValueAtTime(.0001,t+duration);
  o.connect(a).connect(audio.destination);o.start();o.stop(t+duration);
}
function message(s){notice=s;until=clock+2.6}
function hurt(d){
  if(effect['バリア']>clock||clock-hitAt<.7)return;
  profile.hp=Math.max(0,profile.hp-d);hitAt=clock;tone(135,24,.36,.17);
}
function use(i){
  const k=profile.slots[i];
  if(cool[k]>clock)return;
  cool[k]=clock+skills[k][0];message(k);tone(370,990,.32);
  switch(k){
    case 'バリア':case '連射':effect[k]=clock+5;break;
    case '加速':effect[k]=clock+4;break;
    case '応急修理':profile.hp=Math.min(spec.hp,profile.hp+45);break;
    case '燃料再生':profile.fuel=Math.min(spec.fuel,profile.fuel+25);break;
    case '急制動':speed=throttle=0;fall.setScalar(0);break;
    case '貫通弾':shoot(player,spec,true);break;
    case '衝撃波':for(const e of enemies)if(e.obj.position.distanceTo(pos())<450)strike(e,90);break;
    case '広域回収':effect[k]=clock+1;break;
  }
}
function obstacle(point,radius){
  for(const s of solids){
    if(s.planet){
      if(point.distanceToSquared(s.pos)>49000)continue;
      const delta=point.clone().sub(s.pos),h=delta.dot(s.n);
      if(Math.abs(h)<s.half+radius&&delta.addScaledVector(s.n,-h).length()<s.width+radius)return delta.normalize();
    }else if(point.distanceToSquared(s.pos)<(radius+s.r)**2)return point.clone().sub(s.pos).normalize();
  }
}
function fly(dt){
  const key=k=>+!!keys[k],a=(key('KeyS')-key('KeyW')),b=key('KeyA')-key('KeyD'),c=key('KeyQ')-key('KeyE');
  player.rotateX(a*spec.pitch*rad*dt);player.rotateY(b*spec.yaw*rad*dt);player.rotateZ(c*spec.roll*rad*dt);player.quaternion.normalize();
  throttle=clamp(throttle+(key('ArrowUp')-key('ArrowDown'))*.65*dt);
  const boost=effect['加速']>clock;
  if(profile.fuel<=0){throttle=0;assist=false}
  profile.fuel=Math.max(0,profile.fuel-dt*throttle*(.24+.48*throttle)*(boost?1.65:1));
  const target=spec.speed*throttle*(boost?1.75:1);
  speed=T.MathUtils.damp(speed,target,1.7,dt);
  for(const j of player.userData.jets)j.scale.z=.32+speed/85*(1+rng()*.12);
  const env=environment(pos());
  fall.addScaledVector(env.n,-env.gravity*dt).multiplyScalar(Math.exp(-(.24+throttle*.6)*dt));
  const old=pos().clone();pos().addScaledVector(facing(),speed*dt).addScaledVector(fall,dt);
  const ground=environment(pos()),normal=obstacle(pos(),7);
  if(ground.clearance<14||normal){
    const n=normal||ground.n;
    if(normal)pos().copy(old).addScaledVector(n,6);
    else pos().addScaledVector(n,16-ground.clearance);
    hurt(8+Math.round(speed*.079));speed*=.36;fall.copy(n).multiplyScalar(46);
    message(normal?'障害物に接触':'地表に接触 ｜ 機首を上げてください');
  }
  if(keys.Space&&clock>=fireAt){
    shoot(player,spec);fireAt=clock+spec.interval*(effect['連射']>clock?.5:1);
  }
}
function spawn(hostile){
  const {air,n,p,alt}=environment(pos());
  let axis=facing(),right=V(1,0,0).applyQuaternion(player.quaternion);
  if(air>.2){
    axis.projectOnPlane(n);if(axis.length()<.1)axis.crossVectors(right,n);axis.normalize();
    right.crossVectors(axis,n).normalize();
  }
  const center=pos().clone().addScaledVector(axis,hostile?2480:2100).addScaledVector(right,hostile?0:1230);
  const team={hostile,detected:false,dir:axis.clone().negate(),anchor:center,planet:air>.2?p:null,expires:clock+75};
  for(let i=-1;i<=1;i++){
    const load=parts.map(()=>Math.floor(rng()*3)),s=stats(load),obj=fighter(load,hostile?0xff304b:0xf7b432);
    obj.scale.setScalar(1.8);
    const offset=right.clone().multiplyScalar(i*145).addScaledVector(axis,Math.abs(i)*105);
    obj.position.copy(center).add(offset);
    if(team.planet){
      obj.position.sub(p.center).setLength(p.r+clamp(alt,485,1150)).add(p.center);
      offset.copy(obj.position).sub(center);
    }
    obj.quaternion.setFromUnitVectors(forward,team.dir);
    enemies.push({obj,team,offset,s,hp:s.hp,fire:clock+3,phase:rng()*6,vel:V()});
  }
}

function ai(dt){
  if(clock>=waveAt){
    const local=e=>e.obj.position.distanceTo(pos())<4800;
    if(!enemies.some(e=>e.team.hostile&&local(e))&&enemies.length<10)spawn(true);
    if(!enemies.some(e=>!e.team.hostile&&local(e))&&enemies.length<10)spawn(false);
    waveAt=clock+9;
  }
  for(const team of new Set(enemies.map(e=>e.team)))team.anchor.addScaledVector(team.dir,74*dt);
  for(const e of enemies){
    const {obj,s,team}=e,delta=pos().clone().sub(obj.position),dist=delta.length(),dir=delta.normalize();
    const ground=environment(obj.position);
    if(team.hostile&&dist<2080)team.detected=true;
    const hunt=team.detected;
    const aim=hunt?dir.clone():team.anchor.clone().add(e.offset).sub(obj.position).normalize();
    if(hunt&&dist<410)aim.addScaledVector(V(Math.cos(e.phase),Math.sin(e.phase),.25),1.45).normalize();
    const lift=ground.clearance<190;
    if(lift)aim.addScaledVector(ground.n,2).normalize();
    const rot=new T.Quaternion().setFromUnitVectors(forward,aim);
    obj.quaternion.rotateTowards(rot,dt*(s.yaw+s.pitch)*rad*.65);
    const heading=forward.clone().applyQuaternion(obj.quaternion);
    e.vel.copy(heading).multiplyScalar(hunt?s.speed*(dist>600?.72:.39):74);
    obj.position.addScaledVector(e.vel,dt);
    if(ground.clearance<55)obj.position.addScaledVector(ground.n,56-ground.clearance);
    const collision=obstacle(obj.position,10);
    if(collision){
      obj.position.addScaledVector(collision,dt*230);
      obj.quaternion.setFromUnitVectors(forward,collision);
    }
    if(hunt&&dist<1040&&heading.dot(dir)>.86&&clock>e.fire){
      shoot(obj,s,false,dir);e.fire=clock+1.25+s.interval*2+rng()*.8;
    }
    if(dist<18)hurt(12);
    if(dist>6200||(!hunt&&clock>team.expires))e.depart=true;
  }
}
function shoot(obj,s,pierce=false,dir=null){
  const mine=obj===player,origin=obj.position.clone(),v=mine?1190:560;
  let aim=dir||facing();
  if(mine){
    let best=.982,target;
    for(const e of enemies){
      const diff=e.obj.position.clone().sub(origin),score=diff.clone().normalize().dot(aim);
      if(score>best&&diff.length()<1740&&e.hp>0){best=score;target=e}
    }
    if(target){
      const d=target.obj.position.clone().sub(origin);
      aim=d.addScaledVector(target.vel,d.length()/v).normalize();
    }
    tone(s.damage*6+420,72,.14);
  }else aim=aim.clone().addScaledVector(facing(),speed/v*.56).normalize();
  for(const angle of (s.gun==='スプレー'&&!pierce?[-.042,0,.042]:[0])){
    const d=aim.clone().applyAxisAngle(up,angle);
    const m=mesh(scene,cube,mine?(pierce?0xffbf42:0x54faff):0xff435e,origin,V(pierce?4:1.35,1.35,17),false);
    m.quaternion.setFromUnitVectors(forward,d);halo(m,mine?0x34cfff:0xff4828,0,0,0,.8);
    shots.push({m,mine,d,v,pierce,hit:new Set(),life:mine?1.55:2.25,damage:pierce?160:mine?s.damage:Math.ceil(s.damage*.29)});
  }
}
function strike(e,d){
  if(e.hp<=0)return;
  if(!e.team.hostile)message('中立編隊が敵対に転じました');
  e.team.hostile=e.team.detected=true;e.hp-=d;tone(230,120,.09);
  if(e.hp>0)return;
  profile.kills++;tone(110,21,.65,.22);message('撃墜 ＋1 ｜ 緑の破片に接近して回収');
  e.obj.updateMatrixWorld();
  const chunks=[];e.obj.traverse(m=>{if(m.isMesh)chunks.push(m)});
  chunks.forEach((m,i)=>{
    scene.attach(m);
    const vel=V(rng()-.5,rng()-.5,rng()-.5).multiplyScalar(110);
    if(i%5===0){
      halo(m,0x29ff9b,0,0,0,6);scraps.push({m,vel,life:135});
    }else{
      m.material=sparkMat;
      sparks.push({m,vel,life:.6+rng()});
    }
  });
}
function updateObjects(dt){
  for(const s of shots){
    s.life-=dt;s.m.position.addScaledVector(s.d,s.v*dt);
    const pt=s.m.position;
    if(environment(pt).clearance<0||obstacle(pt,1)){s.life=0;continue}
    if(s.mine){
      for(const e of enemies)if(!s.hit.has(e)&&e.hp>0&&pt.distanceTo(e.obj.position)<24){
        strike(e,s.damage);s.hit.add(e);if(!s.pierce){s.life=0;break}
      }
    }else if(pt.distanceTo(pos())<14){hurt(s.damage);s.life=0}
  }
  for(const a of [sparks,scraps])for(const s of a){
    s.life-=dt;s.m.rotateX(2*dt);s.m.rotateY(1.4*dt);
    s.m.position.addScaledVector(s.vel,dt);s.vel.multiplyScalar(Math.exp(-dt*1.9));
    if(a===scraps&&s.m.position.distanceTo(pos())<(effect['広域回収']>clock?800:116)&&profile.cargo<spec.hold){
      s.life=0;profile.cargo++;tone(750,1450,.22);message('スクラップ回収  '+profile.cargo+' / '+spec.hold);
    }
  }
  for(const a of [shots,sparks,scraps,enemies])for(let i=a.length-1;i>=0;i--){
    const o=a[i];if(o.life<=0||o.hp<=0||o.depart){scene.remove(o.m||o.obj);a.splice(i,1)}
  }
}

const places=[{name:'NEXUS',center:port.position,r:0},...planets];
let assist=false,category=0,choice=0,saveAt=0;
function guide(dt){
  const target=places[nav],delta=target.center.clone().sub(pos()),dist=delta.length()-target.r;
  if(target.r&&dist<Math.max(500,relief(target,delta.clone().normalize().negate())+445)){
    const normal=delta.clone().negate().normalize();
    const heading=forward.clone().projectOnPlane(normal);
    if(heading.lengthSq()<.01)heading.copy(up).projectOnPlane(normal);
    heading.normalize().addScaledVector(normal,target.g/95).normalize();
    const basis=new T.Matrix4().lookAt(V(),heading,normal);
    const turn=new T.Quaternion().setFromRotationMatrix(basis);
    throttle=.33;
    player.quaternion.rotateTowards(turn,dt*rad*Math.min(spec.pitch,spec.yaw));
    if(player.quaternion.angleTo(turn)<.02){
      assist=false;message('大気圏内 ｜ 水平飛行・手動操縦に移行');
    }
    return;
  }
  let aim=delta.normalize();
  // Skirt planetary bodies on the way to the selected destination.
  for(const p of planets)if(p!==target){
    const from=p.center.clone().sub(pos()),along=from.dot(aim);
    if(along>0&&along<dist&&from.clone().addScaledVector(aim,-along).length()<p.r+420){
      let tangent=aim.clone().projectOnPlane(from).normalize();
      if(tangent.length()<.1)tangent=V(1,0,0).projectOnPlane(from).normalize();
      aim=tangent.addScaledVector(from.normalize(),-.27).normalize();
    }
  }
  for(const s of solids)if(s.r){
    const d=s.pos.clone().sub(pos()),t=d.dot(aim);
    if(t>0&&t<460&&d.addScaledVector(aim,-t).length()<s.r+48){aim.addScaledVector(d.normalize(),-.84).normalize();break}
  }
  const q=new T.Quaternion().setFromUnitVectors(facing(),aim).multiply(player.quaternion);
  player.quaternion.rotateTowards(q,dt*rad*Math.min(spec.pitch,spec.yaw));
  throttle=facing().dot(aim)>.88?clamp(dist/500,.3,1):0;
}
function label(str,x,y,color='#f4fcff',size=13,align='left'){
  ctx.font='bold '+size+'px Consolas,monospace';ctx.textAlign=align;ctx.fillStyle=color;
  ctx.shadowColor='#010a23';ctx.shadowBlur=5;ctx.fillText(str,x,y);ctx.shadowBlur=0;
}
const cyan='#65faff',green='#76ffc0',amber='#ffcc65',red='#ff6379';
function marker(at,name,color,r,edge=false){
  const loc=cam.worldToLocal(at.clone()),behind=loc.z>=0;
  loc.z=Math.min(-.01,loc.z);loc.applyMatrix4(cam.projectionMatrix);
  let x=loc.x*w/2,y=-loc.y*h/2;
  const k=Math.max(Math.abs(x)/(w*.5-36),Math.abs(y)/(h*.5-55),1);
  if(behind||k>1){
    if(!edge)return;
    const a=Math.atan2(y,x);
    if(behind){x=Math.cos(a)*(w*.5-42);y=Math.sin(a)*(h*.5-61)}
    else{x/=k;y/=k}
    ctx.save();ctx.translate(w/2+x,h/2+y);ctx.rotate(a);ctx.fillStyle=color;
    ctx.beginPath();ctx.moveTo(9,0);ctx.lineTo(-5,-6);ctx.lineTo(-5,6);ctx.fill();ctx.restore();
  }else{
    ctx.save();ctx.translate(w/2+x,h/2+y);ctx.rotate(Math.PI/4);ctx.strokeStyle=color;ctx.lineWidth=1.6;
    ctx.strokeRect(-r,-r,2*r,2*r);ctx.restore();
  }
  if(name&&k===1&&!behind)label(name,clamp(w/2+x,58,w-58),h/2+y-r-9,color,12,'center');
}
function drawHud(){
  const env=environment(pos()),mini=w<690||h<490,touch=matchMedia('(pointer:coarse)').matches;
  const width=mini?107:164,fs=mini?11:14;
  ctx.fillStyle='#041329a6';ctx.fillRect(9,9,width+20,88);
  function gauge(name,v,max,y,c){
    label(name+' '+Math.ceil(v)+'/'+max,18,y,c,fs);
    ctx.fillStyle='#385069';ctx.fillRect(18,y+5,width,4);ctx.fillStyle=c;ctx.fillRect(18,y+5,width*v/max,4);
  }
  gauge('耐久',profile.hp,spec.hp,27,profile.hp<40?red:cyan);
  gauge('燃料',profile.fuel,spec.fuel,55,profile.fuel<35?red:amber);
  label('積載 '+profile.cargo+'/'+spec.hold,18,88,green,fs);
  const center=w<480?w*.55:w/2;
  label(env.air>.005?env.p.name+'  '+(env.gravity/9.81).toFixed(2)+' G':'DEEP SPACE',center,26,cyan,fs,'center');
  label(env.air>.005?'対地 '+Math.round(env.clearance)+' m':'撃墜 '+profile.kills,center,45,'white',fs,'center');
  const n=places[nav],d=pos().distanceTo(n.center)-n.r;
  marker(n.center,'',cyan,11,true);
  label((assist?'AUTO ':'')+n.name+' '+(d/1000).toFixed(2)+'km',w-14,71,cyan,fs,'right');
  for(const e of enemies){
    const dist=pos().distanceTo(e.obj.position),hostile=e.team.hostile;
    marker(e.obj.position,dist<1600?Math.round(dist)+'m '+Math.ceil(e.hp/e.s.hp*100)+'%':'',hostile?red:amber,clamp(6500/dist,6,20),hostile&&e.team.detected);
  }
  for(const s of scraps)if(s.m.position.distanceTo(pos())<2300)marker(s.m.position,'',green,4);
  const x=w/2,y=h/2-Math.tan(.185*env.air)*h/(2*Math.tan(cam.fov*rad/2));
  if(env.air>.01){
    const vertical=env.n.clone().applyQuaternion(cam.quaternion.clone().invert());
    const pitch=Math.asin(clamp(-vertical.z,-1,1))/rad;
    ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(vertical.x,vertical.y));
    ctx.globalAlpha=Math.min(1,env.air*2);ctx.lineWidth=2;ctx.strokeStyle='#ecffff';
    const dy=clamp(pitch*1.8,-65,65);
    ctx.beginPath();
    for(const sign of [-1,1]){
      ctx.moveTo(37*sign,dy);ctx.lineTo(68*sign,dy);ctx.lineTo(68*sign,dy+7);
    }
    ctx.stroke();label(Math.round(pitch)+'°',0,-39,'white',12,'center');ctx.restore();
  }
  ctx.strokeStyle=effect['バリア']>clock?green:cyan;ctx.lineWidth=2;ctx.beginPath();
  for(let i=0;i<4;i++)ctx.arc(x,y,21,i*1.571+.28,i*1.571+1.29);
  ctx.stroke();ctx.fillStyle='white';ctx.fillRect(x-2,y-2,4,4);
  if(hitAt+.36>clock){ctx.strokeStyle=red;ctx.lineWidth=12;ctx.strokeRect(0,0,w,h)}
  const low=touch&&w<640?h-126:h-40;
  label(Math.round(speed)+' m/s   THR '+Math.round(throttle*100)+'%',x,low,cyan,fs,'center');
  label(profile.slots.map((k,i)=>(i?'② ':'① ')+k+(effect[k]>clock?' ON':cool[k]>clock?' '+Math.ceil(cool[k]-clock)+'s':' ✓')).join('   '),x,low+21,'white',fs,'center');
  if(!touch&&!mini){
    label(spec.gun+'  [SPACE]',18,h-22,amber);
    label('[N] 目的地  [G] 自動航行  [Esc] メニュー',w-18,h-22,'white',13,'right');
  }
  const warning=profile.fuel<=0?'燃料切れ ｜ メニューから救援要請':env.clearance<110?'低高度注意':clock<until?notice:'';
  if(warning)label(warning,x,Math.max(112,h*.23),amber,fs,'center');
}
function screen(id,html){
  mode=id;keys={};menu.hidden=id==='flight';$('flight').hidden=!menu.hidden;
  menu.innerHTML=html||'';menu.scrollTop=0;
  ctx.clearRect(0,0,w,h);
}
function title(){
  player.position.set(0,0,0);
  screen('title',`<section><small>◢　PICO ARCADE　 /　 FLIGHT 03</small>
    <h1>ORBIT<br><em>BREAK</em></h1>
    <p>大気圏を越え、三つの惑星を翔けろ。<br>敵編隊を撃破し、スクラップで愛機を強化しよう。</p>
    <div class="row"><button class="primary" id="start">出撃　▶</button>
    <button id="hangar">コロニー</button><button id="help">操作方法</button></div>
    <p><small>NEXUS　 /　 ${profile.credits} CR　 /　 ${profile.kills} KILLS</small></p></section>`);
  $('start').onclick=launch;$('hangar').onclick=()=>dock();$('help').onclick=()=>help(true);
}
function startAudio(){try{audio??=new AudioContext();audio.resume()}catch{}}
function launch(){
  startAudio();tone(210,840,.45);
  player.position.set(0,0,-220);player.rotation.set(0,0,0);
  speed=0;throttle=profile.fuel?.57:0;fall.setScalar(0);assist=false;nav=0;hitAt=-5;effect={};
  if(!enemies.length){spawn(true);spawn(false);waveAt=clock+9}
  resume();message('赤は敵対 ・ 黄は中立 ・ 水色は目的地');
}
function resume(){screen('flight')}
function help(home){
  screen('help',`<section class="panel"><small>ORBIT BREAK　/　PILOT GUIDE</small><h2>操縦ガイド</h2>
  <p><b>W / S</b>　機首を下げる / 上げる　　<b>A / D</b>　左旋回 / 右旋回<br>
  <b>Q / E</b>　左 / 右ロール　　<b>↑ / ↓</b>　スロットル増減<br>
  <b>Space</b>　主砲（長押し・照準補助）　　<b>← / →</b>　スキル 1 / 2<br>
  <b>N</b>　目的地切替　　<b>G</b>　自動航行の切替　　<b>Esc</b>　一時停止</p>
  <p>スマホは横画面推奨。左右のボタンを同時に押せます。目的地・自動航行・救援はメニューから選べます。</p>
  <p>赤の編隊は接近すると攻撃します。黄の編隊は攻撃すると全機が敵対します。照準を合わせて撃ち、緑の破片の116m以内を飛びましょう。</p>
  <p>惑星へは自動航行が便利です。到着後は機首を水平に戻し、重力に合わせて少し上向きに飛びます。宇宙へは上昇を続けます。コロニー NEXUS の中心から100m以内で入港します。</p>
  <p>撃墜時は積荷を失います。装備・所持金・機体状態はこのブラウザに保存されます。再開地点はコロニーです。</p>
  <button class="primary" id="back">戻る</button></section>`);
  $('back').onclick=home?title:pause;
}
function pause(){
  save();
  screen('pause',`<section class="panel"><small>FLIGHT　 /　 PAUSED</small><h2>航行メニュー</h2>
  <div class="row">${places.map((p,i)=>`<button data-nav="${i}" class="${i===nav?'selected':''}">${p.name}　${((pos().distanceTo(p.center)-p.r)/1000).toFixed(1)} km<br>${i?(p.g/9.81).toFixed(2)+' G':'コロニー'}</button>`).join('')}</div>
  <p>目的地を選び、自動航行で接近できます。操縦入力で解除します。戦闘中や低空では衝突に注意してください。</p>
  <div class="row"><button class="primary" id="resume">再開</button><button id="guide">自動航行 ${assist?'解除':'開始'}</button>
  <button id="help">操作方法</button><button id="sound">音 ${sound?'ON':'OFF'}</button><button id="rescue">救援要請</button></div></section>`);
  menu.querySelectorAll('[data-nav]').forEach(b=>b.onclick=()=>{nav=+b.dataset.nav;assist=false;pause()});
  $('resume').onclick=resume;$('guide').onclick=()=>{assist=!assist;resume()};
  $('help').onclick=()=>help(false);$('sound').onclick=()=>{sound=!sound;pause()};
  $('rescue').onclick=()=>{
    screen('rescue','<section class="panel"><h2>救援を要請しますか？</h2><p>積荷の半分（端数切り上げ）を引き渡し、コロニーへ帰還します。燃料が30未満なら30まで補給します。</p><div class="row"><button id="yes">救援要請</button><button id="back">戻る</button></div></section>');
    $('yes').onclick=()=>{profile.cargo=Math.floor(profile.cargo/2);profile.fuel=Math.max(30,profile.fuel);dock('救援完了')};$('back').onclick=pause;
  };
}

function dock(info=''){
  for(const arr of [enemies,shots,scraps,sparks]){
    for(const o of arr)scene.remove(o.m||o.obj);
    arr.length=0;
  }
  player.position.set(0,0,0);category=0;choice=profile.load[0];hangar(info);
}
function hangar(info=''){
  save();
  const load=profile.load.slice();load[category]=choice;
  const candidate=stats(load),cost=[110,75,60,90,120,100][category],changed=choice!==profile.load[category];
  const need=Math.ceil(spec.fuel-profile.fuel),small=Math.min(20,need,profile.credits),repair=spec.hp-profile.hp;
  const metrics={hp:'耐久',speed:'速度 m/s',fuel:'タンク',hold:'容量',pitch:'ピッチ °/s',roll:'ロール °/s',yaw:'ヨー °/s',gun:'主砲'};
  const scroll=mode==='dock'?menu.scrollTop:0;
  screen('dock',`<section class="panel"><small>NEXUS　 /　 軌道コロニー</small>
  <h2>格納庫　<b>${profile.credits} CR</b></h2>
  <div class="row">積載 ${profile.cargo}/${spec.hold}　燃料 ${Math.floor(profile.fuel)}/${spec.fuel}　耐久 ${profile.hp}/${spec.hp}</div>
  <div class="row" style="margin-top:9px">
  <button id="sell" ${!profile.cargo?'disabled':''}>全売却 ＋${profile.cargo*20} CR</button>
  <button id="fuel" ${!small?'disabled':''}>給油 ＋${small} L / ${small} CR</button>
  <button id="full" ${!need||profile.credits<need?'disabled':''}>満タン ${need} CR</button>
  <button id="fix" ${!repair||profile.credits<repair?'disabled':''}>全修理 ${repair} CR</button></div>
  <h3>装備変更　／　交換のたびに工賃がかかります</h3>
  <div class="row">${categories.map((k,i)=>`<button data-cat="${i}" class="${i===category?'selected':''}">${k}</button>`).join('')}</div>
  <div class="row" style="margin-top:10px">${parts[category].map((p,i)=>`<button data-part="${i}" class="${i===choice?'selected':''}">${i===profile.load[category]?'✓ ':''}${p.name}</button>`).join('')}</div>
  <div class="stats">${Object.entries(metrics).map(([k,v])=>`<div>${v}<b>${spec[k]}${spec[k]!==candidate[k]?' → '+candidate[k]:''}</b></div>`).join('')}</div>
  <div>威力 ${candidate.damage}${candidate.gun==='スプレー'?' × 3':''}　発射間隔 ${candidate.interval} 秒　／　${candidate.skills.join('・')}</div>
  <div class="row" style="margin-top:10px"><button id="swap" ${!changed||profile.credits<cost||profile.cargo>candidate.hold?'disabled':''}>交換する　${cost} CR</button>
  <b>${!saveOK?'保存できません':profile.cargo>candidate.hold?'先に積荷を売却してください':changed&&profile.credits<cost?'残高不足':candidate.fuel<profile.fuel?'タンクを超える燃料は失われます':info}</b></div>
  <h3>スキル割り当て　／　装備中のパーツから選択</h3>
  ${profile.slots.map((k,i)=>`<div class="row" style="margin-bottom:6px">${i?'② →':'① ←'}<select aria-label="スキル${i+1}" data-slot="${i}">${spec.skills.map(x=>`<option ${x===k?'selected':''}>${x}</option>`).join('')}</select>${skills[k][1]}　再使用 ${skills[k][0]}秒</div>`).join('')}
  <div class="row" style="margin-top:14px"><button id="start" class="primary">出撃　▶</button><button id="home">タイトル</button></div></section>`);
  menu.scrollTop=scroll;
  menu.querySelectorAll('[data-cat]').forEach(b=>b.onclick=()=>{category=+b.dataset.cat;choice=profile.load[category];hangar()});
  menu.querySelectorAll('[data-part]').forEach(b=>b.onclick=()=>{choice=+b.dataset.part;hangar()});
  menu.querySelectorAll('select').forEach(b=>b.onchange=()=>{
    const i=+b.dataset.slot;
    if(profile.slots[1-i]===b.value)profile.slots[1-i]=profile.slots[i];
    profile.slots[i]=b.value;hangar('割り当て完了');
  });
  $('swap').onclick=()=>{
    profile.credits-=cost;profile.load=load;
    profile.hp=clamp(profile.hp+candidate.hp-spec.hp,1,candidate.hp);
    profile.fuel=Math.min(candidate.fuel,profile.fuel);spec=candidate;
    profile.slots.forEach((k,i)=>{if(!spec.skills.includes(k))profile.slots[i]=spec.skills.find(x=>!profile.slots.includes(x))});
    scene.remove(player);player=fighter(load);hangar('交換完了');render(0);
  };
  $('sell').onclick=()=>{profile.credits+=profile.cargo*20;profile.cargo=0;hangar('売却完了')};
  function refill(q){profile.credits-=q;profile.fuel=Math.min(spec.fuel,profile.fuel+q);hangar('給油完了')}
  $('fuel').onclick=()=>refill(small);$('full').onclick=()=>refill(need);
  $('fix').onclick=()=>{profile.credits-=repair;profile.hp=spec.hp;hangar('修理完了')};
  $('start').onclick=launch;$('home').onclick=title;
}
function press(k){
  if(mode!=='flight')return;
  if(k==='Escape'){pause();return}
  if(k==='KeyN'){nav=(nav+1)%places.length;assist=false}
  if(k==='KeyG')assist=!assist;
  if(['KeyW','KeyS','KeyA','KeyD','KeyE','KeyQ','ArrowUp','ArrowDown'].includes(k))assist=false;
  if(k==='ArrowLeft'||k==='ArrowRight')use(+(k==='ArrowRight'));
  keys[k]=true;
}
onkeydown=e=>{
  if(mode==='flight'){
    e.preventDefault();if(!e.repeat)press(e.code);
  }else if(e.code==='Escape'&&mode==='pause')resume();
};
onkeyup=e=>{keys[e.code]=false};
onblur=()=>{if(mode==='flight')pause()};
onpagehide=save;$('pause').onclick=pause;
for(const b of document.querySelectorAll('[data-k]')){
  b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);press(b.dataset.k)};
  b.onlostpointercapture=b.onpointercancel=b.onpointerup=()=>{keys[b.dataset.k]=false};
}
function step(dt){
  clock+=dt;
  if(assist)guide(dt);
  fly(dt);ai(dt);updateObjects(dt);
  if(profile.hp<=0){
    profile.cargo=0;profile.hp=spec.hp;profile.fuel=Math.max(30,profile.fuel);
    dock('被撃墜 ｜ 積荷を失い、救難艇で帰還しました');
  }else if(pos().length()<100)dock('入港完了');
  if(clock>saveAt){save();saveAt=clock+4}
}
function render(t){
  const home=mode==='title'||mode==='dock';
  port.visible=!home;port.rotation.z=t*.08;
  if(home){
    player.rotation.set(.31+.06*Math.cos(t),.62+.12*Math.sin(t*.6),.46);
    cam.position.set(0,8.6,w<h?29:15.8);cam.lookAt(0,0,0);
    cam.setViewOffset(w,h,-w*(w<h?0:.21),h*(w<h?-.25:.04),w,h);
  }else{
    const air=environment(pos()).air;
    cam.clearViewOffset();cam.position.copy(V(0,6.4+5*air,22).applyQuaternion(player.quaternion)).add(pos());
    cam.quaternion.copy(player.quaternion);cam.rotateX(-.04-.185*air);
  }
  atmosphere();renderer.render(scene,cam);
  ctx.clearRect(0,0,w,h);if(mode==='flight')drawHud();
}
document.addEventListener('visibilitychange',()=>{
  if(document.hidden&&mode==='flight')pause();
});
let last=performance.now();
function frame(now){
  let dt=clamp((now-last)/1000,0,.1);last=now;
  if(mode==='flight'||mode==='title'||(mode==='dock'&&port.visible)){
    while(dt>0&&mode==='flight'){const slice=Math.min(dt,1/90);step(slice);dt-=slice}
    render(now/1000);
  }
  requestAnimationFrame(frame);
}
title();requestAnimationFrame(frame);

