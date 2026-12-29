"""Recompute map inventory from shipped files. Counts are not ground truth."""
from collections import Counter
import hashlib
import json
from pathlib import Path

root = Path(__file__).resolve().parents[1] / 'app/src/main/assets/map'


def load(name):
    return json.loads((root / name).read_bytes())


def rows(name):
    for group in load(name).values():
        yield from group


def audit():
    counts = Counter()
    ids = set()
    for tile in load('vn/index.json'):
        counts[tile[0] + '_tiles'] += 1
        for row in rows('vn/' + tile + '.json'):
            if tile.startswith('p'):
                counts['places'] += 1
                if row[3]:
                    counts['named'] += 1
                if len(row) > 4 and row[4]:
                    counts['with_address_field'] += 1
            elif tile.startswith('r'):
                counts['lane_parts'] += 1
                if row[1] or row[2]:
                    counts['with_direction'] += 1
                if row[3] or row[4]:
                    counts['with_arrows'] += 1
                if len(row) > 8 and row[8].get('restricted'):
                    counts['restricted'] += 1
    for tile in load('vn/speeds.json'):
        for way, tags, _ in rows('vn/' + tile + '.json'):
            if way in ids:
                continue
            ids.add(way)
            for group, keys in [('directional_limits', ('forward', 'backward')),
                                ('vehicle_limits', ('motorcycle', 'motorcar'))]:
                if any('maxspeed:' + k in tags for k in keys):
                    counts[group] += 1
    counts['speed_ways'] = len(ids)
    for row in rows('traffic.json'):
        counts['traffic'] += 1
        if len(row) > 4 and str(row[4]).startswith('approach:'):
            counts['approach'] += 1
        if row[0] in ('signal', 'speedcam', 'camera'):
            counts[row[0]] += 1
    for name, (size, digest) in load('packages.json')['files'].items():
        data = (root / name).read_bytes().replace(b'\r\n', b'\n')
        if len(data) != size or hashlib.sha256(data).hexdigest() != digest:
            raise ValueError(name)
        counts['verified_files'] += 1
    return counts


if __name__ == '__main__':
    print(json.dumps(audit(), sort_keys=True, indent=2))
