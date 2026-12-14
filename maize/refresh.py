"""Refresh each independent source, retaining the last good data during outages."""
from collect import ROOT, download, series, countries, sources, scrape
from fews import refresh
import json, pandas as pd, concurrent.futures as cf
from outlook import run

def main():
    start=pd.Timestamp.now(tz='Africa/Lusaka')
    old=pd.read_csv(ROOT/'drivers.csv',index_col=0)
    data={}; feeds={}
    events=json.loads((ROOT/'events.json').read_text())
    with cf.ThreadPoolExecutor(4) as pool:
        prices=pool.submit(refresh)
        inputs={k:pool.submit(download,k) for k in countries}
        posts={k:pool.submit(scrape,k) for k in sources}
        for k,j in inputs.items():
            try:
                v=series(k,j.result())
                if v.empty:raise ValueError('nothing collected')
                if k=='zm':
                    current=pd.read_csv(ROOT/'markets.csv')
                    merged=pd.concat([current,v]).drop_duplicates(['market','unit','month'],keep='last')
                    merged.to_csv(ROOT/'markets.csv',index=False)
                else:data[k]=v.combine_first(old[k])
            except Exception as e:
                print(k,str(e)[:120]);feeds[k]='unavailable'
                if k!='zm':data[k]=old[k]
        for k,j in posts.items():
            try:
                found=j.result();events.extend(found);feeds[k]=len(set(map(tuple,found)))
            except Exception as e:print(k,str(e)[:120]);feeds[k]='unavailable'
        try:prices.result()
        except Exception as e:print(str(e)[:120]);feeds['FEWS NET']='unavailable'
    valid=[]
    for d,t,k,u in events:
        if u.startswith('https://') and pd.Timestamp(d).date()<=start.date():valid.append((d,t,k,u))
    (ROOT/'events.json').write_text(json.dumps(sorted(set(valid)),indent=2)+'\n')
    (ROOT/'feeds.json').write_text(json.dumps(feeds,indent=2)+'\n')
    pd.DataFrame(data).sort_index().rename_axis('month').to_csv(ROOT/'drivers.csv',float_format='%.6f')
    run()
    report=json.loads((ROOT/'outlook.json').read_text())
    for market in report['markets'].values():
        for f in market['forecasts']:
            assert 0<=f['low']<=f['price']<=f['high'] and f['tests']>=12
    if not any(m['forecasts'] for m in report['markets'].values()):
        print('::warning::Market series too old. Forecasts withheld.')
if __name__=='__main__':main()
