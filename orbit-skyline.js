'use strict';
// The near and far views consume precisely the same sequence of buildings.
function districtBuildings(p,site,build){
  let state=7919+site.id*6517;
  const next=()=>{state=state*16807%2147483647;return state/2147483647};
  if(p.id<3)neighborhoods[p.arch](site,build,next);
  else frontierCity(p,site,build,next);
}
const distantHazards=[],outlineShapes=[];
function makeSkyline(){
  outlineShapes.push(new T.CylinderGeometry(.45,.51,1,8),
    new T.CylinderGeometry(.37,.55,1,5),new T.CylinderGeometry(.14,.57,1,6));
  const surface=new T.MeshLambertMaterial({color:0xffffff,emissive:0x64f3ff});
  surface.onBeforeCompile=shader=>{
    shader.vertexShader='varying float towerLevel;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\n towerLevel = position.y + .5;');
    shader.fragmentShader='varying float towerLevel;\n'+shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',`
       #include <emissivemap_fragment>
       float blend = 1.0 - smoothstep(.06,.35,fwidth(towerLevel));
       float band = smoothstep(.79,.84,fract(towerLevel*6.0));
       diffuseColor.rgb *= (.62 + .49*towerLevel);
       totalEmissiveRadiance *= .016 + .085*band*blend + .54*smoothstep(.952,1.,towerLevel);`);
  };
  const skyline=new T.InstancedMesh(outlineShapes[0],surface,9600);
  skyline.frustumCulled=false;skyline.count=0;town.add(skyline);
  return skyline;
}
let skylinePlanet=null;
const cityOutline=new Map();
function resetSkyline(p){
  if(p===skylinePlanet)return;
  cityOutline.clear();skylinePlanet=p;
  skyline.geometry=outlineShapes[p.arch];
  skyline.material.emissive.setHex(p.glow??[0x7cfaff,0xff8627,0xe38aff][p.arch]);
  skyline.material.color.setHex(p.walls?.[0]??[0x3786ab,0x824537,0x6064bb][p.arch]);
}
// A distant site stores just a compact outline per building, not its trim.
// Resolve positions only once, and only when the projected height is significant.
function distantBuildings(p,site,range,matrix){
  const id=site.id;
  if(range>41000&&(p.id===0?id%6!==0:p.id===1?id%6!==3:p.id===2?id%4!==2:id%5!==3))return;
  let list=cityOutline.get(site);
  if(!list){
    list=[];
    districtBuildings(p,site,(x,z)=>{
      const tower={x,z,width:0,top:0};
      function offset(type,dx,y,dz,w,h,d,solid=true){
        if(!solid)return;
        tower.top=Math.min(HEIGHT_CAP,Math.max(tower.top,y+h*.5));
        tower.width=Math.max(tower.width,Math.max(w,d)+Math.max(Math.abs(dx),Math.abs(dz))*2);
      }
      list.push(tower);
      return {offset,place:(t,y,w,h,solid=true,d=w)=>offset(t,0,y,0,w,h,d,solid)};
    });
    list=list.filter(t=>t.top>230).sort((a,b)=>b.top-a.top);
    cityOutline.set(site,list);
  }
  const minimum=240+.029*(range-15300)+Math.max(0,range-35500)*.092;
  for(const b of list){
    if(b.top<minimum||skyline.count>=skyline.instanceMatrix.count)break;
    if(!b.transform){
      const n=site.origin.clone().addScaledVector(site.east,b.x).addScaledVector(site.north,b.z).sub(p.center).normalize();
      const at=p.center.clone().addScaledVector(n,p.r+p.surface(n));
      b.skip=blockedByCourse(p,at);
      at.addScaledVector(n,b.top*.5-58);
      const dx=clamp(b.width*.84,84,285);
      b.transform=matrix.compose(at,upright(n,site.north),V(dx,b.top+116,dx)).clone();
      b.bound={center:at,axis:n,height:b.top*.5+58,r:dx*.52};
    }
    if(b.skip)continue;
    skyline.setMatrixAt(skyline.count++,b.transform);
    if(range<39500)distantHazards.push(b.bound);
  }
}
// These conservative cylinders only extend the advisory. Real impacts
// still use the detailed blocks. Clip the velocity ray against the height
// and the radial footprint separately so crossing over a roof stays safe.
function distantDanger(ray,limit){
  const gap=V(),motion=V();
  for(const {center,axis,height,r} of distantHazards){
    gap.copy(pos()).sub(center);
    const y=gap.dot(axis),dy=ray.dot(axis);
    let start=0,end=limit;
    if(Math.abs(dy)<1e-6){if(Math.abs(y)>height+24)continue}
    else{
      const a=(-height-24-y)/dy,b=(height+24-y)/dy;
      start=Math.max(0,Math.min(a,b));end=Math.min(limit,Math.max(a,b));
      if(start>end)continue;
    }
    gap.addScaledVector(axis,-y);
    motion.copy(ray).addScaledVector(axis,-dy);
    const a=motion.lengthSq(),b=gap.dot(motion),c=gap.lengthSq()-(r+24)**2;
    if(a<1e-10){if(c<=0)limit=start;continue}
    const disc=b*b-a*c;
    if(disc<0)continue;
    const t=(-b-Math.sqrt(disc))/a;
    if(t<=end&&(-b+Math.sqrt(disc))/a>=start)limit=Math.max(start,t);
  }
  return limit;
}
// Warn along the velocity vector, even while the nose points away from it.
const terrainAlarm={next:0,dist:0,soundAt:0,point:null};
function towerWarning(env){
  const state=terrainAlarm;
  if(env.alt>43000||speed<90||onApproach()||landing.mode!=='free'||(!towerIndex.size&&!distantHazards.length)){
    state.dist=0;return 0;
  }
  if(state.next>clock)return state.dist;
  state.next=clock+.08;state.dist=0;
  const v=velocity.clone().add(fall),rate=v.length();
  if(rate<100)return 0;
  const limit=Math.min(31000,rate*4.8),probe=V();
  if(env.alt>limit+HEIGHT_CAP+env.p.rough+500)return 0;
  v.divideScalar(rate);
  let nearest=limit;
  if(towerIndex.size)for(let d=18;d<Math.min(14400,limit);d+=39){
    probe.copy(pos()).addScaledVector(v,d);
    if(nearbyBuilding(probe,27)){nearest=d;break}
  }
  if(nearest>5300)nearest=distantDanger(v,nearest);
  if(nearest===limit)return 0;
  state.point=probe.copy(pos()).addScaledVector(v,nearest);state.dist=Math.round(nearest);
  if(clock>=state.soundAt){tone(920,410,.12,.054);state.soundAt=clock+(nearest/rate<1.7?.33:1.1)}
  return state.dist;
}
