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
        marker.setPosition(coordinate);
        PointPicker.picked(lat, lon);
    }

    window.centerOn = function (lat, lon, zoom) {
        const point = project(lat, lon);
        marker.setPosition(point);
        if (zoom !== undefined) map.getView().setZoom(zoom);
        map.getView().setCenter(point);
    };

    window.useBaseMap = async function (style) {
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
                group.getLayers().push(new ol.layer.Tile({source}));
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
    map.on('singleclick', e => pick(e.coordinate));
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
