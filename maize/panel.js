(async function(){
  const root=document.getElementById('maizeEvidence');
  const node=(tag,label)=>{const n=document.createElement(tag);n.textContent=label;return n};
  try{
    const response=await fetch('maize/report.json',{cache:'no-cache'});
    if(!response.ok)throw Error();
    const report=await response.json();
    const current=new Date(Date.now()+7200000).toISOString().slice(0,7);
    const table=node('table','');table.className='fc-table';
    function row(values,header=false){
      const r=table.insertRow();
      values.forEach(v=>r.append(node(header?'th':'td',v)));
    }
    row(['Market','Latest WFP observation','Coverage','One-month outlook'],true);
    for(const market of ['Soweto','Kabwe','Kitwe']){
      const data=report.markets.filter(r=>r.market===market);
      if(!data.length)row([market,'No separate series','—','Awaiting verified prices']);
      for(const r of data){
        const active=r.target===current && r.forecast>0;
        row([market,'K'+r.price.toFixed(2)+' / '+r.unit+' · '+r.last,r.count+' months',
          active?'Experimental · K'+r.forecast.toFixed(2)+' / '+r.unit+' · '+r.target:
          r.target?'Expired forecast':r.status]);
      }
    }
    const wrap=node('div','');wrap.className='fc-table-wrap';wrap.append(table);
    root.replaceChildren(wrap);
    const details=node('details','');
    details.append(node('summary','Compare models and review sources · '+report.month));
    details.append(node('p','Mean absolute error in kwacha per unit over the last 24 eligible one-month predictions. Lower is better. The same XGBoost + LSTM model is tested with and without event tags.'));
    for(const r of report.markets.filter(r=>r.test)){
      details.append(node('p',r.market+' / '+r.unit+' · '+r.start+' to '+r.end+' · With events K'+r.mae.toFixed(3)+' · Without events K'+r.without_events.toFixed(3)+' · Last price K'+r.baseline.toFixed(3)));
    }
    const names={mw:'Malawi',cd:'DRC',zw:'Zimbabwe',rain:'CHIRPS rainfall'};
    details.append(node('p','Latest available inputs · '+Object.entries(report.drivers).map(([k,v])=>names[k]+' '+v).join(' · ')));
    details.append(node('p','Announcement matches on last refresh · '+Object.entries(report.feeds).map(([k,v])=>k+' '+v).join(' · ')));
    details.append(node('p','Historical tags include FAO policy reports. Coverage is incomplete. A match indicates an announcement, not its effect on prices.'));
    const list=node('ul','');
    for(const [d,t,k,url] of [...report.events].reverse()){
      if(!url.startsWith('https://'))continue;
      const a=node('a',d+' · '+k+' · '+t.replaceAll('_',' '));
      a.href=url;a.className='fc-link';a.target='_blank';a.rel='noopener noreferrer';
      const li=node('li','');li.append(a);list.append(li);
    }
    details.append(list);
    const sources=node('a','Data sources, licences and method ↗');
    sources.href='https://github.com/Feligo1/farm_market_platform/blob/main/maize/README.md';
    sources.className='fc-link';details.append(sources);root.append(details);
  }catch{root.textContent='Market evaluation is unavailable. The national outlook remains separate.'}
})();
