"use strict";
// PICO ARCADE save protocol v1. Reuse this file on the same origin.
const PicoSave=(()=>{
  const endpoint="https://222.228.43.204/v1";
  const deviceKey="pico.device.v1",idKey="pico.id.v1",issuedKey="pico.new.attempt.v1";
  const validId=id=>typeof id==="string" && /^[0-9]{12}$/.test(id);
  const revision=s=>typeof s==="string" && /^[0-9]{1,64}$/.test(s);
  const bytes=s=>new TextEncoder().encode(s).length;
  const current=()=>localStorage.getItem(idKey)||"";
  const error=status=>Object.assign(new Error("Save API"),{status});
  const lock=fn=>navigator.locks.request("pico.id.v1",fn);
  async function request(op,...fields){
    const dev=localStorage.getItem(deviceKey);
    if(!/^[A-Za-z0-9_-]{16,64}$/.test(dev||"")) throw error("device");
    const body=[op,dev,...fields].join("\n");
    if(bytes(body)>16600) throw error(413);
    const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),15000);
    try{
      const response=await fetch(endpoint,{method:"POST",credentials:"omit",redirect:"error",
        referrerPolicy:"no-referrer",cache:"no-store",signal:ctl.signal,
        headers:{"Content-Type":"text/plain;charset=UTF-8"},body});
      if(response.status!==(op==="new"?201:200)) throw error(response.status);
      const text=await response.text();
      if(bytes(text)>16600) throw error("invalid");
      return text;
    }finally{clearTimeout(timer);}
  }
  function ensureDevice(){
    if(!localStorage.getItem(deviceKey)) localStorage.setItem(deviceKey,crypto.randomUUID());
  }
  function identify(force=false){
    return lock(async()=>{
      if(!localStorage.getItem(deviceKey)) localStorage.setItem(deviceKey,crypto.randomUUID());
      if(current()){
        if(!validId(current())) throw error("invalid");
        return current();
      }
      if(!force && localStorage.getItem(issuedKey)) return "";
      localStorage.setItem(issuedKey,"1");
      const id=await request("new");
      if(!validId(id)) throw error("invalid");
      localStorage.setItem(idKey,id);
      return id;
    });
  }
  function game(name,id){
    if(!/^[A-Za-z0-9_-]{1,64}$/.test(name)||!validId(id)) throw error("invalid");
    const check=()=>{if(current()!==id) throw error("changed");};
    async function read(){
      check();
      let raw;
      try{raw=await request("get",id,name);}
      catch(e){if(e.status===404) return {rev:"0",data:null};throw e;}
      check();
      const pos=raw.indexOf("\n"),rev=raw.slice(0,pos),data=raw.slice(pos+1);
      if(pos<1||!revision(rev)||!data||data.includes("\0")||bytes(data)>16384) throw error("invalid");
      return {rev,data};
    }
    function write(rev,data){
      return lock(async()=>{
        check();
        if(!revision(rev)||!data||data.includes("\0")) throw error("invalid");
        if(bytes(data)>16384) throw error(413);
        const next=await request("put",id,name,rev,data);
        if(!revision(next)) throw error("invalid");
        check();
        return next;
      });
    }
    return {read,write};
  }
  function change(oldId,id,canSwitch){
    if(!validId(id)) throw error("invalid");
    return lock(async()=>{
      if(current()!==oldId) throw error("changed");
      ensureDevice();
      if(!canSwitch()) throw error("pending");
      const result=await request("sync",id);
      if(result!==id) throw error("invalid");
      if(!canSwitch()) throw error("pending");
      localStorage.setItem(idKey,id);
    });
  }
  return {identify,game,change,validId,current,bytes,error,idKey};
})();
