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
        return text + (step.name ? ' · ' + step.name : '');
    }
    function route(json) {
        const r = json.routes && json.routes[0];
        if (!r || !r.geometry || !r.geometry.coordinates.every(valid) || r.geometry.coordinates.length < 2 ||
                !r.legs[0].steps.length || !(r.distance > 0)) throw new Error('route');
        let along = 0;
        const steps = r.legs[0].steps.map(s => {
            const step = {title:turn(s), point:s.maneuver.location, along, length:s.distance};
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
        const next = route.steps.find(s => s.along > near.along + 6) || route.steps[route.steps.length-1];
        return {title:next.title, left, next:Math.max(0,next.along-near.along)};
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
            else if (t.traffic_sign) name = 'Biển báo · ' + t.traffic_sign;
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
    return {valid, distance, project, route, guidance, parseAlerts, nearby, speedLimit};
})();
if (typeof module !== 'undefined') module.exports = Roads;
