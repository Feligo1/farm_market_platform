"""One month ahead, per market, per unit. No future observations in feature windows."""
import os
os.environ['KERAS_BACKEND']='jax'
os.environ['OMP_NUM_THREADS']='1'
import json
import numpy as np
import pandas as pd
import keras
from xgboost import XGBRegressor
from collect import ROOT, rules, markets

def features(series,drivers,events):
    idx=pd.period_range(series.index.min(),series.index.max(),freq='M')
    price=series.reindex(idx)
    x=pd.DataFrame(index=idx)
    x['return']=np.log(price).diff()
    x['sin']=np.sin(idx.month*2*np.pi/12)
    x['cos']=np.cos(idx.month*2*np.pi/12)
    # Allow one month for external data to be published. No backward filling.
    ext=drivers.reindex(idx).shift(1)
    for name in drivers:
        x[name]=ext[name]/100 if name=='rain' else np.log(ext[name].where(ext[name]>0)).diff()
        x[name+'_missing']=x[name].isna().astype(float)
        x[name]=x[name].fillna(0)
    for tag in rules:
        dates={pd.Period(d,'M') for d,t,*_ in events if tag==t}
        x[tag]=[float(m in dates) for m in idx]
    return price,x

def fit(x,y):
    keras.utils.clear_session()
    keras.utils.set_random_seed(42)
    tree=XGBRegressor(n_estimators=65,max_depth=2,learning_rate=.05,reg_lambda=3,n_jobs=1,random_state=42)
    tree.fit(x.reshape(len(x),-1),y)
    net=keras.Sequential([keras.Input(shape=x.shape[1:]),keras.layers.LSTM(8),keras.layers.Dense(1)])
    net.compile(optimizer=keras.optimizers.Adam(.005),loss='mae')
    net.fit(x,y,epochs=18,batch_size=128,shuffle=False,verbose=0)
    def predict(a):
        return .5*tree.predict(a.reshape(len(a),-1))+.5*net.predict(a,verbose=0).ravel()
    return predict

def assess(s,drivers,events,today):
    p,x=features(s,drivers,events)
    out={'count':len(s),'last':str(s.index.max()),'price':float(s.iloc[-1]),'status':'Insufficient consecutive history'}
    samples=[i for i in range(6,len(p)-1) if p.iloc[i-6:i+2].notna().all()]
    if len(samples)<60:return out
    a=np.array([x.iloc[i-5:i+1].values for i in samples],dtype='float32')
    base=p.values[samples];actual=p.values[np.array(samples)+1]
    y=np.log(actual/base).astype('float32')
    test=24
    pred=fit(a[:-test],y[:-test])(a[-test:])
    def mae(v):return round(float(np.mean(abs(v-actual[-test:]))),4)
    no_events=a.copy()
    no_events[:,:,-len(rules):]=0
    neutral=fit(no_events[:-test],y[:-test])(no_events[-test:])
    control=mae(base[-test:]*np.exp(neutral))
    score=mae(base[-test:]*np.exp(pred));baseline=mae(base[-test:])
    out.update(without_events=control,mae=score,baseline=baseline,test=test,start=str(p.index[samples[-test]+1]),
               end=str(p.index[samples[-1]+1]),train=len(a)-test,status='Historical evaluation only')
    if p.index[-1]!=today-1 or p.tail(7).isna().any():return out
    if score>=min(baseline,control):
        out['status']='Did not beat both benchmarks'
        return out
    if x.iloc[-1].filter(like='_missing').sum() or not any(0<=today.ordinal-pd.Period(e[0],'M').ordinal<=3 for e in events):
        out['status']='External inputs need updating'
        return out
    delta=fit(a,y)(x.tail(6).values.astype('float32')[None])[0]
    out.update(status='Experimental',forecast=round(float(p.iloc[-1]*np.exp(delta)),2),target=str(today))
    return out

def run():
    today=pd.Timestamp.now(tz='Africa/Lusaka').strftime('%Y-%m')
    local=pd.read_csv(ROOT/'markets.csv')
    drivers=pd.read_csv(ROOT/'drivers.csv',index_col=0)
    drivers.index=pd.PeriodIndex(drivers.index,freq='M')
    events=json.loads((ROOT/'events.json').read_text())
    result={'month':today,'feeds':json.loads((ROOT/'feeds.json').read_text()),'events':events,'markets':[],
            'drivers':{k:str(drivers[k].last_valid_index()) for k in drivers}}
    for name in markets:
        for unit,g in local[local.market==name].groupby('unit'):
            s=g.set_index('month').price.sort_index()
            s.index=pd.PeriodIndex(s.index,freq='M')
            assert s.index.is_unique and (s>0).all()
            row=dict(market=name,unit=unit,**assess(s,drivers,events,pd.Period(today,'M')))
            print(row,flush=True);result['markets'].append(row)
    (ROOT/'report.json').write_text(json.dumps(result,indent=2,allow_nan=False)+'\n')
if __name__=='__main__':run()
