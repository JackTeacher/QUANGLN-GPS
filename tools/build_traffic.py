"""Build a spatial index for 4D/5D from the Geofabrik Vietnam OSM PBF (ODbL)."""
import json
import re
import sys
from collections import Counter, defaultdict
from pathlib import Path

import osmium


def speed(tags):
    raw = tags.get('maxspeed', '')
    if not re.fullmatch(r'[1-9]\d{0,2}', raw) or int(raw) > 150:
        return None
    if any(tag.k.startswith('maxspeed:') and tag.k not in ('maxspeed:type', 'maxspeed:source')
           for tag in tags):
        return None
    return int(raw)


def markers(tags):
    road = tags.get('highway')
    sign = tags.get('traffic_sign', '')
    if road == 'speed_camera' or tags.get('enforcement') == 'maxspeed':
        yield 'speedcam', speed(tags)
    elif tags.get('enforcement') == 'traffic_signals':
        yield 'redcam', None
    elif (tags.get('man_made') == 'surveillance' and tags.get('surveillance:zone') == 'traffic'
          and tags.get('surveillance:type') in ('camera', 'ALPR')):
        yield 'camera', None
    if road == 'traffic_signals' or (road == 'crossing' and tags.get('crossing') == 'traffic_signals'):
        yield 'signal', None
    elif road == 'crossing':
        yield 'crossing', None
    if road in ('stop', 'give_way') or sign in ('stop', 'give_way'):
        yield ('stop' if 'stop' in (road, sign) else 'yield'), None
    elif sign == 'maxspeed' and speed(tags):
        yield 'limit', speed(tags)
    elif sign and sign != 'no':
        yield 'sign', sign[:80] if sign != 'yes' else None
    if tags.get('traffic_calming') in ('bump', 'hump', 'mini_bumps', 'table', 'cushion', 'rumble_strip'):
        yield 'bump', tags.get('traffic_calming')
    if tags.get('railway') == 'level_crossing':
        yield 'rail', None
    if tags.get('barrier') == 'toll_booth':
        yield 'toll', None
    if tags.get('amenity') in ('school', 'kindergarten'):
        yield 'school', tags.get('name')
    if tags.get('hazard') in ('curve', 'curves', 'hairpin', 'dangerous_turn', 'narrow_road', 'steep_descent'):
        yield 'danger', tags['hazard']
    if road == 'bus_stop':
        yield 'bus', tags.get('name')
    if tags.get('amenity') in ('fuel', 'charging_station', 'parking'):
        yield tags.get('amenity'), tags.get('name')


def build(file):
    cells = defaultdict(set)
    def put(kind, x, y, value):
        x, y = round(x * 1e6), round(y * 1e6)
        cells[f'{x // 50000},{y // 50000}'].add((kind, x, y, value or ''))

    src = osmium.FileProcessor(file, osmium.osm.NODE | osmium.osm.WAY).with_locations('sparse_mem_array')
    src = src.with_filter(osmium.filter.KeyFilter('highway', 'traffic_sign', 'traffic_calming', 'enforcement',
                                                  'railway', 'barrier', 'amenity', 'hazard', 'man_made', 'maxspeed'))
    for item in src:
        tags = item.tags
        if item.is_node() and item.location.valid():
            for kind, info in markers(tags):
                put(kind, item.location.lon, item.location.lat, info)
        elif item.is_way() and tags.get('amenity') in ('school','kindergarten') and item.is_closed() and len(item.nodes)>3:
            points = [(node.lon,node.lat) for node in item.nodes if node.location.valid()]
            if points:
                x,y = zip(*points)
                put('school', (min(x)+max(x))/2, (min(y)+max(y))/2, tags.get('name'))
        elif item.is_way() and tags.get('highway') and 'maxspeed' in tags:
            value = speed(tags)
            if value and len(item.nodes) >= 2:
                # A road attribute, not a surveyed location of a roadside speed sign.
                i = len(item.nodes) // 2
                a, b = item.nodes[i-1], item.nodes[i]
                if a.location.valid() and b.location.valid():
                    put('road', (a.lon+b.lon)/2, (a.lat+b.lat)/2, value)
    counts = Counter()
    dest = Path(__file__).resolve().parents[1] / 'app/src/main/assets/map/traffic.json'
    with dest.open('w', encoding='utf-8', newline='\n') as out:
        out.write('{\n')
        for i, key in enumerate(sorted(cells)):
            rows = []
            for kind, x, y, value in sorted(cells[key]):
                rows.append([kind, x, y, value] if value else [kind, x, y])
                counts[kind] += 1
            if i:
                out.write(',\n')
            out.write('"'+key+'":'+json.dumps(rows, ensure_ascii=False, separators=(',', ':')))
        out.write('\n}\n')
    print(counts, sum(counts.values()), dest.stat().st_size)


if __name__ == '__main__':
    build(sys.argv[1])
