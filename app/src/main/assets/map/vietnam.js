'use strict';

const Vietnam = (()=>{
    const geo=typeof module!=='undefined'?require('./roads.js'):Roads;
    const sections=[
        ['Thực phẩm và đồ uống','#b94c19','food takeaway bar delivery coffee'],
        ['Điều nên làm','#057e66','park music gym film art museum sight library night'],
        ['Mua sắm','#8042b0','grocery mall cosmetics electronics dealer sports garden store clothes'],
        ['Dịch vụ','#1565ab','hotel fuel atm hospital beauty library rental post wash parking dry pharmacy charge bank clinic laundry']
    ];
    const names={
        food:'Nhà hàng',takeaway:'Đồ ăn mang đi',bar:'Quán bar',delivery:'Giao tận nơi',coffee:'Quán cà phê',
        park:'Công viên',music:'Nhạc sống',gym:'Phòng tập',film:'Rạp phim',art:'Nghệ thuật',
        museum:'Bảo tàng',sight:'Địa danh',library:'Thư viện',night:'Giải trí về đêm',
        grocery:'Cửa hàng tạp hóa',mall:'Trung tâm mua sắm',cosmetics:'Đồ dùng làm đẹp',electronics:'Điện tử',
        dealer:'Đại lý ô tô',sports:'Đồ thể thao',garden:'Nhà và vườn',store:'Cửa hàng tiện lợi',clothes:'Hàng may mặc',
        hotel:'Khách sạn',fuel:'Trạm xăng',atm:'ATM',hospital:'Bệnh viện',beauty:'Thẩm mỹ viện',
        rental:'Cho thuê ô tô',post:'Thư và vận chuyển',wash:'Rửa xe ô tô',parking:'Bãi đỗ xe',dry:'Giặt khô',
        pharmacy:'Hiệu thuốc',charge:'Trạm sạc',bank:'Ngân hàng',clinic:'Phòng khám',laundry:'Giặt là'
    };
    const colors={hospital:'#c52d47',clinic:'#c52d47',pharmacy:'#08764d'};
    for (const [,color,list] of sections) for (const kind of list.split(' ')) colors[kind] ||= color;
    const icons={
        catalog:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 17.5h7M17.5 14v7',
        lanes:'M3 21 6 3m12 0 3 18M12 3v4m0 4v3m0 4v3',
        takeaway:'M3 8h18l-2 13H5zM3 8l5-5h8l5 5M2 5l3 3m17-3-3 3',
        bar:'M2 4h20L12 14zM7 9h10m-5 5v7m-5 0h10',
        delivery:'M2 6h11v11H9m-5 0H2V6m11 3h5l4 5v3h-2m-5 0h-2M9 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0m11 0a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',
        park:'M12 2 5 12h3l-4 6h16l-4-6h3zM12 18v4',
        music:'M8 17V5l13-3v12M8 17a3 3 0 1 1-6 0 3 3 0 1 1 6 0M21 14a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
        gym:'M3 9v6m3-9v12m12-12v12m3-9v6M6 12h12',
        film:'M3 9h18v11H3zM3 9 2 5l18-3 1 4zM7 5l3 3m3-4 3 3M10 13l4 2-4 2z',
        art:'M12 3a9 9 0 1 0 0 18q3 0 2-3t3-3q5 0 4-5-2-7-9-7M7 10v.5m4-4v.5m5 1v.5M7 15v.5',
        museum:'M2 9l10-6 10 6zM3 21h18M5 12v6m14-6v6M9 18v-6l3 3 3-3v6',
        sight:'M20 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0M6 22l6-12 6 12M12 2v8l7-3m-7 3-7-3',
        library:'M12 8Q6 4 2 5v13q4-1 10 3 6-4 10-3V5q-4-1-10 3v13',
        night:'M19 17A9 9 0 0 1 7 4a9 9 0 1 0 12 13M17 2v8m-4-4h8',
        grocery:'M2 3h3l4 13h10M7 7h15l-3 6H8M10 20h.5m7 0h.5',
        mall:'M3 9l2-5h14l2 5v3H3zM5 12v9h14v-9M10 21v-5h4v5M8 9l1-5m7 5-1-5',
        cosmetics:'M5 8h8l2 4-2 9H5l-2-9zM7 8V3h4v5m9-5v18m-3-17h3m-3 4h3m-3 4h3m-3 4h3',
        electronics:'M11 17H3V4h15v3M8 17v3m-4 0h8m2-10h7v11h-7z',
        dealer:'M3 17v-6l3-6h12l3 6v6H3zM3 11h18M6 14h2m8 0h2M5 17v3m14-3v3',
        sports:'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 1 1 19 0M12 7l5 4-2 5H9l-2-5zM12 7V3M7 11l-4-2m14 2 4-2M9 16l-2 4m8-4 2 4',
        garden:'M2 11 11 3l8 7M5 9v12h5m5-1q-4 0-4-5 5 0 5 5v2m0-4q0-6 6-6 0 6-6 6',
        store:'M3 21V7h18v14H3zM5 3h14M8 12q1-3 3-1t-3 5h3m5-5-2 3h4m-1-3v5',
        clothes:'M8 3Q12 9 16 3l6 4-3 5-3-2v11H8V10l-3 2-3-5z',
        hotel:'M2 4v17m20 0v-9q0-3-4-3h-6v7M2 16h20M9 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
        atm:'M2 16v-6q2-3 4 0v6m-4-3h4m3-4h5m-2.5 0v7M17 16V9l2.5 3L22 9v7',
        beauty:'M3 11h18M6 11v4a6 6 0 0 0 12 0v-4M9 15h1m4 0h1M5 11q-1-5 5-7l7 7M9 5q12-6 10 6',
        rental:'M4 21v-6l3-4h10l3 4v6m-16-6h16M4 19h16M11 5a3 3 0 1 1-6 0 3 3 0 1 1 6 0m0 0h9m-2 0v2',
        post:'M2 5h20v14H2zM2 5l10 8L22 5',
        wash:'M4 21v-6l3-5h10l3 5v6M4 15h16M4 19h16M6 4 5 6m7-3v3m6-2 1 2',
        dry:'M10 5a2 2 0 1 1 2 2v3L2 16v1h20v-1l-10-6M7 17v4h10v-4',
        pharmacy:'M3 6h18l-2 7 2 7H3l2-7zM17 6l2-4M9 13h6m-3-3v6',
        charge:'M14 2 4 14h7l-1 8 10-12h-7z',
        bank:'M2 9l10-6 10 6zM3 21h18M6 12v6m6-6v6m6-6v6',
        clinic:'M4 3h16v18H4zM8 12h8m-4-4v8',
        laundry:'M4 3h16v18H4zM7 6h1m3 0h1M17 14a5 5 0 1 1-10 0 5 5 0 1 1 10 0M7 14q2-2 5 0t5 0'
    };

    // 0.5° packs, 0.02° cells. A bounded cache keeps WebView memory independent of trip length.
    function repository(read,indexPath='vn/index.json') {
        const cache=new Map();
        let index;
        function load(key) {
            const promise=cache.get(key) || read('vn/'+key+'.json').catch(err=>{cache.delete(key);throw err;});
            cache.delete(key);
            cache.set(key,promise);
            if (cache.size>10) cache.delete(cache.keys().next().value);
            return promise;
        }
        return async (type,point,radius)=>{
            if (!index) index=read(indexPath).then(list=>new Set(list)).catch(err=>{index=null;throw err;});
            const keys=await index;
            const cells=new Map();
            const lat=radius/110000,lon=lat/Math.cos(point[1]*Math.PI/180);
            for (let x=Math.floor((point[0]-lon)*50);x<=Math.floor((point[0]+lon)*50);x++)
                for (let y=Math.floor((point[1]-lat)*50);y<=Math.floor((point[1]+lat)*50);y++) {
                    const key=type+Math.floor(x/25)+'_'+Math.floor(y/25);
                    if (!keys.has(key)) continue;
                    if (!cells.has(key)) cells.set(key,[]);
                    cells.get(key).push(x+','+y);
                }
            const rows=[];
            await Promise.all(Array.from(cells,async ([key,ids])=>{
                const tile=await load(key);
                for (const id of ids) if (tile[id]) rows.push(...tile[id]);
            }));
            return rows;
        };
    }
    async function readTile(path) {
        if(typeof Packs!=='undefined') return Packs.read(path);
        const response=await fetch(path);
        if (!response.ok) throw Error(path);
        return response.json();
    }
    const lookup=repository(readTile);
    const speedLookup=repository(readTile,'vn/speeds.json');
    async function speeds(center,mode,read=speedLookup) {
        const rows=await read('s',center,2000);
        const result=[], seen=new Set();
        for (const [id,t,data] of rows) {
            const key=id+':'+data[0]+','+data[1];
            if (seen.has(key)) continue;
            seen.add(key);
            const line=decode(data);
            if (geo.project(center,line).gap<=1200) result.push(geo.speedRoad(t,line,id,mode));
        }
        return result;
    }
    async function places(center,radius,kind='',read=lookup) {
        const rows=await read('p',center,radius);
        const items=[];
        for (const [keys,x,y,title,addr] of rows) {
            const list=keys.split(',');
            const hinted=kind==='music' && list.includes('musicName');
            if (kind && !list.includes(kind) && !hinted) continue;
            const point=[x/1e6,y/1e6], gap=geo.distance(center,point);
            if (gap>radius) continue;
            const category=kind || list[0];
            const name=title || names[category];
            const address=[hinted?'Gợi ý theo tên · Chưa xác nhận nhạc sống':title?names[category]:'',addr].filter(Boolean).join(' · ');
            items.push({point,gap,name,address,category});
        }
        return items.sort((a,b)=>a.gap-b.gap);
    }
    function decode(data) {
        let x=0,y=0;
        const line=[];
        for (let i=0;i<data.length;i+=2) {
            x+=data[i]; y+=data[i+1];
            line.push([x/1e6,y/1e6]);
        }
        return line;
    }
    function segments(rows,center,radius) {
        const result=[];
        for (const [count,f,b,forward,backward,unmarked,name,data,meta={}] of rows) {
            const line=decode(data);
            if (geo.project(center,line).gap<=radius)
                result.push({count,f,b,forward,backward,unmarked,name,line,meta});
        }
        return result;
    }
    function laneShapes(roads) {
        const features=[];
        roads.forEach(({count,f,b,line,unmarked},id)=>{
            const geometry={type:'LineString',coordinates:line};
            const push=(kind,offset)=>features.push({type:'Feature',geometry,properties:{id,count,kind,offset}});
            push('bed',0);
            if (!unmarked) for (let i=1;i<count;i++) push(i===b && f && f+b===count?'center':'lane',i-count/2);
        });
        return {type:'FeatureCollection',features};
    }
    const turns={left:'←',right:'→',slight_left:'↖',slight_right:'↗',through:'↑',reverse:'↶',
        sharp_left:'↰',sharp_right:'↱',merge_to_left:'↖',merge_to_right:'↗'};
    function arrows(text) {
        return text.split('|').map(lane=>lane.split(';').map(t=>turns[t]).filter(Boolean).join('') || '·');
    }
    function laneInfo(road,point) {
        const {count,f,b,forward,backward,unmarked}=road;
        const info=[count+' làn'];
        if (f && b) info.push(f+' + '+b+' theo hai chiều');
        else if (f || b) info.push(f+b===count?'Một chiều':'Chưa rõ đủ hai chiều');
        if (road.meta?.bridge) info.push('Cầu');
        if (road.meta?.tunnel) info.push('Hầm');
        if (road.meta?.layer) info.push('Tầng '+road.meta.layer);
        if (road.meta?.restricted) info.push('Có điều kiện lưu thông');
        if (unmarked) info.push('Không kẻ vạch');
        const along=geo.project(point,road.line).along;
        const a=geo.at(road.line,along-10),z=geo.at(road.line,along+10);
        const compass=['Bắc','Đông Bắc','Đông','Đông Nam','Nam','Tây Nam','Tây','Tây Bắc'];
        const directions=[];
        for (const [text,start,end] of [[forward,a,z],[backward,z,a]]) {
            if (!text) continue;
            const heading=geo.distance(start,end)>1 ? compass[(Math.round(geo.heading(start,end)/45)+8)%8] : '';
            directions.push({heading,arrows:arrows(text)});
        }
        return {summary:info.join(' · '),directions};
    }
    // Suppress hints at ambiguous parallel roads, junctions or a poor route match.
    function hint(roads,turn,line) {
        if (!turn.at || turn.ambiguous || turn.off || !(turn.gap<=6) || turn.next<8) return null;
        const a=geo.at(line,turn.along-9),b=geo.at(line,turn.along+9);
        const matches=[];
        for (const road of roads) {
            if (!geo.inBounds(turn.at,road.line,11)) continue;
            const pos=geo.project(turn.at,road.line);
            if (pos.gap>10) continue;
            if (pos.gap<=7 && (road.meta?.bridge || road.meta?.tunnel || road.meta?.layer)) return null;
            const before=geo.project(a,road.line),after=geo.project(b,road.line);
            if (before.gap>8 || after.gap>8) continue;
            const start=geo.at(road.line,pos.along-6),end=geo.at(road.line,pos.along+6);
            if (geo.distance(start,end)<5) continue;
            const diff=Math.abs((geo.heading(a,b)-geo.heading(start,end)+540)%360-180);
            if (diff>20 && diff<160) continue;
            if (road.meta?.restricted || pos.gap>4 || before.gap>5 || after.gap>5) return null;
            const reverse=diff>90;
            const count=reverse?road.b:road.f;
            if (!count && (road.f || road.b)) return null;
            const text=road.unmarked?'':reverse?road.backward:road.forward;
            matches.push({count:count || road.count,total:!count,unmarked:!!road.unmarked,arrows:text?arrows(text):[]});
        }
        return matches.length===1?matches[0]:null;
    }
    // Only use complete, directional OSM turn lists on the actual incoming way.
    // Geometry and a second match against the lane tiles are still required.
    function approachArrows(step) {
        if(!step?.turns || !step.modifier) return null;
        const parts=step.turns.split('|');
        if(parts.length<2 || parts.length>8) return null;
        const required=step.modifier==='straight'?'through':step.modifier==='uturn'?'reverse':
            step.modifier.replace(' ','_');
        const lanes=[];
        for(const lane of parts) {
            const moves=lane.split(';');
            if(!moves.every(m=>Object.hasOwnProperty.call(turns,m) && !m.startsWith('merge'))) return null;
            lanes.push({text:moves.map(m=>turns[m]).join(''),valid:moves.includes(required)});
        }
        return lanes.some(l=>l.valid) && lanes.some(l=>!l.valid)?lanes:null;
    }
    function agrees(hint,lanes) {
        if (!hint || !lanes || hint.unmarked || hint.total || hint.count!==lanes.length) return false;
        if (hint.arrows.length!==lanes.length || hint.arrows.includes('·')) return false;
        return hint.arrows.every((text,i)=>
            [...text].sort().join('')===[...lanes[i].text].sort().join(''));
    }
    // Verify the approach itself even when the camera is panned or zoomed out.
    // Keep the current road summary separate from the upcoming turn lanes.
    function confirms(roads,turn,line,lanes,current) {
        if (!lanes || !current || current.total || current.unmarked || current.count!==lanes.length ||
                turn.next<10 || turn.next>180) return false;
        if (current.arrows.length && !agrees(current,lanes)) return false;
        const junction=turn.along+turn.next;
        for (let back=12;back<turn.next;back+=18) {
            const along=junction-back;
            const sample=hint(roads,{...turn,at:geo.at(line,along),along,next:back},line);
            if (!sample || sample.total || sample.unmarked || sample.count!==lanes.length ||
                ((back===12 || sample.arrows.length) && !agrees(sample,lanes))) return false;
        }
        return turn.next>12 || agrees(current,lanes);
    }
    return {sections,names,icons,colors,hint,approachArrows,agrees,confirms,speeds,decode,repository,lookup,places,segments,laneShapes,laneInfo,arrows};
})();
if (typeof module!=='undefined') module.exports=Vietnam;
