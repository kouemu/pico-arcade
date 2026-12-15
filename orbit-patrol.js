'use strict';
// ORBIT BREAK patrols. Part pools follow the six hangar slots in save-file order.
// The first option is common, the second occasional, and the last a local variant.
const patrols={
  AQUA:{
    name:'潮風隊',paint:0xe6fbff,trim:0x00b7b7,trail:0x5effec,
    description:'潮風隊はMantaとGeminiで海面近くを飛び、左右に広がってから交差します。',
    parts:[[3,4,0],[4,1,3],[1,4,3],[5,2,0],[3,0,4],[4,3,0]],
    width:545,depth:220,level:195,pace:293
  },
  EMBER:{
    name:'熔炉隊',paint:0x503a39,trim:0xff9a30,trail:0xffab4a,
    description:'熔炉隊はBisonとAtlasを中心に、炉塔や岩壁の間を縦に並んで進みます。',
    parts:[[5,1,3],[2,0,4],[2,5,0],[4,0,1],[2,5,4],[1,0,3]],
    width:146,depth:415,level:300,pace:213
  },
  RIME:{
    name:'星晶隊',paint:0xbebcff,trim:0x673dd3,trail:0xd898ff,
    description:'星晶隊はNeedleを中心に高低差をつけ、尖塔の間へ交互に降下して再上昇します。',
    parts:[[2,0,4],[5,3,1],[3,4,1],[3,5,0],[1,0,5],[5,2,4]],
    width:342,depth:257,level:540,pace:344
  },
  VERDE:{
    name:'樹冠隊',paint:0xc9edc6,trim:0x2ab279,trail:0x98fe86,
    description:'樹冠隊はGull主翼のSwiftが先行し、空中庭園を回り込むように緩く交差します。',
    parts:[[0,3,1],[4,0,1],[5,1,2],[1,2,3],[0,3,1],[3,4,1]],
    width:425,depth:285,level:345,pace:304,spread:1.16,cycle:.4
  },
  DUNE:{
    name:'砂紋隊',paint:0xffdfa0,trim:0xb65e23,trail:0xffd36f,
    description:'砂紋隊はAtlasを先頭に低い縦列を組み、砂丘を越えて一機ずつ離脱します。',
    parts:[[1,0,5],[0,2,4],[4,2,1],[4,5,1],[4,3,0],[4,0,2]],
    width:172,depth:475,level:234,pace:268,spread:1.4,cycle:.7
  },
  LUMEN:{
    name:'鏡光隊',paint:0xffdbea,trim:0xcf44a4,trail:0xffa7db,
    description:'鏡光隊のGeminiは左右へ広く開き、鏡晶の谷へ交互に滑り込みます。',
    parts:[[4,2,0],[1,5,3],[3,1,4],[3,5,0],[1,4,3],[5,2,4]],
    width:445,depth:284,level:710,pace:363,spread:1.2,cycle:1.15
  },
  TIDAL:{
    name:'黒潮隊',paint:0x253579,trim:0xffca74,trail:0x8ec3ff,
    description:'黒潮隊はMantaとAtlasで海面近くに広がり、堤防を避けながら浅く交差します。',
    parts:[[3,1,5],[2,4,0],[5,2,0],[0,1,4],[2,5,0],[3,0,4]],
    width:650,depth:198,level:172,pace:248,spread:.84,cycle:.47
  },
  JASPER:{
    name:'赤銅隊',paint:0x713042,trim:0xff9665,trail:0xff7b80,
    description:'赤銅隊のBisonは放熱筒の合間を小さな間隔で進み、早めに方向を変えます。',
    parts:[[5,3,1],[4,2,3],[0,2,5],[4,2,1],[5,0,3],[0,1,4]],
    width:122,depth:332,level:410,pace:232,spread:.76,cycle:.48
  },
  AURUM:{
    name:'金環隊',paint:0xe7dbb0,trim:0xe09b24,trail:0xffef97,
    description:'金環隊はSwiftを中心に、集光塔の外側を大きく旋回する縦列飛行が得意です。',
    parts:[[0,4,2],[3,1,5],[1,0,4],[3,5,2],[3,4,0],[5,2,0]],
    width:234,depth:360,level:365,pace:321,spread:1.8,cycle:.78
  },
  NYX:{
    name:'月影隊',paint:0x3c426e,trim:0x62e4ff,trail:0x67f6ff,
    description:'月影隊のNeedleは軽い重力を生かして高度を取り、短い間隔で次々に降下します。',
    parts:[[2,4,3],[5,0,3],[4,3,0],[5,3,0],[4,1,5],[5,4,2]],
    width:291,depth:290,level:881,pace:387,spread:.84,cycle:1.35
  },
  CORAL:{
    name:'朱枝隊',paint:0xffccc2,trim:0xc94163,trail:0xff9f98,
    description:'朱枝隊はGeminiを先頭に、環礁の内側で小刻みに編隊の左右を入れ替えます。',
    parts:[[4,0,3],[1,4,5],[1,5,3],[2,5,0],[0,2,3],[4,0,5]],
    width:369,depth:238,level:275,pace:326,spread:.73,cycle:.86
  },
  CIRRUS:{
    name:'巻雲隊',paint:0xd7f4ff,trim:0x469bdf,trail:0x91f8ff,
    description:'巻雲隊はRaptor主翼のAtlasを中心に、長い上昇旋回を挟みながら雪原に降ります。',
    parts:[[1,2,0],[3,4,1],[4,1,2],[0,3,4],[1,3,5],[2,5,4]],
    width:393,depth:325,level:824,pace:308,spread:1.13,cycle:.82
  }
};
for(const world of atlas)patrols[world.name].pattern=world.arch;
function patrolLoad(fleet,slot){
  if(!fleet)return parts.map(list=>Math.floor(rng()*list.length));
  return fleet.parts.map((pool,index)=>{
    // Squadron leaders fly the signature hull. Their other five parts vary.
    if(slot===0&&index===0)return pool[0];
    const roll=rng();
    const model=pool[roll<.58?0:roll<.88?1:2];
    return rng()<.18?model+6:model;
  });
}
function patrolSurface(p,point){
  const n=point.clone().sub(p.center),alt=n.length()-p.r;
  // Above all peaks the exact triangle query is unnecessary.
  if(alt>p.rough*1.65+200)return alt;
  return deckHeight(p,point)??alt-p.surface(n.normalize());
}
function openSky(p,point,padding=46){
  return !nearbyBuilding(point,padding)&&patrolSurface(p,point)>padding+18;
}
function tangentHeading(dir,n){
  const flat=dir.clone().projectOnPlane(n);
  if(flat.lengthSq()<.0001)flat.crossVectors(n,Math.abs(n.y)>.96?forward:up);
  return flat.normalize();
}
// Check the spawn position AND the lead-in. Slide a blocked formation position
// sideways along the street before looking for a higher entry.
function approachSlot(p,base,dir,side,level,slot){
  const scan=V(),n=V();
  for(let i=0;i<48;i++){
    const ring=Math.floor(i/7),j=i%7;
    const shift=Math.ceil(j/2)*(j%2?1:-1)*(slot||1)*122;
    n.copy(base).addScaledVector(side,shift).sub(p.center).normalize();
    const height=p.surface(n)+level+ring*(160+70*ring);
    const point=p.center.clone().addScaledVector(n,p.r+height);
    const axis=tangentHeading(dir,n);
    let clear=true;
    for(let d=0;d<=345;d+=38){
      scan.copy(point).addScaledVector(axis,d);
      if(!openSky(p,scan,55)||enemies.some(e=>e.obj.position.distanceToSquared(scan)<105**2)){
        clear=false;break;
      }
    }
    if(clear)return point;
  }
  // A dense district can occupy every low approach. The roof limit guarantees
  // open air for a descending entry without placing a ship inside a tower.
  return p.center.clone().addScaledVector(n,p.r+HEIGHT_CAP+p.rough*1.65+360);
}
// At the marked courses, meet the pilot along the bend in the valley instead
// of spawning a whole formation behind the ridge on the far side of the turn.
function patrolApproach(p){
  if(activeRoute!==p.course||nextGate>=p.course.gates.length)return null;
  let last=pos();
  for(let i=nextGate;i<p.course.gates.length;i++){
    const gate=p.course.gates[i];
    if(i===nextGate&&(gate.pos.distanceTo(last)>3300||facing().dot(gate.dir)<.4))return null;
    if(gate.pos.distanceTo(pos())>5540){
      const segment=gate.pos.clone().sub(last),dir=segment.clone().normalize();
      const offset=last.clone().sub(pos()),along=offset.dot(dir);
      const at=-along+Math.sqrt(Math.max(0,along**2+5540**2-offset.lengthSq()));
      const center=last.clone().addScaledVector(dir,at);
      if(center.clone().sub(pos()).normalize().dot(facing())>.34)return {center,dir};
      return null;
    }
    last=gate.pos;
  }
  return null;
}
const spaceWing={width:325,depth:225};
function spawn(requestHostile,viewer=environment(pos()),crossing=false,flank=1,armada=false){
  const {n,p,alt,clearance}=viewer;
  const home=alt<AIR_TOP?p:null,fleet=home?patrols[p.name]:null;
  // Only space encounters may start hostile. Local patrols still retaliate
  // as a group when struck, and an existing pursuit can cross the boundary.
  const hostile=!home&&requestHostile;
  crossing=crossing&&!home;armada=armada&&!home;
  // A fast pass must clear the actual velocity vector, even in a sideslip.
  // Both flights share the same side so their first crossing stays off track.
  const travel=velocity.clone().add(fall),pace=travel.length(),fast=pace>=800;
  let axis=fast?travel.normalize():facing(),side=V(1,0,0).applyQuaternion(player.quaternion);
  if(fast)side=tangentHeading(side,axis);
  if(home){
    axis.projectOnPlane(n);if(axis.length()<.1)axis.crossVectors(n,side);
    axis.normalize();side.crossVectors(axis,n).normalize();
  }
  const approach=home&&!fast?patrolApproach(home):null;
  const center=approach?.center??pos().clone();
  if(!approach){
    // Put local patrols on a visible pass. In open space neutral traffic
    // stays off to one side.
    // Leave a through lane beside the pilot when a capital ship turns to
    // follow a smaller rival. Keep the two approach paths within sensor range.
    const split=crossing?(hostile?-1:1)*(armada?2540:1780):0;
    const lane=fast?flank*(home?3250:clamp(4000+pace*.4,4500,5400)+(crossing&&armada?850:0)):0;
    const lateral=lane+split+(!fast&&!crossing&&!home&&(armada||!hostile)?2850:0);
    const ahead=fast&&!home?clamp(pace*2.2,6500,11000):crossing?6040:lateral?4750:5550;
    center.addScaledVector(axis,ahead).addScaledVector(side,lateral);
    // During descent the point ahead can already be in the atmosphere. Leave
    // room for both wingmen, moving the full flight to a tangent if needed.
    const margin=armada?1920:Math.hypot(spaceWing.width,spaceWing.depth)+35;
    if(!home&&(center.distanceTo(p.center)<p.r+AIR_TOP+margin||(crossing&&alt<AIR_TOP+(fast?14400:6900)))){
      axis=tangentHeading(axis,n);
      side.crossVectors(axis,n).normalize();
      center.copy(pos()).addScaledVector(axis,ahead).addScaledVector(side,lateral);
    }
    if(crossing){
      // Two incoming flights on converging routes, offset from the pilot.
      const vertical=side.clone().cross(axis);
      axis.multiplyScalar(.6).addScaledVector(side,Math.sign(split)).normalize();
      side.crossVectors(axis,vertical).normalize();
    }
  }else{
    const normal=center.clone().sub(p.center).normalize();
    axis=tangentHeading(approach.dir,normal);side.crossVectors(axis,normal).normalize();
  }
  // Keep the two flight paths visibly separated against the star field.
  // At the atmospheric edge all three positions stay on the tangent plane.
  const tier=crossing&&alt>AIR_TOP+(fast?14400:6900)?side.clone().cross(axis).normalize():null;
  if(tier)center.addScaledVector(tier,hostile?260:-100);
  const dir=axis.clone().negate();
  // raider is allegiance at launch. hostile/detected only describe the
  // relationship to the player. Killing a rival must never change this.
  const team={raider:hostile,hostile,detected:false,counter:null,focusUntil:0,
    dir,side,anchor:center,planet:home,fleet,expires:clock+75};
  if(home){
    const radial=center.clone().sub(p.center).normalize();
    dir.copy(tangentHeading(dir,radial));
    team.orbit=radial.clone().cross(dir).normalize();
    const high=clamp((clearance-850)/2000);
    team.level=T.MathUtils.lerp(fleet.level,Math.max(550,clearance),high);
    if(approach){
      team.level=T.MathUtils.lerp(team.level,patrolSurface(p,center),.72);
    }else center.copy(p.center).addScaledVector(radial,p.r+alt);
  }
  if(armada){
    for(const s of stations){
      if(center.distanceToSquared(s.center)<4250**2)center.addScaledVector(dir,-4550);
    }
    const edge=p.r+AIR_TOP+1980;
    if(center.distanceToSquared(p.center)<edge**2)
      center.sub(p.center).setLength(edge).add(p.center);
    createFleet(team);return team;
  }
  for(const slot of [0,-1,1]){
    const load=patrolLoad(fleet,slot),s=stats(load);
    const obj=formationShip(load,fleet?.trim??(hostile?0xff304b:0xf7b432),fleet?.paint);
    obj.scale.setScalar(2.6);
    const rank=fleet?.pattern===1?(slot===-1?2:slot):Math.abs(slot);
    const offset=side.clone().multiplyScalar(slot*(fleet?.width??spaceWing.width)).addScaledVector(axis,rank*(fleet?.depth??spaceWing.depth));
    if(tier)offset.addScaledVector(tier,(hostile?-310:310)*slot);
    obj.position.copy(center).add(offset);
    let level=0;
    const heading=dir.clone();
    if(home){
      const stagger=fleet?.pattern===2?(slot+1)*311:Math.abs(slot)*58;
      level=Math.max(165,team.level+stagger);
      obj.position.copy(approachSlot(p,obj.position,dir,side,level,slot));
      const normal=obj.position.clone().sub(p.center).normalize();
      heading.copy(tangentHeading(dir,normal));
      obj.quaternion.setFromRotationMatrix(new T.Matrix4().lookAt(V(),heading,normal));
      offset.copy(obj.position).sub(center);
    }else obj.quaternion.setFromUnitVectors(forward,heading);
    const phase=rng()*2*Math.PI;
    enemies.push({obj,team,load,slot,offset,level,s,hp:s.hp,phase,fire:clock+3,vel:V(),heading,
      rival:null,volleyAt:clock+1.35+phase*.12,burst:0,breakUntil:0,
      speed:fleet?.pace??223,bank:0,replan:0,passUntil:0,passSide:slot||1,stage:'巡航'});
  }
  return team;
}
function advancePatrol(team,dt){
  if(team.detected||team.engaged)return;
  if(!team.planet){team.anchor.addScaledVector(team.dir,(team.armada?86:223)*dt);return}
  // Carry the formation around the actual sphere, not along a chord through it.
  const p=team.planet,theta=team.fleet.pace*dt/team.anchor.distanceTo(p.center);
  team.anchor.sub(p.center).applyAxisAngle(team.orbit,theta).add(p.center);
  team.dir.applyAxisAngle(team.orbit,theta);
  for(const e of enemies)if(e.team===team)e.offset.applyAxisAngle(team.orbit,theta);
}

// Pick a destination and preferred clearance, not a scripted track. All local
// tactics and neutral patrols use the same obstacle-aware flight controller.
function patrolGoal(e,ground,viewer){
  const {team,slot,obj,s}=e,{n}=ground;
  const fleet=team.fleet??patrols[ground.p.name];
  const at=obj.position,delta=pos().clone().sub(at);
  const distance=delta.length(),elapsed=clock-team.since;
  const playerLevel=Math.max(94,viewer.clearance);
  const low=1-T.MathUtils.smoothstep(playerLevel,970,2900);
  const side=tangentHeading(team.side,n);
  let goal,level=e.level||fleet.level,pace=fleet.pace;
  if(!team.detected){
    goal=team.anchor.clone().add(e.offset).addScaledVector(team.dir,530).sub(at);
    pace=clamp(fleet.pace+(goal.length()-530)*.25,fleet.pace*.72,fleet.pace*1.24);
    e.stage='巡航';
  }else{
    const travel=clamp(distance/(e.speed+speed+50),0,1.45);
    goal=delta.clone().addScaledVector(velocity,travel*.83);
    const pathToGate=activeRoute===ground.p.course&&activeRoute.gates[nextGate];
    if(pathToGate&&distance>1260&&pathToGate.pos.distanceTo(pos())<2750){
      goal.lerp(pathToGate.pos.clone().sub(at),.44);
    }
    const closing=1-T.MathUtils.smoothstep(distance,420,2000);
    const below=1-T.MathUtils.smoothstep(distance,580,1130);
    if(fleet?.pattern===0){
      // Harbor wings split over the water and cross back through the lead.
      const sweep=Math.sin(elapsed*(fleet.cycle??.58)+e.phase*.12);
      const cross=slot*(fleet.spread??1)*(810+340*sweep)*(1-closing)-slot*330*below;
      goal.addScaledVector(side,cross+(slot?0:290*sweep));
      level=T.MathUtils.lerp(playerLevel,fleet.level-40+67*Math.abs(slot)+38*sweep,low*(1-closing*.84));
      pace=s.speed*(.54-.22*closing);
      e.stage=closing>.5?'交差':'左右展開';
    }else if(fleet?.pattern===1){
      // A staggered procession through the gorge. The rear ships pause their
      // advance when the previous ship is still in the same narrow passage.
      goal.addScaledVector(side,slot*(fleet.spread??1)*(110+80*closing));
      level=T.MathUtils.lerp(playerLevel,fleet.level-49+72*Math.abs(slot),low*(1-closing*.78));
      pace=s.speed*(.435-.158*closing);
      if(enemies.some(other=>other!==e&&other.team===team&&other.obj.position.distanceToSquared(at)<340**2&&
        other.obj.position.distanceToSquared(pos())<distance*distance))pace*=.7;
      e.stage='縦列進出';
    }else{
      // The three observatory pilots take turns descending through the spires.
      const cycle=(elapsed*(fleet.cycle??1)+5*(slot+1))%15;
      const high=T.MathUtils.smoothstep(cycle,7,12)*(1-T.MathUtils.smoothstep(cycle,13,15))+
        (1-T.MathUtils.smoothstep(cycle,0,4));
      const arc=(slot||1)*(fleet.spread??1)*(220+890*high);
      goal.addScaledVector(side,arc);
      level=Math.max(142,playerLevel*(.8+.2*high)+high*1150);
      pace=s.speed*(cycle<5?.64:cycle<7?.39:.49);
      e.stage=cycle<5?'急降下':cycle<7?'通過':'上昇旋回';
    }
    if(pathToGate&&distance>1260){
      const nextLevel=patrolSurface(ground.p,pathToGate.pos);
      level+=clamp((nextLevel-level)*.54,-450,490);
    }
    // Complete the pass before turning back. This avoids hovering over a player
    // or reversing the aircraft in place when the two flight paths cross.
    if(distance<510+e.speed*.36&&clock>=e.passUntil&&clock>=(e.returnAt||0)){
      e.passSide*=-1;
      const front=tangentHeading(e.heading,n);
      e.exit=front.clone().multiplyScalar(.48).addScaledVector(front.cross(n),e.passSide).normalize();
      e.passUntil=clock+(fleet?.pattern===1?3.9*(fleet.spread??1)**.5:2.8);
      e.returnAt=e.passUntil+2.7;
    }
    if(clock<e.passUntil){
      goal.copy(e.exit).multiplyScalar(1420);
      pace=s.speed*(fleet?.pattern===1?.4:.56);
      level=fleet?.pattern===2?playerLevel+1120:T.MathUtils.lerp(playerLevel,fleet.level,low);
      e.stage=fleet?.pattern===2?'上昇旋回':'離脱旋回';
    }
  }
  // Nearby flights may share a street, but avoid converging on the same point.
  for(const other of enemies)if(other!==e&&other.hp>0){
    const away=at.clone().sub(other.obj.position),d=away.length();
    if(d<255)goal.addScaledVector(away.normalize(),(255-d)*6);
  }
  level=clamp(level,104,AIR_TOP+320);
  return {dir:tangentHeading(goal,n),level,pace:clamp(pace,135,875)};
}

// Predict a constant-rate turn followed by a straight leg. Sample the exact
// curve we will actually fly, so a clear end point alone cannot hide a tower.
function flightArc(e,goal,speed,rate){
  const start=e.heading.clone(),dot=clamp(start.dot(goal),-1,1);
  const bend=goal.clone().addScaledVector(start,-dot).normalize();
  return {origin:e.obj.position.clone(),start,bend,angle:Math.acos(dot),speed,rate,time:0};
}
function onArc(path,t,out,heading){
  const {rate,angle,origin,start,bend,speed}=path;
  const a=Math.min(rate*t,angle),si=Math.sin(a),co=Math.cos(a);
  const r=speed/rate,straight=speed*(t-a/rate);
  out.copy(origin).addScaledVector(start,r*si+straight*co).addScaledVector(bend,r*(1-co)+straight*si);
  if(path.slide)out.addScaledVector(path.slide,t);
  if(heading)heading.copy(start).multiplyScalar(co).addScaledVector(bend,si).normalize();
}
function patrolTraffic(e){
  const nearby=[];
  const consider=(point,vel,radius,path)=>{
    const range=e.obj.position.distanceTo(point);
    if(range<(e.speed+vel.length()+110)*1.36+radius){
      nearby.push({point,vel,path,radius:Math.min(radius,range*.87)});
    }
  };
  consider(pos(),velocity.clone().add(fall),112,null);
  for(const other of enemies)if(other!==e&&other.hp>0&&!other.depart){
    consider(other.obj.position,other.vel,91,other.path);
  }
  return nearby;
}
function trafficConflict(traffic,t,probe,scratch,tight){
  if(t>1.32)return false;
  for(const neighbor of traffic){
    const {path,point,vel,radius}=neighbor;
    if(path)onArc(path,path.time+t,scratch);
    else scratch.copy(point).addScaledVector(vel,t);
    if(probe.distanceToSquared(scratch)<radius*radius*(tight?.42:1))return true;
  }
  return false;
}
function clearTime(p,path,look,traffic,tight=false){
  const pad=tight?32:42,floor=tight?53:78;
  const steps=Math.max(3,Math.ceil(path.speed*look/(tight?12:37)),traffic.length?Math.ceil(look/.094):0);
  const probe=V(),scratch=V();
  let margin=0;
  for(let i=1;i<=steps;i++){
    onArc(path,look*i/steps,probe);
    if(nearbyBuilding(probe,pad)||trafficConflict(traffic,look*i/steps,probe,scratch,tight))return look*(i-1)/steps;
    // Far above a valley floor we can skip the intervening terrain samples.
    margin-=path.speed*look/steps*2.4;
    if(margin<=0||i===steps){
      const clearance=patrolSurface(p,probe);
      if(clearance<floor)return look*(i-1)/steps;
      margin=clearance-floor;
    }
  }
  return look;
}
function planGround(e,ground,viewer){
  const {p,n,alt}=ground,{dir,level,pace}=patrolGoal(e,ground,viewer);
  const ahead=tangentHeading(e.heading,n),side=ahead.clone().cross(n).normalize();
  const turn=clamp((e.s.yaw+e.s.pitch)*rad*.64,.9,2.35);
  let yaw=Math.atan2(dir.dot(side),dir.dot(ahead));
  if(Math.abs(yaw)>2.86)yaw=Math.abs(yaw)*(e.turnSide||e.passSide);
  yaw=clamp(yaw,-1.85,1.85);
  const speed=T.MathUtils.damp(e.speed,pace*(1-.33*Math.min(1,Math.abs(yaw))),2.8,.19);
  const look=clamp(770/Math.max(100,speed),1.25,2.5);
  const range=clamp(speed*1.26,290,790);
  const sample=e.obj.position.clone().addScaledVector(dir,range).sub(p.center).normalize();
  const terrain=alt<4500?p.surface(sample):0;
  const slope=clamp((level+terrain-alt)/range,-.78,.8);
  let best=null,bestValue=-Infinity;
  const previous=e.steer,traffic=patrolTraffic(e);
  function tryArc(angle,rise,velocity){
    const target=ahead.clone().multiplyScalar(Math.cos(angle)).addScaledVector(side,Math.sin(angle)).addScaledVector(n,rise).normalize();
    const path=flightArc(e,target,velocity,turn);
    const open=clearTime(p,path,look,traffic),fraction=open/look;
    const value=fraction*3.2-.8*Math.abs(yaw-angle)-.74*Math.abs(slope-rise)
      +.38*(previous?previous.dot(target):0)-.45*(1-velocity/speed);
    if(value>bestValue&&open>.27){
      best={path,target,open,angle};bestValue=value;
    }
    return fraction===1;
  }
  // Try a level detour through a gap before climbing. Include paths below a
  // crossbeam as well as above it, with slower, tighter turns in close quarters.
  if(!tryArc(yaw,slope,speed)){
    const prefer=e.turnSide||e.passSide;
    for(const a of [.34,.78,1.36,2.03]){
      for(const sign of [prefer,-prefer]){
        const bank=sign*a;
        tryArc(bank,clamp(slope,-.32,.37),speed);
      }
      if(best?.open===look&&bestValue>2.88)break;
    }
    if(!best||best.open<look||Math.abs(slope)>.26){
      for(const pitch of [0,-.49,.55,.98]){
        tryArc(yaw,pitch,speed);
        if(best?.open!==look)tryArc(0,pitch,speed);
      }
    }
    if(!best||best.open<look*.62){
      const slow=Math.max(68,speed*.54);
      for(const a of [-1.62,-.68,0,.68,1.62]){
        tryArc(a,.05,slow);
        tryArc(a,.88,slow);
      }
    }
  }
  if(!best){
    // In a tight gap, check shorter curves with finer samples and a reduced
    // wingtip margin. Bank into a side exit rather than stopping in a street.
    for(const a of [0,.97,-.97,1.74,-1.74,2.52,-2.52]){
      for(const rise of [.26,1.12,-.74]){
        const target=ahead.clone().multiplyScalar(Math.cos(a)).addScaledVector(side,Math.sin(a)).addScaledVector(n,rise).normalize();
        const path=flightArc(e,target,clamp(speed*.37,43,91),turn*1.18);
        const open=clearTime(p,path,1.25,traffic,true);
        const value=open-.03*Math.abs(yaw-a)-.025*Math.abs(rise-slope);
        if(open>.16&&value>bestValue){
          best={path,target,open,angle:a};bestValue=value;
        }
      }
    }
  }
  if(!best){
    // If boxed in, shed forward thrust and retain only motion along and away
    // from the nearest face while banking back into the open passage.
    const wall=nearbyBuilding(e.obj.position,58)||n;
    let along=e.heading.clone().projectOnPlane(wall);
    if(along.lengthSq()<.02)along=tangentHeading(side,wall);
    const escape=along.normalize().addScaledVector(wall,.65).normalize();
    const path=flightArc(e,escape,0,turn);
    path.slide=escape.clone().multiplyScalar(52);
    best={path,target:escape,open:.2,angle:0};
  }
  e.path=best.path;e.steer=best.target;e.speed=best.path.slide?.length()??best.path.speed;
  if(Math.abs(best.angle)>.16)e.turnSide=Math.sign(best.angle);
  e.replan=clock+Math.min(best.open*.49,.175+.025*(e.slot+1));
}
function surfacePilot(e,ground,viewer,dt){
  if(!e.path||clock>=e.replan)planGround(e,ground,viewer);
  const {obj,path,heading}=e,at=obj.position;
  const right=heading.clone().cross(ground.n).normalize();
  const candidate=V(),nextHeading=V();
  path.time+=dt;
  onArc(path,path.time,candidate,nextHeading);
  const blocked=nearbyBuilding(candidate,26)||patrolSurface(ground.p,candidate)<44;
  if(blocked){
    e.replan=0;e.speed*=.55;e.vel.setScalar(0);
  }else{
    e.vel.copy(candidate).sub(at).multiplyScalar(1/dt);
    at.copy(candidate);
  }
  // Attitude banks into a turn, with the installed wing's roll rate as a limit.
  const lean=clamp(nextHeading.dot(right)/dt*.61,-1.13,1.13);
  const maxRoll=e.s.roll*rad*dt;
  e.bank+=clamp((lean-e.bank)*(1-Math.exp(-dt*5.5)),-maxRoll,maxRoll);
  heading.copy(nextHeading);
  obj.quaternion.setFromRotationMatrix(new T.Matrix4().lookAt(V(),heading,ground.n));
  obj.rotateZ(-e.bank);
}

// A raider can initiate a fight. A patrol may only fire back at the team
// that hit it. All three pilots share that decision, but pick their own marks.
function spaceTarget(e){
  const {team,obj}=e;
  if(e.deck||e.region.alt<AIR_TOP||(!team.raider&&!team.counter))return null;
  if(team.focusUntil>clock&&e.distance<5300)return null;
  let mark=null,best=Infinity;
  for(const other of enemies){
    if(other.team===team||other.hp<=0||other.depart||other.deck||other.region.alt<AIR_TOP)continue;
    if(team.raider?other.team.raider:other.team!==team.counter)continue;
    const d=obj.position.distanceToSquared(other.obj.position);
    if(d>(other===e.rival?9600:7800)**2)continue;
    const score=d*(other===e.rival?.48:1)*(e.slot===other.slot?.62:1);
    if(score<best){best=score;mark=other}
  }
  // One wingman can peel off to confront a nearby player. A direct hit
  // from the player gets the whole flight's attention for a few seconds.
  if(team.detected&&e.slot===1&&e.distance<2350)return null;
  return mark;
}
function coordinateSpace(teams){
  for(const e of enemies){
    const mark=spaceTarget(e);
    if(mark!==e.rival){
      e.rival=mark;e.burst=0;e.breakUntil=0;
      if(mark)e.volleyAt=Math.max(e.volleyAt,clock+.15);
    }
  }
  for(const team of teams){
    const engaged=enemies.some(e=>e.team===team&&e.rival);
    if(team.engaged&&!engaged){
      // Rally around a survivor instead of chasing a stale patrol waypoint.
      const lead=enemies.find(e=>e.team===team&&e.hp>0);
      if(lead)team.anchor.copy(lead.obj.position).sub(lead.offset);
      team.expires=clock+45;
    }
    team.engaged=engaged;
    if(team.counter&&!teams.has(team.counter))team.counter=null;
  }
}
function duelCourse(e,dt){
  const {rival,heading,s,obj}=e;
  const delta=rival.obj.position.clone().sub(obj.position),d=delta.length();
  const toward=delta.normalize();
  // After a close pass, keep flying past the other ship briefly before banking
  // back. The offset varies with the ship so the two teams do not pile up.
  if(clock>=e.breakUntil&&d<720&&heading.dot(toward)>.5){
    const normal=V(Math.cos(e.phase),Math.sin(e.phase),.38);
    e.breakDir=heading.clone().addScaledVector(tangentHeading(normal,heading),1.05).normalize();
    e.breakUntil=clock+1.05+.075*e.phase;
  }
  const passing=clock<e.breakUntil;
  const aim=passing?e.breakDir.clone():toward;
  e.stage=passing?'離脱旋回':e.team.raider?(rival.team.armada?'艦隊を攻撃':'編隊を攻撃'):'反撃';
  const pace=s.speed*(passing?.49:d>2350?.51:.32);
  e.speed=T.MathUtils.damp(e.speed,pace,2.2,dt);
  return aim.normalize();
}
function duelFire(e){
  if(clock<e.volleyAt||clock<e.breakUntil)return;
  const {rival,team,s,obj}=e;
  if(!rival||rival.hp<=0||rival.depart)return;
  const dir=rival.obj.position.clone().sub(obj.position);
  if(dir.lengthSq()>2840**2||dir.normalize().dot(e.heading)<.82)return;
  shoot(obj,s,{dir,source:team,target:rival});
  // Burst length follows the equipped gun. Keep player-facing weapon
  // cadence and damage independent of the pace of NPC fights.
  if(!e.burst)e.burst=Math.max(1,Math.round(.57/s.interval));
  e.volleyAt=clock+(--e.burst?s.interval:Math.max(s.interval,.83)+rng()*.45);
}
// In open space the wings can slide past one another. Start separating
// before two ships' paths meet, including after they resume chasing the pilot.
function avoidSpaceTraffic(e,aim){
  const motion=e.heading.clone().multiplyScalar(e.speed);
  // Anticipate the pilot's actual motion, including drift. Choose a stable
  // escape side even when the two flight paths meet exactly head-on.
  if(e.distance<2400){
    const gap=e.obj.position.clone().sub(pos());
    const rel=motion.clone().sub(velocity).sub(fall);
    const t=clamp(-gap.dot(rel)/Math.max(1,rel.lengthSq()),0,1.3);
    gap.addScaledVector(rel,t);
    const d=gap.length();
    if(d<165){
      const side=d<2?tangentHeading(e.team.side,e.heading):gap.normalize();
      aim.addScaledVector(side,(165-d)*.014*(1-t*.46));
    }
  }
  for(const other of enemies){
    if(e===other||other.hp<=0||other.depart)continue;
    const gap=e.obj.position.clone().sub(other.obj.position);
    if(gap.lengthSq()>1550**2)continue;
    const rel=motion.clone().sub(other.vel);
    const t=clamp(-gap.dot(rel)/Math.max(1,rel.lengthSq()),0,.84);
    gap.addScaledVector(rel,t);
    const d=gap.length();
    const range=other.capital?other.radius+270:185;
    if(d<range)aim.addScaledVector(gap.normalize(),(range-d)*.007*(1-t*.69));
  }
  return aim.normalize();
}
function orbitPilot(e,delta,dist,dt){
  const {obj,s,team}=e;
  let aim;
  if(e.rival)aim=duelCourse(e,dt);
  else{
    if(team.detected){
      aim=delta.clone();
      if(dist<1050){
        // Keep a recently provoked flight facing the pilot on its first pass.
        // Peel away at short range instead of circling outside firing angle.
        const start=team.focusUntil>clock?265:640;
        const drift=1.45*(1-T.MathUtils.smoothstep(dist,start,start+385));
        aim.addScaledVector(V(Math.cos(e.phase),Math.sin(e.phase),.25),drift).normalize();
      }
      e.speed=s.speed*(dist>1800?.63:.32);
      e.stage='自機を追跡';
    }else{
      aim=team.anchor.clone().add(e.offset).addScaledVector(team.dir,440).sub(obj.position);
      e.speed=clamp(223+(aim.length()-440)*.25,155,480);
      aim.normalize();
      e.stage='巡航';
    }
  }
  const rotation=new T.Quaternion().setFromUnitVectors(forward,avoidSpaceTraffic(e,aim));
  obj.quaternion.rotateTowards(rotation,dt*(s.yaw+s.pitch)*rad*.65);
  e.heading.copy(forward).applyQuaternion(obj.quaternion);
  e.path=null;
  e.vel.copy(e.heading).multiplyScalar(e.speed);
  obj.position.addScaledVector(e.vel,dt);
  // Resolve the last few metres of a glancing pass at very high relative speed.
  for(const other of enemies)if(other!==e&&other.hp>0){
    const d=obj.position.distanceTo(other.obj.position);
    if(other.capital){
      if(d<other.radius+55){
        const hit=hullIntersection(other,obj.position.clone().addScaledVector(e.vel,-dt),obj.position,25);
        if(hit&&hit.normal.dot(e.vel)<0){
          obj.position.copy(hit.point).addScaledVector(hit.normal,3);
          e.heading.addScaledVector(hit.normal,1.5).normalize();
          obj.quaternion.setFromUnitVectors(forward,e.heading);
        }
      }
    }else if(d<66){
      const away=obj.position.clone().sub(other.obj.position);
      obj.position.addScaledVector(d?away.normalize():team.side,66-d);
    }
  }
  const collision=obstacle(obj.position,10);
  if(collision){
    obj.position.addScaledVector(collision,dt*980);
    obj.quaternion.setFromUnitVectors(forward,collision);
    e.heading.copy(collision);
  }
}
// The same blocks and triangle surface used in the flying game provide cover.
function visibleAcross(p,from,to){
  const steps=Math.ceil(from.distanceTo(to)/32),point=V();
  for(let i=1;i<steps;i++){
    point.copy(from).lerp(to,i/steps);
    if(nearbyBuilding(point,9)||patrolSurface(p,point)<4)return false;
  }
  return true;
}
function patrolFire(e,ground,dist,dir){
  const {team,s,obj}=e;
  if(!team.detected||clock<=e.fire)return;
  const fleet=team.fleet;
  const reach=fleet?.pattern===1?2260:fleet?.pattern===2?3020:2850;
  if(dist>=reach||e.heading.dot(dir)<.86)return;
  if(ground.alt<AIR_TOP&&!visibleAcross(ground.p,obj.position,pos())){
    e.fire=clock+.23;return;
  }
  shoot(obj,s,{dir,source:team});
  let delay=1.25+s.interval*2+rng()*.8;
  if(fleet?.pattern===0){
    // Short paired flashes from the two harbor flanks, then a longer pause.
    e.pair=!e.pair;
    delay=e.pair?.36+s.interval:3.12+s.interval+rng()*.65;
  }else if(fleet?.pattern===1){
    delay=2.16+s.interval*2.5+rng()*.73;
  }else if(fleet?.pattern===2){
    delay=e.stage==='急降下'?1.4+s.interval:2.65+s.interval*2;
  }
  e.fire=clock+delay;
}
// At most two groups. An earlier wave may linger, but the next roll no
// longer guarantees the opposite faction if another group is present.
function encounter(){
  const sky=environment(pos()),space=sky.alt>=AIR_TOP;
  const flank=velocity.lengthSq()>=800**2&&rng()<.5?-1:1;
  if(!enemies.length){
    if(space)scheduledEncounter(sky,flank);
    else{
      const team=spawn(false,sky,false,flank);
      message(team.fleet.name+'　｜　中立編隊が付近を航行中');
    }
  }else if(space&&new Set(enemies.map(e=>e.team)).size===1&&!enemies[0].team.planet&&rng()<.22){
    const red=!enemies[0].team.raider;
    spaceEncounter((red?'red':'yellow')+(rng()<.08?'Fleet':'Wing'),sky,flank);
  }
  waveAt=clock+36+36*rng();
}
function ai(dt,from=pos()){
  if(clock>=waveAt)encounter();
  if(!enemies.length)return;
  const viewer=environment(pos()),teams=new Set();
  // Snapshot ranges before anyone moves. Target choices then stay independent
  // of team creation order, including the tick on which a ship is lost.
  for(const e of enemies){
    const {obj,team}=e;
    e.distance=pos().distanceTo(obj.position);
    e.region=environment(obj.position);
    teams.add(team);
    if(team.hostile&&e.distance<4720)team.detected=true;
    if(team.detected&&team.since===undefined)team.since=clock;
  }
  coordinateSpace(teams);
  for(const team of teams)advancePatrol(team,dt);
  // A carrier can append a new fighter. Its first snapshot is next tick.
  for(const e of enemies.slice()){
    if(e.hp<=0)continue;
    const {obj,team,distance:dist,region:ground}=e;
    if(dist>14500||(!team.detected&&!team.engaged&&clock>team.expires)){e.depart=true;continue}
    if(e.capital){advanceCapital(e,dt,from,viewer);if(crash)return;continue}
    if(e.deck){
      if(clock<e.releaseAt){
        obj.position.addScaledVector(e.vel,dt);
        obj.userData.full.visible=dist<1250;obj.userData.far.visible=dist>=1250;
        continue;
      }
      e.deck=null;
    }
    const dir=pos().clone().sub(obj.position).normalize();
    obj.userData.full.visible=dist<1250;obj.userData.far.visible=dist>=1250;
    const before=dist<185&&!isParked()?obj.position.clone():null;
    if(ground.alt<AIR_TOP)surfacePilot(e,ground,viewer,dt);
    else orbitPilot(e,dir,dist,dt);
    if(e.rival)duelFire(e);
    else patrolFire(e,ground,dist,dir);
    patrolWake(e,dist);
    if(before){shipContact(e,from,before);if(crash)return}
  }
}

// Fading, world-space engine wakes let a pilot read a banking turn between
// buildings. One small buffer per local craft, filled at fixed time intervals.
function patrolWake(e,dist){
  const {obj,team}=e;
  if(!team.fleet&&!e.rival){releaseWake(e);return}
  if(!e.wake){
    const geometry=new T.BufferGeometry(),count=22;
    geometry.setAttribute('position',new T.BufferAttribute(new Float32Array(3*count),3));
    const colors=new Float32Array(4*count),color=new T.Color(team.fleet?.trail??(team.raider?0xff415c:0xffbf45));
    for(let i=0;i<count;i++)colors.set([color.r,color.g,color.b,.84*(1-i/(count-1))],4*i);
    geometry.setAttribute('color',new T.BufferAttribute(colors,4));
    const line=new T.Line(geometry,new T.LineBasicMaterial({vertexColors:true,transparent:true,depthWrite:false}));
    line.frustumCulled=false;geometry.setDrawRange(0,0);
    scene.add(line);e.wake=line;e.recordAt=clock;
  }
  const line=e.wake,geometry=line.geometry,points=geometry.attributes.position;
  const limit=team.fleet?4200:7500;
  line.visible=dist<limit&&e.speed>40;
  if(!line.visible){geometry.setDrawRange(0,0);return}
  if(clock>=e.recordAt){
    e.recordAt=clock+.033;
    points.array.copyWithin(3,0,points.array.length-3);
    geometry.setDrawRange(0,Math.min(points.count,geometry.drawRange.count+1));
  }
  const exhaustPoint=obj.position.clone().addScaledVector(e.heading,-14);
  points.setXYZ(0,exhaustPoint.x,exhaustPoint.y,exhaustPoint.z);points.needsUpdate=true;
  line.material.opacity=clamp((limit-dist)/1800)*clamp(.3+e.speed/950+Math.abs(e.bank)*.33);
  if(obj.userData.full.visible){
    for(const jet of obj.userData.full.userData.jets)jet.scale.z=1.15+e.speed*.009;
  }
}
function retireShip(e){
  releaseWake(e);
  if(e.capital)e.obj.traverse(m=>{if(m.isInstancedMesh)m.dispose()});
  for(const other of enemies)if(other.capital)for(const mount of other.mounts)if(mount.target===e)mount.target=null;
  for(const pilot of enemies)if(pilot.rival===e){
    pilot.rival=null;pilot.burst=0;pilot.breakUntil=0;
  }
}
function releaseWake(e){
  if(!e.wake)return;
  scene.remove(e.wake);e.wake.geometry.dispose();e.wake.material.dispose();e.wake=null;
}

function encounterReadout(x,y,width,height,mini){
  const witness=enemies.find(e=>e.hp>0&&e.rival?.hp>0);
  if(!witness){
    const capital=enemies.find(e=>e.capital&&e.hp>0);
    if(!capital)return;
    const {team}=capital,group=enemies.filter(e=>e.team===team&&e.hp>0);
    const total=type=>group.filter(e=>e.capital===type).length;
    ctx.fillStyle='#03132bde';ctx.fillRect(x,y,width,height);
    const c=team.hostile?red:amber;
    label(team.hostile?'敵対艦隊':'中立艦隊',x+8,y+(mini?16:20),c,mini?12:14);
    label('空母 '+total('carrier')+'　護衛 '+total('escort')+'　艦載機 '+total(undefined),x+8,y+height-10,'white',mini?10:12);
    return;
  }
  const a=witness.team,b=witness.rival.team;
  const raiders=a.raider?a:b,patrol=a.raider?b:a;
  const nearest=Math.min(...enemies.filter(e=>e.team===a||e.team===b).map(e=>e.distance));
  ctx.fillStyle='#03132bde';ctx.fillRect(x,y,width,height);
  const mid=x+width/2,gap=mini?6:9,font=mini?10:12;
  const responding=patrol.counter===raiders;
  const clash=a.armada&&b.armada?'艦隊戦':a.armada||b.armada?'艦隊・編隊戦':'編隊戦';
  label(responding?clash:'勢力接近',x+gap,y+(mini?13:16),'#f5fdff',font);
  label((nearest/1000).toFixed(1)+' km',x+width-gap,y+(mini?13:16),cyan,font,'right');
  // The three bars on each side keep their slots when a ship is lost.
  function drawTeam(team,left,caption,color){
    const members=enemies.filter(e=>e.team===team&&e.hp>0);
    const bar=(width/2-gap*2-4)/3;
    label(caption+(team.armada?'艦隊':'編隊')+' '+members.length,left,y+(mini?28:35),color,font);
    for(const slot of [-1,0,1]){
      const e=members.find(m=>m.slot===slot);
      const px=left+(slot+1)*(bar+2),py=y+height-(mini?11:14);
      ctx.fillStyle='#344457';ctx.fillRect(px,py,bar,5);
      if(e){
        ctx.fillStyle=color;ctx.fillRect(px,py,bar*e.hp/e.s.hp,5);
      }
    }
  }
  drawTeam(raiders,x+gap,'襲撃',red);
  drawTeam(patrol,mid+gap,patrol.hostile?'敵対':responding?'反撃':'中立',patrol.hostile?red:amber);
}
// The HUD keeps faction paint separate from the red/yellow relationship cue.
function patrolReadout(mini){
  const nose=facing();
  let subject=null,best=-Infinity;
  for(const e of enemies){
    if(!e.team.fleet||e.hp<=0)continue;
    const delta=e.obj.position.clone().sub(pos());
    const range=delta.length(),alignment=delta.normalize().dot(nose);
    const score=alignment-range/9400;
    if(range<=6100&&alignment>.35&&score>best){best=score;subject=e}
  }
  const x=9,y=w<540?151:103,width=mini?132:184,height=mini?45:57;
  if(!subject)return encounterReadout(x,y,width,height,mini);
  const {team,s,load,stage}=subject;
  const hostile=team.hostile,accent=hostile?red:amber;
  ctx.fillStyle='#03132bd9';ctx.fillRect(x,y,width,height);
  ctx.fillStyle=accent;ctx.fillRect(x,y,3,height);
  label((hostile?'敵対':'中立')+'　'+team.fleet.name,x+10,y+(mini?13:16),accent,mini?10:13);
  label(parts[0][load[0]].name+' / '+s.gun,x+10,y+(mini?26:33),'#e5faff',mini?10:13);
  label(stage,x+10,y+(mini?39:49),'#85f6ff',mini?10:12);
}
function patrolBrief(){
  const formations=new Set(enemies.filter(e=>e.hp>0).map(e=>e.team));
  if(!formations.size)return '';
  let result='';
  for(const team of formations){
    const color=team.hostile?red:amber;
    const callSign=team.fleet?team.planet.name+'　'+team.fleet.name:(team.raider?'宇宙　襲撃':'宇宙　航行')+(team.armada?'艦隊':'編隊');
    result+=`<h3 style="color:${color}">${callSign}　／　${team.hostile?'自機に敵対':'自機には中立'}</h3>`;
    for(const e of enemies.filter(e=>e.team===team&&e.hp>0)){
      if(e.capital){
        const status=e.slot?'砲台稼働 '+e.mounts.filter(m=>!m.lost).length+'/4':e.noLaunch?'発艦停止':'発艦 '+e.launches+' 機';
        result+='<div class="patrolInfo"><b>'+e.name+'　'+e.stage+'　'+Math.ceil(e.hp/e.s.hp*100)+'%</b>　'+status+(e.drift?' ・ 推進器損傷':'')+'</div>';
        continue;
      }
      const names=e.load.map((id,i)=>parts[i][id].name);
      result+=`<div class="patrolInfo"><b>${team.armada?'艦載機':e.slot?'僚機':'隊長機'}　${e.stage}　${Math.ceil(e.hp/e.s.hp*100)}%</b>　${names.join(' ・ ')}</div>`;
    }
  }
  return '<div class="patrolBrief">'+result+'</div>';
}
