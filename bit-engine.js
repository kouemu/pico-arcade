"use strict";

const TAU=Math.PI*2;
const WORLD={w:1760,h:1296};
const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const levelCost=level=>Math.floor(7+level*4.1+1.75*level**1.66);
const polar=(x,y,angle,amount)=>({x:x+Math.cos(angle)*amount,y:y+Math.sin(angle)*amount});
const aim=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x);
function seedRandom(seed){
  const next=()=>{
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
  };
  next.state=()=>seed;
  return next;
}
function createRun(build,{seed=Date.now(),guided=false}={}){
  const calc=calculateBuild(build);
  if(!calc.valid) throw new Error("構成のステータスを確認してください");
  const stats=calc.stats;
  if(!bootOS(build)) throw new Error("起動ドライブが必要です");
  const run={
    record:{attacks:0,weak:weakerBuild(stats),wall:0,bugs:0,legacy:0,packets:0},
    random:seedRandom(seed),time:0,state:"play",creditVersion:2,guided,stats,
    hero:{x:0,y:0,hp:stats.hp,inv:0,shield:0,facing:1,angle:0,moving:false,hit:false},
    basic:basicItem(bootOS(build)),mines:[],weapons:[],skills:stats.skills.map(skill=>({...skill,left:0})),xp:0,level:1,pending:0,boxes:0,
    enemies:[],shots:[],bullets:[],drops:[],effects:[],kills:0,coins:0,bossKills:0,
    spawnDebt:.9,rareAt:16,catAt:67,bossIndex:0,nextId:0,viewW:540,viewH:370,
    notice:null,noticeLeft:0,separationFrame:0,options:[],endless:stats.endless,events:[],wave:0
  };
  return run;
}
function notice(r,title,sub=""){
  r.notice={title,sub};r.noticeLeft=3.5;
}
function effect(r,kind,x,y,props={}){
  if(r.effects.length>=85) r.effects.shift();
  r.effects.push({kind,x,y,age:0,life:.38,...props});
}
function baseEnemy(run,id,x,y,scale=multiplier(run.time),size=2){
  const base=ENEMIES[id];
  const small=id==="slime"?[.25,.5,1][size]:1;
  const e={
    id:run.nextId++,type:id,x,y,born:run.time,scale,hp:base.hp*scale,maxHp:base.hp*scale,
    speed:base.rare?run.stats.speed*.96:base.speed*scale,atk:base.atk*scale,r:base.r*small* (base.boss?1:Math.min(1.13,scale**.13)),size,
    freq:(base.freq||1)*scale,crit:0,critDamage:1.65,def:0,block:0,
    face:1,phase:0,wait:base.boss?1.2:0,target:null,angle:0,age:0,hit:0,dead:false
  };
  run.enemies.push(e);
  return e;
}
function spawnEnemy(run,id){
  const {hero,random}=run;
  const angle=random()*TAU,rx=run.viewW/2+35,ry=run.viewH/2+35;
  let best=null,furthest=0;
  for(let i=0;i<8;i++){
    const heading=angle+i*TAU/8;
    const edge=1/Math.max(Math.abs(Math.cos(heading)),Math.abs(Math.sin(heading)));
    const x=clamp(hero.x+Math.cos(heading)*rx*edge,-WORLD.w/2+12,WORLD.w/2-12);
    const y=clamp(hero.y+Math.sin(heading)*ry*edge,-WORLD.h/2+12,WORLD.h/2-12);
    const d=Math.hypot(x-hero.x,y-hero.y);
    if(d>furthest){best={x,y};furthest=d;}
    if(d>=Math.min(rx,ry)*.85) break;
  }
  return baseEnemy(run,id,best.x,best.y);
}
function weightedEnemy(r){
  const t=r.time, roll=r.random();
  const list=[["green",t<180?.76:Math.max(.29,.73-t*.00048)],["yellow",t>=35?.16:0],["slime",t>=20?.12:0],
    ["gallium",t>=85?.13:0],["red",t>=110?.15:0],["ghost",t>=145?.125:0]];
  const total=list.reduce((sum,[,weight])=>sum+weight,0);
  let value=roll*total;
  for(const [id,weight] of list){
    value-=weight;
    if(value<0) return id;
  }
  return "green";
}
function spawnTick(r,dt){
  const {time:t,random}=r;
  const minute=Math.floor(t/60);
  const surge=t%60>43 && t%60<54;
  if(surge && r.wave!==minute+1){
    r.wave=minute+1;notice(r,"パケット集中","スポーン密度上昇");
  }
  r.spawnDebt+=dt*(.98+Math.min(t,240)*.011+Math.max(0,t-240)*.0034)*(surge?1.58:1)*(r.guided?.80:1);
  while(r.spawnDebt>=1){
    r.spawnDebt--;
    if(r.enemies.length<158) spawnEnemy(r,weightedEnemy(r));
  }
  if(t>=r.rareAt){
    r.rareAt+=13;
    if(random()<.13){
      const id=["silver","gold","rainbow"][Math.floor(random()*3)];
      spawnEnemy(r,id);
      notice(r,ENEMIES[id].name+" を検出","レアプロセス");
      r.events.push("rare");
    }
  }
  if(t>=r.catAt){
    r.catAt+=96+random()*33;
    const direction=random()>.5?1:-1;
    const e=baseEnemy(r,"nyan",r.hero.x-direction*(r.viewW/2+44),clamp(r.hero.y+(random()-.5)*r.viewH*.7,-620,620));
    e.face=direction;
  }
  const boss=BOSS_SCHEDULE[r.bossIndex%BOSS_SCHEDULE.length];
  const bossTime=boss.t+Math.floor(r.bossIndex/BOSS_SCHEDULE.length)*RUN_DURATION;
  if(t>=bossTime){
    r.bossIndex++;
    spawnEnemy(r,boss.id);
    notice(r,ENEMIES[boss.id].name,"大型プロセス接近");
    r.events.push("boss");
  }
}
function move(e,angle,speed,dt){
  e.x=clamp(e.x+Math.cos(angle)*speed*dt,-WORLD.w/2,WORLD.w/2);
  e.y=clamp(e.y+Math.sin(angle)*speed*dt,-WORLD.h/2,WORLD.h/2);
}
function hurtHero(r,atk){
  const p=r.hero,s=r.stats;
  if(p.inv>0 || p.shield>0 || r.state!=="play") return;
  const blocked=r.random()*100<Math.min(100,s.block);
  const damage=Math.max(1,Math.round((atk-(blocked?blockAmount(s.def,s.block):0))*(r.guided?.70:1)));
  p.hp=Math.max(0,p.hp-damage);
  p.hit=true;p.inv=.62;
  effect(r,"damage",p.x,p.y-19,{text:"−"+damage,color:blocked?"#86dcff":"#ff8299",life:.52});
  r.events.push("hurt");
  if(p.hp<=0) r.state="dead";
}
function loot(r,type,x,y,value){
  if(type==="coin") value=Math.floor(value/2);
  if(type!=="box" && r.drops.length>310){
    const same=r.drops.filter(item=>item.type===type);
    const close=same.find(item=>distance(item,{x,y})<80);
    const pile=close || (r.drops.length>750?same[0]:null);
    if(pile){pile.value+=value;return;}
  }
  r.drops.push({type,x,y,value,phase:r.random()*TAU,force:0});
}
function kill(r,e,withLoot=true){
  e.dead=true;
  if(!withLoot) return;
  const b=ENEMIES[e.type];
  r.kills++;
  if(r.record.weak) r.record.legacy++;
  if(["green","yellow","red","silver","gold","rainbow"].includes(e.type)) r.record.bugs++;
  if(e.type==="blue") r.record.blue=true;
  loot(r,"xp",e.x,e.y,b.xp*7/10);
  if(b.boss){
    r.bossKills++;
    loot(r,"box",e.x+16,e.y,1);
    loot(r,"coin",e.x-16,e.y,42+6*r.bossKills);
    loot(r,"heal",e.x,e.y+14,Math.ceil(r.stats.hp*.20));
    notice(r,b.name+" を停止","上位アイテムボックスを回収");
    r.events.push("boss-down");
  }else if(e.type==="gold"){
    loot(r,"coin",e.x+6,e.y,125);
  }else if(e.type==="rainbow"){
    loot(r,"box",e.x+6,e.y,1);
  }else if(e.type==="nyan"){
    loot(r,"coin",e.x+6,e.y,32);
  }else if(r.random()<.065){
    loot(r,"coin",e.x+5,e.y,2+Math.floor(r.time/230));
  }
  if(!b.boss && r.random()<.024) loot(r,"heal",e.x-7,e.y,Math.ceil(r.stats.hp*.085));
  effect(r,"burst",e.x,e.y,{color:b.color,r:e.r+7,life:.26});
}
function hitEnemy(r,e,power){
  if(e.dead) return;
  e.hit=.11;
  if(e.type==="slime"){
    const next=e.size-1;
    if(next<0) kill(r,e);
    else{
      kill(r,e,false);
      const axis=r.random()*TAU;
      for(const offset of [-1,1]){
        const point=polar(e.x,e.y,axis,offset*(8+next*3));
        baseEnemy(r,"slime",point.x,point.y,e.scale,next).hit=.12;
      }
      effect(r,"burst",e.x,e.y,{color:"#c19bff",r:e.r+4,life:.24});
    }
    return;
  }
  const crit=r.random()*100<Math.min(100,r.stats.crit);
  e.hp-=power*(crit?criticalMultiplier(r.stats.critDamage,r.stats.crit):1)*(r.guided && ENEMIES[e.type].boss?1.25:1);
  if(crit) effect(r,"damage",e.x,e.y-15,{text:"CRIT",color:"#ffcf7d",life:.39});
  if(e.hp<=0) kill(r,e);
}
function bullet(r,e,angle,speed,mult=1,color="#ff9472",size=3){
  if(r.bullets.length>=360) return;
  r.bullets.push({x:e.x,y:e.y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,
    atk:e.atk*mult,r:size,color,life:5.8});
}
function radial(r,e,n,rotation,speed,mult,color,size){
  for(let i=0;i<n;i++) bullet(r,e,rotation+i*TAU/n,speed,mult,color,size);
}
function bossTick(r,e,dt,angle,d){
  e.wait-=dt;
  const {type}=e;
  if(type==="sun"){
    if(d>111) move(e,angle,e.speed,dt);
    if(e.wait<=0){
      e.phase++;
      const rotation=e.phase*.28;
      radial(r,e,20,rotation,65,.88,"#ffad63",3);
      radial(r,e,16,-rotation,106,1,"#ffd687",2.5);
      if(e.phase%3===0) for(let i=-2;i<=2;i++) bullet(r,e,angle+i*.115,142,1.08,"#ff8093",3.4);
      e.wait=e.phase%3===0?1.39:.93;
    }
  }
  if(type==="chrome"){
    if(e.phase===0){
      move(e,angle,e.speed,dt);
      if(e.wait<=0){
        e.phase=e.turn===1?3:1;e.wait=e.phase===3?.78:.56;
        e.turn=(e.turn||0)+1;
        e.angle=angle;
        e.target={x:r.hero.x,y:r.hero.y};
      }
    }else if(e.phase===1 && e.wait<=0){
      e.phase=2;e.wait=.68;e.didHit=false;
    }else if(e.phase===2){
      move(e,e.angle,e.speed*4.15,dt);
      if(!e.didHit && d<e.r+12){hurtHero(r,e.atk*1.42);e.didHit=true;}
      if(e.wait<=0){e.phase=0;e.wait=1.05;if(e.turn>=3)e.turn=0;}
    }else if(e.phase===3 && e.wait<=0){
      e.x=e.target.x;e.y=e.target.y;
      effect(r,"ring",e.x,e.y,{color:"#9cafff",r:57,life:.6});
      if(distance(e,r.hero)<57) hurtHero(r,e.atk*1.95);
      radial(r,e,10,0,105,.8,"#84bdff",3);
      e.phase=0;e.wait=1.5;
    }
  }
  if(type==="nullpo"){
    if(e.phase===0 && e.wait<=0){e.phase=1;e.wait=.52;e.angle=angle;}
    else if(e.phase===1){
      move(e,angle,e.speed*3.4,dt);
      if(e.wait<=0 || d<32){e.phase=2;e.wait=.43;e.angle=angle;}
    }else if(e.phase===2 && e.wait<=0){
      const mark=polar(e.x,e.y,e.angle,37);
      effect(r,"damage",mark.x,mark.y-32,{text:"ｶﾞｯ",color:"#fff7ce",life:.72});
      effect(r,"ring",mark.x,mark.y,{color:"#f9edc6",r:42,life:.36});
      if(distance(mark,r.hero)<46) hurtHero(r,e.atk*2);
      e.phase=3;e.wait=.57;
    }else if(e.phase===3){
      move(e,e.angle+Math.PI,e.speed*1.95,dt);
      if(e.wait<=0){e.phase=0;e.wait=.58;}
    }
  }
  if(type==="blue"){
    if(d>82) move(e,angle,e.speed,dt);
    if(e.wait<=0){
      for(let i=-1;i<=1;i++) bullet(r,e,angle+i*.19,101,.9,"#849bff",5);
      e.wait=1.44;
    }
  }
}
function moveRare(r,e,dt,angle,distanceToHero){
  // Weave around a moving radius, then sprint straight away at close range.
  const phase=e.age+e.id*2.31;
  const radius=clamp(Math.min(r.viewW,r.viewH)*.32,64,106)+12*Math.sin(phase*2.3);
  const radial=clamp((distanceToHero-radius)/34,-1,1);
  const side=Math.sin(phase*1.65+.7*Math.sin(phase*2))<0?-1:1;
  const heading=angle+side*Math.acos(radial);
  let dx=Math.cos(heading),dy=Math.sin(heading);
  const margin=e.r+8;
  if(Math.abs(e.x)>WORLD.w/2-margin && dx*e.x>0) dx=-dx;
  if(Math.abs(e.y)>WORLD.h/2-margin && dy*e.y>0) dy=-dy;
  if(Math.abs(dx)>.02) e.face=Math.sign(dx);
  const speed=Math.min(e.speed,r.stats.speed*.96);
  move(e,Math.atan2(dy,dx),speed*(e.frozen?.38:1),dt);
}
function enemyTick(r,dt){
  const p=r.hero;
  for(const e of r.enemies){
    if(e.dead) continue;
    e.age+=dt;
    e.frozen=Math.max(0,(e.frozen||0)-dt);
    e.hit=Math.max(0,e.hit-dt);
    const d=distance(e,p),angle=aim(e,p),b=ENEMIES[e.type];
    if(e.type==="nyan"){
      e.x+=e.speed*e.face*dt;
      if(e.age>9 || Math.abs(e.x)>WORLD.w/2+300){e.dead=true;continue;}
    }else{
      e.face=p.x>=e.x?1:-1;
      if(b.rare) moveRare(r,e,dt,angle,d);
      else if(b.boss) bossTick(r,e,dt,angle,d);
      else if(e.type==="yellow"){
        if(d>b.range){
          e.wait=0;e.phase=0;
          move(e,angle,e.speed*(e.frozen?.38:1),dt);
        }else{
          if(!e.phase){e.phase=1;e.wait=.46;}
          e.wait-=dt;
          if(e.wait<=0){bullet(r,e,angle,116,1,"#ffcf66",4);e.wait=1.56/e.freq;}
        }
      }else if(e.type==="red" && (d<38 || e.phase)){
        if(!e.phase){e.phase=1;e.wait=.62;}
        e.wait-=dt;
        if(e.wait<=0){
          effect(r,"ring",e.x,e.y,{color:"#ff647c",r:43,life:.43});
          if(d<44) hurtHero(r,e.atk);
          kill(r,e,false);
        }
      }else if(d>2) move(e,angle,e.speed*(e.frozen?.38:1),dt);
    }
    if(!e.dead && d<e.r+8 && e.type!=="red") hurtHero(r,e.atk*(b.boss?.74:1));
  }
  // Light separation preserves readable silhouettes under dense waves.
  r.separationFrame=(r.separationFrame||0)+1;
  if(r.separationFrame%2) return;
  const list=r.enemies;
  for(let i=0;i<list.length;i++){
    const a=list[i];
    if(a.dead || a.type==="nyan" || ENEMIES[a.type].boss) continue;
    for(let j=i+1;j<list.length;j++){
      const b=list[j];
      if(b.dead || b.type==="nyan") continue;
      const limit=(a.r+b.r)*.63,dx=b.x-a.x,dy=b.y-a.y;
      if(Math.abs(dx)>=limit || Math.abs(dy)>=limit) continue;
      const squared=dx*dx+dy*dy;
      if(squared>=limit*limit) continue;
      const d=Math.sqrt(squared);
      const nudge=Math.min((limit-d)*.5,68*dt);
      const nx=d>.001?dx/d:1,ny=d>.001?dy/d:0;
      a.x-=nx*nudge;a.y-=ny*nudge;
      if(!ENEMIES[b.type].boss){b.x+=nx*nudge;b.y+=ny*nudge;}
    }
  }
}
function nearest(r,point,range,skip=new Set()){
  let best=null,min=range*range;
  for(const e of r.enemies){
    if(e.dead || skip.has(e.id)) continue;
    const d=(e.x-point.x)**2+(e.y-point.y)**2;
    if(d<min){best=e;min=d;}
  }
  return best;
}
function fire(r,w){
  const id=w.id,base=WEAPONS[id],p=r.hero,level=w.level;
  const power=r.stats.atk*base.mult*(1+(level-1)*.29);
  if(base.extra) return fireExtra(r,w,power);
  if(id==="cache"){
    p.hp=Math.min(r.stats.hp,p.hp+2+level*2);
    effect(r,"ring",p.x,p.y,{color:base.color,r:22+level*3});
    return true;
  }
  if(id==="collector"){
    for(const d of r.drops) if(distance(p,d)<115+level*38) d.force=1;
    effect(r,"ring",p.x,p.y,{color:base.color,r:45+level*11});
    return true;
  }
  if(id==="firewall"){
    const range=42+level*10;
    const nearby=r.enemies.filter(e=>!e.dead && distance(e,p)<range+e.r);
    if(!nearby.length) return false;
    for(const e of nearby) hitEnemy(r,e,power);
    effect(r,"ring",p.x,p.y,{color:base.color,r:range,life:.42});
    return true;
  }
  const origin=id==="proxy"?polar(p.x,p.y,r.time*2.5,29):p;
  const target=nearest(r,origin,id==="beam"?310:245);
  if(!target) return false;
  const angle=aim(origin,target);
  if(id==="arc"){
    const used=new Set();
    let from=origin,e=target;
    for(let i=0;e && i<2+level;i++){
      effect(r,"line",from.x,from.y,{endX:e.x,endY:e.y,color:base.color,life:.21});
      hitEnemy(r,e,power*(i===0?1:.74));used.add(e.id);
      from=e;e=nearest(r,e,97,used);
    }
  }else if(id==="beam"){
    const end=polar(origin.x,origin.y,angle,320);
    const ux=Math.cos(angle),uy=Math.sin(angle);
    for(const e of [...r.enemies]){
      const dx=e.x-origin.x,dy=e.y-origin.y;
      if(dx*ux+dy*uy>0 && dx*ux+dy*uy<320 && Math.abs(dx*uy-dy*ux)<8+level*3+e.r) hitEnemy(r,e,power);
    }
    effect(r,"line",origin.x,origin.y,{endX:end.x,endY:end.y,color:base.color,width:4,life:.35});
  }else{
    const count=id==="pulse"?(level>=5?3:level>=3?2:1):1;
    for(let i=0;i<count;i++){
      const heading=angle+(i-(count-1)/2)*.115;
      const speed=id==="disk"?228:345;
      r.shots.push({x:origin.x,y:origin.y,vx:Math.cos(heading)*speed,vy:Math.sin(heading)*speed,
        limit:id==="disk"?3+level:1,used:new Set(),power,color:base.color,life:1.05,r:id==="disk"?6:3,id});
    }
  }
  return true;
}
function shotTick(r,dt){
  for(const w of r.weapons){
    if(WEAPONS[w.id].passive) continue;
    w.left-=dt;
    if(w.left<=0){
      const interval=WEAPONS[w.id].period/r.stats.freq;
      const cooldown=w.id==="boot"?interval/(1+.22*(w.level-1)):interval;
      w.left=fire(r,w)?cooldown:.08;
    }
  }
  for(const shot of r.shots){
    if(shot.tracking && (!shot.guidanceDelay || shot.life<=shot.guidanceDelay)){
      const enemy=nearest(r,shot,440,shot.used);
      if(enemy){
        const angle=aim(shot,enemy);
        shot.vx=Math.cos(angle)*264;
        shot.vy=Math.sin(angle)*264;
      }
    }else if(shot.wave){
      const angle=shot.angle+shot.wave*Math.cos(shot.life*19)*.72;
      shot.vx=Math.cos(angle)*235;
      shot.vy=Math.sin(angle)*235;
    }
    shot.x+=shot.vx*dt;shot.y+=shot.vy*dt;shot.life-=dt;
    for(const e of r.enemies){
      if(e.dead || shot.used.has(e.id)) continue;
      if(distance(shot,e)<e.r+shot.r){
        shot.used.add(e.id);hitEnemy(r,e,shot.power);
        if(--shot.limit<=0){shot.life=0;break;}
      }
    }
  }
  for(const b of r.bullets){
    if(b.life<=0) continue;
    b.x+=b.vx*dt;b.y+=b.vy*dt;b.life-=dt;
    if(distance(b,r.hero)<b.r+6){b.life=0;hurtHero(r,b.atk);}
  }
  r.shots=r.shots.filter(shot=>shot.life>0);
  r.bullets=r.bullets.filter(b=>b.life>0);
}
function dropTick(r,dt){
  const p=r.hero;
  for(const drop of r.drops){
    const d=distance(drop,p);
    if(d<r.stats.range || drop.force) move(drop,aim(drop,p),Math.max(178,drop.force?385:0),Math.min(dt,d/Math.max(178,drop.force?385:0)));
    if(distance(drop,p)>11) continue;
    drop.collected=true;
    if(drop.type==="xp") r.xp=Math.round((r.xp+drop.value)*10)/10;
    if(drop.type==="coin") r.coins+=drop.value;
    if(drop.type==="box") r.boxes++;
    if(drop.type==="heal") p.hp=Math.min(r.stats.hp,p.hp+drop.value);
  }
  r.drops=r.drops.filter(d=>!d.collected);
  while(r.xp>=levelCost(r.level)){
    r.xp=Math.round((r.xp-levelCost(r.level))*10)/10;
    r.level++;r.pending++;
  }
}
const POWERUPS=[
  {id:"atk",name:"オーバークロック",icon:"↗",color:"#ff96c5",desc:"攻撃力 +6%",effect:r=>r.stats.atk*=1.06},
  {id:"hp",name:"予備バッファ",icon:"✚",color:"#83f2a0",desc:"最大HP +10・HPを21回復",effect:r=>{r.stats.hp+=10;r.hero.hp=Math.min(r.stats.hp,r.hero.hp+21);}},
  {id:"speed",name:"ライトステップ",icon:"»",color:"#6af1eb",desc:"移動速度 +4%",effect:r=>r.stats.speed*=1.04},
  {id:"crit",name:"分岐予測",icon:"✦",color:"#ffd077",desc:"クリティカル率 +10%",effect:r=>r.stats.crit+=10},
  {id:"block",name:"冗長プロトコル",icon:"◇",color:"#9ebeff",desc:"防御率 +14%",effect:r=>r.stats.block+=14},
  {id:"range",name:"アドレス走査",icon:"◎",color:"#a79cff",desc:"回収範囲 +10",effect:r=>r.stats.range+=10},
  {id:"heal",name:"再同期",icon:"✚",color:"#91f1ba",desc:"最大HPの35%を回復",effect:r=>r.hero.hp=Math.min(r.stats.hp,r.hero.hp+r.stats.hp*.35)}
];
function weaponOption(id,upgrade){
  const w=WEAPONS[id];
  return {id,weapon:true,upgrade,name:w.name,icon:w.icon,color:w.color,desc:w.desc};
}
function shuffleOptions(items,random){
  return items.map(item=>({item,roll:random()})).sort((a,b)=>a.roll-b.roll).map(({item})=>item);
}
function openReward(r){
  const box=r.boxes>0;
  if(!box && !r.pending) return;
  r.state=box?"box":"level";
  const unlocked=r.weapons.filter(w=>itemUpdate(r,w.id).fits).map(w=>weaponOption(w.id,true));
  const newItems=ACTIVE_ITEMS.filter(id=>{
    const update=itemUpdate(r,id);
    return !update.equipped && update.fits;
  }).map(id=>weaponOption(id,false));
  const arsenal=shuffleOptions(newItems,r.random);
  const upgrades=shuffleOptions(unlocked,r.random);
  if(upgrades.length) arsenal.unshift(upgrades.shift());
  arsenal.push(...upgrades);
  const stats=shuffleOptions(POWERUPS,r.random);
  const count=box?5:3;
  r.options=arsenal.slice(0,box?3:2);
  if(r.basic.level<6 && (box || r.random()<.42)){
    r.options.splice(1,0,basicOption(r.basic,box?2:1));
  }
  r.options.push(...stats.slice(0,Math.max(1,count-r.options.length)));
}
function selectReward(r,index){
  const option=r.options[index];
  if(!option || !["box","level"].includes(r.state)) return false;
  const box=r.state==="box";
  if(option.basic){
    r.basic.level=Math.min(6,r.basic.level+(box?2:1));
  }else if(option.weapon){
    const update=itemUpdate(r,option.id);
    if(!update.fits) return false;
    if(update.equipped) update.equipped.level=update.level;
    else r.weapons.push({id:option.id,level:update.level,left:.1});
  }else{
    option.effect(r);
    if(box) option.effect(r);
  }
  if(box) r.boxes--;
  else r.pending--;
  r.options=[];
  r.state="play";
  openReward(r);
  return true;
}
function useSkill(r,index){
  const skill=r.skills[index];
  if(r.state!=="play" || !skill || skill.left>0) return false;
  const p=r.hero;
  if(skill.kind==="magnet"){
    for(const d of r.drops) if(distance(p,d)<350) d.force=1;
    effect(r,"ring",p.x,p.y,{color:"#65f9de",r:152,life:.65});
  }else if(skill.kind==="shock"){
    for(const e of [...r.enemies]) if(distance(p,e)<123+e.r) hitEnemy(r,e,r.stats.atk*8);
    effect(r,"ring",p.x,p.y,{color:"#ff85d4",r:126,life:.5});
  }else{
    p.shield=Math.max(p.shield,3.5);
    effect(r,"ring",p.x,p.y,{color:"#80b6ff",r:36,life:.6});
  }
  skill.left=skill.cooldown;r.events.push("skill");
  return true;
}
function reachedTimeLimit(r){
  return !r.endless && r.time+1e-8>=RUN_DURATION;
}
function stepRun(r,dt,input={x:0,y:0}){
  if(r.state!=="play") return;
  r.time+=dt;
  r.noticeLeft-=dt;
  const p=r.hero, length=Math.hypot(input.x,input.y);
  p.moving=length>.04;
  // Count sustained outward input, never contact alone or movement along the wall.
  if((Math.abs(p.x)===WORLD.w/2 && input.x*Math.sign(p.x)>.04) ||
     (Math.abs(p.y)===WORLD.h/2 && input.y*Math.sign(p.y)>.04)) r.record.wall+=dt;
  if(p.moving){
    move(p,Math.atan2(input.y,input.x),r.stats.speed*Math.min(1,length),dt);
  }
  p.inv=Math.max(0,p.inv-dt);p.shield=Math.max(0,p.shield-dt);
  p.hit=p.inv>.52;
  for(const skill of r.skills) skill.left=Math.max(0,skill.left-dt);
  r.basic.left=Math.max(0,r.basic.left-dt);
  tickMines(r,dt);
  spawnTick(r,dt);
  shotTick(r,dt);
  if(r.state==="play") enemyTick(r,dt);
  if(r.state==="play") dropTick(r,dt);
  r.enemies=r.enemies.filter(e=>!e.dead);
  r.effects=r.effects.filter(e=>(e.age+=dt)<e.life);
  if(r.state!=="play") return;
  if(r.wave && r.wave>(r.record.completedWave||0) && r.time+1e-8>=(r.wave-1)*60+54){
    r.record.completedWave=r.wave;
    r.record.packets++;
  }
  if(reachedTimeLimit(r)){
    r.time=RUN_DURATION;r.state="win";return;
  }
  openReward(r);
}
function snapshotRun(r){
  return {
    ...r,seed:r.random.state(),random:undefined,events:[],effects:[],
    options:r.options.map(({id,basic,weapon,upgrade})=>({id,basic,weapon,upgrade})),
    shots:r.shots.map(shot=>({...shot,used:[...shot.used]}))
  };
}
function restoreRun(data){
  if(!data || !["play","level","box"].includes(data.state) || !Number.isFinite(data.time) || data.time<0) return null;
  if(!data.hero || !data.stats || !Number.isFinite(data.hero.hp) || data.hero.hp<=0) return null;
  if(!STAT_KEYS.every(key=>Number.isFinite(data.stats[key]) && data.stats[key]>0)) return null;
  const arrays=["skills","weapons","enemies","shots","drops","bullets","options"];
  if(!arrays.every(key=>Array.isArray(data[key])) || !data.weapons.every(w=>WEAPONS[w.id]) || !data.enemies.every(e=>ENEMIES[e.type])) return null;
  if(data.creditVersion!==2){
    data={...data,creditVersion:2,coins:Math.floor(data.coins/2),
      drops:data.drops.map(d=>d.type==="coin"?{...d,value:Math.floor(d.value/2)}:d)};
  }
  if(data.state==="level" && !data.pending && data.time===0){
    data={...data,state:"play",options:[]};
  }
  const basic=SYSTEMS[data.basic?.id]?data.basic:basicItem();
  const options=data.options.map(opt=>opt.basic?basicOption(basic,data.state==="box"?2:1):opt.weapon && WEAPONS[opt.id] ? weaponOption(opt.id,opt.upgrade) : POWERUPS.find(up=>up.id===opt.id));
  if(options.some(option=>!option) || data.state!=="play" && !options.length) return null;
  const restored={
    ...data,
    // Older saves cannot prove prior attack counts or the original hardware.
    record:{attacks:null,weak:false,wall:0,bugs:0,legacy:0,packets:0,
      completedWave:Math.floor((data.time+6)/60),...data.record},
    hero:{...data.hero,angle:data.hero.angle ?? (data.hero.facing===-1?Math.PI:0)},
    options,basic,mines:data.mines||[],random:seedRandom(data.seed),
    effects:[],events:[],shots:data.shots.map(shot=>({...shot,used:new Set(shot.used)}))
  };
  if(restored.stats.capacity===undefined){
    // Grandfather already-equipped items for the remainder of a legacy dive.
    const {slots,...stats}=restored.stats;
    stats.capacity=Math.max((slots||0)*4,usedCapacity(restored));
    restored.stats=stats;
  }
  if(options.some(opt=>opt.weapon && (!itemUpdate(restored,opt.id).fits || (!opt.upgrade && !ACTIVE_ITEMS.includes(opt.id))))){
    openReward(restored);
  }
  return restored;
}
function settle(r){
  const kills=Math.floor(r.kills/16);
  const survival=Math.floor((r.time+1e-8)/28);
  return r.coins+kills+survival+r.bossKills*10+(r.state==="win"?115:0);
}
