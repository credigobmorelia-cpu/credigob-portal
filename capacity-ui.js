/* Capacity opportunities use the same customer records and save recovery as the portal. */
(()=>{
'use strict';
let expanded='',filter='all',lastRoute='',restOpen=false;
const supportsBulk=()=>['green','debt'].includes(current);
const restPending=()=>originalVisible().filter(c=>!info(c).opportunity&&!CG.reviewed(c,current));
const info=c=>CapacityHistory.comparison(c,undefined,state.settings),scenario=c=>{const x=info(c);return x.qualifies?(x.attended?'attended':'up'):x.change===null?'first':x.change>0?'minor':x.change<0?'down':'same';};
const originalVisible=visiblePortfolioClients;
visiblePortfolioClients=function(){return originalVisible().filter(c=>filter==='all'||scenario(c)===filter).sort((a,b)=>Number(info(b).opportunity)-Number(info(a).opportunity)||(info(a).opportunity?info(b).change-info(a).change:0));};
const originalNavigate=navigate;
navigate=function(id){expanded='';filter='all';restOpen=false;return originalNavigate(id);};
function chart(c){
 const points=CapacityHistory.series(c),values=points.map(p=>p.value).filter(Number.isFinite),lo=Math.min(0,...values),hi=Math.max(100,...values),span=hi-lo||1;
 const x=i=>65+i*104,y=v=>145-(v-lo)/span*110,label=month=>CG.parseDate(month+'-01').toLocaleDateString('es-MX',{month:'short',year:'2-digit'});
 let lines='',dots='',segment=[];const flush=()=>{if(segment.length)lines+=`<polyline points="${segment.join(' ')}" fill="none" stroke="var(--wine)" stroke-width="3"/>`;segment=[];};
 points.forEach((p,i)=>{if(p.value===null){flush();return;}segment.push(`${x(i)},${y(p.value)}`);dots+=`<circle cx="${x(i)}" cy="${y(p.value)}" r="4" fill="var(--wine)"/><text x="${x(i)}" y="${y(p.value)-12}" text-anchor="middle">${esc(fmt(p.value))}</text>`;});flush();
 return `<section class="capacity-history"><h3>Histórico de capacidad · últimos seis meses</h3>${values.length?`<svg viewBox="0 0 650 190" role="img" aria-label="Histórico de capacidad quincenal de ${esc(c.name)}">${[0,.5,1].map(v=>`<line x1="45" x2="610" y1="${35+v*110}" y2="${35+v*110}" stroke="var(--line)"/>`).join('')}${lines}${dots}${points.map((p,i)=>`<text x="${x(i)}" y="175" text-anchor="middle">${esc(label(p.month))}</text>`).join('')}</svg>`:'<p class="muted">Aún no hay consultas de capacidad registradas.</p>'}<div class="capacity-months">${points.map(p=>`<span>${esc(label(p.month))}: <b>${p.value===null?'Sin dato':fmt(p.value)}</b></span>`).join('')}</div><p class="small muted">Consultas registradas. Los meses sin información aparecen como «Sin dato».</p></section>`;
}
function detail(c,insideClient=false){
 const x=info(c),value=x.current?.value??c.capacity;
 return `<section class="capacity-opportunity-detail"><div class="row between"><h3>${insideClient?'Evolución de capacidad':esc(c.name)}</h3>${badge(x.change===null?'Sin comparativo':x.qualifies&&x.attended?'Oportunidad atendida':x.change>0?'Subió +'+fmt(x.change):x.change<0?'Bajó '+fmt(-x.change):'Sin cambio',x.qualifies?'green':'')}</div><div class="capacity-values"><div><small>Consulta anterior${x.previous?' · '+displayDate(x.previous.at):''}</small><b>${x.previous?fmt(x.previous.value):'Sin comparativo'}</b></div><div><small>Capacidad actual${x.current?' · '+displayDate(x.current.at):''}</small><b>${Number.isFinite(value)?fmt(value):'Sin dato'}</b></div><div><small>Variación quincenal</small><b class="${x.change>0?'positive':''}">${x.change===null?'—':(x.change>0?'+':'')+fmt(x.change)}</b></div></div>${chart(c)}<p class="small muted">Aumento mínimo para oportunidad: ${fmt(x.minimumIncrease)} quincenales. Las variaciones menores se conservan en el histórico.</p><div class="actions">${insideClient?'':button('capacity-open-client','Ver expediente',`data-id="${esc(c.id)}"`)}${insideClient?'':button('capacity-quote','Cotizar',`data-id="${esc(c.id)}"`)}${x.qualifies?button('capacity-attend',x.attended?'Volver a pendientes':'Marcar atendida',`data-id="${esc(c.id)}" data-event="${esc(x.current.id)}"`,'primary'):''}</div>${x.qualifies?'<p class="small muted">«Atendida» registra el seguimiento de esta subida. «Consultado este ciclo» conserva su función independiente.</p>':''}</section>`;
}
const originalRows=renderPortfolioRows;
renderPortfolioRows=function(){
 if(lastRoute!==current){filter='all';expanded='';restOpen=false;lastRoute=current;}
 originalRows();if(!['green','debt','refinance'].includes(current))return;
 const box=$('portfolio-results');if(!box)return;$('capacity-rest-controls')?.remove();$('capacity-opportunity-toolbar')?.remove();
 const count=originalVisible().filter(c=>info(c).opportunity).length;
 box.insertAdjacentHTML('beforebegin',`<div class="capacity-opportunity-toolbar" id="capacity-opportunity-toolbar"><span class="capacity-opportunity-summary">${icon('chart')}<b>Oportunidades</b><small>Desde +${fmt(CG.portfolioRules(state.settings).capacityIncreaseMin)}</small><span class="capacity-opportunity-count">${count}</span></span><label>Ver <select id="capacity-opportunity-filter" aria-label="Filtrar oportunidades y cambios de capacidad">${options([['all','Todos los clientes'],['up','Con oportunidad'],['minor','Subió menos del mínimo'],['same','Sin cambio'],['down','Bajó la capacidad'],['first','Sin comparativo'],['attended','Oportunidades atendidas']],filter)}</select></label></div>`);
 const grouped=filter==='all'&&supportsBulk();
 let previousGroup='';
 for(const row of box.querySelectorAll('.portfolio-row')){
  const c=getClient(row.dataset.id);if(!c)continue;const x=info(c),group=x.opportunity?'up':'rest',state=scenario(c),open=expanded===c.id;
 if(grouped&&group==='rest'&&previousGroup!=='rest'){
  const pending=restPending().length;
  previousGroup='rest';
  row.insertAdjacentHTML('beforebegin',`<div class="capacity-list-heading row between" id="capacity-rest-controls"><b>Resto de la cartera</b><div class="actions">${button('capacity-toggle-rest',restOpen?'Ocultar':'Mostrar',`aria-expanded="${restOpen}" aria-controls="portfolio-results"`)}${button('capacity-review-rest','Marcar como consultados ('+pending+')',pending?'':'disabled')}</div></div>`);
 }
  if(grouped&&group==='rest'&&!restOpen){row.remove();continue;}
  if(group!==previousGroup&&filter==='all'&&(!grouped||group==='up')){row.insertAdjacentHTML('beforebegin',`<div class="capacity-list-heading">${x.opportunity?'Oportunidades · capacidad al alza':'Resto de la cartera'}</div>`);previousGroup=group;}
  row.classList.toggle('capacity-opportunity-reviewed', x.qualifies && ['green','debt'].includes(current) && CG.reviewed(c,current));
  const label=state==='attended'?'Atendida':state==='first'?'Sin comparativo':state==='same'?'Sin cambio':state==='down'?'Bajó '+fmt(-x.change):state==='minor'?'Subió '+fmt(x.change):'+'+fmt(x.change);
  row.querySelector('.portfolio-name')?.insertAdjacentHTML('afterbegin',`<span class="capacity-change-mark ${x.opportunity?'is-opportunity':''}" data-state="${state}" title="${x.opportunity?'Oportunidad por aumento de capacidad':esc(label)}">${x.opportunity?icon('chart'):''}${esc(label)}</span>`);
  row.querySelector('.portfolio-review')?.insertAdjacentHTML('beforeend',button('capacity-toggle-history',open?'Ocultar historial':'Ver historial',`data-id="${esc(c.id)}" aria-expanded="${open}" aria-controls="capacity-history-${esc(c.id)}"`,'slim capacity-history-toggle'));
  if(open)row.insertAdjacentHTML('afterend',`<section class="capacity-inline-history" id="capacity-history-${esc(c.id)}" aria-label="Historial de ${esc(c.name)}">${detail(c)}</section>`);
 }
};
const originalDetail=detailClient;
detailClient=function(id){originalDetail(id);const c=getClient(id);if(c&&$('client-detail-content'))$('client-detail-content').insertAdjacentHTML('beforeend',detail(c,true));};
// Demo saves follow the same history rules but never contact the live server.
const originalCommit=commit;
commit=function(fn,message=''){return originalCommit(next=>{fn(next);if(demoMode){const stamp=new Date().toISOString();next.clients=next.clients.map(c=>{const old=getClient(c.id);return JSON.stringify(c)===JSON.stringify(old)?c:CapacityHistory.prepareClient(old,c,{stamp,actor:myUid(),settings:next.settings});});}},message);};
document.addEventListener('click',async event=>{
 const target=event.target.closest('[data-action]');if(!target||!target.dataset.action.startsWith('capacity-'))return;
 event.preventDefault();event.stopImmediatePropagation();
 if(target.dataset.action==='capacity-toggle-rest'){
  restOpen=!restOpen;renderPortfolioRows();document.querySelector('[data-action="capacity-toggle-rest"]')?.focus();return;
 }
 if(target.dataset.action==='capacity-review-rest'){
  if(!supportsBulk()||filter!=='all')return;
  const ids=new Set(restPending().map(c=>c.id));if(!ids.size)return;
  const key=current,month=CG.dateStr().slice(0,7),stamp=new Date().toISOString();
  if(commit(next=>{
   for(const row of next.clients){
    if(!ids.has(row.id))continue;
    row.reviews??={};row.reviews[key]??={};row.reviews[key][month]=stamp;
    history(next,row.id,'Consultado este ciclo desde Resto de la cartera');
   }
  },'Consultas registradas.')){
   await cloudQueue;
   if(!pendingSave&&current===key)renderPortfolioRows();
  }
  return;
 }
 const id=target.dataset.id,c=getClient(id);if(!c)return;
 switch(target.dataset.action){
  case 'capacity-toggle-history':expanded=expanded===id?'':id;renderPortfolioRows();document.querySelector(`[data-action="capacity-toggle-history"][data-id="${CSS.escape(id)}"]`)?.focus({preventScroll:true});break;
  case 'capacity-open-client':detailClient(id);break;
  case 'capacity-quote':quoteClient(id);break;
  case 'capacity-attend':{
   const x=info(c);if(!x.qualifies||!x.current||target.dataset.event!==x.current.id){toast('La oportunidad cambió. Actualiza el expediente.',true);return;}
   const inside=$('dialog').open,status=x.attended?'pending':'attended';
   if(commit(next=>{const row=next.clients.find(c=>c.id===id);row.capacityAttention={eventId:x.current.id,status};history(next,id,status==='attended'?'Oportunidad de capacidad atendida':'Oportunidad de capacidad devuelta a pendientes');},'Seguimiento actualizado.')){await cloudQueue;if(pendingSave)return;expanded='';if(inside)detailClient(id);else if(['green','debt','refinance'].includes(current))renderPortfolioRows();}
   break;
  }
 }
},true);
document.addEventListener('change',event=>{if(event.target.id==='capacity-opportunity-filter'){filter=event.target.value;expanded='';listPage=1;renderPortfolioRows();}});
})();
