'use strict';
const MRZone=(()=>{
const doms=[27,30,33,36,39,42,45];
function info(lat,lon){MRCoord.valid(lat,lon);const z=Math.min(60,Math.max(1,Math.floor((lon+180)/6)+1)),v=lon/3,f=Math.floor(v),round=(v-f===.5?(f%2===0?f:f+1):Math.round(v))*3;const tr=lat>=35&&lat<=43&&lon>=25&&lon<=46;return {lat,lon,utm_zone:z,hemisphere:lat>=0?'N':'S',cm6:z*6-183,cm3_global:Math.max(-177,Math.min(177,round)),in_turkey_region:tr,dom3_tr:tr?doms.reduce((a,b)=>Math.abs(b-lon)<Math.abs(a-lon)?b:a):null}}
function report(lat,lon,lang){const i=info(lat,lon),tr=lang==='tr',h=i.hemisphere==='N'?(tr?'Kuzey':'Northern'):(tr?'Güney':'Southern');return [`${tr?'Enlem':'Latitude'}: ${lat.toFixed(8)}`,`${tr?'Boylam':'Longitude'}: ${lon.toFixed(8)}`,'',`UTM: ${i.utm_zone}${i.hemisphere}`,`6° ${tr?'DOM':'CM'}: ${i.cm6}°`,`${tr?'Yarımküre':'Hemisphere'}: ${h}`, '', i.in_turkey_region?`${tr?'Türkiye 3° DOM':'Turkey 3° CM'}: ${i.dom3_tr}°`:`${tr?'Global 3° DOM':'Global 3° CM'}: ${i.cm3_global}°`,tr?'Türkiye bölgesi kontrolü Android’deki yaklaşık koordinat aralığına dayanır.':'Turkey region test uses the same approximate bounding box as Android.'].join('\n')}
return {info,report}})();
if(typeof module!=='undefined')module.exports=MRZone;
