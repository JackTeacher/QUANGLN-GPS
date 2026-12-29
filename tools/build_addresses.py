"""Offline OSM address directory for Vietnam, split by house number."""
from collections import defaultdict
from pathlib import Path
import json
import re
import sys
import osmium

ROOT = Path(__file__).resolve().parents[1] / 'app/src/main/assets/map/vn'


def build(file):
    groups = [defaultdict(set) for _ in range(32)]
    gates = defaultdict(set)
    source = osmium.FileProcessor(file, osmium.osm.NODE | osmium.osm.WAY).with_locations('sparse_mem_array')
    for obj in source.with_filter(osmium.filter.KeyFilter('addr:housenumber','entrance','barrier')):
        t = obj.tags
        number = re.sub(r'\s+', '', t.get('addr:housenumber', '')).upper()
        street = t.get('addr:street','').strip()
        entrance = t.get('entrance','')
        if obj.is_node():
            if not obj.location.valid():
                continue
            x,y = round(obj.location.lon*1e6),round(obj.location.lat*1e6)
            if (entrance in ('main','yes','secondary','staircase') or t.get('barrier')=='gate') and (
                    t.get('access') not in ('private','no','customers','permit') and t.get('foot')!='no' and
                    'access:conditional' not in t and 'foot:conditional' not in t):
                name = t.get('name:vi') or t.get('name') or t.get('ref') or ''
                kind = 'Lối chính' if entrance=='main' else 'Cầu thang' if entrance=='staircase' else 'Cổng' if t.get('barrier')=='gate' else 'Lối vào'
                address = ' '.join(v for v in (number,street) if v)
                gates[f'{x//50000},{y//50000}'].add((x,y,name or kind,kind,address))
        elif street and number and obj.is_closed() and len(obj.nodes)>3 and all(n.location.valid() for n in obj.nodes):
            xx,yy = zip(*[(n.lon,n.lat) for n in obj.nodes])
            if max(max(xx)-min(xx), max(yy)-min(yy))>.006:
                continue
            x,y = round((min(xx)+max(xx))*5e5),round((min(yy)+max(yy))*5e5)
        else:
            continue
        if not street or not re.fullmatch(r'[0-9]{1,6}[A-Z]?(?:/[0-9]{1,5}[A-Z]?){0,6}',number):
            continue
        zone = ', '.join(dict.fromkeys(t[key].strip() for key in ('addr:suburb','addr:district','addr:city','addr:province') if t.get(key)))
        bucket = int(re.match('[0-9]+',number)[0])%len(groups)
        groups[bucket][number].add((street,x,y,zone,int(obj.is_way())))
    def write(filename,table):
        lines = [json.dumps(k)+':'+json.dumps(sorted(v),ensure_ascii=False,separators=(',',':')) for k,v in sorted(table.items())]
        filename.write_text('{\n'+',\n'.join(lines)+'\n}\n',encoding='utf8',newline='\n')
        return sum(map(len,table.values()))
    count = sum(write(ROOT/f'a{i}.json',g) for i,g in enumerate(groups))
    print(count,'address records,',write(ROOT.parent/'walk_gates.json',gates),'entrances')


if __name__ == '__main__':
    build(sys.argv[1])
