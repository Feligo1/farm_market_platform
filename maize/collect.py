"""Run from repository root. Save only normalized market series and dated event tags."""
import json, re, datetime as dt, concurrent.futures as cf
from pathlib import Path
from urllib.parse import urljoin,urlparse
from io import BytesIO
import pandas as pd
import requests
from bs4 import BeautifulSoup

ROOT=Path(__file__).parent
markets=['Soweto','Kabwe','Kitwe']
countries={'zm':'zambia','mw':'malawi','cd':'democratic-republic-of-the-congo','zw':'zimbabwe','rain':'zmb-rainfall-subnational'}
sources={'FRA':'https://fra.org.zm/index.php/news/','Ministry':'https://www.agriculture.gov.zm/','ZESCO':'https://www.zesco.co.zm/media_releases','ERB':'https://www.erb.org.zm/'}
rules={
 'purchase_update':r'(?=.*maize)(?=.*(?:bought|purchased|procured))',
 'procurement':r'(?=.*maize)(?=.*(?:purchas|buying|procurement|floor price|buy price|contracts))',
 'release':r'maize (?:sales|release)',
 'export_restricted':r'(?=.*maize)(?=.*export)(?=.*(?:ban|suspend|halt|cancel|restrict))',
 'export_reopened':r'(?=.*maize)(?=.*export)(?=.*(?:lift|resum|allow|reopen))',
 'power_loss':r'loss of \d+ mw|load[ -]?shedding|power rationing',
 'fuel_up':r'(?=.*(?:diesel|fuel|petrol))(?=.*(?:increase|raise|upward))',
 'fuel_down':r'(?=.*(?:diesel|fuel|petrol))(?=.*(?:decrease|reduce|downward))'}
def classify(title):
    t=' '.join(title.lower().split())
    if re.search(r'\b(no|not|denies|rumour|proposed|may (?:ban|close|buy|restrict|increase|lower)|could)\b',t):return []
    tags=[k for k,v in rules.items() if re.search(v,t)]
    if 'export_reopened' in tags and 'export_restricted' in tags:tags.remove('export_restricted')
    if 'fuel_up' in tags and 'fuel_down' in tags:return []
    return tags

def http(url):
    r=requests.get(url,timeout=45);r.raise_for_status();return r
def download(k):
    key=('wfp-food-prices-for-' if k!='rain' else '')+countries[k]
    meta=http('https://data.humdata.org/api/3/action/package_show?id='+key).json()['result']
    url=next(r['url'] for r in meta['resources'] if ('-full.csv' if k=='rain' else 'wfp_food_prices_') in r['url'])
    if urlparse(url).hostname!='data.humdata.org':raise ValueError(url)
    return pd.read_csv(BytesIO(http(url).content),low_memory=False)
def series(k,d):
    d=d.copy()
    d['month']=pd.to_datetime(d.date,errors='coerce').dt.strftime('%Y-%m')
    if k=='rain':
        d=d[(d.adm_level==1)&(d.version=='final')].copy()
        d['weighted']=d.rfh*d.n_pixels
        daily=d.groupby('date').agg({'weighted':'sum','n_pixels':'sum','PCODE':'nunique'})
        daily=daily[daily.PCODE==daily.PCODE.max()]
        mm=(daily.weighted/daily.n_pixels).groupby(daily.index.str[:7])
        return mm.sum()[mm.count()==3].rename('rain')
    d=d[(d.pricetype=='Retail')&(d.priceflag=='actual')].copy()
    if k!='zm':
        d=d[(d.commodity=='Maize')&(d.unit=='KG')].copy()
        d['usdprice']=pd.to_numeric(d.usdprice,errors='coerce')
        return d[d.usdprice>0].groupby('month').usdprice.median().rename(k)
    d=d[(d.commodity=='Maize (white)')&(d.currency=='ZMW')&d.market.isin(markets)&d.unit.isin(['KG','Tin (20 L)'])].copy()
    d['price']=pd.to_numeric(d.price,errors='coerce')
    return d[d.price>0].groupby(['market','unit','month']).price.median().reset_index()

def fuel(link):
    from pypdf import PdfReader
    page=BeautifulSoup(http(link).content,'html.parser')
    pdf=next((a['href'] for a in page.select('a[href]') if 'CurrentFuelPumpPrices' in a['href']),None)
    if not pdf or urlparse(pdf).hostname!='www.erb.org.zm':return []
    text=' '.join(PdfReader(BytesIO(http(pdf).content)).pages[0].extract_text().upper().split())
    m=re.search(r'PUMP PRICES FOR ([A-Z]+ 20[0-9]{2})',text)
    prices=re.search(r'DIESEL ([0-9]+[.][0-9]+) ([0-9]+[.][0-9]+)',text)
    if not m or not prices or 'CURRENT NEW' not in text:return []
    old,new=map(float,prices.groups())
    if new==old:return []
    date=dt.datetime.strptime(m[1],'%B %Y').date().isoformat()
    return [[date,'fuel_up' if new>old else 'fuel_down','ERB',pdf]]

def scrape(k):
    url=sources[k];soup=BeautifulSoup(http(url).content,'html.parser')
    if not soup.find('a'):raise ValueError('empty page')
    out=[]
    def record(date,title,link):
        if urlparse(link).hostname!=urlparse(url).hostname:return
        for tag in classify(title):out.append([date,tag,k,link])
    seen=set()
    for a in soup.select('a[href]'):
        link=urljoin(url,a['href'])
        if link in seen:continue
        seen.add(link)
        m=re.search(r'/(20\d\d)/(\d\d)/(\d\d)/([^/?]+)',link)
        if m:record('-'.join(m.groups()[:3]),m[4].replace('-',' '),link)
        elif k=='Ministry':
            monthly=re.search(r'/(20[0-9]{2})/([0-9]{2})/([a-z][^/?]+)',link)
            if monthly:
                end=pd.Period(monthly[1]+'-'+monthly[2],'M').end_time.date()
                if end<dt.date.today():record(str(end),monthly[3].replace('-',' '),link)
        if k=='ERB' and 'petroleum-pump-prices-press-statement' in link and urlparse(link).hostname=='www.erb.org.zm':
            try:out+=fuel(link)
            except Exception as e:print("ERB bulletin skipped",link,str(e)[:100])
    for post in soup.select('article, .blog-item'):
        a=post.select_one('h2 a,h3 a,h4 a')
        stamp=post.select_one('time[datetime], .blog-item-meta li:last-child')
        if not a or not stamp:continue
        date=pd.to_datetime(stamp.get('datetime',stamp.get_text(strip=True)),errors='coerce')
        if pd.isna(date):continue
        pdf=post.select_one('a[download]')
        record(str(date.date()),a.get_text(' ',strip=True),urljoin(url,(pdf or a).get('href','')))
    return out

def collect(local=False):
    def read(k):
        d=pd.read_csv(next(Path('.').glob(k+('*full.csv' if k=='rain' else 'wfp_food*.csv'))),low_memory=False) if local else download(k)
        return series(k,d)
    with cf.ThreadPoolExecutor(5) as pool:
        z,*others=pool.map(read,countries)
        events=json.loads((ROOT/'events.json').read_text())
        status={}
        jobs={k:pool.submit(scrape,k) for k in sources}
        for k,j in jobs.items():
            try:
                found=j.result();events+=found;status[k]=len(set(map(tuple,found)))
            except Exception as e:status[k]='unavailable';print(k,str(e)[:100])
    events=sorted(set(map(tuple,events)))
    (ROOT/'events.json').write_text(json.dumps(events,indent=2)+'\n')
    (ROOT/'feeds.json').write_text(json.dumps(status,indent=2)+'\n')
    z.to_csv(ROOT/'markets.csv',index=False)
    pd.concat(others,axis=1).sort_index().rename_axis('month').to_csv(ROOT/'drivers.csv',float_format='%.6f')
if __name__=='__main__':collect()
