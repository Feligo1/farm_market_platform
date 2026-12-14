"""Shared price-change models for matched FEWS NET white maize series."""
from train import features,fit,ROOT,rules,np,pd,json

def run():
    today=pd.Period(pd.Timestamp.now(tz='Africa/Lusaka').strftime('%Y-%m'),'M')
    df=pd.read_csv(ROOT/'fews.csv')
    df.index=pd.PeriodIndex(df.pop('month'),freq='M')
    df=df[df.index<today]
    end=df.index.max()
    drivers=pd.read_csv(ROOT/'drivers.csv',index_col=0)
    drivers.index=pd.PeriodIndex(drivers.index,freq='M')
    events=json.loads((ROOT/'events.json').read_text())
    names=sorted(df.market.unique())
    batches=[];live=[];results={}
    for k,name in enumerate(names):
        s=df[df.market==name].price.sort_index()
        assert s.index.is_unique and (s>0).all()
        p,x=features(s,drivers,events)
        results[name]={'history':{str(m):round(float(v),5) for m,v in s.tail(24).items()},'count':len(s),'forecasts':[]}
        for i in range(6,len(p)):
            if p.iloc[i-6:i+1].isna().any():continue
            window=x.iloc[i-5:i+1].to_numpy()
            for h in range(1,5):
                tensor=np.column_stack([window,np.tile(np.r_[np.eye(len(names))[k],h/4],(6,1))])
                origin=p.index[i];target=origin+h
                row=(name,origin,target,h,p.iloc[i],tensor)
                if i+h<len(p) and pd.notna(p.iloc[i+h]):batches.append((*row,p.iloc[i+h]))
                if i==len(p)-1 and 1<=today.ordinal-origin.ordinal<=2 and today<=target<=today+2:
                    live.append(row)
    cutoff=end-30
    training=[r for r in batches if r[2]<=cutoff]
    testing=[r for r in batches if r[1]>=cutoff]
    assert max(r[2] for r in training)<=min(r[1] for r in testing)
    def predict(train,test,events_on):
        def arr(rows):
            a=np.asarray([r[5] for r in rows],dtype='float32')
            if not events_on:
                pos=-(len(names)+1)
                a[:,:,pos-len(rules):pos]=0
            return a
        y=np.array([np.log(r[6]/r[4]) for r in train],dtype='float32')
        fn=fit(arr(train),y)
        return np.array([r[4] for r in test])*np.exp(fn(arr(test)))
    score=pd.DataFrame([(r[0],r[3],r[4],r[6]) for r in testing],columns=['market','h','last','actual'])
    score['events']=predict(training,testing,True)
    score['regional']=predict(training,testing,False)
    if live:
        full=predict(batches,live,True);control=predict(batches,live,False)
    for j,(name,origin,target,h,base,tensor) in enumerate(live):
        group=score[(score.market==name)&(score.h==h)]
        if len(group)<12:continue
        errors=group[['last','regional','events']].sub(group.actual,axis=0).abs()
        mae=errors.mean()
        winner=mae.idxmin()
        if mae[winner]>=.98*mae['last']:winner='last'
        recent=any(0<=origin.ordinal-pd.Period(e[0],'M').ordinal<6 for e in events)
        if winner=='events' and not recent:winner='regional' if mae['regional']<.98*mae['last'] else 'last'
        estimate=float({'last':base,'events':full[j],'regional':control[j]}[winner])
        spread=float(errors[winner].quantile(.8))
        item=dict(date=str(target),method=winner,horizon=h,price=round(estimate,2),
                  low=round(max(0,estimate-spread),2),high=round(estimate+spread,2),
                  tests=len(group),mae=mae.round(4).to_dict())
        results[name]['forecasts'].append(item)
    report=dict(month=str(today),cutoff=str(cutoff),markets=results,events=events,
        feeds=json.loads((ROOT/'feeds.json').read_text()),drivers={})
    for key in drivers:
        v=drivers[key].dropna()
        report['drivers'][key]={str(m):round(float(n),4) for m,n in v.tail(12).items()}
    assert len(results)>=3
    (ROOT/'outlook.json').write_text(json.dumps(report,allow_nan=False,separators=(',',':'))+'\n')
    for k,r in results.items():print(k,[(v['date'],v['method'],v['price']) for v in r['forecasts']])
if __name__=='__main__':run()
