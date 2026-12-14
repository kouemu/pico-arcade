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
  }
};
function patrolLoad(fleet,slot){
  if(!fleet)return parts.map(list=>Math.floor(rng()*list.length));
  return fleet.parts.map((pool,index)=>{
    // Squadron leaders fly the signature hull. Their other five parts vary.
    if(slot===0&&index===0)return pool[0];
    const roll=rng();
    return pool[roll<.58?0:roll<.88?1:2];
  });
}
function patrolSurface(p,point){
  const n=point.clone().sub(p.center),alt=n.length()-p.r;
  // Above all peaks the exact triangle query is unnecessary.
  return alt>p.rough*1.65+200?alt:alt-p.surface(n.normalize());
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
function spawn(requestHostile,viewer=environment(pos())){
  const {n,p,alt,clearance}=viewer;
  const home=alt<AIR_TOP?p:null,fleet=home?patrols[p.name]:null;
  // Only space encounters may start hostile. Local patrols still retaliate
  // as a group when struck, and an existing pursuit can cross the boundary.
  const hostile=!home&&requestHostile;
  let axis=facing(),side=V(1,0,0).applyQuaternion(player.quaternion);
  if(home){
    axis.projectOnPlane(n);if(axis.length()<.1)axis.crossVectors(n,side);
    axis.normalize();side.crossVectors(axis,n).normalize();
  }
  const approach=home?patrolApproach(home):null;
  const center=approach?.center??pos().clone();
  if(!approach){
    // Put local patrols on a visible pass. In open space neutral traffic
    // stays off to one side.
    const lateral=!home&&!hostile?2850:0;
    center.addScaledVector(axis,lateral?4750:5550).addScaledVector(side,lateral);
    // During descent the point ahead can already be in the atmosphere. Leave
    // room for both wingmen, moving the full flight to a tangent if needed.
    const margin=Math.hypot(spaceWing.width,spaceWing.depth)+35;
    if(!home&&center.distanceTo(p.center)<p.r+AIR_TOP+margin){
      axis=tangentHeading(axis,n);
      side.crossVectors(axis,n).normalize();
      center.copy(pos()).addScaledVector(axis,lateral?4750:5550).addScaledVector(side,lateral);
    }
  }else{
    const normal=center.clone().sub(p.center).normalize();
    axis=tangentHeading(approach.dir,normal);side.crossVectors(axis,normal).normalize();
  }
  const dir=axis.clone().negate();
  const team={hostile,detected:false,dir,side,anchor:center,planet:home,fleet,expires:clock+75};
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
  for(const slot of [0,-1,1]){
    const load=patrolLoad(fleet,slot),s=stats(load);
    const obj=formationShip(load,fleet?.trim??(hostile?0xff304b:0xf7b432),fleet?.paint);
    obj.scale.setScalar(2.6);
    const rank=fleet===patrols.EMBER?(slot===-1?2:slot):Math.abs(slot);
    const offset=side.clone().multiplyScalar(slot*(fleet?.width??spaceWing.width)).addScaledVector(axis,rank*(fleet?.depth??spaceWing.depth));
    obj.position.copy(center).add(offset);
    let level=0;
    const heading=dir.clone();
    if(home){
      const stagger=fleet===patrols.RIME?(slot+1)*311:Math.abs(slot)*58;
      level=Math.max(165,team.level+stagger);
      obj.position.copy(approachSlot(p,obj.position,dir,side,level,slot));
      const normal=obj.position.clone().sub(p.center).normalize();
      heading.copy(tangentHeading(dir,normal));
      obj.quaternion.setFromRotationMatrix(new T.Matrix4().lookAt(V(),heading,normal));
      offset.copy(obj.position).sub(center);
    }else obj.quaternion.setFromUnitVectors(forward,heading);
    const phase=rng()*2*Math.PI;
    enemies.push({obj,team,load,slot,offset,level,s,hp:s.hp,phase,fire:clock+3,vel:V(),heading,
      speed:fleet?.pace??223,bank:0,replan:0,passUntil:0,passSide:slot||1,stage:'巡航'});
  }
  return team;
}
function advancePatrol(team,dt){
  if(team.detected)return;
  if(!team.planet){team.anchor.addScaledVector(team.dir,223*dt);return}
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
    if(fleet===patrols.AQUA){
      // Harbor wings split over the water and cross back through the lead.
      const sweep=Math.sin(elapsed*.58+e.phase*.12);
      const cross=slot*(810+340*sweep)*(1-closing)-slot*330*below;
      goal.addScaledVector(side,cross+(slot?0:290*sweep));
      level=T.MathUtils.lerp(playerLevel,155+67*Math.abs(slot)+38*sweep,low*(1-closing*.84));
      pace=s.speed*(.54-.22*closing);
      e.stage=closing>.5?'交差':'左右展開';
    }else if(fleet===patrols.EMBER){
      // A staggered procession through the gorge. The rear ships pause their
      // advance when the previous ship is still in the same narrow passage.
      goal.addScaledVector(side,slot*(110+80*closing));
      level=T.MathUtils.lerp(playerLevel,251+72*Math.abs(slot),low*(1-closing*.78));
      pace=s.speed*(.435-.158*closing);
      if(enemies.some(other=>other!==e&&other.team===team&&other.obj.position.distanceToSquared(at)<340**2&&
        other.obj.position.distanceToSquared(pos())<distance*distance))pace*=.7;
      e.stage='縦列進出';
    }else{
      // The three observatory pilots take turns descending through the spires.
      const cycle=(elapsed+5*(slot+1))%15;
      const high=T.MathUtils.smoothstep(cycle,7,12)*(1-T.MathUtils.smoothstep(cycle,13,15))+
        (1-T.MathUtils.smoothstep(cycle,0,4));
      const arc=(slot||1)*(220+890*high);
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
      e.passUntil=clock+(fleet===patrols.EMBER?3.9:2.8);
      e.returnAt=e.passUntil+2.7;
    }
    if(clock<e.passUntil){
      goal.copy(e.exit).multiplyScalar(1420);
      pace=s.speed*(fleet===patrols.EMBER?.4:.56);
      level=fleet===patrols.RIME?playerLevel+1120:T.MathUtils.lerp(playerLevel,fleet.level,low);
      e.stage=fleet===patrols.RIME?'上昇旋回':'離脱旋回';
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

function orbitPilot(e,delta,dist,dt){
  const {obj,s,team}=e;
  const aim=team.detected?delta.clone():team.anchor.clone().add(e.offset).sub(obj.position).normalize();
  if(team.detected&&dist<1050)aim.addScaledVector(V(Math.cos(e.phase),Math.sin(e.phase),.25),1.45).normalize();
  const rotation=new T.Quaternion().setFromUnitVectors(forward,aim);
  obj.quaternion.rotateTowards(rotation,dt*(s.yaw+s.pitch)*rad*.65);
  e.heading.copy(forward).applyQuaternion(obj.quaternion);
  e.speed=team.detected?s.speed*(dist>1800?.63:.32):223;
  e.path=null;
  e.vel.copy(e.heading).multiplyScalar(e.speed);
  obj.position.addScaledVector(e.vel,dt);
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
  const reach=fleet===patrols.EMBER?2260:fleet===patrols.RIME?3020:2850;
  if(dist>=reach||e.heading.dot(dir)<.86)return;
  if(ground.alt<AIR_TOP&&!visibleAcross(ground.p,obj.position,pos())){
    e.fire=clock+.23;return;
  }
  shoot(obj,s,false,dir);
  let delay=1.25+s.interval*2+rng()*.8;
  if(fleet===patrols.AQUA){
    // Short paired flashes from the two harbor flanks, then a longer pause.
    e.pair=!e.pair;
    delay=e.pair?.36+s.interval:3.12+s.interval+rng()*.65;
  }else if(fleet===patrols.EMBER){
    delay=2.16+s.interval*2.5+rng()*.73;
  }else if(fleet===patrols.RIME){
    delay=e.stage==='急降下'?1.4+s.interval:2.65+s.interval*2;
  }
  e.fire=clock+delay;
}
function ai(dt){
  // Preserve the original grace period, encounter odds and population cap.
  if(clock>=waveAt){
    const present=faction=>enemies.some(e=>e.team.hostile===faction);
    if(enemies.length<6){
      const sky=environment(pos());
      const hostile=sky.alt>=AIR_TOP&&(present(false)||(!present(true)&&rng()<.72));
      if(!present(hostile)){
        const team=spawn(hostile,sky);
        message((team.fleet?team.fleet.name+'　｜　':'')+(team.hostile?'敵対編隊を探知':'中立編隊が付近を航行中'));
      }
    }
    waveAt=clock+36+36*rng();
  }
  if(!enemies.length)return;
  const viewer=environment(pos());
  for(const team of new Set(enemies.map(e=>e.team)))advancePatrol(team,dt);
  for(const e of enemies){
    const {obj,team}=e,delta=pos().clone().sub(obj.position),dist=delta.length(),dir=delta.normalize();
    const ground=environment(obj.position);
    obj.userData.full.visible=dist<1250;obj.userData.far.visible=dist>=1250;
    if(team.hostile&&dist<4720)team.detected=true;
    if(team.detected&&team.since===undefined)team.since=clock;
    if(ground.alt<AIR_TOP)surfacePilot(e,ground,viewer,dt);
    else orbitPilot(e,dir,dist,dt);
    patrolFire(e,ground,dist,dir);
    patrolWake(e,dist);
    if(dist<18)hurt(12);
    if(dist>14500||(!team.detected&&clock>team.expires))e.depart=true;
  }
}

// Fading, world-space engine wakes let a pilot read a banking turn between
// buildings. One small buffer per local craft, filled at fixed time intervals.
function patrolWake(e,dist){
  const {obj,team}=e;
  if(!team.fleet)return;
  if(!e.wake){
    const geometry=new T.BufferGeometry(),count=22;
    geometry.setAttribute('position',new T.BufferAttribute(new Float32Array(3*count),3));
    const colors=new Float32Array(4*count),color=new T.Color(team.fleet.trail);
    for(let i=0;i<count;i++)colors.set([color.r,color.g,color.b,.84*(1-i/(count-1))],4*i);
    geometry.setAttribute('color',new T.BufferAttribute(colors,4));
    const line=new T.Line(geometry,new T.LineBasicMaterial({vertexColors:true,transparent:true,depthWrite:false}));
    line.frustumCulled=false;geometry.setDrawRange(0,0);
    scene.add(line);e.wake=line;e.recordAt=clock;
  }
  const line=e.wake,geometry=line.geometry,points=geometry.attributes.position;
  line.visible=dist<4200&&e.speed>40;
  if(!line.visible){geometry.setDrawRange(0,0);return}
  if(clock>=e.recordAt){
    e.recordAt=clock+.033;
    points.array.copyWithin(3,0,points.array.length-3);
    geometry.setDrawRange(0,Math.min(points.count,geometry.drawRange.count+1));
  }
  const exhaustPoint=obj.position.clone().addScaledVector(e.heading,-14);
  points.setXYZ(0,exhaustPoint.x,exhaustPoint.y,exhaustPoint.z);points.needsUpdate=true;
  line.material.opacity=clamp((4200-dist)/1800)*clamp(.3+e.speed/950+Math.abs(e.bank)*.33);
  if(obj.userData.full.visible){
    for(const jet of obj.userData.full.userData.jets)jet.scale.z=1.15+e.speed*.009;
  }
}
function releaseWake(e){
  if(!e.wake)return;
  scene.remove(e.wake);e.wake.geometry.dispose();e.wake.material.dispose();e.wake=null;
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
  if(!subject)return;
  const {team,s,load,stage}=subject;
  const hostile=team.hostile,accent=hostile?red:amber;
  const x=9,y=w<540?151:103,width=mini?132:184,height=mini?45:57;
  ctx.fillStyle='#03132bd9';ctx.fillRect(x,y,width,height);
  ctx.fillStyle=accent;ctx.fillRect(x,y,3,height);
  label((hostile?'敵対':'中立')+'　'+team.fleet.name,x+10,y+(mini?13:16),accent,mini?10:13);
  label(parts[0][load[0]].name+' / '+s.gun,x+10,y+(mini?26:33),'#e5faff',mini?10:13);
  label(stage,x+10,y+(mini?39:49),'#85f6ff',mini?10:12);
}
function patrolBrief(){
  const formations=new Set(enemies.filter(e=>e.team.fleet&&e.hp>0).map(e=>e.team));
  if(!formations.size)return '';
  let result='';
  for(const team of formations){
    const color=team.hostile?red:amber;
    result+=`<h3 style="color:${color}">${team.planet.name}　${team.fleet.name}　／　${team.hostile?'敵対':'中立'}</h3>`;
    for(const e of enemies.filter(e=>e.team===team&&e.hp>0)){
      const names=e.load.map((id,i)=>parts[i][id].name);
      result+=`<div class="patrolInfo"><b>${e.slot?'僚機':'隊長機'}　${e.stage}</b>　${names.join(' ・ ')}</div>`;
    }
  }
  return '<div class="patrolBrief">'+result+'</div>';
}
