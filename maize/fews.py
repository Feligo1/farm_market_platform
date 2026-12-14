import requests,pandas as pd
from pathlib import Path
ROOT=Path(__file__).parent
URL='https://fdw.fews.net/api/marketpricefacts/'
def fetch(year,end=None):
    args=dict(country_code='ZM',cpcv2='R01122AC',start_date=f'{year}-01-01',format='json',page_size=500)
    if end: args['end_date']=f'{end}-12-31'
    r=requests.get(URL,params=args,timeout=75);r.raise_for_status()
    data=r.json()
    if data['next']:raise ValueError('Incomplete FEWS period')
    rows=[]
    for i in data['results']:
        if (i['country_code'],i['product'],i['status'],i['currency'],i['unit'],i['price_type'],i['collection_status'],i['data_usage_policy'])!=('ZM','Maize Grain (White)','Collected','ZMW','kg','Retail','Published','Public'):continue
        if i['value'] and float(i['value'])>0:rows.append([i['market'],i['period_date'][:7],float(i['value'])])
    return pd.DataFrame(rows,columns=['market','month','price'])
def refresh():
    path=ROOT/'fews.csv'
    now=pd.Timestamp.now(tz='Africa/Lusaka')
    frames=[pd.read_csv(path)] if path.exists() else []
    start=now.year-1 if frames else 2005
    while start<=now.year:
        frames.append(fetch(start,start+1 if start+1<now.year else None))
        start+=2
    prices=pd.concat(frames).drop_duplicates(['market','month'],keep='last').sort_values(['market','month'])
    if prices.empty:raise ValueError('Empty FEWS data')
    prices.to_csv(path,index=False)
if __name__=='__main__':refresh()
