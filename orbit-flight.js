'use strict';
// Flight controls, surface operations and impact effects for ORBIT BREAK.
// World positions are in metres. All approach checks use the live terrain mesh.
const LEG_HEIGHT=3.2, PAD_RADIUS=94, PAD_RANGE=4200, GRAVITY_DRAG=.84;
const landing={mode:'free',site:null,gear:0,view:0,look:0,yaw:.8,pitch:.23};
const shock={until:-1,length:1,strength:0};
let crash=null;
function isParked(){return landing.mode==='parked'}
function onApproach(){return landing.mode==='align'||landing.mode==='descend'}
function shockLevel(){
  return shock.strength*T.MathUtils.smoothstep((shock.until-clock)/shock.length,0,.86);
}
function controlHit(d){
  if(isParked()||crash)return;
  const stress=clamp(d/spec.hp*2.4+(1-profile.hp/spec.hp)*.28);
  shock.length=.75+1.15*stress;
  shock.strength=.48+.52*stress;
  shock.until=clock+shock.length;
  shock.sign=rng()<.5?-1:1;
  shock.phase=rng()*Math.PI*2;
  // A short impulse at impact, followed by a diminishing servo oscillation.
  angular.add(V(Math.sin(shock.phase)*16,shock.sign*18,shock.sign*61).multiplyScalar(shock.strength));
  if(onApproach())cancelApproach();
}
function steerBody(dt,pitch,yaw,roll){
  const power=effect['小回り']>clock?1.64:effect['旋回強化']>clock?1.4:1;
  const cmd=V(pitch*spec.pitch,yaw*spec.yaw,roll*spec.roll).multiplyScalar(power);
  const loss=shockLevel();
  if(loss>0){
    const t=clock+shock.length-shock.until,phase=shock.phase;
    cmd.multiplyScalar(1-loss*.76);
    cmd.x+=loss*(11*Math.cos(t*11+phase)+4*Math.sin(t*24));
    cmd.y+=loss*(shock.sign*10+12*Math.sin(t*8+phase));
    cmd.z+=loss*shock.sign*(22+21*Math.cos(t*13));
  }
  const response=(assist?22:10)*(1-.58*loss);
  angular.lerp(cmd,1-Math.exp(-dt*response));
  player.rotateX(angular.x*rad*dt);player.rotateY(angular.y*rad*dt);player.rotateZ(angular.z*rad*dt);
  player.quaternion.normalize();
}
function flightReset(){
  rail=null;itinerary=null;
  clearWreck();
  landing.mode='free';landing.site=null;landing.gear=landing.view=landing.look=0;
  shock.until=-1;terrainAlarm.next=0;terrainAlarm.dist=0;
  player.visible=true;
  for(const jet of player.userData.jets)jet.visible=true;
  if(landing.legs)landing.legs.visible=false;
  if(landing.shadow)landing.shadow.visible=false;
  if(landing.dust)landing.dust.visible=false;
  $('land').hidden=$('visit').hidden=true;
}

// Distinguish closing speed from sideways motion. A scrape removes only
// inward motion, with no reflected impulse or artificial upward velocity.
function impact(normal,label,other=null){
  const motion=velocity.clone().add(fall);
  if(other)motion.sub(other.vel);
  const closing=-motion.dot(normal),speed=motion.length();
  if(closing<=0)return;
  if(closing>=14&&closing>=speed*.67){
    shatter(label);return;
  }
  if(speed>4&&hurt(4+Math.round(Math.min(1300,speed)*.013),true))message(label+'に接触');
  if(!other)for(const v of [velocity,fall])v.projectOnPlane(normal);
}
// Sweep both ships between physics updates. A boosted pass can travel
// farther than a fighter's entire width in one update.
function shipContact(e,from=pos(),before=e.obj.position){
  const start=from.clone().sub(before);
  const delta=pos().clone().sub(e.obj.position).sub(start);
  const c=start.lengthSq()-24**2;
  if(c>0){
    const a=delta.lengthSq(),b=start.dot(delta),disc=b*b-a*c;
    if(a<1e-9||b>=0||disc<0)return;
    const first=(-b-Math.sqrt(disc))/a;
    if(first>1)return;
    start.addScaledVector(delta,first);
  }
  impact(start.normalize(),'他機',e);
}
function shatter(label){
  if(crash)return;
  const root=group(scene),pieces=[];
  const inherited=velocity.clone().add(fall).clampLength(0,95).multiplyScalar(.25);
  player.updateMatrixWorld(true);
  player.traverseVisible(m=>{
    if(!m.isMesh||m.geometry===plume)return;
    const piece=new T.Mesh(m.geometry,m.material);
    m.matrixWorld.decompose(piece.position,piece.quaternion,piece.scale);
    root.add(piece);
    const vel=piece.position.clone().sub(pos()).multiplyScalar(2+rng()*4);
    vel.add(inherited).add(V(rng()-.5,rng()-.3,rng()-.5).multiplyScalar(36));
    pieces.push({piece,vel,spin:V(rng()-.5,rng()-.5,rng()-.5).multiplyScalar(9)});
  });
  crash={root,pieces,start:clock,label};
  player.visible=false;keys={};speed=throttle=0;velocity.setScalar(0);fall.setScalar(0);
  assist=false;shock.until=-1;landing.mode='free';shake=1;
  for(const {line} of ribbons)line.visible=false;
  flash(pos(),69,0xff782d);tone(170,21,1.1,.25);
}
function clearWreck(){
  if(crash){scene.remove(crash.root);crash=null}
}
function advanceWreck(dt){
  const age=clock-crash.start,env=environment(pos());
  for(const {piece,vel,spin} of crash.pieces){
    vel.addScaledVector(env.n,-dt*env.gravity).multiplyScalar(Math.exp(-dt*.72));
    piece.position.addScaledVector(vel,dt);
    piece.rotateX(spin.x*dt);piece.rotateZ(spin.z*dt);
  }
  shake=Math.exp(-age*4.6);
  if(age>=1.7){
    const label=crash.label;
    dockAfterLoss(label+'に正面衝突して大破');
  }
}
function dockAfterLoss(reason){
  profile.cargo=0;profile.hp=spec.hp;profile.fuel=Math.max(180,profile.fuel);
  dock(reason+' ｜ 積荷を失い、救難艇で帰還しました',savedBase());
}


// The platform at each course entrance is above local water, lava or ice.
// It is a real collision surface with a separate rim and a level upper deck.
function deckHeight(p,pt){
  const pad=p.pad;
  if(!pad||Math.abs(pt.x-pad.top.x)>PAD_RANGE+PAD_RADIUS)return null;
  const d=pt.clone().sub(pad.top),height=d.dot(p.entry);
  if(height>PAD_RANGE||height< -200||d.lengthSq()-height*height>PAD_RADIUS**2)return null;
  return height;
}
function surfaceAt(env,pt){
  const {p,n}=env;
  const onPad=deckHeight(p,pt);
  if(onPad!==null){
    const rel=pt.clone().sub(p.pad.top).projectOnPlane(p.entry),r=rel.length();
    if(onPad<0&&PAD_RADIUS-r<-onPad){
      return {gap:r-PAD_RADIUS,normal:rel.normalize(),allowed:false,kind:'着陸台側面'};
    }
    return {gap:onPad,normal:p.entry.clone(),allowed:r<PAD_RADIUS-12,kind:'着陸台'};
  }
  const normal=V();
  const height=p.surface(n,normal),cos=normal.dot(n);
  const water=p.biome===0&&height<.034*p.rough,lava=p.biome===1&&height<.13*p.rough;
  const kind=water?'水面':lava?'溶岩':cos<.956?'急斜面':'地面';
  return {gap:(env.alt-height)*cos,normal,allowed:kind==='地面',kind};
}
function groundContact(pt){
  const env=environment(pt);
  if(env.clearance>80)return null;
  return surfaceAt(env,pt);
}
function canSettle(surface){
  if(!surface.allowed)return false;
  const motion=velocity.clone().add(fall),n=surface.normal;
  const sink=-motion.dot(n);
  return sink>=-.5&&sink<=11.5&&motion.projectOnPlane(n).length()<47&&throttle<=.13&&
    up.clone().applyQuaternion(player.quaternion).dot(n)>.918&&Math.abs(facing().dot(n))<.31;
}
function flySegment(dt,env){
  // Subdivide travel in world metres. A boosted flight must not skip over
  // the edge of a structure or an asteroid between simulation updates.
  const delta=velocity.clone().add(fall).multiplyScalar(dt);
  const count=Math.max(1,Math.ceil(delta.length()/(env.alt>AIR_TOP?16:5)));
  delta.multiplyScalar(1/count);
  const candidate=V();
  for(let i=0;i<count;i++){
    candidate.copy(pos()).add(delta);
    let wall=obstacle(candidate,8),label=wall&&(env.alt>AIR_TOP?'宇宙の障害物':'建造物');
    if(!wall&&env.clearance<115){
      const floor=groundContact(candidate);
      if(floor){
        const gear=onApproach()||landing.gear>.48||speed<62;
        const limit=gear?LEG_HEIGHT:6;
        if(floor.gap<=limit){
          if(canSettle(floor)&&floor.gap<=LEG_HEIGHT+.05){
            const seat=candidate.clone().addScaledVector(floor.normal,LEG_HEIGHT-floor.gap);
            if(!nearbyBuilding(seat,11)){parkShip(seat,floor.normal,floor.kind);return}
          }
          wall=floor.normal;label=floor.kind;
        }
      }
    }
    if(wall){
      if(onApproach())cancelApproach();
      impact(wall,label);
      if(crash)return;
      // The last safe point and the tangent together let a wing skim the
      // surface without tunnelling into the next obstacle or bouncing back.
      delta.addScaledVector(wall,-Math.min(0,delta.dot(wall)));
      const glide=pos().clone().add(delta);
      if(!obstacle(glide,8)&&(env.clearance>115||(groundContact(glide)?.gap??Infinity)>=LEG_HEIGHT))pos().copy(glide);
    }else pos().copy(candidate);
  }
}
function parkShip(seat,normal,kind){
  landing.mode='parked';landing.gear=1;landing.kind=kind;
  landing.yaw=.78;landing.pitch=.21;
  const heading=tangentHeading(facing(),normal);
  pos().copy(seat);player.quaternion.copy(upright(normal,heading));
  speed=throttle=bank=cruise=0;assist=false;shock.until=-1;
  for(const key of ['加速','緊急上昇'])delete effect[key];
  angular.setScalar(0);velocity.setScalar(0);fall.setScalar(0);
  landing.site={seat:seat.clone(),normal:normal.clone(),heading};
  tone(144,86,.24);message('着陸完了');
  if(kind!=='着陸台')questEvent('land',1,environment(pos()).p);
  save();
}
function siteBelow(p,n){
  const foot=p.center.clone().addScaledVector(n,p.r+p.surface(n));
  const env=environment(foot),floor=surfaceAt(env,foot);
  if(!floor.allowed||floor.kind!=='地面'||Math.abs(floor.gap)>.5)return null;
  const normal=floor.normal,seat=foot.addScaledVector(normal,LEG_HEIGHT);
  if(nearbyBuilding(seat,28))return null;
  // Check the full span of a fighter around a crest or triangle seam.
  const east=tangentHeading(facing(),n),north=east.clone().cross(n);
  for(const dir of [east,north])for(const s of [-10,10]){
    const probe=seat.clone().addScaledVector(dir,s);
    const contact=surfaceAt(environment(probe),probe);
    if(!contact.allowed||Math.abs(contact.gap-LEG_HEIGHT)>1.45)return null;
  }
  return {seat,normal,kind:floor.kind};
}
function clearApproach(from,to,vertical){
  const steps=Math.max(1,Math.ceil(from.distanceTo(to)/12)),point=V();
  for(let i=0;i<=steps;i++){
    point.copy(from).lerp(to,i/steps);
    if(nearbyBuilding(point,19))return false;
    if(!vertical&&environment(point).clearance<16)return false;
  }
  return true;
}
function landingSite(env){
  const {p,n}=env;
  const axis=tangentHeading(facing(),n),side=axis.clone().cross(n).normalize();
  const here=pos(),pad=p.pad.top.clone().addScaledVector(p.entry,LEG_HEIGHT);
  function approach(site){
    if(!site)return null;
    const radial=site.seat.clone().sub(p.center).normalize();
    const diff=here.clone().sub(site.seat),h=diff.dot(radial);
    if(h< -85)return null;
    const lateral=diff.projectOnPlane(radial).length();
    const hover=site.seat.clone().addScaledVector(radial,Math.max(lateral>26?82:0,h));
    if(lateral>26&&(!clearApproach(here,hover,false)||env.clearance<20))return null;
    if(!clearApproach(hover,site.seat,true))return null;
    return {...site,radial,hover,heading:axis,direct:lateral<=26};
  }
  const offset=here.clone().sub(pad).projectOnPlane(p.entry);
  if(p.entry.dot(n)>.9&&offset.length()<PAD_RANGE){
    // Allow a straight descent at the edge of the safe area, even when
    // there is too little clearance for a transfer to the centre.
    if(env.clearance<24&&offset.length()<PAD_RADIUS-14)pad.add(offset);
    const good=approach({seat:pad,normal:p.entry.clone(),kind:'着陸台'});
    if(good)return good;
  }
  const below=approach(siteBelow(p,n));
  if(below)return below;
  // Search nearby clear ground, closest first. Never cross a tower to land.
  for(const radius of [65,170,340,620,1040,1530,2120,2650]){
    for(let i=0;i<20;i++){
      const theta=i*Math.PI/10;
      const dir=n.clone().multiplyScalar(p.r).addScaledVector(axis,radius*Math.cos(theta))
        .addScaledVector(side,radius*Math.sin(theta)).normalize();
      const result=approach(siteBelow(p,dir));
      if(result)return result;
    }
  }
  return null;
}


// VTOL assistance is optional. Low, level manual landings use the very same
// footprint, sink rate, attitude and touchdown checks as an assisted flight.
function cancelApproach(){
  if(!onApproach())return;
  landing.mode='free';landing.site=null;
  message('着陸補助を解除');
}
// A safe touchdown between towers can still point straight at a wall.
// Probe the initial climb and the first seconds of forward flight, preferring
// the current heading. Pad exits use the already protected course corridor.
function chooseDeparture(site,env){
  const {n,p}=env,base=tangentHeading(site.heading,n);
  site.liftHeight=58;site.liftPitch=.14+p.g/165;
  if(canVisit())return;
  urbanize(pos());
  const probe=V(),start=site.seat;
  let best=0,ceiling=245;
  for(let y=15;y<=260;y+=8){
    if(nearbyBuilding(probe.copy(start).addScaledVector(n,y),17)){
      ceiling=Math.max(12,y-23);break;
    }
  }
  for(const height of [Math.min(85,ceiling),Math.min(155,ceiling),ceiling]){
    for(let i=0;i<24;i++){
      const yaw=Math.ceil(i*.5)*(i%2?1:-1)*Math.PI/12;
      const dir=base.clone().applyAxisAngle(n,yaw);
      let clear=0;
      for(let d=0;d<=720;d+=16){
        // The lower bound covers terrain, the upper one covers overhangs.
        probe.copy(start).addScaledVector(dir,d).addScaledVector(n,height+d*site.liftPitch-12);
        if(environment(probe).clearance<19||nearbyBuilding(probe,23))break;
        const rise=Math.min(d*1.6,95);
        if(nearbyBuilding(probe.addScaledVector(n,rise*.5),26)||
            nearbyBuilding(probe.addScaledVector(n,rise*.5),26))break;
        clear=d;
      }
      if(clear>best){
        best=clear;site.heading=dir;site.liftHeight=height;
      }
      if(best>=720)return;
    }
  }
}
function toggleLanding(){
  if(mode!=='flight'||crash)return;
  if(onApproach()){cancelApproach();return}
  if(landing.mode==='lift')return;
  if(profile.fuel<=0){message('燃料切れ ｜ メニューから救援要請');return}
  if(isParked()){
    chooseDeparture(landing.site,environment(pos()));
    landing.mode='lift';throttle=.3;
    landing.liftAt=clock;
    tone(190,760,.52);message('離陸');
    return;
  }
  const env=environment(pos());
  if(env.alt>=AIR_TOP||env.clearance>3500){message('対地高度 3500 m 以下で着陸補助を使用できます');return}
  if(speed>850){message('850 m/s 以下に減速してください');return}
  urbanize(pos());
  const site=landingSite(env);
  if(!site){message('着陸地点なし ｜ 開けた陸地へ移動');return}
  assist=false;landing.site=site;
  landing.mode=site.direct?'descend':'align';
  velocity.add(fall);fall.setScalar(0);
  angular.setScalar(0);delete effect['加速'];
  message(site.kind==='着陸台'?'着陸台へ進入':'着陸地点を確保');
}
function descentBrake(env,dt){
  if(env.clearance>320||throttle>.13||speed>120||profile.fuel<=0)return;
  if(up.clone().applyQuaternion(player.quaternion).dot(env.n)<.91)return;
  const floor=surfaceAt(env,pos());
  if(!floor.allowed)return;
  const sink=-fall.dot(env.n)-velocity.dot(env.n);
  const limit=clamp((floor.gap-LEG_HEIGHT)*.32+3.5,3.5,55);
  if(sink>limit)fall.addScaledVector(env.n,Math.min(sink-limit,dt*140));
}
function assistedMotion(env,dt){
  const site=landing.site;
  if(isParked()){
    const turn=+!!keys.KeyD-!!keys.KeyA,tilt=+!!keys.KeyS-!!keys.KeyW;
    landing.yaw+=turn*dt*1.3;
    landing.pitch=clamp(landing.pitch+tilt*dt*.85,.045,1.05);
    return;
  }
  if(landing.mode==='lift'){
    const height=pos().clone().sub(site.seat).dot(env.n);
    const pitch=site.liftPitch;
    const heading=tangentHeading(site.heading,env.n).addScaledVector(env.n,pitch).normalize();
    const rot=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(V(),heading,env.n));
    player.quaternion.rotateTowards(rot,dt*1.2);
    // Blend into forward flight once clear of the legs and ground.
    const ready=landing.kind==='着陸台'||player.quaternion.angleTo(rot)<.08;
    const rising=ready?clamp(height/site.liftHeight):0;
    velocity.lerp(env.n.clone().multiplyScalar(48).addScaledVector(heading,52*rising*rising),1-Math.exp(-dt*5));
    const headroom=pos().clone().addScaledVector(env.n,18);
    if((ready&&height>=site.liftHeight)||(height>5&&nearbyBuilding(headroom,10))){
      landing.mode='free';landing.site=null;
      fall.copy(env.n).multiplyScalar(Math.max(0,velocity.dot(env.n)));
      velocity.sub(fall);message('離陸完了 ｜ 手動操縦');
    }
    return;
  }
  const transfer=landing.mode==='align';
  const target=transfer?site.hover:site.seat;
  const delta=target.clone().sub(pos()),distance=delta.length();
  const h=delta.dot(site.radial),flat=delta.projectOnPlane(site.radial);
  if(transfer&&distance<7&&velocity.length()<20)landing.mode='descend';
  const limit=transfer?272:135;
  const vertical=transfer?clamp(h*1.6,-110,120):clamp(h*.88-1.95,-245,14);
  const wanted=flat.multiplyScalar(1.7).clampLength(0,limit).addScaledVector(site.radial,vertical);
  velocity.lerp(wanted,1-Math.exp(-dt*4.9));
  const tilt=clamp((-h-6)/55);
  const normal=site.normal.clone().lerp(site.radial,tilt).normalize();
  player.quaternion.rotateTowards(upright(normal,site.heading),dt*2.5);
  throttle=clamp(.035+velocity.length()*.00032,.035,.12);
  bank=T.MathUtils.damp(bank,0,5,dt);
  if(distance<.65&&velocity.length()<10&&player.quaternion.angleTo(upright(normal,site.heading))<.18&&!transfer){
    parkShip(site.seat,site.normal,site.kind);
  }
}


// Procedural deck paint. All panels, numbers and lighting follow the
// district palette. One texture per port keeps the surface a single draw.
function deckPaint(p){
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
  const tint='#'+p.glow.toString(16).padStart(6,'0');
  const size=matchMedia('(any-pointer:coarse)').matches?1024:1536;
  canvas.width=canvas.height=size;
  ctx.translate(size/2,size/2);ctx.scale(size/1024,size/1024);
  ctx.fillStyle=['#20374e','#342e32','#29344e'][p.arch];ctx.fillRect(-512,-512,1024,1024);
  const turn=2*Math.PI;
  function arc(r,color,line,a=0,b=turn){
    ctx.strokeStyle=color;ctx.lineWidth=line;ctx.beginPath();ctx.arc(0,0,r,a,b);ctx.stroke();
  }
  function strip(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
  const seam='#0a1727',white='#dcf5ff';
  for(let x=-512;x<512;x+=64)for(let y=-512;y<512;y+=64){
    strip(x,y,63,63,(x/64+y/64)%3===0?'#ffffff07':'#0000000c');
    strip(x,y,64,1,seam);strip(x,y,1,64,seam);
    for(const p of [4,59])for(const q of [4,59])strip(x+p,y+q,1.5,1.5,'#97adbf');
  }
  arc(477,seam,70);arc(465,tint,7);arc(434,white,2);
  arc(290,seam,25);arc(290,tint,2);arc(192,seam,12);
  arc(177,white,4);arc(119,seam,4);arc(109,tint,4);
  for(let i=0;i<72;i++){
    ctx.save();ctx.rotate(turn*i/72);
    strip(-3,472,6,i%3?15:28,tint);
    strip(-1,280,2,20,'#7798ac');
    if(i%6===0){
      strip(-15,422,30,12,white);
      strip(-12,188,24,9,tint);
      arc(151,tint,6,-.107,.107);
    }
    if(i%18===0){
      strip(-4,92,8,27,white);
      for(let j=0;j<3;j++){
        ctx.beginPath();ctx.moveTo(-25,231+j*17);ctx.lineTo(0,211+j*17);ctx.lineTo(25,231+j*17);
        ctx.lineWidth=6;ctx.strokeStyle=tint;ctx.stroke();
      }
    }
    ctx.restore();
  }
  ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillStyle=white;ctx.font='bold 63px Arial';ctx.fillText(p.name+'   '+String(p.id+1).padStart(2,'0'),0,-351);
  strip(-39,-42,12,84,white);strip(27,-42,12,84,white);strip(-31,-6,62,12,white);
  for(const x of [-1,1]){
    strip(211*x-8,-105,16,210,tint);strip(235*x-2,-105,4,210,white);
    for(let j=-4;j<=4;j++)strip(324*x-36,j*18-4,72,7,seam);
  }
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return map;
}
function buildLandingPad(p){
  const q=upright(p.entry,p.forward),g=group(scene),n=p.entry;
  let height=p.surface(n);
  for(let i=0;i<32;i++){
    const angle=i*Math.PI/16;
    const dir=n.clone().multiplyScalar(p.r).addScaledVector(p.forward,Math.cos(angle)*PAD_RADIUS)
      .addScaledVector(p.east,Math.sin(angle)*PAD_RADIUS).normalize();
    height=Math.max(height,p.surface(dir));
  }
  const top=p.center.clone().addScaledVector(n,p.r+height+8);
  g.position.copy(top);g.quaternion.copy(q);g.visible=false;
  const tint=p.glow;
  const drum=new T.CylinderGeometry(1,1,1,72);
  mesh(g,drum,0x273554,V(0,-97,0),V(PAD_RADIUS,193.8,PAD_RADIUS));
  mesh(g,drum,tint,V(0,-3.2,0),V(PAD_RADIUS+.2,.84,PAD_RADIUS+.2),false);
  const surface=new T.Mesh(new T.CircleGeometry(PAD_RADIUS,72),new T.MeshStandardMaterial({
    roughness:.78,metalness:.16,emissive:0x162138,emissiveIntensity:.2
  }));
  surface.rotation.x=-Math.PI/2;g.add(surface);
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6,x=(PAD_RADIUS-5)*Math.cos(a),z=(PAD_RADIUS-5)*Math.sin(a);
    box(g,tint,x,.22,z,2.8,.44,.66,false).rotation.y=-a+Math.PI/2;
    halo(g,tint,x,.6,z,7);
  }
  p.pad={top,g,surface};
}


function makeGear(){
  const legs=group(player);
  for(const [x,z] of [[0,-3.15],[-2.33,2.65],[2.33,2.65]]){
    const strut=group(legs);strut.position.set(x,0,z);
    box(strut,0x344565,0,-1.22,0,.5,1.55,.56);
    box(strut,0x9bb4cf,0,-2.28,0,.26,1.28,.3);
    box(strut,0xfab52a,0,-1.93,0,.58,.28,.64);
    box(strut,0x35445a,0,-2.91,0,1.14,.3,1.78);
    box(strut,0x0b152a,0,-3.115,0,1.22,.17,1.96);
    box(strut,0x80fcff,0,-2.84,.92,.84,.09,.06,false);
    box(strut,0x758aa6,0,-1.73,.41,.2,2.08,.22).rotation.x=-.47;
  }
  const root=group(scene);
  const shade=new T.MeshBasicMaterial({map:glow,color:0x00030b,transparent:true,depthWrite:false});
  for(const width of [8.8,21]){
    const patch=new T.Mesh(new T.PlaneGeometry(width,width===21?12:22),shade);
    patch.rotation.x=-Math.PI/2;root.add(patch);
  }
  const dust=group(scene),bits=new Float32Array(3*64);
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.BufferAttribute(bits,3));
  const cloud=new T.Points(geometry,new T.PointsMaterial({map:glow,color:0xeffbff,size:3,
    opacity:.32,depthWrite:false,transparent:true}));
  cloud.frustumCulled=false;dust.add(cloud);
  landing.legs=legs;landing.shadow=root;landing.shade=shade;landing.dust=dust;landing.cloud=cloud;
}
function landingVisuals(env){
  for(const p of planets){
    const pad=p.pad;
    pad.g.visible=mode==='flight'&&pos().distanceToSquared(pad.top)<8600**2;
    if(!pad.g.visible&&pad.surface.material.map&&pos().distanceToSquared(pad.top)>12600**2){
      pad.surface.material.map.dispose();
      pad.surface.material.map=null;
    }
    if(pad.g.visible&&!pad.surface.material.map){
      pad.surface.material.map=deckPaint(p);
      pad.surface.material.needsUpdate=true;
    }
  }
  const near=mode==='flight'&&!crash&&env.clearance<135;
  if(near&&!landing.legs)makeGear();
  if(!landing.legs)return;
  const {legs,gear,shadow,shade,dust,cloud}=landing;
  if(legs.parent!==player)player.add(legs);
  legs.visible=mode==='flight'&&!crash&&gear>.03;
  legs.scale.y=clamp(gear,.001,1);
  shadow.visible=dust.visible=false;
  if(!near)return;
  const {normal,gap}=surfaceAt(env,pos());
  if(gap<0||gap>115)return;
  shadow.visible=true;
  shadow.position.copy(pos()).addScaledVector(normal,.1-gap);
  shadow.quaternion.copy(upright(normal,tangentHeading(facing(),normal)));
  shade.opacity=.9*clamp(1-gap/115);
  shadow.scale.setScalar(1+gap*.006);
  if(gap>49||isParked()||gear<.2&&landing.mode!=='lift')return;
  dust.visible=true;dust.position.copy(shadow.position);dust.quaternion.copy(shadow.quaternion);
  cloud.material.opacity=.33*(1-gap/49);
  cloud.material.color.copy(env.p.air).lerp(new T.Color(0xffffff),.38);
  const attr=cloud.geometry.attributes.position;
  for(let i=0;i<attr.count;i++){
    const f=(i*.618+clock*.82)%1,a=i*2.4,r=2+f*15;
    attr.setXYZ(i,Math.cos(a)*r,.31+Math.sin(f*Math.PI)*(1+i%4*.39),Math.sin(a)*r);
  }
  attr.needsUpdate=true;
}
function landingCamera(env){
  const view=landing.view;
  if(view>.001){
    const distance=23+clamp(h/w-1.12,0,1.8)*23;
    const pitch=landing.pitch,axis=V(Math.sin(landing.yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(landing.yaw)*Math.cos(pitch));
    const cameraOffset=axis.applyQuaternion(player.quaternion).multiplyScalar(distance);
    cam.position.lerp(pos().clone().add(cameraOffset),view);
    const parkedQ=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(cam.position,pos(),landing.site?.normal??env.n));
    cam.quaternion.slerp(parkedQ,view);
  }
  if(crash){
    cam.position.addScaledVector(env.n,6+8*(clock-crash.start));
    cam.quaternion.setFromRotationMatrix(new T.Matrix4().lookAt(cam.position,pos(),up.clone().applyQuaternion(chase)));
  }
  if(env.clearance<85){
    const probe=V();
    for(let i=1;i<=12;i++){
      probe.copy(pos()).lerp(cam.position,i/12);
      if(nearbyBuilding(probe,1.5)||environment(probe).clearance<1.9){
        cam.position.lerpVectors(pos(),cam.position,Math.max(1,i-1)/12);
        break;
      }
    }
  }
}


function landingButton(env,touch){
  const button=$('land'),visit=$('visit');
  visit.hidden=!canVisit()||!!crash;
  if(!visit.hidden){
    const name=(touch?'':'[B] ')+'格納庫';
    if(visit.textContent!==name)visit.textContent=name;
  }
  const selected=onApproach(),parked=isParked();
  button.hidden=!!crash||landing.mode==='lift'||(!parked&&!selected&&(env.alt>=AIR_TOP||env.clearance>3500));
  if(!button.hidden){
    const title=(touch?'':'[L] ')+(parked?'離陸':selected?'補助解除':'着陸補助');
    if(button.textContent!==title)button.textContent=title;
    button.classList.toggle('deployed',selected||parked);
  }
}
// Horizontal distance and bearing remain readable when the landing pad
// is already beneath the chase camera or behind the pilot.
function landingBeacon(env,mini){
  if($('land').hidden||isParked()||landing.mode==='lift')return;
  const p=env.p;
  if(p.entry.dot(env.n)<.9)return;
  const offset=p.pad.top.clone().sub(pos()).projectOnPlane(p.entry);
  const range=offset.length();
  if(range>PAD_RANGE||onApproach()&&landing.site.kind!=='着陸台')return;
  const front=tangentHeading(facing(),p.entry),right=front.clone().cross(p.entry);
  const a=Math.atan2(offset.dot(right),offset.dot(front));
  const direction=['↑','↗','→','↘','↓','↙','←','↖'][(Math.round(a*4/Math.PI)+8)%8];
  const where=range<10?'真下':direction+' '+Math.round(range)+' m';
  const color=range<PAD_RADIUS-12?green:cyan;
  const y=w<540&&h>410?201:137;
  ctx.fillStyle='#041329ad';
  ctx.fillRect(w-(mini?122:152),y-(mini?13:16),mini?114:144,mini?18:22);
  label('着陸台  '+where,w-14,y,color,mini?11:14,'right');
  if(range>80)marker(p.pad.top,'PAD '+String(p.id+1).padStart(2,'0'),cyan,8);
}
function parkedHud(env,mini,touch){
  const pad=$('touch').firstElementChild.getBoundingClientRect();
  const narrow=touch&&pad.right>w/2-120;
  const compact=narrow&&h<415;
  const y=compact?81:narrow?pad.top-48:h-(mini?58:82);
  const x=w/2,size=mini?12:15;
  const half=compact?92:123;
  ctx.fillStyle='#04142be0';ctx.fillRect(x-half,y-20,half*2,54);
  label(env.p.name+'   /   '+landing.kind+'に駐機中',x,y,green,size,'center');
  const help=profile.fuel<=0?(canVisit()?'格納庫で給油できます':'燃料切れ ｜ メニューから救援要請'):
    touch?'方向ボタンで視点移動　＋で離陸':'WASD  視点移動　 L / ↑  離陸';
  label(help,x,y+21,'#e5f6ff',mini?10:13,'center');
}
function pilotAlert(env,mini){
  const x=w/2,y=Math.max(w<540?136:101,h*.162),fs=mini?11:14;
  let color=amber,line='';
  const loss=shockLevel();
  const danger=towerWarning(env);
  if(danger){
    line='建造物接近　'+(danger>=1000?(danger/1000).toFixed(1)+' km':danger+' m')+'　回避';
    color=red;marker(terrainAlarm.point,'',red,19,true);
  }else if(loss>.001){
    const sec=shock.until-clock;
    line='操舵不調　'+sec.toFixed(1)+' s';color=red;
    ctx.fillStyle='#501c30';ctx.fillRect(x-68,y+7,136,3);
    ctx.fillStyle=color;ctx.fillRect(x-68,y+7,136*sec/shock.length,3);
  }else if(profile.fuel<=0)line='燃料切れ ｜ メニューから救援要請';
  else if(onApproach()){
    const down=velocity.clone().add(fall).dot(env.n);
    const gap=pos().distanceTo(landing.site.seat);
    line=(landing.mode==='align'?'進入':'着陸降下')+'　'+Math.round(gap)+' m　'+(down>0?'↑':'↓')+Math.abs(down).toFixed(1)+' m/s';
    color=cyan;
  }else if(landing.mode==='lift'){line='離陸中';color=green}
  else if(clock<until)line=notice;
  else if(env.clearance<145){
    const surface=surfaceAt(env,pos());
    if(!surface.allowed)line='着陸不可　'+surface.kind;
    else if(landing.gear>.45){
      const sink=-velocity.clone().add(fall).dot(surface.normal);
      line='脚展開　'+(sink<0?'↑':'↓')+Math.abs(sink).toFixed(1)+' m/s';
      color=canSettle(surface)?green:amber;
    }else line='低高度注意';
  }
  if(line){
    const width=clamp(line.length*fs+18,110,w-24);
    ctx.fillStyle='#0413298f';ctx.fillRect(x-width/2,y-fs-3,width,fs+8);
    label(line,x,y,color,fs,'center');
  }
}
function crashHud(){
  ctx.fillStyle='rgba(110,8,16,'+(.27*Math.exp(-3*(clock-crash.start)))+')';
  ctx.fillRect(0,0,w,h);
  label('機 体 大 破',w/2,h*.29,red,w<540?24:36,'center');
  label(crash.label+'に正面衝突　／　救難艇を手配中',w/2,h*.29+28,'white',w<540?11:14,'center');
}
