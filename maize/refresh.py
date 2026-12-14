"""Refresh each independent source, retaining the last good data during outages."""
from collect import ROOT, download, series, countries, sources, scrape
from fews import refresh
import json, pandas as pd, concurrent.futures as cf
from outlook import run
from extended import update,other_prices
from control import settings
from archive import archive
from announcements import read_posts

def main():
    start=pd.Timestamp.now(tz='Africa/Lusaka')
    old=pd.read_csv(ROOT/'drivers.csv',index_col=0)
    data={}; feeds={}
    events=json.loads((ROOT/'events.json').read_text())
    with cf.ThreadPoolExecutor(4) as pool:
        prices=pool.submit(refresh)
        extra=pool.submit(update)
        notices={k:pool.submit(read_posts,k) for k in ['FRA','Ministry']}
        inputs={k:pool.submit(download,k) for k in countries}
        posts={k:pool.submit(scrape,k) for k in sources}
        for k,j in inputs.items():
            try:
                v=series(k,j.result())
                if k=='zm':other_prices(j.result())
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
        meta={}
        for k,j in notices.items():
            try:
                for d,t,org,u,info in j.result():
                    events.append([d,t,org,u])
                    meta[u]=info
            except Exception as e:print('Article feed unavailable',k,str(e)[:100])
        try:extra.result()
        except Exception as e:print('Supplemental series',str(e)[:120]);feeds['Regional updates']='unavailable'
        try:prices.result()
        except Exception as e:print(str(e)[:120]);feeds['FEWS NET']='unavailable'
    valid=[]
    for d,t,k,u in events:
        if u.startswith('https://') and pd.Timestamp(d).date()<=start.date():valid.append((d,t,k,u))
    (ROOT/'events.json').write_text(json.dumps(sorted(set(valid)),indent=2)+'\n')
    (ROOT/'feeds.json').write_text(json.dumps(feeds,indent=2)+'\n')
    pd.DataFrame(data).sort_index().rename_axis('month').to_csv(ROOT/'drivers.csv',float_format='%.6f')
    run(settings())
    archive()
    report=json.loads((ROOT/'outlook.json').read_text())
    report['generated']=start.isoformat()
    report['metadata']=meta
    (ROOT/'outlook.json').write_text(json.dumps(report,allow_nan=False,separators=(',',':'))+'\n')
    for market in list(report['markets'].values())+[m for products in report['products'].values() for m in products.values()]:
        for f in market['forecasts']:
            assert 0<=f['low']<=f['price']<=f['high'] and f['tests']>=12
    if not any(m['forecasts'] for m in report['markets'].values()):
        print('::warning::Market series too old. Forecasts withheld.')
if __name__=='__main__':main()
