"use strict";
const BitSave=(()=>{
  const game="bit-reboot-survivors",legacy=game+"-profile-1";
  const api=PicoSave,invalid=()=>{throw api.error("invalid");};
  const object=x=>x!==null && typeof x==="object" && !Array.isArray(x);
  const integer=(n,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
  const finite=(x,max=1e10)=>Number.isFinite(x)&&Math.abs(x)<=max;
  function validate(p){
    if(!object(p)||!object(p.owned)||!object(p.build)||!object(p.progress)||
       ![p.credits,p.best,p.clears,p.runs].every(x=>integer(x))||!integer(p.character,9)||
       !["standard","guided"].includes(p.difficulty)||typeof p.sound!=="boolean"||
       !PART_INDEX.board.has(p.build.board)||!Array.isArray(p.build.os)||
       !p.build.os.every(x=>x==null||Object.hasOwn(SYSTEMS,x))) invalid();
    for(const [k,v] of Object.entries(p.progress)){
      if(k==="proxy" && v===null) continue;
      if(!finite(v)||v<0) invalid();
    }
    for(const key of Object.keys(PART_INDEX)){
      if(!object(p.owned[key])||Object.entries(p.owned[key]).some(([id,n])=>!PART_INDEX[key].has(id)||!integer(n))) invalid();
      if(key!=="board"&&(!Array.isArray(p.build[key])||p.build[key].length>12||
        p.build[key].some(id=>id!=null&&!PART_INDEX[key].has(id)))) invalid();
    }
    const r=p.checkpoint;
    if(r==null) return;
    if(!object(r)||!object(r.basic)||!Object.hasOwn(SYSTEMS,r.basic.id)||!integer(r.basic.level,6)||!r.basic.level||
       !finite(r.time,1e8)||!integer(r.level,1e6)||!r.level||!finite(r.xp,1e7)||r.xp<0||
       !finite(r.spawnDebt,100)||!integer(r.seed)||!object(r.stats)||!object(r.hero)||
       !finite(r.hero.x,1000)||!finite(r.hero.y,1000)||!integer(r.stats.capacity,10000)||
       !STAT_KEYS.every(k=>finite(r.stats[k],1e8))) invalid();
    for(const key of ["skills","weapons","enemies","shots","drops","bullets","options","mines"]){
      if(!Array.isArray(r[key])||r[key].length>5000||!r[key].every(object)) invalid();
    }
    for(const key of ["kills","coins","bossKills","bossIndex","pending","boxes","nextId","wave"]){
      if(!integer(r[key])) invalid();
    }
    if(!finite(r.basic.left)||!finite(r.hero.angle)||!finite(r.hero.hp)||!finite(r.hero.inv)||
       !finite(r.hero.shield)||!finite(r.rareAt)||!finite(r.catAt)||typeof r.endless!=="boolean"||
       (r.record && (!object(r.record)||r.record.unlocked&&!Array.isArray(r.record.unlocked)))) invalid();
    for(const key of ["enemies","drops","bullets","shots","mines"]){
      if(r[key].some(e=>!finite(e.x,1e6)||!finite(e.y,1e6))) invalid();
    }
    if(!object(r.record)||!finite(r.record.wall)||!integer(r.record.legacy)||!integer(r.record.packets)||
       !integer(r.record.bugs)||(r.record.attacks!==null&&!integer(r.record.attacks))) invalid();
    if(r.drops.some(d=>!["xp","coin","box","heal"].includes(d.type)||!finite(d.value,1e7))||
       r.enemies.some(e=>!Object.hasOwn(ENEMIES,e.type)||!finite(e.hp)||!finite(e.speed)||!finite(e.r,200))||
       r.options.some(o=>o.weapon&&!Object.hasOwn(WEAPONS,o.id))||
       r.skills.some(s=>!Object.hasOwn(SKILLS,s.kind))||
       r.weapons.some(w=>!Object.hasOwn(WEAPONS,w.id)||!integer(w.level,6)||!w.level)||
       r.shots.some(s=>!Array.isArray(s.used))||r.options.length>5||
       (r.state!=="play"&&!r.options.length)||!restoreRun(r)) invalid();
  }
  // For large waves omit values exactly reproducible from the spawn parameters.
  function enemyDefaults(r,e){
    if(!Object.hasOwn(ENEMIES,e.type)||!finite(e.scale)||!integer(e.size,2)) invalid();
    return baseEnemy({nextId:e.id,time:e.born,stats:r.stats,enemies:[]},e.type,e.x,e.y,e.scale,e.size);
  }
  function compactProfile(p){
    const copy=structuredClone(p),r=copy.checkpoint;
    if(!r) return copy;
    for(const e of r.enemies){
      const base=enemyDefaults(r,e);
      for(const k of ["hp","maxHp","speed","atk","r","freq","crit","critDamage","def","block","dead","target","wait","phase","hit","angle"]){
        if(e[k]===base[k]) delete e[k];
      }
    }
    for(const list of [r.enemies,r.shots,r.bullets,r.mines,r.drops]){
      for(const item of list) for(const k of ["x","y","vx","vy","age","phase","angle","life","wait","hit","born"]){
        if(Number.isFinite(item[k])) item[k]=Math.round(item[k]*100)/100;
      }
    }
    return copy;
  }
  async function pack(p){
    const plain=JSON.stringify({schema:1,profile:p});
    if(api.bytes(plain)<=16384) return plain;
    if(typeof CompressionStream!=="undefined"){
      for(const compact of [false,true]){
        const json=JSON.stringify(compact?compactProfile(p):p);
        const stream=new Blob([json]).stream().pipeThrough(new CompressionStream("gzip"));
        const data=new Uint8Array(await new Response(stream).arrayBuffer());
        if(data.length>12225) continue;
        const encoded=JSON.stringify({schema:1,compact,gzip:btoa(String.fromCharCode(...data))});
        if(api.bytes(encoded)<=16384) return encoded;
      }
    }
    // Never drop the full checkpoint from local storage.
    const small=JSON.stringify({schema:1,localCheckpoint:true,profile:{...p,checkpoint:null}});
    if(!p.checkpoint||api.bytes(small)>16384) throw api.error(413);
    return small;
  }
  async function unpack(data){
    try{
      const doc=JSON.parse(data);
      if(doc.schema!==1) invalid();
      let p=doc.profile;
      if(typeof doc.gzip==="string"){
        const raw=Uint8Array.from(atob(doc.gzip),ch=>ch.charCodeAt(0));
        const reader=new Blob([raw]).stream().pipeThrough(new DecompressionStream("gzip")).getReader();
        const chunks=[];let total=0;
        for(;;){
          const {done,value}=await reader.read();
          if(done) break;
          total+=value.length;
          if(total>2000000){await reader.cancel();invalid();}
          chunks.push(value);
        }
        p=JSON.parse(await new Blob(chunks).text());
      }
      if(doc.compact && p.checkpoint){
        const r=p.checkpoint;
        if(!Array.isArray(r.enemies)||r.enemies.length>5000) invalid();
        r.enemies=r.enemies.map(e=>({...enemyDefaults(r,e),...e}));
      }
      validate(p);
      return p;
    }catch{invalid();}
  }
  const el=id=>document.getElementById(id);
  let retryTimer,backoff=15000,missingId=false;
  let id="",client=null,entry=null,ready=false,conflict=null,writing=null,timer,needsRead=true,changing=false;
  const cacheKey=()=> "pico.save.v1."+game+"."+id;
  function status(message){
    el("save-status").textContent=message;
    el("save-id").value=id;
    el("identity").hidden=!id;
    el("issue-id").hidden=!!id;
    el("retry-save").hidden=!id;
    el("collision").hidden=!conflict;
    el("use-cloud").disabled=!conflict?.profile;
    if(conflict) el("local-info").textContent=summary(entry.profile);
  }
  function report(e){
    missingId=e.status===404;
    if(e.status==="changed"){location.reload();return;}
    if(client && !conflict && (!e.status || [429,500,503].includes(e.status))){
      clearTimeout(retryTimer);
      retryTimer=setTimeout(()=>{
        if(ready && needsRead && !changing && !conflict && entry?.dirty) flush();
      },backoff);
      backoff=Math.min(300000,backoff*2);
    }
    const errors={400:"送信形式を確認してください。",404:"保存先IDを確認してください。",413:"保存容量を超えました。",
      429:"利用制限中です。時間を置いて再試行してください。",500:"サーバーのデータ検査に失敗しました。",
      503:"保存サーバーは現在利用できません。",507:"保存サーバーの空きがありません。",
      invalid:"保存データの形式を確認できません。",device:"端末IDを確認してください。"};
    status((errors[e.status]||"通信できません。")+" 端末の記録を保持しています。");
  }
  function persist(){
    if(id && id===api.current()) localStorage.setItem(cacheKey(),JSON.stringify(entry));
  }
  function save(p){
    if(!ready) return;
    if(!navigator.locks || !crypto.randomUUID){localStorage.setItem(legacy,JSON.stringify(p));return;}
    if(api.current()!==id){location.reload();return;}
    if(!id){localStorage.setItem(legacy,JSON.stringify(p));status("端末に保存済み ・ ID未設定");return;}
    entry.profile=JSON.parse(JSON.stringify(p));
    entry.dirty=true;
    persist();
    if(conflict){status("記録が競合しています。使用する記録を選んでください。");return;}
    if(needsRead){status("端末に保存済み ・ サーバーへの送信待ち");return;}
    status("保存待ち…");
    clearTimeout(timer);
    timer=setTimeout(flush,350);
  }
  function summary(p){
    return p?("クリア "+p.clears+"回 ・ "+p.credits+" CR ・ "+(p.checkpoint?"中断あり":"中断なし")):"未保存";
  }
  async function reconcile(initial=false,forceChoice=false){
    const remote=await client.read();
    const p=remote.data===null?null:await unpack(remote.data);
    if(!initial && !entry.dirty && remote.rev!==entry.rev){
      // Never replace a running dive under the player.
      if(!forceChoice && remote.data!==null){location.reload();return;}
      if(!remote.data) throw api.error(404);
    }
    if((entry.dirty || forceChoice) && (forceChoice || remote.rev!==entry.rev)){
      const original=entry.profile;
      if(!forceChoice && remote.data===await pack(original) && entry.profile===original){
        entry.rev=remote.rev;entry.dirty=false;entry.partial=!!JSON.parse(remote.data).localCheckpoint;
      }else{
        conflict={...remote,profile:p};
        el("local-info").textContent=summary(entry.profile);
        el("remote-info").textContent=summary(p);
        status("保存先に別の記録があります。ホームで使用する記録を選んでください。");
        return;
      }
    }else if(!entry.dirty && initial){
      if(p && (remote.rev!==entry.rev || !entry.partial)){
        entry={rev:remote.rev,dirty:false,profile:p,partial:!!JSON.parse(remote.data).localCheckpoint};
      }else if(!p){
        if(entry.rev!=="0") throw api.error(404);
        entry.dirty=true;
      }
    }
    needsRead=false;
    persist();
    if(!entry.dirty) savedStatus();
  }
  function savedStatus(){
    missingId=false;backoff=15000;clearTimeout(retryTimer);
    status(entry.partial?"記録を同期済み ・ 容量超過のため中断データは元の端末のみ":"サーバーと同期済み");
  }
  async function drain(){
    if(!client||conflict) return;
    if(needsRead) await reconcile();
    while(entry.dirty && !conflict){
      const snapshot=entry.profile;
      const data=await pack(snapshot);
      if(snapshot!==entry.profile) continue;
      status("サーバーに保存中…");
      try{entry.rev=await client.write(entry.rev,data);}
      catch(e){
        needsRead=true;
        if(e.status===409){await reconcile(false,true);return;}
        throw e;
      }
      entry.partial=!!JSON.parse(data).localCheckpoint;
      entry.dirty=entry.profile!==snapshot;
      persist();
      if(!entry.dirty) savedStatus();
    }
  }
  function flush(){
    clearTimeout(timer);
    if(!writing) writing=drain().catch(e=>{needsRead=true;report(e);}).finally(()=>{writing=null;});
    return writing;
  }
  function adoptRemote(){
    if(!conflict?.profile || changing) return;
    entry={rev:conflict.rev,dirty:false,profile:conflict.profile,partial:!!JSON.parse(conflict.data).localCheckpoint};
    persist();location.reload();
  }
  async function switchTo(next){
    if(changing) return;
    if(next!==null && !api.validId(next)){status("IDは半角数字12桁で入力してください。");return;}
    if(conflict){status("先に使用する記録を選択してください。");return;}
    changing=true;
    document.body.inert=true;
    try{
      if(id){
        await flush();
        if(conflict) return;
        if(entry.dirty){
          if(!missingId){status("未送信の記録があります。保存を完了してから切り替えてください。");return;}
          if(!confirm("現在の保存先が見つかりません。未送信の記録は元のIDで端末に残ります。別のIDに切り替えますか？")) return;
        }
      }
      status("接続中…");
      if(next===null) await api.identify(true);
      else{
        await api.change(id,next);
        // An explicit ID switch never merges an unlinked browser's progress.
        if(!id && !localStorage.getItem(legacy+".owner")) localStorage.setItem(legacy+".owner","unlinked");
      }
      location.reload();
    }catch(e){
      if(e.status===404) status("IDが存在しないか、一度も保存されていません");
      else report(e);
    }finally{changing=false;document.body.inert=false;}
  }
  function wire(){
    el("change-id").onsubmit=e=>{e.preventDefault();switchTo(el("other-id").value);};
    el("issue-id").onclick=()=>switchTo(null);
    el("retry-save").onclick=async()=>{
      if(conflict) return;
      if(writing) await writing;
      needsRead=true;await flush();
    };
    el("use-cloud").onclick=adoptRemote;
    el("use-local").onclick=()=>{
      if(!conflict) return;
      entry.rev=conflict.rev;entry.dirty=true;conflict=null;needsRead=false;
      persist();status("保存待ち…");flush();
    };
    el("copy-id").onclick=async()=>{
      try{await navigator.clipboard.writeText(id);el("copy-id").textContent="コピー済み";}
      catch{el("save-id").focus();el("save-id").select();}
    };
    window.addEventListener("storage",event=>{
      if(event.key===api.idKey && ready && api.current()!==id) location.reload();
    });
    window.addEventListener("pageshow",event=>{if(event.persisted && ready && api.current()!==id) location.reload();});
    window.addEventListener("online",()=>{if(ready && id && needsRead && entry?.dirty) flush();});
    window.addEventListener("pagehide",()=>{if(ready && entry?.dirty && !needsRead) flush();});
  }
  async function start(){
    wire();
    document.body.inert=true;
    let local=null;
    try{
      local=localStorage.getItem(legacy);
      if(!navigator.locks || !crypto.randomUUID){
        el("change-id").hidden=true;
        status("サーバー同期にはHTTPS対応のブラウザーが必要です。");
        el("issue-id").hidden=true;
        return local;
      }
      id=await api.identify();
      if(!id){status("ID未設定 ・ 既存IDを入力するか新規発行してください。");return local;}
      client=api.game(game,id);
      const cached=localStorage.getItem(cacheKey());
      const owner=localStorage.getItem(legacy+".owner");
      const migrate=!!local&&(!owner||owner===id)&&!cached;
      entry=cached?JSON.parse(cached):{rev:"0",dirty:migrate,profile:migrate?loadProfile(local):blankProfile()};
      if(!owner && local) localStorage.setItem(legacy+".owner",id);
      if(migrate && entry.profile.checkpoint) entry.profile.checkpoint=snapshotRun(restoreRun(entry.profile.checkpoint));
      status("記録を読み込み中…");
      await reconcile(true);
      if(entry.dirty&&!conflict) flush();
      return JSON.stringify(entry.profile);
    }catch(e){
      report(e);
      return id?JSON.stringify(entry?.profile||null):local;
    }finally{
      ready=true;document.body.inert=false;el("connecting").hidden=true;
    }
  }
  return {start,save};
})();
