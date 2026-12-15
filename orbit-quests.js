'use strict';
// Quest identifiers and the original offer number are the only catalog
// references in a save. Names, rewards and routes come from the game.
const contracts={
  defend:['護衛','護送船団の航跡',4,'秒',230,'中立艦隊を敵対編隊が襲撃。反撃が始まったら、交戦域から10 km以内で4秒間記録する。'],
  raid:['救援','孤立した飛行隊',3,'発',370,'中立編隊が敵対艦隊と遭遇。赤い空母か護衛艦に自分の弾を3発当てる。'],
  fleets:['偵察','双艦隊の激突',5,'秒',330,'中立艦隊と敵対艦隊の戦闘を観測。反撃開始後、交戦域から10 km以内で5秒間記録する。'],
  courier:['輸送','星間速達便',1,'件',170,'$A の格納庫へ通信カプセルを届ける。着陸台では駐機後に入庫。'],
  relay:['輸送','周回連絡便',2,'件',410,'$A → $B の順に両方の格納庫を訪ねて航路情報を引き継ぐ。'],
  chart:['調査','雲の下の地図',8,'秒',150,'$P の対地高度3 km未満を合計8秒間飛んで地形を測る。'],
  land:['探索','未舗装の基地候補',1,'回',260,'$P の着陸台以外の陸地に着陸する。平坦な場所では L の着陸補助を使える。'],
  low:['飛行','地表すれすれ',4,'km',310,'$P で対地高度500 m未満を飛び、合計4 kmの低空飛行を記録する。'],
  climb:['飛行','雲を突き抜けて',2,'段階',210,'$P の対地高度2 km未満を飛んでから、そのまま宇宙まで上昇する。'],
  gates:['競技','ゲート調整',3,'基',145,'$P のコースで最初の3つのリングを順に通過する。'],
  race:['競技','都市グランプリ',10,'基',380,'$P のコースで全10リングを順に通過する。'],
  sprint:['競技','タイムアタック',1,'周',480,'$P の全10リングを最初の通過から60秒以内に走破する。'],
  escort:['親善','現地飛行隊に同行',5,'秒',220,'$P の中立パトロール機から1.6 km以内を合計5秒飛行する。'],
  salvage:['回収','漂流品の救出',5,'個',140,'飛行中に緑のスクラップを新たに5個回収する。NPC同士の戦闘で出た破片でもよい。'],
  market:['取引','資源再生計画',10,'個',125,'各地の格納庫でスクラップを合計10個売る。売却代金は別途受け取れる。'],
  junk:['清掃','軌道の清掃員',2,'個',155,'宇宙ゴミを2個破壊して航路を開く。緑の DEBRIS 表示が目印。'],
  rock:['採掘','小惑星の試料',2,'個',195,'宇宙で ROCK と表示された岩石を2個破砕する。'],
  hunt:['討伐','襲撃者の追跡',2,'機',280,'最初から敵対している赤い戦闘機を2機、自分で撃墜する。'],
  disable:['妨害','航路封鎖を解け',1,'基',390,'敵対艦隊の砲台、推進器、格納庫のいずれかを自分で破壊する。'],
  cruise:['試験','全速航行試験',40,'km',160,'宇宙で毎秒2 km以上の速度を保ち、合計40 km飛ぶ。スロットル全開で直進すると巡航に入る。'],
  trace:['測量','大気境界の記録',6,'秒',170,'$P の高度12～18 kmを合計6秒間飛んで大気上層を測定する。']
};
const battleJobs=['defend','raid','fleets'];
const tracks=['gates','race','sprint'];
const localWork=['chart','land','low','climb','escort','trace'];
const goods=['salvage','market','junk','rock'];
let dispatch=null;
function workPlanet(q){
  const home=places[q.base];
  if(home.pad)return home;
  const system=planets.filter(p=>p.sector===home.sector);
  return system[q.round%system.length];
}
function questInfo(q){
  const [category,title,goal,unit,price,body]=contracts[q.kind];
  const home=places[q.base],world=workPlanet(q);
  const stop=home.pad?stations[home.sector]:world;
  const next=stations[(home.sector+1+q.round%2)%3];
  const battle=battleJobs.includes(q.kind),course=tracks.includes(q.kind);
  const route=q.kind==='courier'||q.kind==='relay';
  const focus=route?(q.n<1?stop:next):battle?home:(course||localWork.includes(q.kind))?world:null;
  let detail=body.replace('$P',world.name).replace('$A',baseName(stop)).replace('$B',next.name);
  if(battle)detail+=' '+home.name+' から通常出撃し、宇宙で約12秒待つ。';
  if(route)detail+=' 救援やコース直行は対象外。';
  if(course)detail+=' 格納庫の「コースへ出撃」から直行可能。';
  return {title,category,goal,unit,price,detail,home,world,focus,battle,course,route};
}
function questComplete(q){return q.n>=contracts[q.kind][2]}
function initQuests(){
  const orders=Array.isArray(profile.orders)?profile.orders:[];
  profile.orders=[];
  profile.rounds=places.map((_,i)=>{
    const count=profile.rounds?.[i];
    return Number.isSafeInteger(count)&&count>=0&&count<1e8?count:0;
  });
  for(const q of orders){
    if(profile.orders.length>=3)break;
    if(!q||typeof q.kind!=='string'||!Object.hasOwn(contracts,q.kind)||!Number.isInteger(q.base)||!places[q.base]||
       !Number.isSafeInteger(q.round)||q.round<0||q.round>profile.rounds[q.base]||!Number.isFinite(q.n)||
       profile.orders.some(job=>job.kind===q.kind))continue;
    const info=questInfo(q);
    if(info.battle&&battleJobs[stations.indexOf(info.home)]!==q.kind)continue;
    profile.orders.push({base:q.base,round:q.round,kind:q.kind,n:clamp(q.n,0,info.goal)});
  }
}
function offerings(){
  const base=places.indexOf(activeBase),round=profile.rounds[base],i=base+round;
  const jobs=activeBase.pad?[
    tracks[(i-1)%3],localWork[(i-1)%6],localWork[(i+1)%6],
    localWork[(i+3)%6],i%2?'courier':'relay',goods[i%4],i%3?'hunt':'cruise'
  ]:[
    battleJobs[activeBase.sector],i%2?'relay':'courier',i%2?'rock':'junk',
    i%2?'market':'salvage',['hunt','disable','cruise'][i%3],localWork[i%6],tracks[i%3]
  ];
  return jobs.map(kind=>({kind,base,round,n:0}));
}
function setProgress(q,n){
  if(questComplete(q))return;
  q.n=clamp(n,0,contracts[q.kind][2]);
  if(questComplete(q)){
    tone(585,1380,.38);message('任務達成　'+contracts[q.kind][1]+' ｜ 格納庫で報告');
    save();
  }
}
function questEvent(kind,count=1,world=null){
  const q=profile.orders.find(job=>job.kind===kind);
  if(q&&(!world||questInfo(q).world===world))setProgress(q,q.n+count);
}
function recordGate(world,index,seconds){
  for(const q of profile.orders){
    if(!tracks.includes(q.kind)||questInfo(q).world!==world)continue;
    if(q.kind==='sprint'){if(index===10&&seconds<=60)setProgress(q,1)}
    else setProgress(q,Math.max(q.n,index));
  }
}
// Count only genuine bay entries or visits after touching down. Going back
// to the title, destruction and rescue all use a separate path.
function arriveAt(base){
  for(const q of profile.orders){
    const info=questInfo(q);
    if(info.route&&info.focus===base&&!questComplete(q)&&!courseShortcut)setProgress(q,q.n+1);
  }
}
let courseShortcut=false;
function questDeparture(course=false){
  courseShortcut=course;dispatch=null;
  for(const q of profile.orders)if(q.kind==='climb'&&!questComplete(q))q.n=0;
  if(course)return;
  dispatch=profile.orders.find(q=>battleJobs.includes(q.kind)&&places[q.base]===activeBase&&!questComplete(q))??null;
  if(dispatch)waveAt=clock+12;
  const focus=profile.orders.map(q=>!questComplete(q)&&questInfo(q).focus).find(dest=>dest&&dest!==activeBase);
  if(focus)nav=places.indexOf(focus);
}
function scheduledEncounter(sky,flank){
  if(!dispatch)return spaceEncounter(encounterPlan(rng()),sky,flank);
  const order=dispatch;dispatch=null;
  const teams=spaceEncounter(order.kind,sky,flank);
  for(const team of teams)team.order=order;
  return teams;
}
function questFlight(dt){
  if(!profile.orders.length||isParked()||crash)return;
  const env=environment(pos());
  for(const q of profile.orders){
    if(questComplete(q))continue;
    if(q.kind==='defend'||q.kind==='fleets'){
      const observing=enemies.some(e=>e.team.order===q&&e.team.counter&&e.hp>0&&e.distance<=10000);
      if(observing)setProgress(q,q.n+dt);
    }else if(q.kind==='cruise'){
      if(env.alt>=AIR_TOP&&speed>=2000)setProgress(q,q.n+speed*dt/1000);
    }else if(localWork.includes(q.kind)&&env.p===workPlanet(q)){
      if(q.kind==='climb'){
        if(env.clearance<2000&&q.n===0)setProgress(q,1);
        if(q.n===1&&env.alt>=AIR_TOP)setProgress(q,2);
      }
      if(q.kind==='low'&&env.clearance<500)setProgress(q,q.n+speed*dt/1000);
      if(q.kind==='chart'&&env.clearance<3000)setProgress(q,q.n+dt);
      if(q.kind==='trace'&&env.alt>=12000&&env.alt<=AIR_TOP)setProgress(q,q.n+dt);
      if(q.kind==='escort'&&env.alt<AIR_TOP&&enemies.some(e=>e.team.planet===env.p&&!e.team.hostile&&e.hp>0&&e.distance<1600))
        setProgress(q,q.n+dt);
    }
  }
}
function questCounter(q){
  const [, ,goal,unit]=contracts[q.kind];
  return questComplete(q)?'達成':Math.floor(q.n*10)/10+' / '+goal+' '+unit;
}
function questTotal(){
  const done=profile.orders.filter(questComplete).length;
  return done?'報告可 '+done:profile.orders.length+' / 3';
}
function questCard(q,index,accepted,inFlight=false){
  const {category,title,goal,price,detail,home,focus,route}=questInfo(q),done=questComplete(q);
  const taken=profile.orders.some(o=>o.kind===q.kind);
  let control='';
  if(inFlight){
    if(focus&&!done)control='<button data-focus="'+index+'">'+focus.name+' を目的地に</button>';
  }else if(!accepted){
    const full=profile.orders.length>=3;
    control='<button data-accept="'+index+'" '+(taken||full?'disabled':'')+'>'+(taken?'受注中':full?'枠が満杯':'受注する')+'</button>';
  }else if(done)control='<button class="primary" data-report="'+index+'">報酬を受け取る</button>';
  else control=(index?'<button data-pin="'+index+'">優先表示</button>':'')+'<button data-drop="'+index+'">辞退</button>';
  const target=accepted&&!done&&route?'　次は '+focus.name:'';
  return `<article class="order ${done?'done':''}">
    <div class="orderHead"><span>${category}</span><strong>${title}</strong><b>+${price} CR</b></div>
    <p>${detail}</p>
    ${accepted?`<div class="orderLine"><i style="width:${q.n/goal*100}%"></i></div>
    <div class="orderState">${index?'':'◆ '}${home.name}${target}　${questCounter(q)}</div>`:''}
    <div class="row">${control}</div></article>`;
}
function activeQuests(inFlight){
  if(!profile.orders.length)return '';
  return '<h3>受注中　/　'+questTotal()+'</h3><div class="orders active">'+
    profile.orders.map((q,i)=>questCard(q,i,true,inFlight)).join('')+'</div>';
}
function questBoard(info='',pending=-1){
  const current=offerings(),list=profile.orders;
  const color=activeBase.glow??activeBase.color;
  screen('board',`<section class="panel board" style="--signal:#${color.toString(16).padStart(6,'0')}">
    <div class="boardTop"><div><small>${activeBase.name}　 /　 CONTRACTS</small><h2>クエスト　<b>${profile.credits} CR</b></h2></div>
    <div class="row"><button id="back">格納庫</button><button id="start" class="primary">出撃　▶</button></div></div>
    <div class="briefing">同時に3件まで。どの格納庫でも報告できます。報告すると発注元の依頼が更新されます。</div>
    <div class="boardNote" role="status">${saveOK?info:'保存できません。この画面を閉じると進行状況が失われます。'}</div>
    ${pending>=0?`<div class="briefing row" role="alert">「${questInfo(list[pending]).title}」の進捗を破棄しますか？<button id="keep">戻る</button><button id="drop">辞退する</button></div>`:''}
    ${activeQuests(false)}
    <h3>現地の依頼　/　${baseName(activeBase)}</h3>
    <div class="orders">${current.map((q,i)=>questCard(q,i,false)).join('')}</div>
    </section>`);
  function bind(action,fn){
    menu.querySelectorAll('[data-'+action+']').forEach(b=>b.onclick=()=>{
      if(b.isConnected&&mode==='board'&&!b.disabled)fn(+b.dataset[action]);
    });
  }
  $('back').onclick=()=>hangar();$('start').onclick=launch;
  bind('accept',i=>{
    const q=current[i];
    if(list.length>=3||list.some(other=>other.kind===q.kind))return;
    list.push(q);save();tone(340,800,.22);
    questBoard('「'+questInfo(q).title+'」を受注しました');
  });
  bind('report',i=>{
    const q=list[i];if(!q||!questComplete(q))return;
    const info=questInfo(q);
    profile.credits+=info.price;profile.rounds[q.base]++;list.splice(i,1);save();tone(480,1200,.32);
    questBoard(info.title+'　完了　＋'+info.price+' CR');
  });
  bind('pin',i=>{list.unshift(...list.splice(i,1));save();questBoard('飛行中に優先して表示します')});
  bind('drop',i=>questBoard('',i));
  if(pending>=0){
    $('keep').onclick=()=>questBoard();
    $('drop').onclick=e=>{
      if(!e.currentTarget.isConnected)return;
      list.splice(pending,1);save();questBoard('依頼を辞退しました');
    };
  }
}
// Highlight the closest objective, not every object in the sector.
function objectiveBearing(q,env){
  const kind=q.kind;
  if(questComplete(q))return;
  let best=Infinity,mark;
  const visit=point=>{
    const d=point.distanceToSquared(pos());
    if(d<best){best=d;mark=point}
  };
  if(kind==='rock'||kind==='junk'){
    if(env.alt<AIR_TOP)return;
    for(const s of solids)if(s.junk===(kind==='junk'))visit(s.pos);
  }else if(kind==='salvage'){
    for(const s of scraps)visit(s.m.position);
  }else if(kind==='escort'||kind==='raid'||kind==='disable'||kind==='hunt'){
    for(const e of enemies){
      if(e.hp<=0)continue;
      if(kind==='escort'){
        if(e.team.planet===workPlanet(q)&&!e.team.hostile)visit(e.obj.position);
      }else if(e.team.raider&&(kind==='hunt'?!e.capital:e.capital)&&(kind!=='raid'||e.team.order===q))visit(e.obj.position);
    }
  }
  if(!mark)return;
  const d=Math.sqrt(best);
  if(d<1500)return;
  const text=d>4300?'◆ '+(d/1000).toFixed(1)+' km':'';
  marker(mark,text,'#97ffdf',6,true);
}
function questHud(mini,env){
  const q=profile.orders.find(job=>!questComplete(job))??profile.orders[0];
  if(!q||onApproach()||landing.mode==='lift')return;
  objectiveBearing(q,env);
  const y=w<540?210:mini?164:177;
  if(y>h*.61)return;
  const width=mini?132:184;
  ctx.fillStyle='#03132bc9';ctx.fillRect(9,y,width,mini?34:39);
  const {title,goal,focus}=questInfo(q),color=questComplete(q)?green:'#ffd27e';
  label('◆ '+title,17,y+(mini?13:15),color,mini?10:12);
  const left=questComplete(q)?'格納庫で報告':focus?.name??'宇宙';
  label(left,17,y+(mini?27:31),'#ecfcff',mini?10:12);
  label(questCounter(q),width+2,y+(mini?27:31),color,mini?10:12,'right');
  ctx.fillStyle=color;ctx.fillRect(9,y+(mini?32:37),width*q.n/goal,2);
}
