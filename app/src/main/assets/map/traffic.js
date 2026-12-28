'use strict';

// Local OSM survey points. Signals are locations, never a live phase indication.
const Traffic=(()=>{
    const groups=[
        ['camera','Camera giao thông','Đo tốc độ và giám sát giao thông'],
        ['signal','Đèn tín hiệu','Giao lộ và điểm sang đường có đèn'],
        ['sign','Biển báo','Biển dừng, nhường đường và các biển khác'],
        ['speed','Giới hạn tốc độ','Biển tốc độ và thông tin trên đoạn đường'],
        ['safety','Điểm cần chú ý','Gờ giảm tốc, đường sắt và trạm thu phí'],
        ['crossing','Lối qua đường','Vạch sang đường cho người đi bộ'],
        ['service','Tiện ích dọc đường','Trạm xăng, sạc điện, bãi xe và trạm buýt']
    ];
    // Group, minimum zoom, priority, display name.
    const kinds={
        speedcam:['camera',12,0,'Camera tốc độ'],
        camera:['camera',12,0,'Camera giao thông'],
        redcam:['camera',12,0,'Camera giám sát tín hiệu'],
        signal:['signal',13,3,'Đèn tín hiệu giao thông'],
        stop:['sign',14,1,'Biển dừng lại'],
        yield:['sign',14,1,'Biển nhường đường'],
        sign:['sign',14,4,'Biển báo giao thông'],
        limit:['speed',14,1,'Biển giới hạn tốc độ'],
        road:['speed',15,5,'Tốc độ trên đoạn đường'],
        school:['safety',15,4,'Khu vực trường học'],
        danger:['safety',14,2,'Đoạn đường cần chú ý'],
        rail:['safety',14,2,'Giao cắt đường sắt'],
        toll:['safety',13,2,'Trạm thu phí'],
        bump:['safety',15,6,'Gờ giảm tốc'],
        crossing:['crossing',16,9,'Lối sang đường'],
        bus:['service',16,8,'Trạm xe buýt'],
        parking:['service',15,7,'Bãi đỗ xe'],
        fuel:['service',15,7,'Trạm xăng'],
        charging_station:['service',15,7,'Trạm sạc điện']
    };
    const coord=p=>Math.floor(p*20);
    const defaults=Object.fromEntries(groups.map(([key])=>[key,true]));
    const keyFor=(kind,value)=>kind==='limit' || kind==='road'?kind+value:kind;
    function describe(kind,value) {
        const name=kinds[kind][3];
        if (kind==='road' || kind==='limit') return [name+' · '+value+' km/h',kind==='road'?
            'Mốc minh họa trên đoạn đường, không xác định vị trí cắm biển.':'Vị trí biển theo dữ liệu bản đồ.'];
        if (kind==='signal') return [name,'Biểu tượng chỉ vị trí đèn. Chưa có dữ liệu pha đèn theo thời gian thực.'];
        if (kind==='camera') return [name,'Chưa có thông tin về chức năng xử phạt.'];
        if (kind==='speedcam') return [name,value?'Thông tin tham khảo · '+value+' km/h':'Chưa rõ giới hạn tốc độ.'];
        if (kind==='danger') return [{curve:'Khúc cua',curves:'Nhiều khúc cua',hairpin:'Cua gấp',dangerous_turn:'Khúc cua nguy hiểm',narrow_road:'Đường hẹp',steep_descent:'Dốc xuống'}[value] || name,'Theo dữ liệu OpenStreetMap'];
        if (kind==='school') return [name,(value?value+' · ':'')+'Điểm đại diện, có thể cách cổng trường.'];
        if (kind==='bump') return [value==='rumble_strip'?'Vạch giảm tốc':name,''];
        return [name,value || ''];
    }

    function around(data,center,zoom,options,radius=Math.min(3800,Math.max(300,2400*2**(14-zoom)))) {
        const [lon,lat]=center, scale=Math.cos(lat*Math.PI/180);
        const result=[];
        for (let x=coord(lon)-1;x<=coord(lon)+1;x++) for (let y=coord(lat)-1;y<=coord(lat)+1;y++) {
            for (const [kind,a,b,value,direction] of data[x+','+y] || []) {
                const [group,min,rank]=kinds[kind];
                if (!options[group] || zoom<min) continue;
                const point=[a/1e6,b/1e6];
                const distance=111320*Math.hypot((point[0]-lon)*scale,point[1]-lat);
                if (distance<=radius) result.push({point,kind,value,rank,distance,direction});
            }
        }
        return result.sort((a,b)=>a.rank-b.rank || a.distance-b.distance);
    }
    function nearest(data,center,options) {
        const counts={};
        return around(data,center,20,options,3800).sort((a,b)=>a.distance-b.distance).filter(item=>{
            const group=kinds[item.kind][0];
            counts[group]=(counts[group] || 0)+1;
            return counts[group]<=3;
        });
    }
    function visible(items,project,width,height,blocked=[]) {
        const drawn=[];
        for (const item of items) {
            const {x,y}=project(item.point);
            if (!(x>=13 && x<=width-13 && y>=12 && y<=height-18)) continue;
            if (blocked.some(r=>x>r.left-20 && x<r.right+20 && y>r.top-20 && y<r.bottom+20)) continue;
            if (drawn.some(p=>Math.hypot(x-p.x,y-p.y)<(p.kind===item.kind?52:36))) continue;
            drawn.push({...item,x,y});
            if (drawn.length>=36) break;
        }
        return drawn;
    }
    function icon(kind,value) {
        const c=document.createElement('canvas');
        c.width=c.height=72;
        const g=c.getContext('2d');
        g.scale(2,2); g.lineCap='round'; g.lineJoin='round';
        const path=(d,fill,line,w=2)=>{
            const a=new Path2D(d);
            if (fill) { g.fillStyle=fill; g.fill(a); }
            if (line) { g.strokeStyle=line; g.lineWidth=w; g.stroke(a); }
        };
        function circle(x,y,r,fill) {
            g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=fill;g.fill();
        }
        const label=(t,size,y,color)=>{
            g.font='bold '+size+'px sans-serif'; g.fillStyle=color; g.textAlign='center';
            g.fillText(t,18,y);
        };
        const white='#fff',ink='#132636',red='#cc2939',blue='#1265b2';
        g.shadowBlur=4; g.shadowOffsetY=2; g.shadowColor='#082a4388';
        if (kind==='signal') {
            path('M14 2H22Q27 2 27 7V29Q27 34 22 34H14Q9 34 9 29V7Q9 2 14 2Z',ink,white,1.8);
            g.shadowColor='transparent';
            ['#ff5b50','#ffd04d','#22da94'].forEach((color,i)=>circle(18,9.5+i*8.5,3.25,color));
        } else if (kind==='stop') {
            path('M12 3H24L33 12V24L24 33H12L3 24V12Z',red,white);
            g.shadowColor='transparent';label('STOP',10,21.5,white);
        } else if (kind==='yield') {
            path('M3 6H33L18 32Z',white,red,3);
        } else if (kind==='sign' || kind==='school' || kind==='danger' || kind==='bump' || kind==='rail') {
            path('M18 3L34 31H2Z','#ffda57',red,2.3);g.shadowColor='transparent';
            if (kind==='bump') path('M9 25H12Q18 14 24 25H27',null,ink,2.8);
            else if (kind==='rail') path('M13 17L23 26M23 17L13 26',null,ink,3);
            else if(kind==='school') {
                circle(16,15,2.2,ink);circle(22,18,1.8,ink);
                path('M10 21L15 18L20 21L23 20L26 23M15 18L15 23L10 27M15 23L18 27M22 21L21 26M22 23L25 27',null,ink,1.9);
            } else label('!',18,27,ink);
        } else {
            circle(18,18,16,white);g.shadowColor='transparent';
            if (kind==='limit' || kind==='road') {
                circle(18,18,14.5,kind==='road'?'#435977':red);circle(18,18,11.5,white);
                label(String(value),value>=100?11:15,23,ink);
            } else if (kinds[kind][0]==='camera') {
                circle(18,18,14,kind==='camera'?'#6445ad':red);
                path('M8 13H13L15 10H21L23 13H28V25H8Z',white);
                circle(18,19,4.7,ink);circle(19.4,17.6,1.4,white);
            } else {
                circle(18,18,14,kind==='charging_station'?'#057c52':blue);
                if (kind==='parking') label('P',19,25,white);
                if (kind==='toll') label('₫',19,24,white);
                if (kind==='charging_station') path('M20 6L10 20H17L15 30L26 15H19Z',white);
                if (kind==='fuel') {
                    path('M10 26V10H20V26M8 26H22M20 17H23V23Q26 26 26 22V14L23 11',null,white);
                    path('M12 12H18V16H12Z',white);
                }
                if (kind==='bus') {
                    path('M11 9H25V24H11ZM13 24V27M23 24V27',null,white);
                    path('M12 17H24',null,white);circle(14,20.5,1,white);circle(22,20.5,1,white);
                }
                if (kind==='crossing') {
                    circle(19,10,2.2,white);
                    path('M12 18L17 14L22 17H25M18 14L16 20L21 25M16 20L11 25M9 27H27',null,white);
                }
            }
        }
        return g.getImageData(0,0,72,72);
    }
    function controller(map,button) {
        let reserved=[],data=null,loading=false,enabled=false,timer;
        const options={...defaults};
        try {
            const saved=JSON.parse(localStorage.getItem('roadLayers') || '{}');
            for (const k in options) if (typeof saved[k]==='boolean') options[k]=saved[k];
        } catch (_) {}
        function set(on) {
            enabled=on;
            button.hidden=!on;
            clearTimeout(timer);
            if (!on) {
                reserved=[];
                if (map.getStyle() && map.getLayer('traffic-points')) map.setLayoutProperty('traffic-points','visibility','none');
                return;
            }
            refresh();
        }
        function refresh() {
            if (!enabled || !map.getStyle()) return;
            if (!data) {
                if (loading) return;
                loading=true;
                Packs.read('traffic.json').then(d=>{data=d;refresh();})
                    .catch(()=>window.mapNotice('Không thể đọc dữ liệu giao thông trên máy.'))
                    .finally(()=>loading=false);
                return;
            }
            const center=map.getCenter().toArray(),view=map.getContainer();
            const bounds=view.getBoundingClientRect();
            const blocked=Array.from(document.querySelectorAll(
                'header,#modes,#traffic,#scene,#categoryFilter,aside,#pin i,.maplibregl-ctrl-top-left button,.maplibregl-ctrl-attrib'))
                .map(el=>el.getBoundingClientRect()).filter(r=>r.width && r.height)
                .map(r=>({left:r.left-bounds.left,right:r.right-bounds.left,top:r.top-bounds.top,bottom:r.bottom-bounds.top}));
            const items=visible(around(data,center,map.getZoom(),options),p=>map.project(p),view.clientWidth,view.clientHeight,blocked);
            reserved=items;
            const features=items.map(({point,kind,value,rank})=>{
                const image='road-'+keyFor(kind,value);
                if (!map.hasImage(image)) map.addImage(image,icon(kind,value),{pixelRatio:2});
                return {type:'Feature',geometry:{type:'Point',coordinates:point},properties:{image,kind,value,rank}};
            });
            const collection={type:'FeatureCollection',features};
            if (!map.getSource('traffic')) {
                map.addSource('traffic',{type:'geojson',data:collection});
                map.addLayer({id:'traffic-points',type:'symbol',source:'traffic',
                    layout:{'icon-image':['get','image'],'icon-size':0.84,
                        'icon-pitch-alignment':'viewport','icon-rotation-alignment':'viewport',
                        'symbol-sort-key':['get','rank'],'icon-allow-overlap':true,'icon-ignore-placement':true}});
            } else {
                map.getSource('traffic').setData(collection);
                map.setLayoutProperty('traffic-points','visibility','visible');
            }
        }
        map.on('moveend',()=>{clearTimeout(timer);if(enabled) timer=setTimeout(refresh,100);});
        function pick(point) {
            if (!enabled || !map.getLayer('traffic-points')) return null;
            const hit=map.queryRenderedFeatures(point,{layers:['traffic-points']})[0];
            if (!hit) return null;
            return {point:hit.geometry.coordinates,kind:hit.properties.kind,value:hit.properties.value};
        }
        function toggle(key) {
            options[key]=!options[key];
            try { localStorage.setItem('roadLayers',JSON.stringify(options)); } catch (_) {}
            refresh();
        }
        return {set,pick,options,toggle,reserved:()=>reserved,nearby:()=>data?nearest(data,map.getCenter().toArray(),options):[]};
    }
    return {groups,kinds,defaults,controller,describe,around,visible,nearest,icon};
})();
if (typeof module!=='undefined') module.exports=Traffic;
