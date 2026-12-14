from announcements import extract
from control import settings
from collect import ROOT
import json
assert not extract('Officials denied a maize export ban.')
assert not extract('A proposed maize export ban may affect prices.')
assert extract('FRA purchased 680,000 metric tonnes of white maize.') [0]['amount']=='680,000 metric tonnes'
assert extract('White maize buying price of K340 effective 1 May 2026.')[0]['kwacha']=='340'
r=json.loads((ROOT/'outlook.json').read_text())
for markets in [r['markets'],*r['products'].values()]:
 for record in markets.values():
  for f in record['forecasts']:
   assert f['low']<=f['price']<=f['high'] and f['tests']>=12
   assert max(record['history'])<f['date']
print('Data checks passed')
