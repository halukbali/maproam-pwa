'use strict';
// Port of coordinate_tools.py: north/east UI, east/north internal.
const MRCoord=(()=>{
 const rad=Math.PI/180, R=6378137, cm3=[27,30,33,36,39,42,45],cm6=[27,33,39,45];
 const ell={GRS80:[6378137,298.257222101],INTL1924:[6378388,297]};
 const defaults={tx:-87,ty:-98,tz:-121,rx:0,ry:0,rz:0,ds:0};
 const info=s=>{if(['WGS84','TUREF','ITRF','ED50'].includes(s))return {kind:'geo',ed:s==='ED50'};if(s==='WebMercator')return {kind:'wm',ed:false};if(/^(TUREF|ITRF|ED50)[36]$/.test(s))return {kind:'tm',ed:s.startsWith('ED50'),six:s.endsWith('6')};throw Error('Unsupported CRS')};
 function finite(...a){if(!a.every(Number.isFinite))throw Error('Invalid number')}
 function valid(lat,lon){finite(lat,lon);if(Math.abs(lat)>90||Math.abs(lon)>180)throw Error('Latitude/longitude outside range')}
 function E(ed){const [a,inv]=ell[ed?'INTL1924':'GRS80'],f=1/inv,e=2*f-f*f;return {a,b:a*(1-f),e,ep:e/(1-e)}}
 function mer(p,a,e){return a*((1-e/4-3*e**2/64-5*e**3/256)*p-(3*e/8+3*e**2/32+45*e**3/1024)*Math.sin(2*p)+(15*e**2/256+45*e**3/1024)*Math.sin(4*p)-35*e**3/3072*Math.sin(6*p))}
 function check(i,c){if(!(i.six?cm6:cm3).includes(c))throw Error('Invalid central meridian')}
 function forward(lat,lon,c,i){valid(lat,lon);check(i,c);if(Math.abs(lat)>=90||Math.abs(lon-c)>6||lat<0)throw Error('Outside supported Turkey TM domain');const {a,e,ep}=E(i.ed),p=lat*rad,co=Math.cos(p),si=Math.sin(p),t=Math.tan(p)**2,C=ep*co**2,A=co*(lon-c)*rad,n=a/Math.sqrt(1-e*si**2),k=i.six?.9996:1;return [500000+k*n*(A+(1-t+C)*A**3/6+(5-18*t+t*t+72*C-58*ep)*A**5/120),k*(mer(p,a,e)+n*Math.tan(p)*(A*A/2+(5-t+9*C+4*C*C)*A**4/24+(61-58*t+t*t+600*C-330*ep)*A**6/720))]}
 function inverse(x,y,c,i){finite(x,y);check(i,c);const {a,e,ep}=E(i.ed),k=i.six?.9996:1,mu=y/k/(a*(1-e/4-3*e**2/64-5*e**3/256)),v=(1-Math.sqrt(1-e))/(1+Math.sqrt(1-e)),p=mu+(3*v/2-27*v**3/32)*Math.sin(2*mu)+(21*v*v/16-55*v**4/32)*Math.sin(4*mu)+151*v**3/96*Math.sin(6*mu)+1097*v**4/512*Math.sin(8*mu),co=Math.cos(p),si=Math.sin(p),ta=Math.tan(p),C=ep*co**2,t=ta**2,n=a/Math.sqrt(1-e*si**2),r=a*(1-e)/(1-e*si**2)**1.5,d=(x-500000)/(n*k);const lat=(p-n*ta/r*(d*d/2-(5+3*t+10*C-4*C*C-9*ep)*d**4/24+(61+90*t+298*C+45*t*t-252*ep-3*C*C)*d**6/720))/rad,lon=c+(d-(1+2*t+C)*d**3/6+(5-2*C+28*t-3*C*C+8*ep+24*t*t)*d**5/120)/co/rad;valid(lat,lon);if(lat<0||Math.abs(lon-c)>6)throw Error('Outside supported Turkey TM domain');return [lat,lon]}
 function ecef(lat,lon,h,ed){const {a,e}=E(ed),p=lat*rad,l=lon*rad,n=a/Math.sqrt(1-e*Math.sin(p)**2);return [(n+h)*Math.cos(p)*Math.cos(l),(n+h)*Math.cos(p)*Math.sin(l),(n*(1-e)+h)*Math.sin(p)]}
 function geo(x,y,z,ed){const {a,b,e,ep}=E(ed),p=Math.hypot(x,y),t=Math.atan2(z*a,p*b),lat=Math.atan2(z+ep*b*Math.sin(t)**3,p-e*a*Math.cos(t)**3),n=a/Math.sqrt(1-e*Math.sin(lat)**2);return [lat/rad,Math.atan2(y,x)/rad,Math.abs(Math.cos(lat))<1e-15?Math.abs(z)-b:p/Math.cos(lat)-n]}
 function helm(v,p){const [x,y,z]=v,rx=p.rx*rad/3600,ry=p.ry*rad/3600,rz=p.rz*rad/3600,k=1+p.ds/1e6;return [p.tx+k*(x-rz*y+ry*z),p.ty+k*(rz*x+y-rx*z),p.tz+k*(-ry*x+rx*y+z)]}
 function unhelm(v,p){let w=helm(v,Object.fromEntries(Object.entries(p).map(([k,x])=>[k,-x])));for(let i=0;i<5;i++){const f=helm(w,p);w=w.map((x,j)=>x+v[j]-f[j])}return w}
 function transform(src,dst,x,y,h=0,sc=33,dc=33,params=defaults){finite(x,y,h);const s=info(src),d=info(dst),p={...defaults,...params};finite(...Object.values(p));if(Math.abs(p.ds)>10000||['rx','ry','rz'].some(k=>Math.abs(p[k])>3600))throw Error('Helmert parameters outside small-angle model');let lat,lon;
 if(s.kind==='geo'){lat=y;lon=x}else if(s.kind==='wm'){lat=(2*Math.atan(Math.exp(y/R))-Math.PI/2)/rad;lon=x/R/rad}else [lat,lon]=inverse(x,y,sc,s);valid(lat,lon);
 if(s.ed!==d.ed){const v=ecef(lat,lon,h,s.ed);[lat,lon,h]=geo(...(s.ed?helm(v,p):unhelm(v,p)),d.ed)}
 if(d.kind==='geo')return {x:lon,y:lat,h};if(d.kind==='wm'){if(Math.abs(lat)>85.05112878)throw Error('Outside Web Mercator latitude range');return {x:R*lon*rad,y:R*Math.log(Math.tan(Math.PI/4+lat*rad/2)),h}}const [east,north]=forward(lat,lon,dc,d);return {x:east,y:north,h}}
 function dms(v,lat,lang){finite(v);if(Math.abs(v)>(lat?90:180))throw Error('Invalid angle');const ms=Math.round(Math.abs(v)*3600000),d=Math.floor(ms/3600000),m=Math.floor(ms%3600000/60000),s=ms%60000/1000,hemi=lat?(v<0?(lang==='tr'?'G':'S'):(lang==='tr'?'K':'N')):(v<0?(lang==='tr'?'B':'W'):(lang==='tr'?'D':'E'));return `${d}° ${String(m).padStart(2,'0')}′ ${s.toFixed(3)}″ ${hemi}`}
 function decimal(d,m,s,hem,lat){finite(d,m,s);if(d<0||!Number.isInteger(d)||!Number.isInteger(m)||m<0||m>=60||s<0||s>=60)throw Error('Invalid DMS');const v=d+m/60+s/3600;if(v>(lat?90:180))throw Error('Invalid angle');return ['S','W','G','B'].includes(hem)?-v:v}
 function fromCartesian(x,y,z,datum="ITRF"){finite(x,y,z);if(Math.hypot(x,y,z)<1)throw Error('Invalid ECEF coordinate');const [lat,lon,h]=geo(x,y,z,datum==='ED50');valid(lat,lon);return {lat,lon,h}}
 function toCartesian(lat,lon,h,datum="ITRF"){valid(lat,lon);finite(h);const [x,y,z]=ecef(lat,lon,h,datum==='ED50');return {x,y,z}}
 function smart(src,dst,x,y,h=0,sc=33,dc=33,params=defaults){const a=info(src),b=info(dst);if(a.kind==='tm'&&b.kind==='tm'&&a.ed!==b.ed&&a.six!==b.six){const intermediate=(b.ed?'ED50':'TUREF')+(a.six?'6':'3');if((a.six?cm6:cm3).includes(sc)){const r=transform(src,intermediate,x,y,h,sc,sc,params);return transform(intermediate,dst,r.x,r.y,r.h,sc,dc,params)}}return transform(src,dst,x,y,h,sc,dc,params)}
 return {transform:smart,info,valid,dms,decimal,defaults,cm3,cm6,fromCartesian,toCartesian};
})();
if(typeof module!=='undefined')module.exports=MRCoord;
