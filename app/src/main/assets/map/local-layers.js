'use strict';

// Markers are shared between MapLibre and the WebGL-free OpenLayers fallback.
function localLayers(map,flat,traffic,preferences) {
    const view=flat?map.getView():null;
    const project=flat?p=>map.getPixelFromCoordinate(ol.proj.fromLonLat(p)):p=>{const {x,y}=map.project(p); return [x,y];};
    const center=()=>flat?ol.proj.toLonLat(view.getCenter()):map.getCenter().toArray();
    const box=document.getElementById('map');
    let ready=flat, filter='', sequence=0, timer, markers=[], roads=[], roadCenter;
    let roadSource;
    if (flat) {
        roadSource=new ol.source.Vector();
        map.addLayer(new ol.layer.Vector({source:roadSource,zIndex:5,
            style:f=>new ol.style.Style({stroke:new ol.style.Stroke({color:'#688199ba',
                width:Math.max(1,2**(view.getZoom()-17)*2.8*f.get('count'))})})}));
    }
    function clear() {
        for (const remove of markers) remove();
        markers=[];
    }
    function marker(item) {
        const element=window.poiButton(item);
        if (flat) {
            const dot=new ol.Overlay({element,positioning:'center-center',stopEvent:true});
            dot.setPosition(ol.proj.fromLonLat(item.point));
            map.addOverlay(dot);
            markers.push(()=>map.removeOverlay(dot));
        } else {
            const dot=new maplibregl.Marker({element,anchor:'center',subpixelPositioning:true})
                .setLngLat(item.point).addTo(map);
            markers.push(()=>dot.remove());
        }
    }
    function display(items,zoom) {
        clear();
        const rect=box.getBoundingClientRect();
        const ui=[...document.querySelectorAll('header,#modes,#traffic,#scene,aside,#pin i,.maplibregl-ctrl-top-left button,.road-dot,#categoryFilter,.maplibregl-ctrl-attrib,.ol-attribution')]
            .map(el=>el.getBoundingClientRect()).filter(r=>r.width && r.height);
        const used=(traffic?.reserved() || []).map(p=>[p.x,p.y]);
        const spacing=filter?33:zoom<16?68:44;
        for (const item of items) {
            const [x,y]=project(item.point);
            if (!(x>=14 && y>=14 && x<rect.width-14 && y<rect.height-27)) continue;
            if (ui.some(r=>x+rect.left>r.left-15 && x+rect.left<r.right+15 &&
                    y+rect.top>r.top-15 && y+rect.top<r.bottom+15)) continue;
            if (used.some(([a,b])=>Math.hypot(a-x,b-y)<spacing)) continue;
            used.push([x,y]);
            marker(item);
            if (markers.length>=24) break;
        }
    }
    // Each offset is in lane units. Width is schematic and scales with map zoom.
    function paint(segments) {
        roads=segments;
        if (flat) {
            roadSource.clear();
            for (const {line,count} of roads) roadSource.addFeature(new ol.Feature({
                geometry:new ol.geom.LineString(line.map(p=>ol.proj.fromLonLat(p))),count}));
            return;
        }
        if (!ready) return;
        const data=Vietnam.laneShapes(roads);
        const source=map.getSource('vn-lanes');
        if (source) { source.setData(data); return; }
        if (!roads.length) return;
        map.addSource('vn-lanes',{type:'geojson',data, tolerance:.1,maxzoom:19});
        const night=darkBase(currentStyle);
        const scaled=key=>['interpolate',['exponential',2],['zoom'],16,['*',2.8,['get',key]],20,['*',44.8,['get',key]]];
        // Water labels can precede the streets on the dark style. Relief inserts
        // this anchor above the streets and below buildings and street labels.
        const before='building-shadow';
        function layer(kind,paint) {
            map.addLayer({id:'vn-'+kind,type:'line',source:'vn-lanes',minzoom:16,
                filter:['==',['get','kind'],kind],layout:{'line-join':'round'},paint},before);
        }
        layer('bed',{'line-color':night?'#364c5b':'#a6b6bf','line-opacity':.89,'line-width':scaled('count')});
        const line={'line-color':night?'#c5d6dd':'#ffffff','line-width':['interpolate',['linear'],['zoom'],16,.7,20,2.2],
            'line-offset':scaled('offset')};
        layer('lane',{...line,'line-dasharray':[4,3]});
        layer('center',{...line,'line-color':'#ffc55d'});
    }
    function update(enabled=ready) {
        ready=enabled;
        const id=++sequence;
        clearTimeout(timer);
        const screen=document.getElementById('viewport');
        const live=screen.classList.contains('live') || screen.classList.contains('routing');
        const zoom=flat?view.getZoom()-1:map.getZoom();
        const show=ready && !live && (filter || preferences.places) && zoom>=(filter?12:14.5);
        const lanes=ready && preferences.lanes && zoom>=16;
        if (!show) clear();
        if (!lanes) {
            roadCenter=null;
            if (roads.length) paint([]);
        }
        if (!show && !lanes) return;
        timer=setTimeout(()=>{
            const p=center();
            if (show) Vietnam.places(p,Math.min(9000,Math.max(600,2200*2**(15-zoom))),filter)
                .then(items=>{ if (id===sequence) display(items,zoom); })
                .catch(err=>{ if (id===sequence) clear(); console.error('POI layer',err.message); });
            if (lanes && (!roadCenter || Roads.distance(p,roadCenter)>290 || (!flat && !map.getSource('vn-lanes')))) {
                Vietnam.lookup('r',p,2300).then(rows=>{
                    if (id!==sequence) return;
                    roadCenter=p;
                    paint(Vietnam.segments(rows,p,1100));
                }).catch(err=>{roadCenter=null;console.error('Lane layer',err.message);});
            }
        },135);
    }
    function pick(point) {
        if (!preferences.lanes || !roads.length) return;
        let min=Infinity,best;
        for (const road of roads) {
            const {gap}=Roads.project(point,road.line);
            if (gap<min && gap<=road.count*1.6+1.5) {
                best=road;
                min=gap;
            }
        }
        if (best) {
            const lanes=Vietnam.laneInfo(best,point);
            return {point,name:best.name || 'Đoạn đường',address:lanes.summary,lanes};
        }
    }
    map.on('moveend',()=>update());
    new MutationObserver(()=>update()).observe(document.getElementById('viewport'),{attributes:true,attributeFilter:['class']});
    return {center,update,pick,lanesEnabled:()=>preferences.lanes,hint:(turn,line)=>Vietnam.hint(roads,turn,line),filter:kind=>{filter=kind;update();},getFilter:()=>filter};
}
