'use strict';
// Stations and landing pads share one inventory, wallet and checkpoint.
function savedBase(){
  return places.find(base=>base.name===profile.checkpoint)??stations[0];
}
function baseName(base){
  return base.name+(base.pad?' 着陸台':'');
}
function canVisit(){
  return isParked()&&landing.kind==='着陸台';
}
function visitPad(){
  if(mode!=='flight'||!canVisit())return;
  const p=environment(pos()).p;
  arriveAt(p);dock(p.name+' 着陸台に入庫しました',p);
}
function rememberBase(){
  const old=profile.checkpoint;
  profile.checkpoint=activeBase.name;
  save();
  if(!saveOK){
    profile.checkpoint=old;
    hangar('保存できません。ブラウザのストレージ設定を確認してください');
    return;
  }
  hangar(baseName(activeBase)+' を再開地点に設定しました');
  tone(410,940,.28);
}
function launch(){
  prepareFlight();nav=places.indexOf(activeBase);questDeparture();
  if(activeBase.pad){
    const p=activeBase;
    const seat=p.pad.top.clone().addScaledVector(p.entry,LEG_HEIGHT);
    player.quaternion.copy(upright(p.entry,p.forward));
    parkShip(seat,p.entry,'着陸台');
    clearMotion();urbanize(pos());
    if(profile.fuel>0)toggleLanding();
    return;
  }
  beginLaunch(activeBase);
}
function courseList(sector){
  return planets.filter(p=>p.sector===sector).map(p=>{
    const record=profile.best?.[p.name];
    const time=Number.isFinite(record)?record.toFixed(2)+' s':'--.-- s';
    return `<button data-route="${p.id}"><span><b>${p.name}</b>　${p.course.name}</span><small>${time}</small></button>`;
  }).join('');
}
function stationPicker(){
  return `<div class="regions">${stations.map(s=>
    `<button data-sector="${s.sector}" class="${courseSector===s.sector?'selected':''}">${s.name}</button>`).join('')}
    </div><div class="routeList">${courseList(courseSector)}</div>`;
}
function navPanel(){
  const target=places[nav];
  function card(p){
    const i=places.indexOf(p),km=pos().distanceTo(destination(p))/1000;
    const text=p.pad?(p.g/9.81).toFixed(2)+' G':'コロニー';
    return `<button data-nav="${i}" class="${i===nav?'selected':''}" aria-pressed="${i===nav}">
      <span>${p.name}</span><small>${km.toFixed(1)} km</small><span>${text}${p===savedBase()?' ◆':''}</span></button>`;
  }
  return `<div class="navSummary"><span>目的地　<b>${baseName(target)}</b></span><span>◆ 再開地点　${baseName(savedBase())}</span></div>
    <div class="navGrid">${stations.map(s=>'<div>'+card(s)+planets.filter(p=>p.sector===s.sector).map(card).join('')+'</div>').join('')}</div>`;
}

// An arrival gate above the local pad makes a destination useful from either
// side of the planet. Each subsequent leg is flown with the normal controller.
let itinerary=null;
function destination(base){
  return base.pad?.top??base.mouth;
}
function makeItinerary(target){
  const here=pos().clone(),local=environment(here),legs=[];
  const add=(point,kind='transfer')=>legs.push({point,kind});
  const parkingHeight=AIR_TOP+9200;
  let start=here;
  const nearPad=local.p===target&&here.distanceTo(target.pad.top)<parkingHeight+1000&&
    here.clone().sub(target.pad.top).projectOnPlane(target.entry).length()<420;
  if(!nearPad){
    for(const s of stations){
      const local=portLocal(s,here);
      if(local.length()<3400&&-local.z>1000&&Math.abs(local.x)<760){
        start=s.approach.clone();if(s!==target)add(start,'exit');break;
      }
    }
    if(local.alt<parkingHeight){
      start=local.p.center.clone().addScaledVector(local.n,local.p.r+parkingHeight);
      add(start,'ascent');
    }
    const end=target.pad?target.pad.top.clone().addScaledVector(target.entry,parkingHeight):target.approach;
    const avoid=planets.map(p=>({at:p.center,r:p.r+AIR_TOP+2600,buffer:6900}));
    for(const s of stations)avoid.push({at:s.center,r:3190,buffer:2200});
    // The turning ship cuts the previous corner. Leave room for that
    // drift as well as for the rock's visible radius at cruising speed.
    for(const rock of solids)avoid.push({at:rock.pos,r:rock.r+1750,buffer:1850});
    // Split only the legs whose interiors cross a protected radius. The
    // inserted point is on the near side of the body, clear of its skyline.
    function path(a,b,depth){
      const d=b.clone().sub(a),length=d.length();
      if(length<10||depth>8)return;
      d.divideScalar(length);
      let first=length,turn=null;
      for(const {at,r,buffer} of avoid){
        const delta=at.clone().sub(a),along=delta.dot(d);
        if(along<=0||along>=first)continue;
        const normal=delta.addScaledVector(d,-along).negate();
        if(normal.lengthSq()>=r*r)continue;
        if(normal.lengthSq()<1)normal.copy(tangentHeading(up,d));
        first=along;turn=at.clone().addScaledVector(normal.normalize(),r+buffer);
      }
      if(!turn)return;
      path(a,turn,depth+1);add(turn,'bypass');path(turn,b,depth+1);
    }
    path(start,end,0);
    add(end,target.pad?'arrival':'colony');
  }
  if(target.pad)add(target.pad.top.clone().addScaledVector(target.entry,1550),'final');
  return {target,legs,index:0};
}
function steerToBase(dt){
  const target=places[nav];
  if(!itinerary||itinerary.target!==target)itinerary=makeItinerary(target);
  const route=itinerary;
  let leg=route.legs[route.index],delta=leg.point.clone().sub(pos());
  while(route.index+1<route.legs.length&&delta.length()<(leg.kind==='arrival'?410:leg.kind==='bypass'?350:260)){
    leg=route.legs[++route.index];delta=leg.point.clone().sub(pos());
  }
  const range=delta.length();
  if(leg.kind==='colony'&&range<460){
    enterBay(target,true);return;
  }
  if(leg.kind==='final'&&range<1040&&speed<800){
    assist=false;
    toggleLanding();
    if(onApproach()){
      landing.site.heading=target.forward.clone();
      message('着陸台へ自動進入');
    }
    return;
  }
  const aim=delta.normalize();
  const q=new T.Quaternion().setFromUnitVectors(facing(),aim).multiply(player.quaternion);
  player.quaternion.rotateTowards(q,dt*rad*Math.min(spec.pitch,spec.yaw));
  const aligned=facing().dot(aim)>.9;
  const cap=leg.kind==='final'?.72:1;
  const slow=spec.speed*5.1*1.42;
  throttle=aligned?clamp(range/slow,leg.kind==='ascent'?.45:.18,cap):0;
  // Let the guidance thrusters hold altitude while turning away from a pad.
  if(!aligned&&profile.fuel>0&&leg.kind==='ascent'){
    const env=environment(pos());
    if(env.clearance<980){
      const down=-fall.dot(env.n);
      if(down>0)fall.addScaledVector(env.n,Math.min(down,(env.gravity+55)*dt));
      profile.fuel=Math.max(0,profile.fuel-.043*dt);
    }
  }
}
