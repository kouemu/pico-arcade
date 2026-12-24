const $=id=>document.getElementById(id), tracks=['Kick','Snare','Hi-Hat','Chords','Synth','Guitar','Bass','Vocal'], fx=['なし','ドラムフィル','グリッサンド','溜め','ワルツ','アンコール']
const names=[['四つ打ち','1・3拍','全拍の裏','1拍目のみ','全拍の表＋裏'],['2・4拍','3拍目のみ','1・3拍','全拍の裏','各拍の末尾16分'],['8分刻み','16分刻み','8分裏のみ','各拍の第2・4の16分','4分刻み'],[],['密集三和音','分散 1–3–5–3','第1転回形','第2転回形','3度抜きの開放5度'],['8分裏カッティング','表拍ストローク','16分アルペジオ','ルート＋完全5度','各拍の最後の16分'],['ルート8分連打','5度の4分刻み','ルートと上オクターブ交互','3度のロングトーン','ルート8分裏'],['第3音の Ah','根音の Oh','第5音の Ah','第3音の裏拍 Oh','上の根音の Ah']]
const patterns=['1564','4536','2511','4566','1645','6415','4156','6251','1451','1561']
const keys=[['C',0,'C Dm Em F G Am'],['G',7,'G Am Bm C D Em'],['F',5,'F Gm Am B♭ C Dm'],['D',2,'D Em F♯m G A Bm'],['B♭',-2,'B♭ Cm Dm E♭ F Gm']]
const prompts=[
['全ての表拍にキックを1発ずつ。裏は空ける','4/4の強拍だけをキックで支える','キックを8分だけ後ろへずらした四つ打ちに','小節の頭だけ低域を強調','キックを1拍につき等間隔に2発'],
['偶数拍でバックビートを作る','ハーフタイムのバックビートを置く','通常のバックビートを1拍前に移す','表の四つ打ちと8分単位で交互にスネアを配置','次の表拍を16分ひとつ先取りしてスネアを入れる'],
['ハットを4/4で小節あたり等間隔に8発','ハットを8分の倍の密度で刻む','四つ打ちの隙間の中央だけにハットを置く','8分刻みを16分ひとつ後ろにずらす','メトロノームの表拍だけをハットでなぞる'],
['I → V → vi → IV','IV → V → iii → vi','ii → V → I で解決し主和音を維持','IVからドミナントを経て偽終止し、そのまま維持','Iから下中音の和音、下属和音を経て属和音へ','vi → IV → I → V','IV → I → V → vi','vi から ii–V–I へ','主要三和音だけで T → S → D → T','I → V のあと偽終止し、最後は I'],
['シンセで根音を最低音に三和音を1オクターブ内で同時発音','シンセを16分で上行し第3音に折り返す','シンセの最低音を各和音の第3音に','シンセで四六の和音を使う','シンセの長短を曖昧にし、根音と第5音だけ残す'],
['ギターを各拍の中央で短く切る','ギターを4分音符の頭で毎回かき鳴らす','ギターで1拍を4等分して和音を順に弾く','ギターで長短を決める音を省いたパワーコードを弾く','次の拍の直前にギターで16分の食いを入れる'],
['ベースは和音の基音を1拍2発、同じ高さで','ベースで各和音を第2転回形にする。毎拍発音','ベースは音名を変えず12半音の跳躍を反復','ベースで第1転回形を小節いっぱい支える','キックの表拍を避けて8分裏で基音を弾く'],
['長短を決める和声音を開いたア母音で歌う','基本形の最低音と同じ音名をオ母音で伸ばす','根音から完全5度上をア母音で歌う','第1転回形の最低音と同じ音名を裏拍で歌う','基本の根音から12半音上をア母音で歌う']]
let ctx,bus,noise,bpm,beat,start,beats,bars,n,pp,mix,stock,used,options,choice,correct,goal,part,key,active=false,paused=false,next,deck=[],hits
const pick=a=>a[Math.floor(Math.random()*a.length)]
function shuffle(a){for(let i=a.length-1;i;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function label(t,i){return i<0?'無音':t===3?patterns[i].split('').map(d=>key[2].split(' ')[d-1]).join(' · '):names[t][i]}
let lastGrade=0
const signed=x=>(x>=0?'+':'')+x
// Compare four bars, onset overlap, or four attributes of a voicing.
const features=[
 ['root full block close','root full arp close','third full block close','fifth full block close','root open block fifth'],
 ['off short chord full','on long chord full','sixteenth short single full','on long chord fifth','late short chord full'],
 ['root eighth on same','fifth quarter on same','root eighth on octave','third whole on same','root eighth off same'],
 ['third ah on low','root oh on low','fifth ah on low','third oh off low','root ah on high']
]
function grade(t,i,g){
 if(i===g)return 10
 if(i<0||g<0)return -14
 let match=0
 if(t<3){
 let both=0,either=0
 for(let j=0;j<16;j++){
 const a=eventAt(t,i,j),b=eventAt(t,g,j)
 if(a||b)either++
 if(a&&b)both++
 }
 match=Math.round(4*both/either)
 }else{
 const parts=x=>t===3?[...patterns[x]]:features[t-4][x].split(' ')
 const wanted=parts(g)
 match=parts(i).filter((v,j)=>v===wanted[j]).length
 }
 return -14+6*Math.min(3,match)
}
function brief(){
 const count=lastGrade>=8?5:lastGrade<=-8?3:4
 if(!deck.length)deck=shuffle([0,1,2,3,4,5,6,7])
 if(n===1&&deck.at(-1)===3)deck.unshift(deck.pop())
 const first=deck.pop()
 const parts=[first,...shuffle(tracks.map((_,t)=>t).filter(t=>t!==first&&(n>1||t!==3))).slice(0,count-1)]
 let tasks=[],pool=[]
 for(const t of parts){
 const ids=prompts[t].map((_,i)=>i).filter(i=>i!==mix[t])
 let g=mix[t]>=0&&Math.random()<.1?-1:pick(ids),desc=''
 if(t===6&&mix[0]===0&&mix[t]!==4){g=4;desc='四つ打ちキックの中間だけで基音を弾く'}
 if(t===7&&mix[6]===3&&mix[t]!==0){g=0;desc='ベースと同じ音名をア母音で重ねる'}
 if(t===5&&mix[4]===4&&mix[t]!==3){g=3;desc='シンセと同じ二音を重ねる'}
 tasks[t]=(g<0?'このパートを休ませる':(t===3?'Key '+key[0]+' major ｜ ':'')+(desc||prompts[t][g]))
 if(g<0||(mix[t]>=0&&Math.random()<.18))ids.push(-1)
 for(const i of ids)pool.push({t,i,g,score:grade(t,i,g)})
 }
 shuffle(pool)
 let worst=pool.find(o=>o.score<=-8)
 if(!worst){
 const t=parts.find(t=>mix[t]>=0)??parts[0],ids=prompts[t].map((_,i)=>i).filter(i=>i!==mix[t])
 if(mix[t]>=0){worst={t,i:ids[0],g:-1,score:-14};tasks[t]='このパートを休ませる'}
 else for(const g of ids){
 const i=ids.find(i=>grade(t,i,g)<=-8)
 if(i!==undefined){worst={t,i,g,score:grade(t,i,g)};tasks[t]=(t===3?'Key '+key[0]+' major ｜ ':'')+prompts[t][g];break}
 }
 }
 const best=pool.find(o=>o.t!==worst.t&&o.score===10)
 options=parts.map(t=>{
 if(t===worst.t)return worst
 if(t===best.t)return best
 const other=pool.filter(o=>o.t===t&&o.score!==10)
 return other.find(o=>Math.abs(o.score)<=4)||other[0]
 })
 shuffle(options).forEach(o=>o.f=Math.random()<.68?0:pick([1,2,3,4,5]))
 choice=null;used=new Set()
 $('task').textContent=count+'種類の中から、指示に最も合う音を1つ選択'
 $('choices').style.setProperty('--n',options.length)
 $('choices').innerHTML=options.map(({i,f,t:part},j)=>'<button><small>'+(j+1)+' '+tracks[part]+'</small><span class="brief">'+tasks[part]+'</span><strong>'+label(part,i)+'</strong>'+'<em>＋ '+fx[f]+'</em></button>').join('')
 Array.from($('choices').children).forEach((b,j)=>b.onclick=()=>select(j))
 $('round').textContent='COOL / '+String(n).padStart(2,'0')
 $('pts').textContent=pp+' PP';$('pp').value=pp
 $('status').textContent='1つ選択';items()
}
function select(j){
 if(!active||paused||choice||!options[j]||ctx.currentTime>=end())return
 choice=options[j];part=choice.t;goal=choice.g;correct=choice.score>=8
 stock[choice.f]++
 Array.from($('choices').children).forEach((b,i)=>{b.disabled=true;if(i===j)b.className='on'})
 $('status').textContent='選択済み';items()
}
function end(){return start+beats*bars*beat}
function items(){
 let closed=ctx.currentTime>=end()-beat
 $('lock').textContent=closed?'受付終了':'最終拍の前まで'
 $('items').innerHTML=fx.slice(1).map((s,i)=>'<button '+(closed||!stock[i+1]||used.has(i+1)?'disabled':'')+'>'+s+' '+(used.has(i+1)?'✓':'×'+stock[i+1])+'</button>').join('')
 Array.from($('items').children).forEach((b,i)=>b.onclick=()=>{
 let f=i+1;if(!active||paused||used.has(f)||!stock[f]||ctx.currentTime>=end()-beat)return
 stock[f]--;used.add(f);items()})
}
function finish(){
 lastGrade=choice?choice.score:-30
 if(!choice){let best=options.find(o=>o.score===10);part=best.t;goal=best.g}
 let delta=lastGrade>0?lastGrade/2:lastGrade
 if(delta<0&&used.has(1))delta=Math.ceil(delta/2)
 if(used.has(2))delta+=4
 if(used.has(3))delta-=2
 if(used.has(4))delta+=6
 if(used.has(5)&&choice&&correct)delta+=5
 if(choice){mix[part]=choice.i;if(correct)hits++}
 let old=pp;pp=Math.max(0,Math.min(100,pp+delta))
 const hint=goal<0?'休符のみ':part===3?prompts[3][goal]:part<3?Array.from({length:16},(_,s)=>eventAt(part,goal,s)?'●':'·').join('').match(/.{4}/g).join(' '):[
 ['最低音は根音','根音から第5音を経て第3音へ','第3音が最低音','第5音が最低音','第3音を省略'],
 ['各拍の裏で発音','各拍の頭で発音','1拍に4音','第3音を省略','裏拍からさらに16分遅く発音'],
 ['毎拍2回の根音','第5音が最低音','同じ音名で12半音差','第3音が最低音','裏拍だけで発音'],
 ['第3音が長短を決める','基本形の最低音は根音','完全5度は7半音','第1転回形の最低音は第3音','12半音は1オクターブ']
 ][part-4][goal]
 $('log').textContent=(choice?'素点 '+signed(lastGrade):'未選択 −30')+' ／ PP '+signed(pp-old)+' ｜ '+tracks[part]+' 目標 '+label(part,goal)+'（'+hint+'）'
 if(!pp){
 recordScore(bpm,n,hits)
 active=false;$('game').hidden=$('pause').hidden=true;$('intro').hidden=false
 $('title').textContent='GAME OVER';$('result').textContent=bpm+' BPM ／ '+n+'クール ／ 成功 '+hits+'回 ｜ '+$('log').textContent
 $('pts').textContent='0 PP';$('pp').value=0;$('play').textContent='再挑戦 ▶';ctx.suspend();return
 }
 start=end();bars=used.has(3)?5:4;beats=used.has(4)?3:4;n++;next=0;brief()
}
function tone(t,h,d,v,type='sine',drop=0){
 let o=type==='noise'?ctx.createBufferSource():ctx.createOscillator(),g=ctx.createGain()
 if(type==='noise')o.buffer=noise
 else{o.type=type;o.frequency.value=h;if(drop){o.frequency.setValueAtTime(h,t);o.frequency.exponentialRampToValueAtTime(drop,t+d*.7)}}
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.005);g.gain.exponentialRampToValueAtTime(.0001,t+d)
 o.connect(g);g.connect(bus);o.start(t);o.stop(t+d+.01)
}
function note(t,m,d,v,w){tone(t,440*2**((m-69)/12),d,v,w)}
function eventAt(k,i,s){
 if(i<0)return false
 let q=s%4,p=Math.floor(s/4)
 return [
 [!q,!(s%8),q===2,!s,!(q%2)],
 [s%8===4,s===8,!(s%8),q===2,q===3],
 [!(q%2),true,q===2,q%2===1,!q],
 [!s,!s,!s,!s,!s,!s,!s,!s,!s,!s],
 [!s,true,!s,!s,!s],
 [q===2,!q,true,!q,q===3],
 [!(q%2),!q,!(q%2),!s,q===2],
 [!s,!s,!s,q===2,!s]
 ][k][i]
}
function step(x,t){
 let s=x%(beats*4),bar=Math.floor(x/(beats*4)),q=s%4
 let deg=mix[3]<0?1:+patterns[mix[3]][Math.min(3,bar)],r=60+(mix[3]<0?0:key[1])+[0,2,4,5,7,9][deg-1],third=[2,3,6].includes(deg)?3:4
 let chord=[0,third,7],arp=chord[[0,1,2,1][q]]
 mix.forEach((i,k)=>{
 if(!eventAt(k,i,s))return
 switch(k){
 case 0:tone(t,150,.31,.65,'sine',39);break
 case 1:tone(t,185,.14,.26,'triangle',108);tone(t,0,.19,.17,'noise');break
 case 2:tone(t,0,.052,.065,'noise');break
 case 4:if(i===1)note(t,r+arp,.28,.13,'triangle')
 else (i===2?[third,7,12]:i===3?[7,12,12+third]:i===4?[0,7]:chord).forEach(a=>note(t,r+a,beat*beats,.105,'triangle'));break
 case 5:(i===2?[arp]:i===3?[0,7]:chord).forEach((a,j)=>{note(t+j*.009,r+a-12,i===1||i===3?.38:.12,.048,'sawtooth');note(t+j*.009,r+a,.15,.045)});break
 case 6:note(t,r-24+[0,7,q===2?12:0,third,0][i],beat*[.5,1,.5,beats,.48][i],.35,'triangle');break
 case 7:{
 let h=440*2**((r+[third,0,7,third,12][i]-69)/12),oh=i===1||i===3
 let o=ctx.createOscillator(),g=ctx.createGain(),d=i===3?beat*.44:beat*beats*.94
 o.type='sawtooth';o.frequency.value=h
 let l=ctx.createOscillator(),depth=ctx.createGain();depth.gain.value=h*.009;l.frequency.value=5.4;l.connect(depth).connect(o.frequency);l.start(t);l.stop(t+d)
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.17,t+.05);g.gain.setTargetAtTime(0,t+d*.76,d*.06)
 for(let f of (oh?[450,850,2600]:[800,1200,2700])){let filter=ctx.createBiquadFilter();filter.type='bandpass';filter.frequency.value=f;filter.Q.value=6;o.connect(filter).connect(g)}
 g.connect(bus);o.start(t);o.stop(t+d)
 }}
 })
 if(x===bars*beats*4-4){
 for(let j=0;j<8;j++){
 if(used.has(1)){tone(t+j*beat/8,240-j*18,.12,.23,'triangle',75);tone(t+j*beat/8,0,.08,.09,'noise')}
 if(used.has(2))note(t+j*beat/8,r+j*2,.18,.14,'triangle')
 }}
}
function tick(){
 if(!active||paused)return
 let now=ctx.currentTime
 if(now>=end()){finish();if(!active)return}
 let limit=bars*beats*4
 while(next<limit&&start+next*beat/4<=now+.065){
 let t=start+next*beat/4
 if(next===limit-4&&now<t)break
 if(t>now-.08)step(next,Math.max(now,t))
 next++
 }
 if(now>=end()-beat&&$('lock').textContent!=='受付終了')items()
}
setInterval(tick,12)
$('play').onclick=()=>{
 if(ctx)ctx.close()
 ctx=new AudioContext();ctx.resume();bus=ctx.createGain();bus.gain.value=$('vol').value/100
 bus.connect(ctx.createDynamicsCompressor()).connect(ctx.destination)
 noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate)
 let a=noise.getChannelData(0),last=0
 for(let j=0;j<a.length;j++){let v=Math.random()-.5;a[j]=v-last;last=v}
 bpm=+$('speed').value;beat=60/bpm;key=pick(keys);start=ctx.currentTime+.08;next=hits=0;deck=[];lastGrade=0
 mix=Array(8).fill(-1);stock=Array(6).fill(0);bars=beats=4;pp=80;n=1;active=true;paused=false
 $('intro').hidden=true;$('pause').hidden=$('game').hidden=false;$('log').textContent='';$('tempo').textContent=bpm+' BPM'
 brief();draw()
}
$('vol').oninput=()=>{if(bus)bus.gain.value=$('vol').value/100}
$('pause').onclick=()=>{
 if(!active)return
 paused=!paused;paused?ctx.suspend():ctx.resume();$('pause').textContent=paused?'再開':'休止'
 $('choices').inert=$('items').inert=paused
}
document.onvisibilitychange=()=>{if(document.hidden&&active&&!paused)$('pause').click()}
document.onkeydown=e=>{if(!e.repeat&&/^[1-5]$/.test(e.key))select(+e.key-1)}
function draw(){
 let c=$('roll'),w=c.clientWidth,h=w<600?176:222,a=c.getContext('2d')
 c.width=w*2;c.height=h*2;c.style.height=h+'px';a.scale(2,2)
 let left=w<600?151:231,row=h/8,pos=active?Math.max(0,(ctx.currentTime-start)/beat):0
 let unit=(w-left)/(bars*beats*4)
 $('time').textContent=beats+'/4　 BAR '+Math.min(bars,1+Math.floor(pos/beats))+' / '+bars+'　 ♩'+(1+Math.floor(pos)%beats)
 $('round').textContent='C'+n+' · '+(hits*100+10*(n-1))+' pt'
 let colors=['#ff937b','#ffaabc','#ffcf76','#c4a6ff','#a894ff','#73c2ff','#60e8cf','#fb91d1']
 mix.forEach((i,k)=>{
 let y=row*k;a.font='bold '+(w<600?10:13)+'px system-ui';a.fillStyle=colors[k];a.fillText(tracks[k],0,y+row*.67)
 let x=w<600?45:68;a.fillStyle=i<0?'#85859d':'white';a.fillText(label(k,i),x,y+row*.67,left-x-4)
 for(let j=0;j<bars*beats*4;j++){
 let on=eventAt(k,i,j%(beats*4))
 a.fillStyle=on?colors[k]:j%4===0?'#48485e':'#2a2a3b'
 a.fillRect(left+j*unit,y+3,Math.max(1,unit-.8),row-6)
 }
 })
 a.fillStyle='white';a.fillRect(left+pos*4*unit,0,2,h)
 if(active)requestAnimationFrame(draw)
}
mix=Array(8).fill(-1);bars=beats=4;draw();window.onresize=()=>{if(!active)draw()}
