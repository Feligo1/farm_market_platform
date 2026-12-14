"""FEWS NET published retail grain medians and Zambian meal histories."""
import pandas as pd, requests,concurrent.futures as cf
from fews import ROOT,URL
from pathlib import Path
def period(arg):
    c,start,end=arg
    params={'country_code':c,'format':'json','page_size':500,'start_date':start,'end_date':end}
    if c!='ZM':params['cpcv2']='R01122AC'
    r=requests.get(URL,params=params,timeout=65);r.raise_for_status()
    pack=r.json()
    if pack['next']:raise ValueError('incomplete period')
    rows=[]
    for x in pack['results']:
        if x['data_usage_policy']!='Public' or x['price_type']!='Retail' or x['collection_status']!='Published' or x['country_code']!=c:continue
        if c=='ZM':
            if x['status']!='Collected' or x['unit']!='kg' or x['currency']!='ZMW' or x['product'] not in ['Breakfast Maize Meal','Roller Maize Meal']:continue
            price=x['value']
        else:
            if x['status'] not in ['Collected','Aggregated'] or x['common_unit']!='kg' or x['common_currency']!='USD' or x['product']!='Maize Grain (White)':continue
            price=x['common_currency_price']
        if price and float(price)>0:rows.append([c,x['market'],x['period_date'][:7],x['product'],x['status'],float(price)])
    return pd.DataFrame(rows,columns=['country','market','month','product','status','price'])
def update(initial=False):
    today=pd.Timestamp.now(tz='Africa/Lusaka')
    jobs=[('ZM',f'{y}-01-01',f'{y}-12-31') for y in range(2014 if initial else today.year-1,today.year+1)]
    for c in ['MW','CD','ZW']:
        for q in pd.period_range('2024Q1' if initial else str(today.year)+'Q1',today.strftime('%Y-%m'),freq='Q'):
            jobs.append((c,str(q.start_time.date()),str(q.end_time.date())))
    frames=[]
    with cf.ThreadPoolExecutor(4) as pool:
        for arg,j in [(a,pool.submit(period,a)) for a in jobs]:
            try:frames.append(j.result());print(arg,len(frames[-1]),flush=True)
            except Exception as e:print(arg,str(e)[:85],flush=True)
    if not frames:raise RuntimeError('FEWS NET refresh failed')
    d=pd.concat(frames)
    def store(name,data,keys):
        path=ROOT/name
        if path.exists():data=pd.concat([pd.read_csv(path),data])
        if not data.empty:data.drop_duplicates(keys,keep='last').sort_values(keys).to_csv(path,index=False,float_format='%.7f')
    store('meal.csv',d[d.country=='ZM'][['market','month','product','price']],['product','market','month'])
    regional=d[d.country!='ZM'].groupby(['country','month','status']).price.agg(['median','count']).reset_index()
    store('regional.csv',regional,['country','month','status'])
if __name__=='__main__':update(True)

def other_prices(d):
    names=set(pd.read_csv(ROOT/'fews.csv').market)
    a=d[(d.priceflag=='actual')&(d.pricetype=='Retail')&(d.currency=='ZMW')&(d.unit=='KG')&d.commodity.isin(['Beans (dry)','Groundnuts (shelled)','Rice (local)']) & d.market.isin(names)].copy()
    a['month']=a.date.str[:7]
    a['price']=pd.to_numeric(a.price,errors='coerce')
    out=a[a.price>0].rename(columns={'commodity':'product'}).groupby(['market','month','product']).price.median().reset_index()
    if not out.empty:out.to_csv(ROOT/'crops.csv',index=False)
