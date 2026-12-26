'use strict';

const Trips = (() => {
    const geo = typeof module !== 'undefined' ? require('./roads.js') : Roads;
    const modes = {car:'Ô tô', scooter:'Xe máy', bike:'Xe đạp', foot:'Đi bộ', transit:'Xe buýt'};
    const motor = mode => mode === 'car' || mode === 'scooter';
    const fold = s => s.toLocaleLowerCase('vi').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d');
    function relevant(items, text, remote=false) {
        const key=fold(text.trim());
        if (key.length<=2) return items.filter(i=>i.name && fold(i.name).startsWith(key));
        const parts=key.split(/\s+/);
        return items.filter(i=>{
            if (!i.name) return false;
            const label=fold(i.name+' '+(i.address || ''));
            // Photon also searches translations. Preserve local names such as
            // "Khách sạn Rex Sài Gòn" when the query was "Rex Hotel".
            if (remote && parts.length>1 && parts.some(word=>word.length>=3 && fold(i.name).includes(word))) return true;
            return parts.every(word=>label.includes(word));
        });
    }
    function nearest(items, center) {
        const sorted = items.filter(i=>i && i.name && geo.valid(i.point))
            .map(i=>({...i,gap:geo.distance(center,i.point)})).sort((a,b)=>a.gap-b.gap);
        const result=[], groups=new Map();
        for (const item of sorted) {
            const name=fold(item.name), group=groups.get(name) || [];
            const match=group.find(i=>geo.distance(i.point,item.point)<(i.address && item.address ? 20 : 75));
            if (match) {
                if (!match.address && item.address) match.address=item.address;
                continue;
            }
            group.push(item);
            groups.set(name,group);
            result.push(item);
        }
        return result;
    }
    function photon(features) {
        return features.map(f=>{
            const p=f.properties || {};
            const street=[p.housenumber,p.street].filter(Boolean).join(' ');
            const parts=[...new Set([street,p.district,p.city,p.county,p.state,p.country].filter(Boolean))];
            const name=p.name || parts.shift();
            return {point:f.geometry && f.geometry.coordinates,name,address:parts.filter(i=>i!==name).join(', ')};
        });
    }
    function searchUrl(text, center) {
        const params=new URLSearchParams({q:text,lang:'default',limit:'35',zoom:'14',location_bias_scale:'0.2',
            lat:center[1].toFixed(3),lon:center[0].toFixed(3)});
        return 'https://photon.komoot.io/api/?'+params;
    }
    function url(mode, start, end, preference, provider) {
        const points=[start,end];
        if (provider==='TomTom') {
            const type={short:'shortest',traffic:'fastest',eco:'eco',smart:'eco'}[preference];
            const pair=points.map(([x,y])=>y.toFixed(6)+','+x.toFixed(6)).join(':');
            return '/traffic/route?mode='+(mode==='car'?'car':'motorcycle')+'&type='+type+'&points='+encodeURIComponent(pair);
        }
        if (provider==='Valhalla') {
            const costing={car:'auto',scooter:'motor_scooter',bike:'bicycle',foot:'pedestrian'}[mode];
            const data={locations:points.map(([lon,lat])=>({lon,lat,radius:300})),costing,
                shape_format:'geojson',format:'osrm',alternates:2};
            if (preference==='short') data.costing_options={[costing]:{shortest:true}};
            return 'https://valhalla1.openstreetmap.de/route?json='+encodeURIComponent(JSON.stringify(data));
        }
        if (!['car','bike','foot'].includes(mode)) throw new Error('Unsupported profile');
        const coords=points.map(p=>p.map(x=>x.toFixed(6)).join(',')).join(';');
        return 'https://routing.openstreetmap.de/routed-'+mode+'/route/v1/driving/'+coords+
            '?steps=true&alternatives=3&geometries=geojson&overview=full&radiuses=300;300';
    }
    function providers(mode, preference, hasKey) {
        const list=mode==='scooter' ? ['Valhalla'] : preference==='short' ? ['Valhalla','OSRM'] : ['OSRM','Valhalla'];
        if (motor(mode) && hasKey) list.unshift('TomTom');
        return list;
    }
    const maneuvers={
        DEPART:'Xuất phát',ARRIVE:'Đến điểm đích',ARRIVE_LEFT:'Đích ở bên trái',ARRIVE_RIGHT:'Đích ở bên phải',
        TURN_LEFT:'Rẽ trái',TURN_RIGHT:'Rẽ phải',SHARP_LEFT:'Rẽ gấp bên trái',SHARP_RIGHT:'Rẽ gấp bên phải',
        BEAR_LEFT:'Chếch trái',BEAR_RIGHT:'Chếch phải',KEEP_LEFT:'Giữ bên trái',KEEP_RIGHT:'Giữ bên phải',
        MAKE_UTURN:'Quay đầu',STRAIGHT:'Đi thẳng',CONTINUE:'Đi tiếp',ENTER_MOTORWAY:'Vào cao tốc',
        EXIT_LEFT:'Ra bên trái',EXIT_RIGHT:'Ra bên phải',ENTER_ROUNDABOUT:'Vào vòng xuyến',
        LEAVE_ROUNDABOUT:'Ra khỏi vòng xuyến',ROUNDABOUT_CROSS:'Đi qua vòng xuyến',
        ROUNDABOUT_LEFT:'Rẽ trái ở vòng xuyến',ROUNDABOUT_RIGHT:'Rẽ phải ở vòng xuyến'
    };
    function tomtom(raw) {
        const s=raw.summary, coord=p=>[p.longitude,p.latitude];
        const line=raw.legs[0].points.map(coord);
        const instructions=raw.guidance.instructions;
        const steps=instructions.map((v,i)=>{
            const turn=maneuvers[v.maneuver];
            const next=instructions[i+1];
            const name=v.street || v.roadNumbers && v.roadNumbers[0];
            const title=turn ? turn+(v.roundaboutExitNumber?' · Lối '+v.roundaboutExitNumber:'')+(name?' · '+name:'') : v.message;
            return {title,point:coord(v.point),along:v.routeOffsetInMeters,
                length:(next ? next.routeOffsetInMeters : s.lengthInMeters)-v.routeOffsetInMeters};
        });
        const delay=s.trafficDelayInSeconds;
        return {line,steps,distance:s.lengthInMeters,duration:s.travelTimeInSeconds,
            delay:Number.isFinite(delay) && delay>=0 ? delay : null};
    }

    // Compare alternatives within the same response. Efficiency is a relative
    // heuristic for distance, time in motion and turns, never a claim of litres used.
    function rank(routes, preference, mode) {
        const min = k=>Math.max(1, Math.min(...routes.map(r=>r[k])));
        const d=min('distance'), t=min('duration');
        for (const r of routes) {
            const dist=r.distance/d, duration=r.duration/t, delay=(r.delay || 0)/t;
            const turns=Math.max(0,r.steps.length-2);
            const effort=dist*.64+duration*.26+Math.min(2,turns*120/d)*.1;
            r.score=preference==='short' ? r.distance :
                preference==='traffic' ? duration+delay :
                preference==='eco' && motor(mode) ? effort+delay*.2 :
                motor(mode) ? .45*dist+.25*duration+.30*effort+.4*delay : .6*dist+.4*duration;
        }
        return routes.sort((a,b)=>a.score-b.score || a.distance-b.distance || a.duration-b.duration);
    }
    function parse(data, provider, mode, preference) {
        const list=[];
        for (const raw of data.routes || []) {
            try {
                const r=provider==='TomTom' ? tomtom(raw) : geo.route({routes:[raw]});
                if (r.line.length<2 || !r.line.every(geo.valid) || !r.steps.length ||
                    !r.steps.every(s=>geo.valid(s.point) && s.title && Number.isFinite(s.along) && s.length>=0) ||
                    !(r.duration>0 && r.distance>0)) continue;
                if (list.some(x=>Math.abs(x.distance-r.distance)<1 && Math.abs(x.duration-r.duration)<1)) continue;
                list.push({...r,mode,provider});
            } catch (_) { /* Ignore an incomplete alternative while preserving valid routes. */ }
        }
        if (!list.length) throw new Error('No route');
        return rank(list,preference,mode);
    }
    return {modes,motor,fold,relevant,nearest,photon,searchUrl,providers,url,parse,rank};
})();
if (typeof module !== 'undefined') module.exports=Trips;
