'use strict';
const $=id=>document.getElementById(id), T=THREE, V=(...a)=>new T.Vector3(...a);
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)), rad=Math.PI/180, rng=Math.random;
const menu=$('menu'), hud=$('hud'), ctx=hud.getContext('2d'), scene=new T.Scene(), cam=new T.PerspectiveCamera(65,1,1,520000);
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
  if($('preview'))drawPreview();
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
  out.speed*=4;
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
function fighter(load,tint){
  const [body,wing,tail,glass,gun,engine]=load,g=group(scene);
  const ivory=[0xe2edff,0x91a5c4,0x303c5e][body],dark=0x172541;
  tint??=[0xff5926,0xfdb03a,0x3af7ed][body];
  const bodies=[
    [[-8,.06,.05],[-2,1,.72],[2,1.48,1],[4,1,.55]],
    [[-6,.61,.29],[-3,1.53,.91],[1,2,1.12],[5,1.76,.91]],
    [[-10,.04,.04],[-1,.76,.55],[2,1.17,.78],[4,.6,.38]]
  ];
  mesh(g,loft('h'+body,bodies[body]),ivory);
  const canopy=mesh(g,loft('canopy',[[-4,.08,.06,.5],[-.6,.74,.56,1],[2,.58,.1,1]]),[0x12699c,0xffb142,0x2ef3bf][glass]);
  canopy.scale.set([1,1.4,.84][glass],[1,1.23,.88][glass],[1,.82,1.32][glass]);
  canopy.position.y=[.06,.27,-.08][body];
  if(glass===1)box(g,dark,0,1.57,-.3,2.12,.18,.17);
  if(glass===2){
    box(g,dark,0,1.45,1.25,.23,1,.23);
    mesh(g,sphere,0x35ffd2,V(0,1.98,1.25),V(1.48,.17,.75));
  }
  box(g,tint,0,1.06,2.58,.66,.19,2.1);
  const wings=[
    [[.64,3.55,.32],[6.1,1.24,.16],[8,.38,.09]],
    [[.64,2.18,.25],[4.3,1.22,.17],[7.1,.32,.065]],
    [[.65,3.2,.44],[6.9,2.1,.24],[9.6,1.5,.13]]
  ];
  const sweep=[-.46,.36,-.19][wing],span=wings[wing][2][0],wingZ=[0,1.5,.6][wing];
  g.userData.jets=[];
  for(const sign of [-1,1]){
    const side=group(g);side.scale.x=sign;
    const foil=group(side);foil.rotation.y=sweep;foil.position.z=wingZ;
    mesh(foil,loft('w'+wing,wings[wing],true),ivory);
    box(foil,tint,span*.73,0,0,.58,.44,[2.6,1.79,4.25][wing]);
    box(foil,dark,span,0,0,.29,.31,2.3);
    halo(foil,0x54fdff,span,0,1.13,1.45);
    if(wing===2)box(foil,tint,span,.42,.12,.25,1.2,2.6).rotation.z=-.35;
    if(body===1)box(side,dark,2.6,0,2.7,1.3,1.5,4.56);
    if(body===2)box(side,tint,1.23,.04,-4.1,2.83,.15,.92).rotation.y=-.54;
    const gunPod=group(foil);gunPod.position.x=span*.59;gunPod.rotation.y=-sweep;
    box(gunPod,dark,0,-.23,0,.73,.72,3.9);
    if(gun===1)box(gunPod,tint,0,.12,-2.71,.26,.23,5.43);
    for(let j=0;j<=gun;j++){
      const x=(j-gun/2)*.32;
      box(gunPod,gun===1?0x7287a3:tint,x,-.23,-2.62,.25,.27,[2,6.35,1.4][gun]);
      box(gunPod,0xffbd79,x,-.23,2,.24,.24,.24,false);
    }
    const dx=[1.66,2.03,1.59][engine];
    box(side,dark,dx,0,1.24,1.36,1.42,6.83);
    box(side,ivory,dx,.69,1.2,1.19,.28,5.6);
    box(side,tint,dx,.86,1.65,.48,.09,4.7);
    const stabilizer=group(side);stabilizer.position.set([1.75,2.4,1.91][tail],.64,2.9);
    stabilizer.rotation.z=-[.29,1.05,.09][tail];
    const length=[2.32,3.52,2.85][tail];
    box(stabilizer,tint,0,length*.5,.21,.25,length,1.57).rotation.x=.49;
    box(stabilizer,dark,0,length*.94,length*.22,.32,.27,1.52);
    if(tail===2)box(stabilizer,ivory,.69,2.53,.5,2.4,.19,1.46);
    const color=[0x31cfff,0x64ffd8,0xff954f][engine];
    for(const off of engine===1?[-.51,.51]:[0]){
      const width=engine===1?.43:engine===2?.88:.65;
      const z=engine===2?5.95:4.92;
      box(side,dark,dx+off,0,z-.96,width*2.17,width*1.98,1.99);
      box(side,ivory,dx+off,0,z-.45,width*2.24,width*2.03,.28);
      box(side,0xf4ffff,dx+off,0,z+.08,width*1.76,width*1.46,.15,false);
      const jet=mesh(side,sphere,color,V(dx+off,0,z+.17),V(width*.75,width*.61,2),false);
      g.userData.jets.push(jet);halo(side,color,dx+off,0,z+.48,width*8);
    }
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
sky.scale.setScalar(9);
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
  const cells=new Map(),cell=1050,hash=(x,y,z)=>x*10000+y*100+z;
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
  // Nearly uniform equal-area settlement seeds, plus a district under the approach route.
  p.sites=[];
  const count=Math.round(4*Math.PI*r*r/(3250*3250));
  function district(n,i){
    const east=V().crossVectors(n,up).normalize();
    const north=V().crossVectors(east,n);
    p.sites.push({origin:center.clone().addScaledVector(n,r),east,north,id:i});
  }
  const gate=center.clone().negate().normalize();
  for(let i=0;i<count;i++){
    const n=V().setFromSphericalCoords(1,Math.acos(1-2*(i+.5)/count),2.39996323*i);
    if(n.distanceTo(gate)*r>3400)district(n,i+1);
  }
  district(gate,0);
}
planet('AQUA',V(0,-40000,-62000),36000,14,1180,0x65baf6,[0x1252ac,0x258fc0,0x329f91,0x42628b,0xe3fcff]);
planet('EMBER',V(-108000,18000,-132000),28800,26,1880,0xff9466,[0xf74a1d,0x671b37,0xab4437,0xdb7349,0xffc578]);
planet('RIME',V(109000,37000,-154000),30400,6,1490,0x998afc,[0x323d91,0x5374c7,0x7a95de,0x99d6ff,0xf3faff]);

// Only keep districts near the camera. Reuse the same GPU buffers between updates.
// A far sky shell shades the local horizon continuously as the ship descends.
const horizon=new T.Mesh(new T.SphereGeometry(300000,32,20),new T.ShaderMaterial({
  side:T.BackSide,transparent:true,depthWrite:false,
  uniforms:{zenith:{value:new T.Color()},normalUp:{value:up.clone()},density:{value:0}},
  vertexShader:`
    varying vec3 viewRay;
    void main(){
      viewRay=position;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
  fragmentShader:`
    varying vec3 viewRay;
    uniform vec3 zenith,normalUp;
    uniform float density;
    float hash(vec3 q){
      q=fract(q*.1031);
      q+=dot(q,q.yzx+33.33);
      return fract((q.x+q.y)*q.z);
    }
    float noise3(vec3 p){
      vec3 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
      vec2 v=vec2(0.,1.);
      return mix(mix(mix(hash(i),hash(i+v.yxx),u.x),mix(hash(i+v.xyx),hash(i+v.yyx),u.x),u.y),
                 mix(mix(hash(i+v.xxy),hash(i+v.yxy),u.x),mix(hash(i+v.xyy),hash(i+v.yyy),u.x),u.y),u.z);
    }
    void main(){
      vec3 d=normalize(viewRay);
      float y=dot(d,normalUp);
      float mist=1.-smoothstep(-.13,.48,y);
      vec3 c=mix(zenith*.52,mix(zenith,vec3(1.),.55),mist);
      vec3 cloud=(d-normalUp*y)/(max(y,0.)+.16)*2.6;
      float n=noise3(cloud)*.65+noise3(cloud*2.9)*.25+noise3(cloud*7.7)*.1;
      c=mix(c,vec3(1.,.97,.95),.67*smoothstep(.49,.76,n)*smoothstep(-.04,.13,y));
      float sun=max(0.,dot(d,normalize(vec3(.63,.75,.36))));
      c+=vec3(1.,.85,.66)*(pow(sun,20.)*.31+pow(sun,540.)*.68+smoothstep(.9991,.9995,sun));
      gl_FragColor=vec4(c,density);
      #include <colorspace_fragment>
    }`
}));
horizon.renderOrder=-2;
scene.add(horizon);
// Repeating lit facade details in local coordinates follow the curved planet.
function windowsOn(material){
  material.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 facade; varying vec3 localNormal;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      facade=position*vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
      localNormal=normal;
    `);
    shader.fragmentShader='varying vec3 facade; varying vec3 localNormal;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      if(abs(localNormal.y)<.4){
        vec2 coord=vec2(facade.x+facade.z,facade.y)/vec2(11.,17.);
        vec2 pane=abs(fract(coord)-.5);
        float on=fract(sin(dot(floor(coord),vec2(7.12,21.32)))*1558.);
        float fade=1.-smoothstep(.48,1.45,length(fwidth(coord)));
        float glass=step(pane.x,.36)*step(pane.y,.19)*fade;
        diffuseColor.rgb*=1.-.44*glass;
        totalEmissiveRadiance+=mix(vec3(.02,.095,.21),vec3(.93,.78,.45),step(.69,on))*glass;
      }
    `);
  };
}
const town=group(scene),towerIndex=new Map(),cityAnchor=V(1e8,0,0);
const materialsCity=[0x374c68,0x9cb6c6,0x1d2b40,0x75edff,0xffac46,0xf54532];
const blocks=materialsCity.map((color,i)=>{
  const material=i<3?new T.MeshStandardMaterial({color}):new T.MeshBasicMaterial({color});
  if(i<3)windowsOn(material);
  const batch=new T.InstancedMesh(cube,material,14000);
  batch.frustumCulled=false;batch.count=0;town.add(batch);return batch;
});
const cellKey=(x,y,z)=>x*1000000+y*1000+z;
function nearbyBuilding(pt,r){
  const list=towerIndex.get(cellKey(Math.floor(pt.x/512),Math.floor(pt.y/512),Math.floor(pt.z/512)));
  if(!list)return;
  for(const b of list){
    const local=pt.clone().sub(b.pos).applyQuaternion(b.inverse);
    const {x,y,z}=local,half=b.half;
    const dx=half.x+r-Math.abs(x),dy=half.y+r-Math.abs(y),dz=half.z+r-Math.abs(z);
    if(Math.min(dx,dy,dz)<=0)continue;
    const normal=dx<=dy&&dx<=dz?V(Math.sign(x)||1,0,0):dy<dz?V(0,Math.sign(y)||1,0):V(0,0,Math.sign(z)||1);
    return normal.applyQuaternion(b.rotation);
  }
}
let districtCache=new Map();
function urbanize(pt){
  if(cityAnchor.distanceToSquared(pt)<850**2)return;
  cityAnchor.copy(pt);towerIndex.clear();blocks.forEach(m=>m.count=0);
  const {p,alt}=environment(pt);
  town.visible=alt<14000;
  if(!town.visible){districtCache.clear();return}
  const m=new T.Matrix4(),style=planets.indexOf(p);
  const nextCache=new Map();
  let entries;
  function put(...args){
    entries.push(args);
    emitBlock(...args);
  }
  function emitBlock(i,pos,q,size,solid=false){
    const batch=blocks[i];
    if(batch.count>=batch.instanceMatrix.count)return;
    batch.setMatrixAt(batch.count++,m.compose(pos,q,size));
    if(!solid||pos.distanceToSquared(pt)>7200**2)return;
    const half=size.clone().multiplyScalar(.5),b={pos,half,rotation:q,inverse:q.clone().invert()};
    const axes=new T.Matrix3().setFromMatrix4(new T.Matrix4().makeRotationFromQuaternion(q));
    axes.elements=axes.elements.map(Math.abs);
    const reach=half.clone().applyMatrix3(axes).addScalar(35);
    const lo=pos.clone().sub(reach).divideScalar(512).floor();
    const hi=pos.clone().add(reach).divideScalar(512).floor();
    for(let x=lo.x;x<=hi.x;x++)for(let y=lo.y;y<=hi.y;y++)for(let z=lo.z;z<=hi.z;z++){
      const k=cellKey(x,y,z);
      if(!towerIndex.has(k))towerIndex.set(k,[]);
      towerIndex.get(k).push(b);
    }
  }
  for(const site of p.sites){
    const {id,origin,east,north}=site;
    if(origin.distanceToSquared(pt)>12800**2)continue;
    entries=districtCache.get(site);
    if(entries){
      nextCache.set(site,entries);
      for(const args of entries)emitBlock(...args);
      continue;
    }
    entries=[];nextCache.set(site,entries);
    let state=7919+id*6517;
    const next=()=>{state=state*16807%2147483647;return state/2147483647};
    const light=[3,4,5][style],spread=id?3:5;
    for(let i=-spread;i<=spread;i++)for(let j=-spread;j<=spread;j++){
      if(i===0||j===0||next()<.24)continue;
      const n=origin.clone().addScaledVector(east,i*307).addScaledVector(north,j*301).sub(p.center).normalize();
      const center=p.center.clone().addScaledVector(n,p.r+p.surface(n));
      const rot=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(V(),north,n));
      const point=y=>center.clone().addScaledVector(n,y);
      const height=100+next()**2*[850,590,1150][style];
      const width=80+next()*95,depth=width*(.6+next()*.66);
      const shade=Math.floor(next()*3);
      put(2,point(-42),rot,V(width+55,97,depth+55),true);
      if(height>430&&j%2===1){
        const side=V(1,0,0).applyQuaternion(rot).multiplyScalar(width*.54);
        put(1,point(height*.17).add(side),rot,V(width*.45,height*.53,depth*.86),true);
        put(light,point(height*.42).add(side),rot,V(width*.46,6,depth*.87));
      }
      put(shade,point(height/2-42),rot,V(width,height+84,depth),true);
      put(2,point(height-10),rot,V(width+10,24,depth+10));
      for(let k=0;k<3;k++)put(light,point(height-30-k*21),rot,V(width+2,5,depth+2));
      if(style===1||height>625){
        put(1,point(height+55),rot,V(23,110,23),true);
        put(5,point(height+112),rot,V(28,12,28));
      }else put(1,point(height+13),rot,V(width*.67,29,depth*.65));
      if(Math.abs(i)===1&&j%2===0&&height>245){
        const cross=V(1,0,0).applyQuaternion(rot);
        const bridge=point(184).addScaledVector(cross,-i*158);
        put(2,bridge,rot,V(322,35,66),true);
        put(light,bridge,rot,V(323,7,68));
      }
    }
  }
  districtCache=nextCache;
  for(const b of blocks){b.instanceMatrix.needsUpdate=true}
}
const port=group(scene);port.scale.setScalar(8);
for(let i=0;i<32;i++){
  const pier=group(port);pier.rotation.z=i*Math.PI/16;
  const size=i%4===0?64:24;
  box(pier,0x485e83,0,110,0,12,21,size);
  for(const sign of [-1,1]){
    box(pier,0x7ccfff,0,110,sign*size/2,9,14,1,false);
    box(pier,0x184879,0,160,sign*19,9,69,2);
    box(pier,0xf6c475,0,194,sign*19,10,2,3,false);
  }
}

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
for(let i=0;i<155;i++){
  const pos=i<32?direction().multiplyScalar(2850+rand()*21300):V(rand()*275000-137500,rand()*105000-45000,-rand()*190000);
  if(i===0)pos.set(-440,240,-5180);
  if(i===1)pos.set(980,-220,-7480);
  if(planets.some(p=>pos.distanceTo(p.center)<p.r+1250)||(i>1&&Math.hypot(pos.x,pos.y)<1100))continue;
  const r=i===0?68:i===1?175:55+rand()**2*(i<32?225:490),junk=i%3===0;
  const m=mesh(rockGroup,junk?cube:rocks,junk?0x8394ab:0x796981,pos,V(r,r*(junk?.36:.86),r*.78));
  m.rotation.set(rand()*3,rand()*3,rand()*3);
  if(junk)box(m,0xff862f,0,0,0,.35,2.06,2.06);
  const hp=junk?12:85+Math.round(r*.25);
  const rock={pos,r,junk,hp,max:hp,instances:[]};
  m.traverse(piece=>piece.userData.rock=rock);
  solids.push(rock);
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
  list.forEach((m,i)=>{
    batch.setMatrixAt(i,m.matrixWorld);
    m.userData.rock.instances.push({batch,i});
  });
  scene.add(batch);
}
scene.remove(rockGroup);rockGroup.clear();batches.clear();
function environment(pos){
  let p,alt=Infinity;
  for(const b of planets){
    const d=pos.distanceTo(b.center)-b.r;
    if(d<alt){alt=d;p=b}
  }
  const n=pos.clone().sub(p.center).normalize(),air=1-T.MathUtils.smoothstep(alt,950,7200);
  return {p,n,alt,clearance:alt-(alt<2400?p.surface(n):relief(p,n)),air,gravity:p.g*air};
}
function atmosphere(){
  const {air,p,n}=environment(cam.position);
  horizon.visible=air>.001;
  horizon.position.copy(cam.position);
  horizon.material.uniforms.density.value=air;
  horizon.material.uniforms.zenith.value.copy(p.air);
  horizon.material.uniforms.normalUp.value.copy(n);
  scene.background.copy(base).lerp(p.air,air);scene.fog.color.copy(scene.background).lerp(new T.Color(0xfffaf2),.52*air);scene.fog.density=.000163*air;
  sky.position.copy(cam.position);sky.visible=air<.999;stardust.material.opacity=1-air;
  for(const c of [0x162052,0x381746,0x87caff])sprites[c].opacity=1-air;
  for(const b of planets)b.atm.material.uniforms.strength.value=1-air;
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
  shake=1;profile.hp=Math.max(0,profile.hp-d);hitAt=clock;tone(135,24,.36,.17);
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
    case '急制動':speed=throttle=0;fall.setScalar(0);velocity.setScalar(0);break;
    case '貫通弾':shoot(player,spec,true);break;
    case '衝撃波':for(const e of enemies)if(e.obj.position.distanceTo(pos())<450)strike(e,90);break;
    case '広域回収':effect[k]=clock+1;break;
  }
}
function damageRock(rock,amount){
  rock.hp-=amount;
  if(rock.hp>0){tone(175,66,.12);return}
  const hidden=new T.Matrix4().makeScale(0,0,0);
  for(const {batch,i} of rock.instances){
    batch.setMatrixAt(i,hidden);batch.instanceMatrix.needsUpdate=true;
  }
  solids.splice(solids.indexOf(rock),1);
  for(let i=0;i<19;i++){
    const dir=direction(),r=rock.r;
    const m=mesh(scene,rock.junk?cube:rocks,i%3?0x9d827c:0xff9e48,rock.pos.clone().addScaledVector(dir,.49*r),V().setScalar(r*(.045+.10*rng())),i%3!==0);
    sparks.push({m,vel:dir.multiplyScalar(2*r+150),life:.35+rng()*.85});
  }
  tone(rock.junk?218:105,26,.53,.19);
  message(rock.junk?'宇宙ゴミを破壊':'岩石を破砕');
}
function rockAt(point,radius){
  for(const s of solids){
    if(Math.abs(point.x-s.pos.x)>s.r+radius)continue;
    if(point.distanceToSquared(s.pos)<(s.r+radius)**2)return s;
  }
}
function obstacle(point,radius){
  const wall=nearbyBuilding(point,radius);
  if(wall)return wall;
  const rock=rockAt(point,radius);
  if(rock)return point.clone().sub(rock.pos).normalize();
}
const velocity=V(),angular=V(),chase=new T.Quaternion();
let cruise=0,bank=0,shake=0,zoom=0;
// History points in world space give each wing tip its own curved vapor trail.
const ribbons=[-1,1].map(sign=>{
  const g=new T.BufferGeometry(),coords=new Float32Array(36*3);
  g.setAttribute('position',new T.BufferAttribute(coords,3));
  const line=new T.Line(g,new T.LineBasicMaterial({color:0xe0faff,transparent:true,opacity:.5,depthWrite:false}));
  line.frustumCulled=false;line.visible=false;scene.add(line);
  return {sign,line,coords};
});
let trailTick=0;
function addTrail(air,dt){
  trailTick+=dt;
  const opacity=clamp(speed/650)*clamp(angular.length()/90+.15)*(.16+air*.49);
  for(const {line,sign,coords} of ribbons){
    line.visible=opacity>.035;
    line.material.opacity=opacity;
    if(trailTick>=1/120){
      coords.copyWithin(3,0,coords.length-3);
      const wing=profile.load[1];
      const tip=V(sign*[7.2,6.7,9.4][wing],0,[4.5,.15,3.4][wing]);
      tip.applyQuaternion(player.quaternion).add(pos()).toArray(coords);
      line.geometry.attributes.position.needsUpdate=true;
      line.geometry.setDrawRange(0,Math.min(36,Math.floor((clock-launchAt)*120)+1));
    }
  }
  if(trailTick>=1/120)trailTick=0;
}
let launchAt=0;
function clearMotion(){
  launchAt=clock;
  for(const r of ribbons)r.coords.fill(0);
  velocity.setScalar(0);angular.setScalar(0);chase.copy(player.quaternion);
  bank=shake=zoom=cruise=0;
}
function fly(dt){
  const key=k=>+!!keys[k],a=(key('KeyS')-key('KeyW')),b=key('KeyA')-key('KeyD'),c=key('KeyQ')-key('KeyE');
  const env=environment(pos());
  urbanize(pos());
  const damp=T.MathUtils.damp;
  // Body rates ramp into a turn and gently settle after key release.
  angular.lerp(V(a*spec.pitch,b*spec.yaw,c*spec.roll),1-Math.exp(-dt*(assist?22:10)));
  player.rotateX(angular.x*rad*dt);player.rotateY(angular.y*rad*dt);player.rotateZ(angular.z*rad*dt);
  player.quaternion.normalize();
  bank=damp(bank,angular.y*rad*.29,5.6,dt);
  throttle=clamp(throttle+(key('ArrowUp')-key('ArrowDown'))*.73*dt);
  const boost=effect['加速']>clock;
  if(profile.fuel<=0){throttle=0;assist=false}
  profile.fuel=Math.max(0,profile.fuel-dt*throttle*(.21+.45*throttle)*(boost?1.65:1));
  const straight=1-T.MathUtils.smoothstep(angular.length(),3,40);
  const drive=T.MathUtils.smoothstep(throttle,.86,1)*straight*T.MathUtils.smoothstep(env.alt,4400,12000);
  cruise=damp(cruise,drive,drive>cruise?.72:2.7,dt);
  const target=spec.speed*throttle*(1+cruise*2.35)*(boost?1.55:1);
  const nose=facing(),axial=velocity.dot(nose);
  // Retain world-space momentum independently of nose orientation.
  const response=assist?2.4:target>axial?1.32:key('ArrowDown')?1.22:.54+.6*env.air;
  const next=damp(axial,target,response,dt);
  velocity.addScaledVector(nose,-axial).multiplyScalar(Math.exp(-dt*(assist?4.3:2.1+1.15*env.air)));
  velocity.addScaledVector(nose,next);
  fall.addScaledVector(env.n,-env.gravity*dt).multiplyScalar(Math.exp(-(.26+throttle*.66)*dt));
  const old=pos().clone();
  pos().addScaledVector(velocity,dt).addScaledVector(fall,dt);
  speed=velocity.length();
  const ground=environment(pos()),normal=obstacle(pos(),8);
  if(ground.clearance<16||normal){
    const n=normal||ground.n;
    if(normal)pos().copy(old).addScaledVector(n,9);
    else pos().addScaledVector(n,19-ground.clearance);
    hurt(7+Math.round(Math.min(speed,1600)*.026));
    velocity.reflect(n).multiplyScalar(.31);speed=velocity.length();fall.copy(n).multiplyScalar(47);
    message(normal?'障害物に接触':'地表に接触 ｜ 機首を上げてください');
  }
  for(const j of player.userData.jets)j.scale.z=(.35+throttle*2.8+cruise*1.5)*(boost?1.65:1)*(1+rng()*.13);
  chase.slerp(player.quaternion,1-Math.exp(-dt*10.5));
  zoom=damp(zoom,clamp(speed/spec.speed,0,1.5),3,dt);
  shake=damp(shake,0,8,dt);
  addTrail(env.air,dt);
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
  const center=pos().clone().addScaledVector(axis,hostile?5550:4750).addScaledVector(right,hostile?0:2850);
  const team={hostile,detected:false,dir:axis.clone().negate(),anchor:center,planet:air>.2?p:null,expires:clock+75};
  for(let i=-1;i<=1;i++){
    const load=parts.map(()=>Math.floor(rng()*3)),s=stats(load),obj=fighter(load,hostile?0xff304b:0xf7b432);
    obj.scale.setScalar(2.6);
    const offset=right.clone().multiplyScalar(i*325).addScaledVector(axis,Math.abs(i)*225);
    obj.position.copy(center).add(offset);
    if(team.planet){
      obj.position.sub(p.center).setLength(p.r+Math.max(p.surface(obj.position.clone().sub(p.center).normalize())+370,clamp(alt,520,1700))).add(p.center);
      offset.copy(obj.position).sub(center);
    }
    obj.quaternion.setFromUnitVectors(forward,team.dir);
    enemies.push({obj,team,offset,s,hp:s.hp,fire:clock+3,phase:rng()*6,vel:V()});
  }
}

function ai(dt){
  // One formation per encounter. Re-roll the delay even when local airspace is full.
  if(clock>=waveAt){
    const present=faction=>enemies.some(e=>e.team.hostile===faction);
    if(enemies.length<6){
      const hostile=present(false)||(!present(true)&&rng()<.72);
      if(!present(hostile)){
        spawn(hostile);
        message(hostile?'敵対編隊を探知':'中立編隊が付近を航行中');
      }
    }
    waveAt=clock+36+36*rng();
  }
  for(const team of new Set(enemies.map(e=>e.team)))team.anchor.addScaledVector(team.dir,223*dt);
  for(const e of enemies){
    const {obj,s,team}=e,delta=pos().clone().sub(obj.position),dist=delta.length(),dir=delta.normalize();
    const ground=environment(obj.position);
    if(team.hostile&&dist<4720)team.detected=true;
    const hunt=team.detected;
    const aim=hunt?dir.clone():team.anchor.clone().add(e.offset).sub(obj.position).normalize();
    if(hunt&&dist<1050)aim.addScaledVector(V(Math.cos(e.phase),Math.sin(e.phase),.25),1.45).normalize();
    const ahead=obj.position.clone().addScaledVector(aim,210);
    const lift=ground.clearance<290||nearbyBuilding(ahead,42);
    if(lift)aim.addScaledVector(ground.n,2).normalize();
    const rot=new T.Quaternion().setFromUnitVectors(forward,aim);
    obj.quaternion.rotateTowards(rot,dt*(s.yaw+s.pitch)*rad*.65);
    const heading=forward.clone().applyQuaternion(obj.quaternion);
    e.vel.copy(heading).multiplyScalar(hunt?s.speed*(dist>1800?.63:.32):223);
    obj.position.addScaledVector(e.vel,dt);
    if(ground.clearance<55)obj.position.addScaledVector(ground.n,56-ground.clearance);
    const collision=obstacle(obj.position,10);
    if(collision){
      obj.position.addScaledVector(collision,dt*980);
      obj.quaternion.setFromUnitVectors(forward,collision);
    }
    if(hunt&&dist<2850&&heading.dot(dir)>.86&&clock>e.fire){
      shoot(obj,s,false,dir);e.fire=clock+1.25+s.interval*2+rng()*.8;
    }
    if(dist<18)hurt(12);
    if(dist>14500||(!hunt&&clock>team.expires))e.depart=true;
  }
}
function shoot(obj,s,pierce=false,dir=null){
  const mine=obj===player,origin=obj.position.clone(),v=mine?4650:2160;
  let aim=dir||facing();
  if(mine){
    let best=.982,target;
    for(const e of enemies){
      const diff=e.obj.position.clone().sub(origin),score=diff.clone().normalize().dot(aim);
      if(score>best&&diff.length()<4150&&e.hp>0){best=score;target=e}
    }
    for(const rock of solids){
      const d=rock.pos.clone().sub(origin),range=d.length();
      if(range>5350)continue;
      const score=d.normalize().dot(facing());
      if(score>Math.max(.994,best)){best=score;target=null;aim=d}
    }
    if(target){
      const d=target.obj.position.clone().sub(origin);
      aim=d.addScaledVector(target.vel,d.length()/v).normalize();
    }
    tone(s.damage*6+420,72,.14);
  }else aim=aim.clone().addScaledVector(facing(),speed/v*.69).normalize();
  for(const angle of (s.gun==='スプレー'&&!pierce?[-.042,0,.042]:[0])){
    const d=aim.clone().applyAxisAngle(up,angle);
    const m=mesh(scene,cube,mine?(pierce?0xffbf42:0x54faff):0xff435e,origin,V(pierce?4:1.35,1.35,44),false);
    m.quaternion.setFromUnitVectors(forward,d);halo(m,mine?0x34cfff:0xff4828,0,0,0,.8);
    shots.push({m,mine,d,v,pierce,hit:new Set(),life:mine?1.17:1.65,damage:pierce?160:mine?s.damage:Math.ceil(s.damage*.29)});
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
    if(environment(pt).clearance<0||nearbyBuilding(pt,1)){s.life=0;continue}
    const rock=rockAt(pt,1);
    if(rock){
      if(s.mine)damageRock(rock,s.damage);
      s.life=0;continue;
    }
    if(s.mine){
      for(const e of enemies)if(!s.hit.has(e)&&e.hp>0&&pt.distanceTo(e.obj.position)<46){
        strike(e,s.damage);s.hit.add(e);if(!s.pierce){s.life=0;break}
      }
    }else if(pt.distanceTo(pos())<23){hurt(s.damage);s.life=0}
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
  const turnRate=Math.min(spec.pitch,spec.yaw);
  const lead=clamp((spec.speed/turnRate-16.3)*21,0,490);
  if(target.r&&dist<4000&&dist<Math.max(1080,target.surface(delta.clone().normalize().negate())+1090)+lead){
    const normal=delta.clone().negate().normalize();
    const heading=forward.clone().projectOnPlane(normal);
    if(heading.lengthSq()<.01)heading.copy(up).projectOnPlane(normal);
    heading.normalize().addScaledVector(normal,target.g/192).normalize();
    const basis=new T.Matrix4().lookAt(V(),heading,normal);
    const turn=new T.Quaternion().setFromRotationMatrix(basis);
    throttle=.37;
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
    if(along>0&&along<dist&&from.clone().addScaledVector(aim,-along).length()<p.r+2100){
      let tangent=aim.clone().projectOnPlane(from).normalize();
      if(tangent.length()<.1)tangent=V(1,0,0).projectOnPlane(from).normalize();
      aim=tangent.addScaledVector(from.normalize(),-.27).normalize();
    }
  }
  for(const s of solids)if(s.r){
    const d=s.pos.clone().sub(pos()),t=d.dot(aim);
    if(t>0&&t<1950&&d.addScaledVector(aim,-t).length()<s.r+145){aim.addScaledVector(d.normalize(),-.84).normalize();break}
  }
  const q=new T.Quaternion().setFromUnitVectors(facing(),aim).multiply(player.quaternion);
  player.quaternion.rotateTowards(q,dt*rad*Math.min(spec.pitch,spec.yaw));
  throttle=facing().dot(aim)>.88?clamp(dist/4800,.36,1):0;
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
function drawThrottle(x,y,mini,touch){
  const length=mini?152:224,top=y-11,left=x-length/2;
  ctx.fillStyle='#041429c9';ctx.fillRect(left-12,top-25,length+24,71);
  const hot=effect['加速']>clock;
  for(let i=0;i<24;i++){
    const filled=clamp(throttle*24-i);
    const size=length/24-2;
    ctx.fillStyle='#314b65';ctx.fillRect(left+i*length/24,top,size,10);
    ctx.fillStyle=hot?amber:i>20?'#fff2b3':cyan;
    ctx.fillRect(left+i*length/24,top,size*filled,10);
  }
  ctx.fillStyle='white';ctx.fillRect(left+length*throttle-1,top-3,2,16);
  label(Math.round(speed)+' m/s',left,top-8,'white',mini?12:16);
  label((hot?'BOOST':cruise>.55?'CRUISE':'THR')+' '+Math.round(throttle*100)+'%',left+length,top-8,hot?amber:cyan,mini?11:14,'right');
}
const streaks=Array.from({length:120},()=>[rand()*Math.PI*2,rand(),rand()]);
let travel=0;
function slipstream(){
  const intensity=clamp(speed/spec.speed,0,1.6);
  if(intensity<.12)return;
  const vanishing=pos().clone().addScaledVector(velocity,10).project(cam);
  const x=w*clamp((1+vanishing.x)*.5,.16,.84),y=h*clamp((1-vanishing.y)*.5,.2,.8);
  ctx.save();ctx.lineWidth=1;ctx.strokeStyle='#d5f4ff';
  for(const [a,seed,weight] of streaks){
    const age=(seed+travel*(weight+.73))%1;
    const d=h*(.24+age*age*.92),len=age*age*intensity*(.018+weight*.06);
    const dx=Math.cos(a)*d,dy=Math.sin(a)*d;
    ctx.globalAlpha=intensity*age*.33;
    ctx.beginPath();ctx.moveTo(x+dx,y+dy);ctx.lineTo(x+dx*(1+len),y+dy*(1+len));ctx.stroke();
  }
  ctx.restore();
}
function drawHud(){
  slipstream();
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
  for(const rock of solids){
    const delta=rock.pos.clone().sub(pos()),distance=delta.length();
    if(distance<5400&&delta.normalize().dot(facing())>.955)
      marker(rock.pos,(rock.junk?'DEBRIS ':'ROCK ')+Math.ceil(rock.hp/rock.max*100)+'%',rock.junk?green:'#ffe6bb',clamp(h*rock.r/distance*.7,6,45));
  }
  for(const e of enemies){
    const dist=pos().distanceTo(e.obj.position),hostile=e.team.hostile;
    marker(e.obj.position,dist<3100?Math.round(dist)+'m '+Math.ceil(e.hp/e.s.hp*100)+'%':'',hostile?red:amber,clamp(11500/dist,7,25),hostile&&e.team.detected);
  }
  for(const s of scraps)if(s.m.position.distanceTo(pos())<2300)marker(s.m.position,'',green,4);
  const aimPoint=pos().clone().addScaledVector(facing(),2200).project(cam);
  const x=w*(1+aimPoint.x)/2,y=h*(1-aimPoint.y)/2;
  if(speed>80){
    // The circled flight path marker shows drift relative to the gun sight.
    const path=pos().clone().addScaledVector(velocity,4).addScaledVector(fall,4).project(cam);
    const px=w*(1+path.x)/2,py=h*(1-path.y)/2;
    if(Math.hypot(px-x,py-y)>16&&path.z<1){
      ctx.save();ctx.strokeStyle=green;ctx.lineWidth=1.5;ctx.beginPath();
      ctx.arc(px,py,5,0,2*Math.PI);
      ctx.moveTo(px-13,py);ctx.lineTo(px-5,py);
      ctx.moveTo(px+5,py);ctx.lineTo(px+13,py);
      ctx.moveTo(px,py-5);ctx.lineTo(px,py-11);ctx.stroke();ctx.restore();
    }
  }
  if(env.air>.01){
    const vertical=env.n.clone().applyQuaternion(player.quaternion.clone().invert());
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
  const low=touch&&w<560?h-126:h-40,mid=w/2;
  drawThrottle(mid,low,mini,touch);
  label(profile.slots.map((k,i)=>(i?'② ':'① ')+k+(effect[k]>clock?' ON':cool[k]>clock?' '+Math.ceil(cool[k]-clock)+'s':' ✓')).join('   '),mid,low+21,'white',fs,'center');
  if(!touch&&!mini){
    label(spec.gun+'  [SPACE]',18,h-22,amber);
    label(w>970?'[N] 目的地  [G] 自動航行  [Esc] メニュー':'[N] 目的地  [G] 自動航行',w-18,h-22,'white',13,'right');
  }
  const warning=profile.fuel<=0?'燃料切れ ｜ メニューから救援要請':env.clearance<110?'低高度注意':clock<until?notice:'';
  if(warning)label(warning,mid,Math.max(101,h*.162),amber,fs,'center');
}
function screen(id,html){
  mode=id;engineSound();keys={};menu.hidden=id==='flight';$('flight').hidden=!menu.hidden;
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
let engineNoise,noiseFilter;
function startAudio(){
  try{
    audio??=new AudioContext();audio.resume();
    if(engineNoise)return;
    const samples=audio.createBuffer(1,audio.sampleRate*2,audio.sampleRate);
    const data=samples.getChannelData(0);
    for(let i=0;i<data.length;i++)data[i]=rng()*2-1;
    const source=audio.createBufferSource();source.buffer=samples;source.loop=true;
    noiseFilter=audio.createBiquadFilter();noiseFilter.type='lowpass';noiseFilter.Q.value=.86;
    engineNoise=audio.createGain();engineNoise.gain.value=0;
    source.connect(noiseFilter).connect(engineNoise).connect(audio.destination);source.start();
  }catch{}
}
function engineSound(){
  if(!engineNoise)return;
  const power=clamp(speed/spec.speed,0,1.7);
  const level=sound&&mode==='flight'?.045*power+.044*throttle:0;
  engineNoise.gain.setTargetAtTime(level,audio.currentTime,.08);
  noiseFilter.frequency.setTargetAtTime(95+throttle*220+power*152+cruise*192,audio.currentTime,.16);
}

function launch(){
  startAudio();tone(210,840,.45);
  player.position.set(0,0,-1950);player.rotation.set(0,0,0);clearMotion();
  speed=0;throttle=profile.fuel?.57:0;fall.setScalar(0);assist=false;nav=0;hitAt=-5;effect={};
  waveAt=clock+14+22*rng();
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
  <p>機体には慣性が働きます。緑の小さな丸は実際の進行方向です。減速は早めに。宇宙でスロットルを最大にして直進すると高速巡航に入ります。宇宙ゴミと岩石は主砲で破壊できます。出撃後10秒間は編隊が出現しません。</p>
  <p>赤の編隊は接近すると攻撃します。黄の編隊は攻撃すると全機が敵対します。照準を合わせて撃ち、緑の破片の116m以内を飛びましょう。</p>
  <p>惑星へは自動航行が便利です。到着後は機首を水平に戻し、重力に合わせて少し上向きに飛びます。宇宙へは上昇を続けます。コロニー NEXUS の中心から760m以内で入港します。</p>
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
  for(const r of ribbons)r.line.visible=false;
  player.position.set(0,0,0);category=0;choice=profile.load[0];hangar(info);
}
// Render the candidate separately; previewing a part never changes the equipped loadout.
const bayScene=new T.Scene(),bayCam=new T.PerspectiveCamera(37,2,.2,150);
bayScene.background=new T.Color(0x0a1932);
bayScene.add(sun.clone(),new T.HemisphereLight(0xefffff,0xccdfff,1.85));
const deck=new T.GridHelper(78,33,0x2a7d9d,0x143651);deck.position.y=-4;bayScene.add(deck);
let preview,azimuth=.68,elevation=.72;
function inspectShip(load){
  if(preview)bayScene.remove(preview);
  preview=fighter(load);bayScene.add(preview);
  const canvas=$('preview');
  let drag;
  canvas.onpointerdown=e=>{drag=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId)};
  canvas.onpointermove=e=>{
    if(!drag)return;
    azimuth+=(drag[0]-e.clientX)*.012;
    elevation=clamp(elevation+(e.clientY-drag[1])*.01,-.2,1.5);
    drag=[e.clientX,e.clientY];drawPreview();
  };
  canvas.onlostpointercapture=()=>drag=null;
  drawPreview();
}
function drawPreview(){
  const canvas=$('preview');if(!canvas||!preview)return;
  const rect=canvas.getBoundingClientRect(),d=renderer.getPixelRatio();
  const sx=Math.min(rect.width,w),sy=Math.min(rect.height,h);
  if(!sx||!sy)return;
  canvas.width=Math.round(sx*d);canvas.height=Math.round(sy*d);
  bayCam.aspect=sx/sy;bayCam.updateProjectionMatrix();
  bayCam.position.setFromSphericalCoords(31,Math.PI/2-elevation,azimuth);
  bayCam.lookAt(0,0,0);
  renderer.setViewport(0,0,sx,sy);renderer.setScissor(0,0,sx,sy);renderer.setScissorTest(true);
  renderer.render(bayScene,bayCam);
  canvas.getContext('2d').drawImage(renderer.domElement,0,renderer.domElement.height-canvas.height,canvas.width,canvas.height,0,0,canvas.width,canvas.height);
  renderer.setScissorTest(false);renderer.setViewport(0,0,w,h);
  renderer.clear();
}
function hangar(info=''){
  save();
  const load=profile.load.slice();load[category]=choice;
  const candidate=stats(load),cost=[110,75,60,90,120,100][category],changed=choice!==profile.load[category];
  const need=Math.ceil(spec.fuel-profile.fuel),small=Math.min(20,need,profile.credits),repair=spec.hp-profile.hp;
  const metrics={hp:'耐久',speed:'速度 m/s',fuel:'タンク',hold:'容量',pitch:'ピッチ °/s',roll:'ロール °/s',yaw:'ヨー °/s',gun:'主砲'};
  const scroll=mode==='dock'?menu.scrollTop:0;
  screen('dock',`<style>
  #menu:has(#preview){padding:3vh 3vw;background:radial-gradient(ellipse at center,#152a4c,#03091c)}
  #preview{position:static;display:block;width:100%;height:clamp(155px,26vh,270px);cursor:grab;touch-action:none;border-radius:8px}
  #bay{position:relative;margin-top:14px}
  #bay small{position:absolute;left:12px;bottom:9px;pointer-events:none;letter-spacing:.06em}
  @media(min-width:1120px){
    #menu .panel{width:1100px;display:grid;grid-template-columns:39% 1fr;gap:0 20px}
    #menu .panel>*{grid-column:2}
    #menu .panel #bay{grid-column:1;grid-row:1/17;align-self:center}
    #preview{height:370px}
  }
  </style><section class="panel"><small>NEXUS　 /　 軌道コロニー</small>
  <h2>格納庫　<b>${profile.credits} CR</b></h2>
  <div class="row">積載 ${profile.cargo}/${spec.hold}　燃料 ${Math.floor(profile.fuel)}/${spec.fuel}　耐久 ${profile.hp}/${spec.hp}</div>
  <div class="row" style="margin-top:9px">
  <button id="sell" ${!profile.cargo?'disabled':''}>全売却 ＋${profile.cargo*20} CR</button>
  <button id="fuel" ${!small?'disabled':''}>給油 ＋${small} L / ${small} CR</button>
  <button id="full" ${!need||profile.credits<need?'disabled':''}>満タン ${need} CR</button>
  <button id="fix" ${!repair||profile.credits<repair?'disabled':''}>全修理 ${repair} CR</button></div>
  <div id="bay"><canvas id="preview"></canvas><small>${changed?'交換プレビュー':'装備中'}　/　ドラッグで回転</small></div>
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
  inspectShip(load);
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
  clock+=dt;travel+=dt*speed/790;
  if(assist)guide(dt);
  fly(dt);ai(dt);updateObjects(dt);
  if(profile.hp<=0){
    profile.cargo=0;profile.hp=spec.hp;profile.fuel=Math.max(30,profile.fuel);
    dock('被撃墜 ｜ 積荷を失い、救難艇で帰還しました');
  }else if(pos().length()<760)dock('入港完了');
  if(clock>saveAt){save();saveAt=clock+4}
}
function render(t){
  if(mode==='dock'){drawPreview();return}
  const home=mode==='title';
  town.visible=!home&&blocks.some(b=>b.count);
  cam.fov=home?65:59+17*zoom+4*cruise;cam.updateProjectionMatrix();
  port.visible=!home;port.rotation.z=t*.08;
  if(home){
    player.rotation.set(.31+.06*Math.cos(t),.62+.12*Math.sin(t*.6),.46);
    cam.position.set(0,8.6,w<h?32:18.1);cam.lookAt(0,0,0);
    cam.setViewOffset(w,h,-w*(w<h?0:.21),h*(w<h?-.25:.04),w,h);
  }else{
    const air=environment(pos()).air;
    cam.clearViewOffset();
    const kick=shake*.47+(effect['加速']>clock?.073:0);
    const offset=V(Math.sin(t*102)*kick,6.5+air*3.05+zoom+Math.cos(t*85)*kick,22.5+zoom*2.35);
    cam.position.copy(offset.applyQuaternion(chase)).add(pos());
    cam.quaternion.copy(chase);cam.rotateX(-.057-.125*air);
    cam.rotateZ(-bank+kick*.015*Math.sin(t*85));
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
  if(mode==='flight'||mode==='title'){
    while(dt>0&&mode==='flight'){const slice=Math.min(dt,1/120);step(slice);dt-=slice}
    if(mode==='flight')engineSound();
    render(now/1000);
  }
  requestAnimationFrame(frame);
}
title();requestAnimationFrame(frame);
