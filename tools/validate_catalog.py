"""Validate the v2 catalog and the DROP pools against its stable IDs."""
import json
from collections import Counter
from math import hypot
from pathlib import Path

root = Path(__file__).resolve().parents[1]
catalog = json.loads((root / 'data/SPRITE_CATALOG.v2.json').read_text(encoding='utf-8'))
drop = json.loads((root / 'data/drop.json').read_text(encoding='utf-8'))
families = {item['familyId']: item for item in catalog['families']}
assert catalog['schemaVersion'] == 2 and len(families) == len(catalog['families']) == 79
assert Counter(item['season'] for item in families.values()) == {
    'c7s3': 25, 'c7s4': 27, 'c7ms': 17, 'c8s1': 10,
}
forms = Counter()
ids = set()
for family_id, family in families.items():
    season, slug = family_id.split(':')
    assert season == family['season']
    variants = family['variants']
    forms[season] += len(variants)
    assert 'base' in {form['variant'] for form in variants}
    if family['kind'] == 'special':
        assert family['ability'] and len(variants) == 1
        assert variants[0]['tier'] is None and variants[0]['nextId'] is None
    else:
        assert family['kind'] == 'family' and family['ability'] is None
        ordered = sorted(variants, key=lambda form: form['tier'])
        assert ordered[0]['variant'] == 'base'
        for index, form in enumerate(ordered, 1):
            assert form['tier'] == index
            expected = ordered[index]['id'] if index < len(ordered) else None
            assert form['nextId'] == expected, form['id']
    for form in variants:
        variant = form['variant']
        assert form['id'] == f'{family_id}:{variant}' and form['id'] not in ids
        ids.add(form['id'])
        path = f'public/assets/spirits/{season}/{slug}/{variant}'
        assert form['master'] == path + '.png'
        assert form['runtime'] == path + '.webp'
        assert form['sourceCard'] is None or form['sourceCard'].startswith('https://fortnite.gg/sprites/')
        assert all(form.get(field) for field in ('assetStatus', 'releaseStatus', 'permissionStatus'))
assert forms == {'c7s3': 117, 'c7s4': 162, 'c7ms': 59, 'c8s1': 21}
assert sum(f['kind'] == 'special' and f['season'] == 'c7s3' for f in families.values()) == 5
assert drop['specialId'] in ids and families[drop['specialId'].rsplit(':', 1)[0]]['ability'] == 'blast'
assert 0 < drop['baseDiameter'] <= drop['maxDiameter'] < 0.5 and drop['tierScale'] > 1
assert 0 < drop['spawnY'] < drop['dangerY'] < drop['height']
assert 0 <= drop['specialChance'] <= 1 and drop['specialInterval'] > 0 and drop['spawnCopies'] > 0
assert len({pool['id'] for pool in drop['pools']}) == len(drop['pools'])
for pool in drop['pools']:
    assert 0 < len(set(pool['families'])) == len(pool['families']) <= drop['maxActiveFamilies']
    assert all(families[key]['season'] == 'c7s3' and families[key]['kind'] == 'family' for key in pool['families'])
colliders = json.loads((root / 'data/drop-colliders.json').read_text(encoding='utf-8'))
assert set(colliders) <= ids
for collider in colliders.values():
    assert len(collider['pivot']) == 2 and all(0 <= v <= 1 for v in collider['pivot'])
    assert collider['radiusPx'] > 0
    hull = collider['hull']
    assert 3 <= len(hull) <= 48 and len({tuple(v) for v in hull}) == len(hull)
    assert all(len(v) == 2 and hypot(*v) <= 1.01 for v in hull)
    turns = []
    for index, (ax, ay) in enumerate(hull):
        bx, by = hull[(index + 1) % len(hull)]
        cx, cy = hull[(index + 2) % len(hull)]
        turns.append((bx-ax)*(cy-by) - (by-ay)*(cx-bx))
    assert all(turn > 0 for turn in turns) or all(turn < 0 for turn in turns)
print('PASS: 79 families, 359 forms, 20 ordinary Runners branches, 5 Runners specials, valid DROP pools.')
