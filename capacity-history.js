/* Shared capacity observations. The server owns observations and attribution. */
const CapacityHistory=(()=>{
 const copy=v=>JSON.parse(JSON.stringify(v)),same=(a,b)=>JSON.stringify(a??null)===JSON.stringify(b??null);
 const date=value=>{if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}(?:T.*)?$/.test(value))return null;const n=Date.parse(value.length===10?value+'T12:00:00Z':value);return Number.isFinite(n)?new Date(n).toISOString():null;};
 const businessDate=value=>new Intl.DateTimeFormat('en-CA',{timeZone:'America/Mexico_City',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(value));
 function validate(c){
  if(c.capacityHistory!==undefined){
   if(!Array.isArray(c.capacityHistory)||c.capacityHistory.length>5000)throw Error('El histórico de capacidad no es válido.');
   const ids=new Set();let previous=-Infinity;
   for(const r of c.capacityHistory){if(!r||typeof r.id!=='string'||!r.id||r.id.length>120||ids.has(r.id)||!Number.isFinite(r.value)||!date(r.at)||Date.parse(r.at)<previous||!['manual','external','legacy'].includes(r.source)||r.by!==undefined&&(typeof r.by!=='string'||r.by.length>128))throw Error('Hay una consulta de capacidad inválida o repetida.');ids.add(r.id);previous=Date.parse(r.at);}
  }
  if(c.capacityAttention!==undefined&&c.capacityAttention!==null){const a=c.capacityAttention;if(!a||typeof a.eventId!=='string'||!['pending','attended'].includes(a.status)||a.at!==undefined&&!date(a.at)||a.by!==undefined&&typeof a.by!=='string')throw Error('El seguimiento de oportunidad no es válido.');}
  return c;
 }
 function observations(c,now=new Date().toISOString()){
  if(Array.isArray(c?.capacityHistory)&&c.capacityHistory.length)return copy(c.capacityHistory);
  if(!Number.isFinite(c?.capacity))return [];
  const at=date(c?.capacityUpdatedAt),rows=at&&Date.parse(at)<=Date.parse(now)?[{id:'baseline:'+at,at,value:c.capacity,source:'legacy'}]:[];
  const review=Object.entries(c?.reviews?.capacity||{}).map(([month,value])=>({month,at:date(value)})).filter(r=>r.at&&Date.parse(r.at)<=Date.parse(now)&&businessDate(r.at).slice(0,7)===r.month).sort((a,b)=>Date.parse(a.at)-Date.parse(b.at)).at(-1);
  if(review&&(!at||Date.parse(review.at)>Date.parse(at)))rows.push({id:'baseline-review:'+review.at,at:review.at,value:c.capacity,source:'legacy'});
  return rows;
 }
 function comparison(c,now=new Date().toISOString(),settings={}){
  const h=observations(c,now),current=h.at(-1)||null,previous=h.at(-2)||null,change=current&&previous?current.value-previous.value:null;
  const attended=!!(current&&c?.capacityAttention?.eventId===current.id&&c.capacityAttention.status==='attended');
  const minimumIncrease=settings.portfolioRules?.capacityIncreaseMin??150;
  const qualifies=change!==null&&change>0&&Math.round(current.value*100)-Math.round(previous.value*100)>=Math.round(minimumIncrease*100);
  return {current,previous,change,attended,minimumIncrease,qualifies,opportunity:qualifies&&!attended};
 }
 function prepareClient(old,proposed,{stamp=new Date().toISOString(),actor='',month=businessDate(stamp).slice(0,7),settings={}}={}){
  const c=copy(proposed),rows=observations(old,stamp);
  if(c.capacityHistory!==undefined&&!same(c.capacityHistory,old?.capacityHistory))throw Error('El histórico de capacidad lo administra el servidor.');
  const requestedAttention=!same(c.capacityAttention,old?.capacityAttention);
  const reviewed=!!c.reviews?.capacity?.[month],reviewChanged=reviewed&&!same(c.reviews.capacity[month],old?.reviews?.capacity?.[month]);
  const confirmed=Number.isFinite(c.capacity)&&(!old||c.capacity!==old.capacity||c.capacityUpdatedAt!==old.capacityUpdatedAt||reviewChanged);
  if(confirmed){
   const last=rows.at(-1);
   // A replay or duplicate confirmation at the same timestamp is not a new event.
   if(!last||last.at!==date(stamp)||last.value!==c.capacity)rows.push({id:'capacity:'+Date.parse(stamp)+':'+rows.length,at:date(stamp),value:c.capacity,source:'manual',...(actor?{by:actor}:{})});
   c.capacityUpdatedAt=date(stamp);c.capacitySource='manual';
  }
  if(rows.length)c.capacityHistory=rows;else delete c.capacityHistory;
  if(confirmed)delete c.capacityAttention;else if(old?.capacityAttention)c.capacityAttention=copy(old.capacityAttention);else delete c.capacityAttention;
  if(requestedAttention&&proposed.capacityAttention){const desired=proposed.capacityAttention,current=comparison(c,stamp,settings);if(!current.qualifies||desired.eventId!==current.current?.id||!['pending','attended'].includes(desired.status))throw Error('La oportunidad cambió. Actualiza el expediente y revisa su capacidad.');c.capacityAttention={eventId:desired.eventId,status:desired.status,at:date(stamp),by:actor};}
  if(requestedAttention&&!proposed.capacityAttention&&old?.capacityAttention&&!confirmed)throw Error('Usa el seguimiento de la oportunidad para cambiar su estado.');
  return validate(c);
 }
 function series(c,now=new Date().toISOString()){
  const today=businessDate(now),[year,month]=today.split('-').map(Number),latest=new Map();
  for(const r of observations(c,now)){if(Date.parse(r.at)>Date.parse(now))continue;latest.set(businessDate(r.at).slice(0,7),r);}
  return Array.from({length:6},(_,i)=>{const d=new Date(Date.UTC(year,month-6+i,1)),key=d.toISOString().slice(0,7),r=latest.get(key);return {month:key,value:r?.value??null,at:r?.at??null};});
 }
 function backfill(state,now=new Date().toISOString()){
  const byClient=new Map();let recovered=0,clients=0,skipped=0;
  for(const event of state.history||[]){
   const match=/^Capacidad actualizada a ([-\u2212]?)\$((?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d{2})?)$/.exec(String(event.motive||'').trim()),at=date(event.date);
   if(!match||!at||Date.parse(at)>Date.parse(now)||!event.clientId)continue;
   const value=Number(match[2].replace(/,/g,''))*(match[1]?-1:1);if(!Number.isFinite(value))continue;
   const row={id:'legacy-history:'+Date.parse(at)+':'+value,at,value,source:'legacy'};
   if(!byClient.has(event.clientId))byClient.set(event.clientId,[]);byClient.get(event.clientId).push(row);
  }
  for(const c of state.clients||[]){
   if(!Number.isFinite(c.capacity))continue;
   const existing=Array.isArray(c.capacityHistory)?copy(c.capacityHistory):[],snapshots=observations({capacity:c.capacity,capacityUpdatedAt:c.capacityUpdatedAt,reviews:c.reviews},now),baseline=snapshots.at(-1);
   let candidates=byClient.get(c.id)||[];
   if(baseline)candidates=candidates.filter(r=>String(c.capacityUpdatedAt).length===10&&!baseline.id.startsWith('baseline-review:')?businessDate(r.at)<c.capacityUpdatedAt:Date.parse(r.at)<=Date.parse(baseline.at));
   else if(!existing.length&&candidates.sort((a,b)=>Date.parse(a.at)-Date.parse(b.at)).at(-1)?.value!==c.capacity){skipped++;continue;}
   const unique=new Map();for(const row of [...existing,...candidates,...snapshots]){const key=Date.parse(row.at)+':'+row.value;if(!unique.has(key))unique.set(key,row);}
   const rows=[...unique.values()].sort((a,b)=>Date.parse(a.at)-Date.parse(b.at));
   if(!rows.length||rows.at(-1).value!==c.capacity){skipped++;continue;}
   if(!same(existing,rows)){c.capacityHistory=rows;validate(c);recovered+=Math.max(0,rows.length-existing.length);clients++;}
  }
  return {recordsAdded:recovered,clientsUpdated:clients,clientsSkipped:skipped};
 }
 return {date,businessDate,validate,observations,comparison,prepareClient,series,backfill};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=CapacityHistory;
