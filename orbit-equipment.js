'use strict';
// IDs from earlier saves occupy the first six slots of each catalog.
function expandCatalog(parts,fees,skills){
  parts[0].push(
    {name:'Kite',hp:82,hold:110,fuel:1158,speed:209},
    {name:'Orca',hp:173,hold:255,fuel:1650,speed:127},
    {name:'Lynx',hp:118,hold:135,fuel:972,speed:191},
    {name:'Aster',hp:102,hold:190,fuel:1980,speed:136},
    {name:'Kestrel',hp:64,hold:65,fuel:900,speed:244},
    {name:'Ark',hp:212,hold:365,fuel:1488,speed:91});
  parts[1].push(
    {name:'Crescent',hp:36,pitch:62,roll:113,speed:36},
    {name:'Arrow',hp:17,pitch:42,roll:143,speed:69},
    {name:'Petal',hp:23,pitch:81,roll:97,speed:23},
    {name:'Crane',hp:43,pitch:58,roll:84,speed:41},
    {name:'Trident',hp:62,pitch:39,roll:105,speed:7},
    {name:'Shear',hp:11,pitch:55,roll:199,speed:28});
  parts[2].push(
    {name:'Bloom',hp:13,pitch:46,yaw:57},
    {name:'Rudder',hp:18,pitch:17,yaw:109},
    {name:'Halo',hp:28,pitch:34,yaw:74},
    {name:'Vane',hp:8,pitch:39,yaw:92},
    {name:'Anvil',hp:49,pitch:15,yaw:61},
    {name:'Fork',hp:20,pitch:29,yaw:87});
  parts[3].push(
    {name:'Pulse',skill:'自己再生'},{name:'Gyro',skill:'姿勢固定'},
    {name:'Beacon',skill:'回収ドローン'},{name:'Relay',skill:'予備電源'},
    {name:'Prism',skill:'位相装甲'},{name:'Harbor',skill:'資源変換'});
  parts[4].push(
    {name:'コメット',damage:41,interval:.23,skill:'追尾光弾'},
    {name:'リボン',damage:8,interval:.12,skill:'収束射撃'},
    {name:'アンカー',damage:142,interval:1.06,skill:'破砕弾'},
    {name:'ホタル',damage:11,interval:.34,skill:'連鎖放電'},
    {name:'トリオ',damage:18,interval:.29,skill:'貫通連射'},
    {name:'フロスト',damage:29,interval:.175,skill:'低速フィールド'});
  parts[5].push(
    {name:'Flash',speed:137,skill:'瞬間加速'},{name:'Zenith',speed:79,skill:'重力相殺'},
    {name:'Drift',speed:103,skill:'急反転'},{name:'Orbit',speed:91,skill:'巡航点火'},
    {name:'Tide',speed:61,skill:'回生制動'},{name:'Kitejet',speed:111,skill:'小回り'});
  [[116,125,122,120,128,130],[87,89,84,79,88,91],[68,65,72,71,74,70],
   [97,88,95,102,101,92],[128,124,138,126,131,133],[117,109,108,113,102,114]]
    .forEach((row,i)=>fees[i].push(...row));
  Object.assign(skills,{
    自己再生:[22,'しばらく耐久を回復し続ける'],姿勢固定:[18,'操舵不調を解消し、被弾時の傾きを防ぐ'],
    回収ドローン:[17,'広い範囲の破片を継続して回収'],予備電源:[28,'もう一方のスキルをすぐ使えるようにする'],
    位相装甲:[21,'しばらく一度の大きな被害を抑える'],資源変換:[16,'積荷を5個使って燃料と耐久を回復'],
    追尾光弾:[10,'前方の敵対目標を追う光弾を放つ'],収束射撃:[12,'弾を中央に集め、射程を延ばす'],
    破砕弾:[15,'大型艦と障害物に強い光弾を発射'],連鎖放電:[17,'周囲の複数の敵対目標へ放電'],
    貫通連射:[16,'しばらく通常射撃が敵を貫く'],低速フィールド:[18,'自機を狙う弾の動きを遅くする'],
    瞬間加速:[12,'機首の方向に瞬間的に加速'],重力相殺:[20,'重力による降下を一時的に打ち消す'],
    急反転:[11,'慣性を残したまま機首を反転'],巡航点火:[14,'宇宙で一気に高速巡航へ移行'],
    回生制動:[14,'速度を燃料に変えて急減速'],小回り:[13,'速度を抑え、短時間の急旋回が可能になる']
  });
}
const roles=[
  ['万能型','重輸送','高速軽量','全翼型','双胴高速','重装甲','軽量滑空','重巡航','迎撃型','長距離','超高速','大型輸送'],
  ['標準翼','前進翼','防護翼','急上昇','曲面翼','高速回転','弧状翼','直線加速','縦旋回','長距離','重装翼','急ロール'],
  ['標準型','横旋回','耐久型','軽装','縦旋回','多段型','花弁型','急ヨー','環状型','機動型','重装型','分岐型'],
  ['防護','応急処置','回収','照準補助','装甲強化','旋回補助','継続回復','操舵安定','自動回収','再起動','被害抑制','資源活用'],
  ['標準','一撃型','拡散型','並列型','速射型','高出力','高速弾','双連射','重量型','広拡散','三連型','長射程'],
  ['加速','燃料補給','制動','省燃費','安定','緊急離脱','瞬発力','浮遊','反転','高速巡航','回生','低空機動']
];
const shotStyle={
  レール:{reach:1.42},スプレー:{reach:.7,arcs:[-.042,0,.042]},ツイン:{arcs:[0,0]},ノヴァ:{reach:1.1},
  コメット:{reach:1.4,pace:1.5,color:0xffd470},リボン:{arcs:[-.009,.009],color:0xff79df,reach:.89},
  アンカー:{pace:.81,color:0xff9c46,reach:1.18},ホタル:{arcs:[-.082,-.04,0,.04,.082],color:0x82ff97,reach:.8},
  トリオ:{arcs:[-.014,0,.014],color:0xfab8ff,reach:.94},フロスト:{pace:1.18,color:0x9aafff,reach:1.52}
};
const abilityNotes={
  照準拡張:'照準補助を広げる',軽減装甲:'しばらく被害を軽くする',旋回強化:'機首の反応を速める',
  高出力:'しばらく主砲の威力を高める',斉射:'前方に広がる光弾を一斉発射',防空パルス:'周囲の敵弾を消し、しばらく防ぐ',
  省燃費:'しばらく燃料を消費しない',横滑り抑制:'横方向の慣性を抑える',緊急上昇:'上方向へ素早く離脱',
  バリア:'短時間ダメージを防ぐ（正面衝突を除く）',応急修理:'耐久を即座に回復',広域回収:'周囲のスクラップを一括回収',
  連射:'しばらく連射速度を上げる',貫通弾:'敵を貫く強い光弾を発射',衝撃波:'至近距離の全機を攻撃',
  加速:'一時的に推力を高める',燃料再生:'燃料を即座に補給',急制動:'その場で停止し、スロットルを戻す'
};
function abilityText(k){return abilityNotes[k]??skills[k][1]}
function skillCycle(k){return skills[k][0]<=12?'短い':skills[k][0]<=17?'標準':'長い'}
const qualityNames={hp:'耐久',hold:'積載',fuel:'タンク',speed:'速度',pitch:'ピッチ',roll:'ロール',yaw:'ヨー',damage:'威力',interval:'連射',cycle:'再使用の早さ',reach:'射程'};
function qualityValue(p,k){
  if(k==='cycle')return 1/skills[p.skill][0];
  if(k==='reach')return shotStyle[p.gun??p.name]?.reach??1;
  if(k==='interval')return 1/p.interval;
  return p[k];
}
function rating(p,k,cat){
  let min=0,max=0;
  for(const group of cat===null?parts:[parts[cat]]){
    if(k==='reach'&&group!==parts[4])continue;
    const values=group.map(x=>qualityValue(x,k)).filter(Number.isFinite);
    if(values.length){min+=Math.min(...values);max+=Math.max(...values)}
  }
  if(cat===null&&k==='speed'){min*=4;max*=4}
  return min===max?3:1+Math.min(4,Math.floor(5*clamp((qualityValue(p,k)-min)/(max-min))));
}
function ratings(part,old,cat,fields){
  return '<div class="grades">'+fields.map(k=>{
    const level=rating(part,k,cat),before=rating(old,k,cat);
    const diff=qualityValue(part,k)-qualityValue(old,k);
    const direction=diff>0?'up':diff<0?'down':'same';
    const grade=['','D','C','B','A','S'];
    return `<div class="metric ${direction}"><span>${qualityNames[k]}</span>
      <strong>${diff?(before!==level?grade[before]+' → ':'')+grade[level]+(diff>0?' ↑':' ↓'):grade[level]}</strong>
      <i>${'<u></u>'.repeat(level)}${'<i></i>'.repeat(5-level)}</i></div>`;
  }).join('')+'</div>';
}
function partPreview(cat,id,candidate){
  const p=parts[cat][id],old=parts[cat][profile.load[cat]];
  const fields=[['hp','hold','fuel','speed'],['hp','speed','pitch','roll'],['hp','pitch','yaw'],['cycle'],['damage','interval','reach'],['speed']][cat];
  return `<div class="partHead"><b>${p.name}</b>　${roles[cat][id]}<small>同種比較　D → S</small></div>
    ${ratings(p,old,cat,fields)}
    ${p.skill?`<div class="skillNote"><b>${p.skill}</b>　${abilityText(p.skill)}　／　再使用まで${skillCycle(p.skill)}</div>`:''}
    <details id="total" ${totalVisible?'open':''}><summary>機体全体の評価　／　${candidate.gun}</summary>
    ${ratings(candidate,spec,null,['hp','hold','fuel','speed','pitch','roll','yaw','damage','interval','reach'])}
    <div class="skillNote">${candidate.skills.join('　・　')}</div></details>`;
}
let totalVisible=false;
function extraSkill(k,i){
  switch(k){
    case '自己再生':effect[k]=clock+8;effect.nextRestore=clock;break;
    case '姿勢固定':shock.until=-1;angular.setScalar(0);effect[k]=clock+9;break;
    case '回収ドローン':effect[k]=clock+11;break;
    case '予備電源':cool[profile.slots[1-i]]=0;break;
    case '位相装甲':effect[k]=clock+8;break;
    case '資源変換':
      profile.cargo-=5;profile.fuel=Math.min(spec.fuel,profile.fuel+96);profile.hp=Math.min(spec.hp,profile.hp+32);break;
    case '追尾光弾':shoot(player,spec,{seek:true});break;
    case '収束射撃':case '貫通連射':case '低速フィールド':effect[k]=clock+6;break;
    case '破砕弾':shoot(player,spec,{breaker:true});break;
    case '連鎖放電':{
      const list=enemies.filter(e=>e.hp>0&&e.team.hostile&&e.obj.position.distanceTo(pos())<1800);
      for(const e of list.slice(0,4))strike(e,78);
      break;
    }
    case '瞬間加速':throttle=1;velocity.addScaledVector(facing(),spec.speed*1.35);shake=.43;break;
    case '重力相殺':fall.setScalar(0);effect[k]=clock+12;break;
    case '急反転':player.rotateY(Math.PI);angular.setScalar(0);throttle=.66;break;
    case '巡航点火':throttle=cruise=1;velocity.copy(facing()).multiplyScalar(spec.speed*4.1);break;
    case '回生制動':profile.fuel=Math.min(spec.fuel,profile.fuel+Math.min(70,speed*.037));throttle=0;velocity.multiplyScalar(.1);break;
    case '小回り':throttle=Math.min(throttle,.34);velocity.multiplyScalar(.46);effect[k]=clock+6;break;
  }
}
function seekingTarget(){
  const nose=facing();let selected=null,best=.74;
  for(const e of enemies){
    if(e.hp<=0||e.depart||!e.team.hostile)continue;
    const d=e.obj.position.clone().sub(pos()),score=d.clone().normalize().dot(nose)-d.length()*.000021;
    if(d.length()<6700&&score>best){selected=e;best=score}
  }
  return selected;
}
const hullProfiles=[
  [[-9,.045,.06],[-2,1.8,.49],[2,3.9,.61],[4,1.14,.31]],
  [[-7,.52,.36],[-4,1.92,1],[1,2.44,1.41],[4,2.19,1.07],[5,1.41,.77]],
  [[-8,.16,.26],[-3,1.31,.76],[.1,1.58,.92],[3,1.06,.76],[5,.43,.22]],
  [[-6,.23,.29],[-3,1.06,.8],[1,1.77,1.12],[4,1.57,1.16],[5,1.02,.48]],
  [[-10.5,.001,.05],[-5,.77,.35],[0,1.06,.74],[5,.65,.38]],
  [[-6,.91,.25],[-3,1.78,.96],[0,2.49,1.16],[3,3.33,1.33],[5,2.11,.58]]
];
const wingProfiles=[
  [[.61,2.53,.36],[3.88,2.08,.22],[6.22,1.27,.17],[8.85,.38,.07]],
  [[.59,3.96,.25],[4.8,1.92,.19],[7.12,.41,.08]],
  [[.76,2.63,.28],[3.66,2.23,.28],[6,1.33,.17],[7.61,.7,.05]],
  [[.59,1.96,.32],[5,1.21,.24],[8.61,.89,.14],[10,.37,.09]],
  [[.61,3.25,.45],[4.96,2.54,.33],[7.4,1.75,.17]],
  [[.67,2.1,.23],[2.99,1.79,.18],[6.16,.38,.05]]
];
const sweepAngles=[-.46,.36,-.19,-.65,.13,-.31,-.23,-.82,.42,.09,-.04,-.53];
const wingRoots=[0,1.5,.6,-.64,1.22,.44,.6,-1.2,1.48,.69,.51,-.49];
function airframeDetail(side,id,paint,trim,dark){
  function pod(key,sections,x,y,z,a=0){
    const pod=finish(mesh(side,loft(key,sections),paint),'hull');
    pod.position.set(x,y,z);pod.rotation.y=a;return pod;
  }
  if(id===6){
    const strake=pod('kite',[[-7,.05,.05],[-1,.9,.46],[3,1.45,.16]],1.89,.18,0,.22);
    box(strake,trim,.12,.3,-.55,.45,.16,6.1);
    box(strake,dark,1,.2,2,.57,.28,2.8);
  }else if(id===7){
    const cowl=pod('orca',[[-5,.05,.19],[-3,1.08,.84],[.1,1.28,1.12],[4,.64,.37]],2.77,.06,-.72,-.11);
    for(let j=0;j<4;j++)box(cowl,j?dark:trim,.1,1.06-j*.04,.25+j*.54,1.72,.19,.21);
    box(cowl,trim,.05,.76,-2.7,.78,.25,1.66);
    box(cowl,0x86fdff,1.18,.16,-.69,.16,.23,2.58,false);
  }else if(id===8){
    const tooth=pod('lynx',[[-6,.06,.06],[0,.63,.61],[4,.81,.43]],2.38,.36,.4,.16);
    box(tooth,trim,.15,.58,.1,.44,.18,4.32);
    box(side,trim,1.77,.3,-3.8,2.76,.16,1.12).rotation.y=.47;
    box(side,dark,2.5,.07,-4.29,.97,.25,1.6).rotation.y=-.41;
  }else if(id===9){
    const tank=pod('aster',[[-4.4,.4,.34],[-3,.99,1.07],[2.7,1,1.09],[4,.51,.71]],3.2,.09,.1);
    for(const z of [-2.7,0,2.56])mesh(tank,lip,trim,V(0,0,z),V(1.13,1.19,1.1));
    box(tank,dark,.03,1.12,-.02,.36,.12,5.32);
    box(tank,0x61ffe6,.03,1.19,-.02,.17,.05,4.18,false);
    box(tank,trim,.01,0,4.08,.7,.7,.22);
  }else if(id===10){
    const edge=pod('kestrel',[[-8.74,.03,.04],[-2,.41,.56],[4,.51,.27]],1.67,.12,-.1,-.072);
    box(edge,trim,0,.46,-1.45,.32,.22,5.57);
    box(side,trim,1.08,.08,-4.24,2.09,.22,.54).rotation.y=-.41;
    box(side,dark,.97,.33,.77,.53,.81,6.44);
  }else if(id===11){
    box(side,dark,3.93,.16,.12,2.15,1.85,9.85);
    box(side,paint,2.7,.24,.27,2.18,1.77,6.3);
    for(const row of [-1,1])for(let i=0;i<3;i++){
      const z=-2.96+i*3.06;
      box(side,paint,3.94,row*.81,z,2.39,1.41,2.9);
      box(side,trim,3.94,row*1.52,z,2.09,.08,.36);
      box(side,dark,5.14,row*.81,z,.11,.54,2);
    }
    box(side,0xffdc8b,3.91,.13,5.09,1.46,.43,.24,false);
  }
}
function extraCanopy(g,id,y,trim,dark){
  for(const a of [-1,1]){
    if(id===6)box(g,trim,.82*a,y+1.02,-.53,.18,.65,2.1).rotation.z=a*.36;
    if(id===7)box(g,dark,.7*a,y+1.54,.38,.26,1.29,.63).rotation.z=-a*.5;
    if(id===8)mesh(g,sphere,0xb7ff91,V(.82*a,y+1.29,.41),V(.44,.43,.41));
    if(id===9)box(g,trim,a*.49,y+1.56,.1,.17,.22,2.07).rotation.y=.18*a;
    if(id===10)box(g,0xccafff,a*.54,y+1.23,-1,.1,.17,3.16,false);
    if(id===11)box(g,trim,a*.9,y+1.26,-.22,.16,.31,2.23);
  }
  if(id===6||id===11)box(g,dark,0,y+1.6,-.44,id===6?1.68:2,.15,.16);
  if(id===8||id===10)mesh(g,lip,id===8?0x92ffbc:0xed98ff,V(0,y+1.3,.36),V(1.32,.93,1));
}
function extraFoil(side,foil,wing,span,ivory,tint,dark){
  if(wing===6){
    box(foil,ivory,span-.4,.15,-1.38,.68,.28,3.8).rotation.y=-.44;
    box(foil,tint,span-.83,.16,-2.59,.77,.33,.7).rotation.y=-.44;
  }else if(wing===7){
    box(foil,dark,3.98,.17,.88,.51,.2,2.15).rotation.y=.36;
    box(foil,tint,span,.42,.32,.18,1.28,1.44).rotation.x=.44;
  }else if(wing===8||wing===11){
    const outer=mesh(side,loft('extra'+wing,[[.73,1.5,.24],[3,.93,.2],[wing===8?6:5,.28,.06]],true),ivory);
    outer.rotation.y=wing===8?-.46:.39;outer.position.z=wing===8?1.75:.37;
    outer.rotation.x=wing===8?-.14:.13;finish(outer,'wing');
    box(outer,tint,3.98,0,0,.55,.34,1.4);
  }else if(wing===9){
    box(foil,tint,span-.29,.9,-.14,.17,2.17,1.1).rotation.z=.34;
    box(foil,dark,span-1.49,0,.32,.23,.28,2.28);
  }else if(wing===10){
    for(const j of [0,1,2]){
      box(foil,j===1?tint:ivory,span-j*.91,.19,.5,.63,.61,4.94);
      box(foil,dark,span-j*.91,.22,3.03,.56,.56,.31);
    }
  }
}
function extraTail(s,id,length,tint,ivory,dark){
  if(id===6||id===11){
    const fin=box(s,ivory,-.56,length*.52,.09,.19,length*.91,1.4);
    fin.rotation.z=.55;fin.rotation.x=.34;
  }
  if(id===7)box(s,dark,0,1.24,-.56,.3,2.02,1.77).rotation.x=.46;
  if(id===8)mesh(s,lip,tint,V(.1,1.31,.62),V(1.39,1.44,2.72));
  if(id===9)box(s,tint,0,.62,-1.62,.26,1.51,1.42).rotation.x=.55;
  if(id===10){
    box(s,ivory,-.4,1.98,.41,1.93,.41,2.41);
    box(s,dark,.07,1.01,0,.81,2.08,2.5);
  }
}
