'use strict';
const MRHeight=(()=>{
const cache=new Map();
const local=['localhost','127.0.0.1','::1','[::1]'].includes(location.hostname);
const cfg=window.MAPROAM_CONFIG||{};
const sources=Array.isArray(cfg.demProviders)&&cfg.demProviders.length?cfg.demProviders:local&&cfg.enableLocalDemoDEM?[{url:'https://api.open-meteo.com/v1/elevation?latitude={lat}&longitude={lon}',name:'Open-Meteo / Copernicus GLO-90 (local test)',kind:'elevation'}]:[];
const key=p=>p.lat.toFixed(5)+','+p.lon.toFixed(5);
const cached=p=>{const v=cache.get(key(p));return v&&Date.now()-v.time<3600000?v:null};
async function query(p){const v=cached(p);if(v)return v;if(!sources.length)throw Error('DEM provider not configured for deployment');for(const s of sources){const ctrl=new AbortController(),tm=setTimeout(()=>ctrl.abort(),8000);try{const u=s.url.replace('{lat}',p.lat.toFixed(8)).replace('{lon}',p.lon.toFixed(8)),r=await fetch(u,{signal:ctrl.signal});if(!r.ok)throw Error('HTTP '+r.status);const j=await r.json(),v=s.kind==='topodata'?j.results?.[0]?.elevation:Array.isArray(j.elevation)?j.elevation[0]:j.elevation;if(typeof v!=='number'||!Number.isFinite(v))throw Error('No DEM value');const found={dem:v,source:s.name,time:Date.now()};cache.set(key(p),found);if(cache.size>500)cache.delete(cache.keys().next().value);return found}catch(e){console.warn('DEM:',e.message)}finally{clearTimeout(tm)}}throw Error('DEM unavailable')}
return {query,cached,key,configured:sources.length>0};
})();
