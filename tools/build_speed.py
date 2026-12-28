"""Index OSM speed limits by way, retaining direction and unsupported restrictions."""
from collections import Counter, defaultdict
import json
from pathlib import Path
import sys

import osmium
from build_vietnam import ROADS


def build(file):
    dest = Path(__file__).resolve().parents[1]/'app/src/main/assets/map/vn'
    dest.mkdir(exist_ok=True)
    cells = defaultdict(lambda: defaultdict(list))
    stats = Counter()
    source = osmium.FileProcessor(file).with_locations('sparse_mem_array')
    source = source.with_filter(osmium.filter.KeyFilter('maxspeed', 'maxspeed:forward',
        'maxspeed:backward', 'maxspeed:motorcar', 'maxspeed:motorcycle',
        'maxspeed:conditional', 'maxspeed:lanes'))
    keep = {'oneway', 'junction', 'highway', 'bridge', 'tunnel', 'layer', 'access',
            'vehicle', 'motorcar', 'motorcycle', 'motor_vehicle',
            'access:conditional', 'vehicle:conditional', 'motorcar:conditional',
            'motorcycle:conditional', 'motor_vehicle:conditional'}
    for obj in source:
        if not obj.is_way():
            continue
        t = obj.tags
        if t.get('highway','').split('_link')[0] not in ROADS or t.get('area') == 'yes':
            continue
        if len(obj.nodes)<2 or not all(p.location.valid() for p in obj.nodes):
            continue
        tags = {k:v for k,v in t if k in keep or k.startswith(('maxspeed','oneway:'))}
        name = t.get('name:vi') or t.get('name') or t.get('ref','')
        if name:
            tags['name'] = name
        stats['ways'] += 1
        if 'maxspeed:forward' in tags or 'maxspeed:backward' in tags:
            stats['directional'] += 1
        pts = [(round(p.lon*1e6),round(p.lat*1e6)) for p in obj.nodes]
        # Split into adjacent pieces. Index each by centre of its bounding box.
        start = 0
        for i in range(1,len(pts)):
            x,y = pts[i]
            a,b = pts[start]
            if i+1<len(pts) and max(abs(x-a),abs(y-b))<4500 and i-start<96:
                continue
            xs,ys = zip(*pts[start:i+1])
            cx,cy = (min(xs)+max(xs))//2, (min(ys)+max(ys))//2
            data = [a,b]
            for j in range(start+1,i+1):
                data.extend([pts[j][k]-pts[j-1][k] for k in (0,1)])
            row = [obj.id,tags,data]
            # Also index exceptionally long spans in each crossed cell.
            if max(max(xs)-min(xs),max(ys)-min(ys))>12000:
                ids = [(x,y) for x in range(min(xs)//20000,max(xs)//20000+1)
                       for y in range(min(ys)//20000,max(ys)//20000+1)]
            else:
                ids = [(cx//20000,cy//20000)]
            for x,y in ids:
                cells[f's{x//25}_{y//25}'][f'{x},{y}'].append(row)
            stats['pieces'] += 1
            start = i
    for key, group in cells.items():
        with (dest/(key+'.json')).open('w',encoding='utf8',newline='\n') as out:
            out.write('{\n')
            out.write(',\n'.join('"'+cell+'":'+json.dumps(rows,ensure_ascii=False,separators=(',',':'))
                                  for cell,rows in sorted(group.items())))
            out.write('\n}\n')
    (dest/'speeds.json').write_text(json.dumps(sorted(cells)),encoding='utf8')
    print(stats,len(cells),'tiles',sum((dest/(key+'.json')).stat().st_size for key in cells),'bytes')


if __name__ == '__main__':
    build(sys.argv[1])
