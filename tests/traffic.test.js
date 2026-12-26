'use strict';

const assert = require('node:assert/strict');
const Traffic = require('../app/src/main/assets/map/traffic.js');
const data = require('../app/src/main/assets/map/traffic.json');
const {defaults, around, visible, nearest, kinds} = Traffic;
const found = new Set();
for (const [cell, rows] of Object.entries(data)) {
    for (const [kind, x, y, value] of rows) {
        assert.equal(cell, Math.floor(x / 50000) + ',' + Math.floor(y / 50000));
        assert.ok(kinds[kind] && defaults[kinds[kind][0]]);
        if (kind === 'road' || kind === 'limit') assert.ok(value > 0 && value <= 150);
        found.add(kind);
    }
}
for (const kind of ['signal','sign','speedcam','camera','road','limit','rail','fuel','crossing']) {
    assert.ok(found.has(kind), kind);
}
assert.notDeepEqual(Traffic.describe('road', 50), Traffic.describe('limit', 50));

for (const [kind, point] of [['camera',[106.629111,10.806210]], ['speedcam',[106.812704,10.956218]]]) {
    const result = around(data, point, 12, defaults);
    assert.equal(result[0].kind, kind);
    assert.equal(result[0].distance, 0);
    assert.deepEqual(around(data, point, 11, defaults), []);
    assert.deepEqual(around(data, point, 12, {...defaults, camera:false}), []);
}
const street = {'2133,215':[['signal',106699999,10765000]]};
assert.ok(around(street,[106.700001,10.765],14,defaults)[0].distance < 1);
const nearby = nearest(data, [106.669888,10.765880], defaults);
assert.ok(nearby.length >= 3);
for (const [i, item] of nearby.entries()) {
    assert.ok(item.distance <= 3800);
    if (i) assert.ok(item.distance >= nearby[i-1].distance);
}
for (const group of Object.keys(defaults)) {
    assert.ok(nearby.filter(p=>kinds[p.kind][0] === group).length <= 3);
}
const points = [[50,50],[50,51],[120,140],[180,45],[1,1]].map(point=>({point,kind:'signal'}));
const shown = visible(points, ([x,y])=>({x,y}), 200, 200, [{left:80,top:120,right:145,bottom:155}]);
assert.deepEqual(shown.map(p=>p.point), [[50,50],[180,45]]);
console.log('Traffic data, proximity, layer toggles and marker spacing passed.');
