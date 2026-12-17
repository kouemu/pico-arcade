"use strict";

const STARTER = {os:["restrictedRTOS"],board:"スマホ用",cpu:["inter 8008"],ram:["D0"],drive:["CD-ROM"],pcie:[]};
const CATEGORIES = {board:"マザーボード",cpu:"CPU",ram:"メモリ",drive:"ドライブ",pcie:"PCIe"};
const PARTS = Object.fromEntries(Object.keys(CATEGORIES).map(key=>[key,[]]));
function part(type,id,cost,stats={}){
  PARTS[type].push({type,id,cost,...stats});
}

const cpuNames=["自作キット（1b）","自作キット（2b）","DT4","inter 8008","inter 8080","S80","hack-16","inter8086","RP2040","EPS32","inter Pentium","AMR","inter core","AMR 64","A0","inter core ultra","M0","inter Xeon","SP2-EE","兆","山岳"];
const cpuCosts=[30,42,64,85,115,143,162,205,94,109,310,390,640,720,805,1270,1020,1840,2660,5980,9600];
cpuNames.forEach((id,i)=>part("cpu",id,cpuCosts[i],{
  atk:[2,3,5,8,9,10,11,12,11,12,14,15,17,18,19,21,20,23,25,29,33][i],
  def:[1,2,2,3,3,4,4,4,4,5,5,6,6,6,7,7,7,8,9,10,11][i],
  hp:[30,40,54,75,79,81,84,88,80,82,91,92,97,99,100,106,104,114,122,135,155][i],
  speed:[73,79,91,103,105,108,108,110,116,114,113,118,120,121,124,125,130,116,118,119,122][i]
}));
const memory = [
  ["S",1.33,[22,33,49,68,91],n=>n],
  ["D",1,[38,48,66,91,132],n=>n+2],
  ["SD",1.12,[52,74,115,169,240],n=>(n+1)*2],
  ["DDR",1.23,[77,102,147,218,315],n=>n+3]
];
for(const [family,freq,costs,units] of memory) costs.forEach((cost,i)=>part("ram",family+i,cost,{freq:freq+i*.025,capacity:units(i)*4}));
part("drive","CD-ROM",32,{hp:25,speed:8,crit:8,block:15});
const drives=[
  ["フラッシュ",["8GB","16GB","32GB","64GB","128GB"],[31,38,48,62,85],8,12,15,10],
  ["SDカード",["16GB","32GB","64GB","128GB","256GB"],[47,58,74,97,135],17,14,12,19],
  ["HDD",["256GB","512GB","1TB","2TB","4TB"],[85,106,140,195,280],40,5,9,29],
  ["SSD",["512GB","1TB","2TB"],[164,245,380],27,22,19,22]
];
for(const [family,capacities,costs,hp,speed,crit,block] of drives) capacities.forEach((capacity,i)=>{
  part("drive",family+" "+capacity,costs[i],{hp:hp+4*i,speed:speed+2*i,crit:crit+5*i,block:block+6*i});
});

const boards=[
  ["ブラッドボード",35,0,1,1,1,24,.83,.93,.86,.88],
  ["実装基板",69,1,1,1,1,28,.94,.98,.93,.92],
  ["スマホ用",100,1,1,1,1,35,1,1,1,1],
  ["ノートPC用",177,2,1,2,1,38,1.03,.96,1.06,.95],
  ["マイクロAXT",250,2,1,2,2,42,1.04,1.01,1.05,1.05],
  ["ミニAXT",225,1,1,2,2,46,1.07,1.05,1.03,1.1],
  ["AXT",405,3,1,3,2,45,1.08,1.03,1.05,1.1],
  ["逸般の誤家庭用",780,4,2,3,3,49,1.09,1.04,1.08,1.13],
  ["サーバー用",1280,3,2,4,4,48,1.15,1.03,1.07,1.1],
  ["ストレージサーバー用",1660,3,2,4,6,56,1.1,1.04,1.19,1.08],
  ["AIサーバー用",2650,6,2,4,4,55,1.19,1.07,1.12,1.21]
];
for(const [id,cost,pcie,cpu,ram,drive,range,cpuScale,ramScale,driveScale,pcieScale] of boards){
  part("board",id,cost,{limits:{pcie,cpu,ram,drive},range,cpuScale,ramScale,driveScale,pcieScale});
}

for(const [brand,price,trait] of [["BeForce",160,"render"],["Nadeon",146,"render"],["RPクラスター",105,"render"]]){
  for(let i=1;i<=5;i++) part("pcie",brand+" "+100*i,Math.round(price*i**1.65),{
    trait,atk:i*(brand==="BeForce"?1.35:1.05),critDamage:i*(brand==="Nadeon"?.13:.085),freq:brand==="RPクラスター"?.055*i:0
  });
}
for(const [i,id] of ["Wi-Fi","BT","GNSS","LoRa","5G","N0","C0"].entries()){
  part("pcie",id,[68,42,120,91,225,290,370][i],{trait:"radio",range:[13,9,25,21,29,33,38][i],skill:"magnet",cooldown:[40,44,35,36,32,30,28][i]});
}
for(const [i,id] of ["RU12","RU22","アンリアルテック","圧電サウンダー"].entries()){
  part("pcie",id,[78,141,310,34][i],{trait:"audio",critDamage:[.08,.16,.24,.02][i],skill:"shock",cooldown:[35,31,26,42][i]});
}
for(const [i,id] of ["USBスロット2.0","USBスロット3.0","有線LAN","VGA","HDMI","inazumabolt"].entries()){
  part("pcie",id,[35,58,77,66,105,200][i],{trait:"port",hp:[4,8,12,9,12,15][i],block:[5,7,12,6,9,13][i],skill:"shield",cooldown:[43,38,38,37,33,28][i]});
}
part("pcie","電源ポート",135,{trait:"power",endless:true});
part("pcie","Wi-Fi 7",448,{trait:"radio",range:44,skill:"magnet",cooldown:25});
part("pcie","TOSLINKブリッジ",196,{trait:"audio",critDamage:.18,skill:"shock",cooldown:30});
part("pcie","SFP+リンク",360,{trait:"port",hp:17,block:17,skill:"shield",cooldown:26});
// Families trade off throughput, durability and mobility across six generations.
const processorFamilies=[
  // name, base cost, attack, defense, HP, speed
  ["Zeta Z",98,8,3,73,109],["Pico RV",120,10,3,74,115],
  ["AMR Swift",185,11,3,76,123],["inter Atomix",160,10,4,84,112],
  ["RISC Nova",315,13,5,88,118],["Kite DSP",280,15,3,78,116],
  ["inter Cobalt",420,14,6,97,114],["NexZen",510,17,5,93,117],
  ["AMR Glacier",680,14,7,111,109],["inter Vector",920,19,6,100,119],
  ["Orion EP",1450,20,8,122,108],["星雲 SX",2200,23,8,118,112]
];
for(const [name,cost,atk,def,hp,speed] of processorFamilies){
  for(let i=0;i<6;i++){
    part("cpu",name+(i+1)+"00",Math.round(cost*1.42**i),{
      atk:atk+Math.round(i*1.55),def:def+Math.floor(i/2),hp:hp+5*i,speed:speed+2*i
    });
  }
}

const ramFamilies=[
  ["SRAM",1.44,4,2,76],["PSRAM",1.03,9,4,41],
  ["LPDDR",1.22,11,3,89],["GDDR",1.36,8,3,145],
  ["ECC",1.10,16,5,126],["RDIMM",1.06,20,6,175],
  ["SO-DIMM",1.16,10,4,64],["HBM",1.32,16,4,350],
  ["MRAM",1.28,9,3,104],["eDRAM",1.18,12,4,96]
];
for(const [name,freq,capacity,step,cost] of ramFamilies){
  for(let i=0;i<6;i++){
    part("ram",name+"-"+(i+1),Math.round(cost*1.36**i),{
      freq:freq+.02*i,capacity:capacity+step*i
    });
  }
}

// Keep the media name first so every variant shares its family's boot OS list.
const storageLines=[
  ["フラッシュ","Nano",40,9,15,14,8],["フラッシュ","Secure",65,13,10,9,23],
  ["フラッシュ","Turbo",90,8,17,19,9],["SDカード","micro",49,16,15,13,16],
  ["SDカード","UHS",78,19,18,19,13],["SDカード","耐久",110,25,11,11,25],
  ["HDD","Eco",90,43,5,8,24],["HDD","NAS",156,49,4,9,31],
  ["HDD","SAS",210,40,10,15,25],["SSD","SATA",126,26,21,13,18],
  ["SSD","NVMe",230,25,26,19,15],["SSD","Pro",340,34,24,16,24]
];
for(const [family,line,cost,hp,speed,crit,block] of storageLines){
  const sizes=family==="HDD" || family==="SSD"?["512GB","1TB","2TB","4TB","8TB"]:["32GB","64GB","128GB","256GB","512GB"];
  sizes.forEach((size,i)=>part("drive",family+" "+line+" "+size,Math.round(cost*1.51**i),{
    hp:hp+4*i,speed:speed+2*i,crit:crit+4*i,block:block+5*i
  }));
}

const boardLines=[
  // name, cost, PCIe, CPU, RAM, drives, range, CPU/RAM/drive/PCIe factors
  ["Palm",95,1,1,1,1,39,.96,1.04,.96,1],
  ["Mini-ITX",195,1,1,2,2,40,1.06,1,1.03,1],
  ["Portable",175,2,1,2,1,41,1,1.07,.98,1.03],
  ["Router",255,3,1,1,2,51,.98,1,1,1.12],
  ["Studio",410,3,1,2,3,44,1.03,1.04,1.06,1.11],
  ["OC-Lab",565,2,1,3,2,40,1.15,1.08,1,.99],
  ["Edge",730,2,2,2,2,46,1.05,1.06,1.03,1.05],
  ["Vault",955,2,1,3,5,52,1,1.04,1.15,1],
  ["Compute",1580,4,2,4,3,47,1.17,1.05,1.05,1.09],
  ["Render",2070,6,2,3,3,44,1.09,1.06,1.07,1.19]
];
for(const [name,cost,pcie,cpu,ram,drive,range,processor,memory,storage,card] of boardLines){
  for(const [edition,price,boost,extra] of [["Lite",1,0,0],["Plus",1.35,.025,3],["Max",1.86,.05,6]]){
    part("board",name+" "+edition,Math.round(cost*price),{
      limits:{pcie,cpu,ram,drive},range:range+extra,
      cpuScale:processor+boost,ramScale:memory+boost,driveScale:storage+boost,pcieScale:card+boost
    });
  }
}

const expansionLines=[
  // name, base cost, passive bonuses per tier, optional active skill and base cooldown
  ["BeForce MX",92,{atk:1.12,freq:.021}],
  ["Nadeon Prism",145,{atk:.77,critDamage:.115}],
  ["Vega Matrix",165,{atk:1.26,crit:2}],
  ["RP Array",110,{freq:.045,critDamage:.04}],
  ["Tensor Core",225,{atk:1.15,critDamage:.085}],
  ["FPGA",133,{freq:.035,def:.65}],
  ["RAID",85,{hp:5,block:3}],
  ["TPM",66,{def:.7,block:2}],
  ["NIC Flow",96,{speed:2,range:4}],
  ["GigaWave",72,{range:6},"magnet",43],
  ["Mesh Link",98,{range:4,crit:2},"magnet",39],
  ["StarNav",135,{range:5,speed:1},"magnet",38],
  ["Echo DSP",115,{critDamage:.05},"shock",40],
  ["Pulse DAC",89,{crit:2.5},"shock",42],
  ["Bass Boost",160,{atk:.6},"shock",39],
  ["Optic Link",103,{hp:3,block:1.5},"shield",45],
  ["USB-C Hub",72,{hp:4},"shield",48],
  ["Power Guard",145,{def:.55,block:1.5},"shield",43]
];
for(const [line,cost,bonuses,skill,period] of expansionLines){
  for(let tier=1;tier<=5;tier++){
    const stats={};
    for(const [key,value] of Object.entries(bonuses)) stats[key]=Number((value*tier).toFixed(3));
    if(skill){
      stats.skill=skill;
      stats.cooldown=period-tier*3;
    }
    part("pcie",line+" "+tier*100,Math.round(cost*tier**1.46),stats);
  }
}

const PART_INDEX = Object.fromEntries(Object.entries(PARTS).map(([type,list])=>[type,new Map(list.map(item=>[item.id,item]))]));

const STAT_NAMES={atk:"攻撃力",freq:"攻撃頻度倍率",critDamage:"クリティカル倍率",crit:"クリティカル率",def:"防御力",block:"防御率",speed:"速度",hp:"HP",range:"回収範囲"};
const STAT_KEYS=Object.keys(STAT_NAMES);
const HARDWARE_KEYS=["cpu","ram","drive","pcie"];
function calculateBuild(build){
  const board=PART_INDEX.board.get(build.board) || PART_INDEX.board.get(STARTER.board);
  const stats={atk:0,freq:0,critDamage:1.65,crit:0,def:0,block:0,speed:0,hp:0,range:board.range,capacity:0,skills:[],endless:false};
  const fitted={};
  for(const type of HARDWARE_KEYS){
    const items=(build[type] || []).slice(0,board.limits[type]).map(id=>PART_INDEX[type].get(id));
    fitted[type]=items;
    const enabled=items.filter(Boolean);
    const scale=board[type+"Scale"];
    const divisor=Math.max(1,enabled.length);
    for(const item of enabled){
      for(const key of STAT_KEYS){
        if(!item[key]) continue;
        let weight=scale;
        if(type==="cpu" && ["speed","atk","hp","def"].includes(key) || type==="drive" && key==="speed" || type==="ram" && key==="freq"){
          weight*=type==="cpu" && key!=="speed"?(1+.38*(divisor-1))/divisor:1/divisor;
        }
        // Shared controllers limit the benefit of stacking identical drive and GPU stats.
        if(type==="drive" && key!=="speed") weight*=(1+.5*(divisor-1))/divisor;
        if(type==="pcie" && ["atk","critDamage","freq"].includes(key)){
          const cards=enabled.filter(card=>card[key]).length;
          weight*=(1+.55*(cards-1))/cards;
        }
        stats[key]+=item[key]*weight;
      }
      if(type==="ram") stats.capacity+=item.capacity;
      if(item.skill) stats.skills.push({id:item.id,kind:item.skill,cooldown:item.cooldown/scale});
      if(item.endless) stats.endless=true;
    }
  }
  stats.hp=Math.floor(stats.hp);
  const valid=STAT_KEYS.every(key=>stats[key]>0);
  return {stats,board,fitted,valid};
}
function buildUsage(build){
  const {board}=calculateBuild(build);
  const usage={board:{[board.id]:1}};
  for(const type of HARDWARE_KEYS){
    usage[type]={};
    for(const id of (build[type] || []).slice(0,board.limits[type])){
      if(PART_INDEX[type].has(id)) usage[type][id]=(usage[type][id]||0)+1;
    }
  }
  return usage;
}
function describePart(item){
  if(item.type==="board"){
    const s=item.limits;
    return `CPU ${s.cpu}  ·  RAM ${s.ram}  ·  DRIVE ${s.drive}  ·  PCIe ${s.pcie}  /  回収 ${item.range}\n部品倍率  CPU ×${item.cpuScale.toFixed(2)} / RAM ×${item.ramScale.toFixed(2)} / DRIVE ×${item.driveScale.toFixed(2)} / PCIe ×${item.pcieScale.toFixed(2)}`;
  }
  return [
    ...(item.type==="drive"?[systemsFor(item.id).join(" / ")]:[]),
    ...STAT_KEYS.filter(key=>item[key]).map(key=>`${STAT_NAMES[key]} ${["freq","critDamage"].includes(key)?item[key].toFixed(2):decimal(item[key])}${["crit","block"].includes(key)?"%":""}`),
    ...(item.capacity===undefined?[]:[`容量 ${item.capacity}`]),
    ...(item.endless?["エンドレスモード"]:[]),
    ...(item.skill?[`${SKILLS[item.skill].name} / ${decimal(item.cooldown)}秒`]:[])
  ].join("  ·  ");
}

const SKILLS = {
  magnet:{name:"スキャンパルス",icon:"◉",desc:"周辺の経験値・ドロップを回収"},
  shock:{name:"ビットクラッシュ",icon:"ϟ",desc:"周囲の敵に範囲攻撃"},
  shield:{name:"リンクシールド",icon:"◇",desc:"短時間ダメージを無効化"}
};
const WEAPONS = {
  pulse:{name:"パルス弾",icon:"◆",color:"#65f9de",period:.72,mult:1.43,desc:"近くの敵に高速のパケットを発射"},
  arc:{name:"アーク回線",icon:"ϟ",color:"#a395ff",period:1.13,mult:1.72,desc:"近くの敵へ連鎖する電撃"},
  firewall:{name:"ファイアウォール",icon:"⬡",color:"#ff896d",period:1.80,mult:1.52,desc:"プレイヤーの周囲を範囲攻撃"},
  disk:{name:"ディスクブレード",icon:"◉",color:"#ff96ca",period:1.10,mult:1.54,desc:"当たった敵を貫通する回転ディスク"},
  proxy:{name:"プロキシドローン",icon:"✦",color:"#f8d77d",period:.82,mult:.95,desc:"周回しながらプレイヤーを援護"},
  beam:{name:"レイトレース",icon:"➜",color:"#78aaff",period:2.75,mult:2.65,desc:"長い直線に沿って敵を貫く"},
  cache:{name:"リカバリーキャッシュ",icon:"✚",color:"#90fda3",period:6,mult:0,desc:"一定間隔でHPを回復する補助アイテム"},
  collector:{name:"データコレクター",icon:"◎",color:"#9ed4ff",period:5,mult:0,desc:"一定間隔で経験値と戦利品を引き寄せる"}
};

const ENEMIES = {
  green:{name:"グリーンバグ",hp:11,atk:7,speed:30,r:10,xp:2,color:"#78ed82"},
  yellow:{name:"イエローバグ",hp:30,atk:9,speed:31,r:11,xp:4,color:"#f4ce64",freq:1,range:146},
  red:{name:"レッドバグ",hp:35,atk:14,speed:52,r:11,xp:5,color:"#ff6e78",freq:1},
  slime:{name:"トロイスライム",hp:17,atk:5,speed:36,r:16,xp:1,color:"#aa83ff"},
  gallium:{name:"ガリウム",hp:43,atk:12,speed:74,r:15,xp:5,color:"#99b5d1"},
  ghost:{name:"404Not Found",hp:35,atk:10,speed:44,r:12,xp:5,color:"#b8e4ff"},
  silver:{name:"シルバーバグ",hp:92,atk:9,speed:96,r:12,xp:48,color:"#dbedf7",rare:true},
  gold:{name:"ゴールドバグ",hp:92,atk:9,speed:96,r:12,xp:3,color:"#ffcd56",rare:true},
  rainbow:{name:"レインボーバグ",hp:92,atk:9,speed:96,r:12,xp:3,color:"#ff9ada",rare:true},
  nyan:{name:"Nyan Cat",hp:87,atk:5,speed:172,r:14,xp:12,color:"#ffb1db"},
  sun:{name:"SUN",hp:663,atk:10,speed:20,r:30,xp:44,color:"#ffd077",boss:true,freq:1},
  chrome:{name:"クロームちゃん",hp:1222,atk:11,speed:34,r:24,xp:56,color:"#79c2ff",boss:true,freq:1},
  nullpo:{name:"ぬるぽ",hp:1950,atk:15,speed:35,r:22,xp:70,color:"#ecf8ec",boss:true,freq:1},
  blue:{name:"ブルースクリーン",hp:2535,atk:12,speed:25,r:30,xp:82,color:"#788dff",boss:true,freq:1}
};
const CODEX={
  green:"最もよく出現するクモ型。集団で追いかけてくる。",
  yellow:"射程内で足を止めて射撃。射程外に出ると追跡に戻る。",
  red:"近づくと爆発の予兆が出る。赤い円から離れよう。",
  slime:"攻撃を受けるたびに、半分の大きさの2体に分裂する。最小サイズは攻撃で消滅。",
  gallium:"金属の装甲と発光回路を持つ、高速の恐竜型。",
  ghost:"通常の追跡型。画面上では時折うっすら輪郭が見える。",
  silver:"出現の抽選に当選すると、レア3種から等確率で出現。大量の経験値を落とす。",
  gold:"高速のレア種。倒すと大量のクレジットを落とす。",
  rainbow:"高速のレア種。倒すと上位アイテムボックスを落とす。",
  nyan:"虹の軌跡を引きながら、フィールドを横切って飛ぶ。",
  sun:"放射状の弾を重ね、狙い撃ちを混ぜる。隙間に移動して回避。",
  chrome:"予兆線に沿って転がるほか、着地点に円が出るヒップドロップを使う。",
  nullpo:"接近ダッシュの後に「ｶﾞｯ」と強いパンチを繰り出し、後退する。",
  blue:"弾を撃ちながら、画面の端からノイズで視界を徐々に狭める。"
};
const BOSS_SCHEDULE=[{t:180,id:"sun"},{t:390,id:"chrome"},{t:600,id:"nullpo"},{t:780,id:"blue"}];
const RUN_DURATION=900;

function multiplier(time){
  return 1+1.04*(Math.max(0,time)/RUN_DURATION)**1.45;
}
function criticalMultiplier(base,rate){
  return base+Math.max(0,rate-100)/100;
}
function blockAmount(base,rate){
  return base+Math.max(0,rate-100)/10;
}

function decimal(value){
  return Number.isInteger(value)?String(value):value.toFixed(2);
}
// Compare the initial build only. Level-up bonuses never affect eligibility.
function weakerBuild(stats){
  const base=calculateBuild(STARTER).stats;
  const keys=[...STAT_KEYS,"capacity"];
  return !stats.skills.length && keys.every(k=>stats[k]<=base[k]+1e-8) &&
    keys.some(k=>stats[k]<base[k]-1e-8);
}
