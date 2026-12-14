(()=>{
'use strict';
const $=id=>document.getElementById(id);
const page=document.body.dataset.field;
const base='https://qlfsmwvehigoildkuevq.supabase.co/rest/v1/';
const key='sb_publishable_lkLRY1B9KdBRQzauYMz65w_SeejDrHk';
const now=()=>new Date(Date.now()+7200000).toISOString().slice(0,7);
const label=m=>new Date(m.slice(0,7)+'-01T00:00Z').toLocaleString('en-ZM',{month:'short',year:'numeric',timeZone:'UTC'});
const money=x=>'K'+Number(x).toFixed(2);
const make=(tag,text,cls)=>{const n=document.createElement(tag);n.textContent=text;if(cls)n.className=cls;return n};
const productList=r=>({'White maize':r.markets,...(r.products||{})});
const raw='https://raw.githubusercontent.com/Feligo1/farm_market_platform/main/maize/';
async function read(file){
 for(const path of [raw,'maize/']){
  try{const r=await fetch(path+file,{cache:'no-cache',signal:AbortSignal.timeout(7500)});if(r.ok)return await r.json()}catch{}
 }
 throw Error('Cannot load published prices right now.');
}
async function db(path,method='GET',body){
 const headers={apikey:key,'Content-Type':'application/json'};
 if(method!=='GET'){
  headers.Authorization='Bearer '+localStorage.getItem('authToken');
  headers.Prefer='return=representation,resolution=merge-duplicates';
 }
 const res=await fetch(base+path,{method,headers,body:body?JSON.stringify(body):undefined});
 if(!res.ok)throw Error('Unable to access records. Check your connection and admin session.');
 const rows=await res.json();
 if(method!=='GET'&&!rows.length)throw Error('No records changed.');
 return rows;
}
function choices(sel,values){
 sel.replaceChildren(...values.map(x=>new Option(x,x)));
}
const events={purchase_update:'FRA purchase update',procurement:'FRA buying notice',release:'Maize sales programme',export_restricted:'Maize export restrictions',export_reopened:'Maize export reopening',power_loss:'Electricity disruption',fuel_up:'Diesel price increase',fuel_down:'Diesel price decrease'};
function notices(r){
 const list=r.events.filter(x=>x[0].slice(0,7)<=now()&&x[3].startsWith('https://')).reverse();
 const first=list[0];if(!first)return;
 const id=first[0]+first[1],token='ub-policy-read';
 const on=()=>localStorage.getItem('ub-policy')==='yes';
 function show(){
   if(!on()||localStorage.getItem(token)===id||$('fieldAlert'))return;
   const bar=make('div','','field-alert');bar.id='fieldAlert';
   const link=make('a',first[0]+' · '+(events[first[1]]||first[1])+' · '+first[2]+' ↗');link.href=first[3];link.target='_blank';link.rel='noopener';
   const close=make('button','Mark as read');close.onclick=()=>{localStorage.setItem(token,id);bar.remove()};
   bar.append(link,close);document.querySelector('main')?.prepend(bar);
 }
 try{show()}catch{}
 const mount=$('fieldPolicy');
 if(!mount)return;
 const btn=make('button','','field-optin');
 const render=()=>{btn.textContent=on()?'Turn off policy alerts':'Get policy alerts';btn.setAttribute('aria-pressed',String(on()))};
 btn.onclick=()=>{try{localStorage.setItem('ub-policy',on()?'no':'yes');render();if(on())show();else $('fieldAlert')?.remove()}catch{btn.textContent='Storage is disabled on this device'}};
 try{render()}catch{btn.textContent='Enable browser storage for alerts'}
 mount.append(btn,make('small','New notices appear in Ubulimi on this device when you visit. No SMS charges.'));
 const box=make('details','');box.append(make('summary','Read dated announcements'));
 for(const [d,k,org,url] of list.slice(0,14)){
  const n=make('p','');const a=make('a',d+' · '+org+' · '+(events[k]||k)+' ↗');a.href=url;a.target='_blank';a.rel='noopener';n.append(a);
  const detail={
   '2026-08-20/purchase_update':'ZNBC reported 680,000 tonnes purchased by FRA. This is cumulative volume, not a price per bag.',
   '2026-12-01/fuel_up':'Diesel rose from K34.45 to K38.18 per litre. Check the cost of your route before comparing buyers.'
  }[d+'/'+k];
  if(detail)n.append(make('small',detail));
  box.append(n)
 }
 mount.append(box);
}
function marketHistory(report) {
 const panel = $('harvestPanel');
 if (!panel) return;
 const picker = $('harvestMarket');
 const histories = new Map();
 for (const [market, series] of Object.entries(report.markets || {})) {
  const entries = Object.entries(series.history || {})
   .filter(([month, price]) => month <= now() && Number.isFinite(price) && price > 0)
   .sort(([a], [b]) => a.localeCompare(b)).slice(-6);
  if (entries.length) histories.set(market, entries);
 }
 if (!histories.size) return;
 choices(picker, [...histories.keys()].sort());
 if (histories.has('Kabwe')) picker.value = 'Kabwe';

 function draw() {
  const entries = histories.get(picker.value);
  const [month, price] = entries.at(-1);
  $('harvestPrice').textContent = money(price) + ' / kg';
  $('harvestDate').textContent = 'Last recorded ' + label(month);
  $('harvestForecast').href = 'prices.html?market=' + encodeURIComponent(picker.value) + '#forecast';
  const line = $('historyLine');
  const values = entries.map(([, value]) => value);
  const low = Math.min(...values);
  const range = Math.max(...values) - low;
  const namespace = 'http://www.w3.org/2000/svg';
  const trend = document.createElementNS(namespace, 'polyline');
  const points = [];
  const bars = entries.map(([date, value], index) => {
   const item = make('li', '');
   item.setAttribute('aria-label', label(date) + ', ' + money(value) + ' per kg');
   const y = range ? 75 - (value - low) * 50 / range : 50;
   points.push((index + .5) * 100 / entries.length + ',' + y);
   item.style.setProperty('--point', y + '%');
   const month = make('time', label(date).split(' ')[0]);
   month.dateTime = date;
   item.append(make('small', value.toFixed(2)), month);
   return item;
  });
  if (line) {
   line.setAttribute('viewBox', '0 0 100 100');
   trend.setAttribute('points', points.join(' '));
   trend.setAttribute('vector-effect', 'non-scaling-stroke');
   line.replaceChildren(trend);
   const change = price - values[0];
   const caption = line.closest('figure').querySelector('figcaption');
   caption.textContent = 'K/kg, ' + label(entries[0][0]) + (entries.length > 1 ? ' – ' + label(month) : '');
   if (entries.length > 1) {
    const delta = Math.abs(change) < .005 ? 'No change' : (change > 0 ? '+' : '−') + money(Math.abs(change));
    caption.append(make('strong', delta));
   }
  }
  $('harvestBars').replaceChildren(...bars);
 }
 picker.addEventListener('change', draw);
 draw();
 panel.hidden = false;
}
function home(r){
 marketHistory(r);
 const strip=$('fieldStrip');if(!strip||r.month!==now())return;
 const title=make('div','');title.append(make('strong','White maize'),make('small',label(r.month)+' retail estimates per kg'));strip.append(title);
 for(const m of ['Kabwe','Kitwe','Lusaka']){
  const f=r.markets[m]?.forecasts[0];if(!f)continue;
  const a=make('a',m);a.href='prices.html?market='+m+'#forecast';a.append(make('b',money(f.price)));strip.append(a)
 }
 strip.hidden=false;
}
function nextMonth(m){let d=new Date(m.slice(0,7)+'-01T00:00Z');d.setUTCMonth(d.getUTCMonth()+1);return d.toISOString().slice(0,7)}
function demand(rows,current=now()){
 const sorted=[...rows].sort((a,b)=>a.month.localeCompare(b.month));
 let seq=[];
 for(const row of sorted){
  if(row.month.slice(0,7)>=current||!Number.isFinite(+row.kg)||+row.kg<0)continue;
  if(seq.length&&nextMonth(seq.at(-1).month)!==row.month.slice(0,7))seq=[];
  seq.push(row);
 }
 if(!seq.length||nextMonth(seq.at(-1).month)!==current||seq.length<6)return null;
 const predict=a=>(3*a.at(-1).kg+2*a.at(-2).kg+Number(a.at(-3).kg))/6;
 const errs=seq.slice(3).map((v,i)=>Math.abs(predict(seq.slice(0,i+3))-v.kg));
 return {kg:predict(seq),error:errs.reduce((a,b)=>a+b)/errs.length,count:seq.length}
}
let version=0;
function tools(active,selected,scale){
 const mount=$('fieldTools');if(!mount)return;
 const v=++version;
 mount.hidden=!active?.local;
 if(mount.hidden)return;
 const {commodity,market,rows,hist}=active,f=rows[selected],unit=scale===1?'kg':scale+' kg';
 const qty=Number($('mkQuantity').value);
 mount.innerHTML='<section class="field-unit"><img src="images/farms/0.webp" alt="Maize harvest in Keembe"><h3>Sell now or store?</h3><p id="sellDate"></p><div class="field-fields"><label>Offer now (K/unit)<input id="offer" type="number" min="0" step="any" placeholder="Buyer price"></label><label>Later offer (K/unit)<input id="later" type="number" min="0" step="any" placeholder="Buyer price"></label><label>Extra costs (K total)<input id="cost" type="number" min="0" step="any" placeholder="Storage, transport"></label><label>Expected loss (%)<input id="loss" type="number" min="0" max="99" step="any" placeholder="0 to 99"></label></div><output id="decision">Enter both buyer offers, extra costs and spoilage. Use zero if none.</output></section><section class="field-unit"><h3>What moves this estimate?</h3><div id="effects"></div><h3>Buyer demand</h3><p id="volume">Checking monthly volumes…</p></section><section class="field-unit"><h3>Estimate versus actual</h3><div id="tests"></div></section><section class="field-unit"><img src="images/farms/4.webp" alt="Farmers walking to their field"><h3>Policy alerts</h3><div id="fieldPolicy"></div></section>';
 $('sellDate').textContent=market+' · '+unit+' units · '+label(f.date)+' retail reference '+money(f.price*scale)+'. Use the quantity above and your own farm-gate offers.';
 function compare(){
  const [a,b,c,l]=['offer','later','cost','loss'].map(id=>$(id).valueAsNumber),n=$('mkQuantity').valueAsNumber;
  if(![a,b,c,l,n].every(x=>Number.isFinite(x)&&x>=0)||l>99||n<=0||n>1e6){$('decision').textContent='Enter valid quantities, offers, costs and loss.';return}
  const left=n*(1-l/100),delta=left*b-c-n*a;
  $('decision').textContent=(Math.abs(delta)<.005?'Both options break even.':(delta>0?'Storage returns ':'Selling now returns ')+money(Math.abs(delta))+' more.')+' Break-even later price: '+money((n*a+c)/left)+' per '+unit+'.';
 }
 for(const id of ['offer','later','cost','loss'])$(id).oninput=compare;
 $('mkQuantity').oninput=compare;
 const effects=Object.entries(f.effects||{}).filter(x=>Math.abs(x[1])*scale>=.005);
 if(effects.length){
  const top=Math.max(...effects.map(x=>Math.abs(x[1])));
  for(const [k,x] of effects){
   const line=make('div',{weather:'Rainfall',regions:'Regional prices',events:'Policy events'}[k],'compare');
   const bar=make('i','');bar.style.width=Math.abs(x)*37/top+'%';if(x<0)bar.style.background='#b36a22';
   line.append(bar,make('b',(x<0?'−':'+')+money(Math.abs(x)*scale)));$('effects').append(line);
  }
  $('effects').append(make('small','Change from setting each signal group to zero separately. These sensitivities do not add up to the price or prove causation.'));
 }else $('effects').append(make('p',f.method==='last'?'The last recorded price performed well enough to keep as the estimate.':'No measurable change from individual signal groups.'));
 const tests=$('tests');
 if(f.check?.length){
  const table=make('table','');table.innerHTML='<thead><tr><th>Month</th><th>Estimate</th><th>Actual</th><th>Error</th></tr></thead>';
  for(const [m,a,p] of f.check){const row=table.insertRow();for(const val of [label(m),money(p*scale),money(a*scale),money(Math.abs(p-a)*scale)])row.insertCell().textContent=val}
  tests.append(make('p','Historical tests · '+f.horizon+' months ahead. Mean absolute error '+money(f.mae[f.method]*scale)+' per '+unit+' across '+f.tests+' tests.'),table);
 }
 const query=new URLSearchParams({market:'eq.'+market,product:'eq.'+commodity,select:'kg,month',order:'month.desc',limit:'36'});
 db('ub_demand?'+query).then(list=>{if(v!==version)return;const d=demand(list);
 $('volume').textContent=d?label(now())+' · '+Math.round(d.kg)+' kg expected from recorded requests. Weighted three-month average. Mean error '+Math.round(d.error)+' kg over '+(d.count-3)+' tests.':'Need six consecutive months of confirmed buyer requests through last month. '+list.length+' monthly totals on file.'}).catch(()=>{if(v===version)$('volume').textContent='Buyer totals are temporarily unavailable.'});
 notices(active.report);
 const history=active.report.tracking?.[commodity]?.[market]||[];
 const box=make('details','');box.append(make('summary','Published forecasts and outcomes'));
 if(!history.length)box.append(make('p','No later observations have arrived for the saved forecasts yet.'));
 for(const item of history.slice(-12))box.append(make('p',label(item.date)+' · Published '+label(item.issued)+' · '+money(item.price*scale)+' estimated · '+money(item.actual*scale)+' recorded'));
 tests.append(box);
}
// Apply shared photographs to the page and to images rendered later by tools.
db('ub_photo_overrides?select=slot,url').then(rows=>{
 const replacements=new Map();
 for(const {slot,url} of rows){
  if(typeof url!=='string'||!url.startsWith('https://'))continue;
  replacements.set(String(slot),url);
  document.body.style.setProperty('--farm-img-'+slot,'url('+JSON.stringify(url)+')');
 }
 if(!replacements.size)return;
 const local=/images\/farms\/(\d)\.webp/;
 function apply(root){
  if(root.nodeType!==1)return;
  for(const element of [root,...root.querySelectorAll('img[src],[style]')]){
   if(element.closest('#ubFieldPhotos'))continue;
   if(element.tagName==='IMG'){
    const number=element.getAttribute('src')?.match(local)?.[1];
    const url=replacements.get(number);
    if(url){
     const original=element.getAttribute('src');
     element.addEventListener('error',()=>{element.src=original},{once:true});
     element.src=url;
     element.alt='Farming photograph';
    }
   }else{
    for(const prop of ['background-image','--local-photo','--field-photo']){
     const number=element.style.getPropertyValue(prop).match(local)?.[1];
     if(replacements.has(number))element.style.setProperty(prop,'var(--farm-img-'+number+')');
    }
   }
  }
 }
 apply(document.body);
 new MutationObserver(records=>{
  for(const record of records)for(const node of record.addedNodes)apply(node);
 }).observe(document.body,{childList:true,subtree:true});
}).catch(()=>{});
// Retain each column name when a table row becomes a card on small screens.
if(['prices','admin'].includes(page)){
 function labelTables(){
  for(const table of document.querySelectorAll('.table-wrap table,.fc-table-wrap table,.field-unit table')){
   const headers=Array.from(table.tHead?.rows[0]?.cells||[],cell=>cell.textContent.trim());
   if(!headers.length)continue;
   table.classList.add('ub-readable-table');
   table.setAttribute('role','table');
   table.tHead.setAttribute('role','rowgroup');
   table.tHead.rows[0].setAttribute('role','row');
   for(const header of table.tHead.rows[0].cells)header.setAttribute('role','columnheader');
   for(const body of table.tBodies){
    body.setAttribute('role','rowgroup');
    for(const row of body.rows){
     row.setAttribute('role','row');
     for(const [index,cell] of Array.from(row.cells).entries()){
      cell.setAttribute('role','cell');
      if(cell.colSpan!==1||!headers[index])continue;
      const existing=cell.querySelector(':scope > .ub-cell-label');
      if(existing){
       if(existing.textContent!==headers[index])existing.textContent=headers[index];
       continue;
      }
      const label=make('span',headers[index],'ub-cell-label');
      label.setAttribute('aria-hidden','true');
      cell.prepend(label);
     }
    }
   }
  }
 }
 let scheduled=false;
 const observer=new MutationObserver(records=>{
  if(scheduled||!records.some(record=>record.target.closest?.('table')||Array.from(record.addedNodes).some(node=>node.matches?.('table')||node.querySelector?.('table'))))return;
  scheduled=true;
  requestAnimationFrame(()=>{
   observer.disconnect();
   labelTables();
   observer.observe(document.body,{childList:true,subtree:true});
   scheduled=false;
  });
 });
 document.addEventListener('DOMContentLoaded',()=>{
  labelTables();
  observer.observe(document.body,{childList:true,subtree:true});
 },{once:true});
}
window.FieldMarket={db,read,choices,tools,demand,productList};
if (page !== 'prices' && page !== 'admin') {
 const ready = new Promise(resolve => {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', resolve, {once:true});
  else resolve();
 });
 Promise.all([read('outlook.json'), ready]).then(([report]) => {
  home(report);
  notices(report);
 }).catch(() => {
  // Price links and the independent published price list remain usable offline.
 });
}
})();
