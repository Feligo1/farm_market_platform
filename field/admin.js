window.fieldAdmin=async function(){
 const {db,read,choices,productList}=window.FieldMarket;
 const $=id=>document.getElementById(id);
 const root=$('fieldAdmin');root.textContent='Loading forecast controls…';
 try{
 const [r,controls]=await Promise.all([read('outlook.json'),db('ub_model_controls?id=eq.1')]);
 if(!controls.length)throw Error('No forecast configuration.');
 const config=controls[0];
 root.innerHTML='<div class="field-admin"><section class="field-unit"><h3>Model inputs</h3><p>Changes apply after the next successful training run.</p><label><input type="checkbox" id="policy"> Policy and fuel events</label><label><input type="checkbox" id="rain"> Rainfall</label><label><input type="checkbox" id="regional"> Regional price signals</label><p><button id="trainNow">Save and queue retraining</button></p><output id="trainResult"></output><a href="https://github.com/Feligo1/farm_market_platform/actions/workflows/maize-refresh.yml" target="_blank" rel="noopener">View job runs ↗</a></section><section class="field-unit"><h3>Source health</h3><div id="health"></div></section><section class="field-unit"><h3>Buyer volumes</h3><p>Use confirmed monthly totals in kilograms. A zero means no orders. Leave unreported months blank. Saving replaces the selected total.</p><div class="field-fields"><label>Product<select id="dProduct"></select></label><label>Market<select id="dMarket"></select></label><label>Completed month<input id="dMonth" type="month"></label><label>Requested kg<input type="number" min="0" id="dKg"></label></div><button id="dAdd">Save monthly total</button><output id="dResult"></output></section><section class="field-unit"><h3>Recorded volumes</h3><div id="dRows"></div></section></div>';
 const msg=(id,s)=>$(id).textContent=s;
 const keys=['policy','rain','regional'];
 for(const k of keys)$(k).checked=config[k];
 const pending=config.requested_at&&config.requested_at!==r.settings?.requested_at;
 msg('trainResult',pending?'Request queued. Checks run every six hours.':'Last report: '+(r.generated||r.month));
 $('trainNow').onclick=async()=>{
  $('trainNow').disabled=true;
  try{
   await db('ub_model_controls?id=eq.1','PATCH',{...Object.fromEntries(keys.map(k=>[k,$(k).checked])),requested_at:new Date().toISOString()});
   msg('trainResult','Queued. The next scheduled check runs within six hours, subject to GitHub availability.');
  }catch(e){msg('trainResult',e.message)}finally{$('trainNow').disabled=false}
 };
 const add=(id,s)=>{let p=document.createElement('p');p.textContent=s;$(id).append(p)};
 for(const [k,v] of Object.entries(r.feeds))add('health',k+' · '+(typeof v==='number'?v+' announcement matches':v));
 for(const [k,v] of Object.entries(r.drivers))add('health',({rain:'CHIRPS',mw:'Malawi',zw:'Zimbabwe',cd:'DR Congo'}[k]||k)+' · '+Object.keys(v).at(-1));
 const groups=productList(r);choices($('dProduct'),Object.keys(groups));
 const query=()=>new URLSearchParams({market:'eq.'+$('dMarket').value,product:'eq.'+$('dProduct').value,order:'month.desc',limit:'36'});
 async function show(){
   const q=String(query());msg('dRows','Loading…');
   try{const list=await db('ub_demand?'+q);if(q!==String(query()))return;
   msg('dRows',list.length?'':'No reported months.');
   for(const item of list)add('dRows',item.month.slice(0,7)+' · '+item.kg+' kg');
   }catch(e){msg('dRows',e.message)}
 }
 function choose(){choices($('dMarket'),Object.keys(groups[$('dProduct').value]));show()}
 $('dMarket').onchange=show;$('dProduct').onchange=choose;choose();
 $('dAdd').onclick=async()=>{
   const month=$('dMonth').value,kg=$('dKg').valueAsNumber;
   if(!/^\d{4}-\d{2}$/.test(month)||month>=new Date(Date.now()+7200000).toISOString().slice(0,7)||!Number.isFinite(kg)||kg<0)return msg('dResult','Choose a completed month and a nonnegative quantity.');
   try{
    await db('ub_demand?on_conflict=market,product,month','POST',{month:month+'-01',kg,product:$('dProduct').value,market:$('dMarket').value});
    msg('dResult','Saved '+month);show()
   }catch(e){msg('dResult',e.message)}
 };
 }catch(e){root.textContent=e.message}
};
