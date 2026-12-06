const API='https://qlfsmwvehigoildkuevq.supabase.co/functions/v1/farmconnect-api';
const commodity=p=>String(p.commodity_name||p.commodity||'');
const market=p=>String(p.market_name||p.market||p.province||p.location||'National average');
const day=p=>String(p.price_date||p.last_updated||'').slice(0,10);
const key=p=>JSON.stringify([commodity(p),market(p),p.unit||'']);
function latest(records){const map=new Map();for(const p of records){if(!commodity(p)||!Number.isFinite(Number(p.price))||Number(p.price)<=0)continue;const k=key(p);if(!map.has(k)||day(p)>day(map.get(k)))map.set(k,p)}return [...map.values()].sort((a,b)=>commodity(a).localeCompare(commodity(b))||market(a).localeCompare(market(b)))}
async function request(path){const ctl=new AbortController();const timeout=setTimeout(()=>ctl.abort(),15000);try{const response=await fetch(API+path,{signal:ctl.signal,headers:{Accept:'application/json'}});if(!response.ok)throw Error('HTTP '+response.status);const data=await response.json();if(data.success===false)throw Error('Service unavailable');return data}finally{clearTimeout(timeout)}}
module.exports={commodity,market,day,key,latest,request};
