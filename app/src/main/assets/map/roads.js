'use strict';

// Coordinates in this module are GeoJSON [longitude, latitude].
const Roads = (() => {
    const rad = Math.PI / 180;
    function distance(a, b) {
        const dy = (a[1] - b[1]) * rad / 2, dx = (a[0] - b[0]) * rad / 2;
        const h = Math.sin(dy) ** 2 + Math.cos(a[1]*rad) * Math.cos(b[1]*rad) * Math.sin(dx) ** 2;
        return 12742000 * Math.asin(Math.sqrt(Math.min(1, h)));
    }
    const valid = p => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1])
        && Math.abs(p[0]) <= 180 && Math.abs(p[1]) <= 85.051129;
    function project(p, line) {
        const unit = 111195, lon = unit * Math.cos(p[1] * rad);
        let offset = 0, best = {gap:Infinity, along:0};
        for (let i = 1; i < line.length; i++) {
            const a = line[i-1], b = line[i];
            const x = (a[0] - p[0])*lon, y = (a[1] - p[1])*unit;
            const dx = (b[0] - a[0])*lon, dy = (b[1] - a[1])*unit;
            const sq = dx*dx + dy*dy;
            if (!sq) continue;
            const t = Math.max(0, Math.min(1, -(x*dx + y*dy)/sq));
            const gap = Math.hypot(x + t*dx, y + t*dy);
            const length = Math.sqrt(sq);
            if (gap < best.gap) best = {gap, along:offset + t*length,
                point:[a[0]+t*(b[0]-a[0]), a[1]+t*(b[1]-a[1])]};
            offset += length;
        }
        return best;
    }
    function turn(step) {
        const m = step.maneuver;
        const turns = {left:'Rẽ trái', right:'Rẽ phải', 'slight right':'Chếch phải', 'slight left':'Chếch trái',
            'sharp left':'Rẽ gấp bên trái', 'sharp right':'Rẽ gấp bên phải', uturn:'Quay đầu', straight:'Đi thẳng'};
        let text = turns[m.modifier] || 'Đi tiếp';
        if (m.type === 'arrive') return 'Đến điểm đích';
        if (m.type === 'depart') text = 'Xuất phát';
        if (m.type === 'roundabout' || m.type === 'rotary')
            text = m.exit ? 'Vào vòng xuyến, ra lối thứ ' + m.exit : 'Vào vòng xuyến';
        if (m.type === 'exit roundabout' || m.type === 'exit rotary') text = 'Ra khỏi vòng xuyến';
        if (m.type === 'merge') text = 'Nhập làn';
        if (m.type === 'off ramp') text = 'Đi theo lối ra';
        if (m.type === 'fork') text = (m.modifier || '').includes('left') ? 'Giữ bên trái' : 'Giữ bên phải';
        const names=(step.name || '').split(';').map(n=>n.trim()).filter(Boolean);
        const streets=new Map();
        for (const name of names) {
            const key=name.normalize('NFC').replace(/^Đường /i,'').toLowerCase();
            if (!streets.has(key) || name.length>streets.get(key).length) streets.set(key,name);
        }
        return text + (streets.size ? ' · ' + [...streets.values()].join(' / ') : '');
    }
    function route(json) {
        const r = json.routes && json.routes[0];
        if (!r || !r.geometry || !r.geometry.coordinates.every(valid) || r.geometry.coordinates.length < 2 ||
                !r.legs[0].steps.length || !(r.distance > 0)) throw new Error('route');
        let along = 0;
        const steps = r.legs[0].steps.map(s => {
            const step = {title:turn(s), kind:s.maneuver.type, modifier:s.maneuver.modifier, point:s.maneuver.location, along, length:s.distance};
            along += s.distance;
            return step;
        });
        return {line:r.geometry.coordinates, steps, distance:r.distance, duration:r.duration};
    }
    function guidance(p, route) {
        const near = project(p, route.line);
        if (near.gap > 45) return {off:true, title:'Ngoài tuyến đã chọn', detail:'Tính lại từ vị trí hiện tại'};
        const left = Math.max(0, route.distance - near.along);
        if (left < 22 && distance(p,route.line[route.line.length-1]) < 32)
            return {arrived:true, title:'Đã đến gần đích', left};
        const index=route.steps.findIndex(s=>s.along>near.along+2);
        const next=route.steps[index<0 ? route.steps.length-1 : index];
        const after=index>=0 ? route.steps[index+1] : null;
        return {title:next.title, next:Math.max(0,next.along-near.along), left, along:near.along, gap:near.gap,
            at:near.point, step:next, after};
    }
    // Cache the length table so the moving window never has to sample the full trip.
    const lengths=new WeakMap();
    function at(line, metres) {
        let sums=lengths.get(line);
        if (!sums) {
            sums=[0];
            for (let i=1;i<line.length;i++) sums.push(sums[i-1]+distance(line[i-1],line[i]));
            lengths.set(line,sums);
        }
        let a=0,b=line.length-1;
        if (metres<=0) return line[0];
        if (metres>=sums[b]) return line[b];
        while (b-a>1) {
            const m=(a+b)>>1;
            if (sums[m]<=metres) a=m; else b=m;
        }
        const t=(metres-sums[a])/(sums[b]-sums[a]);
        return line[a].map((v,i)=>v+t*(line[b][i]-v));
    }
    function heading(a,b) {
        return Math.atan2((b[0]-a[0])*Math.cos(a[1]*rad),b[1]-a[1])/rad;
    }
    function limitOnRoute(route,turn,data,accuracy) {
        if (accuracy>18 || !turn.at || turn.gap>12) return null;
        const values=new Set(), before=at(route.line,turn.along-16), after=at(route.line,turn.along+16);
        const previous=route.steps[route.steps.indexOf(turn.step)-1];
        const past=previous && turn.along-previous.along>=16;
        for (const road of data.roads) {
            if (project(turn.at,road.line).gap>7) continue;
            if ((past && project(before,road.line).gap<=7) ||
                (turn.next>=16 && project(after,road.line).gap<=7)) values.add(road.value);
        }
        return values.size===1 ? values.values().next().value : null;
    }
    function ahead(route,turn,data,speed,accuracy,current) {
        if (accuracy>25 || !turn.at || turn.gap>22) return [];
        const range=Math.min(420,Math.max(100,speed/3.6*14));
        const line=[turn.at], found=[];
        for (let d=10;d<Math.min(range,turn.left);d+=10) line.push(at(route.line,turn.along+d));
        line.push(at(route.line,turn.along+Math.min(range,turn.left)));
        for (const item of data.points) {
            if (distance(item.point,turn.at)>range+16) continue;
            const hit=project(item.point,line);
            if (hit.gap<=(item.type==='signal'?10:15) && hit.along>3 && hit.along<=range)
                found.push({...item,gap:hit.along});
        }
        // Require a sustained match along the route, not merely a crossing road.
        if (accuracy<=18 && (route.mode==='car' || route.mode==='scooter')) {
            const values=line.map(()=>new Set());
            for (const road of data.roads) {
                if (project(turn.at,road.line).gap>range+10) continue;
                line.forEach((p,j)=>{ if (project(p,road.line).gap<7) values[j].add(road.value); });
            }
            for (let i=2;i+2<values.length;i++) {
                if (turn.left<i*10+20) break;
                const v=values[i].values().next().value;
                if (v && v!==current && values.slice(i,i+3).every(s=>s.size===1 && s.has(v))) {
                    found.push({type:'limit',value:v,gap:i*10,name:'Sắp tới · '+v+' km/h',
                        point:line[i]});
                    break;
                }
            }
        }
        return found.sort((a,b)=>a.gap-b.gap);
    }
    function limit(value) {
        const n = /^\d{1,3}$/.test(value) ? Number(value) : 0;
        return n >= 5 && n <= 160 ? n : null;
    }
    function parseAlerts(json) {
        if (!Array.isArray(json.elements) || json.remark) throw new Error('data');
        const points = [], roads = [];
        for (const el of json.elements) {
            const t = el.tags || {};
            if (el.type === 'way') {
                const value = limit(t.maxspeed);
                if (!value || !el.geometry || Object.keys(t).some(k => k.startsWith('maxspeed:') &&
                        !['maxspeed:type','maxspeed:source'].includes(k))) continue;
                const line = el.geometry.map(n => n && [n.lon,n.lat]);
                if (line.length >= 2 && line.every(valid)) roads.push({line, value, name:t.name || ''});
                continue;
            }
            const p = [el.lon, el.lat];
            if (!valid(p)) continue;
            let type = 'sign', name = '';
            if (t.highway === 'speed_camera' || t.enforcement === 'maxspeed' || t.enforcement === 'traffic_signals') {
                type = 'camera';
                name = t.enforcement === 'traffic_signals' ? 'Camera đèn tín hiệu' : 'Điểm giám sát tốc độ';
            } else if (t.highway === 'stop') name = 'Biển dừng lại';
            else if (t.highway === 'give_way') name = 'Biển nhường đường';
            else if (t.traffic_sign==='maxspeed' && limit(t.maxspeed)) name='Biển tốc độ · '+limit(t.maxspeed)+' km/h';
            else if (t.traffic_sign) name=t.traffic_sign==='yes' ? 'Biển báo' : 'Biển báo · '+t.traffic_sign;
            else if (t.highway === 'traffic_signals') { name = 'Đèn tín hiệu'; type = 'signal'; }
            else continue;
            points.push({point:p, type, name, id:el.id});
        }
        return {points, roads};
    }
    function nearby(p, data) {
        const items = data.points.map(item => ({...item, gap:distance(p,item.point)}));
        for (const road of data.roads) {
            const near = project(p,road.line);
            if (near.gap <= 1200) items.push({...near, type:'limit', value:road.value,
                name:road.value + ' km/h' + (road.name ? ' · ' + road.name : ' · Đoạn đường')});
        }
        const ranked = items.filter(i => i.gap <= 1200).sort((a,b) => a.gap - b.gap);
        const list = [];
        for (const item of ranked) {
            if (!list.some(i => i.name === item.name && distance(i.point,item.point) < (i.type === 'limit' ? 180 : 36)))
                list.push(item);
        }
        return list;
    }
    // Avoid inferring a speed limit at ambiguous junctions or with low precision.
    function speedLimit(items, accuracy) {
        if (accuracy > 18) return null;
        const candidates = items.filter(i => i.type === 'limit' && i.gap < 15);
        return candidates.length && candidates.every(i => i.value === candidates[0].value) ? candidates[0].value : null;
    }
    return {valid, distance, project, route, guidance, at, heading, ahead, limitOnRoute, parseAlerts, nearby, speedLimit};
})();
if (typeof module !== 'undefined') module.exports = Roads;
