/* Demonstration adapter. Fictional state only; network access is disabled. */
(()=>{
'use strict';
const clone=x=>JSON.parse(JSON.stringify(x));
const baselineDemo=demoState;
const histories=new Map(),handled=new Map();
let expandedHistory='',opportunityFilter='all',lastPortfolioRoute='',simulatedSave=false;
const monthDate=(offset,day=7)=>{const d=CG.parseDate(CG.dateStr());d.setDate(1);d.setMonth(d.getMonth()+offset);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(day).padStart(2,'0')}`;};
const monthLabel=date=>CG.parseDate(date).toLocaleDateString('es-MX',{month:'short',year:'2-digit'});
const last=c=>histories.get(c.id)?.at(-1);
const delta=c=>{const h=histories.get(c.id)||[];return h.length>1?h.at(-1).value-h.at(-2).value:null;};
demoState=function(){
 const s=baselineDemo(),today=CG.dateStr(),stamp=today+'T16:00:00.000Z',month=today.slice(0,7);CG.ensureMonthlyPipeline(s);
 const values=[[200,350,300,450,400,950],[-640,-620,-700,-680,-600,-150],[700,850,900,800,900,1380],[-250,-200,-300,-150,-100,50],[-150,-120,null,-80,-100,-300],[null,null,null,null,null,600]];
 histories.clear();handled.clear();expandedHistory='';opportunityFilter='all';
 for(const [i,c] of s.clients.entries()){
  delete c.verified;delete c.employeeNumber;delete c.origin;
  c.capacity=values[i].at(-1);c.capacityUpdatedAt=stamp;c.capacitySource='manual';c.position=['Auxiliar administrativo','Oficial de seguridad','Docente frente a grupo','Docente de secundaria','Custodio','Asistente educativo'][i];
  c.phone='000000000'+i;c.contactBrand='CREDIGOB';c.reviews=i===4?{}:{capacity:{[month]:stamp}};
  histories.set(c.id,values[i].flatMap((value,n)=>value===null?[]:[{date:monthDate(n-5),value,source:'manual'}]));
 }
 s.clients[1].loans[2].active=false;
 addScenarioClients(s,month,stamp);
 s.tasks=s.tasks.map((t,i)=>({...t,title:i?'Confirmar documentos de Ricardo':t.title,notes:'Pendiente ficticio de demostración.',createdByUid:'demo-admin',createdByName:'Administración de ejemplo',assigneeUid:'demo-admin'}));
 s.sales=[];s.goals={};
 for(let m=-17;m<=0;m++){
  const period=monthDate(m,1).slice(0,7);s.goals[period]={new:250000,debt:150000};
  for(let j=0;j<3;j++){const amount=40000+(m+18)*1800+j*12500;s.sales.push({id:`preview-sale-${m}-${j}`,clientId:s.clients[j].id,type:j===1?'debt':'new',amount,term:120,date:period+'-0'+(j+1),lender:j===1?'OP':'CM',createdByUid:'demo-admin',createdByName:'Administración de ejemplo',commission:{amount:Math.round(amount*.1),paid:j!==2,paidDate:j!==2?period+'-04':'',reference:j!==2?'COMPROBANTE-DE-EJEMPLO':'',verifiedAt:j!==2?period+'-04T16:00:00.000Z':'',verifiedBy:j!==2?'Administración de ejemplo':''}});}
 }
 s.processes=[{id:'preview-process-1',clientId:'demo-1',type:'debt',stage:'letter_received',amount:154500,term:120,lender:'OP',lenderName:'Opcipres',notes:'Solicitar carta saldo de los dos créditos activos. Datos ficticios.',ownerUid:'demo-admin',ownerName:'Administración de ejemplo',createdAt:stamp,updatedAt:stamp},{id:'preview-process-2',clientId:'demo-0',type:'new',stage:'documents_sent',amount:65000,term:96,lender:'CM',lenderName:'Crédito Maestro',notes:'Documentos recibidos. Ejemplo sin trámite real.',ownerUid:'demo-admin',ownerName:'Administración de ejemplo',createdAt:stamp,updatedAt:stamp},{id:'preview-process-3',clientId:'demo-2',type:'new',stage:'accepted',amount:95000,term:120,lender:'F',lenderName:'Fortaleza',notes:'Confirmar opción seleccionada. Datos ficticios.',ownerUid:'demo-advisor',ownerName:'Asesor de ejemplo',createdAt:stamp,updatedAt:stamp}];
 for(const c of s.clients){c.capacityHistory=(histories.get(c.id)||[]).map((r,i)=>({id:`demo-capacity:${c.id}:${i}`,at:r.date+"T12:00:00.000Z",value:r.value,source:"manual"}));if(handled.get(c.id)==="attended"&&c.capacityHistory.length)c.capacityAttention={eventId:c.capacityHistory.at(-1).id,status:"attended"};}
 return s;
};
function addScenarioClients(s,month,stamp){
 const names=['Adriana','Beatriz','Carlos','Daniel','Estela','Fernando','Gabriela','Héctor','Isabel','Javier','Karla','Leonardo','Mónica','Nicolás','Olivia','Pablo','Renata','Sergio','Teresa','Víctor'];
 const surnames=['Aguilar','Bautista','Cárdenas','Delgado','Escobar','Fernández','Guzmán','Hernández','Ibarra','Jiménez','Luna','Mendoza','Navarro','Ortega','Pérez','Ramírez','Salazar','Torres','Vargas','Zamora'];
 for(const route of ['green','debt'])for(let i=0;i<50;i++){
  const sequence=100+(route==='debt'?50:0)+i,scenario=i%10,dependency=i<40?'GOB MICH':'SNTE 18';
  let capacity=route==='green'?400+i*35:-650+i*12,previous=capacity-(60+i*9);
  if(scenario===0)previous=route==='green'?0:-1050;
  if(scenario===1){previous=-120;capacity=route==='green'?220:50;}
  if(scenario===4){previous=route==='green'?100:-150;capacity=route==='green'?140:0;}
  if(scenario===5)previous=capacity;
  if(scenario===6)previous=capacity+200;
  if(scenario===7)previous=null;
  const values=previous===null?[null,null,null,null,null,capacity]:[previous-150,previous-75,scenario===2?null:previous-100,previous+25,previous,capacity];
  const c={...clone(s.clients[0]),id:'preview-client-'+sequence,name:names[i%names.length]+' '+surnames[(i+(route==='debt'?7:0))%surnames.length]+' '+surnames[Math.floor(i/surnames.length)]+' (ejemplo)',dependency,profession:dependency==='SNTE 18'?'Maestro SEP':'Burocracia',position:dependency==='SNTE 18'?'Docente frente a grupo':'Auxiliar administrativo',sector:dependency==='GOB MICH'?'Burocracia':'',regime:dependency==='SNTE 18'?'Cuenta individual':'',rfc:'XEXX850412'+sequence,curp:'XEXX850412MMNXXX'+String(sequence%100).padStart(2,'0'),phone:'000000'+String(sequence).padStart(4,'0'),capacity,loans:[],reviews:{capacity:{[month]:stamp}},notes:'Datos ficticios para revisar una cartera de muchos clientes. No corresponde a una persona real.'};
  if(route==='debt')c.loans=[{id:'preview-loan-'+sequence,lender:'CM',rate:2.5,ratePeriod:'Quincenal',discount:1100,amount:50000,term:96,date:monthDate(-18,1),remainingQuincenas:60,active:true}];
  if(scenario===9)c.reviews[route]={[month]:stamp};
  const h=values.flatMap((value,n)=>value===null?[]:[{date:monthDate(n-5),value,source:'manual'}]);
  if(scenario===3)h.splice(h.length-1,0,{date:monthDate(0,1),value:capacity-90,source:'manual'});
  histories.set(c.id,h);if(scenario===8)handled.set(c.id,'attended');s.clients.push(c);
 }
}
})();
