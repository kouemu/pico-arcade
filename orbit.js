'use strict';
const $=id=>document.getElementById(id), T=THREE, V=(...a)=>new T.Vector3(...a);
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)), rad=Math.PI/180, rng=Math.random;
const menu=$('menu'), hud=$('hud'), ctx=hud.getContext('2d'), scene=new T.Scene(), cam=new T.PerspectiveCamera(65,1,1,1400000);
let renderer;
try{renderer=new T.WebGLRenderer({canvas:$('world'),antialias:true})}
catch(e){menu.textContent='WebGL 2 を有効にして再読み込みしてください。';throw e}
let w,h;
function resize(){
  w=innerWidth;h=innerHeight;
  const d=Math.min(matchMedia('(any-pointer:coarse)').matches?1.2:1.6,devicePixelRatio,Math.sqrt(2400000/(w*h)));
  renderer.setPixelRatio(d);renderer.setSize(w,h,false);
  hud.width=w*d;hud.height=h*d;ctx.setTransform(d,0,0,d,0,0);
  cam.aspect=w/h;cam.updateProjectionMatrix();
  if($('preview'))drawPreview();
}
onresize=resize;resize();
const categories=['機体','主翼','尾翼','コックピット','主砲','エンジン'];
const parts=[
  [{name:'Swift',hp:95,hold:120,fuel:1080,speed:165},{name:'Atlas',hp:150,hold:225,fuel:1470,speed:120},{name:'Needle',hp:72,hold:80,fuel:870,speed:218},
   {name:'Manta',hp:127,hold:155,fuel:1308,speed:142},{name:'Gemini',hp:87,hold:100,fuel:1188,speed:202},{name:'Bison',hp:188,hold:300,fuel:1740,speed:102}],
  [{name:'Delta',hp:28,pitch:49,roll:118,speed:26},{name:'Scythe',hp:15,pitch:62,roll:158,speed:41},{name:'Fort',hp:54,pitch:34,roll:89,speed:10},
   {name:'Raptor',hp:23,pitch:68,roll:141,speed:24},{name:'Gull',hp:41,pitch:43,roll:108,speed:39},{name:'Dart',hp:12,pitch:45,roll:178,speed:54}],
  [{name:'Vector',hp:17,pitch:25,yaw:65},{name:'Twin',hp:11,pitch:34,yaw:86},{name:'Bastion',hp:37,pitch:18,yaw:52},
   {name:'尾翼なし',hp:0,pitch:16,yaw:46},{name:'Viper',hp:14,pitch:42,yaw:61},{name:'Crown',hp:27,pitch:21,yaw:95}],
  [{name:'Aegis',skill:'バリア'},{name:'Medic',skill:'応急修理'},{name:'Salvager',skill:'広域回収'},
   {name:'Oracle',skill:'照準拡張'},{name:'Warden',skill:'軽減装甲'},{name:'Pilot',skill:'旋回強化'}],
  [{name:'パルス',damage:21,interval:.135,skill:'連射'},{name:'レール',damage:88,interval:.58,skill:'貫通弾'},{name:'スプレー',damage:12,interval:.21,skill:'衝撃波'},
   {name:'ツイン',damage:17,interval:.195,skill:'高出力'},{name:'ブレイズ',damage:11,interval:.073,skill:'斉射'},{name:'ノヴァ',damage:118,interval:.84,skill:'防空パルス'}],
  [{name:'Ion',speed:74,skill:'加速'},{name:'Flux',speed:52,skill:'燃料再生'},{name:'Nova',speed:107,skill:'急制動'},
   {name:'Eco',speed:67,skill:'省燃費'},{name:'Vortex',speed:98,skill:'横滑り抑制'},{name:'Helios',speed:119,skill:'緊急上昇'}]
];
// Per-installation labor, indexed in the same order as the parts.
const fees=[
 [110,115,119,114,121,124],[75,78,81,80,83,85],[60,64,67,53,66,69],
 [90,94,87,96,99,93],[120,129,117,125,123,132],[100,96,107,98,104,111]
];
const skills={
  '照準拡張':[16,'7秒間、照準補助の範囲を拡大'],'軽減装甲':[16,'9秒間、被害を半減'],'旋回強化':[13,'6秒間、旋回速度を強化'],
  '高出力':[15,'6秒間、主砲の威力を1.6倍'],'斉射':[9,'前方へ7方向同時発射'],'防空パルス':[12,'敵弾を消去し3秒間無効化'],
  '省燃費':[20,'10秒間、燃料を消費しない'],'横滑り抑制':[12,'7秒間、慣性による横滑りを低減'],'緊急上昇':[9,'惑星上空または機体上方へ急上昇'],
  'バリア':[14,'5秒間ダメージ無効（正面衝突を除く）'],'応急修理':[20,'耐久を45回復'],'広域回収':[9,'半径800mの破片を回収'],
  '連射':[13,'5秒間発射間隔を半減'],'貫通弾':[8,'正面の機体を貫通する強化弾'],'衝撃波':[12,'周囲450mの機体に90ダメージ'],
  '加速':[10,'4秒間推力強化'],'燃料再生':[25,'燃料を150 L回復'],'急制動':[6,'即時停止・スロットル解除']
};
expandCatalog(parts,fees,skills);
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
let profile={load:[0,0,0,0,0,0],slots:['バリア','加速'],credits:700,cargo:0,hp:140,fuel:1080,fuelRevision:2,kills:0};
try{
  const p=!localStorage.getItem(saveKey+'.owner')&&JSON.parse(localStorage.getItem(saveKey));
  if(p?.load.length===6&&p.load.every((x,i)=>Number.isInteger(x)&&!!parts[i][x])&&p.slots.length===2&&p.slots.every(x=>stats(p.load).skills.includes(x))&&
    ['credits','cargo','hp','fuel','kills'].every(k=>Number.isFinite(p[k])&&p[k]>=0))profile=p;
}catch{}
let spec=stats(profile.load), saveOK=true;
function save(force=false){try{orbitSave.save(force===true)}catch{saveOK=false}}
// Preserve each existing tank’s fill ratio after the sixfold capacity increase.
if(profile.fuelRevision!==2){
  profile.fuel=Math.min(spec.fuel,profile.fuel*6);
  profile.fuelRevision=2;
}
const scrapPrice=2,litresPerCredit=6;
const fuelCost=litres=>Math.ceil(litres/litresPerCredit);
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
    const section=[[-.69,-1],[.69,-1],[1,-.47],[1,.38],[.66,1],[-.66,1],[-1,.38],[-1,-.47]];
    for(const [u,v] of section)
      vertices.push(...(axis?[z,y+b*v,-a*u]:[a*u,y+b*v,z]));
    if(i)for(let j=0;j<8;j++){
      const k=8*i+j,n=8*i+(j+1)%8;idx.push(k-8,n-8,k,n-8,n,k);
    }
  });
  const l=sections.length*8-8;
  for(let j=1;j<7;j++)idx.push(0,j+1,j,l,l+j,l+j+1);
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.setIndex(idx);
  const result=geo.toNonIndexed();result.computeVertexNormals();return shapes[key]=result;
}
// Shared paint shaders follow each surface, even on the swept and mirrored wings.
const finishes=new Map();
function finish(m,type){
  const key=type+m.material.color.getHexString();
  if(!finishes.has(key)){
    const glass=type==='glass',mat=m.material.clone();
    mat.metalness=glass?.62:.26;
    mat.roughness=glass?.18:.44;
    mat.onBeforeCompile=shader=>{
      shader.vertexShader='varying vec3 panel;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        panel=position;
      `);
      shader.fragmentShader='varying vec3 panel;\n'+shader.fragmentShader;
      if(!glass)shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        vec2 p=${type==='wing'?'panel.xz':'panel.zx'};
        vec2 q=vec2(p.x*.49,p.y*.73+.125*abs(p.x));
        q.x+=floor(q.y)*.24;
        vec2 cell=abs(fract(q)-.5);
        vec2 aa=clamp(fwidth(q),.001,.12);
        vec2 line=smoothstep(vec2(.481)-aa*.45,vec2(.492)+aa*.45,cell);
        float seam=max(line.x,line.y)*(1.-smoothstep(.055,.12,length(aa)));
        float shade=fract(sin(dot(floor(q),vec2(47.6,23.7)))*183.);
        diffuseColor.rgb*=(.81+.19*shade)*(1.-.56*seam);
        float rivet=length((cell-vec2(.432,.4))*vec2(1.,.68));
        diffuseColor.rgb*=.48+.52*smoothstep(.009,.025+aa.x*.24,rivet);
      `);
      shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
        float rim=pow(1.-max(0.,dot(normal,normalize(vViewPosition))),3.);
        ${glass?`
          vec3 reflected=reflect(-normalize(vViewPosition),normal);
          float skyBand=smoothstep(-.14,-.09,reflected.y);
          float sunBand=pow(max(0.,1.-abs(reflected.y-.42+panel.x*.21)),16.);
          vec3 tint=diffuseColor.rgb;
          outgoingLight=mix(tint*.18,tint*1.65+vec3(.04,.08,.14),skyBand)
                       +vec3(.35,.66,.89)*sunBand+vec3(.36,.72,.87)*rim;
        `:`outgoingLight+=vec3(.105,.22,.37)*rim;`}
        #include <opaque_fragment>
      `);
    };
    mat.customProgramCacheKey=()=>type;
    finishes.set(key,mat);
  }
  m.material=finishes.get(key);
  return m;
}
const nozzle=new T.CylinderGeometry(.94,1,1,16).rotateX(Math.PI/2);
const lip=new T.TorusGeometry(.91,.1,6,18);
const plume=new T.CylinderGeometry(.045,1,1,18,5,true).rotateX(Math.PI/2).translate(0,0,.5);
const plumeMaterials=new Map(),visualTime={value:0};
function exhaust(parent,color,x,z,width){
  if(!plumeMaterials.has(color))plumeMaterials.set(color,new T.ShaderMaterial({
    uniforms:{tint:{value:new T.Color(color)},time:visualTime},transparent:true,
    blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    vertexShader:`
      varying vec2 p;
      void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
    `,
    fragmentShader:`
      varying vec2 p;
      uniform vec3 tint;
      uniform float time;
      void main(){
        float v=p.y;
        float pulse=.83+.17*sin(31.*v-9.*time+sin(12.566*p.x));
        vec3 c=mix(vec3(.94,1.,1.),tint,smoothstep(.0,.4,v));
        gl_FragColor=vec4(c,pulse*pow(1.-v,1.25)*.87);
        #include <colorspace_fragment>
      }
    `
  }));
  const jet=new T.Mesh(plume,plumeMaterials.get(color));
  jet.position.set(x,0,z+.16);
  jet.scale.set(width*.77,width*.77,3);
  parent.add(jet);
  return jet;
}
function fighter(load,tint,paint){
  const [body,wing,tail,glass,gun,engine]=load,g=group(scene);
  const ivory=paint??[0xe2edff,0x91a5c4,0x303c5e,0x26344f,0xd0ddeb,0xc59044,0xf4efde,0x2c5362,0x5c668d,0xeee4cf,0x252e47,0x928b87][body],dark=0x172541;
  tint??=[0xff5926,0xfdb03a,0x3af7ed,0xe64f9a,0x2c72ef,0xffe597,0x23cfaa,0xffb53e,0xff4636,0x3aa5c5,0xbc88ff,0xf3c651][body];
  const bodies=[
    [[-8,.06,.05],[-2,1,.72],[2,1.48,1],[4,1,.55]],
    [[-6,.61,.29],[-3,1.53,.91],[1,2,1.12],[5,1.76,.91]],
    [[-10,.04,.04],[-1,.76,.55],[2,1.17,.78],[4,.6,.38]],
    [[-6,.62,.15],[-1,3.4,.83],[3,5.5,.58],[5,2.3,.25]],
    [[-4,.29,.17],[-1,.98,.78],[3,1.32,.49],[4,.46,.21]],
    [[-5,1.51,.64],[-3,2.7,1.34],[2,2.93,1.53],[5,2.6,1.23]],...hullProfiles
  ];
  finish(mesh(g,loft('h'+body,bodies[body]),ivory),'hull');
  const canopy=mesh(g,loft('canopy',[[-4,.08,.06,.5],[-.6,.74,.56,1],[2,.58,.1,1]]),[0x12699c,0xffb142,0x2ef3bf,0xe752d4,0x293858,0x70e9ff,0xff456f,0x629cdb,0x87ed62,0xff8141,0xbb8df6,0xc8ffff][glass]);
  finish(canopy,'glass');
  canopy.scale.set([1,1.4,.84,.84,1.5,.67,1.2,.96,.84,1.12,.86,1.34][glass],[1,1.23,.88,1.38,.99,.86,1.14,1.26,1.21,1.13,1.23,1.16][glass],[1,.82,1.32,.82,.79,1.45,1.05,.91,.84,1.27,1.16,.97][glass]);
  canopy.position.y=[.06,.27,-.08,.09,.05,.73,-.1,.56,.21,.29,-.03,.36][body];
  if(glass>=6)extraCanopy(g,glass,canopy.position.y,tint,dark);
  if(glass===3)mesh(g,sphere,0xdd5cff,V(0,canopy.position.y+1.8,-.33),V(.85,.72,.88));
  if(glass===4)for(let i=-1;i<=1;i++)box(g,tint,i*.5,canopy.position.y+1.55,-.33,.14,.15,1.24);
  if(glass===5)box(g,dark,0,canopy.position.y+1.19,1.8,.39,.47,2.7);
  if(glass===1)box(g,dark,0,1.57,-.3,2.12,.18,.17);
  if(glass===2){
    box(g,dark,0,1.45,1.25,.23,1,.23);
    mesh(g,sphere,0x35ffd2,V(0,1.98,1.25),V(1.48,.17,.75));
  }
  // Recessed dorsal spine with a painted access cover.
  const spine=[.95,1.13,.74,.66,.59,1.5,.56,1.18,.75,1.06,.61,1.22][body];
  box(g,dark,0,spine,2.63,.83,.22,2.5);
  box(g,tint,0,spine+.12,2.17,.62,.075,1.51);
  for(let j=0;j<3;j++)box(g,0x8199af,0,spine+.12,3.13+j*.25,.65,.055,.11);
  const wings=[
    [[.64,3.55,.32],[6.1,1.24,.16],[8,.38,.09]],
    [[.64,2.18,.25],[4.3,1.22,.17],[7.1,.32,.065]],
    [[.65,3.2,.44],[6.9,2.1,.24],[9.6,1.5,.13]],
    [[.62,4,.27],[4.72,2.65,.18],[9,.5,.09]],
    [[.71,2,.32],[5,1.94,.24,1.35],[8.45,.91,.08,.58]],
    [[.6,2.92,.28],[4.2,1.65,.13],[6.45,.2,.07]],...wingProfiles
  ];
  const sweep=sweepAngles[wing],span=wings[wing].at(-1)[0],wingZ=wingRoots[wing];
  g.userData.jets=[];
  for(const sign of [-1,1]){
    const side=group(g);side.scale.x=sign;
    // Wide flying body, split twin booms and a deep armored freighter.
    if(body===3){
      const chine=mesh(side,loft('manta',[[.15,2.85,.31],[4,1.85,.28],[6,.21,.08]],true),ivory);
      finish(chine,'wing');chine.rotation.y=-.78;chine.position.set(.6,.48,-.7);
      box(side,tint,2.37,.79,1.1,.37,.1,5.69).rotation.y=.66;
      for(let j=0;j<3;j++)box(side,dark,3.15,.63,2.55+j*.42,1.15,.1,.24);
    }
    if(body===4){
      const boom=mesh(side,loft('boom',[[-10,.08,.1],[-3,.73,.83],[3,.94,.86],[6,.73,.66]]),ivory);
      finish(boom,'hull');boom.position.set(2.95,.41,0);boom.rotation.y=.05;
      box(side,tint,2.98,1.27,.23,.53,.09,6.1).rotation.y=.05;
      for(let k=0;k<4;k++)box(side,dark,3.15,1.23,3.3+k*.43,.84,.12,.2);
      box(side,0x98caff,2.67,1.24,-1.92,.078,.12,1.73,false);
      box(side,dark,3.22,.38,6,1.4,1.21,.55);
      box(side,0x45eaff,3.22,.38,6.31,1.15,.72,.14,false);
      halo(side,0x4fe2ff,3.22,.38,6.6,3);
      box(side,tint,1.71,.07,-2.83,2.92,.41,1.24);
    }
    if(body===5){
      box(side,dark,3.24,.15,.83,1.63,2.91,7);
      for(let k=0;k<4;k++)box(side,ivory,3.4,.2,-1.8+k*1.71,1.9,3.02,1.5);
      box(side,tint,3.4,.2,4.44,1.68,.44,.12);
      box(side,dark,1.25,1.55,2.1,1.15,.48,3.5);
      for(let k=0;k<5;k++)box(side,tint,1.25,1.8,.95+k*.54,.89,.05,.14);
    }
    if(body>=6)airframeDetail(side,body,ivory,tint,dark);
    const foil=group(side);foil.rotation.y=sweep;foil.position.z=wingZ;
    finish(mesh(foil,loft('w'+wing,wings[wing],true),ivory),'wing');
    const bandY=wing===4?1.07:0,tipY=wing===4?.58:0;
    const stripeLength=[2.64,1.79,4.25,2.75,2.5,1.86,2.48,1.95,2.41,1.96,3.85,1.94][wing];
    const stripe=box(foil,tint,span*.73,bandY,0,.56,.45,stripeLength);
    if(wing===4)stripe.rotation.z=-.21;
    box(foil,dark,span*.73-.48,bandY+.06,0,.13,.43,stripeLength+.25);
    box(foil,dark,span,tipY,0,.31,.31,2.46);
    box(foil,ivory,span,tipY+.12,-.21,.26,.11,1.65);
    const navLight=sign===1?0x52ffcc:0xff394f;
    box(foil,navLight,span,tipY,1.18,.33,.23,.33,false);
    halo(foil,navLight,span,tipY,1.33,1.64);
    g.userData.tip=V(span,tipY,1.29).applyQuaternion(foil.quaternion).add(foil.position);
    if(wing===3)box(foil,tint,5.6,0,-1,.22,.41,1.95);
    if(wing===5)box(foil,dark,5.65,0,-1,.4,.42,3.58);
    if(wing===2)box(foil,tint,span,.42,.12,.25,1.2,2.6).rotation.z=-.35;
    if(wing>=6)extraFoil(side,foil,wing,span,ivory,tint,dark);
    if(body===1)box(side,dark,2.6,0,2.7,1.3,1.5,4.56);
    if(body===2)box(side,tint,1.23,.04,-4.1,2.83,.15,.92).rotation.y=-.54;
    const gunPod=group(foil);gunPod.position.x=span*.59;if(wing===4)gunPod.position.y=1.15;gunPod.rotation.y=-sweep;
    box(gunPod,dark,0,-.23,0,.73,.72,3.9);
    if(gun===1)box(gunPod,tint,0,.12,-2.71,.26,.23,5.43);
    const tubes=[1,2,3,2,4,1,1,2,1,5,3,2][gun];
    if(gun>=6){
      const c=shotStyle[parts[4][gun].name].color;
      box(gunPod,dark,0,-.08,-1.26,gun===9?1.59:1.05,.94,gun===8?6.5:3.84);
      box(gunPod,c,0,.44,-1.4,.31,.08,gun===8?5.96:3.39,false);
      if(gun===6||gun===8||gun===11)mesh(gunPod,lip,c,V(0,-.1,-3.11),V(.81,.81,2.01),false);
    }
    if(gun===5)box(gunPod,0xb580f9,0,0,-2.8,.89,.88,3.8);
    for(let j=0;j<tubes;j++){
      const x=(j-(tubes-1)*.5)*.32;
      box(gunPod,gun===1?0x7287a3:tint,x,-.23,-2.62,.25,.27,[2,6.35,1.4,3.5,2.21,5.84,4.22,3.63,6.41,1.54,3.17,4.96][gun]);
      box(gunPod,0xffbd79,x,-.23,2,.24,.24,.24,false);
    }
    const dx=[1.66,2.03,1.59,1.42,2.15,1.68,1.55,2.37,1.43,2.48,1.86,2.18][engine];
    box(side,dark,dx,0,1.24,1.36,1.42,6.83);
    box(side,ivory,dx,.69,1.2,1.19,.28,5.6);
    box(side,tint,dx,.86,1.22,.47,.09,3.72);
    box(side,0x415571,dx,.85,3.64,1.04,.09,1.06);
    for(let k=0;k<4;k++)box(side,dark,dx,.93,3.3+k*.22,.88,.1,.11).rotation.x=.22;
    box(side,0x7285a5,dx,-.13,-2.17,1.26,1.13,.17);
    box(side,0x091126,dx,-.14,-2.29,1.08,.82,.13);
    if(tail!==3){
      const stabilizer=group(side);stabilizer.position.set([1.75,2.4,1.91,0,2.08,1.51,1.8,1.52,2.49,1.77,2.32,2.59][tail],.64,2.9);
      stabilizer.rotation.z=-[.29,1.05,.09,0,.69,.03,.85,.08,.53,1.28,.21,.4][tail];
      const length=[2.32,3.52,2.85,0,3.75,2.39,2.86,3.87,1.71,3.62,2.36,3.71][tail];
      const fin=mesh(stabilizer,loft('fin'+tail,[[0,1.33,.16],[length*.57,.95,.125],[length,.55,.075]],true),tint);
      fin.rotation.z=Math.PI/2;
      fin.rotation.x=.48;fin.position.z=-.34;
      box(stabilizer,dark,0,length*.864,length*.45-.32,.23,.24,1.16);
      box(stabilizer,ivory,0,length*.68,length*.35-.32,.29,.14,1.29);
      if(tail>=6)extraTail(stabilizer,tail,length,tint,ivory,dark);
      if(tail===2)box(stabilizer,ivory,.69,2.53,.91,2.4,.19,1.46);
      if(tail===4)box(stabilizer,ivory,.23,2.9,1.2,.69,.31,2.75);
      if(tail===5)box(stabilizer,ivory,-.73,2.16,.73,1.65,.26,1.29);
    }
    const color=[0x31cfff,0x64ffd8,0xff954f,0xccff52,0xe167ff,0xff3c58,0xffec79,0xa0fae9,0xfa83ff,0x83b4ff,0x29ffa4,0xff7346][engine];
    for(const off of [1,6,10].includes(engine)?[-.51,.51]:[4,9].includes(engine)?[-.68,0,.68]:[0]){
      const width=[.65,.43,.88,.53,.33,.78,.49,.74,.85,.37,.47,.71][engine];
      const z=Math.max([5,7,9,11].includes(body)?5.75:4.91,[4.92,4.92,5.95,5.4,5.35,6.55,6.43,5.38,6.09,5.93,5.66,6.71][engine]);
      if(engine===5)box(side,tint,dx,0,z-1.25,1.91,1.85,.55);
      if(engine>=6){
        box(side,ivory,dx+off,0,z-1.69,width*2.34,width*2.46,1.98);
        box(side,color,dx+off,width*1.24,z-1.53,width*.92,.077,1.28,false);
      }
      const x=dx+off;
      mesh(side,nozzle,0x172335,V(x,0,z-1.06),V(width*1.18,width*1.18,2.1));
      mesh(side,nozzle,0x8495ad,V(x,0,z-.74),V(width*1.24,width*1.24,.23));
      mesh(side,lip,0x506584,V(x,0,z+.015),V(width,width,width));
      mesh(side,nozzle,color,V(x,0,z+.075),V(width*.83,width*.83,.12),false);
      mesh(side,nozzle,0xf5ffff,V(x,0,z+.15),V(width*.59,width*.59,.06),false);
      g.userData.jets.push(exhaust(side,color,x,z,width));
      halo(side,color,x,0,z+.52,width*7.4);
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
// A small, seamless noise tile shared by the sky, rock strata, water and ice.
// Baking the octaves once keeps the per-pixel work light on phones.
function detailTexture(){
  const dim=512,data=new Uint8Array(dim*dim*4);
  let state=659;
  const grid=new Float32Array(dim*dim);
  for(let i=0;i<grid.length;i++){state=state*16807%2147483647;grid[i]=state/2147483647}
  function sample(x,y,n){
    const i=x|0,j=y|0,a=i&(n-1),b=(i+1)&(n-1),c=(j&(n-1))*dim,d=((j+1)&(n-1))*dim;
    let u=x-i,v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v);
    return (grid[a+c]*(1-u)+grid[b+c]*u)*(1-v)+(grid[a+d]*(1-u)+grid[b+d]*u)*v;
  }
  for(let j=0;j<dim;j++)for(let i=0;i<dim;i++){
    const x=i/dim,y=j/dim,k=(j*dim+i)*4;
    let f=0,r=0,w=1,total=0;
    for(let n=8;n<=dim;n*=2){
      const a=sample(x*n,y*n,n);
      f+=w*a;r+=w*Math.abs(a*2-1);total+=w;w*=.59;
    }
    data[k]=255*f/total;data[k+1]=255*r/total;data[k+2]=255*sample(32*x,32*y,32);data[k+3]=255;
  }
  const map=new T.DataTexture(data,dim,dim);
  map.wrapS=map.wrapT=T.RepeatWrapping;map.magFilter=T.LinearFilter;
  map.minFilter=T.LinearMipmapLinearFilter;map.generateMipmaps=true;map.needsUpdate=true;
  return map;
}
const detail=detailTexture();
const sunDir=sun.position.clone().normalize();
const nebula=new T.Mesh(new T.SphereGeometry(51000,36,18),new T.ShaderMaterial({
  depthWrite:false,side:T.BackSide,
  uniforms:{grain:{value:detail},sunDir:{value:sunDir}},
  vertexShader:`
    varying vec3 ray;
    void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
  `,
  fragmentShader:`
    varying vec3 ray;
    uniform sampler2D grain;
    uniform vec3 sunDir;
    void main(){
      vec3 d=normalize(ray);
      vec2 xy=d.xy+vec2(.26,-.39)*d.z;
      vec3 dust=texture2D(grain,xy*.74).rgb;
      vec3 wisps=texture2D(grain,xy*2.5+.26*dust.rg).rgb;
      float lane=abs(d.y-.38*d.x+.14*d.z+.23*(dust.r-.5));
      float band=exp(-lane*(7.+dust.b*5.));
      float stars=pow(wisps.b,18.)*.035;
      float veil=smoothstep(.22,.84,dust.r*.55+wisps.r*.45);
      vec3 c=vec3(.0012,.0026,.012)+vec3(.004,.006,.021)*dust.r;
      c+=mix(vec3(.014,.089,.19),vec3(.18,.029,.24),smoothstep(.22,.74,dust.g))
          *band*(.2+veil*1.4)*(.25+wisps.g);
      c+=vec3(.2,.34,.54)*band*band*pow(veil,3.)+stars*band;
      float dotSun=max(0.,dot(d,sunDir));
      c+=vec3(1.,.8,.57)*(pow(dotSun,12.)*.065+pow(dotSun,255.)*.32+pow(dotSun,2800.)+step(.9997,dotSun));
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }
  `
}));
nebula.renderOrder=-5;sky.add(nebula);
sky.scale.setScalar(24);
const base=new T.Color(0x04091e);
scene.background=base.clone();scene.fog=new T.FogExp2(base,0);
const planets=[],solids=[],up=V(0,1,0),forward=V(0,0,-1);
// Each culture developed around different terrain. The same displaced triangles
// drive the visible surface, every foundation and the altitude/contact queries.
function relief(p,n){
  const {x,y,z}=n;
  const {sin,cos,abs,max}=Math,smooth=T.MathUtils.smoothstep;
  const u=p.r*n.dot(p.east),v=p.r*n.dot(p.forward);
  const approach=smooth(n.dot(p.entry),.62,.79)*(1-smooth(abs(v-8400),10900,16100));
  const continental=sin(7*x+5*y+sin(z*9))*cos(9*z-5*y+cos(x*5));
  const hills=sin(16*x-11*z+sin(12*y))*cos(13*y+9*z+cos(x*21));
  const erosion=sin(61*y+39*x+sin(26*z))*cos(58*z-21*y);
  if(p.id>=3)return frontierRelief(p,n,continental,hills,erosion,u,v);
  if(p.id===0){
    const shore=.43*continental+.32*hills+.11*erosion+.095*cos(28*z+21*x+12*y);
    const strait=approach*(1-smooth(abs(u-610*sin(v*.00077)),530,2390));
    return p.rough*max(0,shore+.015)*(1-strait);
  }
  if(p.id===1){
    const fissure=abs(sin(12*z+11*y+2.2*sin(7*x)+.33*hills));
    const river=abs(u+660*sin(v*.00047)-420*sin(v*.00088));
    const ridge=smooth(fissure,.12,.44);
    const floor=max(0,.14+.2*continental+.05*erosion);
    const cliffs=.47+.13*continental+.18*hills+.055*erosion;
    const mesa=floor+ridge*cliffs;
    const canyon=.035+.022*erosion+smooth(river,930,2140)*(.65+floor+.1*hills);
    return p.rough*(mesa*(1-approach)+canyon*approach);
  }
  const folds=1-abs(sin(x*22-y*19+2.4*continental+z*5));
  const ice=.08+.09*continental+.065*erosion;
  const alpine=.19+.24*hills+.59*folds*folds+.14*abs(erosion);
  const glacier=approach*(1-smooth(abs(u-1120*sin(v*.00054)),970,3080));
  return p.rough*max(0,ice+alpine*(1-glacier));
}
// An inexpensive, camera-local ground shadow atlas for the current district.
// A refresh follows city streaming, never the number of frames rendered.
const shadowSheet=document.createElement('canvas');
shadowSheet.width=shadowSheet.height=768;
const shade=shadowSheet.getContext('2d'),footprints=new T.CanvasTexture(shadowSheet);
const shadowUniforms={
  shadowSheet:{value:footprints},origin:{value:V()},east:{value:V()},north:{value:V()}
};
function prepareShadows(p,pt){
  const surface=pt.clone().sub(p.center).normalize();
  const east=shadowUniforms.east.value.crossVectors(surface,Math.abs(surface.y)>.98?forward:up).normalize();
  shadowUniforms.north.value.crossVectors(east,surface);
  shadowUniforms.origin.value.copy(surface).multiplyScalar(p.r);
  shade.setTransform(1,0,0,1,0,0);shade.clearRect(0,0,768,768);
  shade.setTransform(.048,0,0,-.048,384,384);
  shade.lineCap='round';shade.strokeStyle='rgba(0,0,0,.58)';
}
function castFootprint(p,pt,width,height){
  const east=shadowUniforms.east.value,north=shadowUniforms.north.value;
  const relative=pt.clone().sub(p.center).sub(shadowUniforms.origin.value);
  const x=relative.dot(east),y=relative.dot(north);
  if(Math.abs(x)>7700||Math.abs(y)>7700)return;
  const length=Math.min(height*.58,1860);
  shade.beginPath();shade.lineWidth=width*1.03;
  shade.moveTo(x,y);shade.lineTo(x-sunDir.dot(east)*length,y-sunDir.dot(north)*length);shade.stroke();
}
function terrainMaterial(p,palette){
  return new T.ShaderMaterial({
    fog:true,side:T.DoubleSide,
    uniforms:{
      ...T.UniformsUtils.clone(T.UniformsLib.fog),
      ...shadowUniforms,terrain:{value:detail},biome:{value:p.biome},time:visualTime,light:{value:sunDir},
      skyTint:{value:p.air},colors:{value:palette.map(c=>new T.Color(c))}
    },
    vertexShader:`
      #include <fog_pars_vertex>
      attribute float elevation;
      varying float h;
      varying vec3 point,face,eye;
      void main(){
        h=elevation;point=position;face=normal;
        eye=cameraPosition-(modelMatrix*vec4(position,1.)).xyz;
        vec4 mvPosition=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }
    `,
    fragmentShader:`
      #include <fog_pars_fragment>
      varying float h;
      varying vec3 point,face,eye;
      uniform float time;
      uniform int biome;
      uniform sampler2D terrain,shadowSheet;
      uniform vec3 east,north,origin;
      uniform vec3 skyTint,light,colors[5];
      vec3 reliefMap(vec3 q){
        return texture2D(terrain,q.xz+.39*q.y).rgb*.55
             + texture2D(terrain,q.yx+vec2(.28,-.74)*q.z).rgb*.45;
      }
      void main(){
        vec3 radial=normalize(point),v=normalize(eye);
        vec3 macro=reliefMap(point*.000103);
        vec3 grain=reliefMap(point*.0016+macro.g*.1);
        vec3 fine=reliefMap(point*.009);
        float orbit=smoothstep(6500.,26000.,length(eye));
        float e=h+(macro.r-.5)*.15+(grain.g-.4)*.06;
        float slope=1.-clamp(dot(face,radial),0.,1.);
        float noise=.56*grain.r+.44*fine.g;
        vec3 paint,emission=vec3(0.);
        float water=0.;
        if(biome==0){
          // Shallow lagoons, bands of foam, wooded slopes and exposed stone.
          float shelf=smoothstep(.2,.72,macro.r+.23*grain.g);
          vec3 sea=mix(colors[0],colors[1],shelf);
          vec3 wave=reliefMap(point*vec3(.0021,.003,.009)+time*.018);
          float glint=pow(max(0.,dot(normalize(radial+.11*(wave-.5)),normalize(light+v))),90.);
          float fresnel=pow(1.-clamp(dot(v,radial),0.,1.),4.);
          sea=sea*(.68+.74*wave.r)+vec3(.25,.48,.56)*fresnel*.42+glint*vec3(.94,.93,.77);
          water=1.-smoothstep(.001,.026,h+(grain.r-.5)*.018);
          float foam=(1.-smoothstep(.0,.007,abs(h-.013+.005*wave.b)))*(.52+.43*grain.b);
          vec3 coast=mix(colors[2],colors[3],smoothstep(.033,.071,e));
          coast=mix(coast,colors[4],smoothstep(.16,.56,e+2.*slope));
          paint=mix(coast*(.62+noise),sea,water)+vec3(.58,.85,.84)*foam;
        }else if(biome==1){
          // Oxidized strata and molten seams on the floor of the rift.
          float strata=sin(297.*h+6.*grain.r+1.55*fine.b);
          float lava=(1.-smoothstep(.019,.084,h+.14*(macro.g-.35)+.13*(grain.r-.46)));
          float heat=pow(1.-smoothstep(0.,.19,grain.g),2.)*(1.-smoothstep(.04,.16,h));
          paint=mix(colors[1],colors[2],smoothstep(.015,.39,e));
          paint=mix(paint,colors[3],smoothstep(.19,.74,e+.21*strata));
          paint=mix(paint,colors[4],smoothstep(.68,.95,e-slope));
          paint*=.48+.95*noise+.12*strata;
          emission=colors[0]*(lava+heat)*(.64+.63*grain.b+.07*sin(time*1.7+macro.b*19.));
          emission+=vec3(1.,.51,.019)*pow(lava*grain.b,3.);
        }else if(biome==3){
          // Garden valleys with bare rock on steep slopes.
          float crown=smoothstep(.18,.7,grain.r+.18*fine.b);
          paint=mix(colors[0],colors[1],smoothstep(.045,.2,e));
          paint=mix(paint,mix(colors[2],colors[3],crown),smoothstep(.05,.48,e));
          paint=mix(paint,colors[4],smoothstep(.58,.91,e+slope));
          paint*=.62+noise*.85;
        }else if(biome==4){
          float wind=sin(143.*h+4.5*macro.r+.017*point.z+.4*grain.r);
          float ripple=sin(.81*point.x+.115*point.y+12.*grain.r);
          paint=mix(colors[0],colors[1],smoothstep(-.06,.22,e));
          paint=mix(paint,colors[2],smoothstep(.06,.42,e+.05*wind));
          paint=mix(paint,colors[3],smoothstep(.34,.8,e+.05*wind));
          paint=mix(paint,colors[4],smoothstep(.67,.86,e));
          paint*=.71+noise*.51+.06*wind+.04*ripple*(1.-orbit);
        }else if(biome==5){
          float stria=pow(.5+.5*sin(185.*h+macro.b*8.+grain.b*3.),8.);
          paint=mix(colors[0],colors[1],smoothstep(.0,.25,e));
          paint=mix(paint,colors[2],smoothstep(.15,.45,e));
          paint=mix(paint,mix(colors[3],colors[4],noise),smoothstep(.31,.81,e+.2*slope));
          emission=colors[2]*stria*.38;
        }else if(biome==6){
          float seam=1.-smoothstep(.0,.023,abs(h-.363-.023*grain.g));
          paint=mix(colors[0],colors[1],smoothstep(.0,.19,e));
          paint=mix(paint,colors[2],smoothstep(.15,.42,e));
          paint=mix(paint,mix(colors[3],colors[4],noise),smoothstep(.42,.9,e-.26*slope));
          paint*=.6+.8*noise;
          emission=vec3(.08,.82,.91)*seam*(.52+.31*noise);
        }else{
          // Fractured blue ice, dark glacial crevasses and windblown snow.
          float crack=1.-smoothstep(.04,.18,grain.g+macro.g*.23);
          vec3 ice=mix(colors[0],colors[1],smoothstep(-.07,.19,e));
          ice=mix(ice,colors[2],smoothstep(.13,.34,e));
          float snow=smoothstep(.09,.24,e+.16*grain.g-1.6*slope);
          paint=mix(ice,mix(colors[3],colors[4],grain.b),snow);
          paint*=(.75+noise*.59)*(1.-.62*crack);
          emission=vec3(.02,.23,.41)*crack;
        }
        vec3 normal=normalize(mix(face,radial,max(.43,water)));
        float day=max(0.,dot(light,normal));
        vec3 c=paint*(vec3(.35,.41,.58)+vec3(1.,.93,.77)*day)+emission;
        vec2 shadowUV=.5+vec2(dot(point-origin,east),dot(point-origin,north))/16000.;
        float border=max(abs(shadowUV.x-.5),abs(shadowUV.y-.5));
        float shadow=texture2D(shadowSheet,shadowUV).a;
        c*=1.-.67*shadow*(1.-smoothstep(.42,.49,border))*(1.-orbit);
        vec3 clouds=reliefMap(radial*1.47+vec3(time*.00046,0.,0.));
        float cover=smoothstep(.52,.73,clouds.r*.69+clouds.g*.19+macro.r*.12);
        c=mix(c,mix(skyTint,vec3(1.),.78)*(.38+.7*day),cover*orbit*(biome==1?.27:.84));
        float rim=pow(1.-clamp(dot(v,radial),0.,1.),3.);
        c+=skyTint*rim*orbit*.9;
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
        #include <fog_fragment>
      }
    `
  });
}
const AIR_TOP=18000,HEIGHT_CAP=AIR_TOP/2;
const coarseDevice=matchMedia('(any-pointer:coarse)').matches;
const surfaceGrid=worldGrid(coarseDevice?48:71,true);
const orbitGrid=worldGrid(coarseDevice?11:17,false);
const spacePoint=xyz=>V(...xyz).multiplyScalar(1000);
function planet(def,id){
  const center=spacePoint(def.at),r=def.r*1000;
  const entry=spacePoint(sectors[def.sector].at).sub(center).normalize();
  const axis=tangentHeading(forward,entry);
  const p={...def,id,center,r,air:new T.Color(def.air),entry,forward:axis,east:axis.clone().cross(entry).normalize()};
  planets.push(p);
  p.high=surfaceGrid(p);p.low=orbitGrid(p);
  p.mesh=new T.Mesh(p.low,terrainMaterial(p,def.colors));
  p.mesh.position.copy(center);scene.add(p.mesh);
  if(['LUMEN','TIDAL','CIRRUS'].includes(p.name))p.rings=orbitalRings(p);
  const atm=new T.Mesh(new T.SphereGeometry(r*1.105,96,64),new T.ShaderMaterial({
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
  const gate=p.entry;
  for(let i=0;i<count;i++){
    const n=V().setFromSphericalCoords(1,Math.acos(1-2*(i+.5)/count),2.39996323*i);
    if(n.distanceTo(gate)*r>3400)district(n,i+1);
  }
  district(gate,0);
}
atlas.forEach(planet);
const courseNames=atlas.map(p=>p.course);
const cultures=atlas;
const gateGeo=new T.TorusGeometry(1,.021,6,60);
const courseColors=atlas.map(p=>p.glow);
let activeRoute=null,nextGate=0,startTime=0,finishTime=0;
// A rotating segmented beacon surrounds the current gate. Keep future rings thin.
function beacon(track,id){
  const geo=shapes.beacon??=new T.RingGeometry(.98,1.15,80);
  const mat=new T.ShaderMaterial({
    uniforms:{time:visualTime,tint:{value:new T.Color(courseColors[id])}},side:T.DoubleSide,
    transparent:true,depthWrite:false,
    vertexShader:`varying vec2 p;
      void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`
      varying vec2 p;
      uniform float time;uniform vec3 tint;
      void main(){
        float r=length(p),a=atan(p.y,p.x)*.159155;
        float tick=step(fract(a*36.-time*.8),.69)*step(1.055,r)*(1.-step(1.107,r));
        float flag=step(abs(fract(a*4.+.5)-.5),.06)*step(1.089,r);
        float fog=exp(-max(r-1.,0.)*21.);
        gl_FragColor=vec4(mix(tint,vec3(1.),flag),clamp(.48*fog+tick+flag,0.,1.));
        #include <colorspace_fragment>
      }
    `
  });
  const light=new T.Mesh(geo,mat);
  track.add(light);return light;
}
function createCourse(p,id){
  const {entry:n,forward:axis,east:right}=p;
  const gates=[],track=group(scene);
  const course={p,id,track,gates,n,axis,right,name:courseNames[id],beacon:beacon(track,id)};
  p.course=course;
  const offsets=p.side,levels=p.height;
  function place(distance,side,level){
    const theta=distance/p.r;
    const dir=n.clone().multiplyScalar(Math.cos(theta)).addScaledVector(axis,Math.sin(theta)).addScaledVector(right,side/p.r).normalize();
    return p.center.clone().addScaledVector(dir,p.r+p.surface(dir)+level);
  }
  course.entry=place(0,0,940);
  for(let i=0;i<offsets.length;i++){
    const pos=place(2850+i*1850,offsets[i],levels[i]);
    const normal=pos.clone().sub(p.center).normalize();
    const prev=i?gates[i-1].pos:course.entry;
    const dir=pos.clone().sub(prev).normalize();
    const lateral=dir.clone().cross(normal).normalize();
    const size=320;
    const ring=mesh(track,gateGeo,courseColors[id],pos,V(size,size,size),false);
    ring.quaternion.setFromUnitVectors(V(0,0,1),dir);
    gates.push({pos,dir,lateral,normal,ring,size});
  }
  // Keep a clear tube along every segment, including bends between checkpoints.
  course.segments=gates.map((g,i)=>new T.Line3(i?gates[i-1].pos:course.entry,g.pos));
  track.visible=false;
}
planets.forEach(createCourse);
planets.forEach(buildLandingPad);
function blockedByCourse(p,center){
  const here=center.clone().sub(p.center).normalize();
  const probe=V();
  for(const line of p.course.segments){
    line.closestPointToPoint(center,true,probe);
    if(probe.sub(p.center).normalize().distanceToSquared(here)*p.r**2<620**2)return true;
  }
  return false;
}
// Project onto the tangent plane first. A climbing flight path must not tilt
// a foundation or push the upper end of a tower beyond its height budget.
function upright(normal,axis){
  const tangent=axis.clone().projectOnPlane(normal).normalize();
  return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(V(),tangent,normal));
}
function courseArchitecture(p,pt,emit){
  const route=p.course,style=p.arch;
  for(const [i,gate] of route.gates.entries()){
    const {pos,dir,lateral,normal}=gate;
    if(pos.distanceToSquared(pt)>57000**2)continue;
    const rotation=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(V(),dir,normal));
    const point=(side,above,along=0)=>pos.clone().addScaledVector(lateral,side).addScaledVector(normal,above).addScaledVector(dir,along);
    const block=(type,x,y,a,b,d,solid=true,z=0)=>emit(type,point(x,y,z),rotation,V(a,b,d),solid);
    function beam(type,start,end,width,depth,solid=true){
      const axis=end.clone().sub(start);
      const size=V(width,axis.length()+4,depth);
      const q=new T.Quaternion().setFromUnitVectors(up,axis.normalize());
      emit(type,start.clone().lerp(end,.5),q,size,solid);
    }
    const halfSpan=[612,625,704][style],accent=[3,4,17][style];
    for(const sign of [-1,1]){
      const x=sign*halfSpan;
      const top=point(x,620);
      const n=top.clone().sub(p.center).normalize();
      const base=p.center.clone().addScaledVector(n,p.r+p.surface(n));
      const span=top.distanceTo(base);
      const q=upright(n,dir);
      const tower=(type,y,w,h,solid=true)=>emit(type,top.clone().addScaledVector(n,y-620),q,V(w,h,w),solid);
      if(style===0){
        tower(6,620-span/2-70,181,span+140);
        for(const y of [-240,0,390,578]){
          tower(7,y,234,47);
          tower(9,y+20,236,13,false);
        }
        tower(19,765,159,310);
        tower(9,925,36,19,false);
        if(i%2===0){
          beam(1,point(x,277),point(sign*243,535),48,52);
          beam(3,point(x,264),point(sign*243,522),14,60,false);
        }
      }else if(style===1){
        tower(10,620-span/2-125,225,span+250);
        tower(11,814,212,403);
        tower(12,968,164,46,false);
        tower(13,1030,179,94);
        tower(20,1078,133,6,false);
        for(const y of [-307,0,435]){
          block(2,x,y,255,94,262);
          block(4,x,y,259,17,264,false);
        }
        beam(10,point(x,176),point(sign*279,534),97,179);
        beam(4,point(x,152),point(sign*279,510),17,181,false);
      }else{
        tower(15,620-span/2-100,257,span+200);
        tower(16,1072,289,936);
        for(const y of [-370,-42,390,610])tower(18,y,265,28,false);
        beam(14,point(x+sign*78,-730),point(sign*1020,670),214,214);
        beam(16,point(x,235),point(sign*207,885),95,91);
        if(i%2===0)beam(21,point(x,356),point(0,825),73,91);
      }
      // Three very different skyline landmarks, up to half the atmosphere.
      if(i%3===0){
        const foot=point(sign*1840,0).sub(p.center).normalize();
        const ground=p.center.clone().addScaledVector(foot,p.r+p.surface(foot));
        const rot=upright(foot,dir);
        const high=HEIGHT_CAP-1-(i===0&&sign===1?0:820+i*273);
        const level=(type,y,w,h,solid=true)=>emit(type,ground.clone().addScaledVector(foot,y),rot,V(w,h,w),solid);
        if(style===0){
          level(6,high*.45-94,292,high*.9+188);
          for(let k=1;k<=6;k++){
            level(7,high*.15*k,416,117);
            level(9,high*.15*k+40,420,31,false);
          }
          level(19,high*.95,328,high*.1);
        }else if(style===1){
          level(11,high*.5-125,475,high+250);
          for(let k=1;k<=8;k++){
            const y=high*k/8-70,diameter=520-k*20;
            level(13,y,diameter,140);level(12,y,diameter+6,57,false);
          }
        }else{
          level(15,high*.3-145,317,high*.6+290);
          level(14,high*.8,343,high*.4);
          for(let k=1;k<=5;k++)level(18,high*k/9,343,33,false);
        }
      }
    }
    if(style===0&&i%2===0){
      block(1,0,566,2*halfSpan,71,136);
      block(accent,0,545,2*halfSpan+2,15,145,false);
      for(let x=-420;x<=420;x+=140){
        const head=point(Math.sign(x||1)*halfSpan,878);
        beam(1,point(x,592),head,8,8);
      }
    }
    if(style===1){
      block(2,0,574,2*halfSpan,127,242);
      block(4,0,528,2*halfSpan,14,246,false);
      for(let j=-4;j<=4;j++)block(10,j*123,592,76,134,251);
      for(const z of [-75,74])beam(13,point(-halfSpan,708,z),point(halfSpan,708,z),68,68);
    }
  }
}
function trackProgress(old){
  for(const p of planets){
    const route=p.course;
    route.track.visible=route.gates.some(g=>g.pos.distanceToSquared(pos())<16000**2);
    if(!route.track.visible)continue;
    const index=route===activeRoute?nextGate:0,gate=route.gates[index];
    route.beacon.visible=!!gate;
    if(!gate)continue;
    route.beacon.position.copy(gate.pos);
    route.beacon.quaternion.copy(gate.ring.quaternion);
    route.beacon.scale.copy(gate.ring.scale);
    const a=old.clone().sub(gate.pos).dot(gate.dir),b=pos().clone().sub(gate.pos).dot(gate.dir);
    if(a>=0||b<0)continue;
    const cross=old.clone().lerp(pos(),a/(a-b));
    if(cross.distanceTo(gate.pos)>gate.size)continue;
    if(index===0){activeRoute=route;startTime=clock;finishTime=0}
    nextGate=index+1;
    recordGate(p,nextGate,clock-startTime);
    tone(580+50*index,1250,.24);
    if(nextGate===route.gates.length){
      finishTime=clock-startTime;
      profile.best??={};
      const record=profile.best[p.name]??Infinity;
      profile.best[p.name]=Math.min(record,finishTime);
      message(route.name+'　'+finishTime.toFixed(2)+'秒'+(finishTime<record?'　自己ベスト！':''));
      save();
    }
  }
  if(activeRoute&&pos().distanceTo(activeRoute.p.center)>activeRoute.p.r+AIR_TOP){
    activeRoute=null;nextGate=0;
  }
}
function courseHUD(env,mini){
  const route=env.p.course;
  if(!route.track.visible)return;
  const index=activeRoute===route?nextGate:0;
  const g=route.gates[index];
  if(!g)return;
  const dist=g.pos.distanceTo(pos());
  if(!index&&dist>6500)return;
  const labelText=index?index+'/10　'+(clock-startTime).toFixed(1)+' s':'START';
  const y=w<540?112:Math.max(64,h*.113),span=mini?173:245;
  ctx.fillStyle='#05152bbd';ctx.fillRect((w-span)/2,y-(mini?13:16),span,mini?17:21);
  label(route.name+'　'+labelText+'　'+Math.round(dist)+' m',w/2,y,green,mini?10:13,'center');
  marker(g.pos,'',green,7,true);
}

// Only keep districts near the camera. Reuse the same GPU buffers between updates.
// A far sky shell shades the local horizon continuously as the ship descends.
const horizon=new T.Mesh(new T.SphereGeometry(300000,32,20),new T.ShaderMaterial({
  side:T.BackSide,transparent:true,depthWrite:false,
  uniforms:{zenith:{value:new T.Color()},normalUp:{value:up.clone()},density:{value:0},
    time:visualTime,climate:{value:0},grain:{value:detail}},
  vertexShader:`
    varying vec3 viewRay;
    void main(){
      viewRay=position;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
  fragmentShader:`
    varying vec3 viewRay;
    uniform vec3 zenith,normalUp;
    uniform float time;
    uniform int climate;
    uniform sampler2D grain;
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
      vec2 uv=vec2(d.x+.43*d.z,d.z-.31*d.y);
      if(climate==1){
        float haze=texture2D(grain,uv*.8+vec2(time*.008,.12)).r;
        float wind=texture2D(grain,vec2(uv.x*.7-time*.008,5.*y+haze*.4)).g;
        c=mix(c,vec3(.85,.32,.13),(.17+.23*wind)*(1.-smoothstep(.0,.6,y)));
      }else if(climate==2){
        float movement=texture2D(grain,uv*.58+vec2(.105,time*.009)).r;
        float braid=texture2D(grain,vec2(uv.x*1.5+movement,uv.y*.68)).b;
        float curtain=y-.29-movement*.37+.155*sin(d.x*7.+time*.12);
        float arc=exp(-abs(curtain)*10.)*(.42+.58*braid);
        c*=.68+.24*mist;
        c+=arc*mix(vec3(.1,.83,.67),vec3(.55,.15,.78),smoothstep(-.03,.1,curtain));
      }
      float sun=max(0.,dot(d,normalize(vec3(.63,.75,.36))));
      c+=vec3(1.,.85,.66)*(pow(sun,20.)*.31+pow(sun,540.)*.68+smoothstep(.9991,.9995,sun));
      gl_FragColor=vec4(c,density);
      #include <colorspace_fragment>
    }`
}));
horizon.renderOrder=-2;
scene.add(horizon);
// Batches share a unit box or a faceted, tapered cylinder. The cross section
// metadata is also used for collisions, so the gaps around spires are flyable.
function facadeOn(material,style){
  material.customProgramCacheKey=()=>style;
  material.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 wall,localPoint,localNormal;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      wall=position*vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
      localPoint=position;
      localNormal=normal;
    `);
    shader.fragmentShader='varying vec3 wall,localPoint,localNormal;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      float height=localPoint.y+.5;
      float front=dot(wall.xz,vec2(.819,.574));
      float viewRim=pow(1.-max(0.,dot(normal,normalize(vViewPosition))),2.);
      diffuseColor.rgb*=.56+.44*smoothstep(0.,.38,height);
      if(abs(localNormal.y)<.93){
        vec2 coord=vec2(front,wall.y)/vec2(13.,18.);
        vec2 pane=abs(fract(coord)-.5);
        float on=fract(sin(dot(floor(coord),vec2(7.12,21.32)))*1558.);
        float fade=1.-smoothstep(.38,1.2,length(fwidth(coord)));
        ${style==='glass'?`
          float glass=step(pane.x,.45)*step(pane.y,.28)*fade;
          float stripe=step(.91,fract(coord.y*.083));
          diffuseColor.rgb*=1.-.57*glass-.22*stripe*fade;
          totalEmissiveRadiance+=mix(vec3(.025,.19,.27),vec3(.98,.85,.5),step(.89,on))*glass;
          totalEmissiveRadiance+=vec3(.04,.21,.34)*(height*.48+viewRim*.63);
        `:style==='factory'?`
          float seam=step(.91,fract(coord.y*.33))*fade;
          float louver=step(.48,pane.x)*fade+step(.45,pane.y)*fade;
          diffuseColor.rgb*=.93-.37*seam-.32*louver;
          float hot=step(.78,pane.x*2.)*step(pane.y,.32)*step(.25,on);
          totalEmissiveRadiance+=vec3(.94,.19,.01)*hot*fade;
          float stripe=step(.76,height)*step(height,.85)*fade;
          diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.022),vec3(.97,.46,.02),step(.5,fract((front+wall.y)*.042))),stripe);
        `:style==='ice'?`
          float facets=abs(fract(front*.033+height*.6)-.5)*fade;
          float rune=step(.9,fract(front*.051))*fade;
          diffuseColor.rgb*=.6+height*.42+facets*.68;
          totalEmissiveRadiance+=vec3(.17,.28,.58)*height*height+vec3(.15,.41,.51)*viewRim;
          totalEmissiveRadiance+=vec3(.27,.44,.88)*rune;
        `:`
          float panel=step(.45,abs(fract(front*.025)-.5))*fade;
          diffuseColor.rgb*=1.-.24*panel-.22*step(.44,pane.y)*fade;
        `}
      }
    `);
  };
}
const town=group(scene),towerIndex=new Map(),cityAnchor=V(1e8,0,0);
const col=(color,style,sides=0,taper=1)=>({color,style,sides,taper});
const structures=[
  col(0x337189,'glass'),col(0xd8ebf9,'panel'),col(0x233449,'panel'),
  col(0x59fff7),col(0xffba37),col(0xff523e),
  col(0x176179,'glass',12),col(0xd5efff,'panel',12),col(0x254157,'panel',12),col(0x5afff6,null,12),
  col(0x9c5136,'factory'),col(0x773624,'factory',10,.65),col(0xff7a16,null,10),col(0x43323a,'factory',10),
  col(0x688adb,'ice',6,.018),col(0x5145a5,'ice',6,.84),col(0xa8e6ff,'ice',6,.04),col(0xefa7ff),
  col(0xd783ff,null,6),col(0xe8ffff,'panel',10,.16),col(0xffbd54,null,10),col(0x8262c1,'ice')
];
const blocks=structures.map(({color,style,sides,taper},i)=>{
  const material=style?new T.MeshStandardMaterial({color,metalness:.23,roughness:.48}):new T.MeshBasicMaterial({color});
  if(style)facadeOn(material,style);
  if(sides>8&&matchMedia('(any-pointer:coarse)').matches){
    sides=8;structures[i].sides=sides;
  }
  const geometry=sides?new T.CylinderGeometry(.5*taper,.5,1,sides):cube;
  const batch=new T.InstancedMesh(geometry,material,[1,2,4,7,12,16].includes(i)?7200:4200);
  batch.frustumCulled=false;batch.count=0;town.add(batch);return batch;
});
const cellKey=(x,y,z)=>x*4000000+y*2000+z;
function nearbyBuilding(pt,r){
  const list=towerIndex.get(cellKey(Math.floor(pt.x/512),Math.floor(pt.y/512),Math.floor(pt.z/512)));
  if(!list)return;
  for(const b of list){
    const local=pt.clone().sub(b.pos).applyQuaternion(b.inverse);
    const {x,y,z}=local,half=b.half;
    const dx=half.x+r-Math.abs(x),dy=half.y+r-Math.abs(y),dz=half.z+r-Math.abs(z);
    if(Math.min(dx,dy,dz)<=0)continue;
    const {sides,taper}=structures[b.type];
    if(sides){
      // A regular polygon's nearest supporting face in the local XZ plane.
      const a=Math.atan2(x/half.x,z/half.z),slice=2*Math.PI/sides;
      const dir=(Math.floor(a/slice)+.5)*slice;
      const inset=Math.cos(slice*.5);
      const nx=Math.sin(dir)/half.x,nz=Math.cos(dir)/half.z;
      const ny=(1-taper)*inset/(2*half.y);
      const distance=(inset*(1+taper)*.5-nx*x-ny*y-nz*z)/Math.hypot(nx,ny,nz)+r;
      if(distance<=0)continue;
      const normal=dy<distance?V(0,Math.sign(y)||1,0):V(nx,ny,nz).normalize();
      return normal.applyQuaternion(b.rotation);
    }
    const normal=dx<=dy&&dx<=dz?V(Math.sign(x)||1,0,0):dy<dz?V(0,Math.sign(y)||1,0):V(0,0,Math.sign(z)||1);
    return normal.applyQuaternion(b.rotation);
  }
}
let districtCache=new Map();
// AQUA: the harbor towns grow along circular breakwaters. Low piers, white
// waterline foundations and lighthouse crowns leave lanes between the islands.
function harbor(site,build,random){
  const rings=site.id?[6,13]:[7,14,23,29];
  const phase=random()*Math.PI;
  rings.forEach((count,j)=>{
    const radius=(j+1)*398;
    for(let i=0;i<count;i++){
      if(i%7===5||random()<.1)continue;
      const angle=phase+i*Math.PI*2/count;
      const width=127+random()*71;
      const height=site.id&&site.id%6===0&&!i&&!j?2940+random()*5160:153+random()**2*1070;
      const base=build(radius*Math.cos(angle),radius*Math.sin(angle));
      if(!base)continue;
      const {place,offset}=base;
      place(8,-51,width*1.43,137);
      place(7,28,width*1.48,32);
      place(9,43,width*1.49,7,false);
      const round=(i+j)%3!==1;
      place(round?6:0,height*.5+20,width*.86,height-32,true,round?width*.86:width*.75);
      if(height>470){
        const lounge=height*.72;
        place(7,lounge,width*1.21,42);
        place(9,lounge+17,width*1.24,11,false);
        if(height>2200)for(let deck=350;deck<height-190;deck+=498){
          place(7,deck,width*1.19,48);
          place(9,deck+19,width*1.24,12,false);
        }
      }
      place(7,height,width,31);
      place(9,height+14,width*1.02,7,false);
      if(i%3===0){
        place(19,height+74,width*.68,124);
        place(9,height+140,21,15,false);
      }else{
        place(8,height+24,width*.71,24);
        place(3,height+39,width*.58,8,false,12);
      }
      if(height<800&&i%2===0){
        offset(1,-.39*width,height*.52,0,23,height*.96,width*.57);
        offset(1,.39*width,height*.52,0,23,height*.96,width*.57);
      }
    }
  });
}
// EMBER: strip mines follow the rift. Foundries have stepped bases, striped
// chimneys, orange cooling bands and cantilevered loading cranes.
function foundry(site,build,random){
  const size=site.id?2:4;
  for(let i=-size;i<=size;i++)for(let j=-size;j<=size;j++){
    if(i===0||random()<.16)continue;
    const width=142+random()*105,depth=width*(.73+random()*.5);
    const height=site.id&&site.id%6===3&&i===1&&!j?3030+random()*4080:155+random()**2*727;
    const base=build(i*390,j*359+(i%2)*82);
    if(!base)continue;
    const {place,offset}=base;
    place(2,-67,width+77,203,true,depth+74);
    place(10,height*.22,width,height*.46,true,depth);
    place(4,height*.42,width+3,13,false,depth+4);
    place(2,height*.53,width*.86,height*.24,true,depth*.84);
    if((i+j)%2===0){
      for(const sign of [-1,1]){
        const x=sign*width*.22;
        offset(11,x,height*.89,0,width*.4,height*.64,width*.4);
        offset(12,x,height*1.13,0,width*.31,22,width*.31,false);
        offset(13,x,height*1.21,0,width*.32,27,width*.32);
        offset(12,x,height*1.21+14,0,width*.25,6,width*.25,false);
      }
    }else{
      place(13,height*.84,width*.82,height*.49);
      place(12,height*.77,width*.84,17,false);
      place(12,height*.99,width*.84,17,false);
      place(11,height*1.15,width*.66,height*.18);
    }
    if(height<851&&j===1){
      offset(2,-width*.29,height+85,0,34,height*.85+98,36);
      offset(10,0,height*1.4+123,0,width*1.54,37,41);
      offset(4,0,height*1.4+146,0,width*1.54,9,43,false);
      offset(2,.69*width,height*1.4+61,0,15,115,16);
    }
  }
}
// RIME: sixfold sanctuaries. A tall axial crystal, a crown of needle towers
// and illuminated facets identify each observatory in the snow.
function sanctuary(site,build,random){
  const phase=random()*Math.PI;
  for(let arm=0;arm<6;arm++){
    const angle=phase+arm*Math.PI/3;
    for(let j=0;j<(site.id?3:5);j++){
      const radius=355+j*372;
      const width=138+random()*112;
      const height=site.id&&site.id%4===2&&!arm&&!j?3480+random()*4720:316+random()**1.66*1460;
      const base=build(radius*Math.cos(angle),radius*Math.sin(angle));
      if(!base)continue;
      const {place,offset}=base;
      place(15,-22,width*1.33,204);
      place(18,71,width*1.19,16,false);
      place(15,height*.33+36,width,height*.66);
      place(18,height*.65,width*.93,18,false);
      place(arm%2?14:16,height*.83,width*.92,height*.36);
      if(height>920||!j){
        for(const sign of [-1,1]){
          const x=sign*.53*width;
          offset(16,x,height*.295,0,width*.53,height*.73,width*.53);
          offset(17,x,height*.27,0,width*.32,14,width*.32,false);
        }
      }
    }
  }
}
const neighborhoods=[harbor,foundry,sanctuary];
const skyline=makeSkyline();
function urbanize(pt){
  if(cityAnchor.distanceToSquared(pt)<850**2)return;
  cityAnchor.copy(pt);towerIndex.clear();blocks.forEach(m=>m.count=0);
  const {p,alt}=environment(pt);
  skyline.count=0;distantHazards.length=0;town.visible=alt<62000;
  if(!town.visible){districtCache.clear();return}
  resetSkyline(p);
  prepareShadows(p,pt);
  styleDistrict(p);
  const m=new T.Matrix4(),style=p.arch;
  const nextCache=new Map();
  let entries;
  function put(...args){
    entries.push(args);
    emitBlock(...args);
  }
  function emitBlock(i,pos,q,size,solid=false){
    const batch=blocks[i];
    // Beyond the local collision zone, keep the skyline but omit small trim.
    const range=pos.distanceToSquared(pt);
    if((range>9500**2&&size.y<240&&size.x<240)||(range>4800**2&&!solid&&size.y<24))return;
    if(range>18500**2&&size.y<650&&size.x<400)return;
    if(batch.count>=batch.instanceMatrix.count)return;
    batch.setMatrixAt(batch.count++,m.compose(pos,q,size));
    if(!solid)return;
    if(size.y>220&&size.x>80)castFootprint(p,pos.clone().addScaledVector(V(0,1,0).applyQuaternion(q),-.44*size.y),size.x,size.y);
    if(range>((size.y>850||size.x>500?14200:8650)+size.y*.5)**2){
      if(range<37000**2&&size.y>400)
        distantHazards.push({center:pos,axis:up.clone().applyQuaternion(q),height:size.y/2,r:Math.max(size.x,size.z)*.5});
      return;
    }
    const half=size.clone().multiplyScalar(.5),b={type:i,pos,half,rotation:q,inverse:q.clone().invert()};
    const axes=new T.Matrix3().setFromMatrix4(new T.Matrix4().makeRotationFromQuaternion(q));
    axes.elements=axes.elements.map(Math.abs);
    const reach=half.clone().applyMatrix3(axes).addScalar(58);
    const lo=pos.clone().sub(reach).divideScalar(512).floor();
    const hi=pos.clone().add(reach).divideScalar(512).floor();
    for(let x=lo.x;x<=hi.x;x++)for(let y=lo.y;y<=hi.y;y++)for(let z=lo.z;z<=hi.z;z++){
      const k=cellKey(x,y,z);
      if(!towerIndex.has(k))towerIndex.set(k,[]);
      towerIndex.get(k).push(b);
    }
  }
  courseArchitecture(p,pt,emitBlock);
  const vertical=pt.clone().sub(p.center).normalize();
  for(const site of p.sites){
    const {origin,east,north}=site;
    const range=origin.distanceTo(pt);
    if(range>62500)continue;
    if(range>15300){
      const projected=(origin.x-p.center.x)*vertical.x+(origin.y-p.center.y)*vertical.y+(origin.z-p.center.z)*vertical.z;
      if(projected>0)distantBuildings(p,site,range,m);
      continue;
    }
    entries=districtCache.get(site);
    if(entries){
      nextCache.set(site,entries);
      for(const args of entries)emitBlock(...args);
      continue;
    }
    entries=[];nextCache.set(site,entries);
    districtBuildings(p,site,build);
    function build(x,z){
      const n=origin.clone().addScaledVector(east,x).addScaledVector(north,z).sub(p.center).normalize();
      const center=p.center.clone().addScaledVector(n,p.r+p.surface(n));
      if(blockedByCourse(p,center))return;
      const rot=upright(n,north);
      // All heights are measured from the local terrain, including roof details.
      function offset(type,x,y,z,w,h,d,solid=true){
        const top=Math.min(HEIGHT_CAP,y+h*.5);
        const bottom=y-h*.5-(y-h*.5<0&&style!==0?215:0);
        if(bottom>=top)return;
        const at=V(x,(top+bottom)/2,z).applyQuaternion(rot).add(center);
        put(type,at,rot,V(w,top-bottom,d),solid);
      }
      return {offset,place:(type,y,w,h,solid=true,d=w)=>offset(type,0,y,0,w,h,d,solid)};
    }
  }
  districtCache=nextCache;footprints.needsUpdate=true;
  skyline.instanceMatrix.needsUpdate=true;
  for(const b of blocks){b.instanceMatrix.needsUpdate=true}
}
const stations=buildStations();
const rockGroup=group(scene),rocks=new T.DodecahedronGeometry(1,0);
for(let i=0;i<144;i++){
  // Spread the obstacle budget over all three sectors. Keep the
  // approach to each station and the first straight flight clear.
  const station=stations[i%3];
  const pos=i<51?direction().multiplyScalar(4500+rand()*24500).add(station.center):
    V(rand()*894000-447000,rand()*411000-200000,rand()*546000-196000);
  if(i===0)pos.set(-440,240,-5180);
  if(i===1)pos.set(980,-220,-7480);
  if(planets.some(p=>pos.distanceTo(p.center)<p.r+AIR_TOP+1200))continue;
  if(i>1&&stations.some(s=>{
    const d=pos.clone().sub(s.center);
    return d.lengthSq()<4400**2||d.projectOnPlane(s.exit).lengthSq()<1530**2;
  }))continue;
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
  const n=pos.clone().sub(p.center).normalize(),air=1-T.MathUtils.smoothstep(alt,1400,AIR_TOP);
  const deck=deckHeight(p,pos);
  const clearance=deck??alt-(alt<p.rough*1.65+200?p.surface(n):relief(p,n));
  return {p,n,alt,clearance,air,gravity:p.g*air};
}
function atmosphere(){
  const {air,p,n}=environment(cam.position);
  horizon.visible=air>.001;
  horizon.position.copy(cam.position);
  horizon.material.uniforms.density.value=air;
  horizon.material.uniforms.zenith.value.copy(p.air);
  horizon.material.uniforms.climate.value=p.biome;
  horizon.material.uniforms.normalUp.value.copy(n);
  scene.background.copy(base).lerp(p.air,air);scene.fog.color.copy(scene.background).lerp(new T.Color(0xfffaf2),.52*air);scene.fog.density=.000059*air;
  sky.position.copy(cam.position);sky.visible=air<.999;stardust.material.opacity=1-air;
  sprites[0x87caff].opacity=1-air;
  for(const b of planets){
    b.atm.material.uniforms.strength.value=1-air;
    b.mesh.visible=air<.1||b===p;
    b.atm.visible=air<.98;
    // Render just the nearby world at terrain resolution.
    const near=b===p&&cam.position.distanceToSquared(p.center)<(p.r+90000)**2;
    b.mesh.geometry=near?b.high:b.low;
    if(b.rings){
      b.rings.visible=air<.85;
      b.rings.material.uniforms.strength.value=.72*(1-air);
    }
  }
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
function hurt(d,scrape=false){
  if(crash||effect['バリア']>clock||clock-hitAt<.7)return false;
  if(effect['軽減装甲']>clock)d=Math.ceil(d*.5);
  if(effect['位相装甲']>clock)d=Math.min(d,4);
  shake=scrape?.22:1;profile.hp=Math.max(0,profile.hp-d);hitAt=clock;tone(135,24,.36,.17);
  if(!scrape&&!(effect['姿勢固定']>clock))controlHit(d);
  return true;
}
function use(i){
  const k=profile.slots[i];
  if(cool[k]>clock||crash||landing.mode==='lift')return;
  const motion=['加速','急制動','緊急上昇','瞬間加速','重力相殺','急反転','巡航点火','回生制動','小回り'].includes(k);
  if(isParked()&&motion){message('離陸後に使用できます');return}
  if(k==='資源変換'&&profile.cargo<5){message('変換にはスクラップが5個必要です');return}
  if(k==='巡航点火'&&environment(pos()).alt<AIR_TOP){message('大気圏を出てから使えます');return}
  if(k==='追尾光弾'&&!seekingTarget()){message('機首を敵対目標に向けてください');return}
  if(motion){
    if(profile.fuel<=0&&k!=='回生制動'&&k!=='急制動'){message('燃料不足');return}
    assist=false;if(onApproach())cancelApproach();
  }
  cool[k]=clock+skills[k][0];message(k);tone(370,990,.32);
  switch(k){
    case '照準拡張':case '横滑り抑制':effect[k]=clock+7;break;
    case '軽減装甲':effect[k]=clock+9;break;
    case '旋回強化':case '高出力':effect[k]=clock+6;break;
    case '省燃費':effect[k]=clock+10;break;
    case '斉射':shoot(player,spec,{salvo:true});break;
    case '防空パルス':effect[k]=clock+3;for(const s of shots)if(!s.mine&&!s.targetTeam)s.life=0;break;
    case '緊急上昇':{
      const env=environment(pos());
      fall.copy(env.air>.01?env.n:up.clone().applyQuaternion(player.quaternion)).multiplyScalar(580);break;
    }
    case 'バリア':case '連射':effect[k]=clock+5;break;
    case '加速':effect[k]=clock+4;break;
    case '応急修理':profile.hp=Math.min(spec.hp,profile.hp+45);break;
    case '燃料再生':profile.fuel=Math.min(spec.fuel,profile.fuel+150);break;
    case '急制動':speed=throttle=0;fall.setScalar(0);velocity.setScalar(0);break;
    case '貫通弾':shoot(player,spec,{pierce:true});break;
    case '衝撃波':for(const e of enemies)if(e.obj.position.distanceTo(pos())<450)strike(e,90);break;
    case '広域回収':effect[k]=clock+1;break;
    default:extraSkill(k,i);
  }
}
// Reuse the light and expanding shock front for overlapping hits.
const impactRing=new T.RingGeometry(.94,1,44),bursts=[];
let burstIndex=0;
function flash(point,size,color){
  let burst=bursts[burstIndex];
  if(!burst){
    const root=group(scene);
    const flame=new T.Sprite(new T.SpriteMaterial({map:glow,blending:T.AdditiveBlending,depthWrite:false}));
    const ring=new T.Mesh(impactRing,new T.MeshBasicMaterial({transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide}));
    root.add(flame,ring);
    burst=bursts[burstIndex]={root,flame,ring};
  }
  burstIndex=(burstIndex+1)%12;
  const {root,flame,ring}=burst;
  root.visible=true;root.position.copy(point);
  flame.material.color.set(color);
  ring.material.color.set(color);
  burst.at=clock;burst.size=size;
}
function illuminate(){
  for(const {root,flame,ring,at,size} of bursts){
    const age=(clock-at)/(size>65?.65:.19);
    root.visible=mode==='flight'&&age<1;
    if(!root.visible)continue;
    root.quaternion.copy(cam.quaternion);
    flame.material.opacity=(1-age)**2;
    flame.scale.setScalar(size*(1.5+age*3.4));
    ring.material.opacity=(1-age)**2*.87;
    ring.scale.setScalar(size*(.17+Math.sqrt(age)));
  }
}
function damageRock(rock,amount){
  rock.hp-=amount;
  flash(rock.pos,rock.hp<=0?rock.r*1.75:rock.r*1.1,rock.hp<=0?0xff9c35:0xffdf95);
  if(rock.hp>0){tone(175,66,.12);return}
  const hidden=new T.Matrix4().makeScale(0,0,0);
  for(const {batch,i} of rock.instances){
    batch.setMatrixAt(i,hidden);batch.instanceMatrix.needsUpdate=true;
  }
  solids.splice(solids.indexOf(rock),1);
  questEvent(rock.junk?'junk':'rock');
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
  const wall=nearbyBuilding(point,radius)||portWall(point,radius);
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
      const tip=player.userData.tip.clone();tip.x*=sign;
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
  const key=k=>+!!keys[k],a=key('KeyS')-key('KeyW'),b=key('KeyA')-key('KeyD'),c=key('KeyQ')-key('KeyE');
  const env=environment(pos()),old=pos().clone(),damp=T.MathUtils.damp;
  urbanize(pos());
  if(effect['自己再生']>clock&&effect.nextRestore<=clock){
    effect.nextRestore=clock+.5;profile.hp=Math.min(spec.hp,profile.hp+4);
  }
  const boost=effect['加速']>clock;
  if(profile.fuel<=0){
    throttle=0;assist=false;
    if(onApproach())cancelApproach();
    if(landing.mode==='lift')landing.mode='free';
  }
  if(landing.mode==='free'){
    steerBody(dt,a,b,c);
    bank=damp(bank,angular.y*rad*.29,5.6,dt);
    if(profile.fuel>0)throttle=clamp(throttle+(key('ArrowUp')-key('ArrowDown'))*.73*dt);
    const straight=1-T.MathUtils.smoothstep(angular.length(),3,40);
    const drive=T.MathUtils.smoothstep(throttle,.86,1)*straight*T.MathUtils.smoothstep(env.alt,AIR_TOP*.59,AIR_TOP+5800);
    cruise=damp(cruise,drive,drive>cruise?.72:2.7,dt);
    const target=spec.speed*throttle*(1+cruise*4.1)*(boost?1.55:1);
    const nose=facing(),axial=velocity.dot(nose);
    // Retain world-space momentum independently of nose orientation.
    // Holding the brake at a low throttle engages the landing thrusters.
    const braking=key('ArrowDown')&&throttle<.2&&env.clearance<1300&&profile.fuel>0;
    const brake=braking?T.MathUtils.lerp(4.2,1.22,T.MathUtils.smoothstep(speed,155,280)):1.22;
    const response=assist?2.4:target>axial?1.32:key('ArrowDown')?brake:.54+.6*env.air;
    const next=damp(axial,target,response,dt);
    velocity.addScaledVector(nose,-axial).multiplyScalar(Math.exp(-dt*(assist?4.3:effect['横滑り抑制']>clock?9:2.1+1.15*env.air)));
    velocity.addScaledVector(nose,next);
    // Keep each world's gravity, with slightly less automatic compensation.
    const drag=(.26+throttle*.66)*T.MathUtils.lerp(1,GRAVITY_DRAG,env.air);
    fall.addScaledVector(env.n,effect['重力相殺']>clock?0:-env.gravity*dt).multiplyScalar(Math.exp(-drag*dt));
    descentBrake(env,dt);
  }else{
    cruise=damp(cruise,0,4,dt);assistedMotion(env,dt);
  }
  if(!(effect['省燃費']>clock))profile.fuel=Math.max(0,profile.fuel-dt*throttle*(.19+.38*throttle)/(1+cruise*.95)*(boost?1.65:1));
  if(!isParked())flySegment(dt,env);
  if(crash)return;
  speed=velocity.length();
  const parked=isParked(),extend=parked||((onApproach()||speed<145)&&env.clearance<175&&landing.mode!=='lift');
  landing.gear=damp(landing.gear,extend?1:0,6,dt);
  landing.view=damp(landing.view,parked?1:0,parked?2:3.6,dt);
  // Lift the view over the fuselage during descent to keep the ground
  // visible. Ease back towards the horizon just before the gear settles.
  const look=onApproach()?.19+.96*T.MathUtils.smoothstep(env.clearance,17,115):0;
  landing.look=damp(landing.look,look,4,dt);
  for(const j of player.userData.jets){
    j.visible=!parked;
    j.scale.z=(.35+throttle*2.8+cruise*1.5)*(boost?1.65:1)*(1+rng()*.13);
  }
  chase.slerp(player.quaternion,1-Math.exp(-dt*10.5));
  zoom=damp(zoom,clamp(speed/spec.speed,0,1.5),3,dt);
  shake=damp(shake,0,8,dt);
  addTrail(env.air,dt);
  trackProgress(old);
  if(!parked&&keys.Space&&clock>=fireAt){
    shoot(player,spec);fireAt=clock+spec.interval*(effect['連射']>clock?.5:1);
  }
}
// Only the silhouette is visible at formation distance. Keep each aircraft's
// actual loadout for close passes and break-up, including its chosen wing plan.
function formationShip(load,tint,paint){
  const ship=group(scene),full=fighter(load,tint,paint),far=group(ship);
  ship.add(full);
  const [body,wing]=load;
  mesh(far,shapes['h'+body],tint);
  for(const sign of [-1,1]){
    const side=group(far);side.scale.x=sign;
    const foil=mesh(side,shapes['w'+wing],paint??0x91a6bd);
    foil.rotation.y=sweepAngles[wing];
    foil.position.z=wingRoots[wing];
  }
  full.visible=false;ship.userData={full,far};
  return ship;
}
function shoot(obj,s,{pierce=false,salvo=false,seek=false,breaker=false,dir=null,source=null,target:rival=null}={}){
  const mine=obj===player,origin=obj.position.clone();
  // Cruise can exceed the original bolt speed. Retain the ship's forward velocity.
  const style=shotStyle[s.gun]??{},converge=mine&&effect['収束射撃']>clock;
  const track=seek?seekingTarget():null;
  const v=mine?4650*(style.pace??1)+Math.max(0,velocity.dot(facing())):s.turret?2990:2160;
  const reach=(style.reach??1)*(converge?1.3:1);
  let aim=dir||facing();
  if(mine){
    let best=effect['照準拡張']>clock?.925:.982,target;
    for(const e of enemies){
      const diff=e.obj.position.clone().sub(origin),score=diff.clone().normalize().dot(aim);
      if(e.hp<=0||e.depart||diff.length()>4150*reach)continue;
      if(e.capital){
        // Preserve the chosen impact point on large ships.
        const end=origin.clone().addScaledVector(aim,Math.min(v*1.17*reach,8000));
        if(hullIntersection(e,origin,end,0)){best=1;target=null;break}
      }
      if(score>best){best=score;target=e}
    }
    for(const rock of solids){
      const d=rock.pos.clone().sub(origin),range=d.length();
      if(range>5350*reach)continue;
      const score=d.normalize().dot(facing());
      if(score>Math.max(.994,best)){best=score;target=null;aim=d}
    }
    if(track)target=track;
    if(target){
      const d=target.obj.position.clone().sub(origin);
      aim=d.addScaledVector(target.vel,d.length()/v).normalize();
    }
    tone(s.damage*6+420,72,.14);
  }else if(rival){
    const diff=rival.obj.position.clone().sub(origin);
    const lead=diff.clone().addScaledVector(rival.vel,diff.length()/v);
    aim=diff.addScaledVector(rival.vel,lead.length()/v).normalize();
  }else aim=aim.clone().addScaledVector(facing(),speed/v*.69).normalize();
  // Keep the two teams on the bolt until impact. A late hit after a change
  // of target or the shooter's destruction still has the right owner.
  const targetTeam=rival?.team??null;
  const color=mine?(breaker?0xff914d:seek?0xbaff64:pierce?0xffbf42:style.color??0x54faff):rival&&!source.raider?0xffc445:0xff435e;
  const damage=pierce?160:seek?118:breaker?96:mine?Math.round(s.damage*(effect['高出力']>clock?1.6:1)):
    Math.ceil(s.damage*(rival?.43:.29));
  const angles=salvo?[-.18,-.12,-.06,0,.06,.12,.18]:seek||breaker||pierce?[0]:style.arcs??[0];
  pierce=pierce||mine&&effect['貫通連射']>clock;
  angles.forEach((angle,index)=>{
    const d=aim.clone().applyAxisAngle(up.clone().applyQuaternion(obj.quaternion),converge&&!salvo?angle*.08:angle);
    const m=mesh(scene,cube,color,origin,s.turret?V(6,6,115):rival?V(4.5,4.5,89):V(pierce||breaker?4:1.35,breaker?4:1.35,44),false);
    if(angles.length===2)m.position.addScaledVector(V(1,0,0).applyQuaternion(obj.quaternion),index?4:-4);
    m.quaternion.setFromUnitVectors(forward,d);
    halo(m,color,0,0,0,s.turret?5:rival?4:.8);
    shots.push({m,mine,source,targetTeam,d,v,pierce,track,breaker,hit:new Set(),life:mine?seek?1.95:1.17*reach/(style.pace??1):s.turret?2.12:1.65,damage});
  });
}
function strike(e,d,source=null,hit=null){
  const team=e.team;
  if(e.hp<=0||team===source)return;
  if(!source){
    if(hit&&e.capital&&team.raider&&team.order?.kind==='raid')questEvent('raid');
    if(!team.hostile)message((team.armada?'中立艦隊':'中立編隊')+'が自機に敵対しました');
    team.hostile=team.detected=true;
    team.focusUntil=clock+5;
    tone(230,120,.09);
  }else if(!team.raider&&team.counter!==source){
    team.counter=source;
    if(!team.hostile)message((team.armada?'中立艦隊':'中立編隊')+'が反撃を開始');
  }
  e.hp-=e.capital?sectionDamage(e,hit,d,!source):d;
  flash(hit?.point??e.obj.position,e.hp<=0?142:42,e.hp<=0?0xff8227:0xffda78);
  if(e.hp>0)return;
  if(!source){
    profile.kills++;
    if(!e.capital&&team.raider)questEvent('hunt');
    message((e.capital?e.name+'撃沈':'撃墜')+' ＋1 ｜ 緑の破片に接近して回収');
  }else if(!enemies.some(other=>other.team===team&&other.hp>0)){
    message((team.raider?'襲撃':'航行')+(team.armada?'艦隊':'編隊')+'が全滅　｜　スクラップ回収可能');
  }
  tone(110,21,.65,source?clamp(135/e.obj.position.distanceTo(pos()),.008,.13):.22);
  if(e.capital){destroyCapital(e);return}
  e.obj.remove(e.obj.userData.far);
  e.obj.userData.full.visible=true;
  e.obj.updateMatrixWorld();
  const wreck=e.obj.position.clone();
  const chunks=[];e.obj.traverse(m=>{if(m.isMesh&&m.geometry!==plume)chunks.push(m)});
  chunks.forEach((m,i)=>{
    scene.attach(m);
    const vel=V(rng()-.5,rng()-.5,rng()-.5).multiplyScalar(110);
    if(i%5===0){
      halo(m,0x29ff9b,0,0,0,6);scraps.push({m,vel,wreck,life:135});
    }else{
      m.material=sparkMat;
      sparks.push({m,vel,life:.6+rng()});
    }
  });
}
function updateObjects(dt){
  for(const s of shots){
    if(!s.mine&&!s.targetTeam&&effect['防空パルス']>clock){s.life=0;continue}
    const slow=!s.mine&&!s.targetTeam&&effect['低速フィールド']>clock;
    s.life-=dt;
    if(s.track&&s.track.hp>0&&!s.track.depart){
      const target=s.track.obj.position.clone().sub(s.m.position);
      target.addScaledVector(s.track.vel,target.length()/s.v).normalize();
      s.d.lerp(target,1-Math.exp(-dt*14)).normalize();s.m.quaternion.setFromUnitVectors(forward,s.d);
    }
    const previous=s.m.position.clone(),pt=s.m.position.addScaledVector(s.d,s.v*dt*(slow?.19:1));
    const line=new T.Line3(previous,pt),nearest=V();
    if(environment(pt).clearance<0||nearbyBuilding(pt,1)){s.life=0;continue}
    const rock=rockAt(pt,1)||((s.v*dt>55)&&solids.find(r=>
      Math.abs(pt.x-r.pos.x)<r.r+s.v*dt&&line.closestPointToPoint(r.pos,true,nearest).distanceToSquared(r.pos)<(r.r+1)**2));
    if(rock){
      if(s.mine)damageRock(rock,s.damage*(s.breaker?5:1));
      s.life=0;continue;
    }
    if(s.mine||s.targetTeam){
      const hits=[];
      for(const e of enemies){
        if(e.hp<=0||s.hit.has(e)||(s.targetTeam&&e.team!==s.targetTeam))continue;
        const center=e.obj.position;
        if(line.closestPointToPoint(center,true,nearest).distanceToSquared(center)>=(e.radius??46)**2)continue;
        const hit=e.capital?hullIntersection(e,previous,pt,2):{t:line.closestPointToPointParameter(center,true)};
        if(hit)hits.push({e,hit});
      }
      for(const {e,hit} of hits.sort((a,b)=>a.hit.t-b.hit.t)){
        strike(e,s.damage*(s.breaker&&e.capital?3:1),s.source,hit);
        s.hit.add(e);
        if(!s.pierce){s.life=0;break}
      }
    }else if(line.closestPointToPoint(pos(),true,nearest).distanceToSquared(pos())<23**2){hurt(s.damage);s.life=0}
  }
  for(const a of [sparks,scraps])for(const s of a){
    s.life-=dt;s.m.rotateX(2*dt);s.m.rotateY(1.4*dt);
    s.m.position.addScaledVector(s.vel,dt);s.vel.multiplyScalar(Math.exp(-dt*1.9));
    if(a===scraps&&s.m.position.distanceTo(pos())<(effect['広域回収']>clock?800:effect['回収ドローン']>clock?540:116)&&profile.cargo<spec.hold){
      s.life=0;profile.cargo++;questEvent('salvage');tone(750,1450,.22);message(profile.cargo>=spec.hold?'積載上限に到達':'スクラップ回収　計 '+profile.cargo+' 個');
    }
  }
  for(const a of [shots,sparks,scraps,enemies])for(let i=a.length-1;i>=0;i--){
    const o=a[i];if(o.life<=0||o.hp<=0||o.depart){if(a===enemies)retireShip(o);scene.remove(o.m||o.obj);a.splice(i,1)}
  }
}

const places=[stations[0],...planets,...stations.slice(1)];
let activeBase=savedBase(),courseSector=activeBase.sector;
initQuests();
let assist=false,category=0,choice=0,saveAt=0;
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
function drawSight(env){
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
  sectionSight(x,y);
}
function drawHud(){
  slipstream();
  const env=environment(pos()),mini=w<690||h<490,touch=matchMedia('(any-pointer:coarse)').matches;
  landingButton(env,touch);
  if(crash){crashHud();return}
  if(rail){railHUD(mini);return}
  const width=mini?112:164,fs=mini?11:14;
  ctx.fillStyle='#041329a6';ctx.fillRect(9,9,width+20,88);
  function gauge(name,v,max,y,c,decimals=0){
    label(name+' '+(decimals?v.toFixed(decimals)+' L':Math.ceil(v/max*100)+'%'),18,y,c,fs);
    ctx.fillStyle='#385069';ctx.fillRect(18,y+5,width,4);ctx.fillStyle=c;ctx.fillRect(18,y+5,width*v/max,4);
  }
  gauge('耐久',profile.hp,spec.hp,27,profile.hp<40?red:cyan);
  gauge('燃料',profile.fuel,spec.fuel,55,profile.fuel<spec.fuel*.2?red:amber,2);
  label('積荷 '+profile.cargo+'  '+Math.ceil(profile.cargo/spec.hold*100)+'%',18,88,profile.cargo>=spec.hold?amber:green,fs);
  patrolReadout(mini);questHud(mini,env);
  const center=w<380?Math.max(185,w/2):w/2;
  ctx.fillStyle='#04132988';
  ctx.fillRect(center-(mini?44:68),10,mini?88:136,41);
  label(env.alt<AIR_TOP?env.p.name+'  '+(env.gravity/9.81).toFixed(2)+' G':'DEEP SPACE',center,26,cyan,fs,'center');
  label(isParked()?'接地  0 m/s':env.alt<AIR_TOP?'対地 '+Math.round(env.clearance)+' m':'撃墜 '+profile.kills,center,45,'white',fs,'center');
  if(isParked()){parkedHud(env,mini,touch);return}
  const n=places[nav],d=pos().distanceTo(destination(n));
  const bayMarked=bayMarkers(n,mini);
  if(!onApproach()){
    if((assist||!n.pad||d>PAD_RANGE)&&!bayMarked)marker(assist&&itinerary?itinerary.legs[itinerary.index].point:destination(n),'',cyan,11,true);
    courseHUD(env,mini);
  }
  landingBeacon(env,mini);
  label((assist?'AUTO ':'')+n.name+' '+(d/1000).toFixed(2)+'km',w-14,71,cyan,fs,'right');
  for(const rock of solids){
    const delta=rock.pos.clone().sub(pos()),distance=delta.length();
    if(distance<5400&&delta.normalize().dot(facing())>.955)
      marker(rock.pos,(rock.junk?'DEBRIS ':'ROCK ')+Math.ceil(rock.hp/rock.max*100)+'%',rock.junk?green:'#ffe6bb',clamp(h*rock.r/distance*.7,6,45));
  }
  for(const e of enemies){
    const dist=pos().distanceTo(e.obj.position),hostile=e.team.hostile;
    if(e.capital){capitalMarker(e,dist,hostile?red:amber,mini);continue}
    const detail=dist<(e.rival?1400:3100);
    marker(e.obj.position,detail?Math.round(dist)+'m '+Math.ceil(e.hp/e.s.hp*100)+'%':'',hostile?red:amber,clamp(11500/dist,7,25),hostile&&e.team.detected&&!e.rival);
  }
  // Pieces from a wreck stay together in the array. One distant marker
  // expands into individual fragments once the pilot is close enough.
  let marked=null;
  for(const s of scraps){
    const range=s.wreck.distanceTo(pos());
    if(range>2300)continue;
    if(range<280)marker(s.m.position,'',green,4);
    else if(s.wreck!==marked){marked=s.wreck;marker(s.wreck,'',green,7)}
  }
  if(!onApproach()&&landing.look<.1)drawSight(env);
  if(hitAt+.36>clock){ctx.strokeStyle=red;ctx.lineWidth=12;ctx.strokeRect(0,0,w,h)}
  const leftPad=$('touch').firstElementChild;
  let low=h-40;
  if(touch){
    const rect=leftPad.getBoundingClientRect();
    if(rect.right>w/2-(mini?90:128))low=Math.min(low,rect.top-42);
  }
  const mid=w/2;
  drawThrottle(mid,low,mini,touch);
  label(profile.slots.map((k,i)=>(i?'② ':'① ')+k+(effect[k]>clock?' ON':cool[k]>clock?' '+Math.ceil(cool[k]-clock)+'s':' ✓')).join('   '),mid,low+21,'white',fs,'center');
  if(!touch&&!mini){
    label(spec.gun+'  [SPACE]',18,h-22,amber);
    label(w>970?'[N] 目的地  [G] 自動航行  [Esc] メニュー':'[N] 目的地  [G] 自動航行',w-18,h-22,'white',13,'right');
  }
  pilotAlert(env,mini);
}
function screen(id,html){
  resetTouches();mode=id;engineSound();keys={};menu.hidden=id==='flight';$('flight').hidden=!menu.hidden;
  menu.innerHTML=html||'';menu.scrollTop=0;
  ctx.clearRect(0,0,w,h);
}
function title(){
  activeBase=savedBase();
  player.position.set(0,0,0);
  screen('title',`<section><small>◢　PICO ARCADE　 /　 FLIGHT 07</small>
    <h1>ORBIT<br><em>BREAK</em></h1>
    <p>大気圏を越え、12の惑星を翔けろ。<br>15拠点で依頼を受け、愛機を仕立てて艦隊戦へ。</p>
    <div class="row"><button class="primary" id="start">出撃　▶</button>
    <button id="hangar">格納庫</button><button id="help">操作方法</button></div><p><button id="sync">セーブデータ同期</button> <small data-cloud>${orbitSave.status}</small></p>
    <p><small>${baseName(activeBase)}　 /　 ${profile.credits} CR　 /　 ${profile.kills} KILLS</small></p></section>`);
  $('sync').onclick=orbitSave.settings;$('start').onclick=launch;$('hangar').onclick=()=>dock();$('help').onclick=()=>help(true);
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

function prepareFlight(){
  startAudio();tone(210,840,.45);
  flightReset();activeRoute=null;nextGate=0;finishTime=0;
  player.position.set(0,0,-1950);player.rotation.set(0,0,0);clearMotion();
  speed=0;throttle=profile.fuel?.57:0;fall.setScalar(0);assist=false;nav=0;hitAt=-5;effect={};
  waveAt=clock+14+22*rng();
  resume();
}
function courseLaunch(id){
  const course=planets[id].course;
  prepareFlight();questDeparture(true);nav=places.indexOf(planets[id]);
  pos().copy(course.entry);
  const towards=course.gates[0].pos.clone().sub(pos()).normalize().addScaledVector(course.n,.058).normalize();
  player.quaternion.setFromRotationMatrix(new T.Matrix4().lookAt(V(),towards,course.n));
  throttle=.43;clearMotion();urbanize(pos());
  message(w<540?'リングを順に通過　全10ゲート':'光のリングを順番に通過 ・ 全10ゲート');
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
  <p><b>L　着陸／離陸</b>　対地高度3,500 m以下、速度850 m/s以下で「着陸補助」を使えます。各コースの出発点の下には着陸台があります。矢印は機首を基準にした着陸台の方向、距離は水平方向のずれです。もう一度 L を押すか、操縦やスロットル操作で解除します。</p>
  <p>手動でも平らな陸地に着陸できます。機体を水平にして減速し、スロットルを13%以下に。脚を展開して降下速度を抑えます。水面・溶岩・急斜面には着陸できません。駐機中は WASD で視点移動、L または ↑（スマホは＋）で離陸します。</p>
  <p><b>B　格納庫</b>　着陸台で駐機中に B または「格納庫」を押すと入庫できます。3つの軌道コロニーと12の着陸台はどこでも給油、修理、スクラップ売却、装備の交換とセーブが可能です。普通の地面からは入庫できません。</p>
  <p><b>被弾と衝突</b>　被弾すると一時的に操舵が鈍り、機体が傾きます。大気圏では降下しやすいので、早めに機首を上げましょう。かすった場合は跳ね返らず、耐久が減ります。正面衝突で大破するとバリア中でも積荷を失い、セーブ地点に帰還します。</p>
  <p><b>クエスト</b>　各格納庫で最大3件を同時に受注できます。進捗は自動保存され、達成後はどの格納庫でも報酬を受け取れます。輸送では通常出撃し、目的地の格納庫に入ってください。航行メニューから依頼の目的地を選ぶこともできます。</p>
  <p><b>艦隊に会うには</b>　NEXUS の「護送船団の航跡」、HELIX の「孤立した飛行隊」、SOLIS の「双艦隊の激突」のいずれかを受け、発注元から通常出撃します。発進後は速度を控えて、約12秒後に現れる両陣営を探しましょう。</p>
  <p><b>パーツ選択</b>　同じ種類のパーツを D・C・B・A・S の5段階で比較できます。S が最も高い評価です。矢印は装備中のパーツからの変化です。機体全体の評価は、カード下の「機体全体の評価」から確認できます。</p>
  <p><b>宇宙の編隊戦</b>　赤の襲撃編隊は自機や中立編隊を狙います。黄色の中立編隊は攻撃してきた相手にだけ反撃します。自機が中立機に攻撃を当てると、その編隊全体が自機に敵対します。大気圏内に出現するのは中立編隊だけです。</p>
  <p><b>宇宙艦隊</b>　空母は艦載機を発進させ、護衛艦は上下の砲台で応戦します。艦橋は弱点で、外装は頑丈です。格納庫を破壊すると発艦を止め、推進器を損傷させると減速します。砲台は個別に停止できます。</p>
  <p>交戦中は左上に双方の残存数と、編隊の3機または艦隊の3隻の耐久が表示されます。緑のスクラップは誰が撃墜したものでも116m以内で回収できます。撃墜数は自分がとどめを刺したときだけ増えます。</p>
  <p>格納庫の「コースへ出撃」から各惑星のスタート地点へ直行できます。光るリングを順に10個通過すると記録を保存します。燃料と耐久は通常出撃と共通です。大気圏は高度18km、建造物の高さは地表から最大9kmです。</p>
  ${planets.map((p,i)=>`<p><b>${p.name}　${cultures[i].city}</b>　${cultures[i].description}<br>${patrols[p.name].description}</p>`).join('')}
  <p>現地の編隊は街路や橋の下、谷の間を飛びます。交戦中の機体は大気圏の内外を追ってくることがあります。</p>
  <p>自動航行は惑星の裏側からも着陸台の上空へ回り込み、着陸補助に切り替わります。手動で大気圏を出るには機首を上げ、重力に負けない速度で上昇を続けます。コロニーへは正面の「着艦口」から奥に進んでください。誘導が始まると自動で入庫し、出撃時は同じレールから加速します。</p>
  <p><b>建造物の警告</b>　宇宙からも主要な塔が見えます。慣性も含めた進路上に建物が迫ると、赤いマーカーと警告音で知らせます。遠景では概算なので、速度を落として早めに回避してください。</p>
  <p>スクラップの売値は1個 ${scrapPrice} CRです。燃料はスロットルを上げるほど多く消費します。全拠点の給油料金は6 Lごとに1 CRで、端数は切り上げます。</p>
  <p><b>セーブ地点</b>　格納庫の「ここをセーブ地点にする」で再開・救援・大破後に戻る拠点を設定します。初期地点は NEXUS です。装備、所持金、機体状態、記録は自動保存され、再開地点を変えても巻き戻りません。撃墜・大破時は積荷を失います。</p>
  <button class="primary" id="back">戻る</button></section>`);
  $('back').onclick=home?title:pause;
}
function pause(){
  if(crash)return;
  save();
  screen('pause',`<section class="panel"><small>FLIGHT　 /　 PAUSED</small><h2>航行メニュー</h2>
  ${navPanel()}
  <p>自動航行でコロニーに入港するか、惑星の着陸台へ向かいます。手動操作で解除できます。低空では周囲の建物にご注意ください。</p>
  <div class="row"><button class="primary" id="resume">再開</button><button id="guide" ${isParked()?'disabled':''}>自動航行 ${assist?'解除':'開始'}</button>
  ${canVisit()?'<button id="services">格納庫</button>':''}
  <button id="help">操作方法</button><button id="sound">音 ${sound?'ON':'OFF'}</button><button id="rescue">救援要請</button></div>${activeQuests(true)}${patrolBrief()}</section>`);
  menu.querySelectorAll('[data-focus]').forEach(b=>b.onclick=()=>{
    nav=places.indexOf(questInfo(profile.orders[+b.dataset.focus]).focus);assist=false;pause();
  });
  menu.querySelectorAll('[data-nav]').forEach(b=>b.onclick=()=>{nav=+b.dataset.nav;assist=false;pause()});
  if($('services'))$('services').onclick=()=>{resume();visitPad()};
  $('resume').onclick=resume;$('guide').onclick=()=>{resume();press('KeyG');keys.KeyG=false};
  $('help').onclick=()=>help(false);$('sound').onclick=()=>{sound=!sound;pause()};
  $('rescue').onclick=()=>{
    screen('rescue','<section class="panel"><h2>救援を要請しますか？</h2><p>積荷の半分（端数切り上げ）を引き渡し、セーブ地点へ帰還します。燃料が180 L未満なら180 Lまで補給します。</p><div class="row"><button id="yes">救援要請</button><button id="back">戻る</button></div></section>');
    $('yes').onclick=()=>{profile.cargo=Math.floor(profile.cargo/2);profile.fuel=Math.max(180,profile.fuel);dock('救援完了',savedBase())};$('back').onclick=pause;
  };
}

function dock(info='',base=activeBase){
  activeBase=base;courseSector=base.sector;
  flightReset();assist=false;
  for(const burst of bursts)burst.at=-10;
  for(const e of enemies)retireShip(e);
  for(const arr of [enemies,shots,scraps,sparks]){
    for(const o of arr)scene.remove(o.m||o.obj);
    arr.length=0;
  }
  for(const r of ribbons)r.line.visible=false;
  for(const p of planets)p.course.track.visible=false;
  player.position.set(0,0,0);category=0;choice=profile.load[0];hangar(info);
}
// Render the candidate separately; previewing a part never changes the equipped loadout.
const bayScene=new T.Scene(),bayCam=new T.PerspectiveCamera(37,2,.2,150);
bayScene.background=new T.Color(0x061325);
bayScene.fog=new T.FogExp2(0x061325,.014);
bayScene.add(sun.clone(),new T.HemisphereLight(0xe5f6ff,0x7a94d0,1.9));
const rimLamp=new T.DirectionalLight(0x5ac8ff,2.4);
rimLamp.position.set(-2,2,-4);bayScene.add(rimLamp);
const deck=new T.GridHelper(94,47,0x374963,0x19314c);deck.position.y=-3.8;bayScene.add(deck);
function floorMark(radius,width,color,parts=1){
  for(let i=0;i<parts;i++){
    const arc=new T.RingGeometry(radius-width,radius,Math.ceil(100/parts),1,i*2*Math.PI/parts,2*Math.PI/parts*(parts===1?1:.72));
    const path=mesh(bayScene,arc,color,V(0,-3.77,0),V(1,1,1),false);
    path.rotation.x=-Math.PI/2;
  }
}
floorMark(10.6,.055,0x45cbf8);
floorMark(11.3,.21,0x357391,16);
floorMark(9.76,.032,0x4d7895);
const floorShade=new T.Mesh(new T.PlaneGeometry(20,21),new T.MeshBasicMaterial({map:glow,color:0x000511,transparent:true,opacity:.95,depthWrite:false}));
floorShade.rotation.x=-Math.PI/2;floorShade.position.y=-3.71;bayScene.add(floorShade);
for(let i=0;i<16;i++){
  const wall=group(bayScene);wall.rotation.y=i*Math.PI/8;
  box(wall,0x10223c,0,1,-28,11.2,13,.4);
  box(wall,0x1b3351,-3,-1,-27.7,1.4,12,.4);
  box(wall,i%2?0x63b6cd:0x315881,0,.2,-27.4,5,.21,.3,false);
  box(wall,0x33485b,0,-1,-27.4,7,.42,.3);
  box(wall,0x68c4d7,-3,-3,-26,.6,.17,1,false);
}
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
  bayCam.position.setFromSphericalCoords(Math.max(26,29/bayCam.aspect),Math.PI/2-elevation,azimuth);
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
  const candidate=stats(load),cost=fees[category][choice],changed=choice!==profile.load[category];
  const need=Math.ceil(spec.fuel-profile.fuel),small=Math.min(120,need,profile.credits*litresPerCredit),repair=spec.hp-profile.hp;
  const scroll=mode==='dock'?menu.scrollTop:0;
  screen('dock',`<style>
  #menu:has(#preview){padding:2.3vh 2.2vw;background:radial-gradient(ellipse at 28% 36%,#172d4c,#03091c)}
  #menu [data-part],#menu [data-route]{padding:7px 9px}
  #menu [data-part]{flex:1 0 76px}
  #menu [data-route]{display:flex;align-items:center;justify-content:space-between;gap:4px;min-height:37px;width:100%;font-size:13px;text-align:left}
  #menu [data-route] b{letter-spacing:.05em}
  #menu [data-route] small{letter-spacing:0;white-space:nowrap}
  .regions{display:flex;gap:5px;margin-bottom:6px}
  .regions button{flex:1;font:bold 12px monospace;letter-spacing:.08em;padding:8px 3px}
  .routeList{display:grid;gap:5px}
  .baseLine,.saveLine{display:flex;align-items:center;gap:6px;flex-wrap:wrap;justify-content:space-between}
  .baseLine small{color:var(--signal);letter-spacing:.1em}
  .saveLine{background:#06192b;border-left:3px solid var(--signal);padding:7px 9px;margin:7px 0 10px;font-size:12px}
  .saveLine button{padding:6px 9px;font-size:12px;color:#c4fff2;border-color:#49afa5}
  .hangar .status{color:#b3ffdf;font-size:12px}
  .hangar .status:empty{display:none}
  .hangar .status:not(:empty){display:block;margin:5px 0}
  @media(max-width:420px){
    #menu [data-route]{font-size:11px;padding:7px 5px}
    .saveLine button{width:100%}
  }
  .bayTitle{display:flex;justify-content:space-between;align-items:center;gap:8px}
  .bayTitle h2{margin:5px 0}
  #preview{position:static;display:block;width:100%;height:clamp(165px,27vh,295px);cursor:grab;touch-action:none;border-radius:8px}
  #bay{position:relative;margin:12px 0;overflow:hidden;border:1px solid #264b6c;border-radius:9px;background:#061325}
  #bay small{position:absolute;left:12px;bottom:9px;pointer-events:none;letter-spacing:.06em;text-shadow:0 1px 3px #000}
  #bay .modelName{top:10px;bottom:auto;font-size:13px;color:white}
  #menu .hangar{width:min(800px,100%);padding:clamp(13px,2.2vw,26px)}
  #menu .hangar select{padding:7px 9px}
  .service button{flex:auto;padding:8px}
  .stats b{font-size:clamp(13px,1.45vw,16px)}
  .hangar aside{display:contents}
  .hangar{display:flex;flex-direction:column}
  .hangar header{order:0}
  .hangar #bay{order:1}
  .hangar article{order:2;min-width:0}
  .hangar .routes{order:3}
  @media(min-width:960px), (orientation:landscape) and (min-width:690px) and (max-height:520px){
    #menu .hangar{width:min(1140px,100%);display:grid;grid-template-columns:39% minmax(0,1fr);gap:0 18px}
    #menu .hangar header,#menu .hangar article{grid-column:2}
    #menu .hangar #bay{grid-column:1;grid-row:1/4;align-self:start;position:sticky;top:5px;margin:0}
    #preview{height:min(52vh,410px)}
    #menu .hangar .routes{grid-column:2}
  }
  @media(min-width:960px){
    #menu .hangar aside{grid-column:1;grid-row:1/3;display:block;align-self:start;position:sticky;top:2px}
    #menu .hangar #bay{position:relative;top:0}
    #menu .hangar .routes button{width:100%;text-align:left;display:flex;justify-content:space-between;align-items:center;padding:9px 12px}
    #menu .hangar .routes small{margin:0!important}
    #menu .hangar h3{margin-top:12px}
    #menu .hangar [data-cat]{flex:auto;padding:9px 7px}
    #preview{height:min(39vh,310px)}
  }
  @media(max-width:959px) and (orientation:landscape){
    #menu .hangar [data-cat]{padding:7px 6px}
    #menu .hangar [data-part]{flex:1 0 26%}
  }
  @media(max-width:540px){
    #menu .hangar [data-part]{flex:1 0 27%}
    #menu .hangar [data-cat]{flex:1 0 26%}
    #menu .hangar .service button{flex-basis:45%}
  }
  </style><section class="panel hangar" style="--signal:#${(activeBase.glow??activeBase.color).toString(16).padStart(6,'0')}"><header>
  <div class="baseLine"><small>${activeBase.name}　/　${activeBase.pad?activeBase.city+' ・ 着陸台':'軌道コロニー'}</small><button id="quest">クエスト　${questTotal()}</button></div>
  <div class="bayTitle"><h2>格納庫　<b>${profile.credits} CR</b></h2>
  <div class="row"><button id="home">タイトル</button><button id="start" class="primary">出撃　▶</button></div></div>
  <div class="saveLine"><span data-cloud>${orbitSave.status}</span><span>再開地点　<b>${baseName(savedBase())}</b></span>
    <button id="checkpoint">${savedBase()===activeBase?'◆ ここでセーブ':'ここをセーブ地点にする'}</button></div>
  <div class="status" role="status">${saveOK?info:'このブラウザでは保存できません'}</div>
  <div class="row bayStores">積荷 ${profile.cargo} 個　使用率 ${Math.ceil(profile.cargo*100/spec.hold)}%　燃料 ${Math.floor(profile.fuel/spec.fuel*100)}%　耐久 ${Math.ceil(profile.hp/spec.hp*100)}%</div>
  <div class="row service" style="margin-top:9px">
  <button id="sell" ${!profile.cargo?'disabled':''}>全売却 ＋${profile.cargo*scrapPrice} CR（1個 ${scrapPrice} CR）</button>
  <button id="fuel" ${!small?'disabled':''}>給油 ＋${small} L / ${fuelCost(small)} CR</button>
  <button id="full" ${!need||profile.credits<fuelCost(need)?'disabled':''}>満タン ${fuelCost(need)} CR</button>
  <button id="fix" ${!repair||profile.credits<repair?'disabled':''}>全修理 ${repair} CR</button></div>
  </header><aside><div id="bay"><canvas id="preview"></canvas><small class="modelName">${parts[0][load[0]].name}　/　${parts[1][load[1]].name}　/　${parts[2][load[2]].name}</small><small>${changed?'交換プレビュー':'装備中'}　/　ドラッグで回転</small></div>
  <div class="routes">
  <h3>コースへ出撃　／　全10ゲート</h3>
  ${stationPicker()}
  </div></aside>
  <article><h3>装備変更　／　交換のたびに工賃がかかります</h3>
  <div class="row">${categories.map((k,i)=>`<button data-cat="${i}" class="${i===category?'selected':''}">${k}</button>`).join('')}</div>
  <div class="partsGrid">${parts[category].map((p,i)=>`<button data-part="${i}" class="${i===choice?'selected':''}" aria-pressed="${i===choice}"><span>${i===profile.load[category]?'✓ ':''}${p.name}</span><small>${roles[category][i]}</small><small>${fees[category][i]} CR</small></button>`).join('')}</div>
  ${partPreview(category,choice,candidate)}
  <div class="row" style="margin-top:10px"><button id="swap" ${!changed||profile.credits<cost||profile.cargo>candidate.hold?'disabled':''}>交換する　${cost} CR</button>
  <b>${!saveOK?'保存できません':profile.cargo>candidate.hold?'先に積荷を売却してください':changed&&profile.credits<cost?'残高不足':candidate.fuel<profile.fuel?'タンクを超える燃料は失われます':''}</b></div>
  <h3>スキル割り当て　／　装備中のパーツから選択</h3>
  ${profile.slots.map((k,i)=>`<div class="row" style="margin-bottom:6px">${i?'② →':'① ←'}<select aria-label="スキル${i+1}" data-slot="${i}">${spec.skills.map(x=>`<option ${x===k?'selected':''}>${x}</option>`).join('')}</select><span class="slotInfo">${abilityText(k)}　／　再使用まで${skillCycle(k)}</span></div>`).join('')}
  </article></section>`);
  menu.scrollTop=scroll;
  inspectShip(load);
  $('total').ontoggle=e=>{if(e.target.isConnected)totalVisible=e.target.open};
  $('checkpoint').onclick=rememberBase;
  $('quest').onclick=()=>questBoard();
  menu.querySelectorAll('[data-sector]').forEach(b=>b.onclick=()=>{
    courseSector=+b.dataset.sector;hangar();
  });
  menu.querySelectorAll('[data-route]').forEach(b=>b.onclick=()=>courseLaunch(+b.dataset.route));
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
  $('sell').onclick=()=>{const sold=profile.cargo;profile.credits+=sold*scrapPrice;profile.cargo=0;questEvent('market',sold);hangar('売却完了')};
  function refill(q){profile.credits-=fuelCost(q);profile.fuel=Math.min(spec.fuel,profile.fuel+q);hangar('給油完了')}
  $('fuel').onclick=()=>refill(small);$('full').onclick=()=>refill(need);
  $('fix').onclick=()=>{profile.credits-=repair;profile.hp=spec.hp;hangar('修理完了')};
  $('start').onclick=launch;$('home').onclick=title;
}
function press(k){
  if(mode!=='flight'||crash)return;
  if(rail&&k!=='Escape'&&(rail.kind==='in'||!['KeyG','KeyN'].includes(k)))return;
  if(k==='KeyL'){toggleLanding();return}
  if(k==='KeyB'){visitPad();return}
  if(k==='ArrowUp'&&isParked())toggleLanding();
  if(k==='Escape'){pause();return}
  if(k==='KeyN'){nav=(nav+1)%places.length;assist=false}
  if(k==='KeyG'){
    if(isParked()||landing.mode==='lift'){message('離陸後に自動航行できます');return}
    cancelApproach();itinerary=null;assist=!assist;
  }
  if(['KeyW','KeyS','KeyA','KeyD','KeyE','KeyQ','ArrowUp','ArrowDown'].includes(k)){
    assist=false;
    if(onApproach())cancelApproach();
  }
  if(k==='ArrowLeft'||k==='ArrowRight')use(+(k==='ArrowRight'));
  keys[k]=true;
}
onkeydown=e=>{
  if(mode==='flight'){
    e.preventDefault();if(!e.repeat)press(e.code);
  }else if(e.code==='Escape'&&mode==='pause')resume();
  else if(e.code==='Escape'&&mode==='board')hangar();
};
onkeyup=e=>{keys[e.code]=false};
onblur=()=>{if(mode==='flight')pause()};
onpagehide=()=>save(true);$('pause').onclick=pause;$('land').onclick=toggleLanding;$('visit').onclick=visitPad;
// Prevent native text handles and long-press menus without blocking hangar scrolling.
for(const event of ['selectstart','contextmenu','dragstart']){
  document.addEventListener(event,e=>{
    if(!e.target.closest?.('select,option'))e.preventDefault();
  });
}
const held=new Map();
function releaseTouch(id){
  const button=held.get(id);
  if(!button)return;
  held.delete(id);
  if(![...held.values()].includes(button)){
    keys[button.dataset.k]=false;
    button.classList.remove('pressed');
  }
}
function resetTouches(){
  for(const id of held.keys())releaseTouch(id);
}
for(const b of document.querySelectorAll('[data-k]')){
  b.addEventListener('touchstart',e=>e.preventDefault(),{passive:false});
  b.onpointerdown=e=>{
    e.preventDefault();
    held.set(e.pointerId,b);
    b.classList.add('pressed');
    b.setPointerCapture(e.pointerId);
    press(b.dataset.k);
  };
  b.onlostpointercapture=b.onpointercancel=b.onpointerup=e=>releaseTouch(e.pointerId);
}
const flightStart=V();
function step(dt){
  clock+=dt;travel+=dt*speed/790;
  if(crash){advanceWreck(dt);return}
  if(assist&&!rail)steerToBase(dt);
  if(rail){railStep(dt);return}
  flightStart.copy(pos());
  fly(dt);
  if(crash)return;
  ai(dt,flightStart);
  if(crash)return;
  updateObjects(dt);questFlight(dt);
  if(profile.hp<=0)dockAfterLoss('被撃墜');
  else checkDock();
  if(clock>saveAt){save();saveAt=clock+4}
}
function render(t){
  visualTime.value=t;
  if(mode==='dock'){drawPreview();return}
  const home=mode==='title';
  const local=environment(pos());
  landingVisuals(local);
  town.visible=!home&&(skyline.count>0||blocks.some(b=>b.count));
  cam.fov=home?65:59+17*zoom+4*cruise;cam.updateProjectionMatrix();
  renderStations(t,home);
  if(home){
    const backdrop=planets[0].center;
    player.position.copy(backdrop).addScaledVector(backdrop.clone().normalize(),-75000);
    player.rotation.set(.31+.06*Math.cos(t),.62+.12*Math.sin(t*.6),.46);
    cam.position.set(0,8.6,w<h?32:18.1).add(pos());cam.lookAt(pos());
    cam.setViewOffset(w,h,-w*(w<h?0:.21),h*(w<h?-.25:.04),w,h);
  }else{
    const air=local.air;
    cam.clearViewOffset();
    const kick=shake*.47+(effect['加速']>clock?.073:0);
    const extra=clamp(h/w-1.29,0,1.5)*12;
    const offset=V(Math.sin(t*102)*kick,6.5+air*3.05+zoom+extra*.31+Math.cos(t*85)*kick,22.5+zoom*2.35+extra);
    if(landing.look>.001)offset.applyAxisAngle(V(1,0,0),-landing.look);
    cam.position.copy(offset.applyQuaternion(chase)).add(pos());
    cam.quaternion.copy(chase);cam.rotateX(-.057-.125*air-landing.look);
    cam.rotateZ(-bank+kick*.015*Math.sin(t*85));
    landingCamera(local);
  }
  atmosphere();illuminate();renderer.render(scene,cam);
  ctx.clearRect(0,0,w,h);if(mode==='flight')drawHud();
}
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){if(mode==='flight')pause();save(true)}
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
// PICO ARCADE save v1. The shared site ID is a secret, never part of a URL.
const orbitSave=(()=>{
  const endpoint='https://222.228.43.204/v1',game='orbit-break';
  const ID='pico.id.v1',DEVICE='pico.device.v1',attempt='pico.new.attempt.v1';
  const valid=s=>typeof s==='string'&&/^[0-9]{12}$/.test(s);
  const revision=s=>typeof s==='string'&&/^(0|[1-9]\d*)$/.test(s);
  const lock=(key,work)=>navigator.locks?navigator.locks.request(key,work):work();
  let id,dev,key,entry,ready=false,busy,again=false,check=true,timer,status='読込中',blocked=false;
  function show(msg){
    status=msg;
    for(const el of document.querySelectorAll('[data-cloud]'))el.textContent=msg;
  }
  function same(){return (localStorage.getItem(ID)||'')===id}
  let snapshot;
  function current(){
    if(snapshot===localStorage.getItem(key))return true;
    ready=false;location.reload();return false;
  }
  function persist(){
    if(!same()||!current())throw Error();
    const next=JSON.stringify(entry);
    localStorage.setItem(key,next);snapshot=next;
  }
  function encode(){return JSON.stringify({schema:1,profile})}
  function decode(data){
    if(typeof data!=='string'||new TextEncoder().encode(data).length>16384)throw Error();
    const obj=JSON.parse(data),p=obj?.profile;
    if(obj?.schema!==1||!p||!Array.isArray(p.load)||p.load.length!==6||
      !p.load.every((n,i)=>Number.isInteger(n)&&n>=0&&n<parts[i].length))throw Error();
    const s=stats(p.load);
    if(!Array.isArray(p.slots)||p.slots.length!==2||!p.slots.every(x=>s.skills.includes(x))||
      !Number.isFinite(p.credits)||p.credits<0||!['kills','cargo'].every(k=>Number.isSafeInteger(p[k])&&p[k]>=0)||
      !Number.isFinite(p.hp)||p.hp<=0||p.hp>s.hp||p.cargo>s.hold||
      !Number.isFinite(p.fuel)||p.fuel<0||p.fuel>s.fuel||p.fuelRevision!==2||
      (p.checkpoint!==undefined&&!places.some(b=>b.name===p.checkpoint))||
      (p.best!==undefined&&(!p.best||typeof p.best!=='object'||Array.isArray(p.best)||
      Object.entries(p.best).some(([k,v])=>!planets.some(b=>b.name===k)||!Number.isFinite(v)||v<0)))||
      (p.orders!==undefined&&(!Array.isArray(p.orders)||p.orders.length>3))||
      (p.rounds!==undefined&&(!Array.isArray(p.rounds)||p.rounds.length!==places.length||
      !p.rounds.every(n=>Number.isSafeInteger(n)&&n>=0&&n<=1e8))))throw Error();
    return p;
  }
  async function call(op,...fields){
    const body=[op,dev,...fields].join('\n');
    if(body.includes('\0')||new TextEncoder().encode(body).length>16600)throw Error();
    const res=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'text/plain;charset=UTF-8'},
      body,credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',keepalive:op==='put',signal:AbortSignal.timeout(15000)});
    if(res.status!==(op==='new'?201:200))throw Object.assign(Error(),{status:res.status});
    return res.text();
  }
  async function identity(retry=false,input){
    await lock('pico.id.v1',async()=>{
      dev=localStorage.getItem(DEVICE);
      if(!dev){dev=crypto.randomUUID();localStorage.setItem(DEVICE,dev)}
      if(!/^[A-Za-z0-9_-]{16,64}$/.test(dev))throw Error();
      const old=localStorage.getItem(ID);
      if(input){
        if(!same()||!valid(input)||await call('sync',input)!==input||!same())throw Error();
        localStorage.setItem(ID,input);return;
      }
      if(old||(!retry&&localStorage.getItem(attempt)))return;
      localStorage.setItem(attempt,'1');
      const fresh=await call('new');
      if(valid(fresh)&&!localStorage.getItem(ID))localStorage.setItem(ID,fresh);
    });
  }
  async function read(){
    try{
      const raw=await call('get',id,game),cut=raw.indexOf('\n'),rev=raw.slice(0,cut),data=raw.slice(cut+1);
      try{if(cut<1||!revision(rev))throw Error();decode(data)}
      catch{throw Object.assign(Error(),{bad:true})}
      return {rev,data};
    }catch(e){if(e.status===404)return {rev:'0',data:null};throw e}
  }
  function conflict(remote){
    if(mode==='flight')pause();
    return confirm('別の端末またはタブのセーブがあります。\nOK でサーバー版を読み込み、この端末の未送信分を破棄します。\nキャンセルで端末版を保持します。')||
      (confirm('端末版でサーバーのデータを上書きしますか？\nキャンセルすると送信を保留します。')?false:null);
  }
  async function reconcile(start){
    const remote=await read();
    if(!same())return;
    if(remote.data&&remote.data!==entry.data){
      if(!start&&!entry.dirty&&entry.rev!==remote.rev){ready=false;location.reload();return}
      let use=true;
      if(entry.dirty&&entry.rev!==remote.rev){
        use=conflict(remote);
        if(use===null){blocked=true;show('競合・送信保留');return}
      }else if(entry.dirty)use=false;
      if(use){
        entry={...remote,dirty:false};persist();
        if(!start){ready=false;location.reload();return}
      }
    }
    entry.rev=remote.rev;
    entry.dirty=remote.data!==entry.data;
    check=false;persist();
  }
  function flush(){
    if(!ready||!id||blocked||!same())return;
    clearTimeout(timer);
    if(busy){again=true;return busy}
    busy=lock('pico.save.'+game,async()=>{
      try{
        if(!same()||!current())return;
        if(check)await reconcile(false);
        for(let tries=0;ready&&!blocked&&same()&&entry.dirty&&tries<2;tries++){
          const sent=entry.data;
          decode(sent);show('送信中');
          try{
            const rev=await call('put',id,game,entry.rev,sent);
            if(!revision(rev))throw Error();
            entry.rev=rev;entry.dirty=entry.data!==sent;
            if(same())persist();
          }catch(e){
            if(e.status!==409)throw e;
            check=true;await reconcile(false);
          }
        }
        if(!blocked)show(entry.dirty?'送信待ち':'サーバー保存済み');
      }catch(e){
        check=true;blocked=true;
        show(e.bad?'読込データ異常・送信保留':e.status===404?'ID確認が必要':'端末保存・再接続待ち');
        if(!e.bad&&e.status!==404)timer=setTimeout(retry,60000);
      }
    }).finally(()=>{busy=null;if(again){again=false;if(entry.dirty&&!blocked)flush()}});
    return busy;
  }
  function save(force=false){
    if(!ready||!same())return;
    const data=encode();
    if(entry.data!==data){
      entry.data=data;entry.dirty=true;persist();
      if(!blocked)show(id?'送信待ち':'端末保存');
      if(!force&&!blocked&&id){clearTimeout(timer);timer=setTimeout(flush,900)}
    }
    if(force&&entry.dirty&&!blocked)flush();
  }
  function retry(){
    if(!ready||!id||busy)return;
    blocked=false;check=true;flush();
  }
  async function settings(){
    const input=prompt('セーブデータ同期\n現在のIDを控えてください。第三者には教えないでください。\n別の12桁のIDで切替。変更せずOKで再接続'+(!id?'・新規発行':''),id);
    if(input===null)return;
    if(input!==id&&!valid(input)){alert('数字12桁で入力してください');return}
    if(input===id&&id){retry();return}
    try{
      save(true);await busy;
      if(id&&entry.dirty){alert('未送信のセーブがあります。再接続してから切り替えてください。');return}
      if(input&&!id&&entry.dirty&&!confirm('この端末の進行分を入力したIDに移行しますか？ 既存のセーブがある場合は次に選択できます。'))return;
      if(input&&!confirm('参照先を切り替えます。セーブデータは合成されません。'))return;
      await identity(true,input);
      if(!localStorage.getItem(ID))throw Error();
      ready=false;location.reload();
    }catch(e){alert(e.status===404?'IDが存在しないか、一度も保存されていません':'接続できません。現在のデータを維持します。')}
  }
  async function start(){
    screen('loading','<section class="panel">セーブを確認中…</section>');
    try{
      try{await identity()}catch{}
      id=localStorage.getItem(ID)||'';
      if(id&&!valid(id))throw Error();
      key='pico.cache.v1.'+(id||'offline')+'.'+game;
      const offline='pico.cache.v1.offline.'+game;
      const owner=saveKey+'.owner';
      const migrate=!localStorage.getItem(owner);
      let raw=snapshot=localStorage.getItem(key);
      if(!raw&&id&&migrate)raw=localStorage.getItem(offline);
      entry=raw?JSON.parse(raw):{rev:'0',data:encode(),dirty:migrate&&!!localStorage.getItem(saveKey)};
      if(!revision(entry.rev)||typeof entry.dirty!=='boolean')throw Error();
      decode(entry.data);
      if(!id)persist();
      if(id){
        persist();
        if(migrate)localStorage.setItem(owner,'1');
        try{await reconcile(true)}
        catch(e){
          blocked=true;show(e.bad?'読込データ異常・送信保留':'端末保存・再接続待ち');
          if(!e.bad)timer=setTimeout(retry,60000);
        }
      }
      profile=decode(entry.data);spec=stats(profile.load);initQuests();
      scene.remove(player);player=fighter(profile.load);
      activeBase=savedBase();courseSector=activeBase.sector;
      ready=true;
      if(!blocked)show(!id?'端末保存・ID未接続':entry.dirty?'送信待ち':'サーバー保存済み');
      if(id&&entry.dirty)flush();
    }catch{saveOK=false;show('端末データを確認できません・保存停止')}
    title();requestAnimationFrame(frame);
  }
  addEventListener('online',retry);
  addEventListener('storage',e=>{
    if(ready&&!same()){ready=false;location.reload()}
    else if(ready&&e.key===key)current()
  });
  addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
  return {start,save,settings,get status(){return status}};
})();

orbitSave.start();
