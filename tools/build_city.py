"""Build the Ho Chi Minh City urban search index from Geofabrik Vietnam (OSM, ODbL)."""
import json
import re
import sys
import unicodedata
from collections import defaultdict
from pathlib import Path

import osmium


def fold(text):
    plain = unicodedata.normalize('NFD', text.lower().replace('đ', 'd'))
    return re.sub(r'^(duong|pho) +', '', ''.join(c for c in plain if not unicodedata.combining(c))).strip()


def inside(lon, lat):
    return 106.51 <= lon <= 106.86 and 10.64 <= lat <= 10.89


def coord(loc):
    return (round(loc.lon * 1e6), round(loc.lat * 1e6))


def export(name, rows):
    path = Path(__file__).resolve().parents[1] / 'app/src/main/assets/map' / (name + '.json')
    with path.open('w', encoding='utf8', newline='\n') as output:
        output.write('[\n')
        output.write(',\n'.join(json.dumps(row, ensure_ascii=False, separators=(',', ':')) for row in rows))
        output.write('\n]\n')
    print(path.name, len(rows), path.stat().st_size, flush=True)


def build(file):
    streets = defaultdict(set)
    alleys = []
    houses = defaultdict(set)
    pois = set()
    alerts = []
    categories = ('amenity', 'shop', 'tourism', 'leisure', 'office', 'healthcare', 'public_transport', 'railway')
    source = osmium.FileProcessor(file, osmium.osm.NODE | osmium.osm.WAY).with_locations('sparse_mem_array')
    source = source.with_filter(osmium.filter.KeyFilter('addr:housenumber', 'highway', 'traffic_sign', 'enforcement', *categories))
    for entity in source:
        if entity.is_node():
            if not entity.location.valid() or not inside(entity.location.lon, entity.location.lat):
                continue
            point = coord(entity.location)
        else:
            if not len(entity.nodes) or not entity.nodes[0].location.valid():
                continue
            if not inside(entity.nodes[0].lon, entity.nodes[0].lat):
                continue
            line = [coord(n) for n in entity.nodes if n.location.valid()]
            if len(line) < 2:
                continue
            point = tuple((max(axis) + min(axis)) // 2 for axis in zip(*line))
        t = entity.tags
        name = (t.get('name:vi') or t.get('name') or '').strip()
        street = (t.get('addr:street') or '').strip()
        number = (t.get('addr:housenumber') or '').strip()
        if number and street and re.fullmatch(r'\d[\w ./-]{0,20}', number):
            houses[street].add((number, *point))
        if name and len(name) < 135 and any(k in t for k in categories) and t.get('amenity') != 'bench':
            address = ' '.join(filter(None, [number, street])) if street else ''
            pois.add((name, *point, address))
        highway = t.get('highway')
        if entity.is_way() and highway:
            if name:
                match = re.fullmatch(r'(?:hẻm|ngõ)\s+(\d{1,4})\s+(.+)', name, re.I)
                if match:
                    alleys.append((match[2], match[1], line[0], line[-1]))
                elif not fold(name).startswith(('hem ', 'ngo ')):
                    streets[fold(name)].update(line)
            speed = t.get('maxspeed', '')
            if re.fullmatch(r'\d{1,3}', speed) and not any(
                tag.k.startswith('maxspeed:') and tag.k not in ('maxspeed:type', 'maxspeed:source') for tag in t
            ):
                alerts.append([int(speed), name, line])
        elif entity.is_node() and (highway in ('speed_camera', 'give_way', 'stop', 'traffic_signals')
                                   or 'traffic_sign' in t or t.get('enforcement') in ('maxspeed', 'traffic_signals')):
            tags = {k: t[k] for k in ('highway', 'traffic_sign', 'enforcement', 'maxspeed') if k in t}
            alerts.append([0, entity.id, point, tags])
    # Only intersections that share an actual vertex with the parent road.
    for street, number, start, end in alleys:
        nodes = streets.get(fold(street), set())
        if (start in nodes) != (end in nodes):
            houses[street].add(('~' + number, *(start if start in nodes else end)))
    print('addresses and alley anchors', sum(map(len, houses.values())))
    export('houses', [[s, sorted(houses[s])] for s in sorted(houses) if len(fold(s)) >= 2])
    export('places', sorted(pois))
    export('signs', alerts)


if __name__ == '__main__':
    build(sys.argv[1])
