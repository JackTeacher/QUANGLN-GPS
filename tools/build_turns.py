"""Attach usable directional turn arrows and exact traffic node memberships to OSM ways."""
import json
from collections import defaultdict
from pathlib import Path
import sys
import osmium
from build_vietnam import lanes, structure, ROADS

def build(path):
    root=Path(__file__).resolve().parents[1]/'app/src/main/assets/map/drive'
    root.mkdir(exist_ok=True)
    directions, positions, attached = {}, {}, defaultdict(set)
    data=osmium.FileProcessor(path,osmium.osm.NODE | osmium.osm.WAY)
    for obj in data.with_filter(osmium.filter.KeyFilter('highway','traffic_sign','traffic_calming',
                'barrier','railway','enforcement','hazard','man_made')):
        t=obj.tags
        if obj.is_node():
            if obj.location.valid() and (t.get('highway') in ('traffic_signals','stop','give_way','speed_camera') or
                    any(k in t for k in ('traffic_sign','enforcement','traffic_calming','hazard')) or
                    t.get('railway')=='level_crossing' or t.get('barrier')=='toll_booth' or
                    t.get('man_made')=='surveillance'):
                positions[obj.id]=f'{round(obj.location.lon*1e6)},{round(obj.location.lat*1e6)}'
            continue
        if t.get('highway','').removesuffix('_link') not in ROADS or t.get('area')=='yes':
            continue
        for n in obj.nodes:
            if n.ref in positions:
                attached[positions[n.ref]].add(obj.id)
        if not any(k in t for k in ('turn:lanes','turn:lanes:forward','turn:lanes:backward')):
            continue
        info=lanes(t)
        if info and not info[-1] and not structure(t,info) and any(info[3:5]):
            directions[obj.id]=info[3:5]
    # IDs are authoritative only at actual shared nodes, never for a nearby POI.
    values={k:sorted(v) for k,v in sorted(attached.items())}
    print('Directional lane ways and signal/sign nodes:',len(directions),len(values))
    (root/'details.json').write_text(json.dumps({'lanes':directions,'nodes':values},separators=(',',':')),encoding='utf8')

if __name__=='__main__':
    build(sys.argv[1])
