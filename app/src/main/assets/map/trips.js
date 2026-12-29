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
    function nearest(items, center, maximum=Infinity) {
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
            if(result.length>=maximum) break;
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
    function url(mode, start, end, preference, provider, stops=[],options={}) {
        const points=[start,...stops.map(s=>s.point),end];
        if (provider==='Valhalla') {
            const costing={car:'auto',scooter:'motor_scooter',bike:'bicycle',foot:'pedestrian'}[mode];
            const data={locations:points.map(([lon,lat])=>({lon,lat,radius:300})),costing,
                shape_format:'geojson',format:'osrm',alternates:stops.length?0:2};
            const costs={};
            if (preference==='short') costs.shortest=true;
            if (mode==='car' && options.avoidTolls) costs.use_tolls=0;
            if (mode==='car' && options.avoidHighways) costs.use_highways=0;
            if (Object.keys(costs).length) data.costing_options={[costing]:costs};
            return 'https://valhalla1.openstreetmap.de/route?json='+encodeURIComponent(JSON.stringify(data));
        }
        if (!['car','bike','foot'].includes(mode)) throw new Error('Unsupported profile');
        const coords=points.map(p=>p.map(x=>x.toFixed(6)).join(',')).join(';');
        return 'https://routing.openstreetmap.de/routed-'+mode+'/route/v1/driving/'+coords+
            '?steps=true&alternatives='+(stops.length?'false':'3')+'&geometries=geojson&overview=full&radiuses='+points.map(()=>300).join(';');
    }
    function providers(mode, preference) {
        return mode==='scooter' ? ['Valhalla'] : preference==='short' ? ['Valhalla','OSRM'] : ['OSRM','Valhalla'];
    }

    // Compare alternatives within the same response. Efficiency is a relative
    // heuristic for distance, time in motion and turns, never a claim of litres used.
    function rank(routes, preference, mode) {
        const min = k=>Math.max(1, Math.min(...routes.map(r=>r[k])));
        const d=min('distance'), t=min('duration');
        for (const r of routes) {
            const dist=r.distance/d, duration=r.duration/t;
            const turns=Math.max(0,r.steps.length-2);
            const effort=dist*.64+duration*.26+Math.min(2,turns*120/d)*.1;
            r.score=preference==='short' ? r.distance :
                preference==='traffic' ? duration :
                preference==='eco' && motor(mode) ? effort :
                motor(mode) ? .45*dist+.25*duration+.30*effort : .6*dist+.4*duration;
        }
        return routes.sort((a,b)=>a.score-b.score || a.distance-b.distance || a.duration-b.duration);
    }
    function parse(data, provider, mode, preference, start, end, stops=[]) {
        const list=[];
        for (const raw of data.routes || []) {
            try {
                const r=geo.route({routes:[raw]});
                if (r.line.length<2 || !r.line.every(geo.valid) || !r.steps.length ||
                    !r.steps.every(s=>geo.valid(s.point) && s.title && Number.isFinite(s.along) && s.length>=0) ||
                    !(r.duration>0 && r.distance>0)) continue;
                // Do not silently choose a disconnected road or a distant snap point.
                r.startGap=start?geo.distance(start,r.line[0]):0;
                r.endGap=end?geo.distance(end,r.line[r.line.length-1]):0;
                const via=r.steps.filter(s=>s.via);
                if (via.length!==stops.length || via.some((s,i)=>geo.distance(s.point,stops[i].point)>50)) continue;
                if (r.startGap>300 || r.endGap>300) continue;
                if (list.some(x=>x.line.length===r.line.length && x.line.every((p,i)=>
                    p[0]===r.line[i][0] && p[1]===r.line[i][1]))) continue;
                list.push({...r,mode,provider,stops:stops.slice()});
            } catch (_) { /* Ignore an incomplete alternative while preserving valid routes. */ }
        }
        if (!list.length) throw new Error('No route');
        return rank(list,preference,mode);
    }
    return {modes,motor,fold,relevant,nearest,photon,searchUrl,providers,url,parse,rank};
})();
if (typeof module !== 'undefined') module.exports=Trips;
