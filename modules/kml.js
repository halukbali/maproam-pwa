'use strict';
function children(el,name){return Array.from(el?.children||[]).filter(x=>x.localName===name)}
function first(el,name){return children(el,name)[0]}
function descendants(el,name){return Array.from(el.getElementsByTagNameNS('*',name))}
function coordinates(el){const c=first(el,'coordinates');if(!c)return [];const out=[];for(const token of c.textContent.trim().split(/\s+/)){const parts=token.split(',');if(parts.length<2||!parts[0].trim()||!parts[1].trim())continue;const [x,y,z]=parts.map(Number);if(Number.isFinite(x)&&Number.isFinite(y)&&Math.abs(x)<=180&&Math.abs(y)<=90)out.push(Number.isFinite(z)&&parts[2]?.trim()?[y,x,z]:[y,x])}return out}
function openRing(coords){if(coords.length>=4){const a=coords[0],b=coords[coords.length-1];if(a[0]===b[0]&&a[1]===b[1])return coords.slice(0,-1)}return coords}
function colorOf(s){if(!/^[0-9a-f]{8}$/i.test(s||''))return '#f04438';return '#'+s.slice(6,8)+s.slice(4,6)+s.slice(2,4)}
function parseKML(text){
 const start=text.indexOf('<'); if(start>0)text=text.slice(start);
 const doc=new DOMParser().parseFromString(text,'application/xml');
 if(descendants(doc,'parsererror').length||doc.documentElement.localName.toLowerCase()!=='kml')throw Error('Invalid KML XML');
 const styles=new Map();
 for(const s of descendants(doc,'Style')){const c=descendants(s,'LineStyle')[0]||descendants(s,'PolyStyle')[0]||descendants(s,'IconStyle')[0];if(s.id&&c)styles.set('#'+s.id,colorOf(first(c,'color')?.textContent.trim()))}
 for(const s of descendants(doc,'StyleMap')){const p=children(s,'Pair').find(p=>first(p,'key')?.textContent.trim()==='normal');const u=p&&first(p,'styleUrl')?.textContent.trim();if(s.id&&styles.has(u))styles.set('#'+s.id,styles.get(u))}
 const items=[];
 function walk(g,name,color){
   const type=g.localName;
   if(type==='MultiGeometry'||type==='MultiTrack'){for(const ch of g.children)walk(ch,name,color);return}
   if(type==='Point'||type==='LineString'){const coords=coordinates(g);if(coords.length>=(type==='Point'?1:2))items.push({type:type==='Point'?'point':'line',name,color,coords:type==='Point'?[coords[0]]:coords})}
   else if(type==='Polygon'){const outer=first(g,'outerBoundaryIs'),ring=first(outer,'LinearRing')||descendants(g,'LinearRing')[0],coords=openRing(ring?coordinates(ring):[]);if(coords.length<3)return;const rings=[coords];for(const b of children(g,'innerBoundaryIs')){const r=first(b,'LinearRing');const v=openRing(r?coordinates(r):[]);if(v.length>=3)rings.push(v)}items.push({type:'polygon',name,color,coords,rings})}
   else if(type==='Track'){const coords=[];for(const c of children(g,'coord')){const [x,y,z]=c.textContent.trim().split(/\s+/).map(Number);if(Number.isFinite(x)&&Number.isFinite(y)&&Math.abs(x)<=180&&Math.abs(y)<=90)coords.push(Number.isFinite(z)?[y,x,z]:[y,x])}if(coords.length)items.push({type:coords.length===1?'point':'line',name,color,coords})}
 }
 let n=0;for(const p of descendants(doc,'Placemark')){n++;const name=first(p,'name')?.textContent.trim()||('KML-'+String(n).padStart(3,'0'));const st=first(p,'Style');const c=st&&(first(st,'LineStyle')||first(st,'PolyStyle')||first(st,'IconStyle'));const color=c?colorOf(first(c,'color')?.textContent.trim()):styles.get(first(p,'styleUrl')?.textContent.trim())||'#f04438';for(const g of p.children)walk(g,name,color)}
 if(!n)for(const type of ['Point','LineString','Polygon','Track'])for(const g of descendants(doc,type))walk(g,'KML-'+String(++n).padStart(3,'0'),'#f04438');
 return items;
}
function decodeKml(data){const u=new Uint8Array(data);const encoding=u[0]===255&&u[1]===254?'utf-16le':u[0]===254&&u[1]===255?'utf-16be':u[0]===60&&u[1]===0?'utf-16le':u[0]===0&&u[1]===60?'utf-16be':'utf-8';return new TextDecoder(encoding).decode(data)}
async function readKml(file){
 const sig=new Uint8Array(await file.slice(0,4).arrayBuffer());
 if(sig[0]===0x50&&sig[1]===0x4b){
  if(!window.JSZip)throw Error('KMZ library unavailable');
  const zip=await JSZip.loadAsync(await file.arrayBuffer());
  const files=Object.values(zip.files).filter(f=>!f.dir&&/\.kml$/i.test(f.name)&&!f.name.startsWith('__MACOSX/'));
  if(!files.length)throw Error('No KML in KMZ');
  const primary=files.find(f=>f.name.toLowerCase()==='doc.kml')||files.find(f=>/(^|\/)doc\.kml$/i.test(f.name));
  // Read primary and other embedded KML documents; external NetworkLinks are not fetched.
  const ordered=primary?[primary,...files.filter(f=>f!==primary)]:files;
  const items=[];const errors=[];
  for(const f of ordered){try{const part=parseKML(decodeKml(await f.async('uint8array')));for(const i of part)items.push(i)}catch(e){errors.push(f.name+': '+e.message)}}
  if(errors.length)throw Error(errors.join('; '));
  return items;
 }
 return parseKML(decodeKml(await file.arrayBuffer()));
}
