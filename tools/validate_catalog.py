import json
from pathlib import Path
from collections import Counter
root=Path(__file__).resolve().parents[1]
cat=json.loads((root/'data/sprites.json').read_text(encoding='utf-8'))['sprites']
lev=json.loads((root/'data/levels.json').read_text(encoding='utf-8'))
ids={s['id']:s for s in cat}
assert len(ids)==len(cat)==80
ref=[s for s in cat if s['referenceType']=='fortnite-reference']
assert Counter(s['season'] for s in ref)=={'c7s3':25,'c7s4':27,'c7ms':17,'c8s1':10}
assert sum(len(s['variants']) for s in ref)==359
assert len(lev['seasons'])==4 and len(lev['routes'])==15
assert lev['schemaVersion']==1
seasons={s['id']:s for s in lev['seasons']}
assert len(seasons)==len(lev['seasons'])
assert len({r['id'] for r in lev['routes']})==len(lev['routes'])
assert len({tuple(r['chain']) for r in lev['routes']})==len(lev['routes'])
assert {s['mode'] for s in seasons.values()}=={'drop','match','flow','evolution'}
for season in seasons.values():
    assert season['xpToComplete']>0 and season['baseUnlockCount']>0 and season['collectionStep']==100
seen=[]
for route in lev['routes']:
    assert 5<=len(route['chain'])<=6
    assert len(set(route['chain']))==len(route['chain'])
    tiers=route['spawnTiers']
    weights=route['spawnWeights']
    assert len(tiers)==len(weights)>0 and sum(weights)==100
    assert tiers==sorted(set(tiers)) and all(1<=t<=len(route['chain']) for t in tiers)
    assert all(w>0 for w in weights)
    season=seasons[route['season']]
    expected_action='vanish-on-evolution' if season['mode']=='evolution' else 'vanish-on-merge'
    assert route['lastTierAction']==expected_action
    for t,sid in enumerate(route['chain'],1):
        s=ids[sid];seen.append(sid)
        assert s['season']==route['season'] and s['route']==route['id'] and s['tier']==t
        assert s['unlockCreations']==season['baseUnlockCount']+season['collectionStep']*(t-1)
        assert s['variants'][0]=='base' and len(set(s['variants']))==len(s['variants'])
        assert s['vfxProfile'] and s['customMotif']
assert Counter(seen)==Counter(ids.keys())

drop=json.loads((root/'data/drop.json').read_text(encoding='utf-8'))
assert len(drop['diameters'])==6 and drop['diameters']==sorted(set(drop['diameters']))
assert all(0<diameter<0.5 for diameter in drop['diameters'])
assert 0<drop['spawnY']<drop['dangerY']<drop['height']
assert all(value>0 for name,value in drop.items() if name!='diameters')
print('PASS: 79 reference families, 359 reference forms, 1 experimental Seed, 15 routes, 4 seasons, unique IDs, thresholds and full route coverage.')
