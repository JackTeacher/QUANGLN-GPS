'use strict';
const assert=require('node:assert/strict');
const R=require('../app/src/main/assets/map/relief.js');
const towers=require('../app/src/main/assets/map/towers.json').map(R.tower);
const landmark=towers.find(t=>t.name.includes('Landmark 81'));
assert.ok(towers.length>2000);
assert.ok(towers.every(t=>t.name && t.height>0 && t.point.every(Number.isFinite)));
assert.match(landmark.address,/461 m · 81 tầng/);
assert.ok(R.frame(landmark.point,17.4,400,towers)<15);
assert.equal(R.frame([106.67,10.766],17.4,400,[landmark]),17.4);
const fromFloors=R.tower(['Tháp',106000000,10000000,0,40]);
assert.equal(fromFloors.height,120);
assert.ok(!fromFloors.address.includes('120'));
for (const name of ['liberty','dark','bright','positron','osm','satellite','topo']) {
    const style={sources:{openmaptiles:{}},layers:[{id:'building',type:'fill',maxzoom:14,'source-layer':'building'}]};
    if (name==='dark') style.layers.push({id:'water_name',type:'symbol','source-layer':'water_name'});
    style.layers.push({id:'road',type:'line','source-layer':'transportation'});
    if (name==='liberty') style.layers.push({id:'poi',type:'symbol','source-layer':'poi'});
    const groups=R.detailLayers(style,name,['get','name']);
    const order=style.layers.map(layer=>layer.id);
    assert.ok(order.indexOf('building-shadow')>order.indexOf('road'));
    assert.ok(order.indexOf('building-shadow')<order.indexOf(groups.places[0]));
    assert.equal(groups.places.length,1);
    R.addTowers(style,groups,[landmark],name==='dark');
    assert.equal(groups.places.length,2);
    assert.equal(R.picked(style.sources.towers.data.features[0]).name,landmark.name);
    assert.equal(groups.numbers.length,1);
    assert.equal(style.layers.find(l=>l.id==='building').maxzoom,undefined);
    assert.equal(new Set(style.layers.map(l=>l.id)).size,style.layers.length);
    for (const layer of style.layers) if (layer.source) assert.ok(style.sources[layer.source]);
    for (const mode of [2,3,4,5]) {
        const on=R.visibility(mode,R.defaults,false,true);
        assert.equal(on.blocks,mode===3 || mode===4);
        assert.equal(on.shade,mode>=4);
        assert.equal(on.facades,mode===5);
        const driving=R.visibility(mode,R.defaults,true,true);
        assert.ok(!driving.shade && !driving.facades && !driving.numbers);
        const muted=R.visibility(mode,{...R.defaults,buildings:false},false,false);
        assert.ok(!muted.shade && !muted.blocks && !muted.relief && !muted.facades && !muted.models);
    }
}
assert.ok(R.camera(5,16).pitch>R.camera(4,16).pitch);
assert.equal(R.camera(4,10,true).zoom,10);
assert.equal(R.camera(5,19).zoom,19);
const geometry={type:'Point',coordinates:[106.7,10.77]};
assert.equal(R.picked({geometry,properties:{name:'Cafe','name:vi':'Cà phê'}}).name,'Cà phê');
assert.equal(R.picked({geometry,properties:{housenumber:'402A'}}).name,'Số 402A');
assert.equal(R.picked(),null);
console.log('Map detail, cameras and layer visibility passed.');
