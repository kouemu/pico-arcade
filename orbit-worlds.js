'use strict';
// Star chart. Distances here are in kilometres, simulation coordinates in metres.
// Save data refers to the permanent names, never to an array position.
const sectors=[
  {name:'NEXUS',at:[0,0,0],color:0x50eeff},
  {name:'HELIX',at:[-235,42,125],color:0xffac4a},
  {name:'SOLIS',at:[232,-28,137],color:0xd89cff}
];
// Terrain palette (low to high), skyline (wall, trim, light), local course,
// lateral gate offsets and clearances, all in the same record as the world.
const atlas=[
  {name:'AQUA',sector:0,at:[0,-116,-172],r:36,g:14,rough:1690,air:0x58acfa,biome:0,arch:0,
   colors:[0x073670,0x08a9bc,0xe5d79d,0x219665,0x304551],city:'海上都市',glow:0x58ffef,
   description:'群島の間を縫う海峡と、灯台や吊り橋で結ばれた環状の港。',course:'潮風回廊',
   side:[0,0,410,900,240,-720,-990,-260,640,760],height:[910,830,1060,1260,970,900,1360,1250,840,950]},
  {name:'EMBER',sector:0,at:[-225,72,-169],r:28.8,g:26,rough:2210,air:0xff8151,biome:1,arch:1,
   colors:[0xff480d,0x401e29,0x8f3825,0xdd6437,0xfeac52],city:'製錬都市',glow:0xffcf55,
   description:'溶岩の流れる峡谷に、製錬炉と鉱石を積み出すクレーンが並ぶ。',course:'紅蓮アーチ',
   side:[0,0,-500,-890,-360,230,540,640,210,0],height:[970,1090,1570,2090,1710,930,1220,1880,1530,970]},
  {name:'RIME',sector:0,at:[224,88,-182],r:30.4,g:6,rough:2430,air:0x7860dd,biome:2,arch:2,
   colors:[0x192864,0x367cc6,0x75c4ea,0xc5e4ff,0xf4ffff],city:'観測都市',glow:0xed8bff,
   description:'氷河に沿った高低差のある航路。六方向に伸びる結晶塔が目印。',course:'氷晶スラローム',
   side:[0,0,800,1200,150,-1060,-1270,-90,1130,1650],height:[1030,1230,2020,3020,3790,3230,2680,1800,1200,1140]},
  {name:'VERDE',sector:0,at:[21,182,-52],r:32.6,g:11,rough:1940,air:0x57d4c3,biome:3,arch:0,
   colors:[0x123847,0x006350,0x549252,0x8cbf5b,0xd4d2aa],walls:[0x12504c,0xe0f5cd],city:'樹冠都市',glow:0xaaff71,
   description:'苔に覆われた丘を渡り、木のように層を重ねた空中庭園の間を抜ける。',course:'翠嶺庭園',
   side:[0,270,810,1460,930,30,-680,-380,620,1160],height:[980,1100,1370,1780,1580,1210,1020,1360,1790,1940]},
  {name:'DUNE',sector:1,at:[-436,41,37],r:34.8,g:17.5,rough:2050,air:0xf7b65c,biome:4,arch:1,
   colors:[0x573025,0xbd7139,0xe9af5d,0xffde90,0xe29c52],walls:[0x975334,0xffd283],city:'砂都',glow:0x64fffb,
   description:'風紋の刻まれた砂丘と、段状の神殿から突き出す金色の方尖塔。',course:'砂海の門',
   side:[0,-180,-640,-180,770,1410,820,-120,-890,-520],height:[970,890,1160,1420,1570,1240,905,1060,1410,1070]},
  {name:'LUMEN',sector:1,at:[-311,202,175],r:29.6,g:7.8,rough:2620,air:0xc566c6,biome:5,arch:2,
   colors:[0x220e43,0x532572,0xbd4988,0xffaccc,0xffe2f8],walls:[0x67246a,0xffacdc],city:'鏡晶都市',glow:0xffed9c,
   description:'紫水晶の稜線と、対になる尖塔が作る光の扇。長い上りの先に谷が開く。',course:'薄明プリズム',
   side:[0,0,-490,-840,-1290,-850,-130,460,580,0],height:[1080,1440,2070,2780,3370,3500,2990,2250,1500,1090]},
  {name:'TIDAL',sector:1,at:[-172,-155,159],r:38,g:20,rough:1600,air:0x488dc0,biome:0,arch:0,
   colors:[0x120f49,0x284bb6,0xdbcb9a,0x2c7494,0x252744],walls:[0x244184,0xbbdfff],city:'潮汐都市',glow:0xffca69,
   description:'深い群青の海に浮かぶ長い堤と、二本足で大屋根を支える波力発電所。',course:'群青水道',
   side:[0,-225,-760,-1250,-700,190,870,520,-320,-1240],height:[980,875,840,920,1230,1470,1260,990,900,1130]},
  {name:'JASPER',sector:1,at:[-146,67,321],r:31.5,g:23,rough:2470,air:0xe05469,biome:1,arch:1,
   colors:[0xff294e,0x240e2b,0x773048,0xb64953,0xffab85],walls:[0x6c2239,0xff947a],city:'熱交換都市',glow:0x9afff6,
   description:'赤い断層を横切る熱水路に沿って、三連の放熱筒と配管橋が続く。',course:'赤熱断層',
   side:[0,230,800,870,150,-780,-760,60,980,1300],height:[1060,1250,1790,2260,1880,1430,1590,2100,1760,1350]},
  {name:'AURUM',sector:2,at:[432,14,83],r:35.3,g:15.8,rough:2240,air:0xf0ce86,biome:4,arch:1,
   colors:[0x452922,0x94703f,0xceae68,0xf7e4ac,0xfffbee],walls:[0x715529,0xffdc86],city:'集光都市',glow:0xeaffff,
   description:'白金色の段丘に、高い柱と広い反射板が同心円状に並ぶ太陽炉。',course:'白金環道',
   side:[0,120,790,1420,1370,680,-260,-980,-1170,-630],height:[930,1230,1470,1770,2210,1820,1410,1280,1550,1910]},
  {name:'NYX',sector:2,at:[267,161,141],r:29.2,g:4.9,rough:1930,air:0x423786,biome:6,arch:2,
   colors:[0x130e26,0x272045,0x433965,0x8877aa,0xb9acce],walls:[0x323057,0x9289de],city:'夜光都市',glow:0x62ffff,
   description:'青白く光る鉱脈が走る盆地。段状の天文台が周囲のクレーターを縁取る。',course:'夜光クレーター',
   side:[0,0,520,700,0,-970,-1510,-1120,-380,630],height:[900,1270,2130,2490,2040,1420,1200,1760,2330,2490]},
  {name:'CORAL',sector:2,at:[103,-187,129],r:33.5,g:12.4,rough:1780,air:0x6bcdd1,biome:0,arch:0,
   colors:[0x0e5264,0x37ceb3,0xffba98,0xd96568,0x6d3955],walls:[0xc65d64,0xffd7b7],city:'珊瑚都市',glow:0xfff189,
   description:'浅瀬の環礁と、枝分かれした珊瑚のように広がる居住塔。',course:'珊瑚の庭',
   side:[0,-90,-810,-1180,-370,710,1300,1150,280,-450],height:[940,960,990,1300,1660,1490,1150,940,1110,1430]},
  {name:'CIRRUS',sector:2,at:[174,34,342],r:31.8,g:9.4,rough:2750,air:0x8fb4e1,biome:2,arch:2,
   colors:[0x27375d,0x6d8acb,0x9ec8ec,0xdfecf5,0xffffff],walls:[0x516b93,0xd5f2ff],city:'雲上都市',glow:0x83ffff,
   description:'雪の風食稜と、雲間に点在する何層もの円盤型の空港。',course:'巻雲の階段',
   side:[0,190,680,1050,870,100,-790,-1370,-730,180],height:[1100,1490,2220,2710,3380,3130,2590,2110,2350,2860]}
];

// One indexed geodesic grid is shared by every world. The triangle lookup
// uses directions on the unit sphere, independent of relief and radius.
// Only elevations, positions and normals differ between planets.
function worldGrid(detailLevel,collidable){
  const template=new T.IcosahedronGeometry(1,detailLevel);
  const raw=template.attributes.position;
  const vectors=[],lookup=new Map(),index=new Uint16Array(raw.count),v=V();
  const faceCells=new Map(),res=30;
  const cell=(x,y,z)=>(x*80+y)*80+z;
  for(let i=0;i<raw.count;i++){
    v.fromBufferAttribute(raw,i).normalize();
    const key=(Math.round(v.x*1e4)*32768+Math.round(v.y*1e4))*32768+Math.round(v.z*1e4);
    let id=lookup.get(key);
    if(id===undefined){
      id=vectors.length;lookup.set(key,id);vectors.push(v.clone());
    }
    index[i]=id;
    if(collidable&&i%3===2){
      v.add(vectors[index[i-1]]).add(vectors[index[i-2]]).setLength(res).floor();
      const k=cell(v.x,v.y,v.z);
      if(!faceCells.has(k))faceCells.set(k,[]);
      faceCells.get(k).push(i-2);
    }
  }
  template.dispose();lookup.clear();
  const faces=new T.BufferAttribute(index,1);
  function geometry(p){
    const geo=new T.BufferGeometry();
    const position=new T.BufferAttribute(new Float32Array(vectors.length*3),3);
    const elevation=new Float32Array(vectors.length);
    for(let i=0;i<vectors.length;i++){
      const n=vectors[i],h=relief(p,n),r=p.r+h;
      elevation[i]=h/p.rough;position.setXYZ(i,n.x*r,n.y*r,n.z*r);
    }
    geo.setAttribute('position',position);geo.setIndex(faces);
    geo.setAttribute('elevation',new T.BufferAttribute(elevation,1));
    geo.computeVertexNormals();geo.computeBoundingSphere();
    if(collidable){
      const ray=new T.Ray(),hit=V(),mid=V(),a=V(),b=V(),c=V();
      p.surface=(n,normal=null)=>{
        mid.copy(n).multiplyScalar(res).floor();ray.direction.copy(n);
        for(let x=-1;x<=1;x++)for(let y=-1;y<=1;y++)for(let z=-1;z<=1;z++){
          const list=faceCells.get(cell(mid.x+x,mid.y+y,mid.z+z));
          if(!list)continue;
          for(const i of list){
            a.fromBufferAttribute(position,index[i]);
            b.fromBufferAttribute(position,index[i+1]);
            c.fromBufferAttribute(position,index[i+2]);
            if(ray.intersectTriangle(a,b,c,false,hit)){
              if(normal){T.Triangle.getNormal(a,b,c,normal);if(normal.dot(n)<0)normal.negate()}
              return hit.length()-p.r;
            }
          }
        }
        if(normal)normal.copy(n);
        return relief(p,n);
      };
    }
    return geo;
  }
  return geometry;
}

function frontierRelief(p,n,continent,hills,erosion,u,v){
  const {sin,cos,abs,max,atan2}=Math,{x,y,z}=n,smooth=T.MathUtils.smoothstep;
  const angle=atan2(v,n.dot(p.entry)*p.r)*p.r;
  const i=clamp((angle-2850)/1850,0,9),j=Math.floor(i);
  const path=T.MathUtils.lerp(p.side[j],p.side[Math.min(j+1,9)],i-j);
  const approach=(1-smooth(abs(u-path),1110,3000))*(1-smooth(abs(angle-9100),11900,14900));
  const floor=p.biome===0?0:p.biome===1?.025:.145+.032*hills+.025*erosion;
  let height;
  switch(p.name){
    case 'VERDE':{
      const basin=sin(5*x+8*y+3*continent)*cos(z*8-2*hills);
      height=.4+.21*basin+.19*continent+.13*hills+.094*erosion;
      break;
    }
    case 'DUNE':{
      const dune=.5+.5*sin(34*x-21*y+4*sin(5*z)+2.8*continent);
      height=.16+.31*dune*dune+.13*continent+.15*hills+.043*erosion;
      break;
    }
    case 'LUMEN':{
      const ridge=1-abs(cos(21*z+13*y+4*continent));
      height=.12+ridge*ridge*(.52+.3*hills)+.16*abs(erosion)+.29*abs(continent);
      break;
    }
    case 'TIDAL':{
      const wave=sin(24*y-10*z+1.8*continent);
      height=-.21+.27*wave+.26*hills+.29*continent+.12*erosion;
      break;
    }
    case 'JASPER':{
      const seam=abs(cos(10*x-8*y+11*z+1.3*hills));
      height=.032+smooth(seam,.2,.45)*(.45+.22*continent+.2*hills+.09*erosion);
      break;
    }
    case 'AURUM':{
      const terrace=.5+.24*continent+.13*hills+.08*erosion;
      height=terrace-.021*sin(terrace*42)+.06*sin(x*24-19*y);
      break;
    }
    case 'NYX':{
      // A warped lattice of bolide basins with raised rims.
      const d=Math.hypot(sin(x*13+z*4),sin(y*12+z*7+hills));
      height=.11+.29*smooth(d,.25,.85)+.28*Math.exp(-((d-.84)**2)*43)+.1*continent+.09*erosion;
      break;
    }
    case 'CORAL':{
      const reef=abs(cos(12*x-15*z+2*hills)*sin(16*y+1.3*continent));
      height=.27*(1-smooth(abs(reef-.51),.02,.22))+.24*continent+.08*erosion-.086;
      break;
    }
    default:{
      const plume=abs(sin(17*x+12*z+.69*erosion+3*hills));
      height=.21+.25*hills+.48*plume*plume+.13*continent+.06*erosion;
    }
  }
  return p.rough*T.MathUtils.lerp(max(0,height),floor,approach);
}

// The frontier settlements reuse the same instanced materials as the course.
// Trim and roof panels stay cheap, structural members remain solid.
function styleDistrict(p){
  for(let i=0;i<blocks.length;i++){
    let color=structures[i].color;
    if(p.walls){
      if([3,4,5,9,12,17,18,20].includes(i))color=p.glow;
      else color=p.walls[+[1,7,13,16,19].includes(i)];
    }
    blocks[i].material.color.setHex(color);
  }
}
function frontierCity(p,site,build,random){
  const {id}=site;
  const count=id?15:31;
  const angle=random()*Math.PI;
  for(let j=0;j<count;j++){
    const ring=Math.floor(j/6)+1,a=angle+j*2.39996;
    const street=(j%5-2)*423,block=(Math.floor(j/5)-(id?1:2))*445;
    let x=Math.cos(a)*ring*404,z=Math.sin(a)*ring*404;
    if(p.name==='TIDAL'||p.name==='JASPER'){x=street;z=block}
    if(p.name==='DUNE'||p.name==='CIRRUS'){x=street+Math.sin(block*.005)*159;z=block}
    const tall=j===0&&id%5===3;
    const h=tall?4110+random()*4140:215+random()**1.7*(p.arch===2?1780:1070);
    const base=build(x,z);
    if(!base)continue;
    const {place,offset}=base;
    const mast=(type,y,w)=>place(type,y/2-40,w,y+80);
    const bar=(type,y,w,d=22)=>place(type,y,w,d,false);
    switch(p.name){
      case 'VERDE':
        mast(6,h,108);
        for(const f of [.55,.78,1]){
          place(7,h*f,211,41);bar(9,h*f+19,216,8);
          place(8,h*f+33,150,35);
        }
        break;
      case 'DUNE':
        mast(10,h*.36,281);place(13,h*.39,224,h*.21);
        place(1,h*.55,169,h*.17);place(19,h*.8,128,h*.47);
        bar(20,h*1.02,37);
        break;
      case 'LUMEN':
        mast(15,h*.48,142);place(16,h*.8,193,h*.73);
        for(const sign of [-1,1])offset(14,sign*93,h*.39,0,81,h*.9,87);
        bar(18,h*.43,214);
        break;
      case 'TIDAL':
        for(const sign of [-1,1]){
          offset(0,sign*103,h*.5-43,0,67,h+86,122);
          offset(3,sign*103,h*.83,0,69,21,128,false);
        }
        place(1,h,296,67,true,214);
        place(6,h+62,121,91);bar(9,h+110,126,16);
        break;
      case 'JASPER':
        mast(11,h,152);
        for(const sign of [-1,1]){
          offset(13,sign*108,h*.34-48,0,64,h*.68+96,83);
          offset(12,sign*108,h*.68,0,66,34,84,false);
        }
        place(10,h*.61,302,61,true,105);bar(12,h,122,41);
        break;
      case 'AURUM':
        mast(13,h,96);place(7,h,287,35);bar(20,h+22,284,12);
        place(19,h+86,72,148);bar(20,h+165,24,22);
        break;
      case 'NYX':
        mast(15,h*.65,236);place(21,h*.8,155,h*.45);
        for(const f of [.22,.45,.68])bar(18,h*f,241,16);
        place(16,h+90,97,210);bar(17,h+182,36,37);
        break;
      case 'CORAL':
        mast(7,h,91);
        for(let k=0;k<3;k++){
          const dx=Math.cos(k*2.094)*73,dz=Math.sin(k*2.094)*73;
          offset(6,dx,h*(.43+k*.21),dz,119,124,119);
          offset(9,dx,h*(.43+k*.21)+60,dz,124,14,124,false);
        }
        break;
      case 'CIRRUS':
        mast(6,h,76);
        for(const f of [.55,.85,1]){
          place(7,h*f,246,42);bar(9,h*f+18,251,9);
          place(6,h*f+46,133,57);
        }
        break;
    }
  }
}

function orbitalRings(p){
  // Fine, translucent dust bands outside of the playable atmosphere.
  const ring=new T.Mesh(new T.RingGeometry(1,1.42,160),new T.ShaderMaterial({
    side:T.DoubleSide,transparent:true,depthWrite:false,
    uniforms:{baseColor:{value:p.air},glow:{value:new T.Color(p.glow)},strength:{value:.65}},
    vertexShader:`varying vec2 disc;
      void main(){
        disc=position.xy;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`varying vec2 disc;
      uniform vec3 baseColor,glow;
      uniform float strength;
      void main(){
        float r=(length(disc)-1.)/.42;
        float gap=smoothstep(.01,.035,abs(r-.64))*smoothstep(.007,.016,abs(r-.76));
        float fine=.78+.12*sin(302.*r)+.08*sin(773.*r);
        float density=gap*fine*smoothstep(.0,.28,r)*(1.-smoothstep(.84,1.,r));
        gl_FragColor=vec4(mix(baseColor,glow,.36+.29*sin(16.*r)),strength*density);
        #include <colorspace_fragment>
      }`
  }));
  ring.scale.setScalar(p.r+AIR_TOP+6700);ring.position.copy(p.center);
  const normal=V(Math.sin(p.id*.8)*.4,1,Math.cos(p.id*.9)*.42).normalize();
  ring.quaternion.setFromUnitVectors(V(0,0,1),normal);scene.add(ring);
  return ring;
}
