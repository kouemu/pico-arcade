const thread='kouemu/pico-arcade',anchor='0e3a9dbe9bc10461c7132bd106f346285c9cfd06'
$('intro').insertAdjacentHTML('beforeend',`<div id="scores">
<div class="row"><small id="best"></small><button id="retry">再同期</button></div>
<p id="sync">サーバーに接続中…</p><p>成功（素点＋10） × 100 ＋ 生存クール × 10（終了クールを除く）</p>
<nav><button id="mine">個人 TOP 10</button><button id="all">公開 TOP 10 ↻</button></nav>
<p id="notice"></p><table><thead><tr><th>順位</th><th id="who"></th><th>得点</th><th>成功</th><th>到達</th></tr></thead><tbody id="rows"></tbody></table>
<div id="share" hidden><p>公開ランキングに参加するには、下の自己ベストをコピーして<a href="https://github.com/${thread}/commit/${anchor}#comments" target="_blank" rel="noopener noreferrer">投稿欄 ↗</a>にコメントしてください。GitHubのユーザー名と記録が公開されます。</p>
<input id="code" readonly aria-label="投稿用の記録"><button id="copy">記録をコピー</button></div></div>`)
let records=[],pending=[],world=[],globalView=false,notice='',owner='',busy=false
const points=r=>100*r.h+10*(r.n-1),order=(a,b)=>points(b)-points(a)||b.h-a.h||a.t-b.t
const speeds=[80,100,116,132,150,174]
function valid(r){return r&&speeds.includes(r.b)&&Number.isInteger(r.n)&&r.n>=3&&r.n<=999999&&Number.isInteger(r.h)&&r.h>=0&&r.h<=r.n-3&&Number.isSafeInteger(r.t)&&r.t>0&&r.t<8640000000000000}
function topScores(list){
 let unique=[...new Map(list.filter(valid).map(r=>[r.t,r])).values()].sort(order)
 return speeds.flatMap(b=>unique.filter(r=>r.b===b).slice(0,10))
}
function renderBoard(){
 let b=+$('speed').value,local=records.filter(r=>r.b===b),best=local[0]
 $('best').textContent=b+' BPM · BEST '+(best?points(best):'—')
 $('share').hidden=!best
 $('code').value=best?['PHRASE-LAB',b,best.n,best.h,points(best)].join(' '):''
 $('mine').className=globalView?'':'on';$('all').className=globalView?'on':''
 $('who').textContent=globalView?'GitHub':'日付'
 let rows=globalView?world.filter(r=>r.b===b).slice(0,10):local
 $('notice').textContent=globalView?notice:rows.length?'':'このBPMの記録はまだありません。'
 $('rows').replaceChildren()
 rows.forEach((r,j)=>{
 let tr=$('rows').insertRow()
 for(let value of [j+1,r.user||new Date(r.t).toLocaleDateString('ja-JP'),points(r),r.h,r.n])tr.insertCell().textContent=value
 })
}
async function synchronize(){
 if(busy)return
 busy=true;$('retry').disabled=true;$('sync').textContent='同期中…'
 try{
 let id=await PicoSave.identify()
 if(!id||owner&&owner!==id)throw Error('id')
 owner=id
 let api=PicoSave.game('phrase-lab',id)
 for(let i=0;i<5;i++){
 let {rev,data}=await api.read(),remote=data?JSON.parse(data):[]
 if(!Array.isArray(remote)||!remote.every(valid))throw Error('data')
 let batch=pending.slice()
 records=topScores(remote.concat(batch));renderBoard()
 if(batch.length){
 try{await api.write(rev,JSON.stringify(records))}catch(e){if(e.status===409)continue;throw e}
 pending.splice(0,batch.length)
 }
 if(!pending.length){$('sync').textContent='個人ランキングをサーバーと同期済み';return}
 }
 throw Error('busy')
 }catch(e){$('sync').textContent=owner&&PicoSave.current()!==owner?'IDが変わりました。再読み込みしてください。':pending.length?'未保存です。ページを閉じずに再同期してください。':'同期できません。通信とセーブIDを確認してください。'}
 finally{busy=false;$('retry').disabled=false}
}
function recordScore(b,n,h){
 let r={b,n,h,t:Date.now()}
 pending.push(r);records=topScores(records.concat(r));globalView=false;$('speed').value=b
 $('title').textContent='GAME OVER · '+points(r)+' pt'
 renderBoard();synchronize()
}
$('mine').onclick=()=>{globalView=false;renderBoard()}
$('all').onclick=async()=>{
 globalView=true;notice='公開記録を取得中…';$('all').disabled=true;renderBoard()
 try{
 let entries=[]
 for(let page=1;;page++){
 let response=await fetch('https://api.github.com/repos/'+thread+'/commits/'+anchor+'/comments?per_page=100&page='+page,{credentials:'omit',signal:AbortSignal.timeout(12000)})
 if(!response.ok)throw Error()
 let comments=await response.json()
 for(let c of comments){
 let m=/^PHRASE-LAB (\d+) (\d+) (\d+) (\d+)$/.exec(c.body.trim())
 if(!m||!c.user)continue
 let r={user:c.user.login,b:+m[1],n:+m[2],h:+m[3],t:Date.parse(c.created_at)}
 if(valid(r)&&points(r)===+m[4])entries.push(r)
 }
 if(comments.length<100)break
 }
 let seen=new Set()
 world=entries.sort(order).filter(r=>{let k=r.b+':'+r.user;if(seen.has(k))return false;seen.add(k);return true})
 notice='GitHub投稿制・自己申告。各プレイヤーの最高得点を集計。'
 }catch{notice='取得できませんでした。時間をおいて再度お試しください。'}
 finally{$('all').disabled=false;renderBoard()}
}
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText($('code').value);$('copy').textContent='コピー済み';setTimeout(()=>$('copy').textContent='記録をコピー',1800)}catch{$('code').select()}}
$('speed').onchange=renderBoard;$('retry').onclick=synchronize
window.addEventListener('online',synchronize)
renderBoard();synchronize()
