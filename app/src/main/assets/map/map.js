'use strict';

const pin = document.querySelector('#pin');
const message = document.querySelector('#message');
const retry = message.querySelector('button');
const flat = document.querySelector('#flat');
const perspective = document.querySelector('#perspective');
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
    } else if (name === 'topo') {
        style.sources.elevation = {type: 'raster-dem', encoding: 'terrarium', tileSize: 256, maxzoom: 14,
            tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'],
            attribution: '<a href="https://github.com/tilezen/joerd/blob/master/docs/attribution.md">Mapzen</a>'};
    }
    return style;
}

function addBuildings(style, name, enabled) {
    const labels = style.layers.findIndex(layer => layer.type === 'symbol' &&
        ['transportation_name', 'place', 'poi'].includes(layer['source-layer']));
    style.layers.splice(labels < 0 ? style.layers.length : labels, 0, {
        id: 'buildings-3d', type: 'fill-extrusion', source: 'openmaptiles', 'source-layer': 'building',
        minzoom: 13.5, filter: ['!', ['has', 'hide_3d']],
        layout: {visibility: enabled ? 'visible' : 'none'},
        paint: {
            'fill-extrusion-height': ['coalesce', ['get', 'render_height'], 6],
            'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0],
            'fill-extrusion-color': name === 'dark' ? '#304956' : '#e1d5c2',
            'fill-extrusion-opacity': 0.86
        }
    });
}

window.startMap = function (lat, lon, centerLat, centerLon, zoom, style, threeD) {
    let map;
    try {
        // Android and OpenLayers use 256 px tiles. MapLibre's camera uses 512 px.
        map = new maplibregl.Map({container: 'map', center: [centerLon, centerLat], zoom: zoom - 1,
            minZoom: 1, maxZoom: 19, attributionControl: false, renderWorldCopies: false,
            pixelRatio: Math.min(2, window.devicePixelRatio),
            locale: {'NavigationControl.ZoomIn': 'Phóng to', 'NavigationControl.ZoomOut': 'Thu nhỏ',
                'NavigationControl.ResetBearing': 'Hướng Bắc'}});
    } catch (error) {
        document.querySelector('#map').replaceChildren();
        perspective.setAttribute('aria-disabled', 'true');
        perspective.onclick = () => showMessage('Chế độ 3D cần WebGL 2. Hãy cập nhật Android System WebView.', false);
        flat.onclick = () => showMessage('', false);
        startFlatMap(lat, lon, centerLat, centerLon, zoom, style);
        return;
    }
    map.addControl(new maplibregl.NavigationControl({showZoom:false, visualizePitch:true}), 'top-left');
    map.addControl(new maplibregl.AttributionControl({compact: false}));
    const marker = new maplibregl.Marker({element: pin, anchor: 'bottom', draggable: true,
        pitchAlignment: 'viewport', rotationAlignment: 'viewport', subpixelPositioning: true})
        .setLngLat([lon, lat]).addTo(map);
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
        if (!dragging && !pin.contains(event.originalEvent.target)) pick(event.lngLat);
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
        const colors=currentStyle==='dark' ? ['#062848','#68cdff'] : ['#ffffff','#2268ec'];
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
        follow(p,first) {
            map.easeTo({center:p,zoom:16.5,offset:[0,Math.min(55,map.getContainer().clientHeight*.11)],
                duration:first?0:800,easing:t=>t});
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
        focus:(p, level) => map.jumpTo({center:p, zoom:level || map.getZoom()}),
        user(p) {
            if (me && !p) { me.remove(); me = null; }
            if (p) { if (me) me.setLngLat(p); else me = badge({point:p, type:'here'}); }
        },
        badges(items) { badges.forEach(m => m.remove()); badges = items.map(badge); },
        route(line, fit) {
            routeLine = line;
            drawRoute();
            if (line.length && fit) {
                const bounds = new maplibregl.LngLatBounds();
                line.forEach(p => bounds.extend(p));
                map.fitBounds(bounds, {duration:0, maxZoom:16, padding:{
                    left:48, right:62, top:Math.min(152,map.getContainer().clientHeight * .38), bottom:60}});
            }
        }
    };
    function updateLayers() {
        styleReady = true;
        drawRoute();
        if (!map.getLayer('buildings-3d')) return;
        map.setLayoutProperty('buildings-3d', 'visibility', threeD ? 'visible' : 'none');
        if (map.getSource('elevation')) map.setTerrain(threeD ? {source: 'elevation', exaggeration: 1.4} : null);
    }
    function setView(enabled) {
        threeD = enabled;
        flat.setAttribute('aria-pressed', String(!enabled));
        perspective.setAttribute('aria-pressed', String(enabled));
        map.setMaxPitch(enabled ? 65 : 0);
        if (enabled) {
            map.touchZoomRotate.enableRotation();
            map.touchPitch.enable();
            map.dragRotate.enable();
        } else {
            map.touchZoomRotate.disableRotation();
            map.touchPitch.disable();
            map.dragRotate.disable();
        }
        if (styleReady) updateLayers();
        map.jumpTo({pitch: enabled ? 52 : 0, bearing: enabled ? -20 : 0});
    }
    flat.onclick = () => { setView(false); PointPicker.viewMode(false); };
    perspective.onclick = () => { setView(true); PointPicker.viewMode(true); };
    let request = 0;
    let loading = false;
    let failed = false;
    map.on('style.load', updateLayers);
    map.on('error', e => {
        console.warn(String(e.error));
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
        const id = ++request;
        currentStyle = name;
        loading = true;
        failed = false;
        showMessage('Đang tải bản đồ…', false);
        try {
            const next = await baseStyle(name);
            if (id !== request) return;
            addBuildings(next, name, threeD);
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
    setView(threeD);
    window.useBaseMap(style);
};
