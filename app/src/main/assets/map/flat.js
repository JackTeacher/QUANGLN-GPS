'use strict';

// Keep the picker usable on Android WebViews without WebGL 2.
function startFlatMap(lat, lon, centerLat, centerLon, zoom, style) {
    let map, marker, activeGroup;
    function project(lat, lon) {
        return ol.proj.fromLonLat([lon, Math.max(-mercatorLimit, Math.min(mercatorLimit, lat))]);
    }

    function pick(coordinate) {
        const [lon, lat] = ol.proj.toLonLat(coordinate);
        if (Math.abs(lat) > mercatorLimit) return;
        window.mapPicked([lon, lat]);
    }

    window.centerOn = function (lat, lon, zoom) {
        const point = project(lat, lon);
        marker.setPosition(point);
        if (zoom !== undefined) map.getView().setZoom(zoom);
        map.getView().setCenter(point);
    };

    window.useBaseMap = async function (style) {
        if(Packs.offline && activeGroup) return;
        currentStyle = style;
        if (activeGroup) map.removeLayer(activeGroup);
        const group = new ol.layer.Group();
        activeGroup = group;
        map.addLayer(group);
        showMessage('Đang tải bản đồ…', false);
        const failed = () => {
            if (activeGroup === group) showMessage('Không tải được bản đồ.', true);
        };
        const loaded = () => {
            if (activeGroup === group) showMessage('', false);
        };
        if(Packs.offline) {Packs.layer(map,group,loaded);return;}
        const tiles = rasters[style];
        // Register before apply starts requesting visible tiles.
        const observed = new Set();
        function observe(layer) {
            const source = layer.getSource();
            if (!source || observed.has(source)) return;
            observed.add(source);
            source.on('tileloadend', loaded);
            source.on('tileloaderror', failed);
        }
        group.getLayers().on('add', e => {
            const layer = e.element;
            if (!layer.getSource) return;
            layer.on('change:source', () => observe(layer));
            observe(layer);
        });
        try {
            if (tiles) {
                const source = new ol.source.XYZ({url: tiles.url, maxZoom: tiles.maxzoom,
                    attributions: tiles.attribution, crossOrigin: 'anonymous'});
                group.getLayers().push(new ol.layer.Tile({source, className:'ol-layer baseRaster'}));
            } else {
                await olms.apply(group, await baseStyle(style));
            }
        } catch (error) {
            failed();
        }
    };

    marker = new ol.Overlay({element: pin, positioning: 'bottom-center', stopEvent: true});
    const view = new ol.View({center: project(centerLat, centerLon), zoom, minZoom: 2, maxZoom: 20,
        enableRotation: false, multiWorld: false});
    map = new ol.Map({target: 'map', view, overlays: [marker],
        controls: ol.control.defaults.defaults({rotate: false, attributionOptions: {collapsible: false}})});
    marker.setPosition(project(lat, lon));
    const lines = new ol.source.Vector();
    map.addLayer(new ol.layer.Vector({source:lines, zIndex:10, style:[
        new ol.style.Style({stroke:new ol.style.Stroke({color:'#fff',width:9})}),
        new ol.style.Style({stroke:new ol.style.Stroke({color:'#2268ec',width:5.5})})
    ]}));
    let badges = [], me;
    const xy = p => project(p[1],p[0]);
    function badge(item) {
        const dot = new ol.Overlay({element:window.roadBadge(item), positioning:'center-center', stopEvent:false});
        dot.setPosition(xy(item.point));
        map.addOverlay(dot);
        return dot;
    }
    map.on('pointerdrag',()=>window.pauseFollow && window.pauseFollow());
    window.atlas = {
        follow(p,first,speed=0) {
            view.cancelAnimations();
            view.animate({center:xy(p),zoom:speed>=65?16.3:speed>=35?17:17.7,duration:first?0:800,easing:t=>t});
        },
        bearing:()=>0,
        pin:p => marker.setPosition(xy(p)),
        focus(p, level) { view.setCenter(xy(p)); if (level) view.setZoom(level + 1); },
        user(p) {
            if (me && !p) { map.removeOverlay(me); me = null; }
            if (p) { if (me) me.setPosition(xy(p)); else me = badge({point:p, type:'here'}); }
        },
        badges(items) { badges.forEach(m => map.removeOverlay(m)); badges = items.map(badge); },
        route(line, fit) {
            lines.clear();
            if (!line.length) return;
            const shape = new ol.geom.LineString(line.map(xy));
            lines.addFeature(new ol.Feature(shape));
            if (fit) view.fit(shape, {padding:[Math.min(152,map.getSize()[1]*.38),62,60,48], maxZoom:17});
        }
    };
    const local=localLayers(map,true,null,{places:true,lanes:true});
    window.atlas.local=local;
    local.update();
    map.on('singleclick', e => {
        const lane=local.pick(ol.proj.toLonLat(e.coordinate));
        if (lane) { window.mapPicked(lane.point,lane); window.laneDetails(lane); }
        else pick(e.coordinate);
    });
    map.on('moveend', () => {
        const [x, y] = ol.proj.toLonLat(view.getCenter());
        PointPicker.camera(y, x, view.getZoom());
    });

    let drag;
    window.trackPoint = function (newLat, newLon) {
        const point = project(newLat, newLon);
        if (drag) {
            drag.latest = point;
            return;
        }
        marker.setPosition(point);
        if (!view.getInteracting() && !view.getAnimating() && map.getSize()) {
            const pixel = map.getPixelFromCoordinate(point);
            if (!pixel) return;
            const [width, height] = map.getSize();
            if (pixel[0] < 18 || pixel[0] > width - 18 || pixel[1] < 48 || pixel[1] > height - 20)
                view.setCenter(point);
        }
    };
    pin.addEventListener('pointerdown', e => {
        if (drag) return;
        e.preventDefault();
        pin.setPointerCapture(e.pointerId);
        drag = {id: e.pointerId, startX: e.clientX, startY: e.clientY, origin: marker.getPosition(),
            pixel: map.getPixelFromCoordinate(marker.getPosition())};
    });
    function dragPoint(e) {
        const size = map.getSize();
        const x = Math.max(0, Math.min(size[0], drag.pixel[0] + e.clientX - drag.startX));
        const y = Math.max(0, Math.min(size[1], drag.pixel[1] + e.clientY - drag.startY));
        return map.getCoordinateFromPixel([x, y]);
    }
    pin.addEventListener('pointermove', e => {
        if (drag && drag.id === e.pointerId) marker.setPosition(dragPoint(e));
    });
    pin.addEventListener('pointerup', e => {
        if (!drag || drag.id !== e.pointerId) return;
        pick(dragPoint(e));
        drag = null;
    });
    pin.addEventListener('pointercancel', () => {
        if (drag) marker.setPosition(drag.latest || drag.origin);
        drag = null;
    });
    window.useBaseMap(style);
}
