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
        if (m.type === 'fork') {
            const direction=m.modifier || '';
            text=direction.includes('left')?'Giữ bên trái':direction.includes('right')?'Giữ bên phải':
                direction==='straight'?'Đi thẳng qua chỗ phân nhánh':'Đến chỗ phân nhánh';
        }
        const names=(step.name || '').split(';').map(n=>n.trim()).filter(Boolean);
        const streets=new Map();
        for (const name of names) {
            const key=name.normalize('NFC').replace(/^Đường /i,'').toLowerCase();
            if (!streets.has(key) || name.length>streets.get(key).length) streets.set(key,name);
        }
        return text + (streets.size ? ' · ' + [...streets.values()].join(' / ') : '');
    }
    // A route provider can mark lanes as valid for a particular maneuver.
    // Static OSM arrows alone never establish suitability for the chosen route.
    function junctionLanes(step) {
        const intersection=step.intersections?.[0];
        const lanes=intersection?.lanes;
        if (!Array.isArray(lanes) || lanes.length<2 || lanes.length>8 ||
            !valid(intersection.location) || !valid(step.maneuver.location) ||
            distance(step.maneuver.location,intersection.location)>5) return null;
        const labels={straight:'↑',left:'←',right:'→','slight left':'↖','slight right':'↗',
            'sharp left':'↰','sharp right':'↱',uturn:'↶',none:'·'};
        const result=[];
        for (const lane of lanes) {
            if (typeof lane?.valid!=='boolean' || !Array.isArray(lane.indications) || !lane.indications.length ||
                !lane.indications.every(key=>Object.hasOwnProperty.call(labels,key))) return null;
            const text=lane.indications.map(key=>labels[key]).join('');
            if (lane.valid && text.includes('·')) return null;
            result.push({text,valid:lane.valid});
        }
        return result.some(l=>l.valid) && result.some(l=>!l.valid) ? result : null;
    }
    function approachingLanes(route,turn,accuracy) {
        if (route.mode!=='car' || route.provider!=='OSRM' || !turn.step?.lanes ||
            turn.ambiguous || turn.off || turn.arrived || !(accuracy>=0 && accuracy<=10) ||
            !(turn.gap<=6 && turn.next>=10 && turn.next<=180)) return null;
        if (distance(at(route.line,turn.along+turn.next),turn.step.point)>8) return null;
        return turn.step.lanes;
    }
    function route(json) {
        const r = json.routes && json.routes[0];
        if (!r || !r.geometry || !r.geometry.coordinates.every(valid) || r.geometry.coordinates.length < 2 ||
                !r.legs[0].steps.length || !(r.distance > 0)) throw new Error('route');
        const sums=lengthTable(r.geometry.coordinates);
        const distanceOnMap=sums[sums.length-1];
        if (!(distanceOnMap>0) || !Number.isFinite(r.distance) || !Number.isFinite(r.duration)) throw Error('geometry');
        const rawSteps=r.legs.flatMap((leg,i)=>{
            if (!leg.steps?.length) throw Error('missing leg');
            return leg.steps
                .map(s=>s.maneuver.type==='arrive' && i<r.legs.length-1 ? {...s,via:i+1}:s);
        });
        // Keep the departure distance after each stop, even when the next street changes.
        const total=rawSteps.reduce((n,s)=>n+s.distance,0);
        if (!(total>0) || !Number.isFinite(total)) throw Error('steps');
        const scale=distanceOnMap/total;
        let along = 0;
        const steps = rawSteps.map(s => {
            const step = {title:turn(s), kind:s.maneuver.type, modifier:s.maneuver.modifier, point:s.maneuver.location, lanes:junctionLanes(s), along, length:s.distance};
            if (s.via) Object.assign(step,{kind:'via',title:'Điểm dừng '+s.via,via:s.via});
            along += s.distance*scale;
            return step;
        });
        // Match each maneuver to the route geometry near its expected progress.
        // A repeated coordinate may legitimately occur more than once on a trip.
        const line=r.geometry.coordinates;
        let cursor=0;
        for (let i=0;i<steps.length;i++) {
            const step=steps[i];
            if (!valid(step.point) || !Number.isFinite(step.length) || step.length<0) throw Error('step');
            const predicted=step.along;
            while (cursor+1<sums.length && sums[cursor+1]<predicted-40) cursor++;
            let gap=Infinity;
            for (let j=cursor;j<sums.length && sums[j]<=predicted+40;j++) {
                if (i && sums[j]<steps[i-1].along) continue;
                const d=distance(line[j],step.point);
                const score=d+Math.abs(sums[j]-predicted)*.03;
                if (d<=3 && score<gap) {gap=score; step.along=sums[j];}
            }
            if (i && step.along<steps[i-1].along) throw Error('step order');
        }
        return {line,steps,distance:distanceOnMap,duration:r.duration};
    }
    // Restrict progress to a physically plausible neighbourhood of the previous fix.
    // Distances use the same cumulative geodesic lengths as at(), even on long trips.
    function match(p,line,previous,accuracy) {
        const sums=lengthTable(line);
        const travelled=previous ? distance(p,previous.point) : 0;
        const margin=Math.max(24,Math.min(50,accuracy*2));
        const span=travelled*1.8+margin;
        const anchor=previous ? previous.along : 0;
        const lo=previous ? Math.max(0,anchor-span) : 0;
        const hi=previous ? anchor+span : Infinity;
        let start=0,end=sums.length-1;
        while (end-start>1) {
            const mid=(start+end)>>1;
            if (sums[mid]<lo) start=mid; else end=mid;
        }
        const candidates=[];
        for (let i=start+1;i<line.length && sums[i-1]<=hi;i++) {
            const a=line[i-1],b=line[i];
            const hit=project(p,[a,b]);
            if (hit.gap>45) continue;
            const along=sums[i-1]+distance(a,hit.point);
            if (along<lo || along>hi) continue;
            candidates.push({...hit,along});
        }
        if (!candidates.length) return {gap:Infinity};
        // A noisy fix at a crossing must not select a perpendicular branch.
        if (previous && travelled>Math.max(8,accuracy*2)) {
            const bearing=heading(previous.point,p);
            for (const c of candidates) {
                const angle=heading(at(line,c.along-6),at(line,c.along+6));
                const delta=Math.abs((bearing-angle+540)%360-180);
                c.penalty=Math.min(6,delta/18);
            }
        }
        candidates.sort((a,b)=>a.gap+(a.penalty||0)-b.gap-(b.penalty||0));
        const near=candidates[0];
        const competing=candidates.filter(x=>x.gap<=near.gap+Math.max(4,Math.min(10,accuracy)) &&
            Math.abs(x.along-near.along)>24);
        if (competing.length) {
            if (!previous && distance(p,line[0])<=10)
                return {point:line[0],along:0,gap:distance(p,line[0]),ambiguous:true};
            if (!previous) return {uncertain:true};
            // Only accept a branch when its progress clearly fits the measured movement.
            const expected=anchor+travelled;
            const gap=x=>Math.abs(x.along-expected);
            const options=[near,...competing].sort((a,b)=>gap(a)-gap(b));
            const best=options[0];
            if (options.some(x=>Math.abs(x.along-best.along)>24 && gap(x)-gap(best)<12))
                return {uncertain:true};
            return {...best,ambiguous:true};
        }
        return near;
    }

    function guidance(p, route, previous=null, accuracy=5, previewAlong=null) {
        const near=Number.isFinite(previewAlong) ?
            {point:p,along:previewAlong,gap:0} : match(p,route.line,previous,accuracy);
        if (near.uncertain) return {off:true,uncertain:true,title:'Chưa xác định được nhánh đường'};
        if (near.gap>45) return {off:true,title:'Ngoài tuyến đã chọn',detail:'Tính lại từ vị trí hiện tại'};
        const left=Math.max(0,route.distance-near.along);
        if (left<22 && distance(p,route.line[route.line.length-1])<32 && !near.ambiguous)
            return {arrived:true,title:'Đã đến gần đích',left};
        const index=route.steps.findIndex(s=>s.along>near.along+2);
        const next=route.steps[index<0 ? route.steps.length-1 : index];
        const after=index>=0 ? route.steps[index+1] : null;
        return {title:next.title,next:Math.max(0,next.along-near.along),left,along:near.along,gap:near.gap,
            at:near.point,step:next,after,ambiguous:!!near.ambiguous};
    }
    function tracker() {
        let previous=null, directionFix=null;
        return (p,route,accuracy,now,previewAlong=null)=>{
            if (!Number.isFinite(accuracy) || accuracy<0 || accuracy>35)
                return {off:true,uncertain:true,title:'Đang chờ tín hiệu GPS…'};
            if (previous && (previous.route!==route || now-previous.time>10000))
                previous=directionFix=null;
            if (previous && previewAlong==null && distance(previous.point,p)>
                    35+accuracy+Math.max(0,now-previous.time)*.065)
                return {off:true,uncertain:true,title:'Đang xác định lại vị trí'};
            const result=guidance(p,route,previous,accuracy,previewAlong);
            if (result.off || result.arrived || Number.isFinite(previewAlong)) return result;
            if (result.gap>Math.max(15,Math.min(28,accuracy+8)))
                return {off:true,title:'Có thể đã lệch tuyến'};
            if (accuracy<=15) {
                previous={point:p,along:result.along,route,time:now};
                if (!directionFix || result.along>directionFix.along) directionFix=previous;
                if (directionFix.along-result.along>Math.max(16,2*accuracy) &&
                        distance(directionFix.point,p)>Math.max(12,accuracy*1.5))
                    return {off:true,title:'Di chuyển ngược hướng tuyến'};
            }
            return result;
        };
    }
    // Cache the length table so the moving window never has to sample the full trip.
    const lengths=new WeakMap();
    function lengthTable(line) {
        let sums=lengths.get(line);
        if (!sums) {
            sums=[0];
            for (let i=1;i<line.length;i++) sums.push(sums[i-1]+distance(line[i-1],line[i]));
            lengths.set(line,sums);
        }
        return sums;
    }
    function at(line, metres) {
        const sums=lengthTable(line);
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
    function roadLimit(road,a,b) {
        if (!road.forward && !road.backward && !road.oneway) return road.value;
        const d=project(b,road.line).along-project(a,road.line).along;
        if (Math.abs(d)<3 || (road.oneway && Math.sign(d)!==road.oneway)) return null;
        return (d>0?road.forward:road.backward) || road.value;
    }
    function limitOnRoute(route,turn,data,accuracy) {
        if (accuracy>18 || turn.ambiguous || !turn.at || turn.gap>12) return null;
        const values=new Set(), before=at(route.line,turn.along-16), after=at(route.line,turn.along+16);
        const previous=route.steps[route.steps.indexOf(turn.step)-1];
        const past=previous && turn.along-previous.along>=16;
        for (const road of data.roads) {
            if (project(turn.at,road.line).gap>7) continue;
            if ((past && project(before,road.line).gap<=7) ||
                (turn.next>=16 && project(after,road.line).gap<=7)) values.add(roadLimit(road,before,after));
        }
        return values.size===1 ? values.values().next().value || null : null;
    }
    function ahead(route,turn,data,speed,accuracy,current) {
        if (accuracy>25 || turn.ambiguous || !turn.at || turn.gap>22) return [];
        const range=Math.min(420,Math.max(100,speed/3.6*14));
        const line=[turn.at], found=[];
        for (let d=10;d<Math.min(range,turn.left);d+=10) line.push(at(route.line,turn.along+d));
        line.push(at(route.line,turn.along+Math.min(range,turn.left)));
        for (const item of data.points) {
            if (distance(item.point,turn.at)>range+(item.school?70:16)) continue;
            const hit=project(item.point,line);
            if (item.direction) {
                const angle=Number(item.direction);
                const travel=heading(at(line,hit.along-6),at(line,hit.along+6));
                // Camera direction is not necessarily the direction of travel.
                if (item.type==='camera' || !Number.isFinite(angle) || angle<0 || angle>360 ||
                        Math.abs((travel-angle+540)%360-180)>45) continue;
            }
            if (hit.gap<=(item.school?65:item.type==='signal'?10:9) && hit.along>3 && hit.along<=range)
                found.push({...item,gap:hit.along});
        }
        // Require a sustained match along the route, not merely a crossing road.
        if (accuracy<=18 && (route.mode==='car' || route.mode==='scooter')) {
            const values=line.map(()=>new Set());
            for (const road of data.roads) {
                if (project(turn.at,road.line).gap>range+10) continue;
                line.forEach((p,j)=>{ if (project(p,road.line).gap<7) values[j].add(roadLimit(road,line[Math.max(0,j-1)],line[Math.min(j+1,line.length-1)])); });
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
                const forward=limit(t['maxspeed:forward']), backward=limit(t['maxspeed:backward']);
                if (['forward','backward'].some(k=>'maxspeed:'+k in t && !limit(t['maxspeed:'+k]))) continue;
                if (!(value || forward || backward) || !el.geometry || Object.keys(t).some(k => k.startsWith('maxspeed:') &&
                        !['maxspeed:type','maxspeed:source','maxspeed:forward','maxspeed:backward'].includes(k))) continue;
                const line = el.geometry.map(n => n && [n.lon,n.lat]);
                if (line.length >= 2 && line.every(valid)) roads.push({line,value,forward,backward,
                    oneway:['yes','1','true'].includes(t.oneway)?1:t.oneway==='-1'?-1:0,name:t.name || ''});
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
            const raw=t['traffic_sign:direction'] || t.direction || t['traffic_signals:direction'];
            points.push({point:p, type, name, id:el.id,...(raw?{direction:raw}:{})});
        }
        return {points, roads};
    }
    function nearby(p, data) {
        const items = data.points.map(item => ({...item, gap:distance(p,item.point)}));
        for (const road of data.roads) {
            if (!road.value || road.forward || road.backward || road.oneway) continue;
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
    return {valid, distance, project, route, guidance, tracker, approachingLanes, at, heading, ahead, limitOnRoute, parseAlerts, nearby, speedLimit};
})();
if (typeof module !== 'undefined') module.exports = Roads;
