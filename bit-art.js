"use strict";

const CHIP_COLORS={
  x:"#141321",d:"#232335",m:"#39394e",l:"#66657f",k:"#303040",
  W:"#ffffff",w:"#fff5e6",s:"#c9c4d2",f:"#ffe3cd",p:"#d69c91",r:"#ec8f94",
  e:"#1d263c",g:"#41607b",u:"#64bfc3",t:"#a2fff1"
};
const BIT_HEAD=[
  ".........xxxxxx.........",
  "......xxxlmxxmlxxx......",
  "....xxllmddxxddmllxx....",
  "...xlmdxlmmxxmmlxdmlx...",
  "..xmxxlmddxllxddmlxxmx..",
  ".xlmdxmmmxdxxdxmmmxdmlx.",
  ".xmdxxmmxdwwkkdxmmxxdmx.",
  "xmlxwwwswwwwkkkkmkkkxlmx",
  "xmxwwwswwwwwkkkkkmkkkxmx",
  "xxwwWWwwWWwwkkllkkllkkxx",
  ".xwWwwwwwwwwkkkkkkkklkx.",
  ".xwwwswwwswwkkkkkkdkkkx.",
  ".xwwswwwspwwkkkdkkkdkkx.",
  ".xwwswwsfffskdpffkkdkkx.",
  ".xwwswxxxxxwfxxxxxkdkkx.",
  ".xwswpfWexffffxeWfpkdkx.",
  ".xwswffegxffffxgeffkdkx.",
  ".xwswfftugffffgutffkdkx.",
  ".xwssrrffffffffffrrkdkx.",
  ".xssgtpffffrrffffptgddx.",
  "..xxtxxppffffffppxxtxx..",
  "...xg..xxxxxxxxxx..gx..."
];
const BIT_LEFT=[
  ".......xxxxxx...........",
  ".....xxlmxxmlxxx........",
  "...xxlmddxxddmllxxx.....",
  "..xlmxlmmxxmmlxdmmlx....",
  ".xmlxlmddxllxddmlxdmx...",
  ".xmdxmmxdxxdxmmmxldmlx..",
  "xlmxxmxdwkkkdxmxxmdmmx..",
  "xmxwwwswwkkkkkkkkmmkmmx.",
  "xxwwwswwwkkkkkkkkkkkmkx.",
  "xwWWwwWWwkkllkkllkkkkmx.",
  "xwwwwwwwwkkkkkkkkllkkkx.",
  "xwwwswwswkkkdkkkkkkkkkx.",
  "xwwswwspwkkkdkdkkkkkmkx.",
  "xwswwsffskkffpkdkkkkdkx.",
  "xwsxxxffxxxxxdkkdkkkdkx.",
  "xwsWexffWexffdkkdkkkdkx.",
  "xwsegxffegxffdkkdkkkdkx.",
  "xwstugfftugffdkkdkkkdkx.",
  "xsprrffffffrrpgkkdkkkdx.",
  ".xpffrrfffffptxdkdkkdx..",
  "..xxpfffffppxtxxdkddx...",
  "....xxxxxxx..g..xxxx...."
];
const BIT_RIGHT=[
  "...........xxxxxx.......",
  "........xxxlmxxmlxx.....",
  ".....xxxllmddxxddmlxx...",
  "....xlmmdxlmmxxmmlxmlx..",
  "...xmdxlmddxllxddmlxlmx.",
  "..xlmdlxmmmxdxxdxmmxdmx.",
  "..xmmdmxxmxdwwwkdxmxxmlx",
  ".xmmwwwwwwwwwwwkkkmkkxmx",
  ".xwswwwwwwwwwwwkkkkkkkxx",
  ".xwwwWWwwwWWwwwkkllkllkx",
  ".xwwWwwwwwwwwwwkkkkkkkkx",
  ".xwwwwwwwwwswwskkkdkkkkx",
  ".xwswwwswwswwwwkdkdkdkkx",
  ".xwswwwswspffswkffpkkdkx",
  ".xwswwwswwsxxxxxffxxxdkx",
  ".xwswwwswwsffWexffWexdkx",
  ".xwswwwswwsffegxffegxdkx",
  ".xwswwwswwsfftugfftugdkx",
  ".xsswwwswwgprrffffffrppx",
  "..xsswwswxtpfffffrrffpx.",
  "...xsswsxxtxppfffffpxx..",
  "....xxxx..g..xxxxxxx...."
];
const BIT_TURN=[
  "......xxxxxxxxxxxxx.....",
  ".....xlmmdxxlmdxmmmx....",
  "....xlmmdxmdttdxdlmx....",
  "....xmmmdxmxlxmmxdmxx...",
  ".....xdmdxmdxmdxdxmlxx..",
  "....xxldxmmddmmdxxsxffx.",
  "...xmxssxllxmlmmlx.xxx..",
  "..xmdxffxmddmdmdmx......",
  "..xmlxxxxlxlxllxlmx.....",
  ".xmddmmddmmddmddmmx.....",
  "xmddmxmmddxmmxddmdmx....",
  "xlxlmxlxmlmllmxlxllx....",
  ".xxxdxxxxxxxxxxxxdx....."
];
const BIT_BODY=[
  ".....xxxxxxxxxxxxxx.....",
  "....xlmdxlmddmlxdmlx....",
  "...xmmmdxmdttdmxdmmmx...",
  "...xlddxmmlxxlmmxddlx...",
  "...xmdxxmmxddxmmxxdmx...",
  "..xdmxmmddmddmddmmxmdx..",
  "..xsxxlmmxmmmmxmmlxxsx..",
  "..xfxxdmdmddddmdmdxxfx..",
  "...xxmlxllxllxllxlmxx...",
  "...xmmddmddmmddmddmmx...",
  "..xmddmmddxmmxddmmddmx..",
  ".xldxllxmlmllmlmxllxdlx.",
  "..xxxdxxxxxxxxxxxxdxxx.."
];
const BIT_SHOE=[".xmdx",".xdmx",".xdxx","xllmx","xxxxx"];
const BUG_MASK=[
  "...xx.....xx...", "..xclx...xlcx..","..xxccx.xccxx..",".xcxxcccccxxcx.",
  "xctxcclllccxtcx","..xclcclcclcx..","..xccxxcxxccx..",".xcxcccccxcxc.",
  "xc.xccccccx.cx","..xcxxxxx.cx..",".xcxx....xxcx.","xx.........xx."
];
const REX=[
  ".......xxxx..xxxx.....","......xclllxxllcxx....",".......xxcxxclcccxx...",
  "..........xcllxccccx..","..........xccxtcccccx.","...........xxcxxxcccxx",
  "............xcxlxxx...","...........xclcx......","...x....xxxclccx......",
  "..xcx..xclcclclx......",".xcclxxcclttcccx......","xxcccccclccccccx......",
  "..xxlclccccccxx.......","....xxcccxcx..........","......xcx.xcx.........",
  "......xcx..xcx........",".....xxxx...xxx......."
];
const CAT=[
  "......x...x.....","......xcxcx.....",".....xcccccx....",".....xcxckcx....",
  "....xxccfccxx...", "...xccclllccx...", "..xcxlcclclx....",
  "xxcccllclcxx....", ".xcccccccxx.....", "..xxcccxx.......","....xxx........."
];
const PALETTES={
  bug:{x:"#131b2b",c:"#8bf093",l:"#cbffc3",t:"#56b7a4"},
  dino:{x:"#101b2d",c:"#8ea9c1",l:"#c7e5eb",t:"#f488ac"},
  cat:{x:"#2d183c",c:"#ffe5d9",l:"#fd9cc7",k:"#473257",f:"#be91de"}
};
function paint(ctx,x,y,w,h,color){
  ctx.fillStyle=color;ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
}
function pixelSprite(rows,palette){
  const sprite=document.createElement("canvas");
  sprite.width=Math.max(...rows.map(row=>row.length));sprite.height=rows.length;
  const ctx=sprite.getContext("2d");
  rows.forEach((row,y)=>[...row].forEach((value,x)=>{
    if(palette[value]) paint(ctx,x,y,1,1,palette[value]);
  }));
  return sprite;
}
const spriteBank=new Map();
function getSprite(id){
  if(spriteBank.has(id)) return spriteBank.get(id);
  let sprite;
  if(id==="gallium") sprite=pixelSprite(REX,PALETTES.dino);
  else if(id==="nyan") sprite=pixelSprite(CAT,PALETTES.cat);
  else{
    const rainbow=["#ffa0da","#ffb36e","#e4ef80","#99efad","#81dbff","#b2a0ff"];
    const color=id.startsWith("rainbow-")?rainbow[Number(id.slice(-1))]:ENEMIES[id]?.color || PALETTES.bug.c;
    sprite=pixelSprite(BUG_MASK,{...PALETTES.bug,c:color,l:id==="green"?"#dbffd1":"#fff2d5"});
  }
  spriteBank.set(id,sprite);return sprite;
}
function pixelOval(ctx,x,y,w,h,color){
  for(let i=-h;i<=h;i+=2){
    const width=w*Math.sqrt(Math.max(0,1-(i/h)**2));
    paint(ctx,x-width,y+i,Math.max(1,width*2),2,color);
  }
}
function strokeRing(ctx,x,y,r,color,width=1){
  ctx.strokeStyle=color;ctx.lineWidth=width;
  ctx.beginPath();ctx.arc(Math.round(x),Math.round(y),r,0,TAU);ctx.stroke();
}
const operators=(()=>{
const roster=[
['ﾋﾞｯﾄﾁｬﾝ','BIT','白黒のボブと黒いフリル。比較用のオリジナル。','9de5e4'],
['ﾊﾞｲﾄﾁｬﾝ','BYTE','白いレースのボンネットに、記憶を束ねる青いリボン。','98dfff','634b76 aeb4da e1e8ff ffffff 84649d fff0db c7b4dc 4788d8'],
['ﾊﾞｸﾞﾁｬﾝ','BUG','欠けたツインテールと紫のドレス。ノイズが時々走る。','ff75cc','210e3a 431368 8937b7 d576fa 632697 e2baff b877ee 20ffdc'],
['ﾃﾞﾊﾞｯｸﾞﾁｬﾝ','DEBUG','緑の解析メガネと白衣。片手には虫探しのルーペ。','61ffb5','112d39 307269 d2e8de ffffff 145965 a1f8d4 4abbb8 16cc96'],
['ﾌﾞﾙｽｸﾁｬﾝ','BSOD','青いロングヘア。エラーを知らせる顔文字と停止標識。','6ecbff','0b155c 112dc5 1c50ed 439fff 2348c7 72dafa 4787ed ffffff'],
['ﾌﾟﾛｷｼﾁｬﾝ','PROXY','深いフードの下から覗く銀髪と、透けるマント。','8ce8ec','101535 222953 395886 65abbf 568297 cefaff 86b5cc 42f1e0'],
['ﾚｶﾞｼｰﾁｬﾝ','LEGACY','セピア色の粗いドット。ベレー帽にフロッピーのバッジ。','f6cc8b','382433 684332 98623f d49e5f 78462d f9d891 c99457 ffd997'],
['ﾙｰﾄﾁｬﾝ','ROOT','金の王冠、赤いマントと管理者の鍵。','ff727e','260f2a 4d122e a4163e ec4354 31152b fdd7bd cea090 ffc35b'],
['ｷｭｰﾋﾞｯﾄﾁｬﾝ','QUBIT','水色と桃色の二重軌道。ふたつの光が交差する。','e9a1ff','2c1857 582799 9359df ebc1ff f384cf 84f8ff 36b9ef 6effff'],
['ﾊﾟｹｯﾄﾁｬﾝ','PACKET','封筒のついた配達帽とメッセンジャーバッグ。','ffb054','3a2134 823931 e66029 ffa93b 934337 ffd787 ef995d fff2bd']
];
const bank=new Map();let id=0,c;
function palette(i){
const a={...CHIP_COLORS,A:'#'+roster[i][3],G:'#ffca58',B:'#fff1a6',R:'#eb395d',C:'#37f6ed'};
if(i){roster[i][4].split(' ').forEach((v,j)=>a['xdmlkwst'[j]]='#'+v);a.u=a.t;a.g=a.d;a.e=a.x}
if(i===6)Object.assign(a,{W:'#fff0bc',u:'#ffb34b',f:'#ffe1ae',p:a.l,r:a.m});
return a}
function getSprite(key){
const uid=id+key;if(bank.has(uid))return bank.get(uid);
const rows={'bit-left':BIT_LEFT,'bit-head':BIT_HEAD,'bit-right':BIT_RIGHT,'bit-body':BIT_BODY,'bit-turn':BIT_TURN,'bit-shoe':BIT_SHOE}[key];
const sp=pixelSprite(rows,c);bank.set(uid,sp);return sp}
function art(ctx,x,y,pattern){
pattern.split('/').forEach((r,j)=>[...r].forEach((k,i)=>{if(c[k])paint(ctx,x+i,y+j,1,1,c[k])}))}
function extra(ctx,t,layer,face){
const a=(x,y,s)=>art(ctx,x,y,s),r=(x,y,w,h,k)=>paint(ctx,x,y,w,h,c[k]),s=Math.round(Math.sin(t*4)),eye=face*3;
const pair=fn=>{for(let j of [-1,1]){ctx.save();ctx.scale(j,1);fn();ctx.restore()}};
if(layer===0){
if(id===1)pair(()=>a(6,0,'..xxx/.xlllx/xllmllx/xlmlllx/.xllmlx/..xlmlxx/...xllmlx/....xlmlx/.....xlx'));
if(id===2)pair(()=>a(9,4+s,'..xx/.xAlxx/xAAmmlx/xmdmmlmx/.xdmmmlx/.xdmmmlx/..xdmmx/..xdmmx/..xdmlmx/..xmmmlx/.xmmx.xlx/xlmxx..xx/xmx/x'));
if(id===4)pair(()=>a(2,12,'xxxxxxxxxx/xkkklkkkmx/xkkklkkkmx/xkkklkkkmmx/xkkklkkkkmx/xkkklkkkkmx/xkkklkkkkmmx/xkkklkkkkkmx/xkkklkkkkkmx/xkkklkkkkkmx/xkkllkkkkkmx/xkkllkkkkkmx/xkllkkkkkkmmx/xklkkkmmkkkmx/xllkkkmxkkmmx/xlkkmmx.xmmx/xkkmmx...xx/xxxx'));
if(id===5||id===7){ctx.save();ctx.globalAlpha=id===5?.56:1;for(let j=0;j<20;j++){let w=9+Math.floor(j*.45);r(-w,14+j,2*w,1,'x');r(1-w,14+j,2*w-2,1,j===19?id===5?'C':'G':j%6===0?'m':'d')}ctx.restore()}
if(id===5)for(let j=0;j<24;j++){let w=Math.min(14,3+Math.floor((j+1)*.92));r(-w,j-5,w*2,1,'x');r(1-w,j-5,w*2-2,1,'m')}
if(id===8)for(let q of [-1,1])for(let j=80;j<160;j++){const v=j*Math.PI/80;r(17*Math.cos(v),1+4*Math.sin(v)+q*5*Math.cos(v),1,1,q===1?'C':'A')}
if(id===8)pair(()=>a(8,4+s,'....C/...CtC/..CttC/.CttC/CttC/.CC'));
if(id===9){a(-15,19,'..xxxxxxxxx/.xGGGGmGGGx/xGGGGGmGGGx/xlllllmlllx/xlllllmlllx/xlllllmlllx/xmmmmmGmmmx/xmmmmmGmmmx/xxxxxxxxxxx');a(-22,15+s,'AAAAAA/..WWWWWWWW/....AAA')}
}
if(layer===1){
if(id===1){a(-5,22,'ttt....ttt/tggttttggt/tttgtwgttt/..tggggt../.ttg..gtt.');r(-9,31,18,1,'W')}
if(id===2){a(-11,25,'AAA/.A/.A...C/AA..CCC/.....C');r(5,31,10,1,'C');r(8,33,5,1,'A')}
if(id===3){pair(()=>a(0,22,'xWWWl/xWWl/xWl/xllmmml/xllWWWl/xllWWWl/xllmmml/xllllll/xlllllll/xlllllll/xxxxxxxx'));a(8,16,'......xxx/.....xAAAx/....xAWssAx/....xAsssAx/....xAsssAx/.....xAAAx/....xdxxx/...xdx/..xdx/.xfx')}
if(id===4){r(-8,24,16,8,'d');a(-5,25,'W...W../...W.../W..W.../...W.../....W..');a(1,27,'WWWWW/...W./..W../.W.../WWWWW')}
if(id===5)a(-6,21,'llmmmttmmmll/.llmmtCmmll/..llmCCmll/...llmmll/....llll/.....ll');
if(id===6)a(-5,23,'dd..GG..dd/ddddGGdddd/dd..dd..dd/....dd/....GG/....dd/....GG');
if(id===7){a(-4,22,'GmmGRGmmG/.GmRWRmG/..GmRmG/...GGG/....G');r(-9,31,18,1,'G');a(12,13,'...GGG/..GBBBG/.GBG.GBG/.GBG.GBG/..GBBBG/...GGG/....G/....G/....GGG/....G/....GG/....G')}
if(id===8){pair(()=>a(4,23+s,'..t/..tt/.tAlt/.tAllt/tAllllt/tAlllllt/.tAlllllt/..tttttttt'));a(-2,22,'..W/.WtW/WtttW/.WtW/..W')}
if(id===9){for(let j=0;j<10;j++)r(5-j,21+j,3,1,'x');a(-11,27,'xxxxxxxxxxx/xlllllllllx/xGGGGGGGGGx/xmmmGBGmmmx/xmmmGGGmmmx/xmmmmmmmmmx/xxxxxxxxxxx')}
}
if(layer===2){
if(id===1){a(4,3,'xxx....xxx/xllxx.xllx/xltgtxtglx/xlltgtgllx/xxxgtgtxxx/..xgtgtx/.xgtxxgtx');a(-13,6,'..W/.WWW/WWGWW/.WWW/..W')}
if(id===2){a(-10,3,'AA..AA/.AAAA/..AA/.AAAA/AA..AA');a(6,0,'C.C.C/.CCC/..C');if(t%2.3<.24){r(-15,11,16,1,'C');r(4,17,12,1,'A');r(7,19,6,1,'m')}a(14,19+s,'AA/AA/...C')}
if(id===3){a(4,1,'..xx/..Ax/..Ax/xxAAxx/xAAAAx/xxAAxx/..Ax/..xx');a(eye-8,13,'AAAAAAA..AAAAAAA/AW....AAAAW....A/A.W...A..A.W...A/A.....A..A.....A/.AAAAA....AAAAA')}
if(id===4){a(5,0,'..xxxxx/.xRRRRRx/xRWWRWWRx/xRRWWWRRx/xRRRWRRRx/xRRWWWRRx/xRWWRWWRx/.xRRRRRx/..xxxxx');r(-11,8,9,1,'W')}
if(id===5){for(let j=0;j<10;j++){let w=Math.min(13,4+j);r(-w,j-3,w*2,1,j===9?'C':'d')}pair(()=>a(10,6,'tmdx/tmdx/tmdx/tmdx/tmdx/tmdx/tmdx/tmdx/tmdx/tmdx/tmdx/tmdx/tmdx/tmdx/tmdx'));a(-3,-3,'...C/..CtC/.CtWtC/CtWWwtC/.CtWtC/..CtC/...C')}
if(id===6){r(-8,-1,15,7,'d');r(-11,1,21,5,'d');r(-12,3,24,4,'d');r(-11,6,21,2,'m');r(-8,0,9,1,'l');a(4,1,'xxxxxxx/xBdddBx/xBdddBx/xdddddx/xBBBBBx/xBdddBx/xxxxxxx')}
if(id===7)a(-7,-7,'......GG....../.G...GBBG...G./GBG..GRRG..GBG/.GGGGRRRRGGGG./.GBGGGRRGGGBG./..GBBBBBBBBG../..GGGRRRRGGG../..GBBBBBBBBG..');
if(id===8){for(let q of [-1,1])for(let j=0;j<160;j++){const v=j*Math.PI/80;if(Math.sin(v)<0&&Math.abs(Math.cos(v))<.61)continue;r(17*Math.cos(v),1+4*Math.sin(v)+q*5*Math.cos(v),1,1,q===1?'C':'A')}for(let q of [-1,1]){const v=t*2+q*.44+(q<0?Math.PI:0);a(Math.round(17*Math.cos(v))-2,Math.round(4*Math.sin(v)+q*5*Math.cos(v))-1,q>0?'..C/.CtC/CtWtC/.CtC/..C':'..A/.AlA/AlWlA/.AlA/..A')}}
if(id===9){for(let j=0;j<10;j++){let w=Math.min(12,6+2*j);r(-w,j-3,w*2,1,'x');r(1-w,j-3,w*2-2,1,j<2?'l':'m')}r(-11+eye,6,22,2,'d');r(-10+eye,8,20,1,'x');a(eye-4,0,'xxxxxxxxx/xWxxxxxWx/xWmWWWmWx/xWWmmmWWx/xWWWWWWWx/xxxxxxxxx');a(-15,2,'WWW/..WWW/....WWW')}
}}
function drawSkin(ctx,x,y,t,{scale=1,face=0,moving=false,hit=false,idleBounce=true}={}){
  const head=getSprite(face<0?"bit-left":face>0?"bit-right":"bit-head");
  const body=getSprite(face?"bit-turn":"bit-body"),shoe=getSprite("bit-shoe");
  ctx.save();ctx.translate(Math.round(x),Math.round(y));ctx.scale(scale,scale);
  pixelOval(ctx,0,0,12,2,"#04141cb8");
  if(hit && Math.floor(t*21)%2) ctx.globalAlpha=.48;
  const step=moving?Math.round(Math.sin(t*17)*2):0;
  const bob=moving?Math.floor(Math.abs(step)/2):idleBounce?Math.round(Math.sin(t*4)*.65):0;
  ctx.imageSmoothingEnabled=false;
  ctx.save();ctx.translate(0,-37-bob);extra(ctx,t,0,face);ctx.restore();
  ctx.save();
  if(face<0) ctx.scale(-1,1);
  for(const side of [-1,1]){
    ctx.save();ctx.scale(face?-1:side,1);
    ctx.drawImage(shoe,(face && side===1?2:-7)+side*step,-5-Math.max(0,side*step));
    ctx.restore();
  }
  ctx.drawImage(body,-12,-16-bob);
  ctx.save();ctx.translate(0,-37-bob);extra(ctx,t,1,face);ctx.restore();
  ctx.restore();
  // The two head poses preserve the white and black sides of the bob.
  ctx.translate(face*(moving?2:1),-37-bob);
  ctx.drawImage(head,-12,0);
  if(idleBounce && t%4.6>4.46){
    const eyes=face<0?[[-9,3],[-4,5]]:face>0?[[-1,5],[6,3]]:[[-6,5],[1,5]];
    for(const [left,width] of eyes){
      paint(ctx,left,14,width,4,c.f);
      paint(ctx,left,16,width,1,c.x);
    }
  }
extra(ctx,t,2,face);ctx.restore()}

const colors=roster.map((_,i)=>palette(i));
const coarse=document.createElement("canvas");
coarse.width=coarse.height=48;
const buffer=document.createElement("canvas");
buffer.width=buffer.height=60;
function draw(ctx,x,y,time,options={},index=profile.character){
  id=index;c=colors[id];
  if(id!==6) return drawSkin(ctx,x,y,time,options);
  const src=buffer.getContext("2d"),low=coarse.getContext("2d"),scale=options.scale||1;
  src.clearRect(0,0,60,60);
  drawSkin(src,30,50,time,{...options,scale:1});
  low.imageSmoothingEnabled=false;
  low.clearRect(0,0,48,48);low.drawImage(buffer,0,0,48,48);
  ctx.save();ctx.imageSmoothingEnabled=false;ctx.translate(Math.round(x),Math.round(y));ctx.scale(scale,scale);
  ctx.drawImage(coarse,-30,-50,60,60);
  ctx.drawImage(buffer,18,26,24,8,-12,-24,24,8);ctx.restore();
}
return {draw,names:roster.map(row=>row[0]),colors:colors.map(p=>p.A)};
})();
const bitDraw=operators.draw;
function drawEnemy(ctx,e,time){
  const x=e.x,y=e.y,b=ENEMIES[e.type],bob=Math.round(Math.sin(e.age*13+e.id)*1.3);
  if(e.type==="ghost"){
    ctx.save();
    ctx.globalAlpha=e.hit?.7:(Math.sin(time*5+e.id)>.71?.36:.095);
    ctx.strokeStyle="#d0edff";ctx.lineWidth=1;
    ctx.strokeRect(Math.round(x-11),Math.round(y-12),22,17);
    paint(ctx,x-6,y-7,3,2,"#e8ffff");paint(ctx,x+3,y-7,3,2,"#e8ffff");
    ctx.restore();return;
  }
  if(e.type==="red" && e.phase) strokeRing(ctx,x,y,43,"#ff7286"+(Math.floor(time*18)%2?"a8":"4c"),2);
  if(e.type==="chrome" && e.phase===3 && e.target){
    strokeRing(ctx,e.target.x,e.target.y,57,"#f99ac5",2);
    strokeRing(ctx,e.target.x,e.target.y,57*(1-e.wait/.78),"#ffc4dc9a");
  }
  if(e.type==="chrome" && e.phase===1 || e.type==="nullpo" && e.phase===2){
    const end=polar(x,y,e.angle,e.type==="chrome"?124:57);
    ctx.save();ctx.setLineDash([4,5]);ctx.strokeStyle="#ff9baa";ctx.lineWidth=2;
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(end.x,end.y);ctx.stroke();ctx.restore();
  }
  if(e.type==="nyan"){
    for(let i=0;i<6;i++) paint(ctx,x+(e.face===1?-42:10),y-10+i*2,32,2,["#f177a8","#fa9778","#f6d179","#8deaa3","#75cef5","#a38af0"][i]);
  }
  pixelOval(ctx,x,y+3,e.r*.86,3,"#061019a6");
  if(e.type==="slime"){
    const width=e.r*(1+.12*Math.sin(e.age*14)),height=e.r*.72;
    pixelOval(ctx,x,y-height*.37,width,height,e.hit?"#f3c8ff":"#614d94");
    pixelOval(ctx,x,y-height*.5,width*.86,height*.77,"#ac84ee");
    paint(ctx,x-width*.57,y-height*.99,width*.47,2,"#dbbfff");
    paint(ctx,x-width*.34,y-height*.51,2,3,"#251c43");paint(ctx,x+width*.24,y-height*.51,2,3,"#251c43");
  }else if(b.boss){
    drawBoss(ctx,e,time);
  }else{
    const sprite=getSprite(e.type==="rainbow"?"rainbow-"+Math.floor(time*8)%6:e.type),isDino=e.type==="gallium";
    const z=isDino?1.7:e.type==="nyan"?1.65:1.47;
    ctx.save();ctx.translate(Math.round(x),Math.round(y+bob-(e.type==="nyan"?8:0)));ctx.scale(e.face,1);
    if(e.hit) ctx.globalAlpha=.62;
    ctx.drawImage(sprite,Math.round(-sprite.width*z/2),Math.round(-sprite.height*z*.78),Math.round(sprite.width*z),Math.round(sprite.height*z));
    ctx.restore();
    if(e.type==="yellow" && e.phase){
      paint(ctx,x-4,y-16,8,2,"#533b3d");
      paint(ctx,x-4,y-16,Math.max(1,8*(1-e.wait/1.56)),2,"#ffe087");
    }
  }
}
// Draw the glossy single lens and three curved shell panels once at sprite resolution.
function chromeSprite(){
  if(spriteBank.has("chrome")) return spriteBank.get("chrome");
  const sprite=document.createElement("canvas");
  sprite.width=60;
  sprite.height=60;
  const g=sprite.getContext("2d");
  for(let y=-28;y<=28;y++){
    for(let x=-28;x<=28;x++){
      const radius=Math.hypot(x,y);
      if(radius>23) continue;
      const lens=Math.hypot(x+4,y+5);
      let color;
      if(radius>22) color="#361e2d";
      else if(lens<9){
        color=y<-7?"#16a3fb":y<-2?"#09c9ff":"#36f5ff";
        if(x>0 || Math.hypot(x+5,y+6)>8) color="#097dea";
        if(Math.hypot(x+5,y+9)<3.6) color="#edfaff";
        if(Math.hypot(x+9,y+2)<1.7) color="#9dfaff";
      }else if(lens<11.5) color=y>2?"#c1c7d6":"#fffdf6";
      else if(lens<12) color="#65373a";
      else if(x<Math.min(-3,-15+y*.26) || (y>0 && x<5-y*.85+.012*y*y)){
        color=x<-17?"#43df6c":y>13?"#1b983d":"#23bc46";
      }else if(y<-14+x*.12 && y<0 || x<-6 && y<0){
        color=y<-19?"#ff8b68":x>8?"#ec3021":"#ff4931";
      }else color=y>12?"#ffa514":y>7?"#ffbe0a":"#ffdb10";
      paint(g,x+30,y+30,1,1,color);
    }
  }
  for(const [x,y,dx,dy] of [[-5,-21,-2,-7],[10,-20,3,-7],[-22,-4,-3,-3],[22,1,4,-2],[-13,18,-1,6],[8,21,1,5]]){
    for(let k=0;k<=8;k++) paint(g,30+x+dx*k/8,30+y+dy*k/8,1,1,"#382936");
  }
  for(const x of [-20,-18,-16,9,11,13]) paint(g,30+x,x<0?29:32,1,2,"#783c36");
  spriteBank.set("chrome",sprite);
  return sprite;
}
function drawBoss(ctx,e,t){
  const {x,y,type}=e;
  ctx.save();ctx.translate(Math.round(x),Math.round(y));if(e.hit) ctx.globalAlpha=.72;
  if(type==="sun"){
    for(let i=0;i<12;i++){
      const a=i*TAU/12+t*.33,p=polar(0,-9,a,28+Math.sin(t*4+i)*3);
      paint(ctx,p.x-3,p.y-3,6,6,i%2?"#ffa456":"#ffcc69");
    }
    pixelOval(ctx,0,-9,23,23,"#a85640");pixelOval(ctx,0,-10,19,19,"#ffbc67");
    pixelOval(ctx,-4,-14,13,13,"#ffe19a");paint(ctx,-10,-13,4,6,"#633b47");paint(ctx,6,-13,4,6,"#633b47");paint(ctx,-4,-2,9,3,"#a65f53");
  }else if(type==="chrome"){
    const jump=e.phase===3?Math.sin((.78-e.wait)/.78*Math.PI)*45:0;
    ctx.save();
    ctx.translate(0,-8-Math.round(jump));
    if(e.phase===2) ctx.rotate(t*18);
    ctx.imageSmoothingEnabled=false;
    ctx.drawImage(chromeSprite(),-30,-30);
    ctx.restore();
  }else if(type==="nullpo"){
    paint(ctx,-24,-31,48,36,"#16232d");paint(ctx,-22,-29,44,32,"#e7ece4");paint(ctx,-18,-25,36,24,"#293842");
    ctx.fillStyle="#e7ede3";ctx.font="bold 11px monospace";ctx.textAlign="center";ctx.fillText("(´Д`)",0,-10);
    paint(ctx,-21+Math.sin(t*11)*3,5,12,4,"#dce4d9");paint(ctx,8+Math.cos(t*11)*3,5,12,4,"#dce4d9");
  }else{
    paint(ctx,-31,-32,62,42,"#142b63");paint(ctx,-29,-30,58,38,"#4665d6");
    paint(ctx,-24,-25,49,25,"#293e9d");
    ctx.font="bold 15px monospace";ctx.fillStyle="#cedbff";ctx.textAlign="center";ctx.fillText(":(",0,-8);
    paint(ctx,-14,10,28,5,"#536ccf");paint(ctx,-20,15,40,3,"#314789");
  }
  ctx.restore();
  paint(ctx,x-25,y+15,50,3,"#263046");
  paint(ctx,x-25,y+15,50*Math.max(0,e.hp/e.maxHp),3,ENEMIES[type].color);
}
function grid(ctx,v,t){
  const {x,y,w,h}=v;
  paint(ctx,x,y,w,h,"#101e2b");
  const firstX=Math.floor(x/32)*32,firstY=Math.floor(y/32)*32;
  for(let i=firstX;i<x+w;i+=32) paint(ctx,i,y,1,h,i%128===0?"#253947":"#1a2a39");
  for(let j=firstY;j<y+h;j+=32) paint(ctx,x,j,w,1,j%128===0?"#253947":"#1a2a39");
  for(let i=Math.floor(x/128)-1;i<=(x+w)/128+1;i++){
    for(let j=Math.floor(y/128)-1;j<=(y+h)/128+1;j++){
      const px=i*128,py=j*128, parity=((i*13+j*7)%7+7)%7;
      paint(ctx,px+2,py+2,3,3,"#38605e");
      if(parity%3===0){
        paint(ctx,px+19,py+24,32,1,"#345150");
        paint(ctx,px+50,py+24,1,16,"#345150");
        paint(ctx,px+50,py+39,30,1,"#345150");
        paint(ctx,px+79,py+36,5,5,"#2e5252");
        paint(ctx,px+21+(Math.floor(t*13+parity)%25),py+24,3,1,"#609d91");
      }
      if(parity%3===1){
        paint(ctx,px+45,py+70,33,21,"#142735");paint(ctx,px+47,py+72,29,17,"#192e3e");
        for(let n=0;n<5;n++){
          paint(ctx,px+49+n*5,py+67,2,5,"#36535e");paint(ctx,px+49+n*5,py+89,2,5,"#36535e");
        }
      }
    }
  }
  ctx.strokeStyle="#5d877d";ctx.lineWidth=2;ctx.setLineDash([10,8]);
  ctx.strokeRect(-WORLD.w/2,-WORLD.h/2,WORLD.w,WORLD.h);ctx.setLineDash([]);
}
const DROP_SPRITES={
  coin:[[".gcg.","gcwcg","gcwcg","gcwcg","gcwcg",".ggg."],{g:"#9e654d",c:"#ffd47c",w:"#fff3c4"}],
  heal:[[".ggggg.","gggcggg","gggcggg","gcccccg","gggcggg","gggcggg",".ggggg."],{g:"#305b51",c:"#9bfabf"}],
  box:[[".ppppppppppp.","pppppyypppppp","gggggyygggggg","gggggyygggggg","gggggyygggggg","gggggyygggggg",".ggggggggggg."],{g:"#6650b6",p:"#e8aaff",y:"#ffdb9c"}],
  small:[["..d...","..ld..",".ladd.",".ladd.","..dd..","..d..."],{d:"#70dfba",a:"#83f0c8",l:"#d9f9e4"}],
  large:[["...dd...",".dllld..",".ddaad..","dddaadd.",".ddddd..","...dd..."],{d:"#ad9eff",a:"#c6c1ff",l:"#e5e1ff"}]
};
function drawDrop(ctx,d,t){
  const y=d.y+Math.round(Math.sin(t*5+d.phase)*1.4),x=d.x;
  const id=d.type==="xp"?(d.value>=12?"large":"small"):d.type;
  const key="drop-"+id;
  if(!spriteBank.has(key)) spriteBank.set(key,pixelSprite(...DROP_SPRITES[id]));
  const sprite=spriteBank.get(key);
  ctx.drawImage(sprite,Math.round(x-sprite.width/2),Math.round(y-sprite.height/2));
}
function drawEffect(ctx,e){
  const f=e.age/e.life;
  ctx.save();ctx.globalAlpha=1-f;
  if(e.kind==="sweep"){
    ctx.beginPath();
    ctx.moveTo(e.x,e.y);
    ctx.arc(e.x,e.y,e.r,e.angle-e.arc,e.angle+e.arc);
    ctx.closePath();
    ctx.fillStyle=e.color+"34";ctx.fill();
    ctx.lineWidth=2;ctx.strokeStyle=e.color;ctx.stroke();
  }else if(e.kind==="damage"){
    ctx.fillStyle=e.color;ctx.font="bold 11px monospace";ctx.textAlign="center";
    ctx.fillText(e.text,Math.round(e.x),Math.round(e.y-f*15));
  }else if(e.kind==="line"){
    ctx.strokeStyle=e.color;ctx.lineWidth=e.width||1.5;
    ctx.beginPath();ctx.moveTo(e.x,e.y);ctx.lineTo(e.endX,e.endY);ctx.stroke();
  }else if(e.kind==="ring"){
    strokeRing(ctx,e.x,e.y,Math.max(1,e.r*(.3+.7*f)),e.color,2);
  }else{
    for(let i=0;i<7;i++){
      const p=polar(e.x,e.y,i*TAU/7,e.r*f);
      paint(ctx,p.x,p.y,2,2,e.color);
    }
  }
  ctx.restore();
}
function drawAim(ctx,hero,ready,view){
  ctx.save();
  ctx.translate(Math.round(hero.x),Math.round(hero.y));
  ctx.rotate(hero.angle);
  const dx=Math.cos(hero.angle),dy=Math.sin(hero.angle);
  const edgeX=dx>0?view.x+view.w-hero.x:hero.x-view.x;
  const edgeY=dy>0?view.y+view.h-hero.y:hero.y-view.y;
  const reach=Math.min(edgeX/Math.abs(dx),edgeY/Math.abs(dy));
  ctx.translate(Math.min(0,reach-78),0);
  const color=ready?"#a1ffce":"#ffda8e";
  for(const x of [40,47,54]){
    paint(ctx,x-1,-2,5,4,"#09121e");
    paint(ctx,x,-1,3,2,color);
  }
  ctx.beginPath();
  ctx.moveTo(73,0);
  ctx.lineTo(59,-7);
  ctx.lineTo(62,0);
  ctx.lineTo(59,7);
  ctx.closePath();
  ctx.strokeStyle="#071321";
  ctx.lineWidth=3;
  ctx.stroke();
  ctx.fillStyle=color;
  ctx.fill();
  ctx.restore();
}
function paintBattle(canvas,r,reduced=false){
  const ctx=canvas.getContext("2d"),w=canvas.width,h=canvas.height;
  const p=r.hero,t=reduced?Math.floor(r.time):r.time;
  const camera={x:Math.round(clamp(p.x,-WORLD.w/2+w*.24,WORLD.w/2-w*.24)),y:Math.round(clamp(p.y,-WORLD.h/2+h*.24,WORLD.h/2-h*.24))};
  ctx.setTransform(1,0,0,1,0,0);ctx.imageSmoothingEnabled=false;
  ctx.translate(Math.floor(w/2)-camera.x,Math.floor(h/2)-camera.y);
  const view={x:camera.x-w/2,y:camera.y-h/2,w,h};
  grid(ctx,view,t);
  for(const d of r.drops) drawDrop(ctx,d,t);
  for(const m of r.mines){
    paint(ctx,m.x-6,m.y-4,12,8,"#45354c");
    paint(ctx,m.x-4,m.y-5,8,10,m.color);
    paint(ctx,m.x-3,m.y-4,6,8,"#342b44");
    paint(ctx,m.x-1,m.y-2,2,4,Math.sin(t*10)>0?"#ff635f":"#ffd386");
  }
  for(const e of r.enemies.filter(e=>Math.abs(e.x-camera.x)<w/2+60 && Math.abs(e.y-camera.y)<h/2+68).sort((a,b)=>a.y-b.y)) drawEnemy(ctx,e,t);
  for(const shot of r.shots){
    if(shot.id==="disk") strokeRing(ctx,shot.x,shot.y,shot.r,shot.color,2);
    else paint(ctx,shot.x-2,shot.y-1,5,3,shot.color);
  }
  for(const b of r.bullets){
    paint(ctx,b.x-b.r,b.y-b.r,b.r*2,b.r*2,"#513346");
    paint(ctx,b.x-b.r+1,b.y-b.r+1,Math.max(2,b.r*2-2),Math.max(2,b.r*2-2),b.color);
  }
  if(p.shield>0) strokeRing(ctx,p.x,p.y-12,24,"#88c4ff",2);
  if(r.weapons.some(w=>w.id==="proxy")){
    const drone=polar(p.x,p.y,r.time*2.5,29);
    paint(ctx,drone.x-4,drone.y-3,8,6,"#dba971");paint(ctx,drone.x-2,drone.y-2,4,3,"#fff2be");
  }
  bitDraw(ctx,p.x,p.y+4,t,{moving:p.moving&&!reduced,face:p.facing,hit:p.hit&&!reduced,idleBounce:!reduced});
  for(const e of r.effects) drawEffect(ctx,e);
  drawAim(ctx,p,r.basic.left<=0,view);
  const boss=r.enemies.find(e=>ENEMIES[e.type].boss);
  if(boss && (Math.abs(boss.x-camera.x)>w/2-13 || Math.abs(boss.y-camera.y)>h/2-16)){
    const x=clamp(boss.x,view.x+12,view.x+w-12),y=clamp(boss.y,view.y+38,view.y+h-12);
    const heading=aim({x,y},boss);
    ctx.save();ctx.translate(x,y);ctx.rotate(heading);
    ctx.fillStyle=ENEMIES[boss.type].color;
    ctx.beginPath();ctx.moveTo(7,0);ctx.lineTo(-5,-6);ctx.lineTo(-5,6);ctx.fill();
    ctx.restore();
  }
  const blue=r.enemies.find(e=>!e.dead && e.type==="blue");
  if(blue){
    ctx.setTransform(1,0,0,1,0,0);
    const lightX=p.x-camera.x+w/2,lightY=p.y-camera.y+h/2;
    // Quantized scan bands move independently of gameplay RNG.
    const amount=Math.min(1,blue.age/85);
    const outer=Math.hypot(Math.max(lightX,w-lightX),Math.max(lightY,h-lightY));
    const radius=outer*(1-amount)+62*amount;
    const frame=reduced?0:Math.floor(blue.age*6);
    for(let y=0;y<h;y+=5){
      const seed=(Math.imul(y+31,1973)^Math.imul(frame+7,9277))>>>0;
      const noise=(seed%101)/100;
      const band=radius+(noise-.5)*amount*(reduced?7:30);
      const half=Math.sqrt(Math.max(0,band*band-(y+2-lightY)**2));
      const left=Math.max(0,Math.round(lightX-half)),right=Math.min(w,Math.round(lightX+half));
      for(const [x,len,edge] of [[0,left,left],[right,w-right,right]]){
        if(len<=0) continue;
        paint(ctx,x,y,len,5,noise>.87?"#102771fa":"#081543fc");
        paint(ctx,x,y,len,1,"#486fff42");
        if(half && !reduced && noise>.62){
          const size=Math.min(len,2+seed%22);
          paint(ctx,edge===left?edge-size:edge,y,size,2,noise>.91?"#b96dce":"#419ccd");
        }
      }
    }
  }
}
function paintCover(canvas,t){
  const ctx=canvas.getContext("2d");
  ctx.imageSmoothingEnabled=false;
  grid(ctx,{x:0,y:0,w:canvas.width,h:canvas.height},t);
  const x=canvas.width*.51,y=canvas.height*.59;
  const glow=ctx.createRadialGradient(x,y,5,x,y,145);
  glow.addColorStop(0,"#5dd2b534");glow.addColorStop(1,"#15213100");
  paint(ctx,0,0,canvas.width,canvas.height,glow);
  for(const radius of [42,65,84,111]) strokeRing(ctx,x,y-16,radius,"#4b8c805a");
  ctx.save();ctx.setLineDash([2,6]);strokeRing(ctx,x,y-16,100,"#9de9bf70");ctx.restore();
  paint(ctx,x-136,y-16,272,1,"#79af9d4c");paint(ctx,x,y-129,1,244,"#79af9d4c");
  for(let i=0;i<36;i++){
    const gx=(i*97+23)%canvas.width,gy=(i*67+19)%canvas.height;
    paint(ctx,gx,gy,1+i%3,1,i%5===0?"#f7be876d":"#80d5c370");
  }
  const extras=[["green",-92,44],["yellow",105,-36],["red",83,70],["gallium",-102,-42],["slime",115,18]];
  for(const [type,dx,dy] of extras) drawEnemy(ctx,{type,x:x+dx,y:y+dy,id:dx,age:t,face:dx<0?1:-1,r:ENEMIES[type].r,hit:0},t);
  bitDraw(ctx,x,y+40,t,{scale:3,idleBounce:!matchMedia("(prefers-reduced-motion: reduce)").matches});
  ctx.font="bold 8px monospace";ctx.fillStyle="#9adccc";ctx.textAlign="left";ctx.fillText("OPERATOR / BIT-CHAN",15,20);
  ctx.fillStyle="#849ab0";ctx.fillText("IDLE // 0001",15,canvas.height-14);
  ctx.textAlign="right";ctx.fillText("X 0000  /  Y 0000",canvas.width-15,canvas.height-14);
}
