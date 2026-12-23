/* MapRoam - predicted GNSS visibility. SGP4, CelesTrak GP data.
 * Not receiver status; coordinates stay on the device. */
(function(root){
'use strict';
const SYSTEMS=['GPS','GLONASS','Galileo','BeiDou','QZSS','NavIC','SBAS'];
const SOURCE='https://raw.githubusercontent.com/satvisorcom/satvisor-data/master/celestrak/json/gnss.json';
const CACHE='mr-gnss-orbits-v1', TTL=6*3600000, MAX_AGE=7*86400000;
const deg=180/Math.PI, rad=Math.PI/180;
let catalogue=null, pending=null, lastAttempt=0;
function system(name){
 const s=String(name).toUpperCase();
 if(/\bQZS|MICHIBIKI/.test(s))return 'QZSS';
 if(/IRNSS|NAVIC|^NVS-/.test(s))return 'NavIC';
 if(/GALILEO/.test(s))return 'Galileo';
 if(/BEIDOU|COMPASS/.test(s))return 'BeiDou';
 if(/GLONASS|^COSMOS|^KOSMOS/.test(s))return 'GLONASS';
 if(/\bGPS\b|NAVSTAR/.test(s))return 'GPS';
 if(/SBAS|WAAS|EGNOS|MSAS|GAGAN|SDCM|SOUTHPAN|KASS|BDSBAS|ASECNA/.test(s))return 'SBAS';
 return null;
}
function epochMs(value){
 const s=String(value||'').trim();
 return Date.parse(/(?:Z|[+-]\d{2}:\d{2})$/i.test(s)?s:s+'Z');
}
function parse(rows,source,fetched=0){
 if(!Array.isArray(rows)||!rows.length||rows.length>2000)throw Error('Invalid orbit catalogue');
 const lib=root.satellite;if(!lib)throw Error('SGP4 unavailable');
 const records=[],seen=new Set();let skipped=0;
 for(const r of rows){
  if(!r||typeof r!=='object'){skipped++;continue}
  const kind=system(r.OBJECT_NAME),epoch=epochMs(r.EPOCH),id=String(r.NORAD_CAT_ID||'');
  if(!kind||!id||!Number.isFinite(epoch)){skipped++;continue}
  if(seen.has(id)){skipped++;continue}
  try{
   const sat=lib.json2satrec(r);
   if(!sat||sat.error||!Number.isFinite(sat.jdsatepoch))throw Error('Invalid SGP4 elements');
   const orbit=lib.propagate(sat,new Date(epoch));
   if(!orbit||!orbit.position||!Number.isFinite(orbit.position.x))throw Error('Invalid SGP4 position');
   seen.add(id);records.push({id,name:String(r.OBJECT_NAME),kind,epoch,sat});
  }catch{skipped++}
 }
 if(!records.length)throw Error('No valid GNSS orbits');
 return {records, latest:Math.max(...records.map(r=>r.epoch)),skipped,source,fetched,rows};
}
function store(c){
 try{root.localStorage.setItem(CACHE,JSON.stringify({rows:c.rows,source:c.source,fetched:c.fetched}))}catch{}
}
function fromCache(){
 try{const c=JSON.parse(root.localStorage.getItem(CACHE)||'null');return c?parse(c.rows,c.source,c.fetched):null}catch{return null}
}
async function fetchJSON(url){
 const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),12000);
 try{const res=await fetch(url,{signal:ctrl.signal,cache:'default',credentials:'omit'});
 if(!res.ok)throw Error('HTTP '+res.status);return await res.json()}finally{clearTimeout(timer)}
}
function newer(a,b){return !a||b.latest>=a.latest?b:a}
async function load(){
 if(!catalogue)catalogue=fromCache();
 const now=Date.now();
 if(pending)return pending;
 if(catalogue&&catalogue.source==='online'&&now-catalogue.fetched<TTL&&catalogue.fetched<=now)return catalogue;
 if(lastAttempt&&now-lastAttempt<15*60000)return catalogue;
 lastAttempt=now;
 pending=(async()=>{
  // A bundled dated catalogue is a fallback, not a replacement for live updates.
  if(!catalogue)try{catalogue=parse(await fetchJSON('./data/gnss-orbits.json'),'bundled',0)}catch{}
  try{
   const custom=root.MAPROAM_CONFIG?.gnssOrbitUrl;
   const online=parse(await fetchJSON(custom||SOURCE),'online',Date.now());
   const chosen=newer(catalogue,online);
   catalogue=chosen;
   if(chosen===online)store(online);
  }catch{}
  return catalogue;
 })();
 try{return await pending}finally{pending=null}
}
function invert(a){
 const n=a.length,m=a.map((r,i)=>[...r,...Array.from({length:n},(_,j)=>+(i===j))]);
 for(let i=0;i<n;i++){
  let p=i;for(let j=i+1;j<n;j++)if(Math.abs(m[j][i])>Math.abs(m[p][i]))p=j;
  if(Math.abs(m[p][i])<1e-9)return null;
  [m[i],m[p]]=[m[p],m[i]];const d=m[i][i];for(let k=0;k<2*n;k++)m[i][k]/=d;
  for(let j=0;j<n;j++)if(j!==i){const d=m[j][i];for(let k=0;k<2*n;k++)m[j][k]-=d*m[i][k]}
 }
 return m.map(r=>r.slice(n));
}
function dop(list){
 // Independent clock offset for each navigation constellation. SBAS excluded.
 const a=list.filter(x=>x.kind!=='SBAS'),kinds=[...new Set(a.map(x=>x.kind))],n=3+kinds.length;
 if(!kinds.length||a.length<n)return null;
 const normal=Array.from({length:n},()=>Array(n).fill(0));
 for(const x of a){
  const az=x.az*rad,el=x.el*rad,h=[Math.cos(el)*Math.sin(az),Math.cos(el)*Math.cos(az),Math.sin(el),...kinds.map(k=>+(k===x.kind))];
  for(let i=0;i<n;i++)for(let j=0;j<n;j++)normal[i][j]+=h[i]*h[j];
 }
 const inv=invert(normal);if(!inv)return null;
 const E=inv[0][0],N=inv[1][1],U=inv[2][2];
 if([E,N,U].some(v=>!Number.isFinite(v)||v<0))return null;
 return {hdop:Math.sqrt(E+N),vdop:Math.sqrt(U),pdop:Math.sqrt(E+N+U)};
}
function predict(c,lat,lon,now=new Date()){
 if(!c||!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>90||Math.abs(lon)>180)return null;
 const time=now.getTime(),lib=root.satellite,gmst=lib.gstime(now);
 const obs={latitude:lat*rad,longitude:lon*rad,height:0};
 const counts=Object.fromEntries(SYSTEMS.map(k=>[k,{available:0,horizon:0,mask:0}]));
 let excluded=c.skipped,oldest=null,latest=null;const visible=[];
 for(const r of c.records){
  if(time-r.epoch>MAX_AGE||r.epoch-time>86400000){excluded++;continue}
  try{
   const p=lib.propagate(r.sat,now);
   if(!p||!p.position||!Number.isFinite(p.position.x))throw Error();
   const look=lib.ecfToLookAngles(obs,lib.eciToEcf(p.position,gmst));
   const el=look.elevation*deg,az=(look.azimuth*deg+360)%360;
   if(!Number.isFinite(el)||!Number.isFinite(az))throw Error();
   counts[r.kind].available++;
   oldest=oldest==null?r.epoch:Math.min(oldest,r.epoch);latest=latest==null?r.epoch:Math.max(latest,r.epoch);
   if(el>=0){counts[r.kind].horizon++;visible.push({id:r.id,name:r.name,kind:r.kind,el,az});if(el>=10)counts[r.kind].mask++}
  }catch{excluded++}
 }
 const usable=Object.values(counts).reduce((x,y)=>x+y.available,0);
 return {counts,visible,usable,excluded,oldest,latest,horizon:visible.length,mask:visible.filter(x=>x.el>=10).length,dop:dop(visible.filter(x=>x.el>=10))};
}
root.MRGNSS={SYSTEMS,load,predict,parse,get catalogue(){return catalogue},source:SOURCE};
})(typeof window!=='undefined'?window:globalThis);
