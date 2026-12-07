const WhatsAppContact = (() => {
 function number(value){
  const raw=String(value??'').trim();if(!raw||!/^[+\d\s().-]+$/.test(raw)||raw.includes('+')&&!raw.startsWith('+')||(raw.match(/\+/g)||[]).length>1)return '';
  const international=raw.startsWith('+')||raw.startsWith('00');let digits=raw.replace(/\D/g,'');if(raw.startsWith('00'))digits=digits.slice(2);
  if(!international&&digits.length===10)digits='52'+digits;
  if(/^521\d{10}$/.test(digits))digits='52'+digits.slice(3);
  if(digits.startsWith('52'))return /^52[2-9]\d{9}$/.test(digits)?digits:'';
  return international&&/^[1-9]\d{7,14}$/.test(digits)?digits:'';
 }
 const url=value=>{const n=number(value);return n?'https://wa.me/'+n:'';};
 const suggest=(snapshot,format,success)=>success===true&&format==='jpg'&&snapshot?.detailed===true;
 return {number,url,suggest};
})();
const whatsappIcon=()=>'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 11.6a8.1 8.1 0 0 1-11.8 7.2L4 20l1.2-4.1A8.1 8.1 0 1 1 20 11.6Z"/><path d="M9 8.3c-.5.2-.7.8-.6 1.4.4 2.1 2 3.9 4 4.7.6.2 1.2.2 1.6-.3l.6-.8-1.7-1-.6.6a6 6 0 0 1-2.5-2.6l.5-.6-.8-1.5Z"/></svg>';
