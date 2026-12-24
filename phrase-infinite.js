let slot=null,serial=0
const initialTitle=$('title').textContent,initialHelp=$('result').innerHTML
function validSlot(d){
 const ints=a=>Array.isArray(a)&&a.every(Number.isSafeInteger)
 const track=t=>Number.isInteger(t)&&t>=0&&t<tracks.length
 const sound=(t,i)=>Number.isInteger(i)&&i>=-1&&i<names[t].length
 return d&&d.bpm===+$('speed').value&&ints([d.pp,d.n,d.hits,d.lastGrade])&&d.n>=1&&d.hits>=0&&d.hits<d.n&&
 [4,5].includes(d.bars)&&[3,4].includes(d.beats)&&ints(d.mix)&&d.mix.length===tracks.length&&d.mix.every((i,t)=>sound(t,i))&&
 ints(d.stock)&&d.stock.length===fx.length&&d.stock.every(v=>v>=0)&&ints(d.deck)&&d.deck.every(track)&&
 Array.isArray(d.options)&&[3,4,5].includes(d.options.length)&&d.options.every(o=>o&&track(o.t)&&sound(o.t,o.i)&&sound(o.t,o.g)&&Number.isInteger(o.f)&&o.f>=0&&o.f<fx.length&&o.score===grade(o.t,o.i,o.g))&&d.options.some(o=>o.score===10)
}
function previewMode(){
 const inf=$('mode').value==='infinite'
 $('scores').hidden=inf
 $('slot').hidden=$('reloadSlot').hidden=!inf
 $('resumeSlot').hidden=true
 $('play').disabled=false
 $('play').textContent=inf?'新規開始 ▶':'セッション開始 ▶'
 $('pp').hidden=inf;$('pp').value=80;$('pts').textContent=(inf?0:80)+' PP'
 $('title').textContent=inf?'∞ 無敵モード':initialTitle
 $('result').innerHTML=inf?'0 PPから開始。マイナスでもゲームオーバーなし。<br>各クール開始時にBPM別で自動保存。通常ランキングには影響しません。':initialHelp
 $('round').textContent='SESSION / 00';$('tempo').textContent='PRODUCER PUZZLE'
 mix=Array(tracks.length).fill(-1);bars=beats=4;draw()
}
async function loadSlot(){
 if(active)return
 const tag=++serial
 previewMode()
 if($('mode').value!=='infinite')return
 $('play').disabled=true;$('slot').textContent='無敵モードの記録を確認中…'
 const speed=+$('speed').value
 try{
 const id=await PicoSave.identify()
 if(!id)throw Error()
 const api=PicoSave.game('phrase-infinite-'+speed,id)
 const {rev,data}=await api.read()
 if(tag!==serial)return
 const saved=data?JSON.parse(data):null
 if(data&&!validSlot(saved))throw Error()
 slot={api,rev,saved}
 $('slot').textContent=saved?speed+' BPM ｜ 第'+saved.n+'クール ｜ '+saved.pp+' PP ｜ '+(saved.hits*100+(saved.n-1)*10)+' pt':speed+' BPM ｜ 記録なし'
 $('resumeSlot').hidden=!saved;$('play').disabled=false
 }catch{
 if(tag!==serial)return
 slot=null;$('slot').textContent='記録を取得できません。再同期するか、保存なしで遊べます。'
 $('play').disabled=false;$('play').textContent='保存なしで開始'
 }
}
async function flushSlot(s){
 if(s.busy||!s.pending||s.conflict)return
 s.busy=true
 try{
 while(s.pending){
 const d=s.pending
 $('saveState').textContent='保存中…'
 s.rev=await s.api.write(s.rev,JSON.stringify(d))
 s.saved=d
 if(s.pending===d)s.pending=null
 $('saveState').textContent='第'+d.n+'クール 保存済み'
 }
 }catch(e){
 s.conflict=e.status===409||e.status==='changed'
 $('saveState').textContent=s.conflict?'他の保存と競合・未保存':'未保存・次回再試行'
 }finally{s.busy=false}
}
function checkpoint(){
 if(!slot){$('saveState').textContent='保存なし';return}
 slot.pending=structuredClone({bpm,pp,n,hits,mix,stock,bars,beats,lastGrade,deck,options})
 flushSlot(slot)
}
$('play').onclick=()=>{
 if($('mode').value==='infinite'&&slot?.saved&&!confirm('このBPMの無敵モードの続きは、新しい記録で上書きされます。開始しますか？'))return
 beginSession(null)
}
$('resumeSlot').onclick=()=>{if(slot?.saved)beginSession(slot.saved)}
$('backSlot').onclick=async()=>{
 if(!paused)$('pause').click()
 $('backSlot').disabled=$('pause').disabled=true
 if(slot){
 while(slot.busy)await new Promise(r=>setTimeout(r,80))
 if(slot.pending)await flushSlot(slot)
 }
 $('backSlot').disabled=$('pause').disabled=false
 if(slot?.pending&&!confirm('最新の記録は未保存です。中断してメニューに戻りますか？'))return
 active=false;immortal=false
 $('game').hidden=$('pause').hidden=true;$('intro').hidden=false
 loadSlot()
}
$('speed').addEventListener('change',()=>{if($('mode').value==='infinite')loadSlot()})
$('mode').onchange=$('reloadSlot').onclick=loadSlot
window.addEventListener('online',()=>{if(active&&immortal&&slot)flushSlot(slot)})
