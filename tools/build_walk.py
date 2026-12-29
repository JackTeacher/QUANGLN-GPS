"""Offline pedestrian graphs. Pass the same Geofabrik Vietnam extract as build_vietnam.py."""
import json
from collections import defaultdict
from pathlib import Path
import sys
import osmium

DEST = Path(__file__).resolve().parents[1] / 'app/src/main/assets/map'
AREAS = {
    'saigon': [106.632, 10.736, 106.726, 10.812],
    'hanoi': [105.801, 20.995, 105.877, 21.061],
    'danang': [108.179, 16.035, 108.25, 16.095],
    'haiphong': [106.644,20.821,106.738,20.889],
    'hue': [107.548,16.427,107.636,16.502],
    'nhatrang': [109.153,12.202,109.223,12.288],
    'dalat': [108.405,11.906,108.481,11.98],
    'vungtau': [107.053,10.323,107.122,10.407],
    'cantho': [105.736,10,105.817,10.08],
    'buonmathuot': [107.99,12.642,108.085,12.724],
    'bienhoa': [106.78,10.925,106.886,10.99]
}
ALLOW = {'footway','pedestrian','residential','living_street','steps','tertiary','secondary',
         'unclassified','path','service','primary'}
def area(x,y):
    for key,(w,s,e,n) in AREAS.items():
        if w<=x<=e and s<=y<=n:
            return key

def walkable(t):
    if any(key in t for key in ('access:conditional','foot:conditional','opening_hours')):
        return False
    return (t.get('foot',t.get('access','yes')) in ('yes','designated','permissive')
            and t.get('area')!='yes' and t.get('motorroad')!='yes'
            and t.get('sidewalk') not in ('no','separate','none')
            and t.get('service') not in ('driveway','parking_aisle','emergency_access')
            and t.get('highway') in ALLOW and 'construction' not in t)

def build(source):
    areas = {a:dict(nodes=[],ways=[],bounds=b) for a,b in AREAS.items()}
    indices=defaultdict(dict)
    blocked=set()
    objects=osmium.FileProcessor(source).with_locations('sparse_mem_array')
    for obj in objects.with_filter(osmium.filter.KeyFilter('barrier','highway','access','foot','entrance')):
        t=obj.tags
        if obj.is_node() and obj.location.valid():
            x,y=obj.location.lon,obj.location.lat
            if t.get('foot', t.get('access','yes')) not in ('yes','permissive','designated') or (
                'barrier' in t and t.get('barrier') not in ('entrance','bollard','cycle_barrier','kerb') and t.get('foot')!='yes'):
                if area(x,y):
                    blocked.add(obj.id)
        if not obj.is_way() or not walkable(t) or len(obj.nodes)<2:
            continue
        first=obj.nodes[0]
        if not first.location.valid():
            continue
        a=area(first.lon,first.lat)
        if not a:
            continue
        index=indices[a]
        graph=areas[a]
        # Node identity preserves grade separation at bridges and crossings.
        run=[]
        direction=t.get('oneway:foot','no')
        if direction not in ('yes','1','true','-1','no','0','false'):
            continue
        def emit():
            if len(run)>1:
                graph['ways'].append([t.get('name:vi') or t.get('name',''),t['highway'],
                    int(direction not in ('no','0','false')),run[::-1] if direction=='-1' else run])
        for n in obj.nodes:
            if n.ref in blocked or not n.location.valid() or area(n.lon,n.lat)!=a:
                emit()
                run=[]
                continue
            if n.ref not in index:
                index[n.ref]=len(index)
                graph['nodes'].append([round(n.lon*1e6),round(n.lat*1e6)])
            run.append(index[n.ref])
        emit()
    for name,data in areas.items():
        p=DEST/('walk_'+name+'.json')
        p.write_text(json.dumps(data,separators=(',',':'),ensure_ascii=False),encoding='utf8')
        print(name,p.stat().st_size,len(data.get('nodes',[])),len(data.get('ways',[])))
if __name__=='__main__':
    build(sys.argv[1])
