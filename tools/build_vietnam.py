"""Bundle local POI categories and lane-tagged roads from Geofabrik Vietnam (ODbL)."""
from collections import Counter, defaultdict
import json
from pathlib import Path
import sys
import osmium

AMENITIES = {
    'restaurant':'food', 'fast_food':'food', 'food_court':'food', 'cafe':'coffee',
    'bar':'bar', 'pub':'bar', 'biergarten':'bar', 'cinema':'film', 'arts_centre':'art',
    'theatre':'art', 'library':'library', 'nightclub':'night', 'music_venue':'music',
    'fuel':'fuel', 'atm':'atm', 'hospital':'hospital', 'car_rental':'rental',
    'post_office':'post', 'parcel_locker':'post', 'car_wash':'wash', 'parking':'parking',
    'pharmacy':'pharmacy', 'charging_station':'charge', 'clinic':'clinic', 'bank':'bank'
}
SHOPS = {
    'supermarket':'grocery', 'grocery':'grocery', 'general':'grocery', 'greengrocer':'grocery',
    'mall':'mall', 'department_store':'mall', 'beauty':'beauty', 'cosmetics':'cosmetics',
    'hairdresser':'beauty', 'perfumery':'cosmetics', 'electronics':'electronics',
    'mobile_phone':'electronics', 'computer':'electronics', 'car':'dealer', 'sports':'sports',
    'outdoor':'sports', 'garden_centre':'garden', 'houseware':'garden', 'furniture':'garden',
    'doityourself':'garden', 'convenience':'store', 'clothes':'clothes', 'fashion':'clothes',
    'dry_cleaning':'dry', 'laundry':'laundry', 'art':'art'
}
LEISURE = {'park':'park', 'fitness_centre':'gym', 'fitness_station':'gym', 'dance':'night',
           'spa':'beauty'}
TOURISM = {'museum':'museum', 'artwork':'art', 'gallery':'art', 'attraction':'sight',
           'viewpoint':'sight', 'theme_park':'sight', 'zoo':'sight', 'hotel':'hotel',
           'motel':'hotel', 'guest_house':'hotel', 'hostel':'hotel', 'resort':'hotel'}
KEYS = ('amenity','shop','leisure','tourism','historic','live_music','healthcare')
ROADS = set('motorway trunk primary secondary tertiary unclassified residential living_street service road busway'.split())


def categories(t):
    kinds = [m.get(t.get(k)) for k, m in zip(KEYS, (AMENITIES, SHOPS, LEISURE, TOURISM))]
    if t.get('historic') in ('monument','memorial','fort','castle','archaeological_site','ruins'):
        kinds.append('sight')
    if t.get('healthcare') in ('hospital','clinic','pharmacy'):
        kinds.append(t['healthcare'])
    if t.get('live_music') in ('yes','only','regularly','occasionally','weekly','daily'):
        kinds.append('music')
    elif t.get('amenity') in ('bar','pub','cafe','restaurant','nightclub','theatre','arts_centre'):
        name = (t.get('name:vi') or t.get('name','')).lower()
        if any(q in name for q in ('nhạc sống','nhac song','live music','acoustic','phòng trà')):
            kinds.append('music')
    if t.get('atm') == 'yes':
        kinds.append('atm')
    if t.get('amenity') in ('restaurant','cafe','fast_food','bar','food_court','ice_cream') or t.get('shop') == 'bakery':
        if t.get('takeaway') in ('yes','only'):
            kinds.append('takeaway')
        if t.get('delivery') in ('yes','only'):
            kinds.append('delivery')
    return list(dict.fromkeys(k for k in kinds if k))


def lanes(t):
    if t.get('highway','').split('_link')[0] not in ROADS or t.get('area') == 'yes':
        return
    def number(k):
        s = t.get(k,'')
        return int(s) if s.isdigit() and s.isascii() and len(s) <= 2 else 0
    n, f, b = map(number, ('lanes','lanes:forward','lanes:backward'))
    # A directional turn list is ordered from the left in that travel direction.
    for key in ('forward','backward'):
        turn = t.get('turn:lanes:'+key)
        if turn:
            count = len(turn.split('|'))
            if key == 'forward' and not f:
                f = count
            if key == 'backward' and not b:
                b = count
    one = t.get('oneway', 'yes' if t['highway']=='motorway' or t.get('junction')=='roundabout' else '')
    if one in ('yes','1','true','-1') and not n and t.get('turn:lanes'):
        n = len(t['turn:lanes'].split('|'))
    if one in ('yes','1','true'):
        n = n or f
        f, b = n, 0
    elif one == '-1':
        n = n or b
        f, b = 0, n
    else:
        n = n or (f+b if f and b else 0)
        if (f and b and f+b != n) or (not (f and b) and f+b >= n):
            f = b = 0
    if not 1 <= n <= 16:
        return
    def turns(direction, count):
        text = t.get('turn:lanes:'+direction) or (t.get('turn:lanes') if n == count else '')
        return text if text and len(text.split('|')) == count else ''
    return [n, f, b, turns('forward', f), turns('backward', b), int(t.get('lane_markings')=='no')]


def structure(t, info):
    extra = {}
    for k in ('bridge', 'tunnel', 'layer'):
        if t.get(k) not in (None, 'no', '0'):
            extra[k] = t[k]
    for key in ('motor_vehicle', 'motorcar', 'motorcycle', 'access', 'vehicle'):
        if t.get(key) not in (None, 'yes', 'permissive') or key+':conditional' in t:
            extra['restricted'] = True
    # A lane count alone cannot describe shared, reversible or dedicated lanes.
    if t.get('oneway') not in (None, 'yes', 'true', '1', 'no', '0', 'false', '-1'):
        extra['restricted'] = True
    for k,v in t:
        if ('both_ways' in k or k.startswith(('lanes:bus','lanes:psv','lanes:hov','lanes:reversible',
                'lanes:motorcycle','oneway:conditional','oneway:motorcar','oneway:motor_vehicle'))
                or (':lanes' in k and (not k.startswith(('turn:lanes','width:lanes','destination:lanes'))
                                        or 'conditional' in k))):
            extra['restricted'] = True
    n,f,b,*_ = info
    for k,count in [('lanes:forward',f), ('lanes:backward',b)]:
        if k in t and t[k] != str(count):
            extra['restricted'] = True
    for suffix,count in [(':forward',f),(':backward',b),('',n)]:
        turns = t.get('turn:lanes'+suffix)
        if turns and (len(turns.split('|')) != count or (not suffix and f != n and b != n)):
            extra['restricted'] = True
    return [extra] if extra else []


def build(file):
    dest = Path(__file__).resolve().parents[1]/'app/src/main/assets/map/vn'
    dest.mkdir(exist_ok=True)
    counts, roads = Counter(), Counter()
    cells = defaultdict(lambda: defaultdict(list))
    def put(prefix, x, y, row):
        tile = f'{prefix}{x//500000}_{y//500000}'
        cells[tile][f'{x//20000},{y//20000}'].append(row)

    source = osmium.FileProcessor(file).with_locations('sparse_mem_array')
    source = source.with_areas(osmium.filter.KeyFilter(*KEYS))
    source = source.with_filter(osmium.filter.KeyFilter(*KEYS, 'lanes','lanes:forward','lanes:backward',
                                                         'turn:lanes','turn:lanes:forward','turn:lanes:backward'))
    for obj in source:
        t = obj.tags
        if obj.is_way():
            info = lanes(t)
            if not info or len(obj.nodes)<2 or not all(p.location.valid() for p in obj.nodes):
                continue
            roads[info[0]] += 1
            name = t.get('name:vi') or t.get('name') or t.get('ref','')
            pts = [(round(p.lon*1e6),round(p.lat*1e6)) for p in obj.nodes]
            # Keep full geometry, breaking long ways into contiguous, spatially indexed parts.
            start = 0
            for i in range(1,len(pts)):
                x,y = pts[i]
                a,b = pts[start]
                if i+1 < len(pts) and max(abs(x-a),abs(y-b)) < 6000 and i-start < 96:
                    continue
                data = [a,b]
                for j in range(start+1,i+1):
                    data.extend([pts[j][k]-pts[j-1][k] for k in (0,1)])
                put('r', (x+a)//2, (y+b)//2, [*info,name,data,*structure(t,info)])
                start = i
            continue
        if not (obj.is_node() or obj.is_area()):
            continue
        kinds = categories(t)
        if not kinds or t.get('access') in ('private','no'):
            continue
        if obj.is_node():
            if not obj.location.valid():
                continue
            x,y = round(obj.location.lon*1e6), round(obj.location.lat*1e6)
        else:
            ring = max(obj.outer_rings(),key=len,default=[])
            if not ring:
                continue
            x,y = [round((min(a)+max(a))*5e5) for a in zip(*[(n.lon,n.lat) for n in ring])]
        name = t.get('name:vi') or t.get('name') or t.get('brand') or t.get('name:en','')
        if 'music' in kinds and 'live_music' not in t and t.get('amenity') != 'music_venue':
            kinds[kinds.index('music')] = 'musicName'
        addr = ' '.join(t[k] for k in ('addr:housenumber','addr:street','addr:city') if k in t)
        put('p',x,y,[','.join(kinds),x,y,name,addr] if addr else [','.join(kinds),x,y,name])
        counts.update(kinds)
    for key, group in cells.items():
        with (dest/(key+'.json')).open('w',encoding='utf8',newline='\n') as out:
            out.write('{\n')
            out.write(',\n'.join('"'+cell+'":'+json.dumps(rows,ensure_ascii=False,separators=(',',':'))
                                  for cell,rows in sorted(group.items())))
            out.write('\n}\n')
    (dest/'index.json').write_text(json.dumps(sorted(cells)),encoding='utf8')
    print(counts, roads)
    for prefix in ('p','r'):
        keys = [key for key in cells if key.startswith(prefix)]
        print(prefix, len(keys), sum(len(v) for key in keys for v in cells[key].values()),
              sum((dest/(key+'.json')).stat().st_size for key in keys), 'bytes')
    print(sum(roads.values()), 'tagged roads')


if __name__ == '__main__':
    build(sys.argv[1])
