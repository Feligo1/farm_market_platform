"""Read public training preferences. Only authenticated admins can write them."""
import os,json,requests
from collect import ROOT
URL='https://qlfsmwvehigoildkuevq.supabase.co/rest/v1/ub_model_controls?id=eq.1'
KEY='sb_publishable_lkLRY1B9KdBRQzauYMz65w_SeejDrHk'
def settings():
    r=requests.get(URL,headers={'apikey':KEY},timeout=25)
    r.raise_for_status()
    cfg=r.json()[0]
    return {k:cfg[k] for k in ('policy','regional','rain','requested_at')}
if __name__=='__main__':
    old=json.loads((ROOT/'outlook.json').read_text()).get('settings',{})
    cfg=settings()
    import datetime
    d=datetime.datetime.now(datetime.timezone.utc)
    enabled=os.getenv('GITHUB_EVENT_NAME')!='schedule' or cfg.get('requested_at')!=old.get('requested_at') or (d.weekday()==0 and 4<=d.hour<10)
    with open(os.environ['GITHUB_OUTPUT'],'a') as f:print('run_model='+str(enabled).lower(),file=f)
