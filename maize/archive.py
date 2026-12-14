"""Keep original monthly projections distinct from retrospective backtests."""
from collect import ROOT,json
def archive():
    path=ROOT/'vintages.json'
    ledger=json.loads(path.read_text()) if path.exists() else {}
    report=json.loads((ROOT/'outlook.json').read_text())
    tracked={}
    for p,markets in {'White maize':report['markets'],**report.get('products',{})}.items():
        for m,r in markets.items():
            key=p+'|'+m
            items=ledger.setdefault(key,{})
            for f in r['forecasts']:
                items.setdefault(report['month']+'|'+f['date'],f['price'])
            for k,v in items.items():
                issued,date=k.split('|')
                if date in r['history']:
                    tracked.setdefault(p,{}).setdefault(m,[]).append(dict(issued=issued,date=date,price=v,actual=r['history'][date]))
    report['tracking']=tracked
    path.write_text(json.dumps(ledger,sort_keys=True,indent=2)+'\n')
    (ROOT/'outlook.json').write_text(json.dumps(report,allow_nan=False,separators=(',',':'))+'\n')
if __name__=='__main__':archive()
