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
    function approachingLanes(route,turn,accuracy,local=null) {
        const offline=route.provider==='Ngoại tuyến' && !!route.wayRefs && !!turn.step?.turns;
        const lanes=offline?local:turn.step?.lanes;
        if (route.mode!=='car' || (!offline && route.provider!=='OSRM') || !lanes ||
            turn.ambiguous || turn.off || turn.arrived || !(accuracy>=0 && accuracy<=10) ||
            !(turn.gap<=6 && turn.next>=10 && turn.next<=180)) return null;
        if (distance(at(route.line,turn.along+turn.next),turn.step.point)>8) return null;
        const {modifier,kind}=turn.step;
        if (!['turn','fork','end of road','continue','off ramp','new name'].includes(kind)) return null;
        const permitted=modifier==='uturn'?'↶':modifier==='straight'?'↑':
            modifier?.includes('left')?'←↖↰':modifier?.includes('right')?'→↗↱':'';
        if (!permitted || lanes.some(l=>l.valid && ![...l.text].some(c=>permitted.includes(c)))) return null;
        const d=turn.along+turn.next, j=at(route.line,d);
        const a=at(route.line,d-12), b=at(route.line,d+12);
        if (distance(a,j)<7 || distance(j,b)<7) return null;
        const delta=(heading(j,b)-heading(a,j)+540)%360-180;
        if (modifier==='uturn' ? Math.abs(delta)<135 : modifier==='straight' ? Math.abs(delta)>45 :
            Math.abs(delta)>160 || (modifier.includes('left') ? delta>=-5 : delta<=5)) return null;
        return lanes;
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
            if (distance(at(line,step.along),step.point)>18) throw Error('disconnected maneuver');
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
        if (left<22 && accuracy<=15 && near.gap<=9 && distance(p,route.line[route.line.length-1])<24 && !near.ambiguous)
            return {arrived:true,title:'Đã đến gần đích',left};
        const index=route.steps.findIndex(s=>s.along>near.along+2);
        const next=route.steps[index<0 ? route.steps.length-1 : index];
        const after=index>=0 ? route.steps[index+1] : null;
        return {title:next.title,next:Math.max(0,next.along-near.along),left,along:near.along,gap:near.gap,
            at:near.point,step:next,after,ambiguous:!!near.ambiguous};
    }
    // A late reroute can pass the latest fix again kilometres later. Only
    // accept a unique match near the start without skipping an intermediate stop.
    function rejoin(route,start,point,accuracy,elapsed) {
        if (!(elapsed>=0 && elapsed<=20000 && accuracy>=0 && accuracy<=16)) return false;
        const near=match(point,route.line,null,accuracy);
        if (near.uncertain || near.ambiguous || !(near.gap<=Math.min(14,accuracy+6))) return false;
        const moved=distance(start,point);
        if (near.along>Math.min(45+elapsed*.055,45+1.8*moved)) return false;
        return !route.steps.some(s=>s.via && s.along<near.along-6);
    }
    function tracker() {
        let previous=null, directionFix=null, suspect=null;
        return (p,route,accuracy,now,previewAlong=null,speed=-1)=>{
            if (!valid(p)) return {off:true,uncertain:true,title:'Đang chờ vị trí hợp lệ'};
            if (!Number.isFinite(accuracy) || accuracy<0 || accuracy>35)
                return {off:true,uncertain:true,title:'Đang chờ tín hiệu GPS…'};
            if (previous && (previous.route!==route || now-previous.time>10000))
                previous=directionFix=suspect=null;
            if (previous && previewAlong==null) {
                const dt=(now-previous.time)/1000;
                const velocity=speed>=0 && speed<300 ? Math.max(speed,previous.speed)/3.6 : null;
                const reach=velocity==null ? 35+accuracy+65*dt :
                    10+accuracy+previous.accuracy+(velocity+5)*dt+2*dt*dt;
                if (dt<0 || distance(previous.point,p)>reach) {
                    // A single teleport must not trigger a turn or arrival. Require
                    // another good observation before re-anchoring after a jump.
                    if (!suspect || now<=suspect.time || now-suspect.time>3500 ||
                        distance(suspect.point,p)>12+accuracy+((velocity??45)+5)*(now-suspect.time)/1000) {
                        suspect=accuracy<=12?{point:p,time:now}:null;
                        return {off:true,uncertain:true,title:'Đang xác định lại vị trí'};
                    }
                    previous=directionFix=null;
                }
                suspect=null;
            }
            const result=guidance(p,route,previous,accuracy,previewAlong);
            if (result.off || result.arrived || Number.isFinite(previewAlong)) return result;
            if (result.gap>Math.max(15,Math.min(28,accuracy+8)))
                return {off:true,title:'Có thể đã lệch tuyến'};
            if (result.gap>Math.max(8,accuracy+3) || accuracy>20)
                return {...result,ambiguous:true};
            if (accuracy<=15) {
                previous={point:p,along:result.along,route,time:now,speed,accuracy};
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
    // Keep unknown or restricted ways in the matching set. A nearby known
    // limit cannot resolve a conflict with a parallel or stacked roadway.
    function speedRoad(t,line,id,mode) {
        const vehicle=mode==='car'?'motorcar':mode==='scooter'?'motorcycle':null;
        const blocked={line,id,value:null};
        const access=(vehicle && t[vehicle]) || t.motor_vehicle || t.vehicle || t.access;
        if (access && !['yes','permissive','designated'].includes(access)) return blocked;
        if (['access','vehicle','motor_vehicle',vehicle].some(k=>k && k+':conditional' in t)) return blocked;
        if (t.area==='yes' || t.highway==='construction' || t.highway==='proposed') return blocked;
        if (Object.keys(t).some(k=>(k.startsWith('maxspeed:') &&
            !['maxspeed:type','maxspeed:source','maxspeed:forward','maxspeed:backward',
                'maxspeed:motorcar','maxspeed:motorcycle','maxspeed:motor_vehicle'].includes(k) &&
            !/^maxspeed:(bus|hgv|hgv_articulated|coach|advisory)(:|$)/.test(k)) ||
            k.startsWith('oneway:') && k.endsWith(':conditional'))) return blocked;
        const specific=(vehicle && t['maxspeed:'+vehicle]) ?? t['maxspeed:motor_vehicle'];
        if (!vehicle && ['motorcycle','motorcar'].some(v=>t['maxspeed:'+v]!=null || t[v]==='no')) return blocked;
        const value=limit(specific ?? t.maxspeed);
        const forward=limit(t['maxspeed:forward']), backward=limit(t['maxspeed:backward']);
        if ((specific!=null && (!value || forward || backward)) ||
            ['forward','backward'].some(k=>'maxspeed:'+k in t && !limit(t['maxspeed:'+k]))) return blocked;
        const one=(vehicle && t['oneway:'+vehicle]) || t['oneway:motor_vehicle'] || t['oneway:vehicle'] || t.oneway ||
            (t.highway==='motorway' || t.junction==='roundabout'?'yes':'no');
        if (!['yes','1','true','-1','no','0','false'].includes(one)) return blocked;
        return {line,id,value,forward,backward,oneway:['yes','1','true'].includes(one)?1:one==='-1'?-1:0,
            name:t.name || '',level:[t.layer||'0',t.bridge||'no',t.tunnel||'no'].join('/')};
    }
    function roadLimit(road,a,b) {
        const d=project(b,road.line).along-project(a,road.line).along;
        if (Math.abs(d)<distance(a,b)*.72 || Math.abs(d)<3 ||
                (road.oneway && Math.sign(d)!==road.oneway)) return null;
        return (d>0?road.forward:road.backward) || road.value;
    }
    const bounds=new WeakMap();
    function inBounds(p,line,radius) {
        let box=bounds.get(line);
        if (!box) {
            box=[Infinity,Infinity,-Infinity,-Infinity];
            for (const [x,y] of line) {
                box[0]=Math.min(box[0],x);box[1]=Math.min(box[1],y);
                box[2]=Math.max(box[2],x);box[3]=Math.max(box[3],y);
            }
            bounds.set(line,box);
        }
        const y=radius/110000,x=y/Math.cos(p[1]*rad);
        return p[0]>=box[0]-x && p[1]>=box[1]-y && p[0]<=box[2]+x && p[1]<=box[3]+y;
    }
    // A zero way id is an untagged road. It must not borrow a speed limit
    // from a neighbouring lane, parallel road or bridge.
    function wayAt(route,metres) {
        const refs=route.wayRefs;
        if(!refs?.length) return null;
        let i=0,j=refs.length;
        while(j-i>1) {
            const mid=(i+j)>>1;
            if(refs[mid][0]<=metres) i=mid; else j=mid;
        }
        return refs[i][1];
    }
    function alignedLimit(p,before,after,roads,expected=null) {
        if(expected===0) return null;
        const values=new Set(), levels=new Set();
        let precise=false;
        for (const road of roads) {
            if (expected!=null && road.id!==expected) continue;
            if (!inBounds(p,road.line,10)) continue;
            const pos=project(p,road.line);
            if (pos.gap>9) continue;
            const a=before && project(before,road.line).gap<=7 ? before : p;
            const b=after && project(after,road.line).gap<=7 ? after : p;
            if (a===p && b===p) continue;
            if (pos.gap<=4 && (a!==p && project(a,road.line).gap<=5 || b!==p && project(b,road.line).gap<=5))
                precise=true;
            values.add(roadLimit(road,a,b));
            levels.add(road.level);
        }
        return precise && levels.size===1 && values.size===1 ? values.values().next().value || null : null;
    }
    function limitOnRoute(route,turn,data,accuracy) {
        if (!(accuracy>=0 && accuracy<=12) || turn.ambiguous || turn.off || turn.uncertain || !turn.at || turn.gap>6) return null;
        const previous=route.steps[route.steps.indexOf(turn.step)-1];
        const before=previous && turn.along-previous.along>=16 ? at(route.line,turn.along-16) : null;
        const after=turn.next>=16 ? at(route.line,turn.along+16) : null;
        const id=wayAt(route,turn.along);
        if(id!=null && (wayAt(route,turn.along-4)!==id || wayAt(route,turn.along+4)!==id)) return null;
        return alignedLimit(turn.at,before,after,data.roads,id);
    }
    function combine(local,online,elements) {
        const replaced=new Set(elements.filter(e=>e.type==='way' && e.id!=null).map(e=>e.id));
        const roads=[...online.roads,...local.roads.filter(r=>!replaced.has(r.id))];
        const points=online.points.map(p=>({...p}));
        for (const item of local.points) {
            const match=!item.safety && points.find(p=>p.type===item.type && distance(p.point,item.point)<3 &&
                !(p.direction?.startsWith('approach:') && item.direction?.startsWith('approach:') &&
                    p.direction!==item.direction));
            if (match && item.ways) match.ways=item.ways;
            if (!match) points.push(item);
            else if (!match.direction || (['forward','backward'].includes(match.direction) &&
                    item.direction?.startsWith('approach:'))) match.direction=item.direction;
        }
        return {roads,points,lanes:local.lanes};
    }
    function ahead(route,turn,data,speed,accuracy,current) {
        if (!(accuracy>=0 && accuracy<=16) || turn.ambiguous || turn.off || turn.uncertain || !turn.at || turn.gap>7) return [];
        const range=Math.min(420,Math.max(100,speed/3.6*14));
        const line=[turn.at], found=[];
        for (let d=10;d<Math.min(range,turn.left);d+=10) line.push(at(route.line,turn.along+d));
        line.push(at(route.line,turn.along+Math.min(range,turn.left)));
        for (const item of data.points) {
            if (distance(item.point,turn.at)>range+(item.school?70:16)) continue;
            const hit=project(item.point,line);
            if (route.wayRefs && item.ways?.length) {
                const sides=[-4,0,4].map(dx=>wayAt(route,turn.along+hit.along+dx));
                if(sides.some(Boolean) && !sides.some(id=>item.ways.includes(id))) continue;
            }
            if (item.direction!=null && item.direction!=='' && item.direction!=='both') {
                // Only an incoming bearing derived from the parent way is usable.
                // A compass tag might describe which way a sign or camera faces.
                const angle=/^approach:(\d{1,3})$/.exec(item.direction);
                const start=at(line,hit.along-14), end=at(line,hit.along);
                if (item.type==='camera' || !angle || Number(angle[1])>=360 || distance(start,end)<3 ||
                    Math.abs((heading(start,end)-Number(angle[1])+540)%360-180)>35) continue;
            }
            if (hit.gap<=(item.school?65:item.type==='signal'?8:6) && hit.along>3 && hit.along<=range &&
                    (item.school || hit.along<Math.min(range,turn.left)-1 || hit.gap<=2))
                found.push({...item,gap:hit.along});
        }
        // Require a sustained match along the route, not merely a crossing road.
        if (accuracy<=12 && (route.mode==='car' || route.mode==='scooter')) {
            const roads=data.roads.filter(r=>inBounds(turn.at,r.line,range+10));
            let previous=current, streak=0;
            for (let i=1;i+1<line.length;i++) {
                const v=alignedLimit(line[i],line[i-1],line[i+1],roads,wayAt(route,turn.along+i*10));
                streak=v && v===previous ? streak+1 : 1;
                previous=v;
                if (streak>=3 && v!==current && i>=4) {
                    found.push({type:'limit',value:v,gap:(i-2)*10,name:'Sắp tới · '+v+' km/h',
                        point:line[i-2]});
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
    function parseAlerts(json,mode) {
        if (!Array.isArray(json.elements) || json.remark) throw new Error('data');
        const points = [], roads = [];
        for (const el of json.elements) {
            const t = el.tags || {};
            if (el.type === 'way') {
                const line=el.geometry?.map(n=>n && [n.lon,n.lat]);
                if (line?.length>=2 && line.every(valid)) {
                    const road=speedRoad(t,line,el.id,mode);
                    if (road.value || road.forward || road.backward || el.id!=null) roads.push(road);
                }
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
            const raw=t['traffic_sign:direction'] || t.direction || t['traffic_signals:direction'] || t['camera:direction'];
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
    return {valid, distance, project, route, wayAt, guidance, tracker, rejoin, approachingLanes, at, heading, ahead, inBounds, speedRoad, alignedLimit, combine, limitOnRoute, parseAlerts, nearby, speedLimit};
})();
if (typeof module !== 'undefined') module.exports = Roads;
