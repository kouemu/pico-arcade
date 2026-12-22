const $ = s => document.querySelector(s);
const icons={
 heart:"M12 21 3 12C-3 4 7 0 12 6 17 0 27 4 21 12Z",
 play:"M5 3 21 12 5 21Z",arrow:"M4 12H20M13 5L20 12 13 19",
 pad:"M7 5H17Q21 5 22 14T16 17L15 16H9L8 17Q1 24 2 14T7 5ZM6 11H10M8 9V13M15 12h.3M18 10h.3"
};
function icon(name){
 return '<svg viewBox="0 0 24 24" aria-hidden="true" fill="'+(name==='play'?'currentColor':'none')+'" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="2"><path d="'+icons[name]+'"/></svg>';
}
document.querySelectorAll('i').forEach(i=>i.innerHTML=icon(i.dataset.icon));
let fav=new Set(), saved=false, filter='すべて', current=0;
try{fav=new Set(JSON.parse(localStorage.picoFavorites||'[]'))}catch{}
const url=g=>g.id+'.html';
const art=(g,wide=false)=>g.id+(g.svg?'.svg':wide||g.id==='slot-slot-slot'?'-wide.png':'.png');
function show(i){
 current=(i+games.length)%games.length;
 const g=games[current];
 $('#banner').src=art(g,true);
 $('h1').innerHTML=g.title.replace('//','<span>//</span>');
 $('#desc').textContent=g.desc;
 $('#play').href=url(g);
 $('#dots').replaceChildren();
 games.forEach((game,n)=>{
  const dot=document.createElement('button');
  dot.ariaLabel=game.title;
  dot.classList.toggle('active',current===n);
  dot.onclick=()=>show(n);
  $('#dots').append(dot);
 });
}
$('#prev').onclick=()=>show(current-1);
$('#next').onclick=()=>show(current+1);
function render(){
 $('#home').classList.toggle('active',!saved);
 $('#saved').classList.toggle('active',saved);
 $('#sectionTitle').textContent=saved?'お気に入り':'ゲーム一覧';
 $('#hero').hidden=saved;
 $('#filters').replaceChildren();
 for(const label of ['すべて','スマホ対応','PC専用']){
  const b=document.createElement('button');
  b.textContent=label;
  b.classList.toggle('active',filter===label);
  b.onclick=()=>{filter=label;render()};
  $('#filters').append(b);
 }
 $('#cards').replaceChildren();
 for(const g of games){
  const liked=fav.has(g.id);
  if(saved&&!liked||filter!=='すべて'&&g.mobile!==(filter==='スマホ対応'))continue;
  const card=document.createElement('article');
  card.style.setProperty('--tag',g.color);
  card.innerHTML='<a class="tile" href="'+url(g)+'"><img alt="" src="'+art(g)+'"><div class="info"><div><small>'+g.genre+'<em>'+(g.mobile?'PC・スマホ対応':'PC専用')+'</em></small>'+g.title+'</div><i>'+icon('arrow')+'</i></div></a><button class="fav" aria-label="'+g.title+' お気に入り">'+icon('heart')+'</button>';
  card.querySelector('.tile img').style.aspectRatio='5 / 2';
  const heart=card.querySelector('button');
  heart.classList.toggle('active',liked);
  heart.setAttribute('aria-pressed',liked);
  heart.onclick=()=>{
   if(liked)fav.delete(g.id);else fav.add(g.id);
   try{localStorage.picoFavorites=JSON.stringify([...fav])}catch{}
   render();
  };
  $('#cards').append(card);
 }
 if(!$('#cards').children.length)$('#cards').textContent=filter==='すべて'?'♡ を押すと、ここにゲームが表示されます。':'該当するゲームはありません。';
}
function switchView(on){saved=on;filter='すべて';render()}
$('#home').onclick=()=>switchView(false);
$('#saved').onclick=()=>switchView(!saved);
show(0); render();
games.slice(1).forEach(g=>{new Image().src=art(g,true)});
