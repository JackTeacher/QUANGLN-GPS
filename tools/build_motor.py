"""Build local motor routing tiles from the Geofabrik Vietnam OSM extract, ODbL 1.0."""
import argparse
from collections import Counter, defaultdict, OrderedDict
from pathlib import Path
import json
import re

BASE = Path(__file__).resolve().parents[1]
DEST = BASE/'app/src/main/assets/map/drive'
TEMP = BASE/'app/build/motor-tiles'
CLASSES = 'motorway trunk primary secondary tertiary unclassified residential living_street service'.split()
VEHICLES = ((1, 'motorcar'), (2, 'motorcycle'))
YES = {'permissive', 'yes', 'designated', 'official'}
SCALE = 200000
UNIT = SCALE//4


def cell(x, y):
    return (x//UNIT)*100 + y//UNIT


def number(s):
    match = re.fullmatch(r'(\d+(?:[.,]\d+)?)\s*m?', s.strip())
    return float(match[1].replace(',', '.')) if match else None


def access(t, vehicle, direction=''):
    for key in (vehicle, 'motor_vehicle', 'vehicle', 'access'):
        for k in ([key+':'+direction, key] if direction else [key]):
            if k+':conditional' in t:
                return False
            if k in t:
                return t[k] in YES
    return True


def mask(t, cls, kind):
    flags = 0
    if t.get('area') == 'yes' or t.get('impassable') == 'yes' or t.get('smoothness') in (
            'very_horrible', 'impassable', 'horrible') or 'ford' in t:
        return 0
    if t.get('service') in ('parking_aisle', 'driveway', 'emergency_access', 'drive-through'):
        return 0
    for bit, vehicle in VEHICLES:
        car = bit == 1
        if not car and (cls == 0 or t.get('motorroad') == 'yes'):
            continue
        # No vehicle dimensions supplied: avoid explicit clearance/weight restrictions.
        if any(k in t for k in ('maxheight', 'maxweight', 'maxwidth', 'maxlength', 'maxaxleload')) and car:
            continue
        if any((number(t[k]) or 0) < (2.5 if car else 1) for k in ('width', 'width:carriageway') if k in t):
            continue
        if car and (t.get('narrow') == 'yes' or t.get('service') == 'alley') and t.get(vehicle) != 'yes':
            continue
        if any('oneway'+key+':conditional' in t for key in ('', ':vehicle', ':motor_vehicle', ':'+vehicle)):
            continue
        default = 'yes' if kind == 'motorway' or t.get('junction') == 'roundabout' else 'no'
        one = t.get('oneway:'+vehicle, t.get('oneway:motor_vehicle', t.get('oneway:vehicle', t.get('oneway', default))))
        if one in ('yes', 'true', '1', 'no', 'false', '0') and access(t, vehicle, 'forward'):
            flags |= bit
        if one in ('-1', 'no', 'false', '0') and access(t, vehicle, 'backward'):
            flags |= bit << 2
    return flags


def restrictions(obj, t):
    via = [(m.type, m.ref) for m in obj.members if m.role == 'via']
    start = [m.ref for m in obj.members if m.role == 'from' and m.type == 'w']
    end = [m.ref for m in obj.members if m.role == 'to' and m.type == 'w']
    excepted = set(re.split(r'[,; ]+', t.get('except', '')))
    for bit, mode in VEHICLES:
        if excepted.intersection({mode, 'motor_vehicle', 'vehicle'}):
            continue
        for key in ('restriction:'+mode, 'restriction:motor_vehicle', 'restriction:vehicle', 'restriction'):
            value = t.get(key+':conditional') or t.get(key)
            if value:
                break
        if not value or value == 'none':
            continue
        # Conditional prohibitions are conservatively active. Unresolved entrances
        # are recorded separately and not treated as unrestricted transitions.
        node = next((ref for k, ref in via if k == 'n'), 0)
        through = [ref for k, ref in via if k == 'w']
        for a in start:
            if not (node or through) or not end:
                yield [bit, 0, 'block', [a], []]
            else:
                kind = 'only' if value.startswith('only_') else 'no'
                if value.startswith('no_u_turn') and end == [a] and node:
                    kind = 'uturn'
                yield [bit, node, kind, [a, *through], end]


def collect(source):
    import osmium
    TEMP.mkdir(parents=True, exist_ok=True)
    nodes, rules, streams, sizes = {}, [], OrderedDict(), Counter()

    def write(key, record):
        if key not in streams:
            if len(streams) >= 100:
                streams.popitem(last=False)[1].close()
            streams[key] = (TEMP/f'{key}.txt').open('a' if sizes[key] else 'w', encoding='utf8')
        streams.move_to_end(key)
        streams[key].write(json.dumps(record, ensure_ascii=False, separators=(',', ':'))+'\n')
        sizes[key] += 1

    objects = osmium.FileProcessor(source).with_locations('sparse_mem_array')
    for o in objects.with_filter(osmium.filter.KeyFilter('highway','barrier','motorcar','motorcycle',
            'motor_vehicle','vehicle','access','ford','type','restriction','toll')):
        if o.is_relation():
            if o.tags.get('type','').startswith('restriction'):
                rules.extend(restrictions(o, dict(o.tags)))
            continue
        if o.is_node():
            t = dict(o.tags)
            allowed = 0
            for bit, mode in VEHICLES:
                if t.get('barrier') not in (None,'no','toll_booth','border_control','cattle_grid') and t.get(
                        mode, t.get('motor_vehicle',t.get('vehicle', t.get('access')))) not in YES:
                    continue
                if 'ford' not in t and access(t, mode):
                    allowed |= bit
            toll = t.get('barrier') == 'toll_booth' or t.get('toll') == 'yes'
            if allowed != 3 or toll:
                nodes[o.id] = (allowed, toll)
            continue
        kind = o.tags.get('highway', '')
        base = kind.removesuffix('_link')
        if base not in CLASSES:
            continue
        t = dict(o.tags)
        cls = CLASSES.index(base)
        flags = mask(t, cls, kind)
        if not flags:
            continue
        style = cls | (16 if t.get('junction') in ('roundabout','circular') else 0)
        if t.get('toll') == 'yes' or any(t.get('toll:'+mode) == 'yes' for _,mode in VEHICLES):
            style |= 32
        if kind.endswith('_link'):
            style |= 64
        if t.get('surface') in ('dirt','earth','sand','gravel','ground','unpaved','mud'):
            style |= 128
        name = t.get('name:vi') or t.get('name') or t.get('ref','')
        retain = any(k.startswith(('lanes','turn:lanes','maxspeed')) for k in t)
        values = []
        for n in o.nodes:
            if not n.location.valid():
                values = []
                break
            x,y = round(n.lon*SCALE),round(n.lat*SCALE)
            values.append((n.ref,x,y,cell(x,y)))
        run, last = [], None
        for a,b in zip(values, values[1:]):
            bits, st = flags, style
            for p in (a,b):
                if p[0] in nodes:
                    ok, toll = nodes[p[0]]
                    bits &= ok | (ok<<2)
                    if toll:
                        st |= 32
            curr = (a[3],bits,st)
            if curr != last or a[3] != b[3]:
                if run:
                    write(last[0], [o.id, last[1], last[2], name, retain, run])
                run, last = [], curr
            if not bits:
                continue
            if a[3] != b[3]:
                # One copy in each tile, joined by OSM node ID, never XY proximity.
                for k in (a[3], b[3]):
                    write(k,[o.id, bits, st, name, retain, [a,b]])
                last = None
            else:
                if not run:
                    run.append(a)
                run.append(b)
        if run:
            write(last[0], [o.id, last[1], last[2], name, retain, run])
    for stream in streams.values():
        stream.close()
    (TEMP/'source.json').write_text(json.dumps([sorted(sizes), rules]), encoding='utf8')
    print('tiles, records, rules, largest', len(sizes), sum(sizes.values()), len(rules), sizes.most_common(3),flush=True)



# Encoded integers are unsigned base-128. Signed deltas use zig-zag encoding.
def put(buf, n):
    while n >= 128:
        buf.append((n & 127) | 128)
        n >>= 7
    buf.append(n)


def delta(buf, n):
    put(buf, 2*n if n >= 0 else -2*n-1)


def bend(points):
    # Only simplify interiors, never move intersections or merge nearby ways.
    if len(points) < 3:
        return []
    keep, work = [], [(0, len(points)-1)]
    while work:
        lo, hi = work.pop()
        _, x, y, _ = points[lo]
        dx, dy = points[hi][1]-x, points[hi][2]-y
        den = dx*dx + dy*dy or 1
        best, pick = 5.5, None
        for i in range(lo+1, hi):
            ax, ay = points[i][1]-x, points[i][2]-y
            t = max(0, min(1, (ax*dx+ay*dy)/den))
            err = (ax-t*dx)**2+(ay-t*dy)**2
            if err > best:
                best, pick = err, i
        if pick is not None:
            keep.append(pick)
            work.extend([(lo,pick),(pick,hi)])
    return [points[i] for i in sorted(keep)]


def encode(key, records, shared, fixed, rule_ways, main):
    nodes, edges, names = {}, [], {}
    for way, flags, style, name, retain, line in records:
        if (style & 15 <= 4) != main:
            continue
        label = names.setdefault(name,len(names)+1) if name else 0
        start = 0
        for i in range(1,len(line)):
            if i+1 < len(line) and line[i][0] not in fixed and i-start < 128:
                continue
            a,b = line[start],line[i]
            if a[0] == b[0] and i>start+1:
                # Preserve a closed ring with no internal intersection.
                mid = (start+i)//2
                parts = [(start,mid),(mid,i)]
            else:
                parts = [(start,i)]
            for lo,hi in parts:
                a,b = line[lo],line[hi]
                if a[0] == b[0]:
                    continue
                nodes[a[0]]=a
                nodes[b[0]]=b
                shape = bend(line[lo:hi+1])
                edges.append((a[0],b[0],flags,style,label,way if retain or way in rule_ways else 0,shape))
            start = i
    if not edges:
        return
    # Sorting spatially makes most coordinates and neighbour offsets small.
    order=sorted(nodes.values(),key=lambda p:(p[1]//250,p[2]//250,p[1],p[2]))
    idx={n:i for i,(n,*_) in enumerate(order)}
    edges.sort(key=lambda e:idx[e[0]])
    out=bytearray(b'VN1')
    for count in (len(nodes),len(edges),len(names)):
        put(out,count)
    for name in names:
        raw=name.encode('utf8')
        put(out,len(raw))
        out.extend(raw)
    x,y=0,0
    for n,u,v,_ in order:
        delta(out,u-x)
        delta(out,v-y)
        x,y=u,v
    links=[(i,n) for i,(n,*_) in enumerate(order) if n in shared]
    put(out,len(links))
    prev=0
    for i,n in links:
        put(out,i-prev)
        put(out,n)
        prev=i
    prev=0
    for a,b,flags,style,label,way,shape in edges:
        u,v=idx[a],idx[b]
        put(out,u-prev)
        delta(out,v-u)
        prev=u
        out.append(flags | ((style & 15)<<4))
        put(out,len(shape)*8+bool(label)+2*bool(way)+4*(style>=16))
        if label:
            put(out,label)
        if way:
            put(out,way)
        if style>=16:
            out.append(style>>4)
        _,x,y,_=nodes[a]
        for _,u,v,_ in shape:
            delta(out,u-x)
            delta(out,v-y)
            x,y=u,v
    dest=('m' if main else 'l')+str(key)
    (DEST/(dest+'.bin')).write_bytes(out)
    return dest,[len(out),len(nodes),len(edges)]


def pack():
    DEST.mkdir(parents=True,exist_ok=True)
    keys,rules=json.loads((TEMP/'source.json').read_text(encoding='utf8'))
    via={n for _,n,*_ in rules if n}
    involved={w for _,_,_,a,b in rules for w in a+b}
    index={}
    for j,key in enumerate(keys):
        records=[]
        shared=set()
        seen=set()
        fixed=set()
        arterial=set()
        with (TEMP/f'{key}.txt').open(encoding='utf8') as f:
            for line in f:
                record=json.loads(line)
                records.append(record)
                pts=record[-1]
                if pts[0][3] != pts[-1][3]:
                    shared.update([pts[0][0],pts[-1][0]])
                for n,*_ in pts:
                    if n in seen:
                        fixed.add(n)
                    else:
                        seen.add(n)
                    if (record[2]&15)<=4:
                        arterial.add(n)
        for r in records:
            if (r[2]&15)>4:
                shared.update(p[0] for p in r[-1] if p[0] in arterial)
        shared.update(seen & via)
        fixed.update(shared)
        for main in (True, False):
            result=encode(key,records,shared,fixed,involved,main)
            if result:
                index[result[0]]=result[1]
        if j%100==0:
            print('packed',j,'of',len(keys),sum(v[0] for v in index.values()),flush=True)
        del record, records, seen, fixed, shared, arterial
    (DEST/'index.json').write_text(json.dumps({'tiles':index,'rules':rules},separators=(',',':')),encoding='utf8')
    print('tiles, bytes, vertices, sections',len(index),*(sum(v[i] for v in index.values()) for i in range(3)))

if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('source')
    parser.add_argument('--collect-only', action='store_true')
    parser.add_argument('--pack-only', action='store_true')
    args=parser.parse_args()
    if not args.pack_only:
        collect(args.source)
    if not args.collect_only:
        pack()
