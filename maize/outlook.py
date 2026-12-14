"""Direct pooled models. All inputs use information through the observation month."""
from train import features,fit,ROOT,rules,np,pd,json
from pathlib import Path

def load_market():
    grain=pd.read_csv(ROOT/'fews.csv').assign(product='White maize')
    return pd.concat([grain,pd.read_csv(ROOT/'meal.csv'),pd.read_csv(ROOT/'crops.csv')],ignore_index=True)

def run(config=None):
    cfg={'rain':True,'regional':True,'policy':True,**(config or {})}
    today=pd.Period(pd.Timestamp.now(tz='Africa/Lusaka').strftime('%Y-%m'),'M')
    df=load_market()
    df.index=pd.PeriodIndex(df.pop('month'),freq='M')
    df=df[df.index<today]
    drivers=pd.read_csv(ROOT/'drivers.csv',index_col=0)
    drivers.index=pd.PeriodIndex(drivers.index,freq='M')
    reg=pd.read_csv(ROOT/'regional.csv')
    reg=reg[reg.status=='Aggregated'].pivot(index='month',columns='country',values='median')
    reg.index=pd.PeriodIndex(reg.index,freq='M')
    drivers=drivers.join(reg.add_prefix('fresh_'),how='outer')
    events=json.loads((ROOT/'events.json').read_text())
    markets=sorted(df.market.unique());products=sorted(df['product'].unique())
    results={key:{} for key in products}
    names=markets+products
    batches=[];live=[]
    for (product,name),g in df.groupby(['product','market']):
        s=g.price.sort_index()
        assert s.index.is_unique and (s>0).all()
        p,x=features(s,drivers,events if cfg['policy'] else [])
        for col in drivers:
            if not cfg['rain' if col=='rain' else 'regional']:
                x[col]=0;x[col+'_missing']=1
        results[product][name]={'history':{str(m):round(float(v),5) for m,v in s.tail(24).items()},'count':len(s),'forecasts':[]}
        flags=np.array([float(n in (product,name)) for n in names])
        values=x.to_numpy(dtype='float32')
        for i in range(6,len(p)):
            if p.iloc[i-6:i+1].isna().any():continue
            for h in range(1,5):
                tensor=np.column_stack([values[i-5:i+1],np.tile(np.r_[flags,h/4],(6,1))]).astype('float32')
                origin=p.index[i];target=origin+h
                row=(name,origin,target,h,p.iloc[i],tensor,product)
                if i+h<len(p) and pd.notna(p.iloc[i+h]):batches.append((*row,p.iloc[i+h]))
                if i==len(p)-1 and 1<=today.ordinal-origin.ordinal<=2 and today<=target<=today+2:live.append(row)
    cutoff=df.index.max()-30
    training=[r for r in batches if r[2]<=cutoff]
    testing=[r for r in batches if r[1]>=cutoff]
    assert max(r[2] for r in training)<=min(r[1] for r in testing)
    pos=-(len(names)+1)
    groups={'weather':[i for i,c in enumerate(x) if c=='rain'],'regions':[i for i,c in enumerate(x) if c in drivers and c!='rain'],'events':list(range(pos-len(rules),pos))}
    def predict(train,test,with_events,explain=False):
        def arr(rows):
            a=np.asarray([r[5] for r in rows],dtype='float32')
            if not with_events:a[:,:,groups['events']]=0
            return a
        y=np.array([np.log(r[7]/r[4]) for r in train],dtype='float32')
        fn=fit(arr(train),y)
        base=np.array([r[4] for r in test])
        inp=arr(test);v=base*np.exp(fn(inp));deltas={}
        if explain:
            for group,cols in groups.items():
                masked=inp.copy();masked[:,:,cols]=0
                deltas[group]=v-base*np.exp(fn(masked))
        return v,deltas
    score=pd.DataFrame([(r[0],r[3],r[4],r[7],r[6],str(r[2])) for r in testing],columns=['market','h','last','actual','product_name','date'])
    for method in ['events','regional']:
        score[method]=predict(training,testing,method=='events')[0]
    if live:
        models={k:predict(batches,live,k=='events',True) for k in ['events','regional']}
    for j,(name,origin,target,h,base,tensor,product) in enumerate(live):
        group=score[(score.market==name)&(score.h==h)&(score.product_name==product)]
        if len(group)<12:continue
        errors=group[['last','regional','events']].sub(group.actual,axis=0).abs()
        mae=errors.mean()
        recent=cfg['policy'] and np.any(tensor[:,groups['events']])
        winner=mae.idxmin() if recent else 'regional'
        if mae[winner]>=.98*mae['last']:winner='last'
        estimate=float(base if winner=='last' else models[winner][0][j])
        spread=float(errors[winner].quantile(.8))
        item=dict(date=str(target),method=winner,horizon=h,price=round(estimate,2),
                  low=round(max(0,estimate-spread),2),high=round(estimate+spread,2),
                  tests=len(group),mae=mae.round(4).to_dict(),
                  effects={} if winner=='last' else {k:round(float(v[j]),4) for k,v in models[winner][1].items()},
                  check=[[m,round(float(a),3),round(float(b),3)] for m,a,b in group[['date','actual',winner]].tail(8).values])
        results[product][name]['forecasts'].append(item)
    report=dict(month=str(today),cutoff=str(cutoff),markets=results.pop('White maize'),products=results,events=events,
        feeds=json.loads((ROOT/'feeds.json').read_text()),settings=cfg,drivers={})
    for key in ['mw','cd','zw','rain']:
        v=drivers[key if key=='rain' else 'fresh_'+key.upper()].dropna()
        report['drivers'][key]={str(m):round(float(n),4) for m,n in v.tail(12).items()}
    assert len(report['markets'])>=3
    (ROOT/'outlook.json').write_text(json.dumps(report,allow_nan=False,separators=(',',':'))+'\n')
    print('Fitted',len(batches),'pairs;',len(live),'eligible projections')
if __name__=='__main__':run()
