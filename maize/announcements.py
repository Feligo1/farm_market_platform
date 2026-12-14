"""Extract policy actions, timing and quantity from dated public releases."""
import re,html
from bs4 import BeautifulSoup
from collect import classify,http,sources
def extract(text):
    sentences=re.split(r'(?<=[.!?])\s+|[;\n]',text)
    events=[]
    for s in sentences:
        if re.search(r'\b(denied|denies|unlikely|proposal|rumou?r|considering|might|not yet|plans to|calls? for|urges?)\b',s,re.I):continue
        tags=classify(re.sub(r'(?i)\bMay (?=\d{1,4})','month ',s))
        if not tags:continue
        volume=re.search(r'([\d,]+(?:\.\d+)?)\s*(metric tonnes?|tonnes?|MT|kg)\b',s,re.I)
        money=re.search(r'\b(?:K|ZMW)\s*([\d,.]+)',s,re.I)
        date=re.search(r'(?i)\b(?:until|effective|from|through)\s+(\d{1,2}(?:st|rd|nd|th)?\s+[a-z]+\s+20\d\d)',s)
        for tag in tags:events.append({'tag':tag,'amount':volume[0] if volume else None,'kwacha':money[1] if money else None,'timing':date[0] if date else None})
    return events
def read_posts(org):
    url=sources[org].split('/index.php')[0].rstrip('/')+'/wp-json/wp/v2/posts'
    posts=http(url+'?search=maize&per_page=20&_fields=date,title,excerpt,link').json()
    out=[]
    for post in posts:
        if not post['link'].startswith(url.split('/wp-json')[0]+'/'):continue
        text='\n'.join(BeautifulSoup(html.unescape(post[k]['rendered']),'html.parser').get_text(' ',strip=True) for k in ['title','excerpt'])
        for info in extract(text):
            out.append((post['date'][:10],info['tag'],org,post['link'],info))
    return out
