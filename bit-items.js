"use strict";

const SYSTEMS = {
  restrictedRTOS: {name:"薙ぎ払い",icon:"◒",color:"#96ffca",period:.75,desc:"扇状に斬撃。更新で斬撃数と向きが変化"},
  Doors: {name:"ウィンドウビーム",icon:"╬",color:"#7ddaff",period:1.18,desc:"一直線に貫通。更新で光線の本数と向きが変化"},
  Sunfuji: {name:"花火弾幕",icon:"✺",color:"#ff9bba",period:1.44,desc:"扇弾から全方位弾、二重弾幕へ変化"},
  Lunax: {name:"リコシェディスク",icon:"◈",color:"#c3acff",period:1.05,desc:"敵を追尾して跳弾。更新で跳弾数と枚数が増加"},
  TROI: {name:"連鎖地雷",icon:"✹",color:"#ffcc76",period:2.55,desc:"敵を感知して爆発。更新で設置数と爆発範囲が増加"}
};
const DRIVE_OS = {
  "CD-ROM":["restrictedRTOS","Doors","Sunfuji"],
  "フラッシュ":["restrictedRTOS","Doors","Lunax"],
  "SDカード":["restrictedRTOS","Lunax","TROI"],
  HDD:["Doors","TROI","Lunax"],
  SSD:["Doors","Sunfuji","Lunax"]
};
function systemsFor(drive){
  return DRIVE_OS[drive?.split(" ")[0]] || [];
}
function bootOS(build){
  const index=build.drive.findIndex(Boolean);
  const list=systemsFor(build.drive[index]);
  const selected=build.os?.[index];
  return list.includes(selected)?selected:list[0];
}
function basicItem(os="restrictedRTOS"){
  return {id:os,level:1,left:0};
}
function basicOption(w,steps=1){
  const base=SYSTEMS[w.id],level=Math.min(6,w.level+steps);
  return {id:w.id,basic:true,name:base.name,icon:base.icon,color:base.color,desc:basicDetail(w.id,level)};
}
function basicDetail(id,level){
  switch(id){
    case "restrictedRTOS":return level+"方向の斬撃 ・ 半径 "+(84+6*level);
    case "Doors":return level+"方向へ貫通ビーム";
    case "Sunfuji":return level<3?5+level*2+"発の扇弾":level<5?level*4+"発の全方位弾":level*6+"発の二重弾幕";
    case "Lunax":return Math.ceil(level/2)+"枚 ・ 最大 "+(level+2)+"体を追尾";
    case "TROI":return level+1+"個設置 ・ 爆発半径 "+(48+level*8);
  }
}
function projectile(r,from,angle,power,color,speed,options={}){
  r.shots.push({x:from.x,y:from.y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,
    limit:1,used:new Set(),power,color,life:1.5,r:3,...options});
}
function areaDamage(r,point,radius,power,color){
  effect(r,"ring",point.x,point.y,{color,r:radius});
  for(const e of [...r.enemies]){
    if(!e.dead && distance(e,point)<=radius+e.r) hitEnemy(r,e,power);
  }
}
function rayDamage(r,point,angle,length,width,power,color,arc=0){
  const end=polar(point.x,point.y,angle,length);
  effect(r,arc?"sweep":"line",point.x,point.y,{angle,arc,r:length,endX:end.x,endY:end.y,width,color,life:.23});
  for(const e of [...r.enemies]){
    if(e.dead) continue;
    const delta=aim(point,e)-angle,d=distance(point,e);
    const inside=arc?Math.cos(delta)>=Math.cos(arc):Math.cos(delta)>=0 && Math.abs(Math.sin(delta)*d)<=width+e.r;
    if(inside && d<=length+e.r) hitEnemy(r,e,power);
  }
}
// Percent bonuses are additive within each stat. Only basic attacks use them.
const BASIC_MODULES={
  pipeline:{name:"命令パイプライン",icon:"»",color:"#74e6ff",rate:[12,16,20,24,28,32]},
  clockSync:{name:"同期クロック",icon:"◴",color:"#ffb2dc",rate:[6,8,10,12,14,16],xp:[8,12,16,20,24,28]},
  traceLog:{name:"実行ログ",icon:"▤",color:"#aceb80",xp:[20,28,36,44,52,60]},
  profiler:{name:"プロファイラ",icon:"⌘",color:"#ffd17c",xp:[10,14,18,22,26,30]}
};
function moduleDescription(id,level){
  const module=BASIC_MODULES[id];
  const bonuses=[];
  if(module.rate) bonuses.push("基本攻撃の頻度 +"+module.rate[level-1]+"%");
  if(module.xp) bonuses.push("基本攻撃の経験値 +"+module.xp[level-1]+"%");
  return bonuses.join(" ／ ");
}
for(const [id,module] of Object.entries(BASIC_MODULES)){
  WEAPONS[id]={...module,passive:true,desc:moduleDescription(id,1)};
}
function basicModifiers(r){
  let rate=100,xp=100;
  for(const w of r.weapons){
    const module=BASIC_MODULES[w.id];
    if(!module) continue;
    rate+=module.rate?.[w.level-1] || 0;
    xp+=module.xp?.[w.level-1] || 0;
  }
  return {freq:r.stats.freq*rate/100,xp:xp/100};
}
function setAim(hero,angle){
  hero.angle=(angle%TAU+TAU)%TAU;
  const horizontal=Math.cos(hero.angle);
  if(Math.abs(horizontal)>.001) hero.facing=Math.sign(horizontal);
}
function basicAttack(r,target){
  if(!r || r.state!=="play" || r.basic.left>0) return false;
  const w=r.basic,base=SYSTEMS[w.id],n=w.level,p=r.hero;
  if(target && distance(p,target)>1) setAim(p,aim(p,target));
  const angle=p.angle;
  const power=r.stats.atk*(1+.155*(n-1));
  const color=base.color;
  const modifiers=basicModifiers(r);
  w.left=base.period/modifiers.freq;
  // Normalize XP by the OS's original period so faster hardware still matters.
  const xpPerSecond=1.35+2*Math.min(1,r.time/RUN_DURATION);
  const gained=Math.round(base.period*xpPerSecond*modifiers.xp*10)/10;
  r.xp=Math.round((r.xp+gained)*10)/10;
  effect(r,"damage",p.x,p.y-38,{text:"+"+gained+" XP",color:"#92c8ff",life:.54});
  switch(w.id){
    case "restrictedRTOS":
      for(let i=0;i<n;i++) rayDamage(r,p,angle+i*TAU/n,84+n*6,3,power*2.1,color,Math.min(1.21,Math.PI/n));
      break;
    case "Doors":
      for(let i=0;i<n;i++) rayDamage(r,p,angle+i*TAU/n,445,6+n,power*2.55,color);
      break;
    case "Sunfuji":{
      const count=n<3?5+n*2:4*n;
      for(let i=0;i<count;i++){
        const a=angle+(n<3?(i-(count-1)/2)*.19:i*TAU/count);
        projectile(r,p,a,power*1.42,color,217);
        if(n>=5 && i%2===0) projectile(r,p,a+Math.PI/count,power,"#ffcf86",136,{limit:2,r:4});
      }
      break;
    }
    case "Lunax":
      for(let i=0;i<Math.ceil(n/2);i++){
        projectile(r,p,angle+i*.37,power*1.68,color,264,{id:"disk",tracking:true,guidanceDelay:2.05,limit:n+2,life:2.3,r:6});
      }
      break;
    case "TROI":
      for(let i=0;i<=n;i++){
        const point=polar(p.x,p.y,angle+i*TAU/(n+1),26+n*2);
        r.mines.push({...point,radius:48+n*8,power:power*1.9,color,life:25});
      }
      break;
  }
  return true;
}
function tickMines(r,dt){
  for(const mine of r.mines){
    mine.life-=dt;
    if(mine.life>0 && r.enemies.some(e=>!e.dead && distance(mine,e)<e.r+13)) mine.trigger=true;
  }
  const chain=r.mines.filter(m=>m.trigger);
  for(const mine of chain){
    areaDamage(r,mine,mine.radius,mine.power,mine.color);
    for(const other of r.mines){
      if(other.life>0 && !other.trigger && distance(mine,other)<=mine.radius){
        other.trigger=true;
        chain.push(other);
      }
    }
  }
  r.mines=r.mines.filter(m=>m.life>0 && !m.trigger);
}

// Each automatic item has a distinct firing pattern or support effect.
const EXTRA_ITEMS=[
  ["fork","フォーク処理","⋔","3方向に高速パケットを発射",1.1,1.27],
  ["byte","8ビット散弾","✳","8方向へ同時発射",1.85,1.4],
  ["needle","シリアル針","↟","細い高速弾が直線上の敵を貫通",.68,1.12],
  ["zip","圧縮ボム","◉","近くの敵を中心に爆発",2.3,2.5],
  ["dns","DNSサーチ","⌖","遠方まで敵を探す追尾弾",.85,1.45],
  ["heat","ヒートシンク","❄","周囲の敵を冷却し移動を遅くする",3.6,.8],
  ["fan","冷却ファン","≋","風圧で周囲の雑魚を押し出す",3.1,1.25],
  ["laser","クロスバス","✚","十字に光線を走らせる",2.35,2.3],
  ["diagonal","XORゲート","×","斜め4方向への貫通射撃",1.75,1.6],
  ["echo","エコー返送","⇄","敵と反対側にも衝撃波を送る",1.42,1.85],
  ["root","ルート権限","♛","射程内で最もHPが高い敵に大打撃",2.2,4.7],
  ["gc","ガベージ回収","✂","弱った敵を優先して削除",.54,1.14],
  ["mirror","ミラーサーバー","◇","左右の分身から収束弾",1.21,1.55],
  ["orbit","衛星キャッシュ","☼","周回する2地点で衝撃波を発生",1.5,1.7],
  ["spiral","渦巻きバッファ","◎","回転する三つの弾列",.43,.69],
  ["ddos","リクエストラッシュ","▥","複数の敵を同時に狙撃",1.64,1.72],
  ["rail","光ファイバー","━","遠い敵を狙う長距離貫通光線",2.05,2.64],
  ["trap","ハニーポット","✹","足元に感知式の地雷を残す",2.55,3.2],
  ["wave","サイン波","∿","蛇行する双子の貫通弾",1.34,1.45],
  ["sector","セクター消去","◔","広い扇状の範囲を消去",1.52,1.95],
  ["shred","シュレッダー","▧","接近した敵に密集散弾",1.25,.86],
  ["crc","CRCチェック","✓","敵弾を近い順に除去",2.8,0],
  ["ups","無停電電源","⬡","一定時間バリアを展開",13,0],
  ["restore","復元ポイント","✚","HPが半分以下の時に緊急回復",12,0],
  ["mint","マイニング","◈","戦闘中にクレジットを生成",9,0],
  ["link","リンクケーブル","⌁","PCIeスキルの残り時間を短縮",7,0],
  ["boot","高速ブート","↻","基本武器の残りクールタイムを解除",4.5,0],
  ["vacuum","吸引ポート","⊙","画面外の通貨やボックスも吸引",6,0],
  ["leech","電力ドレイン","♥","近くの敵からHPを吸収",4.8,1.7],
  ["purge","割り込み処理","⚡","敵弾を消し、その位置で爆発",5.1,1.6],
  ["nova","コアダンプ","✷","大範囲を低頻度で一掃",6,4.7],
  ["ping","高速PING","•","小さな単発弾を高速連射",.31,.63]
];
const ITEM_COLORS=["#8de3ff","#f6ca82","#cfabff","#ff94b7","#77f2c2"];
EXTRA_ITEMS.forEach(([id,name,icon,desc,period,mult],index)=>{
  WEAPONS[id]={name,icon,desc,period,mult,color:ITEM_COLORS[index%ITEM_COLORS.length],extra:true};
});
function fireExtra(r,w,power){
  const p=r.hero,n=w.level,{color}=WEAPONS[w.id];
  const target=nearest(r,p,350),a=target?aim(p,target):0;
  const radius=67+n*9;
  const shoot=(angle,options={},speed=239,from=p)=>projectile(r,from,angle,power,color,speed,options);
  const blast=(point,size)=>areaDamage(r,point,size,power,color);
  const beam=(angle,length=280)=>rayDamage(r,p,angle,length,3+n,power,color);
  const heal=amount=>{p.hp=Math.min(r.stats.hp,p.hp+amount);};
  switch(w.id){
    case "ups":p.shield=Math.max(p.shield,.9+n*.32);return true;
    case "restore":
      if(p.hp>r.stats.hp*.5) return false;
      heal(12+n*4);return true;
    case "mint":r.coins+=Math.floor((1+n)/2);return true;
    case "link":for(const skill of r.skills) skill.left=Math.max(0,skill.left-1-n*.65);return true;
    case "boot":
      if(r.basic.left<=0) return false;
      r.basic.left=0;return true;
    case "vacuum":for(const d of r.drops) if(d.type!=="xp" || distance(p,d)<n*20) d.force=1;return true;
    case "crc":
    case "purge":{
      const incoming=r.bullets.filter(b=>b.life>0 && distance(p,b)<radius+40).sort((x,y)=>distance(p,x)-distance(p,y));
      if(!incoming.length) return false;
      for(const b of incoming.slice(0,n+2)){
        b.life=0;
        if(w.id==="purge") blast(b,32+n*3);
        else effect(r,"ring",b.x,b.y,{r:11,color});
      }
      return true;
    }
    case "trap":r.mines.push({x:p.x,y:p.y,radius,power,color,life:18});return true;
  }
  if(!target) return false;
  const nearby=()=>r.enemies.filter(e=>!e.dead && distance(e,p)<350);
  switch(w.id){
    case "fork":for(const offset of [-.32,0,.32]) shoot(a+offset);break;
    case "byte":for(let i=0;i<8;i++) shoot(a+i*TAU/8);break;
    case "needle":shoot(a,{limit:n+2},440);break;
    case "zip":blast(target,35+n*5);break;
    case "dns":shoot(a,{tracking:true},278);break;
    case "heat":
    case "fan":
      if(distance(p,target)>radius) return false;
      for(const e of nearby()){
        if(distance(e,p)>radius || ENEMIES[e.type].boss) continue;
        if(w.id==="heat") e.frozen=1+.22*n;
        else move(e,aim(p,e),32+6*n,1);
        hitEnemy(r,e,power);
      }
      effect(r,"ring",p.x,p.y,{r:radius,color});break;
    case "laser":for(let i=0;i<4;i++) beam(i*Math.PI/2);break;
    case "diagonal":for(let i=0;i<4;i++) shoot(Math.PI/4+i*Math.PI/2,{limit:n+2});break;
    case "echo":beam(a);beam(a+Math.PI);break;
    case "root":
    case "gc":
    case "ddos":
    case "rail":{
      const candidates=nearby();
      if(w.id==="rail") beam(aim(p,candidates.sort((x,y)=>distance(y,p)-distance(x,p))[0]),430);
      else{
        candidates.sort((x,y)=>w.id==="root"?y.hp-x.hp:x.hp-y.hp);
        for(const e of candidates.slice(0,w.id==="ddos"?n+2:1)){
          effect(r,"line",p.x,p.y,{endX:e.x,endY:e.y,color,life:.17});
          hitEnemy(r,e,power);
        }
      }
      break;
    }
    case "mirror":
      for(const side of [-1,1]){
        const from=polar(p.x,p.y,a+side*Math.PI/2,32);
        shoot(aim(from,target),{},280,from);
      }
      break;
    case "orbit":for(const side of [-1,1]) blast(polar(p.x,p.y,r.time*3,side*47),31+5*n);break;
    case "spiral":for(let i=0;i<3;i++) shoot(r.time*3+i*TAU/3);break;
    case "wave":for(const side of [-1,1]) shoot(a,{wave:side,angle:a,limit:3});break;
    case "sector":rayDamage(r,p,a,radius+36,2,power,color,1.55);break;
    case "shred":
      if(distance(p,target)>80) return false;
      for(let i=-3;i<=3;i++) shoot(a+i*.17,{life:.42});break;
    case "leech":
      if(distance(p,target)>120) return false;
      hitEnemy(r,target,power);heal(n+1);
      effect(r,"line",p.x,p.y,{endX:target.x,endY:target.y,color});break;
    case "nova":blast(p,170+n*10);break;
    case "ping":shoot(a,{},325);break;
  }
  return true;
}

// Older saves may still have retired items equipped. Only these groups roll as new drops.
const ITEM_GROUPS = {
  "基本攻撃強化":Object.keys(BASIC_MODULES),
  "自動攻撃":["pulse","arc","proxy","needle","root","gc","mirror","ddos","ping"],
  "範囲・妨害":["firewall","zip","heat","fan","orbit","nova","purge"],
  "防御・回復":["cache","crc","ups","restore","leech"],
  "回収・支援":["collector","mint","link","boot","vacuum"]
};
const ACTIVE_ITEMS=Object.values(ITEM_GROUPS).flat();

// Memory cost at Lv.1 through Lv.6. Legacy items keep the old one-unit footprint.
const ITEM_SIZES={
  pipeline:[3,3,3,4,4,4], clockSync:[4,4,4,4,4,4],
  traceLog:[3,3,3,3,2,2], profiler:[2,2,2,2,2,2],
  pulse:[3,3,4,4,5,5], arc:[5,5,5,6,6,7], proxy:[4,4,4,4,4,4],
  needle:[3,3,3,3,3,3], root:[6,6,6,5,5,4], gc:[4,4,3,3,2,2],
  mirror:[4,4,5,5,6,6], ddos:[5,5,6,6,7,7], ping:[2,2,2,2,3,3],
  firewall:[5,5,5,6,6,6], zip:[5,4,4,3,3,3], heat:[3,3,3,3,3,3],
  fan:[3,3,4,4,4,4], orbit:[4,4,5,5,5,6], nova:[6,6,7,7,8,8],
  purge:[5,5,5,5,5,5], cache:[4,4,4,3,3,3], crc:[3,3,3,2,2,2],
  ups:[5,5,6,6,6,7], restore:[4,4,4,4,4,4], leech:[4,4,5,5,5,5],
  collector:[3,3,3,3,2,2], mint:[3,3,3,4,4,4], link:[3,3,3,3,3,3],
  boot:[4,4,4,4,3,3], vacuum:[2,2,2,2,2,2]
};
function itemSize(id,level){
  return ITEM_SIZES[id]?.[level-1] ?? 4;
}
function usedCapacity(run){
  return run.weapons.reduce((total,w)=>total+itemSize(w.id,w.level),0);
}
function itemUpdate(run,id){
  const equipped=run.weapons.find(w=>w.id===id);
  const current=equipped?.level||0;
  const level=Math.min(6,current+(run.state==="box"?2:1));
  const before=current?itemSize(id,current):0;
  const after=itemSize(id,level);
  return {equipped,level,before,after,fits:level>current && usedCapacity(run)-before+after<=run.stats.capacity};
}
