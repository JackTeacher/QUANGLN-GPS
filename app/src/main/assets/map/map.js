'use strict';

const pin = document.querySelector('#pin');
const message = document.querySelector('#message');
const retry = message.querySelector('button');
const flat = document.querySelector('#flat');
const towerData=fetch('towers.json').then(res=>res.json()).then(rows=>rows.map(Relief.tower)).catch(()=>[]);
const modes = document.querySelectorAll('[data-view]');
const mercatorLimit = 85.05112878;
const styleRoot = 'https://tiles.openfreemap.org/styles/';
const osm = '<a href="https://www.openstreetmap.org/copyright">© OpenStreetMap</a>';
const rasters = {
    osm: {url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png', maxzoom: 19, attribution: osm},
    topo: {url: 'https://tile.opentopomap.org/{z}/{x}/{y}.png', maxzoom: 17,
        attribution: osm + ', SRTM · <a href="https://opentopomap.org/about">© OpenTopoMap (CC BY-SA)</a>'},
    satellite: {url: 'https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/{z}/{y}/{x}.jpg',
        maxzoom: 14, attribution: '<a href="https://cloudless.eox.at/">Sentinel-2 cloudless 2016 by EOX IT Services GmbH</a> ' +
            '(Contains modified Copernicus Sentinel data 2016) · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>'}
};
let currentStyle;
const darkBase=name=>name==='dark' || document.documentElement.classList.contains('night');

function showMessage(text, canRetry) {
    message.hidden = !text;
    message.querySelector('span').textContent = text;
    retry.hidden = !canRetry;
}
retry.onclick = () => window.useBaseMap(currentStyle);

// Keep local streets legible against buildings at night without recolouring imagery.
const nightPaint={
    background:'#101d24', water:'#133749', waterway:'#1e5065',
    landuse_residential:'#17252d', landcover_wood:'#143431', landuse_park:'#183c36',
    building:'#263941', highway_path:'#3c5058', highway_minor:'#485e68',
    highway_major_casing:'#68808a', highway_major_inner:'#435b69', highway_major_subtle:'#475d68',
    highway_motorway_casing:'#957c58', highway_motorway_inner:'#7f694d', highway_motorway_subtle:'#756448'
};
const localName = ['coalesce', ['get', 'name:vi'], ['get', 'name_vi'], ['get', 'name'], ['get', 'name_en'], ''];

async function baseStyle(name) {
    const tiles = rasters[name];
    if (!tiles) {
        const response = await fetch(styleRoot + name);
        if (!response.ok) throw new Error('Style ' + response.status);
        const style = await response.json();
        style.layers = style.layers.filter(layer => layer.type !== 'fill-extrusion');
        for (const layer of style.layers) {
            if (name==='dark' && Object.prototype.hasOwnProperty.call(nightPaint,layer.id)) {
                layer.paint={...layer.paint,[layer.type+'-color']:nightPaint[layer.id]};
            }
            if (layer.type !== 'symbol' || !layer.layout || !layer.layout['text-field']) continue;
            if (JSON.stringify(layer.layout['text-field']).includes('"name"')) {
                layer.layout['text-field'] = localName;
            }
            // At street level city names would cover the pin and local roads.
            if (layer['source-layer'] === 'place' && layer.id.includes('city')) {
                layer.maxzoom = Math.min(layer.maxzoom || 24, 14);
            }
            if (name === 'dark') {
                layer.paint = {...layer.paint, 'text-color': '#e2edf2', 'text-halo-color': '#101a24'};
                if (layer['source-layer'] === 'transportation_name') {
                    layer.layout['text-transform'] = 'none';
                    layer.layout['text-size'] = 12;
                }
            }
        }
        return style;
    }
    const style = {version: 8, sources: {
        base: {type: 'raster', tiles: [tiles.url], maxzoom: tiles.maxzoom, tileSize: 256,
            attribution: tiles.attribution},
        openmaptiles: {type: 'vector', url: 'https://tiles.openfreemap.org/planet'}
    }, layers: [{id: 'tiles', type: 'raster', source: 'base'}]};
    if (darkBase(name)) {
        style.layers[0].paint={'raster-brightness-max':name==='satellite'?0.55:0.31,
            'raster-saturation':-0.3,'raster-contrast':0.05};
    }
    if (name === 'satellite') {
        style.glyphs = 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf';
        style.layers.push({
            id: 'roads', type: 'line', source: 'openmaptiles', 'source-layer': 'transportation', minzoom: 10,
            filter: ['match', ['get', 'class'], ['motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'minor'], true, false],
            paint: {'line-color': '#ffefb6', 'line-width': 1.5, 'line-opacity': 0.55}
        }, {
            id: 'road-names', type: 'symbol', source: 'openmaptiles', 'source-layer': 'transportation_name',
            minzoom: 12, layout: {'symbol-placement': 'line', 'text-field': localName,
                'text-size': 12, 'text-font': ['Noto Sans Regular'], 'text-pitch-alignment': 'viewport'},
            paint: {'text-color': '#ffffff', 'text-halo-color': '#263531', 'text-halo-width': 1.3}
        });
    }
    return style;
}

window.startMap = function (lat, lon, centerLat, centerLon, zoom, style, mode) {
    if (!Relief.views[mode]) mode=2;
    let map;
    try {
        if(Packs.offline) throw Error('Offline vector base');
        // Android and OpenLayers use 256 px tiles. MapLibre's camera uses 512 px.
        map = new maplibregl.Map({container: 'map', center: [centerLon, centerLat], zoom: zoom - 1,
            minZoom: 1, maxZoom: 20, attributionControl: false, renderWorldCopies: false,
            pixelRatio: Math.min(2, window.devicePixelRatio),
            locale: {'NavigationControl.ZoomIn': 'Phóng to', 'NavigationControl.ZoomOut': 'Thu nhỏ',
                'NavigationControl.ResetBearing': 'Hướng Bắc'}});
    } catch (error) {
        document.querySelector('#map').replaceChildren();
        document.querySelector('#detail').hidden=true;
        for (const b of modes) if (b!==flat) {
            b.setAttribute('aria-disabled','true');
            b.onclick=()=>showMessage(Packs.offline?'Chế độ ngoại tuyến dùng bản đồ 2D.':b.textContent+' cần WebGL 2. Hãy cập nhật Android System WebView.',false);
        }
        flat.onclick = () => showMessage('', false);
        startFlatMap(lat, lon, centerLat, centerLon, zoom, style);
        return;
    }
    map.addControl(new maplibregl.NavigationControl({showZoom:false, visualizePitch:true}), 'top-left');
    map.addControl(new maplibregl.AttributionControl({compact: false}));
    const marker = new maplibregl.Marker({element: pin, anchor: 'bottom', draggable: true,
        pitchAlignment: 'viewport', rotationAlignment: 'viewport', subpixelPositioning: true})
        .setLngLat([lon, lat]).addTo(map);
    const traffic=Traffic.controller(map,document.querySelector('#traffic'));
    let dragging = false;
    function pick(point) {
        const p = point.wrap();
        if (Math.abs(p.lat) > mercatorLimit) return;
        window.mapPicked([p.lng, p.lat]);
    }
    marker.on('dragstart', () => dragging = true);
    marker.on('dragend', () => {
        dragging = false;
        pick(marker.getLngLat());
    });
    map.on('click', event => {
        if (dragging || event.originalEvent.target.closest('.poiMark') || pin.contains(event.originalEvent.target)) return;
        if (styleReady && !routeLine.length) {
            const road=traffic.pick(event.point);
            if (road) { window.showTrafficPoint(road); return; }
            const features=map.queryRenderedFeatures(event.point,{layers:[...groups.places,...groups.numbers]});
            const item=Relief.picked(features.find(f=>f.geometry.type==='Point'));
            if (item) { window.mapPicked(item.point,item); return; }
            const lane=local.pick(event.lngLat.toArray());
            if (lane) { window.mapPicked(lane.point,lane); window.laneDetails(lane); return; }
        }
        pick(event.lngLat);
    });
    map.on('moveend', () => {
        const center = map.getCenter().wrap();
        PointPicker.camera(center.lat, center.lng, map.getZoom() + 1);
    });
    window.centerOn = (y, x, level) => {
        marker.setLngLat([x, y]);
        map.jumpTo({center: [x, y], zoom: level === undefined ? map.getZoom() : level - 1});
    };
    window.trackPoint = (y, x) => {
        stopOrbit();
        if (dragging) return;
        marker.setLngLat([x, y]);
        const p = map.project([x, y]);
        const canvas = map.getContainer();
        if (!map.isMoving() && (p.x < 18 || p.x > canvas.clientWidth - 18 ||
                p.y < 48 || p.y > canvas.clientHeight - 22)) map.setCenter([x, y]);
    };

    let routeLine = [], badges = [], me, styleReady = false;
    function drawRoute() {
        if (!styleReady) return;
        const data = {type:'FeatureCollection', features:routeLine.length ? [
            {type:'Feature', properties:{}, geometry:{type:'LineString', coordinates:routeLine}}
        ] : []};
        const source = map.getSource('trip');
        if (source) { source.setData(data); return; }
        if (!routeLine.length) return;
        map.addSource('trip', {type:'geojson', data});
        const colors=darkBase(currentStyle) ? ['#062848','#68cdff'] : ['#ffffff','#2268ec'];
        for (const [id, color, width] of [['edge',colors[0],9],['line',colors[1],5.5]]) {
            map.addLayer({id:'trip-' + id, type:'line', source:'trip',
                layout:{'line-cap':'round','line-join':'round'}, paint:{'line-color':color,'line-width':width}});
        }
    }
    function badge(item) {
        return new maplibregl.Marker({element:window.roadBadge(item), anchor:'center', subpixelPositioning:true})
            .setLngLat(item.point).addTo(map);
    }
    map.on('dragstart',()=>window.pauseFollow && window.pauseFollow());
    window.atlas = {
        traffic,
        follow(p,first,speed=0) {
            map.easeTo({center:p,zoom:speed>=65?16:speed>=35?16.7:17.25,offset:[0,Math.min(55,map.getContainer().clientHeight*.11)],
                duration:first?0:800,easing:t=>t});
        },
        junction(r) {
            const step=r.steps.find(s=>s.along>12 && s.kind!=='arrive' && s.kind!=='depart');
            if(!step) return window.mapNotice('Chưa có giao lộ trên tuyến.');
            setView(4,false);
            const approach=Roads.at(r.line,step.along-18);
            map.easeTo({center:step.point,bearing:Roads.heading(approach,step.point),pitch:52,zoom:17.75,duration:700});
            window.mapNotice('Xem trước · '+step.title);
        },
        bearing:()=>map.getBearing(),
        pin:p => marker.setLngLat(p),
        places() {
            if (!styleReady || !map.getSource('openmaptiles')) return [];
            const items=[];
            for (const f of map.querySourceFeatures('openmaptiles',{sourceLayer:'poi'})) {
                const name=f.properties['name:vi'] || f.properties.name;
                if (name && f.geometry.type==='Point') items.push({point:f.geometry.coordinates,name,address:''});
            }
            return items;
        },
        streetLookup() {
            if (!styleReady || !map.getSource('openmaptiles') || map.getZoom()<12) return ()=>'';
            const streets=[], cache=new Map();
            for (const f of map.querySourceFeatures('openmaptiles',{sourceLayer:'transportation_name'})) {
                const name=f.properties['name:vi'] || f.properties.name;
                if (!name || f.properties.class==='rail') continue;
                const geometry=f.geometry;
                if (geometry.type==='LineString') streets.push({name,line:geometry.coordinates});
                if (geometry.type==='MultiLineString') {
                    for (const line of geometry.coordinates) streets.push({name,line});
                }
            }
            return point=>{
                const key=point.join(',');
                if (!cache.has(key)) {
                    let label='', best=120;
                    for (const street of streets) {
                        const gap=Roads.project(point,street.line).gap;
                        if (gap<best) { best=gap; label='Gần '+street.name; }
                    }
                    cache.set(key,label);
                }
                return cache.get(key);
            };
        },
        focus(p,level) {
            stopOrbit();
            const view={center:p};
            if (level && mode>=4 && !routeLine.length) {
                if (overview) view.pitch=Relief.views[mode].pitch;
                setOverview(false);
                level=frame(p,mode===5?17.4:16.6);
            }
            map.jumpTo({...view,zoom:level || map.getZoom()});
        },
        user(p) {
            if (me && !p) { me.remove(); me = null; }
            if (p) { if (me) me.setLngLat(p); else me = badge({point:p, type:'here'}); }
        },
        badges(items) { badges.forEach(m => m.remove()); badges = items.map(badge); },
        route(line, fit) {
            const changed=!!line.length!==!!routeLine.length;
            routeLine = line;
            if (changed) {
                stopOrbit();
                if (line.length && document.body.classList.contains('immersive')) fullscreen(false);
                updateLayers();
                if (mode>=4) map.jumpTo({pitch:line.length?40:Relief.views[mode].pitch});
            }
            drawRoute();
            if (line.length && fit) {
                const bounds = new maplibregl.LngLatBounds();
                line.forEach(p => bounds.extend(p));
                map.fitBounds(bounds, {duration:0, maxZoom:16, padding:{
                    left:48, right:62, top:Math.min(152,map.getContainer().clientHeight * .38), bottom:60}});
            }
        }
    };
    let lowPower=false,adaptive=true,reduced=false;
    const slow=Relief.frameBudget();
    function quality() {
        const ratio=Math.min(window.devicePixelRatio,lowPower?1:reduced?1.25:2);
        if (map.setPixelRatio && map.getPixelRatio()!==ratio) map.setPixelRatio(ratio);
        orbit.hidden=mode!==5 || lowPower || reduced;
        if(lowPower || reduced) stopOrbit();
        updateLayers();
    }
    window.atlas.power=(enabled,auto=true)=>{
        lowPower=!!enabled;adaptive=auto;
        reduced=false;
        slow(0,false);
        quality();
    };
    map.on('render',()=>{
        const sample=adaptive && !lowPower && !reduced && styleReady && mode>=4 &&
            !routeLine.length && !document.hidden && map.isMoving();
        if(slow(performance.now(),sample)) {
            reduced=true;
            requestAnimationFrame(()=>{
                if(!reduced) return;
                quality();
                window.mapNotice?.('Đã giảm chi tiết để bản đồ mượt hơn.',3000);
            });
        }
    });
    let groups, terrainFailed=false, overview=false, orbiting=false;
    let towers=[];
    function frame(point, zoom) {
        return mode>=4 && options.buildings && !routeLine.length ?
            Relief.frame(point,zoom,map.getContainer().clientHeight,towers) : zoom;
    }
    const expand=document.querySelector('#expand');
    function fullscreen(on) {
        document.body.classList.toggle('immersive',on);
        window.fullscreenLabel(on);
        map.resize();
    }
    expand.onclick=()=>fullscreen(!document.body.classList.contains('immersive'));
    const scene=document.querySelector('#scene'), angle=document.querySelector('#angle');
    const orbit=document.querySelector('#orbit');
    const options={...Relief.defaults,lanes:true};
    const local=localLayers(map,false,traffic,options);
    window.atlas.local=local;
    try {
        const saved=JSON.parse(localStorage.getItem('mapDetail') || '{}');
        for (const key in options) if (typeof saved[key]==='boolean') options[key]=saved[key];
    } catch (_) { /* Use the default layers when storage is unavailable. */ }
    window.atlas.detail=options;
    window.atlas.toggleDetail=key=>{
        options[key]=!options[key];
        try { localStorage.setItem('mapDetail',JSON.stringify(options)); } catch (_) {}
        updateLayers();
    };
    function refreshTraffic() {
        const viewport=document.querySelector('#viewport');
        traffic.set(styleReady && mode>=4 && !routeLine.length &&
            !viewport.classList.contains('live') && !viewport.classList.contains('routing'));
    }
    new MutationObserver(refreshTraffic).observe(document.querySelector('#viewport'),{attributes:true,attributeFilter:['class']});
    function updateLayers() {
        if (!styleReady) return;
        const terrain=!lowPower && !reduced && !terrainFailed && !routeLine.length && (mode>=4 || (mode===3 && currentStyle==='topo'));
        const visible=Relief.visibility(reduced?3:mode,lowPower?{...options,buildings:false}:options,routeLine.length>0,terrain);
        for (const [key,ids] of Object.entries(groups)) for (const id of ids) {
            const visibility=visible[key]?'visible':'none';
            if (map.getLayoutProperty(id,'visibility')!==visibility) map.setLayoutProperty(id,'visibility',visibility);
        }
        const dark=darkBase(currentStyle), enhanced=!lowPower && !reduced && mode>=4 && !routeLine.length;
        const hour=new Date().getHours(), daylight=Math.max(0,Math.sin((hour-6)*Math.PI/12));
        map.setLight({anchor:'map',position:[1.3,90+Math.max(0,Math.min(12,hour-6))*15,78-45*daylight],
            color:dark || !daylight?'#cee4ff':daylight<.48?'#ffd69b':'#fff3dc',intensity:enhanced ? .30+.23*daylight:.36});
        map.setSky(enhanced?Relief.sky(dark):null);
        if (!!map.getTerrain()!==terrain) map.setTerrain(terrain?{source:'elevation',exaggeration:1.25}:null);
        refreshTraffic();
        local.update(true);
    }
    function stopOrbit() {
        if (!orbiting) return;
        orbiting=false;
        orbit.setAttribute('aria-pressed','false');
        orbit.lastElementChild.textContent='Xoay 360°';
        map.stop();
    }
    function spin(quarters) {
        if (!orbiting) return;
        if (!quarters) { stopOrbit(); return; }
        map.once('moveend',()=>spin(quarters-1));
        map.easeTo({center:marker.getLngLat(),bearing:map.getBearing()+90,
            pitch:overview?55:70,duration:5500,easing:t=>t});
    }
    orbit.onclick=()=>{
        if (orbiting) { stopOrbit(); return; }
        map.stop();
        orbiting=true;
        orbit.setAttribute('aria-pressed','true');
        orbit.lastElementChild.textContent='Dừng xoay';
        map.once('moveend',()=>spin(4));
        const target=marker.getLngLat();
        map.easeTo({center:target,zoom:frame(target.toArray(),map.getZoom()),duration:500});
    };
    function setOverview(value) {
        overview=value;
        angle.lastElementChild.textContent=value?'Cận cảnh':'Toàn cảnh';
    }
    angle.onclick=()=>{
        stopOrbit();
        setOverview(!overview);
        const target=marker.getLngLat(), view=Relief.camera(mode,map.getZoom(),overview);
        view.zoom=frame(target.toArray(),view.zoom);
        map.easeTo({center:target,duration:800,...view});
    };
    document.addEventListener('visibilitychange',stopOrbit);
    document.addEventListener('pointerdown',event=>{ if (!orbit.contains(event.target)) stopOrbit(); },true);
    function setView(value, initial=false) {
        stopOrbit();
        mode=value;
        for (const b of modes) b.setAttribute('aria-pressed',String(+b.dataset.view===mode));
        scene.hidden=expand.hidden=mode<4;
        document.querySelector('#viewport').classList.toggle('scenic',mode>=4);
        if (mode<4 && document.body.classList.contains('immersive')) fullscreen(false);
        reduced=false;slow(0,false);
        orbit.hidden=mode!==5 || lowPower;
        setOverview(mode>=4 && map.getZoom()<14);
        if (mode>2) {
            map.setMaxPitch(mode===5?75:65);
            map.touchZoomRotate.enableRotation();
            map.touchPitch.enable();
            map.dragRotate.enable();
        } else {
            map.touchZoomRotate.disableRotation();
            map.touchPitch.disable();
            map.dragRotate.disable();
        }
        quality();
        const view=initial || routeLine.length ? {...Relief.views[mode]} : Relief.camera(mode,map.getZoom(),overview);
        if (view.zoom) view.zoom=frame(map.getCenter().toArray(),view.zoom);
        if (routeLine.length) view.pitch=Math.min(view.pitch,45);
        map.jumpTo(view);
        if (mode===2) map.setMaxPitch(0);
    }
    for (const b of modes) b.onclick=()=>{ setView(+b.dataset.view); PointPicker.viewMode(mode); };
    let request = 0;
    let loading = false;
    let failed = false;
    map.on('style.load', () => {
        styleReady=true;
        document.querySelector('#map').classList.toggle('darkBase',darkBase(currentStyle));
        // One constant pattern keeps adjacent tiles on the same texture as the camera tilts.
        if (!map.hasImage('facade')) map.addImage('facade',Relief.facade(darkBase(currentStyle)),{pixelRatio:4});
        updateLayers();
        drawRoute();
    });
    map.on('error', e => {
        console.warn(String(e.error));
        if ((e.sourceId==='elevation' || e.sourceId==='shading') && !terrainFailed && styleReady) {
            terrainFailed=true;
            updateLayers();
            window.mapNotice('Chưa tải được địa hình. Đang dùng mặt đất phẳng.');
            return;
        }
        if (loading || (e.sourceId && e.sourceId !== (rasters[currentStyle] ? 'base' : 'openmaptiles'))) return;
        failed = true;
        showMessage('Không tải được bản đồ.', true);
    });
    map.on('sourcedata', e => {
        if (!loading && e.tile && e.tile.state === 'loaded' &&
                e.sourceId === (rasters[currentStyle] ? 'base' : 'openmaptiles')) {
            failed = false;
            showMessage('', false);
        }
    });
    map.on('idle', () => {
        if (!loading && !failed) showMessage('', false);
    });
    window.useBaseMap = async name => {
        stopOrbit();
        const id = ++request;
        currentStyle = name;
        loading = true;
        failed = false;
        showMessage('Đang tải bản đồ…', false);
        try {
            const [next,features] = await Promise.all([baseStyle(name),towerData]);
            if (id !== request) return;
            towers=features;
            groups=Relief.detailLayers(next,darkBase(name)?'dark':name,localName);
            Relief.addTowers(next,groups,towers,darkBase(name) || name==='satellite');
            const zoom=frame(map.getCenter().toArray(),map.getZoom());
            if (!styleReady && zoom<map.getZoom()) map.setZoom(zoom);
            terrainFailed=false;
            if (styleReady) { traffic.set(false); local.update(false); }
            if (styleReady && map.getTerrain()) map.setTerrain(null);
            styleReady = false;
            loading = false;
            map.setStyle(next, {diff: false});
        } catch (error) {
            if (id !== request) return;
            console.warn(String(error));
            loading = false;
            failed = true;
            showMessage('Không tải được bản đồ.', true);
        }
    };
    setView(mode,true);
    window.useBaseMap(style);
};
