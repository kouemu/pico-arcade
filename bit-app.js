"use strict";

const $=id=>document.getElementById(id);
const dialog=$("modal"),canvas=$("arena"),field=$("field");
const reduced=matchMedia("(prefers-reduced-motion: reduce)");

const freshProgress=()=>({byte:0,proxy:null,packets:0,capacity:0,legacy:0,bugs:0,blue:0,wall:0});
function unlocked(p){
  const a=p.progress;
  return [true,a.byte>=8,a.bugs>=65536,a.blue && a.wall>=300,!!a.blue,
    a.proxy!==null && a.proxy<=16,a.legacy>=256,p.clears>=32,a.capacity>=128,a.packets>=64];
}
function updateProgress(r){
  const before=unlocked(profile),a=profile.progress,m=r.record;
  if(r.time+1e-8>=60 && !m.counted){a.byte++;m.counted=true;}
  // Flush deltas alongside the checkpoint so resuming never awards them twice.
  for(const key of ["bugs","packets","legacy"]){a[key]+=m[key];m[key]=0;}
  if(m.blue) a.blue=1;
  if(m.wall>0) a.wall=Math.max(a.wall,Math.min(300,m.wall+1e-8));
  a.capacity=Math.max(a.capacity,usedCapacity(r));
  if(r.state==="win" && !r.endless){
    profile.clears++;
    if(m.attacks!==null) a.proxy=Math.min(a.proxy??Infinity,m.attacks);
  }
  const after=unlocked(profile);
  const names=operators.names.filter((_,i)=>after[i]&&!before[i]);
  if(names.length){
    (m.unlocked??=[]).push(...names);
    if(r.state==="play") notice(r,"キャラクター解放",names.join("・"));
  }
}
const blankProfile=()=>({character:0,progress:freshProgress(),credits:90,best:0,clears:0,runs:0,sound:false,difficulty:"standard",build:structuredClone(STARTER),
  owned:{board:{"スマホ用":1},cpu:{"inter 8008":1},ram:{D0:1},drive:{"CD-ROM":1},pcie:{}}});
function loadProfile(serialized){
  const profile=blankProfile();
  try{
    const raw=JSON.parse(serialized);
    if(!raw) return profile;
    if(typeof raw.credits==="number" && raw.credits>=0 && Number.isSafeInteger(raw.credits*2)){
      profile.credits=Math.floor(raw.credits);
    }
    for(const name of ["best","clears","runs"]){
      if(Number.isSafeInteger(raw[name]) && raw[name]>=0) profile[name]=raw[name];
    }
    if(!raw.progress && profile.best>=60) profile.progress.byte=Math.max(1,profile.clears);
    for(const key of Object.keys(profile.progress)){
      const n=raw.progress?.[key];
      if(Number.isFinite(n)&&n>=0) profile.progress[key]=n;
    }
    if(Number.isInteger(raw.character) && unlocked(profile)[raw.character]) profile.character=raw.character;
    for(const [oldId,newId] of [["京","兆"],["富岳","山岳"]]){
      const cpu=raw.owned?.cpu;
      if(cpu?.[oldId]) cpu[newId]=(cpu[newId]||0)+cpu[oldId];
      if(Array.isArray(raw.build?.cpu)) raw.build.cpu=raw.build.cpu.map(id=>id===oldId?newId:id);
    }
    try { profile.checkpoint=restoreRun(raw.checkpoint)?raw.checkpoint:null; } catch {}
    profile.sound=raw.sound===true;
    profile.difficulty=raw.difficulty==="guided"?"guided":"standard";
    for(const [category,index] of Object.entries(PART_INDEX)){
      for(const id of index.keys()){
        const count=raw.owned?.[category]?.[id];
        if(Number.isSafeInteger(count) && count>0) profile.owned[category][id]=count;
      }
    }
    if(Array.isArray(raw.build?.os)) profile.build.os=raw.build.os.slice(0,6);
    if(profile.owned.board[raw.build?.board]) profile.build.board=raw.build.board;
    const {board}=calculateBuild(profile.build);
    for(const key of HARDWARE_KEYS){
      if(!Array.isArray(raw.build?.[key])) continue;
      const used={};
      profile.build[key]=raw.build[key].slice(0,board.limits[key]).map(id=>{
        if(!PART_INDEX[key].has(id) || (used[id]||0)>=(profile.owned[key][id]||0)) return null;
        used[id]=(used[id]||0)+1;return id;
      });
    }
  }catch{}
  return profile;
}
let profile=blankProfile(),run=null,screen="home",category="cpu",paused=false,modalKind="";
let lastFrame=performance.now(),accumulator=0,lastHud=0,inputPointer=null,lastCheckpoint=0;
let audio=null,mutedStorage=false;
const pressed=new Set();
const attackInputs=new Map();
const extraTouches=new Map();
const canRepeat=()=>run.weapons.some(w=>w.id==="autoRepeat");
const touch={x:0,y:0};
const shortNumber=new Intl.NumberFormat("ja-JP");
const num=value=>shortNumber.format(value);
const clock=time=>{
  const seconds=Math.max(0,Math.floor(time+.0001));
  return String(Math.floor(seconds/60)).padStart(2,"0")+":"+String(seconds%60).padStart(2,"0");
};
function node(tag,content,css){
  const el=document.createElement(tag);
  if(content!==undefined) el.textContent=content;
  if(css) el.className=css;
  return el;
}
function button(text,action,css="secondary"){
  const el=node("button",text,css);el.type="button";el.addEventListener("click",action);return el;
}
function saveProfile(){
  try{
    BitSave.save(profile);
    mutedStorage=false;
  }catch{
    if(!mutedStorage) $("announcement").textContent="ブラウザに記録を保存できません";
    mutedStorage=true;
  }
}
function saveRun(){
  if(!run || !["play","level","box"].includes(run.state)) return;
  updateProgress(run);
  profile.checkpoint=snapshotRun(run);
  saveProfile();
  lastCheckpoint=run.time;
}
function chirp(freq,seconds=.1,type="triangle",gain=.042){
  if(!profile.sound || !window.AudioContext) return;
  try{
    audio ||= new AudioContext();
    if(audio.state==="suspended") audio.resume().catch(()=>{});
    const osc=audio.createOscillator(),volume=audio.createGain(),now=audio.currentTime;
    osc.type=type;osc.frequency.setValueAtTime(freq,now);osc.frequency.exponentialRampToValueAtTime(freq*.74,now+seconds);
    volume.gain.setValueAtTime(gain,now);volume.gain.exponentialRampToValueAtTime(.0001,now+seconds);
    osc.connect(volume).connect(audio.destination);osc.start(now);osc.stop(now+seconds);
  }catch{}
}
function renderSound(){
  $("sound").setAttribute("aria-pressed",String(profile.sound));
  $("sound").setAttribute("aria-label",profile.sound?"効果音をオフ":"効果音をオン");
}
function showScreen(target){
  screen=target;
  for(const id of ["home","workshop","collection","characters","battle"]) $(id).hidden=id!==target;
  $("pause").hidden=target!=="battle";
  $("brand").disabled=target==="battle";
  if(target==="home") renderHome();
  if(target==="workshop") renderWorkshop();
  if(target==="battle") resizeArena();
}
function renderHome(){
  $("operator-name").textContent=operators.names[profile.character];
  $("cover").setAttribute("aria-label",operators.names[profile.character]);
  const {stats,valid,board}=calculateBuild(profile.build);
  const os=profile.checkpoint?.basic?.id || bootOS(profile.build);
  $("basic-info").textContent=os?os+"  /  "+SYSTEMS[os].name+"　"+SYSTEMS[os].desc:"起動ドライブを装備してください";
  const values=[[CATEGORIES.board,board.id],["CPU",profile.build.cpu.filter(Boolean).join(" / ")||"—"],["アイテム容量",String(stats.capacity)],["モード",stats.endless?"エンドレスモード":"通常モード（15分）"]];
  $("loadout-summary").replaceChildren(...values.map(([label,value])=>{
    const el=node("span");el.append(node("small",label),node("b",value));return el;
  }));
  $("build-error").hidden=valid;
  $("build-error").textContent="ステータスが0の項目があります。ハードウェアを確認してください。";
  $("launch").disabled=!valid && !profile.checkpoint;
  $("difficulty").disabled=Boolean(profile.checkpoint);
  $("launch").firstElementChild.textContent=profile.checkpoint?"ダイブ再開":stats.endless?"エンドレス開始":"ダイブ開始";
  $("best").textContent=clock(profile.best);$("clears").textContent=num(profile.clears);$("balance").textContent=num(profile.credits);
}
function setPart(type,index,id){
  const build=profile.build;
  if(type==="board"){
    build.board=id;
    const {board}=calculateBuild(build);
    for(const key of HARDWARE_KEYS) build[key].length=Math.min(build[key].length,board.limits[key]);
  }else{
    build[type][index]=id||null;
  }
  saveProfile();renderWorkshop();
  $(`fit-${type}-${index}`)?.focus({preventScroll:true});
}
function renderWorkshop(){
  const {stats,board,valid}=calculateBuild(profile.build),use=buildUsage(profile.build);
  $("shop-balance").textContent=num(profile.credits);
  const groups=[];
  for(const type of Object.keys(CATEGORIES)){
    const count=type==="board"?1:board.limits[type];
    const group=node("div",undefined,"fit-group");
    group.append(node("label",CATEGORIES[type]+" · "+count));
    for(let i=0;i<count;i++){
      const fitted=type==="board"?board.id:profile.build[type][i];
      const select=node("select");
      select.id=`fit-${type}-${i}`;
      select.setAttribute("aria-label",CATEGORIES[type]+" "+(i+1));
      if(type!=="board") select.add(new Option("— 空きスロット —",""));
      for(const item of PARTS[type]){
        const used=use[type][item.id]||0,owned=profile.owned[type][item.id]||0;
        if(!owned) continue;
        const option=new Option(item.id,item.id);
        option.disabled=used>=owned && item.id!==fitted;
        select.add(option);
      }
      select.value=fitted||"";
      select.addEventListener("change",()=>setPart(type,i,select.value));
      group.append(select);
      if(type==="drive" && fitted && i===profile.build.drive.findIndex(Boolean)){
        const chooser=node("select");
        const label=node("label","起動OS ・ 基本武器");
        chooser.id="os-"+i;
        label.htmlFor=chooser.id;
        const compatible=systemsFor(fitted);
        for(const os of compatible) chooser.add(new Option(os+" ／ "+SYSTEMS[os].name,os));
        const chosen=profile.build.os[i];
        chooser.value=compatible.includes(chosen)?chosen:compatible[0];
        const detail=node("small",SYSTEMS[chooser.value].desc,"basic-info");
        chooser.onchange=()=>{
          profile.build.os[i]=chooser.value;
          detail.textContent=SYSTEMS[chooser.value].desc;
          saveProfile();
        };
        group.append(label,chooser,detail);
      }
    }
    groups.push(group);
  }
  $("fittings").replaceChildren(...groups);
  const invalid=STAT_KEYS.filter(key=>stats[key]<=0);
  $("build-status").classList.toggle("invalid",!valid);
  $("build-status").textContent=valid?`起動可能 · アイテム容量 ${stats.capacity} · ${stats.endless?"エンドレスモード":"通常モード（15分）"}`:
    "起動不可 · "+invalid.map(key=>STAT_NAMES[key]).join("、")+" が0";
  $("build-stats").replaceChildren(...STAT_KEYS.map(key=>{
    const el=node("div");
    const value=["freq","critDamage"].includes(key)?stats[key].toFixed(2)+"×":["crit","block"].includes(key)?decimal(stats[key])+"%":decimal(stats[key]);
    el.append(node("small",STAT_NAMES[key]),node("b",value));return el;
  }));
  renderShop();
}
function renderShop(){
  const tabs=Object.entries(CATEGORIES).map(([id,label])=>{
    const item=button(label,()=>{category=id;$("part-search").value="";renderShop();$(`cat-${id}`)?.focus();});
    item.id=`cat-${id}`;
    item.setAttribute("aria-pressed",String(category===id));return item;
  });
  $("tabs").replaceChildren(...tabs);
  renderParts();
}
function renderParts(){
  const query=$("part-search").value.normalize("NFKC").toLowerCase().trim();
  const order=$("part-order").value;
  const parts=PARTS[category].filter(item=>{
    const text=item.id+" "+describePart(item);
    return text.normalize("NFKC").toLowerCase().includes(query);
  });
  if(order==="cheap") parts.sort((a,b)=>a.cost-b.cost);
  if(order==="premium") parts.sort((a,b)=>b.cost-a.cost);
  if(order==="owned") parts.sort((a,b)=>(profile.owned[category][b.id]||0)-(profile.owned[category][a.id]||0));
  $("part-count").textContent=parts.length+" / "+PARTS[category].length+" 件";
  const cards=parts.map(item=>{
    const index=PARTS[category].indexOf(item);
    const row=node("div",undefined,"part");
    const title=node("div"),owned=profile.owned[category][item.id]||0;
    title.append(node("b",item.id),node("small",describePart(item)),node("small","所持 "+owned));
    const buy=button(owned && category==="board"?"所持済":num(item.cost)+" CR",()=>{
      if(profile.credits<item.cost || (category==="board" && owned)) return;
      profile.credits-=item.cost;
      profile.owned[category][item.id]=owned+1;
      saveProfile();renderWorkshop();
      document.getElementById("buy-"+index)?.focus({preventScroll:true});
      $("announcement").textContent=item.id+" を購入";
      chirp(510);
    });
    buy.id="buy-"+index;
    buy.disabled=profile.credits<item.cost || Boolean(owned && category==="board");
    buy.setAttribute("aria-label",item.id+" を "+item.cost+" CRで購入");
    row.append(title,buy);return row;
  });
  if(!cards.length) cards.push(node("p","一致するパーツがありません。","modal-copy"));
  $("parts").replaceChildren(...cards);
}
function clearInput(){
  attackInputs.clear();extraTouches.clear();
  pressed.clear();inputPointer=null;touch.x=0;touch.y=0;
  $("stick").classList.remove("active");
}
function modal(title,kicker,kind){
  clearInput();
  modalKind=kind;
  const content=$("modal-content");
  content.replaceChildren(node("div",kicker,"kicker"),node("h2",title,"modal-title"));
  if(!dialog.open) dialog.showModal();
  return content;
}
function copy(content,text){
  content.append(node("p",text,"modal-copy"));
}
function controls(content,...actions){
  const row=node("div",undefined,"modal-actions");
  row.append(...actions.map(([name,action,kind])=>button(name,action,kind)));
  content.append(row);
  dialog.scrollTop=0;
  row.firstElementChild.focus({preventScroll:true});
}
function closeDialog(){
  if(dialog.open) dialog.close();
  modalKind="";
  accumulator=0;
  lastFrame=performance.now();
}
function showGuide(){
  if(run && screen==="battle") paused=true;
  const content=modal("遊び方","QUICK START","guide");
  copy(content,"15分間生き残るとクリア。基本攻撃を発動するたびに経験値を獲得します。左右で照準を360度回転し、離すとその角度を保持します。基本攻撃は単発です。上位ボックス限定の「オートリピート」を装備すると、長押しで連射できます。敵が落とす経験値に近づいて回収し、レベルアップごとに装備や能力を選びます。中断したダイブはホームから再開できます。");
  const list=node("div",undefined,"guide-list");
  const entries=[
    ["操作",["PC：WASDで移動、← →で照準を回転、Spaceで照準方向に攻撃。マウスクリックで狙った方向に攻撃。強化は ↑ ↓ で選び、Enter で獲得。PCIeスキルは数字キー 1–6、一時停止は Esc。", "スマホ：ドラッグで移動。フィールドをタップすると、その方向に照準を合わせます。左右の矢印で照準を回転、中央の基本攻撃ボタンでその方向に攻撃。PCIeスキルは画面下のボタン。縦横どちらでもプレイできます。"]],
    ["ビルドとパラメータ",["攻撃力に武器の倍率が掛かります。基本攻撃強化アイテムで基本攻撃の頻度や獲得経験値を増やせます。", "クリティカル率100%超過分は1%につき倍率 +0.01。防御率100%超過分は1%につき防御力 +0.10。", "HPはヘルスポイント。ホームページではありません。防御に成功すると防御力分のダメージを軽減します。"]],
    ["ハードウェアと難易度",["クレジットで買ったパーツは敗北しても残ります。アイテム容量の範囲内でアイテムを装備できます。更新でサイズが変わることがあり、容量を超える候補は出ません。基本武器は容量を消費しません。開始・再開時に電源ポートを装着している場合のみエンドレスモードになります。外した状態で生存時間が15分以上なら、再開時にクリアとなります。", "スタンダードでは3:00、6:30、10:00、13:00にボスが出現。アシストは被ダメージと出現密度を抑え、ボスへの与ダメージを上げます。", "敵の強さはスポーン時に固定され、試合開始時は ×1.00 です。"]],
    ["クレジット",["16体撃破ごとに1 CR、28秒生存ごとに1 CR。ボス撃破で10 CR、クリアで115 CR。拾った通貨とマイニング分も終了時に精算します。"]],
  ];
  for(const [summary,lines] of entries){
    const details=node("details");details.append(node("summary",summary),...lines.map(line=>node("p",line)));list.append(details);
  }
  content.append(list);
  controls(content,["閉じる",()=>{closeDialog();paused=false;},"primary"]);
}
function startRun(){
  const restored=restoreRun(profile.checkpoint);
  const build=calculateBuild(profile.build);
  if(!restored && !build.valid) return;
  closeDialog();paused=false;clearInput();
  run=restored || createRun(profile.build,{guided:profile.difficulty==="guided"});
  if(restored){
    // Preserve earned stats, but the currently fitted power port controls the mode.
    run.endless=run.stats.endless=build.stats.endless;
  }else profile.runs++;
  showScreen("battle");renderInventory();renderHud();
  if(reachedTimeLimit(run)){
    run.state="win";
    finishRun();
    return;
  }
  saveRun();
  chirp(490,.16);
  if(run.state!=="play") showReward();
  else if(!restored) notice(run,SYSTEMS[run.basic.id].name,"← → で回転 ・ 中央ボタンか Space で攻撃");
}
function showReward(){
  const box=run.state==="box";
  const content=modal(box?"上位ボックス":"LEVEL UP",box?"RARE LOOT":"LV. "+run.level,"reward");
  const status=node("div",undefined,"reward-status");
  status.append(...content.children);
  const portrait=node("canvas");
  portrait.width=76;
  portrait.height=100;
  bitDraw(portrait.getContext("2d"),38,94,1,{scale:2,idleBounce:false});
  status.append(portrait,node("b",operators.names[profile.character]));
  const stats=run.stats;
  const modifiers=basicModifiers(run);
  const readings=[
    ["HP",Math.ceil(run.hero.hp)+"/"+stats.hp],["攻撃力",decimal(stats.atk)],
    ["移動速度",decimal(stats.speed)],["クリティカル率",decimal(stats.crit)+"%"],
    ["回収範囲",decimal(stats.range)],["基本頻度","×"+modifiers.freq.toFixed(2)],["攻撃XP","×"+modifiers.xp.toFixed(2)],
    ["使用容量",usedCapacity(run)+"/"+stats.capacity]
  ];
  for(const [label,value] of readings){
    const line=node("div",undefined,"reading");
    line.append(node("span",label),node("b",value));
    status.append(line);
  }
  const panel=node("div",undefined,"reward-panel");
  if(box) copy(panel,"新規アイテムはVer.2で獲得。装備中の武器・アイテムは最大2段階更新、能力値は通常の2倍です。");
  const row=node("div",undefined,"reward-grid");
  let selected=0;
  const confirm=button("獲得",()=>chooseReward(selected),"primary");
  const selection=node("span","候補を選択");
  selection.setAttribute("aria-live","polite");
  function select(index){
    selected=index;
    for(const [i,card] of [...row.children].entries()){
      card.setAttribute("aria-pressed",String(i===index));
    }
    selection.textContent=run.options[index].name;
  }
  run.options.forEach((opt,index)=>{
    const el=button("",()=>select(index),"reward");
    el.setAttribute("aria-pressed","false");
    el.style.setProperty("--accent",opt.color);
    const update=opt.weapon?itemUpdate(run,opt.id):null;
    const level=update?update.level:opt.basic?Math.min(6,run.basic.level+(box?2:1)):0;
    const passive=BASIC_MODULES[opt.id];
    const description=passive?moduleDescription(opt.id,level):opt.desc;
    const tag=passive?"基本攻撃強化":opt.basic?"基本武器":opt.upgrade?"更新":opt.weapon?"自動":"能力";
    const current=opt.basic?run.basic.level:update?.equipped?.level;
    const version=current?" Ver."+current+" → Ver."+level:level?" Ver."+level:"";
    el.append(node("strong",opt.icon),node("b",opt.name+version),node("small",tag+" ・ "+description));
    if(update){
      const size=update.equipped?update.before+" → "+update.after:update.after;
      const total=usedCapacity(run)-update.before+update.after;
      el.append(node("small","サイズ "+size+"　獲得後 "+total+" / "+stats.capacity,"capacity-change"));
    }
    row.append(el);
  });
  const footer=node("div",undefined,"reward-footer");
  footer.append(selection,confirm);
  panel.append(row,footer);
  content.append(status,panel);
  select(0);
  panel.onkeydown=event=>{
    if(event.key==="Enter"){
      event.preventDefault();
      if(!event.repeat) confirm.click();
      return;
    }
    if(!["ArrowDown","ArrowUp"].includes(event.key)) return;
    event.preventDefault();
    const delta=event.key==="ArrowDown"?1:-1;
    const index=(selected+delta+row.children.length)%row.children.length;
    select(index);
    row.children[index].focus();
  };
  dialog.scrollTop=0;
  row.firstElementChild.focus({preventScroll:true});
}
function chooseReward(index){
  if(!run || !selectReward(run,index)) return;
  chirp(645,.13);saveRun();renderInventory();renderHud();
  if(run.state==="play") closeDialog();
  else showReward();
}
function returnHome(){
  closeDialog();
  clearInput();
  run=null;
  paused=false;
  showScreen("home");
}
function pauseRun(){
  if(!run || run.state!=="play" || screen!=="battle") return;
  paused=true;saveRun();
  const content=modal("一時停止","GAME PAUSED","pause");
  const m=run.record;
  const info=["使用容量 "+usedCapacity(run)+" / "+run.stats.capacity];
  if(m.attacks!==null) info.unshift("基本攻撃 "+num(m.attacks)+"回");
  if(profile.progress.blue && !unlocked(profile)[3]) info.push("ﾃﾞﾊﾞｯｸﾞﾁｬﾝの進捗 "+Math.min(100,Math.floor((m.wall+1e-8)/3))+"%");
  copy(content,info.join("　・　"));
  controls(content,["再開",()=>{paused=false;closeDialog();},"primary"],["保存してホーム",returnHome],["ダイブを終了",confirmEnd]);
}
function confirmEnd(){
  const content=modal("ダイブを終了しますか？","DISCONNECT","confirm");
  copy(content,"現在までに獲得したクレジットを精算します。");
  controls(content,["続行",pauseRun,"primary"],["終了して精算",()=>{
    run.state="abandoned";finishRun();
  }]);
}
function finishRun(){
  if(!run || run.settled) return;
  run.settled=true;
  const won=run.state==="win",reward=settle(run);
  profile.credits+=reward;
  profile.best=Math.max(profile.best,Math.floor(run.time+.01));
  updateProgress(run);
  profile.checkpoint=null;
  saveProfile();renderHud();
  const content=modal(won?"システム再起動完了":run.state==="abandoned"?"ダイブ終了":"接続が途切れました",won?"SYSTEM REBOOTED":"RUN SUMMARY","result");
  const grid=node("div",undefined,"result-grid");
  for(const [label,value] of [["生存時間",clock(run.time)],["撃破",num(run.kills)],["レベル",run.level],["獲得 CR","+"+num(reward)]]){
    const cell=node("div");cell.append(node("small",label),node("b",value));grid.append(cell);
  }
  content.append(grid);
  if(run.record.unlocked?.length) copy(content,"キャラクター解放　"+run.record.unlocked.join("・"));
  controls(content,["再ダイブ",startRun,"primary"],["ホーム",returnHome]);
  chirp(won?820:142,.27);
}
function useAbility(index){
  if(!run || paused || dialog.open || !useSkill(run,index)) return;
  renderHud();
}
function showItem(w){
  if(dialog.open || run.state!=="play") return;
  paused=true;
  const item=WEAPONS[w.id];
  const content=modal(item.name+" Ver."+w.level,"AUTO ITEM","pause");
  copy(content,item.passive?moduleDescription(w.id,w.level):item.desc);
  copy(content,"サイズ "+itemSize(w.id,w.level)+"　使用容量 "+usedCapacity(run)+" / "+run.stats.capacity);
  if(item.boxOnly) copy(content,"上位ボックス限定 ・ 更新なし");
  else if(ITEM_SIZES[w.id]) copy(content,"Ver.1〜Ver.6　"+ITEM_SIZES[w.id].join(" → "));
  const m=run.record;
  const info=["使用容量 "+usedCapacity(run)+" / "+run.stats.capacity];
  if(m.attacks!==null) info.unshift("基本攻撃 "+num(m.attacks)+"回");
  if(profile.progress.blue && !unlocked(profile)[3]) info.push("ﾃﾞﾊﾞｯｸﾞﾁｬﾝの進捗 "+Math.min(100,Math.floor((m.wall+1e-8)/3))+"%");
  copy(content,info.join("　・　"));
  controls(content,["再開",()=>{paused=false;closeDialog();},"primary"]);
}
function renderInventory(){
  const items=run.weapons.map(w=>{
    const item=button(WEAPONS[w.id].icon+" Ver."+w.level,()=>showItem(w),"item");
    item.title=WEAPONS[w.id].name+" Ver."+w.level;
    item.style.color=WEAPONS[w.id].color;return item;
  });
  const usage=node("span","容量 "+usedCapacity(run)+"/"+run.stats.capacity,"item memory-meter");
  items.unshift(usage);
  $("inventory").replaceChildren(...items);
  if($("skill-bar").children.length!==run.skills.length || [...$("skill-bar").children].some((el,i)=>el.dataset.id!==run.skills[i].id)){
    $("skill-bar").replaceChildren(...run.skills.map((skill,index)=>{
      const ability=button("",()=>useAbility(index),"ability");ability.dataset.id=skill.id;
      ability.title=SKILLS[skill.kind].name+" · "+SKILLS[skill.kind].desc;
      ability.setAttribute("aria-label",ability.title+" · "+(index+1));return ability;
    }));
  }
}
function renderHud(){
  const {stats,hero}=run;
  $("hp-bar").classList.toggle("danger",hero.hp/stats.hp<.28);
  const basic=run.basic,base=SYSTEMS[basic.id];
  const action=$("basic");
  action.textContent=base.icon+" "+base.name+" "+(basic.left>0?basic.left.toFixed(2)+"s":canRepeat()?"長押し連射":"基本攻撃");
  action.title=basic.id+" Ver."+basic.level+" ・ "+basicDetail(basic.id,basic.level);
  action.style.setProperty("--ready",100*Math.max(0,1-basic.left*basicModifiers(run).freq/base.period)+"%");
  action.setAttribute("aria-disabled",String(basic.left>0));
  $("run-mode").textContent=run.endless?"ENDLESS":"SURVIVAL";
  $("time").textContent=clock(run.time);
  $("hp-bar").value=clamp(hero.hp/stats.hp,0,1);
  $("hp-text").textContent=Math.ceil(hero.hp)+"/"+stats.hp;
  $("lv").textContent="LV "+run.level;
  const limit=levelCost(run.level);
  $("xp-bar").value=run.xp/limit;
  $("xp-text").textContent=Math.floor(run.xp)+"/"+limit;
  $("kills").textContent="✕ "+run.kills;
  $("coins").textContent="◈ "+num(run.coins);
  $("spawn-scale").textContent="×"+multiplier(run.time).toFixed(2);
  const boss=run.enemies.find(e=>ENEMIES[e.type].boss);
  $("boss-hud").hidden=!boss;
  if(boss){
    $("boss-name").textContent=ENEMIES[boss.type].name;
    $("boss-hp").value=boss.hp/boss.maxHp;
  }
  const message=run.noticeLeft>0 && run.notice;
  $("notice").hidden=!message;
  if(message){
    $("notice").firstElementChild.textContent=message.title;
    $("notice").lastElementChild.textContent=message.sub;
  }
  [...$("skill-bar").children].forEach((el,i)=>{
    const skill=run.skills[i];
    if(!skill) return;
    el.textContent=(i+1)+" "+SKILLS[skill.kind].icon+(skill.left>0?" "+Math.ceil(skill.left)+"s":"");
    el.disabled=skill.left>0;
  });
}
function resizeArena(){
  if(screen!=="battle" || !run) return;
  const {width,height}=field.getBoundingClientRect();
  if(width<1 || height<1) return;
  const scale=Math.max(1.25,height/370,width/710);
  canvas.width=Math.round(width/scale);canvas.height=Math.round(height/scale);
  run.viewW=canvas.width;run.viewH=canvas.height;
  paintBattle(canvas,run,reduced.matches);
}
const movement=()=>{
  const x=Number(pressed.has("KeyD"))-Number(pressed.has("KeyA"))+touch.x;
  const y=Number(pressed.has("KeyS"))-Number(pressed.has("KeyW"))+touch.y;
  return {x,y};
};
function animate(now){
  const elapsed=(now-lastFrame)/1000;
  lastFrame=now;
  if(screen==="home" && now-lastHud>55){
    paintCover($("cover"),reduced.matches?0:now/1000);lastHud=now;
  }
  if(run && screen==="battle"){
    if(!paused && !dialog.open && !document.hidden && run.state==="play"){
      accumulator+=Math.min(.10,elapsed);
      while(accumulator>=1/60 && run.state==="play"){
        stepRun(run,1/60,movement());
        if(attackInputs.size && run.state==="play") updateAimControls(1/60);
        if(inputPointer?.repeat && !inputPointer.dragged && run.state==="play" &&
           run.time-inputPointer.started>=.18 && run.basic.left<=0){
          attack(fieldTarget(inputPointer.x,inputPointer.y));
          inputPointer.fired=true;
        }
        accumulator-=1/60;
      }
      for(const event of run.events){
        if(event==="hurt") chirp(150,.12,"square",.025);
        if(event==="boss" || event==="rare") chirp(420,.19,"triangle");
        if(event==="boss-down" || event==="skill") chirp(660,.19);
      }
      run.events.length=0;
      if(run.state==="level" || run.state==="box"){
        saveRun();renderHud();showReward();
      }else if(run.state==="dead" || run.state==="win") finishRun();
      else if(run.time-lastCheckpoint>=8) saveRun();
    }
    paintBattle(canvas,run,reduced.matches);
    if(now-lastHud>90){renderHud();lastHud=now;}
  }
  requestAnimationFrame(animate);
}
$("launch").onclick=startRun;
function catalogFilters(container,labels,onSelect){
  const buttons=labels.map(label=>{
    const tab=button(label,()=>{
      for(const other of container.children) other.setAttribute("aria-pressed",String(other===tab));
      onSelect(label);
    });
    return tab;
  });
  container.replaceChildren(...buttons);
  buttons[0].click();
}
function catalogCard(id){
  const basic=SYSTEMS[id],enemy=ENEMIES[id];
  const item=basic || enemy || WEAPONS[id];
  const card=node("article");
  card.style.setProperty("--accent",item.color);
  const title=node("h3",item.name);
  if(enemy){
    const portrait=node("canvas");
    portrait.width=86;
    portrait.height=76;
    portrait.setAttribute("aria-hidden","true");
    drawEnemy(portrait.getContext("2d"),{type:id,x:43,y:48,r:enemy.r,id:0,face:1,age:0,hp:enemy.hp,maxHp:enemy.hp,hit:id==="ghost"},0);
    card.append(portrait,title,node("p",CODEX[id]));
  }else{
    title.prepend(node("span",item.icon));
    const meta=item.boxOnly?["上位ボックス限定","Ver.2"]:item.passive?["常時発動","Ver.1"]:[basic?id:"自動",decimal(item.period)+"秒"];
    if(item.mult) meta.push("攻撃力 ×"+decimal(item.mult));
    card.append(title,node("small",meta.join(" ・ ")),node("p",item.desc));
    if(item.boxOnly){
      card.append(node("p","サイズ "+itemSize(id,2)+" ・ 更新なし","size-steps"));
    }else if(!basic){
      if(item.passive) card.append(node("p","Ver.6　"+moduleDescription(id,6)));
      card.append(node("p","サイズ（Ver.1〜Ver.6）　"+ITEM_SIZES[id].join(" → "),"size-steps"));
    }
    if(basic){
      const drives=Object.keys(DRIVE_OS).filter(drive=>DRIVE_OS[drive].includes(id));
      card.append(node("p","対応ドライブ　"+drives.join(" / ")));
    }
  }
  return card;
}
function renderCollection(){
  const catalog=$("catalog");
  catalogFilters($("filters"),["基本武器とOS","アイテム一覧","図鑑"],label=>{
    catalog.replaceChildren();
    if(label==="基本武器とOS"){
      catalog.append(node("p","ハードウェア画面で、装着済みの先頭ドライブだけ起動OSを選べます。基本武器は専用枠に装備され、レベルアップ時の更新で最大Ver.6まで強化できます。","modal-copy"));
    }
    const groups=label==="アイテム一覧"?ITEM_GROUPS:label==="基本武器とOS"?{"基本武器":Object.keys(SYSTEMS)}:{
      "通常":Object.keys(ENEMIES).filter(id=>!ENEMIES[id].rare && !ENEMIES[id].boss),
      "レア":Object.keys(ENEMIES).filter(id=>ENEMIES[id].rare),
      "ボス":Object.keys(ENEMIES).filter(id=>ENEMIES[id].boss)
    };
    const sections=Object.entries(groups).map(([name,ids])=>{
      const section=node("section");
      section.dataset.group=name;
      const grid=node("div",undefined,"catalog-grid");
      grid.append(...ids.map(catalogCard));
      section.append(node("h2",name+"　"+ids.length+"種"),grid);
      return section;
    });
    if(sections.length>1){
      const filters=node("div",undefined,"subfilters");
      catalogFilters(filters,["すべて",...Object.keys(groups)],name=>{
        for(const section of sections) section.hidden=name!=="すべて" && section.dataset.group!==name;
      });
      catalog.append(filters);
    }
    catalog.append(...sections);
  });
}
$("open-collection").onclick=()=>{
  renderCollection();
  showScreen("collection");
  window.scrollTo(0,0);
};
$("collection-back").onclick=()=>showScreen("home");
$("part-search").oninput=renderParts;
$("part-order").onchange=renderParts;
const characterOrder=[0,1,5,7,9,8,6,2,4,3];
function renderCharacters(){
  const a=profile.progress,open=unlocked(profile),saved=profile.checkpoint;
  const best=a.proxy===null?"クリア時の記録なし":"最少 "+num(a.proxy)+"回";
  const active=saved&&!calculateBuild(profile.build).stats.endless&&saved.record?.attacks!=null?"　中断中 "+num(saved.record.attacks)+"回":"";
  const build=calculateBuild(profile.build);
  const weak=build.valid && weakerBuild(build.stats);
  const entries=[
    ["最初から使用できます。",1,1,"初期キャラクター"],
    ["1分以上生存したプレイを累計8回達成する。",a.byte,8],
    ["バグ系の敵を累計65,536体撃破する。",a.bugs,65536],
    a.blue?["1プレイ中に壁に向かって走り続ける。触れるだけでは進みません。",Math.floor(a.wall/3),100,"最高進捗 "+Math.floor(a.wall/3)+"%"]:["ﾌﾞﾙｽｸﾁｬﾝの解放後に条件を表示します。",0,1,"？？？"],
    ["ブルースクリーンを撃破する。",a.blue,1],
    ["基本攻撃16回以内で通常モードをクリアする。",open[5]?1:0,1,best+active],
    ["初期構成より弱いハードウェアで累計256体撃破する。",a.legacy,256,null,weak?"現在の構成は対象です":"現在の構成は対象外です"],
    ["通常モードを累計32回クリアする。",profile.clears,32],
    ["装備中のアイテムの合計サイズを128以上にする。",a.capacity,128,"最大 "+num(a.capacity)+" / 128"],
    ["「パケット集中」を累計64回生き延びる。クリアは不要。",a.packets,64]
  ];
  $("operator-count").textContent="解放済み "+open.filter(Boolean).length+" / 10";
  $("operators").replaceChildren(...characterOrder.map(i=>{
    const selected=i===profile.character,[condition,value,max,label,hint]=entries[i];
    const card=node("article",undefined,"operator");
    card.style.setProperty("--accent",operators.colors[i]);
    card.classList.toggle("chosen",selected);
    const portrait=node("canvas");portrait.width=120;portrait.height=108;
    portrait.setAttribute("aria-hidden","true");
    bitDraw(portrait.getContext("2d"),60,97,0,{scale:2,idleBounce:false},i);
    const title=node("h2",operators.names[i]);
    const meter=node("progress");meter.max=max;meter.value=value;
    meter.setAttribute("aria-label",operators.names[i]+"の解放進捗");
    const action=button(selected?"✓ 選択中":open[i]?"選択する":"未解放",()=>{
      if(!open[i]) return;
      profile.character=i;saveProfile();renderCharacters();
      $("character-"+i).focus({preventScroll:true});
    },selected?"primary":"secondary");
    action.id="character-"+i;action.disabled=!open[i];action.setAttribute("aria-pressed",String(selected));
    card.append(portrait,title,node("p",condition));
    if(hint) card.append(node("small",hint));
    card.append(node("b",label??num(value)+" / "+num(max)),meter,action);
    return card;
  }));
}
$("open-characters").onclick=()=>{renderCharacters();showScreen("characters");window.scrollTo(0,0);};
$("characters-back").onclick=()=>showScreen("home");
$("setup").onclick=()=>showScreen("workshop");
$("back").onclick=()=>showScreen("home");
$("brand").onclick=()=>showScreen("home");
$("open-guide").onclick=showGuide;
$("pause").onclick=pauseRun;
$("sound").onclick=()=>{profile.sound=!profile.sound;saveProfile();renderSound();chirp(448);};
$("difficulty").value=profile.difficulty;
$("difficulty").onchange=event=>{profile.difficulty=event.target.value;saveProfile();};
dialog.addEventListener("cancel",event=>{
  event.preventDefault();
  if(modalKind==="pause" || modalKind==="guide"){paused=false;closeDialog();}
  if(modalKind==="confirm") pauseRun();
});
document.addEventListener("keydown",event=>{
  if(event.metaKey || event.ctrlKey || event.altKey || screen!=="battle" || !run || dialog.open) return;
  if(event.code==="Escape"){
    event.preventDefault();if(!event.repeat) pauseRun();return;
  }
  if(run.state!=="play" || paused) return;
  if(["ArrowLeft","ArrowRight","Space"].includes(event.code)){
    event.preventDefault();
    if(!event.repeat){
      const direction=event.code==="Space"?0:event.code==="ArrowLeft"?-1:1;
      startAimControl(event.code,direction);
    }
    return;
  }
  if(/^Key[WASD]$/.test(event.code)){
    event.preventDefault();pressed.add(event.code);
  }
  if(/^Digit[1-6]$/.test(event.code) && !event.repeat) useAbility(Number(event.code.slice(-1))-1);
});
document.addEventListener("keyup",event=>{
  pressed.delete(event.code);
  attackInputs.delete(event.code);
});
function applyAimControl(direction){
  if(direction) setAim(run.hero,run.hero.angle+direction*Math.PI/60);
  else attack();
}
function startAimControl(key,direction){
  if(direction || canRepeat()) attackInputs.set(key,direction);
  applyAimControl(direction);
}
function updateAimControls(dt){
  let turn=0,fire=false;
  for(const direction of attackInputs.values()){
    if(direction===0) fire=true;
    else turn+=direction;
  }
  if(turn) setAim(run.hero,run.hero.angle+Math.sign(turn)*Math.PI*dt);
  if(fire && run.basic.left<=0 && canRepeat()) attack();
}
function attack(target){
  if(paused || dialog.open || screen!=="battle" || !basicAttack(run,target)) return;
  chirp(340,.07);
  renderHud();
}
for(const [id,direction] of [["fire-left",-1],["basic",0],["fire-right",1]]){
  const control=$(id);
  control.addEventListener("pointerdown",event=>{
    if(event.button!==0 || paused || dialog.open || run?.state!=="play") return;
    control.setPointerCapture(event.pointerId);
    startAimControl(event.pointerId,direction);
  });
  for(const type of ["pointerup","pointercancel","lostpointercapture"]){
    control.addEventListener(type,event=>attackInputs.delete(event.pointerId));
  }
  control.addEventListener("keydown",event=>{
    if(event.key==="Enter" && event.repeat) event.preventDefault();
  });
  control.onclick=event=>{
    if(event.detail===0 && run?.state==="play" && !paused && !dialog.open) applyAimControl(direction);
  };
}
function fieldTarget(x,y){
  const rect=canvas.getBoundingClientRect(),p=run.hero;
  const centerX=Math.round(clamp(p.x,-WORLD.w/2+canvas.width*.24,WORLD.w/2-canvas.width*.24));
  const centerY=Math.round(clamp(p.y,-WORLD.h/2+canvas.height*.24,WORLD.h/2-canvas.height*.24));
  return {x:centerX+canvas.width*(x-rect.left)/rect.width-Math.floor(canvas.width/2),
          y:centerY+canvas.height*(y-rect.top)/rect.height-Math.floor(canvas.height/2)};
}
function releasePointer(event){
  const primary=inputPointer?.id===event.pointerId;
  const pointer=primary?inputPointer:extraTouches.get(event.pointerId);
  if(!pointer) return;
  if(primary){
    inputPointer=null;touch.x=0;touch.y=0;
    $("stick").classList.remove("active");
  }else extraTouches.delete(event.pointerId);
  if(event.type!=="pointerup" || pointer.dragged || pointer.fired ||
     paused || dialog.open || run?.state!=="play" ||
     Math.hypot(event.clientX-pointer.x,event.clientY-pointer.y)>8) return;
  const target=fieldTarget(event.clientX,event.clientY);
  if(event.pointerType==="touch"){
    if(distance(run.hero,target)>1) setAim(run.hero,aim(run.hero,target));
  }else attack(target);
}
field.addEventListener("pointerdown",event=>{
  if(!run || paused || run.state!=="play" || dialog.open || event.button!==0) return;
  const pointer={id:event.pointerId,x:event.clientX,y:event.clientY,started:run.time,
    repeat:event.pointerType==="mouse" && canRepeat()};
  if(inputPointer){
    if(event.pointerType==="touch"){
      extraTouches.set(event.pointerId,pointer);
      field.setPointerCapture(event.pointerId);
    }
    return;
  }
  const box=field.getBoundingClientRect();
  inputPointer=pointer;
  field.setPointerCapture(event.pointerId);
  $("stick").style.left=event.clientX-box.left+"px";$("stick").style.top=event.clientY-box.top+"px";
  $("stick").firstElementChild.style.transform="translate(-50%,-50%)";
  $("stick").classList.add("active");
});
field.addEventListener("pointermove",event=>{
  const pointer=inputPointer?.id===event.pointerId?inputPointer:extraTouches.get(event.pointerId);
  if(!pointer) return;
  const dx=event.clientX-pointer.x,dy=event.clientY-pointer.y;
  const len=Math.hypot(dx,dy),divisor=Math.max(42,len);
  if(len>8) pointer.dragged=true;
  if(pointer!==inputPointer || !pointer.dragged) return;
  touch.x=len>5?dx/divisor:0;touch.y=len>5?dy/divisor:0;
  $("stick").firstElementChild.style.transform=`translate(calc(-50% + ${touch.x*26}px), calc(-50% + ${touch.y*26}px))`;
});
for(const type of ["selectstart","contextmenu","dragstart"]){
  $("battle").addEventListener(type,event=>event.preventDefault());
}
for(const type of ["pointerup","pointercancel","lostpointercapture"]) field.addEventListener(type,releasePointer);
window.addEventListener("blur",()=>{clearInput();if(screen==="battle" && !dialog.open) pauseRun();});
document.addEventListener("visibilitychange",()=>{if(document.hidden){clearInput();if(screen==="battle" && !dialog.open) pauseRun();}});
window.addEventListener("pagehide",saveRun);
new ResizeObserver(resizeArena).observe(field);
BitSave.start().then(serialized=>{
  profile=loadProfile(serialized);
  $("difficulty").value=profile.difficulty;
  renderSound();showScreen("home");
  lastFrame=performance.now();
  requestAnimationFrame(animate);
});
