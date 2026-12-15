'use strict';
// Local -Z is the bow. Each colored outer plate shares a reference frame
// with the damage volumes and the carrier's open launch channel.
const hullPlans=new Map();
function fleetPlan(carrier,raider){
  const key=Number(carrier)*2+Number(raider);
  if(hullPlans.has(key))return hullPlans.get(key);
  const root=new T.Group(),zones=[],mounts=[];
  const paint=raider?0x874053:0xa7c2d8,steel=raider?0x442a40:0x435b7c,
    armor=raider?0xd63449:0xe89135,light=raider?0xff4353:0xffc547,
    spine=0x18263f,ice=0xa1fbff,window=0xffefab;
  function zone(type,power,x,y,z,w,h,d,limit=0){
    const part={type,power,at:V(x,y,z),half:V(w*.5,h*.5,d*.5),limit};
    zones.push(part);return part;
  }
  function slab(c,x,y,z,w,h,d,lit=true){return box(root,c,x,y,z,w,h,d,lit)}
  function core(type,power,c,x,y,z,w,h,d,limit){
    slab(c,x,y,z,w,h,d);return zone(type,power,x,y,z,w,h,d,limit);
  }
  function bridge(x,y,z,r){
    core('艦橋',2.45,steel,x,y+26*r,z,68*r,60*r,69*r);
    core('艦橋',2.45,paint,x,y+59*r,z-9*r,126*r,28*r,78*r);
    slab(window,x,y+59*r,z-49*r,110*r,9*r,6*r,false);
    slab(spine,x,y+78*r,z-5*r,85*r,12*r,53*r);
    for(const sign of [-1,1]){
      slab(ice,x+sign*63*r,y+59*r,z-11*r,4*r,8*r,52*r,false);
      slab(spine,x+sign*26*r,y+101*r,z,5*r,54*r,6*r);
      slab(light,x+sign*26*r,y+131*r,z,6*r,9*r,7*r,false);
    }
    slab(armor,x,y+99*r,z,51*r,9*r,8*r);
    for(let j=0;j<7;j++)slab(spine,x+(j-3)*15*r,y+59*r,z-53*r,2*r,11*r,3*r);
    for(let j=0;j<3;j++){
      slab(spine,x,y+(12+j*12)*r,z-36*r,69*r,8*r,6*r);
      slab(ice,x,y+(12+j*12)*r,z-40*r,48*r,2*r,3*r,false);
    }
  }
  function engine(x,y,z,r){
    core('推進器',1.85,spine,x,y,z,53*r,51*r,58*r,135);
    slab(0x308aff,x,y,z+30*r,41*r,37*r,4*r,false);
    slab(ice,x,y,z+34*r,29*r,25*r,6*r,false);
    halo(root,0x52beff,x,y,z+42*r,155*r);
  }
  if(carrier){
    // Two outrigger hangars and a recessed, center-line catapult.
    mesh(root,loft('flight-deck',[[-466,39,10,-26],[-345,122,27,-29],[192,175,48,-41],[391,130,33,-44]]),steel);
    core('格納庫',1.55,spine,0,-4,-114,155,12,696,230);
    zone('船体',1,0,-51,12,229,66,742);
    core('船体',1,steel,0,16,213,191,127,296);
    slab(armor,0,85,216,171,14,251);
    bridge(0,91,203,1.08);
    core('格納庫',1.55,spine,0,33,56,134,82,23,230);
    slab(ice,0,69,42,123,4,6,false);
    for(let j=0;j<7;j++){
      slab(0x8397ae,0,j*9+6,42,112,4,3);
      slab(window,0,3,-44-j*61,4,2,29,false);
    }
    for(const sign of [-1,1]){
      const x=sign*147;
      mesh(root,loft('bay-pod',[[-446,25,23],[-341,57,50],[213,65,63],[400,50,44]]),paint,V(x,12,0));
      zone('船体',1,x,12,-9,111,99,805);
      core('外装',.54,armor,sign*202,11,39,31,87,622);
      core('外装',.54,steel,sign*156,74,153,111,22,350);
      slab(spine,x,54,-202,76,16,270);
      slab(armor,x,64,-236,68,6,157);
      slab(light,x,63,-313,55,6,9,false);
      // Recessed maintenance plates, roof lights and a lit launch apron.
      for(let j=0;j<6;j++){
        const z=-295+j*51;
        slab(steel,x,66,z,52,4,38);
        slab(paint,x,69,z,43,4,27);
        slab(window,x+sign*20,72,z,4,2,20,false);
        slab(spine,sign*89,9,z,13,34,38);
        slab(ice,sign*81,15,z,3,4,32,false);
        slab(armor,sign*101,-53,z,44,11,32);
        slab(steel,sign*56,-72,z+133,87,15,42);
      }
      for(let j=0;j<8;j++){
        slab(steel,sign*30,2,-66-j*48,42,2,44);
        slab(0x91c7d9,sign*30,3.2,-66-j*48,27,1,32);
        slab(spine,sign*115,18,-331-j*10,5,27,4);
      }
      for(let j=0;j<3;j++){
        slab(light,sign*24,3.9,-385-j*22,48,2,6,false).rotation.y=-sign*.4;
        slab(paint,sign*211,42,-192+j*22,28,34,8);
      }
      slab(light,sign*216,23,45,5,5,575,false);
      slab(ice,sign*63,3,-195,5,3,512,false);
      slab(0x70efff,sign*55,35,42,6,65,5,false);
      for(let j=0;j<10;j++){
        const z=290-60*j;
        slab(steel,sign*219,-3,z,9,57,34);
        slab(window,sign*224,6,z,3,4,26,false);
        slab(spine,sign*144,85,300-30*j,84,8,11);
        slab(0x89edff,sign*64,6,-22-45*j,9,4,8,false);
      }
      for(const y of [38,-26])engine(x,y,417,1.15);
      engine(51*sign,-14,379,1.5);
      halo(root,light,x,0,-445,76);
    }
  }else{
    mesh(root,loft('escort',[[-239,8,8],[-167,41,30],[-57,72,47],[133,67,43],[186,51,32]]),paint);
    zone('船体',1,0,0,6,104,73,355);
    zone('外装',.54,0,0,-194,45,35,74);
    bridge(0,43,24,.6);
    for(const sign of [-1,1]){
      core('外装',.54,armor,sign*66,0,36,29,61,216);
      slab(steel,sign*82,0,43,8,41,167);
      slab(light,sign*86,8,41,4,6,140,false);
      slab(spine,sign*36,25,-100,13,18,131);
      slab(ice,sign*36,35,-100,6,4,113,false);
      for(let j=0;j<6;j++){
        slab(spine,sign*47,39,-54+j*29,27,7,24);
        slab(steel,sign*47,43,-54+j*29,24,4,20);
        slab(paint,sign*47,46,-54+j*29,21,3,5);
        slab(spine,sign*34,-39,-54+j*29,15,9,15);
      }
      for(let j=0;j<4;j++){
        slab(spine,sign*14,27,-133-j*12,19,5,8);
        slab(light,sign*35,32,74+j*15,7,4,9,false);
      }
      slab(paint,sign*78,32,48,13,6,164);
      slab(ice,sign*78,36,48,5,3,136,false);
      for(let i=0;i<7;i++)slab(window,sign*87,-8,99-i*21,3,5,13,false);
      engine(sign*32,0,193,.95);
      for(const z of [-99,123]){
        const y=sign*46;
        slab(steel,0,y,z,62,15,55);
        const turret=zone('砲台',1.65,0,y+sign*22,z,58,39,58,78);
        turret.mount=mounts.length;mounts.push(turret.at);
      }
    }
    slab(armor,0,0,-192,32,21,78);
    slab(light,0,11,-193,6,6,74,false);
  }
  bakePanels(root);
  const plan={root,zones,mounts,light,armor};
  hullPlans.set(key,plan);return plan;
}
function addCapital(team,slot,offset){
  const carrier=!slot,plan=fleetPlan(carrier,team.raider);
  const obj=plan.root.clone(),heading=team.dir.clone(),hp=carrier?1450:690;
  obj.position.copy(team.anchor).add(offset);
  obj.quaternion.setFromRotationMatrix(new T.Matrix4().lookAt(V(),heading,team.top));
  scene.add(obj);
  const mounts=plan.mounts.map((at,i)=>{
    const head=group(obj);
    head.position.copy(at);
    box(head,0x253452,0,0,0,48,32,46);
    box(head,plan.armor,0,15,0,42,8,35);
    for(const side of [-1,1]){
      box(head,0x526984,side*12,0,-34,9,11,57);
      box(head,plan.light,side*12,0,-64,8,9,5,false);
    }
    bakePanels(head);
    return {head,next:clock+1.7+i*.43+1.4*rng()};
  });
  enemies.push({obj,team,heading,offset,slot,s:{hp},hp,vel:heading.clone().multiplyScalar(86),
    name:carrier?'宇宙空母':'護衛艦',capital:carrier?'carrier':'escort',radius:carrier?545:270,
    inverse:obj.quaternion.clone().invert(),zones:plan.zones,mounts,damage:new Map(),stage:'艦隊航行',
    launches:0,launchAt:clock+5+4*rng(),rival:null,volleyAt:0});
}
function createFleet(team){
  team.armada=true;
  team.top=team.dir.clone().cross(team.side).normalize();
  addCapital(team,0,V());
  for(const slot of [-1,1]){
    const offset=team.side.clone().multiplyScalar(slot*880).addScaledVector(team.dir,680).addScaledVector(team.top,slot*210);
    addCapital(team,slot,offset);
  }
}
function flyOffDeck(carrier){
  const {team,obj:parent}=carrier,slot=++carrier.launches+1;
  const load=patrolLoad(null,slot),s=stats(load);
  const obj=formationShip(load,team.raider?0xff304b:0xffb434);
  obj.scale.setScalar(2.6);
  obj.position.copy(V(0,25,-50).applyQuaternion(parent.quaternion)).add(parent.position);
  obj.quaternion.copy(parent.quaternion);
  const heading=carrier.heading.clone(),phase=rng()*Math.PI*2;
  const offset=team.side.clone().multiplyScalar((slot%2?1:-1)*470).addScaledVector(team.dir,1150+slot*110);
  enemies.push({obj,team,slot,load,s,hp:s.hp,offset,phase,heading,vel:heading.clone().multiplyScalar(585),
    deck:carrier,releaseAt:clock+1.2,fire:clock+2.5,rival:null,volleyAt:clock+1.55,burst:0,breakUntil:0,
    speed:585,bank:0,replan:0,passUntil:0,passSide:slot%2?1:-1,stage:'空母から発艦'});
  carrier.launchAt=clock+14+10*rng();
  flash(obj.position,67,0x83faff);
}
// Clip the entire movement segment to each oriented section of the hull.
// Keep the nearest surface so that a shot can't skip armor at cruise speed.
const hullAxes=['x','y','z'];
function hullIntersection(e,from,to,pad=0,before=e.obj.position){
  const origin=from.clone().sub(before).applyQuaternion(e.inverse);
  const motion=to.clone().sub(e.obj.position).applyQuaternion(e.inverse).sub(origin);
  let front=1,zone,face,sign;
  volume:for(const part of e.zones){
    if(part.mount!==undefined&&e.mounts[part.mount].lost)continue;
    let near=-Infinity,far=front,axis,normal;
    for(const k of hullAxes){
      const width=part.half[k]+pad,at=origin[k]-part.at[k],v=motion[k];
      if(Math.abs(v)<1e-8){if(Math.abs(at)>width)continue volume;continue}
      const a=(-width-at)/v,b=(width-at)/v;
      if(Math.min(a,b)>near){near=Math.min(a,b);axis=k;normal=v<0?1:-1}
      far=Math.min(far,Math.max(a,b));
      if(near>far||far<0)continue volume;
    }
    if(near<0){
      // Already grazing an expanded box. Use the nearest outer face, so
      // pulling clear of it cannot register as a head-on impact.
      let depth=Infinity;
      for(const k of hullAxes){
        const d=origin[k]-part.at[k],gap=part.half[k]+pad-Math.abs(d);
        if(gap<depth){depth=gap;axis=k;normal=Math.sign(d)||1}
      }
    }
    front=Math.max(0,near);zone=part;face=axis;sign=normal;
  }
  if(!zone)return null;
  const normal=V();if(face)normal[face]=sign;
  return {t:front,zone,point:from.clone().lerp(to,front),normal:normal.applyQuaternion(e.obj.quaternion)};
}
function sectionDamage(e,hit,amount,byPlayer){
  if(!hit)return amount;
  const {zone,point}=hit,{type,power,limit}=zone;
  const total=amount*power;
  let disabled=false;
  if(limit){
    const key=type==='格納庫'?type:zone;
    const prev=e.damage.get(key)??0;
    e.damage.set(key,prev+total);
    if(prev<limit&&prev+total>=limit){
      disabled=true;
      if(byPlayer&&e.team.raider)questEvent('disable');
      const scorch=group(e.obj);
      scorch.position.copy(point).sub(e.obj.position).applyQuaternion(e.inverse);
      mesh(scorch,sphere,0x25182b,V(),V(27,20,26));
      for(const x of [-14,7,14]){
        const shard=box(scorch,0xff711b,x,11,x,5,25,5,false);shard.rotation.z=x*.1;
      }
      halo(scorch,0xff470e,0,5,0,108);
      if(type==='砲台'){
        const mount=e.mounts[zone.mount];mount.head.visible=false;mount.lost=true;
      }else if(type==='格納庫')e.noLaunch=true;
      else if(type==='推進器')e.drift=true;
      flash(point,163,0xff703a);
    }
  }
  if(byPlayer){
    e.confirmed=clock+.82;
    e.section=type+(disabled?' 停止':power>1?' 弱点':power<1?' 装甲':' 命中');
    if(disabled)message(e.name+'　'+type+'を破壊');
  }
  return total;
}
function destroyCapital(e){
  const {obj,zones}=e,wreck=obj.position.clone();
  const count=e.capital==='carrier'?28:15;
  for(let i=0;i<count;i++){
    const z=zones[i%zones.length],start=z.at.clone().applyQuaternion(obj.quaternion).add(wreck);
    const m=mesh(scene,cube,i%2?0x78b1c4:0x47546f,start,V(11+rng()*13,7,24+rng()*35));
    m.quaternion.copy(obj.quaternion);
    const vel=V(rng()-.5,rng()-.5,rng()-.5).multiplyScalar(340).addScaledVector(e.vel,.56);
    halo(m,0x29ff9b,0,0,0,7);
    scraps.push({m,vel,wreck,life:135});
    if(i%4===0)flash(start,235+rng()*111,i%8?0xff5f17:0xffcb63);
  }
}
// Independently slew the four mounts. Give each a target in its own
// hemisphere. The neutral team never reassigns counter-fire to the player.
function coverFleet(e,dt,viewer){
  const {obj,team,rival}=e;
  if(!rival&&(!team.detected||viewer.alt<AIR_TOP))return;
  const top=up.clone().applyQuaternion(obj.quaternion);
  for(const [i,m] of e.mounts.entries()){
    if(m.lost)continue;
    const start=m.head.position.clone().applyQuaternion(obj.quaternion).add(obj.position);
    const side=Math.sign(m.head.position.y);
    let target=null,best=Infinity;
    if(rival){
      for(const other of enemies){
        if(other.team!==rival.team||other.hp<=0||other.depart||other.deck||other.region?.alt<AIR_TOP)continue;
        const delta=other.obj.position.clone().sub(start),d=delta.length();
        if(d>5670||side*top.dot(delta)<-.094*d)continue;
        const score=d*(other===m.target?.8:1)*(other.slot===i-1?.75:1);
        if(score<best){best=score;target=other}
      }
      if(!target)continue;
    }else if(e.distance>4200)continue;
    m.target=target;
    const dir=(target?target.obj.position:pos()).clone().sub(start);
    if(side*top.dot(dir)<-.094*dir.length())continue;
    const aim=dir.clone().addScaledVector(target?target.vel:velocity,dir.length()/2990).normalize();
    const rot=new T.Quaternion().setFromUnitVectors(forward,aim.clone().applyQuaternion(e.inverse));
    m.head.quaternion.rotateTowards(rot,dt*2.8);
    if(clock<m.next||m.head.quaternion.angleTo(rot)>.1)continue;
    shoot({position:start.clone().addScaledVector(aim,67),quaternion:obj.quaternion},
      {gun:'艦砲',turret:true,damage:44},{dir:dir.normalize(),source:team,target});
    flash(start.addScaledVector(aim,77),46,team.raider?0xff6b47:0xffc331);
    m.next=clock+(target?1.45:2.9)+rng()*1.2;
  }
}
function advanceCapital(e,dt,from,viewer){
  const {team,obj,offset,rival,heading,region}=e;
  const old=obj.position.clone();
  const pilot=team.detected&&viewer.alt>=AIR_TOP;
  const target=rival?.obj.position??(pilot?pos():null);
  const pace=e.drift?36:e.slot?130:89;
  let goal;
  if(target){
    const delta=target.clone().sub(old),d=delta.length();
    goal=delta.normalize().multiplyScalar(clamp((d-(e.slot?2300:3350))/1450,-1,1));
    goal.addScaledVector(team.side,(e.slot||1)*.52);
    e.stage=team.raider?'交戦中':'迎撃中';
  }else{
    goal=team.anchor.clone().add(offset).addScaledVector(team.dir,126).sub(old);
    e.stage='艦隊航行';
  }
  goal.normalize();
  // Keep flight decks clear even when two fleets cross.
  for(const other of enemies)if(other.capital&&other!==e&&other.hp>0){
    const avoid=old.clone().sub(other.obj.position),d=avoid.length(),safe=e.radius+other.radius+450;
    if(d<safe)goal.addScaledVector(avoid.normalize(),3*(1-d/safe));
  }
  for(const station of stations){
    const away=old.clone().sub(station.center);
    if(away.lengthSq()<3650**2)goal.addScaledVector(away.normalize(),2);
  }
  if(region.alt<AIR_TOP+1800)goal.addScaledVector(region.n,2);
  if(goal.lengthSq()>.01){
    const look=new T.Matrix4().lookAt(V(),goal.normalize(),team.top);
    obj.quaternion.rotateTowards(new T.Quaternion().setFromRotationMatrix(look),dt*(e.slot?.33:.176));
    heading.copy(forward).applyQuaternion(obj.quaternion);
  }
  e.inverse.copy(obj.quaternion).invert();
  e.vel.copy(heading).lerp(goal,.52).multiplyScalar(target?pace:Math.min(86,pace));
  obj.position.addScaledVector(e.vel,dt);
  const {p}=region,min=p.r+AIR_TOP+e.radius+150;
  if(obj.position.distanceToSquared(p.center)<min*min)obj.position.copy(p.center).addScaledVector(region.n,min);
  if(e.mounts.length)coverFleet(e,dt,viewer);
  else if(!e.noLaunch&&clock>=e.launchAt&&e.launches<6&&
    enemies.filter(x=>x.team===team&&!x.capital&&x.hp>0).length<4)flyOffDeck(e);
  if(e.distance<e.radius+170&&!isParked()){
    const hit=hullIntersection(e,from,pos(),8,old);
    if(hit)impact(hit.normal,e.name,e);
  }
}
// Random encounters and optional contracts use identical pilots, formations
// and contact rules. Each pair counts as just one wave.
function encounterPlan(roll){
  if(roll<.51)return 'redWing';
  if(roll<.57)return 'redFleet';
  if(roll<.70)return 'yellowWing';
  if(roll<.72)return 'yellowFleet';
  if(roll<.956)return 'wings';
  if(roll<.972)return 'raid';
  if(roll<.988)return 'defend';
  return 'fleets';
}
function spaceEncounter(plan,sky,flank){
  const single=['redWing','redFleet','yellowWing','yellowFleet'].includes(plan);
  if(single){
    const team=spawn(plan.startsWith('red'),sky,false,flank,plan.endsWith('Fleet'));
    message((team.hostile?'敵対':'中立')+(team.armada?'艦隊':'編隊')+'を探知');
    return [team];
  }
  const redTeam=spawn(true,sky,true,flank,plan==='raid'||plan==='fleets');
  const yellowTeam=spawn(false,sky,true,flank,plan==='defend'||plan==='fleets');
  message('敵対'+(redTeam.armada?'艦隊':'編隊')+'と中立'+(yellowTeam.armada?'艦隊':'編隊')+'が接近中');
  return [redTeam,yellowTeam];
}
// Keep the ship visible inside the brackets. A full diamond would cross
// the flight deck and obscure smaller craft as they come off the bow.
function capitalMarker(e,dist,color,mini){
  const point=e.obj.position.clone().project(cam);
  if(point.z>1||point.z<0||Math.abs(point.x)>.965||Math.abs(point.y)>.93){
    if(!e.slot)marker(e.obj.position,'',color,9,true);
    return;
  }
  const x=w*(1+point.x)*.5,y=h*(1-point.y)*.5;
  const rx=clamp(e.radius*h/dist*.84,14,Math.min(w*.18,145)),ry=rx*.51;
  const len=clamp(rx*.25,5,12);
  ctx.save();ctx.strokeStyle=color;ctx.lineWidth=1.4;ctx.globalAlpha=.8;
  ctx.beginPath();
  for(const a of [-1,1])for(const b of [-1,1]){
    ctx.moveTo(x+a*(rx-len),y+ry*b);ctx.lineTo(x+a*rx,y+b*ry);
    ctx.lineTo(x+a*rx,y+b*(ry-len));
  }
  ctx.stroke();ctx.restore();
  const tag=clock<e.confirmed?e.section:e.name;
  const fs=mini?10:12,bar=mini?48:65;
  const cx=clamp(x,bar*.5+4,w-bar*.5-4),cy=Math.max(17,y-ry-9);
  if(!mini||!e.slot||dist<4100||clock<e.confirmed)label(tag,cx,cy-1,color,fs,'center');
  ctx.fillStyle='#0a1626';ctx.fillRect(cx-bar*.5-1,cy+2,bar+2,5);
  ctx.fillStyle=color;ctx.fillRect(cx-bar*.5,cy+3,bar*clamp(e.hp/e.s.hp),3);
}
function sectionSight(x,y){
  let sight=null,ship=null;
  for(const e of enemies){
    if(!e.capital||e.distance>6600)continue;
    const hit=hullIntersection(e,pos(),pos().clone().addScaledVector(facing(),6600));
    if(hit&&(!sight||hit.t<sight.t)){ship=e;sight=hit}
  }
  if(!ship)return;
  const {type,power}=sight.zone;
  const text=type+(power>1?' ・ 弱点':power<1?' ・ 装甲':'');
  const width=text.length*12+12;
  ctx.fillStyle='#040f22c9';ctx.fillRect(x-width/2,y+29,width,20);
  label(text,x,y+43,ship.team.hostile?red:amber,12,'center');
}
