'use strict';
const API='https://qlfsmwvehigoildkuevq.supabase.co/functions/v1/farmconnect-api';
const $=id=>document.getElementById(id);
const create=(tag,text,cls)=>{const el=document.createElement(tag);if(text!==undefined)el.textContent=String(text);if(cls)el.className=cls;return el};
let prices=[],savedAt='',offline=false,installEvent,loading=false;
let favorites=new Set();try{const stored=JSON.parse(localStorage.getItem('farmconnect-favorites-v1')||'[]');if(Array.isArray(stored))favorites=new Set(stored.filter(x=>typeof x==='string'))}catch{}
let savedOnly=false;
const keyFor=p=>JSON.stringify([name(p),locationName(p),p.unit||'']);
const cacheKey='farmconnect-public-prices-v1';
const name=p=>String(p.commodity_name||p.commodity||'');
const locationName=p=>String(p.market_name||p.market||p.province||p.location||'National average');
const date=p=>String(p.price_date||p.last_updated||'').slice(0,10);
const money=p=>'K'+Number(p.price).toLocaleString('en-ZM',{minimumFractionDigits:2,maximumFractionDigits:2});
async function api(path){const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),15000);try{const res=await fetch(API+path,{signal:controller.signal});if(!res.ok)throw Error('Service unavailable');const d=await res.json();if(d.success===false)throw Error('Service unavailable');return d}finally{clearTimeout(timer)}}
function row(title,detail,value,unit){const left=create('div');left.append(create('strong',title),create('small',detail));const r=create('div',undefined,'row');r.append(left);if(value){const right=create('div',undefined,'amount');right.append(create('span',value));if(unit)right.append(create('small',unit));r.append(right)}return r}
function latest(records){const seen=new Map();for(const p of records){const k=[name(p),locationName(p),p.unit||''].join('|');if(!seen.has(k)||date(p)>date(seen.get(k)))seen.set(k,p)}return [...seen.values()].sort((a,b)=>name(a).localeCompare(name(b))||locationName(a).localeCompare(locationName(b)))}
function render(){const list=latest(prices),q=$('commodity').value.toLowerCase(),market=$('market').value;const status=offline?'Offline: saved '+new Date(savedAt).toLocaleString()+' · not live.':'Published source records · historical averages, not live quotes.';
$('homeStatus').textContent=prices.length?status:'No published prices available.';$('priceStatus').textContent=prices.length?status:'No published prices available.';
const display=p=>{const el=row(name(p),locationName(p)+' · '+(date(p)||'Date not supplied'),money(p),p.unit?'/ '+p.unit:'');el.classList.add('price-row');const key=keyFor(p),b=create('button',favorites.has(key)?'★':'☆','star');b.type='button';b.setAttribute('aria-label','Save '+name(p)+' at '+locationName(p));b.setAttribute('aria-pressed',String(favorites.has(key)));b.addEventListener('click',()=>{if(favorites.has(key))favorites.delete(key);else favorites.add(key);try{localStorage.setItem('farmconnect-favorites-v1',JSON.stringify([...favorites]))}catch{}render();const next=[...document.querySelectorAll('.screen:not([hidden]) .star')].find(x=>x.getAttribute('aria-label')===b.getAttribute('aria-label'));next?.focus({preventScroll:true})});el.append(b);return el};
$('homePrices').replaceChildren(...list.slice(0,6).map(display));const filtered=list.filter(p=>name(p).toLowerCase().includes(q)&&(!market||locationName(p)===market)&&(!savedOnly||favorites.has(keyFor(p))));$('priceCount').textContent=filtered.length+' records';$('priceRows').replaceChildren(...filtered.map(display));if(!filtered.length)$('priceRows').append(row('No matching prices','Try another commodity or market.'));}
async function loadPrices(){if(loading)return;loading=true;$('refresh').disabled=true;$('connection').textContent='Updating…';try{const d=await api('/prices?limit=500');if(!Array.isArray(d.prices))throw Error('Unexpected price response');prices=d.prices.filter(p=>name(p)&&Number.isFinite(Number(p.price))&&Number(p.price)>0);savedAt=new Date().toISOString();offline=false;try{localStorage.setItem(cacheKey,JSON.stringify({prices,savedAt}))}catch{}}catch{offline=true;try{const c=JSON.parse(localStorage.getItem(cacheKey)||'null');prices=Array.isArray(c?.prices)?c.prices:[];savedAt=c?.savedAt||''}catch{prices=[]}}const old=$('market').value;$('market').replaceChildren(new Option('All available markets',''),...[...new Set(prices.map(locationName))].sort().map(v=>new Option(v,v)));$('market').value=[...$('market').options].some(o=>o.value===old)?old:'';render();if(offline&&!prices.length){$('homeStatus').textContent='Price service unavailable. Connect to the internet and retry.';$('priceStatus').textContent=$('homeStatus').textContent}finallyStatus()}
function finallyStatus(){loading=false;$('refresh').disabled=false;const state=offline?(prices.length?'offline':'error'):'online';$('connection').dataset.state=state;$('connection').textContent=state==='online'?'Connected':state==='offline'?'Saved data':'Unavailable'}
async function loadBuyers(){try{const d=await api('/buyers?limit=10');const rows=(d.buyers||[]).map(b=>row(b.commodity||'Produce',b.location||'Zambia',b.max_price?'K'+Number(b.max_price).toFixed(2):'',b.quantity_unit||''));$('buyers').replaceChildren(...rows);if(!rows.length)$('buyers').textContent='No buying requests published.'}catch{$('buyers').textContent='Buying requests unavailable.'}}
async function loadNews(){try{const d=await api('/news?limit=10');const rows=(d.news||[]).map(n=>{const a=create('a');a.href='news.html';a.style.cssText='color:inherit;text-decoration:none;display:block';a.append(row(n.title||'Agricultural news',n.summary||n.category||'Read article'));return a});$('articles').replaceChildren(...rows);if(!rows.length)$('articles').textContent='No news published.'}catch{$('articles').textContent='News unavailable.'}}
function show(tab){if(!['home','prices','marketplace','news','more'].includes(tab))tab='home';for(const s of document.querySelectorAll('.screen'))s.hidden=s.id!==tab;for(const b of document.querySelectorAll('nav button')){if(b.dataset.tab===tab)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')}if(tab==='marketplace')loadBuyers();if(tab==='news')loadNews();window.scrollTo(0,0)}
document.addEventListener('click',e=>{const b=e.target.closest('[data-tab]');if(b){if(location.hash.slice(1)===b.dataset.tab)show(b.dataset.tab);else location.hash=b.dataset.tab}});window.addEventListener('hashchange',()=>show(location.hash.slice(1)));$('commodity').addEventListener('input',render);$('market').addEventListener('change',render);$('refresh').addEventListener('click',loadPrices);window.addEventListener('online',loadPrices);
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvent=e;$('install').hidden=false});$('install').addEventListener('click',async()=>{if(installEvent){await installEvent.prompt();installEvent=null;$('install').hidden=true}});if('serviceWorker'in navigator)navigator.serviceWorker.register('service-worker.js').catch(()=>{});show(location.hash.slice(1));loadPrices();
$('savedOnly').addEventListener('click',()=>{savedOnly=!savedOnly;$('savedOnly').setAttribute('aria-pressed',String(savedOnly));render()});
window.addEventListener('offline',()=>{offline=true;render();$('connection').dataset.state='offline';$('connection').textContent='Offline'});

document.getElementById('quickSearch').addEventListener('submit',event=>{
 event.preventDefault();
 const saved=document.getElementById('savedOnly');
 if(saved.getAttribute('aria-pressed')==='true')saved.click();
 document.getElementById('market').value='';
 const input=document.getElementById('commodity');
 input.value=event.currentTarget.querySelector('input').value.trim();
 input.dispatchEvent(new Event('input'));
 location.hash='prices';
});
