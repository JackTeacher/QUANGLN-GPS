"""Extract named high-rises in Vietnam from a Geofabrik OSM extract (ODbL)."""
import json
import re
import sys
from pathlib import Path

import osmium


def value(text):
    match = re.fullmatch(r'(\d+(?:[.,]\d+)?)\s*m?', text or '')
    return float(match[1].replace(',', '.')) if match else 0


def build(path):
    rows = {}
    source = osmium.FileProcessor(path, osmium.osm.NODE | osmium.osm.WAY).with_locations('sparse_mem_array')
    source = source.with_filter(osmium.filter.KeyFilter('height', 'building:levels'))
    for item in source:
        t = item.tags
        if not (t.get('building') or t.get('building:part')):
            continue
        height, floors = value(t.get('height')), value(t.get('building:levels'))
        if height > 850 or floors > 200 or max(height, floors*3) < 24:
            continue
        name = (t.get('name:vi') or t.get('name') or t.get('name:en') or '').strip()
        # Vincom's common name for the tower containing this shopping centre.
        # https://vincom.com.vn/vincom-center-landmark-81/gioi-thieu
        if item.is_way() and item.id == 622296615 and name == 'Vincom Center':
            name = 'Landmark 81 · Vincom Center'
        if not name:
            continue
        if item.is_node():
            locations = [item.location] if item.location.valid() else []
        else:
            locations = [n.location for n in item.nodes if n.location.valid()]
        if not locations:
            continue
        x, y = [round((max(a)+min(a))*500000) for a in zip(*[(p.lon,p.lat) for p in locations])]
        key = (name, round(x/500), round(y/500))
        row = (name, x, y, round(height), int(floors))
        if key not in rows or max(row[3],row[4]*3) > max(rows[key][3], rows[key][4]*3):
            rows[key] = row
    output = Path(__file__).resolve().parents[1] / 'app/src/main/assets/map/towers.json'
    with output.open('w', encoding='utf8', newline='\n') as stream:
        stream.write('[\n'+',\n'.join(json.dumps(row, ensure_ascii=False, separators=(',',':'))
                                    for row in sorted(rows.values()))+'\n]\n')
    print(len(rows), 'named high-rise features')


if __name__ == '__main__':
    build(sys.argv[1])
